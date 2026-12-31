import type { ClassId } from './classes'
import type { Replay } from './match'
import rules from './rules.json'
import type { EquipmentLoadout } from './equipment'
import type { MapId } from './maps'
import type { ActiveLoadout } from './activeSkills'
import type { TalentSnapshot } from './talents'
import type { WeaponChoice } from './weapons'

export type GameSetup = { seed: number; classId: ClassId; replay: Replay; equipment?: Readonly<EquipmentLoadout>; mapId?: MapId; activeLoadout?: ActiveLoadout; talents?: TalentSnapshot; weaponPlan?:readonly WeaponChoice[] }
export const competitive = { mode: 'competitive', rulesVersion: rules.version, engineVersion: 1 } as const
export type CompetitiveSession = typeof competitive & { id: string; game: Omit<GameSetup, 'equipment' | 'mapId' | 'activeLoadout' | 'talents' | 'weaponPlan'> & { equipment?: never; mapId?: 'classic'; activeLoadout?:never; talents?:never; weaponPlan?:never } }
export type Session = CompetitiveSession | { mode: 'adventure'; localId: string; game: GameSetup }

export function gameSetup(seed: number, classId: ClassId): Pick<GameSetup, 'seed' | 'classId' | 'replay'> {
  return { seed, classId, replay: { ticks: 0, commands: [], choices: [] } }
}

export function classicGameMap(game: { mapId?: unknown; activeLoadout?: unknown; talents?:unknown; weaponPlan?:unknown; replay?: { mapId?: unknown; activeVersion?:unknown; activeLoadout?:unknown; comboVersion?:unknown; talentVersion?:unknown; talents?:unknown; hybridVersion?:unknown; weaponPlan?:unknown; refinementVersion?:unknown } }) {
  return game.replay?.refinementVersion===undefined&&game.weaponPlan===undefined&&game.replay?.hybridVersion===undefined&&game.replay?.weaponPlan===undefined&&game.talents===undefined&&game.replay?.talentVersion===undefined&&game.replay?.talents===undefined&&game.activeLoadout === undefined && game.replay?.activeVersion === undefined && game.replay?.activeLoadout === undefined && game.replay?.comboVersion === undefined && (game.mapId === undefined || game.mapId === 'classic')
    && (game.replay?.mapId === undefined || game.replay.mapId === 'classic')
}

// Only the legacy competitive protocol may omit this metadata.
export function compatible(data: { mode?: unknown; rulesVersion?: unknown; engineVersion?: unknown }) {
  if (data.mode === undefined && data.rulesVersion === undefined && data.engineVersion === undefined) return true
  return data.mode === competitive.mode && data.rulesVersion === competitive.rulesVersion
    && data.engineVersion === competitive.engineVersion
}
