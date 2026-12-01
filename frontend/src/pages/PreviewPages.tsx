import { useCallback, useState } from 'react'
import { GameArena } from '../components/GameArena'
import type { Session } from '../services/matches'
import { survivalConfig } from '../game/survival'
import type { MatchStatus } from '../game/combat'

const formatTime = (seconds: number) =>
  [Math.floor(seconds / 60), seconds % 60].map(value => String(value).padStart(2, '0')).join(':')
const ranking = [
  ['Vesper', '12.840'], ['Ashborne', '10.625'], ['Noctis', '9.350'],
  ['Corvo', '7.920'], ['Brasa', '6.180'],
]

export function MatchPage({ session, player, finish, home }: { session: Session; player: string; finish: (status: MatchStatus) => void; home: () => void }) {
  const [status, setStatus] = useState<MatchStatus>({
    health: survivalConfig.health, maxHealth: survivalConfig.health, seconds: 0,
    ended: false, level: 1, xp: 0, xpNeeded: 3, kills: 0, offers: [],
    bossesDefeated: 0, boss: null, choiceSeconds: survivalConfig.choiceSeconds,
  })
  const update = useCallback((next: MatchStatus) => {
    if (next.ended) finish(next)
    else setStatus(next)
  }, [finish])

  return (
    <section className="screen" aria-labelledby="match-title">
      <div className="screen-top"><h1 id="match-title">Arena</h1><button onClick={home}>Menu</button></div>
      <div className="hud" aria-label="Indicadores da partida">
        <div><label htmlFor="life">Vida <strong>{status.health}/{status.maxHealth}</strong></label>
          <meter id="life" min={0} max={status.maxHealth} value={status.health} /></div>
        <dl className="match-time"><dt>Tempo</dt><dd>{formatTime(status.seconds)}</dd></dl>
        <div><label htmlFor="xp">XP <strong>{status.xp}/{status.xpNeeded}</strong></label>
          <meter id="xp" min={0} max={status.xpNeeded} value={status.xp} /></div>
        <dl className="match-time"><dt>Nível · Abates</dt><dd>{status.level} · {status.kills}</dd></dl>
      </div>
      {status.boss && <div className="boss-hud">
        <label htmlFor="boss-life">{status.boss.name} · {status.boss.health}/{status.boss.maxHealth}</label>
        <meter id="boss-life" min={0} max={status.boss.maxHealth} value={status.boss.health} />
      </div>}
      <GameArena session={session} player={player} onStatus={update} offers={status.offers} level={status.level}
        choiceSeconds={status.choiceSeconds} />
    </section>
  )
}

export function ResultPage({ player, result, score, home, retry, ranking }: { player: string; result: MatchStatus; score: number | null; home: () => void; retry: () => void; ranking: () => void }) {
  return (
    <section className="screen result" aria-labelledby="result-title">
      <span className="ruby" aria-hidden="true" />
      <h1 id="result-title">{result.health === 0 ? 'Game over' : 'Você sobreviveu!'}</h1>
      <p>{player.trim()}</p>
      <dl className="result-score"><dt>Tempo de sobrevivência</dt><dd>{formatTime(result.seconds)}</dd></dl>
      {score !== null && <p>Pontuação oficial <strong>{score.toLocaleString('pt-BR')}</strong></p>}
      <dl className="stats">
        <div><dt>Vida restante</dt><dd>{result.health} HP</dd></div>
        <div><dt>Nível</dt><dd>{result.level}</dd></div>
        <div><dt>Abates</dt><dd>{result.kills}</dd></div>
        <div><dt>Chefões derrotados</dt><dd>{result.bossesDefeated}</dd></div>
      </dl>
      <button className="primary" onClick={retry}>Jogar novamente</button>
      <div className="actions"><button onClick={home}>Menu</button><button onClick={ranking}>Ranking</button></div>
    </section>
  )
}

export function RankingPage({ home }: { home: () => void }) {
  return (
    <section className="screen" aria-labelledby="ranking-title">
      <div className="screen-top"><h1 id="ranking-title">Ranking</h1><button onClick={home}>Menu</button></div>
      <table>
        <caption>Classificação simulada</caption>
        <thead><tr><th scope="col">Pos.</th><th scope="col">Sobrevivente</th><th scope="col">Pontos</th></tr></thead>
        <tbody>{ranking.map(([name, score], index) => (
          <tr key={name}><td>{String(index + 1).padStart(2, '0')}</td><th scope="row">{name}</th><td>{score}</td></tr>
        ))}</tbody>
      </table>
    </section>
  )
}
