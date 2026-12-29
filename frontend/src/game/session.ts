import type { ClassId } from './classes'
import type { Replay } from './match'
import rules from './rules.json'
import type { EquipmentLoadout } from './equipment'

export type GameSetup = { seed: number; classId: ClassId; replay: Replay; equipment?: Readonly<EquipmentLoadout> }
export const competitive = { mode: 'competitive', rulesVersion: rules.version, engineVersion: 1 } as const
export type CompetitiveSession = typeof competitive & { id: string; game: Omit<GameSetup, 'equipment'> & { equipment?: never } }
export type Session = CompetitiveSession | { mode: 'adventure'; localId: string; game: GameSetup }

export function gameSetup(seed: number, classId: ClassId): Omit<GameSetup, 'equipment'> {
  return { seed, classId, replay: { ticks: 0, commands: [], choices: [] } }
}

// Only the legacy competitive protocol may omit this metadata.
export function compatible(data: { mode?: unknown; rulesVersion?: unknown; engineVersion?: unknown }) {
  if (data.mode === undefined && data.rulesVersion === undefined && data.engineVersion === undefined) return true
  return data.mode === competitive.mode && data.rulesVersion === competitive.rulesVersion
    && data.engineVersion === competitive.engineVersion
}
