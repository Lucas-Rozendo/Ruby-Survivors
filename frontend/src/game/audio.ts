const cues = {
  attack: { from: 550, to: 265, seconds: 0.075, strength: 0.23 },
  kill: { from: 245, to: 108, seconds: 0.13, strength: 0.32 },
  damage: { from: 130, to: 64, seconds: 0.15, strength: 0.48 },
  collect: { from: 740, to: 1100, seconds: 0.09, strength: 0.23 },
  level: { from: 392, to: 784, seconds: 0.30, strength: 0.42 },
}

export type SoundCue = keyof typeof cues

export function createGameAudio() {
  let context: AudioContext | undefined
  let output: GainNode | undefined
  let volume = 0.5
  let muted = false
  const voices = new Set<OscillatorNode>()
  const played: Partial<Record<SoundCue, number>> = {}

  function applyVolume() {
    if (context && output) output.gain.setTargetAtTime(muted ? 0 : volume * 0.18, context.currentTime, 0.015)
  }

  function stop() {
    for (const voice of voices) voice.stop()
    voices.clear()
    for (const cue of Object.keys(cues) as SoundCue[]) delete played[cue]
  }

  return {
    unlock() {
      try {
        if (!context) {
          context = new AudioContext()
          output = context.createGain()
          output.gain.value = muted ? 0 : volume * 0.18
          output.connect(context.destination)
        }
        if (context.state !== 'running') void context.resume().catch(() => {})
      } catch {
        // Audio is optional when the browser or device blocks playback.
      }
    },
    setVolume(value: number, silent: boolean) {
      volume = value
      muted = silent
      applyVolume()
    },
    play(cue: SoundCue) {
      if (!context || !output || context.state !== 'running' || muted || !volume || document.hidden) return
      const now = context.currentTime
      if (now - (played[cue] ?? -Infinity) < 0.08 || voices.size >= 6) return
      played[cue] = now
      const { from, to, seconds, strength } = cues[cue]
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
      voices.add(voice)
      voice.start(now)
      voice.stop(now + seconds)
    },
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
