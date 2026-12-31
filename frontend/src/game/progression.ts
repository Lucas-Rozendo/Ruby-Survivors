import rules from './rules.json'
import { classes, specialCost } from './classes'
import type { ClassId } from './classes'
import type { Progress } from './combat'
import { effect } from './effects'
import type { Vector } from './movement'
import type { Survival } from './survival'
import { evolveWeapon, isWeapon, isWeaponPath, weaponOffers } from './weapons'
import type { WeaponChoice } from './weapons'
import { canAcquireOrbit, canAcquireSkill, isSkill, relicArmor, relicHealthBonus, skillIds } from './skills'
import type { SkillId } from './skills'
import { isSpecialization, specializationChoices, specializationLevel, specializationModifiers } from './specializations'
import type { SpecializationId } from './specializations'
import { expeditionXp, expeditionThresholds, expeditionInterval } from './hybridProgression'

export const upgrades = rules.upgrades
export const reserves = rules.reserves

export type Upgrade = keyof typeof upgrades
export type Choice = Upgrade | keyof typeof reserves | WeaponChoice | SkillId | SpecializationId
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
  const pool = upgradeIds.filter(id => id !== 'orbit' && combat.ranks[id] < upgradeLimit(id, combat.level)
    && !excluded.includes(id))
  const skillPool: Choice[] = skillIds.filter(id => canAcquireSkill(combat, id)&&(!combat.hybrid||id!=='ashSeal'&&id!=='runicShard'||combat.actives?.slots.includes(id)))
  if (combat.ranks.orbit < upgradeLimit('orbit', combat.level) && canAcquireOrbit(combat)) skillPool.unshift('orbit')
  const fallback = reserveIds.slice()
  return Array.from({ length: 3 }, (_, index) => {
    const options: Choice[] = skillPool.length && (index === 0 || !pool.length) ? skillPool : pool.length ? pool : fallback
    return options.splice(Math.floor(combat.random() * options.length), 1)[0]
  })
}

export const nextLevelXp=(combat:Progress)=>combat.hybrid?expeditionXp(combat.level):xpForLevel(combat.level)
export function offerLevel(combat: Progress, player: Vector,elapsed=0) {
  const needed = nextLevelXp(combat)
  if(combat.hybrid){
    const tick=Math.round(elapsed*rules.hz)
    if(combat.offers.length||combat.level>expeditionThresholds.length||tick-combat.hybrid.lastOfferTick<expeditionInterval)return
    if(combat.xp<needed)return
    combat.hybrid.lastOfferTick=tick
    combat.xp-=needed;combat.level++;combat.offers=drawUpgrades(combat)
    effect(combat,player,'level',.65)
    return
  }
  if (combat.xp < needed) return
  combat.xp -= needed
  combat.level++
  const evolution = weaponOffers(combat.classId, combat.level)
  combat.offers = combat.specializationsEnabled && !combat.treeModifiers && combat.level === specializationLevel && !combat.specialization
    ? [...specializationChoices[combat.classId]] : evolution ? [...evolution] : drawUpgrades(combat)
  effect(combat, player, 'level', 0.65)
}

export function chooseUpgrade(combat: Progress, survival: Survival, player: Vector, id: Choice) {
  if (survival.ended || !combat.offers.includes(id)) return false
  if (isSpecialization(id)) {
    if (!combat.specializationsEnabled || combat.treeModifiers || combat.specialization || combat.level !== specializationLevel
      || !specializationChoices[combat.classId].includes(id)) return false
    combat.specialization = id
    const spec = specializationModifiers(id)
    combat.maxHealth += spec.health
    survival.health += spec.health
    survival.damageReduction += spec.armor
    combat.offers = []
    offerLevel(combat, player,survival.elapsed)
    return true
  }
  if (isSkill(id)) {
    if (!canAcquireSkill(combat, id)) return false
    combat.skillRanks = { ...combat.skillRanks, [id]: combat.skillRanks[id] + 1 }
  } else if (isUpgrade(id)) {
    if (combat.ranks[id] >= upgradeLimit(id, combat.level) || (id === 'orbit' && !canAcquireOrbit(combat))) return false
  }
  if (!isSkill(id) && !isWeapon(id) && !isWeaponPath(id)) {
    const count = isUpgrade(id) ? ++combat.ranks[id] : (combat.acquired[id] ?? 0) + 1
    // Preserve acquisition order and keep already published snapshots stable.
    combat.acquired = { ...combat.acquired, [id]: count }
  }
  if (isWeapon(id) || isWeaponPath(id)) {
    combat.weapon = evolveWeapon(combat.weapon, id)
    combat.shots.length = 0
    combat.swing = null
  } else if (id === 'vitality' || id === 'rubyHeart') {
    const bonus = id === 'vitality' ? vitalityBonus(combat.classId) : relicHealthBonus(combat.classId)
    combat.maxHealth += bonus
    survival.health += bonus
  } else if (id === 'armor' || id === 'ironSigil') {
    survival.damageReduction = armorReduction(combat.ranks.armor) + relicArmor(combat.skillRanks) + combat.equipment.bonuses.armor
      + (combat.treeModifiers??specializationModifiers(combat.specialization)).armor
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
  offerLevel(combat, player,survival.elapsed)
  return true
}
