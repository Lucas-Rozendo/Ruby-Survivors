import type { ClassId } from './classes'
import rules from './rules.json'
import { equippedStats, effectiveCriticalChance } from './combat'
import type { Progress } from './combat'
import { armorReduction, criticalDamage, isUpgrade, regeneration, xpForLevel } from './progression'
import type { Acquired, Choice, Upgrade } from './progression'
import { agilityScale, buffSeconds, furyScale, movementSpeed, protectionScale, timedBuffs } from './rareDrops'
import type { BuffTimers } from './rareDrops'
import { elapsedSeconds, enemiesConfig, survivalConfig } from './survival'
import type { Enemy, Survival, SurvivalStatus } from './survival'
import type { Weapon } from './weapons'
import type { EquipmentLoadout } from './equipment'
import { equipmentSnapshot } from './equipment'
import { isSkill, relicArmor } from './skills'
import type { EquipmentReward } from './equipmentLoot'
import type { SkillRanks } from './skills'
import { specializationModifiers } from './specializations'
import type { SpecializationId } from './specializations'
import { summonLimit } from './necromancy'
import { explorationHint } from './cemeteryExploration'
import { forestHint } from './forestExploration'
import { mineHint } from './mineExploration'
import { catacombHint } from './catacombExploration'
import { coreOpen } from './golemEncounter'

export type MatchStatus = SurvivalStatus & {
  maxHealth: number; kills: number; level: number; xp: number; xpNeeded: number
  offers: { id: Choice; rank: number }[]
  bossesDefeated: number
  classId: ClassId
  weapon: Weapon
  upgradeRanks: Readonly<Record<Upgrade, number>>
  skillRanks: Readonly<SkillRanks>
  acquired: Readonly<Acquired>
  buffs: BuffTimers
  specialCharge: number
  dodgeCooldown: number
  boss: { name: string; health: number; maxHealth: number; phase?:number; vulnerable?:boolean } | null
  choiceSeconds: number
  equipment?: Readonly<EquipmentLoadout>
  loot?: EquipmentReward[]
  lootCount?: number
  eliteRewards?: number
  summonCount?: number
  summonLimit?: number
  specialization?: SpecializationId | null
  explorationHint?: string
}

export function activeBoss(survival: Survival) {
  let minor: Enemy | undefined
  for (const enemy of survival.enemies) {
    if (enemy.kind === 'golem') return enemy
    if (enemy.kind === 'miniboss') minor = enemy
  }
  return minor
}

export function matchStatus(combat: Progress, survival: Survival,
  choiceSeconds: number = survivalConfig.choiceSeconds, enemy = activeBoss(survival)): MatchStatus {
  const boss = enemy ? { name: enemiesConfig[enemy.kind].name, health: Math.ceil(enemy.health),
    maxHealth: enemy.maxHealth,...(enemy.golemEncounter?{phase:enemy.golemEncounter.phase,vulnerable:coreOpen(enemy,survival.elapsed)}:{}) } : null
  return {
    health: survival.health, maxHealth: combat.maxHealth, ended: survival.ended,
    seconds: elapsedSeconds(survival), kills: combat.kills, level: combat.level,
    xp: combat.xp, xpNeeded: xpForLevel(combat.level),
    offers: combat.offers.map(id => ({ id, rank: isUpgrade(id) ? combat.ranks[id] : isSkill(id) ? combat.skillRanks[id] : 0 })),
    bossesDefeated: combat.bossesDefeated, boss, choiceSeconds,
    classId: combat.classId, specialCharge: combat.specialCharge,
    dodgeCooldown: dodgeCooldown(survival),
    buffs: {
      fury: buffSeconds(survival.buffs.fury, survival.elapsed),
      agility: buffSeconds(survival.buffs.agility, survival.elapsed),
      protection: buffSeconds(survival.buffs.protection, survival.elapsed),
    },
    weapon: combat.weapon, acquired: combat.acquired, upgradeRanks: { ...combat.ranks }, skillRanks: { ...combat.skillRanks },
    equipment: combat.equipment.slots,
    ...(survival.exploration ? { explorationHint: explorationHint(survival.exploration) } : {}),
    ...(survival.forest ? { explorationHint: forestHint(survival.forest,survival.elapsed) } : {}),
    ...(survival.mine ? { explorationHint: mineHint(survival.mine,survival.elapsed) } : {}),
    ...(survival.catacomb ? { explorationHint: catacombHint(survival.catacomb,survival.elapsed) } : {}),
    ...(combat.necromancy ? { summonCount: combat.necromancy.summons.length, summonLimit: summonLimit(combat.specialization) } : {}),
    ...(combat.specializationsEnabled ? { specialization: combat.specialization } : {}),
    ...(combat.equipmentLoot ? { loot: combat.equipmentLoot.rewards.map(item => ({ ...item })),
      lootCount: combat.equipmentLoot.count, eliteRewards: combat.equipmentLoot.eliteRewards } : {}),
  }
}

