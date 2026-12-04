import rules from './rules.json'
import { classes } from './classes'
import type { ClassId } from './classes'

export const weaponTip = { sword: 29, axe: 31, spear: 39, staff: 22, ray: 30, cataclysm: 31 }
export const weaponGrip = { forward: 9, height: 16 }

export type WeaponId = keyof typeof rules.weapons
export type WeaponPath = keyof typeof rules.weaponEvolution.paths
export type WeaponChoice = WeaponId | WeaponPath
export type Weapon = { id: WeaponId; tier: number; paths: Record<WeaponPath, number> }
type WeaponRule = {
  name: string; description: string; excludedUpgrades: readonly string[]
  damage?: number; range?: number; attackInterval?: number; windup?: number; swingDuration?: number
  arcDegrees?: number; width?: number; speed?: number; blastRadius?: number
}

export const weapons: Record<WeaponId, WeaponRule> = rules.weapons
export const weaponPaths = rules.weaponEvolution.paths
const choices: Record<ClassId, readonly WeaponId[]> = {
  mage: rules.weaponsByClass.mage as WeaponId[],
  knight: rules.weaponsByClass.knight as WeaponId[],
}
const weaponPathIds = Object.keys(weaponPaths) as WeaponPath[]
export const isWeapon = (id: string): id is WeaponId => Object.hasOwn(weapons, id)
export const isWeaponPath = (id: string): id is WeaponPath => Object.hasOwn(weaponPaths, id)

export function weaponOffers(classId: ClassId, level: number): readonly WeaponChoice[] | undefined {
  const levels = rules.progression.weaponEvolutionLevels
  if (level === levels[0]) return choices[classId]
  if (levels.includes(level)) return weaponPathIds
}

export function startingWeapon(classId: ClassId): Weapon {
  return { id: choices[classId][0], tier: 0, paths: { weaponForce: 0, weaponReach: 0, weaponTempo: 0 } }
}

export function evolveWeapon(weapon: Weapon, choice: WeaponChoice): Weapon {
  if (isWeapon(choice)) return { ...weapon, id: choice, tier: weapon.tier + 1 }
  return { ...weapon, tier: weapon.tier + 1,
    paths: { ...weapon.paths, [choice]: weapon.paths[choice] + 1 } }
}

export function weaponStats(weapon: Weapon, classId: ClassId, power = 0, cast = 0, range = 0, arc = 0) {
  const rule = weapons[weapon.id]
  const base = classes[classId]
  const reachScale = 1 + weapon.paths.weaponReach * weaponPaths.weaponReach.bonus
  const damageScale = 1 + weapon.tier * rules.weaponEvolution.tierDamage
    + weapon.paths.weaponForce * weaponPaths.weaponForce.bonus
  return {
    damage: (rule.damage ?? base.damage) * (1 + power * rules.upgrades.power.bonus) * damageScale,
    range: (rule.range ?? base.range) * (1 + range * rules.combat.rangeBonus) * reachScale,
    interval: (rule.attackInterval ?? base.attackInterval)
      / (1 + cast * rules.upgrades.cast.bonus + weapon.paths.weaponTempo * weaponPaths.weaponTempo.bonus),
    windup: rule.windup ?? classes.knight.windup,
    sweep: rule.swingDuration ?? classes.knight.swingDuration,
    arc: Math.min(275, (rule.arcDegrees ?? classes.knight.arcDegrees) * (1 + arc * rules.upgrades.arc.bonus))
      * Math.PI / 180,
    width: rule.width ?? 0,
    speed: rule.speed ?? rules.combat.shotSpeed,
    blast: (rule.blastRadius ?? 0) * reachScale,
  }
}

export function staffProjectiles(weapon: Weapon, extra = 0) {
  return Math.min(rules.weaponEvolution.maxStaffProjectiles, 1 + weapon.tier + extra)
}
