import rules from './rules.json'

export const rareDrops = rules.progression.rareDrops
export const crystalRules = rareDrops.crystals
export type RareCrystal = keyof typeof crystalRules
type TimedBuff = Exclude<RareCrystal, 'energy'>
export const timedBuffs = ['fury', 'agility', 'protection'] as const
export const emptyBuffs = () => ({ fury: 0, agility: 0, protection: 0 })
export type BuffTimers = Record<TimedBuff, number>

const crystalIds = [...timedBuffs, 'energy'] as const
export function rollRareCrystal(roll: number): RareCrystal | undefined {
  let threshold = 0
  for (const id of crystalIds) {
    threshold += crystalRules[id].chance
    if (roll < threshold) return id
  }
}

export function buffSeconds(expires: number, elapsed: number) {
  return Math.max(0, Math.ceil(expires - elapsed - 1e-8))
}

export const buffActive = (expires: number, elapsed: number) => expires - elapsed > 1e-8
export const furyScale = (active: boolean) => active ? 1 + crystalRules.fury.bonus : 1
export const agilityScale = (active: boolean) => active ? 1 + crystalRules.agility.bonus : 1
export const protectionScale = (active: boolean) => active ? 1 - crystalRules.protection.bonus : 1
export const movementSpeed = (boots: number, agility: boolean) =>
  rules.arena.speed * (1 + boots * rules.arena.bootsBonus) * agilityScale(agility)
