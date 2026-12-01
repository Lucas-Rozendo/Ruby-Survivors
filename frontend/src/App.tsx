import { useState } from 'react'
import { HomePage } from './pages/HomePage'
import { MatchPage, RankingPage, ResultPage } from './pages/PreviewPages'

export function App() {
  const [screen, setScreen] = useState<'home' | 'match' | 'result' | 'ranking'>('home')
  const [player, setPlayer] = useState('')
  const home = () => setScreen('home')

  return (
    <main className="shell">
      <header className="masthead">
        <span className="ruby" aria-hidden="true" />
        <span>Ruby <strong>Survivors</strong></span>
        <span className="edition">Prévia visual</span>
      </header>
      {screen === 'home' && <HomePage player={player} setPlayer={setPlayer}
        play={() => setScreen('match')} ranking={() => setScreen('ranking')} />}
      {screen === 'match' && <MatchPage player={player} finish={() => setScreen('result')} home={home} />}
      {screen === 'result' && <ResultPage player={player} home={home}
        retry={() => setScreen('match')} ranking={() => setScreen('ranking')} />}
      {screen === 'ranking' && <RankingPage home={home} />}
    </main>
  )
}

