import type { ClassId } from '../game/classes'

export type RankingEntry = {
  position: number
  name: string
  score: number
  seconds: number
  kills: number
  level: number
  bosses: number
  classId: ClassId
}

export async function loadRanking(signal?: AbortSignal): Promise<RankingEntry[]> {
  const response = await fetch('/api/ranking', { signal })
  const payload = await response.json()
  if (!response.ok) throw Error(payload.error || 'Não foi possível carregar o ranking.')
  return payload.results
}
