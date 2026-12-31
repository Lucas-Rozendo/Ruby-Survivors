import { useEffect, useState } from 'react'
import { ClassPortrait } from '../components/ClassPortrait'
import { ArenaArt } from '../components/ArenaArt'
import type { Session } from '../game/session'
import type { MatchStatus } from '../game/matchStatus'
import { loadRanking } from '../services/ranking'
import type { RankingEntry } from '../services/ranking'
import { classes } from '../game/classes'
import { formatTime } from '../formatTime'
import { EquipmentRewards } from '../components/EquipmentRewards'
import { getMap } from '../game/maps'
import type { MapId } from '../game/maps'
import { specializations } from '../game/specializations'
import { permanentXp, objectivesFor, masteredRegion } from '../game/hybridProgression'
import type { adventureReceiptProgress } from '../services/playerSave'

export function ResultPage({ player, mode, result, mapId, score, home, retry, ranking, equipment, lootSaved, retrySave,permanentProgress }: { player: string; mode: Session['mode']; result: MatchStatus; mapId?: MapId; score: number | null; home: () => void; retry: () => void; ranking: () => void
  equipment?: () => void; lootSaved?: boolean | null; retrySave?: () => void;permanentProgress?:ReturnType<typeof adventureReceiptProgress> }) {
  return (
    <section className="screen result" data-outcome={result.health === 0 ? "defeat" : "victory"} aria-labelledby="result-title">
      <ArenaArt />
      <div className="result-portrait"><ClassPortrait classId={result.classId}/></div>
      <h1 id="result-title">{result.health === 0 ? 'Fim da partida' : 'Você sobreviveu!'}</h1>
      <p className="result-identity">{player.trim() && player.trim() + ' · '}{classes[result.classId].name}</p>
      {mode === 'adventure' && <p>{getMap(mapId).name}</p>}
      {result.specialization && <p>{specializations[result.specialization].name}</p>}
      {mode === 'adventure' && <p>Resultado local da aventura. Esta partida não participa do ranking oficial.</p>}
      {mode==='adventure'&&result.hybrid&&<p className="result-progress" role="status">
        {permanentProgress?`+${permanentProgress.gained} XP permanente · Nível ${permanentProgress.level}${permanentProgress.levels?` · +${permanentProgress.levels} ponto(s) de habilidade`:''}.`:`${permanentXp({seconds:result.seconds,kills:result.kills,bosses:result.bossesDefeated,survived:result.health>0,elites:result.hybrid.elites,objectives:result.hybrid.objectives,mapId})} XP potencial (sujeito ao limite do personagem).`}
        {objectivesFor(mapId).length>0&&` Objetivos: ${result.hybrid.objectives.length}/${objectivesFor(mapId).length}.`}
        {masteredRegion(mapId,result.hybrid.objectives)&&' Região explorada: recompensa de perfil na primeira conclusão.'}
        {' '}{lootSaved===true?'Progresso salvo.':lootSaved===false?'Progresso ainda não salvo.':'Salvando progresso.'}
      </p>}
      <dl className="result-score"><dt>Tempo de sobrevivência</dt><dd>{formatTime(result.seconds)}</dd></dl>
      {mode === 'competitive' && score !== null && <p>Pontuação oficial <strong>{score.toLocaleString('pt-BR')}</strong></p>}
      <dl className="stats">
        <div><dt>Vida restante</dt><dd>{result.health} HP</dd></div>
        <div><dt>{result.hybrid?'Nível da expedição':'Nível'}</dt><dd>{result.level}</dd></div>
        <div><dt>Abates</dt><dd>{result.kills}</dd></div>
        <div><dt>Chefões derrotados</dt><dd>{result.bossesDefeated}</dd></div>
      </dl>
      {mode === 'adventure' && result.loot !== undefined && <section className="result-loot">
        <h2>Espólios da aventura</h2>
        <EquipmentRewards loot={result.loot} elites={result.eliteRewards} />
        {result.loot.length > 0 && <p role="status">{lootSaved === true ? 'Itens guardados no arsenal.' : lootSaved === false
          ? 'Os itens ainda não foram salvos. Tente novamente antes de sair.' : 'Salvando equipamentos…'}</p>}
        {lootSaved === false && <button type="button" onClick={retrySave}>Tentar salvar novamente</button>}
        {lootSaved === true && <button type="button" onClick={equipment}>Abrir arsenal</button>}
      </section>}
      <button className="primary" onClick={retry}>Jogar novamente</button>
      <div className="actions"><button onClick={home}>Menu</button>{mode === 'competitive' && <button onClick={ranking}>Ranking</button>}</div>
    </section>
  )
}

export function RankingPage({ home }: { home: () => void }) {
  const [rows, setRows] = useState<RankingEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let request: AbortController | undefined
    let timer: number | undefined
    const refresh = async () => {
      if (document.hidden || request) return
      const current = new AbortController()
      request = current
      try {
        const result = await loadRanking(current.signal)
        if (!current.signal.aborted) { setRows(result); setError(''); setLoading(false) }
      } catch (reason) {
        if (!current.signal.aborted) {
          setError(reason instanceof Error ? reason.message : 'Não foi possível carregar o ranking.')
          setLoading(false)
        }
      } finally {
        if (request === current) {
          request = undefined
          if (!document.hidden) timer = window.setTimeout(refresh, 5000)
        }
      }
    }
    const visibility = () => {
      window.clearTimeout(timer)
      if (document.hidden) {
        request?.abort()
        request = undefined
      } else void refresh()
    }
    document.addEventListener('visibilitychange', visibility)
    refresh()
    return () => {
      document.removeEventListener('visibilitychange', visibility)
      window.clearTimeout(timer)
      request?.abort()
      request = undefined
    }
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
