import type { MatchStatus } from '../game/matchStatus'
import type { ClassId } from '../game/classes'
import { gameSetup } from '../game/session'
import type { Session } from '../game/session'
import { openMatch, finalize } from './matches'
import { playerToken, savePendingResult } from './storage'

export async function beginSession(mode: Session['mode'], player: string, classId: ClassId): Promise<Session> {
  if (mode === 'adventure') {
    const seed = crypto.getRandomValues(new Uint32Array(1))[0]
    return { mode, game: gameSetup(seed, classId) }
  }
  return openMatch(player, classId, playerToken())
}

export async function finishSession(session: Session, status: MatchStatus, player: string,
  onQueue: (ahead: number | null) => void): Promise<number | null> {
  if (session.mode !== 'competitive') return null
  savePendingResult({ session, status, player })
  const score = await finalize(session, status, onQueue)
  savePendingResult(null)
  return score
}