export function inventoryStats({ weapon, classId, upgradeRanks: ranks, skillRanks, maxHealth, buffs, equipment, specialization }: MatchStatus) {
  const gear = equipmentSnapshot(classId, equipment)
  const spec = specializationModifiers(specialization)
  const stats = equippedStats({ weapon, classId, ranks, equipment: gear, specialization })
  return {
    ...stats,
    damage: stats.damage * furyScale(buffs.fury > 0),
    attacksPerSecond: agilityScale(buffs.agility > 0) / stats.interval,
    speed: movementSpeed(ranks.boots, buffs.agility > 0) * (1 + gear.bonuses.speed) * spec.movement,
    regen: regeneration(maxHealth, ranks.regen),
    crit: effectiveCriticalChance(classId, ranks.crit, gear.bonuses.crit, specialization),
    multiplier: criticalDamage(ranks.critPower),
    reduction: 1 - (1 - armorReduction(ranks.armor) - relicArmor(skillRanks) - gear.bonuses.armor - spec.armor) * protectionScale(buffs.protection > 0),
  }
}

export function hudChanged(reported: MatchStatus, combat: Progress, survival: Survival, boss: Enemy | undefined) {
  return survival.ended || combat.offers.length > 0 || reported.kills !== combat.kills || reported.xp !== combat.xp
    || reported.health !== survival.health || reported.seconds !== elapsedSeconds(survival)
    || reported.specialCharge !== combat.specialCharge
    || reported.dodgeCooldown !== dodgeCooldown(survival)
    || reported.lootCount !== combat.equipmentLoot?.count
    || (survival.exploration !== undefined && reported.explorationHint !== explorationHint(survival.exploration))
    || (survival.forest !== undefined && reported.explorationHint !== forestHint(survival.forest,survival.elapsed))
    || (survival.mine !== undefined && reported.explorationHint !== mineHint(survival.mine,survival.elapsed))
    || (survival.catacomb !== undefined && reported.explorationHint !== catacombHint(survival.catacomb,survival.elapsed))
    || reported.summonCount !== combat.necromancy?.summons.length
    || (combat.necromancy !== undefined && reported.summonLimit !== summonLimit(combat.specialization))
    || timedBuffs.some(id => reported.buffs[id] !== buffSeconds(survival.buffs[id], survival.elapsed))
    || reported.boss?.name !== (boss && enemiesConfig[boss.kind].name)
    || (boss !== undefined && reported.boss?.health !== Math.ceil(boss.health))
    || (boss?.golemEncounter!==undefined&&(reported.boss?.phase!==boss.golemEncounter.phase||reported.boss?.vulnerable!==coreOpen(boss,survival.elapsed)))
}

// Ten HUD updates per second during recharge; readiness is exact at tick zero.
function dodgeCooldown(survival: Survival) {
  return Math.ceil(survival.dodge.cooldown * 10 / rules.hz) / 10
}
