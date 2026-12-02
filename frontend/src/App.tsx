import { useCallback, useEffect, useRef, useState } from 'react'
import { openMatch, finalize } from './services/matches'
import type { Session } from './services/matches'
import { HomePage } from './pages/HomePage'
import { MatchPage, RankingPage, ResultPage } from './pages/PreviewPages'
import type { MatchStatus } from './game/combat'
import { createGameAudio, readAudioSettings, saveAudioSettings } from './game/audio'
import type { ClassId } from './game/classes'

export function App() {
  const [screen, setScreen] = useState<'home' | 'match' | 'result' | 'ranking'>('home')
  const [player, setPlayer] = useState('')
  const [classId, setClassId] = useState<ClassId>('mage')
  const [result, setResult] = useState<MatchStatus | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [score, setScore] = useState<number | null>(null)
  const [error, setError] = useState('')
  const busy = useRef(false)
  const [pending, setPending] = useState(false)
  const [{ volume, muted }, setAudioSettings] = useState(readAudioSettings)
  const [audio] = useState(() => createGameAudio({ volume, muted }))
  useEffect(() => () => audio.dispose(), [audio])

  function changeAudio(value: number, silent: boolean) {
    const settings = { volume: value, muted: silent }
    setAudioSettings(settings)
    saveAudioSettings(settings)
    audio.setVolume(value / 100, silent)
    if (!silent && value) audio.unlock(muted || volume === 0)
  }

  async function play() {
    if (busy.current) return
    audio.unlock(true)
    busy.current = true
    setPending(true)
    setError('')
    try {
      setSession(await openMatch(player, classId))
      setScore(null)
      setScreen('match')
    } catch (err) { setError(err instanceof Error ? err.message : 'API indisponível.') }
    finally { busy.current = false; setPending(false) }
  }
  const finish = useCallback(async (status: MatchStatus) => {
    if (!session || busy.current) return
    busy.current = true
    setPending(true)
    setError('')
    setResult(status)
    setScreen('result')
    try { setScore(await finalize(session, status)) }
    catch (err) { setError(err instanceof Error ? err.message : 'Falha na validação.') }
    finally { busy.current = false; setPending(false) }
  }, [session])
  const home = () => { setError(''); setScreen('home') }

  return (
    <main className={screen === 'match' ? 'shell shell--playing' : 'shell'}>
      <header className="masthead">
        <span className="ruby" aria-hidden="true" />
        <span>Ruby <strong>Survivors</strong></span>
      </header>
      {error && <p role="alert">{error}</p>}
      {pending && <p role="status">{screen === 'result' ? 'Validando partida…' : 'Abrindo partida…'}</p>}
      <fieldset disabled={pending} style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>
      {screen === 'home' && <HomePage player={player} setPlayer={setPlayer}
        classId={classId} setClassId={setClassId}
        play={play} ranking={() => setScreen('ranking')} />}
      {screen === 'match' && session && <MatchPage session={session} player={player} finish={finish} home={home}
        audio={audio} audioControls={<div className="audio-controls">
          <input type="range" min={0} max={100} step={5} value={volume} aria-label="Volume dos efeitos"
            onChange={event => changeAudio(event.currentTarget.valueAsNumber, muted)} />
          <button type="button" aria-label="Silenciar áudio" aria-pressed={muted}
            onClick={() => changeAudio(volume, !muted)}>{muted ? 'Sem som' : 'Som'}</button>
        </div>} />}
      {screen === 'result' && result && <ResultPage player={player} result={result} home={home}
        score={score} retry={play} ranking={() => setScreen('ranking')} />}
      {screen === 'result' && error && result && score === null && <button onClick={() => finish(result)}>Reenviar resultado</button>}
      {screen === 'ranking' && <RankingPage home={home} />}
      </fieldset>
    </main>
  )
}

