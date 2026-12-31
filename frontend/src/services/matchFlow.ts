import type { MatchStatus } from '../game/matchStatus'
import type { ClassId } from '../game/classes'
import { isCompetitiveClassId } from '../game/classes'
import { gameSetup, classicGameMap } from '../game/session'
import { isMapId } from '../game/maps'
import type { MapId } from '../game/maps'
import type { Session } from '../game/session'
import { openMatch, finalize } from './matches'
import { playerToken, savePendingResult } from './storage'
import { readPlayerSave, recordMatch, characterBuild } from './playerSave'
import { validTalentKit } from '../game/talents'
import type { ActiveLoadout } from '../game/activeSkills'

export async function beginSession(mode: Session['mode'], player: string, classId: ClassId, mapId: MapId = 'classic', activeLoadout?:ActiveLoadout): Promise<Session> {
  if (!isMapId(mapId)) throw Error('Mapa inválido.')
  if (mode === 'adventure') {
    const seed = crypto.getRandomValues(new Uint32Array(1))[0]
    const localId = Array.from(crypto.getRandomValues(new Uint8Array(16)),
      byte => byte.toString(16).padStart(2, '0')).join('')
    const data=readPlayerSave().data
    const equipment = Object.freeze({ ...data.equipment[classId] })
    const build=characterBuild(data,classId)
    const talents=Object.freeze({...build,nodes:Object.freeze([...build.nodes])})
    const weaponPlan=Object.freeze([...data.weaponPlans[classId]])
    const game = gameSetup(seed, classId)
    game.replay.refinementVersion=1
    const chosen = activeLoadout ?? data.talents[classId].kit
    if (!validTalentKit(classId,talents,chosen)) throw Error('Habilidades incompatíveis ou bloqueadas.')
    const kit = Object.freeze([...chosen]) as ActiveLoadout
    if (mapId !== 'classic') game.replay.mapId = mapId
    return { mode, localId, game: { ...game, equipment, activeLoadout:kit,talents,weaponPlan, ...(mapId !== 'classic' ? { mapId } : {}) } }
  }
  if (mapId !== 'classic') throw Error('Este mapa está disponível somente na aventura.')
  if (!isCompetitiveClassId(classId)) throw Error('Esta classe está disponível somente na aventura.')
  return openMatch(player, classId, playerToken())
}

export async function finishSession(session: Session, status: MatchStatus, player: string,
  onQueue: (ahead: number | null) => void, onSaveFailure: () => void = () => {}): Promise<number | null> {
  if (session.mode !== 'competitive') {
    if (!recordMatch(session, status, null)) onSaveFailure()
    return null
  }
  if (!classicGameMap(session.game) || !isCompetitiveClassId(session.game.classId) || status.classId !== session.game.classId)
    throw Error('Sessão incompatível.')
  savePendingResult({ session, status, player })
  const score = await finalize(session, status, onQueue)
  if (!recordMatch(session, status, score)) onSaveFailure()
  savePendingResult(null)
  return score
}
