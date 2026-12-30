import type { ClassId } from './classes'
import type { Replay } from './match'
import rules from './rules.json'
import type { EquipmentLoadout } from './equipment'
import type { MapId } from './maps'

export type GameSetup = { seed: number; classId: ClassId; replay: Replay; equipment?: Readonly<EquipmentLoadout>; mapId?: MapId }
export const competitive = { mode: 'competitive', rulesVersion: rules.version, engineVersion: 1 } as const
export type CompetitiveSession = typeof competitive & { id: string; game: Omit<GameSetup, 'equipment' | 'mapId'> & { equipment?: never; mapId?: 'classic' } }
export type Session = CompetitiveSession | { mode: 'adventure'; localId: string; game: GameSetup }

export function gameSetup(seed: number, classId: ClassId): Pick<GameSetup, 'seed' | 'classId' | 'replay'> {
  return { seed, classId, replay: { ticks: 0, commands: [], choices: [] } }
}

export function classicGameMap(game: { mapId?: unknown; replay?: { mapId?: unknown } }) {
  return (game.mapId === undefined || game.mapId === 'classic')
    && (game.replay?.mapId === undefined || game.replay.mapId === 'classic')
}

// Only the legacy competitive protocol may omit this metadata.
export function compatible(data: { mode?: unknown; rulesVersion?: unknown; engineVersion?: unknown }) {
  if (data.mode === undefined && data.rulesVersion === undefined && data.engineVersion === undefined) return true
  return data.mode === competitive.mode && data.rulesVersion === competitive.rulesVersion
    && data.engineVersion === competitive.engineVersion
}
