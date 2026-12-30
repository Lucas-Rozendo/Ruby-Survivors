import type { CompetitiveClassId } from '../game/classes'
import { isCompetitiveClassId } from '../game/classes'

export type RankingEntry = {
  position: number
  name: string
  score: number
  seconds: number
  kills: number
  level: number
  bosses: number
  classId: CompetitiveClassId
}

export async function loadRanking(signal?: AbortSignal): Promise<RankingEntry[]> {
  const response = await fetch('/api/ranking', { signal })
  const payload = await response.json()
  if (!response.ok) throw Error(payload.error || 'Não foi possível carregar o ranking.')
  return (payload.results as RankingEntry[]).filter(entry => isCompetitiveClassId(entry.classId))
}
