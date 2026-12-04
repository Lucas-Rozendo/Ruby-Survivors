import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { GameArena } from '../components/GameArena'
import { ArenaArt } from '../components/ArenaArt'
import type { Session } from '../services/matches'
import { survivalConfig } from '../game/survival'
import type { MatchStatus } from '../game/combat'
import { xpForLevel } from '../game/combat'
import type { GameAudio } from '../game/audio'
import { loadRanking } from '../services/ranking'
import type { RankingEntry } from '../services/ranking'
import { classes, specialCost } from '../game/classes'
import { UpgradeIcon } from '../components/UpgradeIcon'
import { startingWeapon, weapons } from '../game/weapons'

const formatTime = (seconds: number) =>
  [Math.floor(seconds / 60), seconds % 60].map(value => String(value).padStart(2, '0')).join(':')
export function MatchPage({ session, player, finish, home, audio, audioControls }: {
  session: Session; player: string; finish: (status: MatchStatus) => void; home: () => void
  audio: GameAudio; audioControls: ReactNode
}) {
  const [status, setStatus] = useState<MatchStatus>({
    health: classes[session.classId].health, maxHealth: classes[session.classId].health, seconds: 0,
    ended: false, level: 1, xp: 0, xpNeeded: xpForLevel(1), kills: 0, offers: [],
    bossesDefeated: 0, boss: null, choiceSeconds: survivalConfig.choiceSeconds,
    classId: session.classId, specialCharge: 0, weapon: startingWeapon(session.classId),
    weaponRanks: { power: 0, cast: 0, range: 0, arc: 0, double: 0, pierce: 0 },
  })
  const screen = useRef<HTMLElement>(null)
  const [fullscreen, setFullscreen] = useState(false)
  const [fullscreenError, setFullscreenError] = useState('')
  useEffect(() => {
    const update = () => setFullscreen(document.fullscreenElement === screen.current)
    document.addEventListener('fullscreenchange', update)
    return () => document.removeEventListener('fullscreenchange', update)
  }, [])

  async function toggleFullscreen() {
    const arena = screen.current
    if (!arena) return
    setFullscreenError('')
    try {
      if (document.fullscreenElement === arena) await document.exitFullscreen()
      else await arena.requestFullscreen()
    } catch {
      setFullscreenError('O navegador não permitiu mudar para tela cheia.')
    }
  }

  const update = useCallback((next: MatchStatus) => {
    if (next.ended) finish(next)
    else setStatus(next)
  }, [finish])

  return (
    <section ref={screen} className="screen match-screen" aria-labelledby="match-title"
      onPointerUpCapture={() => audio.unlock()} onKeyDownCapture={event => { if (!event.repeat) audio.unlock() }}>
      <div className="screen-top">
        <h1 id="match-title">Arena</h1><span className="equipped-weapon">{weapons[status.weapon.id].name}</span>{audioControls}
        {document.fullscreenEnabled && <button type="button" className="fullscreen-toggle"
          aria-label="Tela cheia" title={fullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
          aria-pressed={fullscreen} onClick={toggleFullscreen}><span aria-hidden="true">⛶</span></button>}
        <button type="button" onClick={home}>Menu</button>
        {fullscreenError && <span className="fullscreen-feedback" role="status">{fullscreenError}</span>}
      </div>
      <div className="hud" aria-label="Indicadores da partida">
        <div><label htmlFor="life">Vida <strong>{status.health}/{status.maxHealth}</strong></label>
          <meter id="life" min={0} max={status.maxHealth} value={status.health} /></div>
        <dl className="match-time"><dt>Tempo</dt><dd>{formatTime(status.seconds)}</dd></dl>
        <div><label htmlFor="xp">XP <strong>{status.xp}/{status.xpNeeded}</strong></label>
          <meter id="xp" min={0} max={status.xpNeeded} value={status.xp} /></div>
        <dl className="match-time"><dt>Nível · Abates</dt><dd>{status.level} · {status.kills}</dd></dl>
        <div className={status.specialCharge === specialCost ? 'special-meter special-meter--ready' : 'special-meter'}>
          <label htmlFor="special-charge"><span className="special-label">
            <UpgradeIcon id={session.classId === 'knight' ? 'arc' : 'energy'} />{classes[session.classId].special}</span>
            <strong>{status.specialCharge === specialCost ? 'Pronto' : `${Math.floor(status.specialCharge)}/${specialCost}`}</strong></label>
          <meter id="special-charge" min={0} max={specialCost} value={status.specialCharge} />
        </div>
      </div>
      <GameArena session={session} player={player} onStatus={update} offers={status.offers} level={status.level}
        weapon={status.weapon} weaponRanks={status.weaponRanks}
        choiceSeconds={status.choiceSeconds} audio={audio} boss={status.boss} specialReady={status.specialCharge === specialCost} />
    </section>
  )
}

export function ResultPage({ player, result, score, home, retry, ranking }: { player: string; result: MatchStatus; score: number | null; home: () => void; retry: () => void; ranking: () => void }) {
  return (
    <section className="screen result" aria-labelledby="result-title">
      <ArenaArt />
      <span className="ruby" aria-hidden="true" />
      <h1 id="result-title">{result.health === 0 ? 'Game over' : 'Você sobreviveu!'}</h1>
      <p>{player.trim()} · {classes[result.classId].name}</p>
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
  const [rows, setRows] = useState<RankingEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    let request: AbortController | undefined
    const refresh = async () => {
      request?.abort()
      request = new AbortController()
      try {
        const result = await loadRanking(request.signal)
        if (active) { setRows(result); setError(''); setLoading(false) }
      } catch (reason) {
        if (active && !(reason instanceof DOMException && reason.name === 'AbortError')) {
          setError(reason instanceof Error ? reason.message : 'Não foi possível carregar o ranking.')
          setLoading(false)
        }
      }
    }
    refresh()
    const polling = window.setInterval(refresh, 5000)
    return () => { active = false; window.clearInterval(polling); request?.abort() }
  }, [])

  const podium = rows.slice(0, 3)
  const remaining = rows.slice(3)
  return (
    <section className="screen ranking-board" aria-labelledby="ranking-title">
      <div className="screen-top ranking-heading">
        <ArenaArt />
        <div><h1 id="ranking-title">Hall of Survivors</h1><p>Ranking da competição</p></div>
        <span className="live">● AO VIVO</span><button onClick={home}>Menu</button>
      </div>
      {loading && <p role="status">Carregando ranking…</p>}
      {error && <p role="alert">{error}</p>}
      {!loading && !error && rows.length === 0 && <p className="ranking-empty">Nenhum resultado oficial registrado.</p>}
      {podium.length > 0 && <div className="podium">
        {podium.map(entry => <article key={entry.position} className={`rank-${entry.position}`}>
          <span>#{entry.position}</span><strong>{entry.name}</strong><small>{classes[entry.classId]?.name ?? '—'}</small>
          <b>{entry.score.toLocaleString('pt-BR')}</b>
          <small>{formatTime(entry.seconds)} · {entry.kills} abates</small>
        </article>)}
      </div>}
      {remaining.length > 0 && <table>
        <caption>Demais sobreviventes</caption>
        <thead><tr><th scope="col">Pos.</th><th scope="col">Sobrevivente</th><th scope="col">Tempo</th><th scope="col">Abates</th><th scope="col">Pontos</th></tr></thead>
        <tbody>{remaining.map(entry => (
          <tr key={entry.position}><td>{String(entry.position).padStart(2, '0')}</td>
            <th scope="row">{entry.name}<small className="ranking-class">{classes[entry.classId]?.name ?? '—'}</small></th>
            <td>{formatTime(entry.seconds)}</td><td>{entry.kills}</td><td>{entry.score.toLocaleString('pt-BR')}</td></tr>
        ))}</tbody>
      </table>}
      <p className="ranking-refresh">Atualização automática a cada 5 segundos</p>
    </section>
  )
}
