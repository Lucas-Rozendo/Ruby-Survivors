import rules from './rules.json'
import { classes } from './classes'
import type { ClassId } from './classes'
import { archerCombat } from './archerRules'

export const maxArcDegrees = 275
export const weaponTip = { sword: 29, axe: 31, spear: 39, staff: 22, ray: 30, cataclysm: 31, bow: 12, shadowStaff: 25 }
export const weaponGrip = { forward: 9, height: 16 }

export type WeaponId = keyof typeof rules.weapons | 'bow' | 'shadowStaff'
export type WeaponPath = keyof typeof rules.weaponEvolution.paths
export type WeaponChoice = WeaponId | WeaponPath
export type Weapon = { id: WeaponId; tier: number; paths: Record<WeaponPath, number> }
type WeaponSpecificUpgrade = 'double' | 'pierce' | 'arc'
export type WeaponRanks = Readonly<Record<WeaponSpecificUpgrade | 'power' | 'cast' | 'range', number>>
export type WeaponConversion = { stat: 'range' | 'width' | 'blast'; bonus: number }
type WeaponRule = {
  name: string; description: string
  conversions: Partial<Record<WeaponSpecificUpgrade, WeaponConversion>>
  damage?: number; range?: number; attackInterval?: number; windup?: number; swingDuration?: number
  arcDegrees?: number; width?: number; speed?: number; blastRadius?: number
}

export const weapons: Record<WeaponId, WeaponRule> = {
  ...(rules.weapons as Record<keyof typeof rules.weapons, WeaponRule>),
  shadowStaff: { name: 'Cetro do Ossário', description: 'Projétil sombrio manual que marca e desperta sentinelas.', conversions: {} },
  bow: { name: 'Arco do Véu', description: 'Disparo preciso com preparação curta e perfuração de um alvo adicional.',
    conversions: {}, speed: archerCombat.speed, windup: archerCombat.windup, swingDuration: archerCombat.sweep },
}

export function weaponConversion(weapon: WeaponId, id: keyof typeof rules.upgrades) {
  const conversions = weapons[weapon].conversions
  return Object.hasOwn(conversions, id) ? conversions[id as WeaponSpecificUpgrade] : undefined
}
export const weaponPaths = rules.weaponEvolution.paths
const choices: Record<ClassId, readonly WeaponId[]> = {
  mage: rules.weaponsByClass.mage as WeaponId[],
  knight: rules.weaponsByClass.knight as WeaponId[],
  archer: ['bow'], necromancer: ['shadowStaff'],
}
const weaponPathIds = Object.keys(weaponPaths) as WeaponPath[]
export const isWeapon = (id: string): id is WeaponId => Object.hasOwn(weapons, id)
export const isWeaponPath = (id: string): id is WeaponPath => Object.hasOwn(weaponPaths, id)

export function weaponOffers(classId: ClassId, level: number): readonly WeaponChoice[] | undefined {
  const levels = rules.progression.weaponEvolutionLevels
  if (level === levels[0] && choices[classId].length > 1) return choices[classId]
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

export const permanentWeaponLevels=rules.progression.weaponEvolutionLevels
export function validWeaponPlan(hero:ClassId,level:number,plan:unknown):plan is readonly WeaponChoice[] {
  return Array.isArray(plan)&&plan.length<=permanentWeaponLevels.length&&plan.every((choice,i)=>
    level>=permanentWeaponLevels[i]&&Boolean(weaponOffers(hero,permanentWeaponLevels[i])?.includes(choice)))
}
export function plannedWeapon(hero:ClassId,plan:readonly WeaponChoice[]){return plan.reduce(evolveWeapon,startingWeapon(hero))}

export function weaponStats(weapon: Weapon, classId: ClassId, ranks: WeaponRanks) {
  const rule = weapons[weapon.id]
  const base = classes[classId]
  // Derive conversions from the original ranks, so later evolutions never award them again.
  let rangeBonus = ranks.range * rules.combat.rangeBonus
  let width = rule.width ?? 0
  let blast = rule.blastRadius ?? 0
  for (const key in rule.conversions) {
    const id = key as WeaponSpecificUpgrade
    const conversion = rule.conversions[id]!
    const bonus = ranks[id] * conversion.bonus
    if (conversion.stat === 'range') rangeBonus += bonus
    else if (conversion.stat === 'width') width += bonus
    else blast += bonus
  }
  const reachScale = 1 + weapon.paths.weaponReach * weaponPaths.weaponReach.bonus
  const damageScale = 1 + weapon.tier * rules.weaponEvolution.tierDamage
    + weapon.paths.weaponForce * weaponPaths.weaponForce.bonus
  return {
    damage: (rule.damage ?? base.damage) * (1 + ranks.power * rules.upgrades.power.bonus) * damageScale,
    range: (rule.range ?? base.range) * (1 + rangeBonus) * reachScale,
    interval: (rule.attackInterval ?? base.attackInterval)
      / (1 + ranks.cast * rules.upgrades.cast.bonus + weapon.paths.weaponTempo * weaponPaths.weaponTempo.bonus),
    windup: rule.windup ?? classes.knight.windup,
    sweep: rule.swingDuration ?? classes.knight.swingDuration,
    arc: Math.min(maxArcDegrees, (rule.arcDegrees ?? classes.knight.arcDegrees) * (1 + (rule.conversions.arc ? 0 : ranks.arc) * rules.upgrades.arc.bonus))
      * Math.PI / 180,
    width,
    speed: rule.speed ?? rules.combat.shotSpeed,
    blast: blast * reachScale,
    projectiles: weapon.id === 'staff' ? staffProjectiles(weapon, ranks.double) : 1,
    extraHits: weapon.id === 'staff' ? ranks.pierce : weapon.id === 'bow' ? archerCombat.pierce + ranks.pierce : 0,
  }
}

export function staffProjectiles(weapon: Weapon, extra = 0) {
  return Math.min(rules.weaponEvolution.maxStaffProjectiles, 1 + weapon.tier + extra)
}
