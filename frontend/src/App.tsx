import { useCallback, useRef, useState } from 'react'
import { openMatch, finalize } from './services/matches'
import type { Session } from './services/matches'
import { HomePage } from './pages/HomePage'
import { MatchPage, RankingPage, ResultPage } from './pages/PreviewPages'
import type { MatchStatus } from './game/combat'

export function App() {
  const [screen, setScreen] = useState<'home' | 'match' | 'result' | 'ranking'>('home')
  const [player, setPlayer] = useState('')
  const [result, setResult] = useState<MatchStatus | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [score, setScore] = useState<number | null>(null)
  const [error, setError] = useState('')
  const busy = useRef(false)
  const [pending, setPending] = useState(false)
  async function play() {
    if (busy.current) return
    busy.current = true
    setPending(true)
    setError('')
    try {
      setSession(await openMatch(player))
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
    <main className="shell">
      <header className="masthead">
        <span className="ruby" aria-hidden="true" />
        <span>Ruby <strong>Survivors</strong></span>
        <span className="edition">Prévia visual</span>
      </header>
      {error && <p role="alert">{error}</p>}
      {pending && <p role="status">{screen === 'result' ? 'Validando partida…' : 'Abrindo partida…'}</p>}
      <fieldset disabled={pending} style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>
      {screen === 'home' && <HomePage player={player} setPlayer={setPlayer}
        play={play} ranking={() => setScreen('ranking')} />}
      {screen === 'match' && session && <MatchPage session={session} player={player} finish={finish} home={home} />}
      {screen === 'result' && result && <ResultPage player={player} result={result} home={home}
        score={score} retry={play} ranking={() => setScreen('ranking')} />}
      {screen === 'result' && error && result && score === null && <button onClick={() => finish(result)}>Reenviar resultado</button>}
      {screen === 'ranking' && <RankingPage home={home} />}
      </fieldset>
    </main>
  )
}

