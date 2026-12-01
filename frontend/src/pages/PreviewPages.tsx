import { useRef, useState } from 'react'
import { ArenaArt } from '../components/ArenaArt'

const match = { health: 72, xp: 64, level: 4, time: '01:24', score: '2.480', kills: 38 }
const upgrades = [
  { name: 'Lâmina Rubra', rune: '✦', effect: '+20% de dano' },
  { name: 'Manto de Cinzas', rune: '◈', effect: '+15 de vida máxima' },
  { name: 'Passo Sombrio', rune: '✧', effect: '+12% de velocidade' },
]
const ranking = [
  ['Vesper', '12.840'], ['Ashborne', '10.625'], ['Noctis', '9.350'],
  ['Corvo', '7.920'], ['Brasa', '6.180'],
]

export function MatchPage({ player, finish, home }: { player: string; finish: () => void; home: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [chosen, setChosen] = useState('')

  return (
    <section className="screen" aria-labelledby="match-title">
      <div className="screen-top"><h1 id="match-title">Arena</h1><button onClick={home}>Menu</button></div>
      <div className="hud" aria-label="Indicadores da partida">
        <div><label htmlFor="life">Vida <strong>{match.health}/100</strong></label>
          <meter id="life" min={0} max={100} value={match.health} /></div>
        <div><label htmlFor="xp">XP <strong>{match.xp}%</strong></label>
          <meter id="xp" min={0} max={100} value={match.xp} /></div>
        <dl className="stats">
          <div><dt>Nível</dt><dd>{match.level}</dd></div>
          <div><dt>Tempo</dt><dd>{match.time}</dd></div>
          <div><dt>Pontos</dt><dd>{match.score}</dd></div>
          <div><dt>Abates</dt><dd>{match.kills}</dd></div>
        </dl>
      </div>
      <div className="arena"><ArenaArt /><span className="tag">{player.trim()}</span></div>
      <div className="actions">
        <button onClick={() => dialog.current?.showModal()}>Simular level up</button>
        <button className="primary" onClick={finish}>Ver resultado</button>
      </div>
      <p className="selection" role="status">{chosen && `Melhoria escolhida: ${chosen}`}</p>
      <dialog ref={dialog} className="upgrade-modal" aria-labelledby="upgrade-title">
        <p className="eyebrow">Nível {match.level}</p>
        <h2 id="upgrade-title">Você subiu de nível</h2>
        <p>Escolha uma melhoria.</p>
        <form method="dialog" className="upgrade-grid">
          {upgrades.map(({ name, rune, effect }) => (
            <button key={name} onClick={() => setChosen(name)}>
              <span aria-hidden="true">{rune}</span><strong>{name}</strong><small>{effect}</small>
            </button>
          ))}
          <button className="dismiss">Fechar</button>
        </form>
      </dialog>
    </section>
  )
}

export function ResultPage({ player, home, retry, ranking }: { player: string; home: () => void; retry: () => void; ranking: () => void }) {
  return (
    <section className="screen result" aria-labelledby="result-title">
      <span className="ruby" aria-hidden="true" />
      <h1 id="result-title">Fim da partida</h1>
      <p>{player.trim()}</p>
      <dl className="result-score"><dt>Pontuação</dt><dd>{match.score}</dd></dl>
      <dl className="stats">
        <div><dt>Tempo</dt><dd>{match.time}</dd></div>
        <div><dt>Nível</dt><dd>{match.level}</dd></div>
        <div><dt>Abates</dt><dd>{match.kills}</dd></div>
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
