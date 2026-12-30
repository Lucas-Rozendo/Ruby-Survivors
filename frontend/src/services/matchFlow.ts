import type { MatchStatus } from '../game/matchStatus'
import type { ClassId } from '../game/classes'
import { isCompetitiveClassId } from '../game/classes'
import { gameSetup } from '../game/session'
import type { Session } from '../game/session'
import { openMatch, finalize } from './matches'
import { playerToken, savePendingResult } from './storage'
import { readPlayerSave, recordMatch } from './playerSave'

export async function beginSession(mode: Session['mode'], player: string, classId: ClassId): Promise<Session> {
  if (mode === 'adventure') {
    const seed = crypto.getRandomValues(new Uint32Array(1))[0]
    const localId = Array.from(crypto.getRandomValues(new Uint8Array(16)),
      byte => byte.toString(16).padStart(2, '0')).join('')
    const equipment = Object.freeze({ ...readPlayerSave().data.equipment[classId] })
    return { mode, localId, game: { ...gameSetup(seed, classId), equipment } }
  }
  if (!isCompetitiveClassId(classId)) throw Error('Esta classe está disponível somente na aventura.')
  return openMatch(player, classId, playerToken())
}

export async function finishSession(session: Session, status: MatchStatus, player: string,
  onQueue: (ahead: number | null) => void, onSaveFailure: () => void = () => {}): Promise<number | null> {
  if (session.mode !== 'competitive') {
    if (!recordMatch(session, status, null)) onSaveFailure()
    return null
  }
  if (!isCompetitiveClassId(session.game.classId) || status.classId !== session.game.classId)
    throw Error('Sessão incompatível.')
  savePendingResult({ session, status, player })
  const score = await finalize(session, status, onQueue)
  if (!recordMatch(session, status, score)) onSaveFailure()
  savePendingResult(null)
  return score
}
