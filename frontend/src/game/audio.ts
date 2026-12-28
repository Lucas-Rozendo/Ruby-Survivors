const cues = {
  ready: { from: 440, to: 660, seconds: 0.13, strength: 0.36, gap: 0.18 },
  attack: { from: 550, to: 265, seconds: 0.075, strength: 0.27, gap: 0.10 },
  sword: { from: 260, to: 118, seconds: 0.14, strength: 0.34, gap: 0.14 },
  storm: { from: 275, to: 1140, seconds: 0.42, strength: 0.57, gap: 0.42 },
  whirlwind: { from: 242, to: 67, seconds: 0.46, strength: 0.6, gap: 0.46 },
  sweep: { from: 325, to: 91, seconds: 0.15, strength: 0.34, gap: 0.1 },
  shatter: { from: 816, to: 150, seconds: 0.23, strength: 0.37, gap: 0.2 },
  kill: { from: 300, to: 145, seconds: 0.13, strength: 0.36, gap: 0.14 },
  damage: { from: 215, to: 105, seconds: 0.15, strength: 0.50, gap: 0.16 },
  death: { from: 330, to: 105, seconds: 0.38, strength: 0.56, gap: 0.38 },
  collect: { from: 740, to: 1100, seconds: 0.09, strength: 0.30, gap: 0.12 },
  level: { from: 392, to: 784, seconds: 0.30, strength: 0.46, gap: 0.30 },
  boss: { from: 145, to: 280, seconds: 0.42, strength: 0.52, gap: 0.42 },
  golemQuake: { from: 96, to: 35, seconds: 0.38, strength: 0.66, gap: 0.35 },
  golemCrystal: { from: 540, to: 1220, seconds: 0.28, strength: 0.39, gap: 0.28 },
  golemThrow: { from: 155, to: 290, seconds: 0.19, strength: 0.39, gap: 0.19 },
  golemCrash: { from: 192, to: 47, seconds: 0.27, strength: 0.58, gap: 0.25 },
  golemRage: { from: 55, to: 227, seconds: 0.53, strength: 0.53, gap: 0.53 },
}

export type SoundCue = keyof typeof cues
const storageKey = 'ruby-survivors.audio'

export function readAudioSettings(): { volume: number; muted: boolean } {
  try {
    const settings = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    if (settings && Number.isFinite(settings.volume) && typeof settings.muted === 'boolean')
      return { volume: Math.max(0, Math.min(100, settings.volume)), muted: settings.muted }
  } catch {
    // Storage may be unavailable in private or embedded sessions.
  }
  return { volume: 50, muted: false }
}

export function saveAudioSettings(settings: ReturnType<typeof readAudioSettings>) {
  try { localStorage.setItem(storageKey, JSON.stringify(settings)) } catch { /* Keep the in-memory setting. */ }
}

export function createGameAudio(settings = readAudioSettings()) {
  let context: AudioContext | undefined
  let output: GainNode | undefined
  let volume = settings.volume / 100
  let muted = settings.muted
  const voices = new Map<OscillatorNode, SoundCue>()
  const played: Partial<Record<SoundCue, number>> = {}
  const gain = () => muted ? 0 : volume * 0.46

  function stopVoice(voice: OscillatorNode) {
    voice.disconnect()
    voice.stop()
    voices.delete(voice)
  }

  function stop(keepDeath = false) {
    for (const [voice, cue] of voices) {
      if (!keepDeath || cue !== 'death') stopVoice(voice)
    }
    for (const cue of Object.keys(cues) as SoundCue[]) delete played[cue]
  }

  function play(cue: SoundCue) {
    if (!context || !output || context.state !== 'running' || muted || !volume || document.hidden) return
    const now = context.currentTime
    const { from, to, seconds, strength, gap } = cues[cue]
    if (now - (played[cue] ?? -Infinity) < gap) return
    if (voices.size >= 3) {
      const lowPriority = (effect: SoundCue) =>
        effect === 'attack' || effect === 'sword' || effect === 'kill' || effect === 'collect'
      if (lowPriority(cue)) return
      const special = cue === 'storm' || cue === 'whirlwind'
      const quiet = [...voices].find(([, effect]) => lowPriority(effect)
        || (special && effect !== 'death' && effect !== 'storm' && effect !== 'whirlwind'))
      if (!quiet) return
      stopVoice(quiet[0])
    }
    played[cue] = now
    const voice = context.createOscillator()
    const envelope = context.createGain()
    voice.type = 'triangle'
    voice.frequency.setValueAtTime(from, now)
    voice.frequency.exponentialRampToValueAtTime(to, now + seconds)
    envelope.gain.setValueAtTime(0.001, now)
    envelope.gain.linearRampToValueAtTime(strength, now + 0.008)
    envelope.gain.exponentialRampToValueAtTime(0.001, now + seconds)
    voice.connect(envelope)
    envelope.connect(output)
    voice.onended = () => {
      voices.delete(voice)
      voice.disconnect()
      envelope.disconnect()
    }
    voices.set(voice, cue)
    voice.start(now)
    voice.stop(now + seconds)
  }

  function resume(confirm = false) {
    const current = context
    if (!current || muted || !volume) return
    if (current.state === 'running') {
      if (confirm) play('ready')
    } else {
      void current.resume().then(() => {
        if (confirm && context === current) play('ready')
      }).catch(() => {})
    }
  }

  return {
    unlock(confirm = false) {
      if (muted || !volume) return
      try {
        if (!context) {
          const Audio = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
          if (!Audio) return
          context = new Audio()
          output = context.createGain()
          output.gain.value = gain()
          output.connect(context.destination)
        }
        resume(confirm)
      } catch {
        // Audio is optional when the browser or device blocks playback.
      }
    },
    setVolume(value: number, silent: boolean) {
      volume = value
      muted = silent
      if (context && output) output.gain.setTargetAtTime(gain(), context.currentTime, 0.015)
      if (muted || !volume) stop()
    },
    play,
    resume,
    stop,
    dispose() {
      stop()
      if (context) void context.close().catch(() => {})
      context = undefined
      output = undefined
    },
  }
}

export type GameAudio = ReturnType<typeof createGameAudio>
