import rules from './rules.json'
import { classes, specialCost } from './classes'
import type { ClassId } from './classes'
import type { Progress } from './combat'
import { effect } from './effects'
import type { Vector } from './movement'
import type { Survival } from './survival'
import { evolveWeapon, isWeapon, isWeaponPath, weaponConversion, weaponOffers } from './weapons'
import type { WeaponChoice } from './weapons'

export const upgrades = rules.upgrades
export const reserves = rules.reserves

export type Upgrade = keyof typeof upgrades
export type Choice = Upgrade | keyof typeof reserves | WeaponChoice
export const isUpgrade = (id: Choice): id is Upgrade => Object.hasOwn(upgrades, id)
export type Acquired = Partial<Record<Upgrade | keyof typeof reserves, number>>

const progression = rules.progression
export const criticalChance = (rank: number) => progression.criticalChance + rank * upgrades.crit.bonus
export const criticalDamage = (rank: number) => progression.criticalDamage + rank * upgrades.critPower.bonus
export const vitalityBonus = (id: ClassId) => Math.round(classes[id].health * upgrades.vitality.bonus)
export const armorReduction = (rank: number) => rank * upgrades.armor.bonus
export const regeneration = (max: number, rank: number) => max * rank * upgrades.regen.bonus

export function xpForLevel(level: number) {
  const early = Math.min(level, progression.advancedAt) - 1
  const late = Math.max(0, level - progression.advancedAt)
  return progression.firstLevelXp + early + Math.floor(early ** 2 / progression.curveDivisor)
    + late * progression.advancedStep + Math.floor(late ** 2 / progression.advancedCurveDivisor)
}

export function upgradeLimit(id: Upgrade, level: number) {
  const rule = upgrades[id]
  return level > progression.advancedAt && 'lateMax' in rule ? rule.lateMax : rule.max
}

const upgradeIds = Object.keys(upgrades) as Upgrade[]
const reserveIds = Object.keys(reserves) as (keyof typeof reserves)[]
export const emptyUpgradeRanks = () => Object.fromEntries(upgradeIds.map(id => [id, 0])) as Record<Upgrade, number>

export function drawUpgrades(combat: Progress): Choice[] {
  const excluded: readonly string[] = classes[combat.classId].excludedUpgrades
  const pool = upgradeIds.filter(id => combat.ranks[id] < upgradeLimit(id, combat.level)
    && !excluded.includes(id) && !weaponConversion(combat.weapon.id, id))
  const fallback = reserveIds.slice()
  return Array.from({ length: 3 }, () => {
    const options: Choice[] = pool.length ? pool : fallback
    return options.splice(Math.floor(combat.random() * options.length), 1)[0]
  })
}

export function offerLevel(combat: Progress, player: Vector) {
  const needed = xpForLevel(combat.level)
  if (combat.xp < needed) return
  combat.xp -= needed
  combat.level++
  const evolution = weaponOffers(combat.classId, combat.level)
  combat.offers = evolution ? [...evolution] : drawUpgrades(combat)
  effect(combat, player, 'level', 0.65)
}

export function chooseUpgrade(combat: Progress, survival: Survival, player: Vector, id: Choice) {
  if (survival.ended || !combat.offers.includes(id)) return false
  if (!isWeapon(id) && !isWeaponPath(id)) {
    const count = isUpgrade(id) ? ++combat.ranks[id] : (combat.acquired[id] ?? 0) + 1
    // Preserve acquisition order and keep already published snapshots stable.
    combat.acquired = { ...combat.acquired, [id]: count }
  }
  if (isWeapon(id) || isWeaponPath(id)) {
    combat.weapon = evolveWeapon(combat.weapon, id)
    combat.shots.length = 0
    combat.swing = null
  } else if (id === 'vitality') {
    const bonus = vitalityBonus(combat.classId)
    combat.maxHealth += bonus
    survival.health += bonus
  } else if (id === 'armor') {
    survival.damageReduction = armorReduction(combat.ranks.armor)
  } else if (id === 'mend') {
    const amount = Math.round(combat.maxHealth * reserves.mend.bonus)
    const restored = Math.min(amount, combat.maxHealth - survival.health)
    survival.health += restored
    survival.healReserve += amount - restored
  } else if (id === 'surge') {
    const amount = specialCost * reserves.surge.bonus
    const filled = Math.min(amount, specialCost - combat.specialCharge)
    combat.specialCharge += filled
    combat.energyReserve += amount - filled
  } else if (id === 'ward') {
    survival.wards++
  }
  combat.offers = []
  offerLevel(combat, player)
  return true
}
