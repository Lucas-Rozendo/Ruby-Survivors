import { useCallback, useState } from 'react'
import { HomePage } from './pages/HomePage'
import { MatchPage, RankingPage, ResultPage } from './pages/PreviewPages'
import type { SurvivalStatus } from './game/survival'

export function App() {
  const [screen, setScreen] = useState<'home' | 'match' | 'result' | 'ranking'>('home')
  const [player, setPlayer] = useState('')
  const [result, setResult] = useState<SurvivalStatus | null>(null)
  const finish = useCallback((status: SurvivalStatus) => {
    setResult(status)
    setScreen('result')
  }, [])
  const home = () => setScreen('home')

  return (
    <main className="shell">
      <header className="masthead">
        <span className="ruby" aria-hidden="true" />
        <span>Ruby <strong>Survivors</strong></span>
        <span className="edition">Pr�via visual</span>
      </header>
      {screen === 'home' && <HomePage player={player} setPlayer={setPlayer}
        play={() => setScreen('match')} ranking={() => setScreen('ranking')} />}
      {screen === 'match' && <MatchPage player={player} finish={finish} home={home} />}
      {screen === 'result' && result && <ResultPage player={player} result={result} home={home}
        retry={() => setScreen('match')} ranking={() => setScreen('ranking')} />}
      {screen === 'ranking' && <RankingPage home={home} />}
    </main>
  )
}

