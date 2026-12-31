import { createResonance, prime, trigger, resolveReactions } from './resonance'
import type { Element } from './resonance'
import rules from './rules.json'
import { agilityScale, buffActive, furyScale } from './rareDrops'
import type { RareCrystal } from './rareDrops'
import { orbitPositions, orbitRule } from './abilities'
import { ageEffects, effect } from './effects'
import type { Effect } from './effects'
import { collectLoot, dropLoot, heal } from './loot'
import { criticalChance, criticalDamage, emptyUpgradeRanks, offerLevel, upgrades } from './progression'
import type { Acquired, Choice } from './progression'
import { aimAngle } from './aim'
import { classes, specialCost } from './classes'
import type { ClassId } from './classes'
import type { Vector } from './movement'
import { createRandom } from './random'
import { contactDistance, struckEnemy } from './collisions'
import { enemiesConfig, isBoss } from './survival'
import type { Enemy, Survival } from './survival'
import { startingWeapon, weaponGrip, weaponStats, weaponTip } from './weapons'
import type { WeaponId } from './weapons'
import { automaticReady, automaticStats, emptySkillRanks, specialDamageScale } from './skills'
import { equipmentSnapshot } from './equipment'
import type { EquipmentLoadout } from './equipment'
import { createEquipmentLoot } from './equipmentLoot'
import { specializationModifiers } from './specializations'
import type { SpecializationId } from './specializations'
import type { Modifiers } from './specializations'
import { talentBonuses, talentAttacks, validTalentSnapshot, validTalentKit } from './talents'
import type { TalentSnapshot } from './talents'
import { createHybrid } from './hybridProgression'
import { plannedWeapon, validWeaponPlan } from './weapons'
import type { WeaponChoice } from './weapons'
import { archerCombat } from './archerRules'
import { moveBody, wallFraction } from './mapCollision'
import { necromancerCombat } from './necromancerRules'
import { createNecromancy, raiseFromHit, commandSummons, updateSummons, slowEnemy } from './necromancy'
import { protectedDamageScale } from './enemyTactics'
import { golemDamageScale } from './golemEncounter'
import { executionerScale } from './executioner'
import { tharokScale } from './tharok'
import { varkhScale } from './varkh'
import { malacharScale, malacharHit } from './malachar'
import { secure } from './equipmentLoot'

// Keep the v13 test and validator entry points stable.
export { drawUpgrades, emptyUpgradeRanks, upgradeLimit, xpForLevel } from './progression'
export { matchStatus } from './matchStatus'
import { activeSkills, createActives } from './activeSkills'
import type { ActiveLoadout } from './activeSkills'
import { comboHit, createCombos } from './combos'
import type { ComboCue } from './combos'

type Shot = Vector & {
  vx: number; vy: number; life: number; remaining: number; damage: number
  blast?: number; speed?: number
  muzzle?: Vector; flight?: number
  burst?: WeakSet<Enemy>; stormHits?: WeakSet<Enemy>; pierced?: WeakSet<Enemy>; extraHits?: number
  stormSpecialization?: SpecializationId
  arrow?: boolean
  castAt?: number
}
type Crystal = Vector & { xp: number }
export type Progress = ReturnType<typeof createCombat>

const maxShots = 48
const { shotSpeed, shotLifetime, eliteEnergy, bossEnergy } = rules.combat
export const attackPeriod = (rank: number, classId: ClassId = 'mage') =>
  classes[classId].attackInterval / (1 + rank * upgrades.cast.bonus)

export function createCombat(seed: number, classId: ClassId = 'mage', loadout?: Readonly<EquipmentLoadout>, adventureLoot = false, specializationsEnabled = false, activeLoadout?: ActiveLoadout, combosEnabled = false, talents?: TalentSnapshot,weaponPlan?:readonly WeaponChoice[],refined=false) {
  if ((classId === 'archer' || classId === 'necromancer') && !specializationsEnabled) throw Error('class requires adventure mode')
  if (activeLoadout && !specializationsEnabled) throw Error('Active skills require adventure mode')
  if (combosEnabled && !activeLoadout) throw Error('Combos require active skills')
  if(talents&&(!specializationsEnabled||!validTalentSnapshot(classId,talents)||!validTalentKit(classId,talents,activeLoadout))) throw Error('Invalid talent build')
  if(weaponPlan!==undefined&&(!talents||!specializationsEnabled||!validWeaponPlan(classId,talents.level,weaponPlan))) throw Error('Invalid hybrid build')
  if(refined&&(!combosEnabled||weaponPlan===undefined))throw Error('Invalid refinement build')
  const treeModifiers=talents?Object.freeze(specializationModifiers(talents.core,talentBonuses(classId,talents))):undefined
  const equipment = equipmentSnapshot(classId, loadout)
  return {
    classId,
    actives: createActives(classId, activeLoadout),
    combos: combosEnabled ? createCombos() : undefined,
    necromancy: classId === 'necromancer' ? createNecromancy() : undefined,
    specializationsEnabled,
    specialization: (talents?.core??null) as SpecializationId | null,
    treeModifiers,
    treeAttacks:talents?talentAttacks(classId,talents):undefined,
    hybrid:weaponPlan!==undefined?createHybrid():undefined,
    refined,
    equipment,
    equipmentLoot: adventureLoot ? createEquipmentLoot(seed) : undefined,
    weapon: weaponPlan!==undefined?plannedWeapon(classId,weaponPlan):startingWeapon(classId),
    random: createRandom(seed ^ 0x9e3779b9),
    dropRandom: createRandom(seed ^ 0x85ebca6b),
    healthDropRandom: createRandom(seed ^ 0x27d4eb2f),
    rareDropRandom: createRandom(seed ^ 0x4cf5ad43),
    critRandom: createRandom(seed ^ 0xc2b2ae35),
    hitCount: 0,
    criticalHits: 0,
    lastImpactAt: -Infinity,
    lastStrongImpactAt: -Infinity,
    lastCast: null as { aim: number; at: number; weapon: WeaponId } | null,
    ranks: emptyUpgradeRanks(),
    resonance: createResonance(),
    skillRanks: emptySkillRanks(),
    skillReadyAt: { runicShard: 0, ashSeal: 0 },
    acquired: {} as Acquired,
    shots: [] as Shot[],
    crystals: [] as Crystal[],
    healthDrops: [] as (Vector & { expires: number })[],
    rareDrops: [] as (Vector & { expires: number; kind: RareCrystal })[],
    rareCollected: 0,
    effects: [] as Effect[],
    orbitHits: new WeakMap<Enemy, number>(),
    offers: [] as Choice[],
    level: 1,
    xp: 0,
    collected: 0,
    kills: 0,
    bossesDefeated: 0,
    cooldown: 0,
    swing: null as { aim: number; started: number; struck: boolean; struckAt?:number } | null,
    specialCharge: 0,
    energyReserve: 0,
    specialUses: 0,
    lastSpecialAt: -Infinity,
    whirlwind: null as { started: number; next: number; power: number; angle: number; pulseInterval?: number; rangeScale?: number } | null,
    healing: 0,
    nextLeechAt: 0,
    maxHealth: Number(classes[classId].health) + equipment.bonuses.health + (treeModifiers?.health??0),
  }
}

export function effectiveCriticalChance(classId: ClassId, rank: number, gearCrit: number, specialization?: SpecializationId | null, treeModifiers?: Readonly<Modifiers>) {
  return Math.min(1, criticalChance(rank) + gearCrit + (classId === 'archer' ? archerCombat.critBonus : 0)
    + (treeModifiers??specializationModifiers(specialization)).crit)
}

function hit(combat: Progress, survival: Survival, index: number, power: number, charge = true, source: 'manual' | 'special' | 'reaction' | Element = charge ? 'manual' : 'special', cue?: ComboCue, castAt?: number) {
  const { enemies } = survival
  const enemy = enemies[index]
  const serial = combat.necromancy?.serial
  if (source === 'manual') {
    prime(enemy, survival.elapsed)
    if (combat.necromancy) raiseFromHit(combat.necromancy, enemy, survival.elapsed, combat.specialization,survival.map)
  }
  if (combat.combos) {
    const manualCue = combat.weapon.id === 'axe' || combat.weapon.id === 'cataclysm' ? 'heavy' : 'light'
    const result = comboHit(combat.combos, combat.classId, enemy, survival.elapsed, cue ?? (source === 'manual' ? manualCue : undefined),
      (enemy.rubyUntil ?? 0) > Math.round(survival.elapsed * rules.hz), serial !== combat.necromancy?.serial, castAt)
    power *= result.scale
    if (combat.classId === 'necromancer' && result.stage === 1) slowEnemy(enemy, survival.elapsed, combat.specialization)
    if (result.finish) {
      effect(combat, enemy, 'combo', .46, { radius: 38 })
      combat.lastStrongImpactAt = survival.elapsed
    }
  }
  if (source !== 'manual' && source !== 'special' && source !== 'reaction') trigger(combat.resonance, enemy, source, survival.elapsed)
  power *= furyScale(buffActive(survival.buffs.fury, survival.elapsed))
  const critical = source !== 'reaction' && combat.critRandom() < effectiveCriticalChance(combat.classId, combat.ranks.crit, combat.equipment.bonuses.crit, combat.specialization,combat.treeModifiers)
  if (critical) power *= criticalDamage(combat.ranks.critPower)
  if(survival.tactical)power*=protectedDamageScale(survival,enemy)
  if(enemy.golemEncounter){power*=golemDamageScale(enemy,survival.elapsed);enemy.golemEncounter.hurtAt=survival.elapsed}
  if(enemy.executioner){power*=executionerScale(enemy,survival.elapsed);enemy.executioner.hurtAt=survival.elapsed}
  if(enemy.tharok){power*=tharokScale(enemy,survival.elapsed);enemy.tharok.hurtAt=survival.elapsed}
  if(enemy.varkh){power*=varkhScale(enemy,survival.elapsed);enemy.varkh.hurtAt=survival.elapsed}
  if(enemy.malachar){power*=malacharScale(enemy,survival.elapsed);malacharHit(enemy,survival.elapsed,power)}
  combat.hitCount++
  if (critical) combat.criticalHits++
  combat.lastImpactAt = survival.elapsed
  if (critical || (source === 'manual' && (combat.weapon.id === 'axe' || combat.weapon.id === 'cataclysm'))
    || (source === 'special' && targetGroup(enemy) !== 'common')) combat.lastStrongImpactAt = survival.elapsed
  enemy.health -= power
  if (enemy.health > 0) {
    effect(combat, enemy, 'hit', 0.42, { damage: power, critical, powered: !charge,
      major: !charge && targetGroup(enemy) !== 'common' })
    return
  }
  enemies.splice(index, 1)
  if(enemy.golemEncounter){survival.golemWaves.length=0;survival.golemRock=undefined}
  if(enemy.tactics?.role==='thrall'){
    effect(combat,enemy,'kill',.42,{damage:power,critical,defeated:enemy.kind,facing:enemy.facing,powered:!charge})
    return
  }
  combat.kills++
  if(combat.hybrid&&enemy.kind==='elite')combat.hybrid.elites++
  if (isBoss(enemy.kind)) combat.bossesDefeated++
  const boss = isBoss(enemy.kind)
  const elite = enemy.kind === 'elite'
  if (charge) {
    const next = combat.specialCharge +
      (boss ? bossEnergy : elite ? eliteEnergy : 1) * (1 + combat.ranks.energy * upgrades.energy.bonus)
    combat.specialCharge = Math.min(specialCost, Math.round(next * 100) / 100)
  }
  if (combat.ranks.leech > 0 && survival.health < combat.maxHealth && survival.elapsed >= combat.nextLeechAt) {
    combat.nextLeechAt = survival.elapsed + upgrades.leech.interval
    heal(combat, survival, combat.maxHealth * combat.ranks.leech * upgrades.leech.bonus)
  }
  dropLoot(combat, survival, enemy)
  if(enemy.executioner){if(combat.equipmentLoot)secure(combat.equipmentLoot,'hollow-bell');heal(combat,survival,combat.maxHealth*.25);effect(combat,enemy,'collect',.8)}
  if(enemy.tharok){if(combat.equipmentLoot)secure(combat.equipmentLoot,'heartseed');heal(combat,survival,combat.maxHealth*.25);effect(combat,enemy,'collect',.8)}
  if(enemy.varkh){if(combat.equipmentLoot)secure(combat.equipmentLoot,'abyssal-fang');heal(combat,survival,combat.maxHealth*.25);effect(combat,enemy,'collect',.8)}
  if(enemy.malachar){if(combat.equipmentLoot)secure(combat.equipmentLoot,'crimson-seal');heal(combat,survival,combat.maxHealth*.25);effect(combat,enemy,'collect',.8);for(const acolyte of enemies)if(acolyte.malacharAcolyte&&acolyte.tactics)acolyte.tactics.expires=survival.elapsed}
  effect(combat, enemy, 'kill', boss ? 0.8 : 0.42,
    { damage: power, critical, defeated: enemy.kind, facing: enemy.facing, powered: !charge, major: !charge && (boss || elite),...(enemy.golemEncounter?{golemEnhanced:true as const}:{}),...(enemy.executioner?{executioner:true as const}:{}),...(enemy.tharok?{tharok:true as const}:{}),...(enemy.varkh?{varkh:true as const}:{}),...(enemy.malachar?{malachar:true as const}:{}) })
}

function strikeArea(combat: Progress, player: Vector, survival: Survival, radius: number, power: number,
  angle?: number, arc = 0, charge = angle !== undefined, element?: Element, cue?: ComboCue, castAt?: number) {
  const { enemies } = survival
  const ux = angle === undefined ? 0 : Math.cos(angle)
  const uy = angle === undefined ? 0 : Math.sin(angle)
  const threshold = Math.cos(arc / 2)
  for (let index = enemies.length - 1; index >= 0; index--) {
    const dx = enemies[index].x - player.x
    const dy = enemies[index].y - player.y
    const distance = dx * dx + dy * dy
    if (distance > radius * radius || (angle !== undefined && dx * ux + dy * uy < Math.sqrt(distance) * threshold)) continue
    if ((angle !== undefined || element) && survival.map.obstacles.length && wallFraction(survival.map,player,enemies[index])<1) continue
    hit(combat, survival, index, power, charge, element ?? (charge ? 'manual' : 'fire'), cue, castAt)
  }
}

function strikeLine(combat: Progress, player: Vector, survival: Survival, range: number,
  width: number, power: number, angle: number, element?: Element, cue?: ComboCue) {
  const ux = Math.cos(angle), uy = Math.sin(angle)
  const { enemies } = survival
  for (let index = enemies.length - 1; index >= 0; index--) {
    const enemy = enemies[index]
    const x = enemy.x - player.x, y = enemy.y - player.y
    const along = x * ux + y * uy
    if (along < 0 || along > range || Math.abs(x * uy - y * ux) > width + enemiesConfig[enemy.kind].radius) continue
    if (survival.map.obstacles.length && wallFraction(survival.map,player,enemy)<1) continue
    hit(combat, survival, index, power, !element, element ?? 'manual', cue)
  }
}

// Active casts share the existing hit pipeline, geometry, element reactions and effect budget.
export function castActive(combat: Progress, survival: Survival, player: Vector, slot: 0 | 1, aim: number) {
  const state = combat.actives
  if (!state || survival.ended || survival.dodge.active || combat.offers.length || survival.elapsed + 1e-8 < state.readyAt[slot]) return false
  const id = state.slots[slot], skill = activeSkills[id], angle = aimAngle(aim)
  const cue = id === 'rubyThrust' && combat.combos && Math.cos(angle)*combat.combos.chargeX + Math.sin(angle)*combat.combos.chargeY < .5 ? undefined : id
  const rank = id === 'runicShard' || id === 'ashSeal' ? combat.skillRanks[id] : 0
  const power = equippedStats(combat).damage * skill.power * (1 + rank * .12) * (combat.treeAttacks?.actives[id]??1)
  const end = { x: player.x + Math.cos(angle) * skill.range, y: player.y + Math.sin(angle) * skill.range }
  if (skill.shape === 'line') {
    const range = skill.range * wallFraction(survival.map, player, end)
    if (range < 8) return false
    strikeLine(combat, player, survival, range, skill.width, power, angle, skill.element, cue)
    effect(combat, player, 'runicShard', .28, { radius: range, angle, activeElement:skill.element })
  } else if (skill.shape === 'arc') {
    const arc = skill.width * Math.PI / 180
    strikeArea(combat, player, survival, skill.range, power, angle, arc, false, skill.element, cue)
    effect(combat, player, 'slash', .32, { radius: skill.range, angle, arc, activeElement:skill.element })
  } else {
    const fraction = wallFraction(survival.map,player,end)
    const center = moveBody(survival.map, player, {x:player.x+(end.x-player.x)*fraction,y:player.y+(end.y-player.y)*fraction},0)
    if (skill.range > 0 && Math.hypot(center.x-player.x,center.y-player.y) < 8) return false
    strikeArea(combat, center, survival, skill.width, power, undefined, 0, false, skill.element, cue)
    effect(combat, center, skill.element === 'fire' ? 'ashSeal' : 'physical', .35, { radius: skill.width })
  }
  state.readyAt[slot] = survival.elapsed + skill.cooldown
  return true
}

function updateAutomaticSkills(combat: Progress, survival: Survival, player: Vector) {
  // Stable order for simultaneous casts; equal distances keep the first enemy in spawn order.
  for (const id of ['runicShard', 'ashSeal'] as const) {
    if (!automaticReady(combat, id, survival.elapsed)) continue
    const stats = automaticStats(id, combat.skillRanks[id], combat.classId, combat.ranks.power)
    let nearest = -1, squared = stats.range ** 2
    const { enemies } = survival
    for (let i = 0; i < enemies.length; i++) {
      const distance = (enemies[i].x - player.x) ** 2 + (enemies[i].y - player.y) ** 2
      if (distance > squared || (nearest !== -1 && distance === squared)) continue
      nearest = i
      squared = distance
    }
    if (nearest < 0) continue
    combat.skillReadyAt[id] = survival.elapsed + stats.interval
    if (id === 'runicShard') {
      const target = enemies[nearest]
      effect(combat, player, 'runicShard', .22, { radius: Math.sqrt(squared), angle: Math.atan2(target.y - player.y, target.x - player.x) })
      hit(combat, survival, nearest, stats.damage, false, 'ice')
    } else {
      strikeArea(combat, player, survival, stats.range, stats.damage, undefined, 0, false)
      effect(combat, player, 'ashSeal', .35, { radius: stats.range })
    }
  }
}

export function equippedStats(combat: Pick<Progress, 'weapon' | 'classId' | 'ranks' | 'equipment'> & { specialization?: SpecializationId | null; treeModifiers?: Readonly<Modifiers> }) {
  const stats = weaponStats(combat.weapon, combat.classId, combat.ranks)
  const { damage, cadence } = combat.equipment.bonuses
  const spec = combat.treeModifiers??specializationModifiers(combat.specialization)
  return { ...stats, damage: stats.damage * (1 + damage) * spec.damage,
    interval: stats.interval / (1 + cadence) / spec.cadence,
    range: stats.range * spec.range, windup: stats.windup * spec.windup,
    extraHits: stats.extraHits + spec.pierce }
}

function explode(combat: Progress, survival: Survival, position: Vector, radius: number, damage: number, castAt?: number) {
  strikeArea(combat, position, survival, radius, damage, undefined, 0, true, undefined, undefined, castAt)
  effect(combat, position, 'explosion', .32, { radius })
}

const { specialResistance, stormRepeatDamage } = rules.combat
const targetGroup = (enemy: Enemy) => isBoss(enemy.kind) ? 'boss' : enemy.kind === 'elite' ? 'elite' : 'common'

function strikeStorm(combat: Progress, survival: Survival, shot: Shot, travel: number) {
  const { burst, stormHits } = shot
  if (!burst || !stormHits) return
  const speed = shot.speed ?? shotSpeed
  const ux = shot.vx / speed, uy = shot.vy / speed
  for (let i = survival.enemies.length - 1; i >= 0; i--) {
    const enemy = survival.enemies[i]
    if (burst.has(enemy) || (shot.arrow && stormHits.has(enemy)) || contactDistance(shot, enemy, ux, uy, travel) === Infinity) continue
    const group = targetGroup(enemy)
    const scale = stormHits.has(enemy) ? stormRepeatDamage[group]
      : group === 'common' ? 1 : specialResistance[group]
    burst.add(enemy)
    stormHits.add(enemy)
    hit(combat, survival, i, shot.damage * scale, false, specializationModifiers(shot.stormSpecialization).element ?? 'special')
  }
}

function updateWhirlwind(combat: Progress, survival: Survival, player: Vector) {
  const spin = combat.whirlwind
  if (!spin) return
  const config = classes.knight
  while (spin.next < config.specialRings.length
    && survival.elapsed + 1e-8 >= spin.started + spin.next * (spin.pulseInterval ?? config.specialPulseInterval)) {
    const pulse = spin.next++
    const radius = config.specialRings[pulse] * (spin.rangeScale ?? 1)
    for (let i = survival.enemies.length - 1; i >= 0; i--) {
      const enemy = survival.enemies[i]
      const dx = enemy.x - player.x, dy = enemy.y - player.y
      const squared = dx * dx + dy * dy
      if (squared > radius * radius) continue
      const group = targetGroup(enemy)
      hit(combat, survival, i, spin.power * (group === 'common' ? 1 : specialResistance[group]), false)
      if (group !== 'common' || enemy.health <= 0) continue
      const length = Math.sqrt(squared)
      const nx = length ? dx / length : Math.cos(spin.angle)
      const ny = length ? dy / length : Math.sin(spin.angle)
      const next=moveBody(survival.map,enemy,{x:enemy.x+nx*config.specialPush,y:enemy.y+ny*config.specialPush},enemiesConfig[enemy.kind].radius)
      enemy.x=next.x;enemy.y=next.y
    }
    effect(combat, player, 'whirlwind', 0.26, { radius, angle: spin.angle, pulse })
  }
  if (spin.next === config.specialRings.length) combat.whirlwind = null
}

function arrowOrigin(player: Vector, angle: number) {
  const vx = Math.cos(angle), vy = Math.sin(angle), forward = archerCombat.muzzleForward
  const reach = weaponGrip.forward + weaponTip.bow - forward
  return { x: player.x + vx * forward, y: player.y + vy * forward,
    muzzle: { x: vx * reach, y: vy * reach - weaponGrip.height }, flight: 0, arrow: true as const }
}

function projectileLimit(combat: Progress) {
  return maxShots - (combat.classId === 'archer' ? classes.archer.specialShots : classes.mage.specialShots)
}

function castProjectiles(combat: Progress, player: Vector, aim: number, elapsed: number, stats: ReturnType<typeof equippedStats>) {
  const { shots, weapon } = combat
  const { range, damage: power, speed, blast, projectiles: count, extraHits } = stats
  const limit = projectileLimit(combat)
  if (shots.length >= limit) return
  const angle = aimAngle(aim), vx = Math.cos(angle), vy = Math.sin(angle)
  const reach = weaponGrip.forward + weaponTip[weapon.id]
  for (let i = 0; i < count && shots.length < limit; i++) {
    const offset = (i - (count - 1) / 2) * 7
    const direction = angle + (weapon.tier ? offset * .024 : 0)
    const arrow = weapon.id === 'bow'
    const distance = arrow ? Math.max(0, range - archerCombat.muzzleForward) : range
    const origin = arrow ? arrowOrigin(player, direction) : {
      x: player.x - vy * offset, y: player.y + vx * offset,
      muzzle: { x: vx * reach + vy * offset, y: vy * reach - weaponGrip.height - vx * offset } }
    shots.push({ x: origin.x, y: origin.y, vx: Math.cos(direction) * speed, vy: Math.sin(direction) * speed,
      muzzle: origin.muzzle, flight: 0,
      life: weapon.tier || combat.specialization || arrow ? Math.max(shotLifetime, range / speed) : shotLifetime,
      remaining: distance, damage: power,
      ...(combat.combos ? { castAt: elapsed } : {}),
      ...(blast ? { blast, speed } : extraHits ? { pierced: new WeakSet<Enemy>(), extraHits } : {}),
      ...(arrow ? { speed, arrow: true } : {}) })
  }
  combat.lastCast = { aim, at: elapsed, weapon: weapon.id }
}

export function updateCombat(combat: Progress, survival: Survival, player: Vector, dt: number,
  aim: number, firing: boolean, special = false) {
  if (combat.offers.length || survival.ended) return
  const { ranks, shots, effects } = combat
  const { enemies, elapsed } = survival
  const classRule = classes[combat.classId]
  const spec = combat.treeModifiers??specializationModifiers(combat.specialization)
  const powerScale = 1 + ranks.power * upgrades.power.bonus
  const { weapon } = combat
  const stats = equippedStats(combat)
  const { damage: power, range, interval, windup, sweep, arc, width } = stats
  const agility = buffActive(survival.buffs.agility, elapsed) && elapsed >= combat.lastSpecialAt + classRule.specialLock
  combat.cooldown = Math.max(0, combat.cooldown - dt * agilityScale(agility))
  if(combat.refined&&combat.cooldown<1e-8)combat.cooldown=0
  if (special && combat.specialCharge === specialCost && !combat.whirlwind
    && elapsed >= combat.lastSpecialAt + classRule.specialLock) {
    combat.specialCharge = Math.min(combat.energyReserve, specialCost)
    combat.energyReserve -= combat.specialCharge
    combat.specialUses++
    combat.lastSpecialAt = elapsed
    combat.swing = null
    combat.cooldown = Math.max(combat.cooldown, classRule.specialLock)
    const specialPower = classRule.specialDamage * powerScale * specialDamageScale(combat.skillRanks) * spec.specialDamage
    if (combat.classId === 'knight') {
      if (spec.ward) survival.wards = Math.max(survival.wards, 1)
      combat.whirlwind = { started: elapsed, next: 0, power: specialPower, angle: aimAngle(aim),
        ...(combat.specialization ? { pulseInterval: classes.knight.specialPulseInterval * spec.pulseInterval, rangeScale: spec.specialRange } : {}) }
    } else if (combat.necromancy) {
      const angle = aimAngle(aim)
      const center = moveBody(survival.map,player,{x:player.x+Math.cos(angle)*necromancerCombat.commandDistance,y:player.y+Math.sin(angle)*necromancerCombat.commandDistance},0)
      commandSummons(combat.necromancy, center, elapsed, combat.specialization,survival.map)
      const radius = classRule.specialRange * spec.specialRange
      let remaining = necromancerCombat.commandTargets
      for (let i = enemies.length-1; i >= 0 && remaining > 0; i--) {
        const enemy = enemies[i]
        if ((enemy.x-center.x)**2 + (enemy.y-center.y)**2 > radius**2) continue
        remaining--
        slowEnemy(enemy, elapsed, combat.specialization)
        const group = targetGroup(enemy)
        hit(combat, survival, i, specialPower * (group === 'common' ? 1 : specialResistance[group]), false)
      }
      effect(combat, center, 'shadowCommand', .55, { radius })
    } else {
      const archer = combat.classId === 'archer'
      const config = archer ? classes.archer : classes.mage
      const count = config.specialShots
      const speed = archer ? archerCombat.specialSpeed : shotSpeed
      const spread = archerCombat.specialArcDegrees * Math.PI / 180 * spec.specialArc
      if (shots.length + count > maxShots) shots.splice(0, shots.length + count - maxShots)
      const stormHits = new WeakSet<Enemy>()
      const direction = aimAngle(aim)
      for (let i = 0; i < count; i++) {
        const angle = direction + (archer ? spread * (i / (count - 1) - .5) : Math.PI * 2 * i / count)
        shots.push({ ...(archer ? { ...arrowOrigin(player, angle), speed } : player), vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
          life: config.specialLifetime, remaining: classRule.specialRange * spec.specialRange - (archer ? archerCombat.muzzleForward : 0), damage: specialPower,
          burst: new WeakSet(), stormHits, ...(combat.specialization ? { stormSpecialization: combat.specialization } : {}) })
      }
      if (archer) effect(combat, player, 'volley', .43, { radius: 108, angle: direction, arc: spread })
      else effect(combat, player, 'storm', 0.43, { radius: 108 })
    }
  }
  updateWhirlwind(combat, survival, player)
  if (combat.swing && !combat.swing.struck && elapsed + 1e-8 >= combat.swing.started + windup) {
    combat.swing.struck = true
    if(combat.refined)combat.swing.struckAt=elapsed
    const angle = aimAngle(combat.swing.aim)
    if (weapon.id === 'bow') {
      castProjectiles(combat, player, combat.swing.aim, elapsed, stats)
    } else if (weapon.id === 'spear') {
      strikeLine(combat, player, survival, range, width, power, angle)
      effect(combat, player, 'thrust', sweep, { radius: range, angle })
    } else {
      strikeArea(combat, player, survival, range, power, angle, arc)
      effect(combat, player, 'slash', sweep, { radius: range, angle, arc })
    }
  }
  if (combat.cooldown === 0) combat.swing = null
  if (combat.cooldown === 0 && firing && (combat.classId === 'knight' || (weapon.id === 'bow' && shots.length < projectileLimit(combat)))) {
    combat.swing = { aim, started: elapsed, struck: false }
    combat.cooldown = interval
  } else if (combat.cooldown === 0 && firing && weapon.id === 'ray') {
    strikeLine(combat, player, survival, range, width, power, aimAngle(aim))
    combat.lastCast = { aim, at: elapsed, weapon: weapon.id }
    combat.cooldown = interval
  } else if (combat.cooldown === 0 && firing && weapon.id !== 'bow' && shots.length < projectileLimit(combat)) {
    castProjectiles(combat, player, aim, elapsed, stats)
    combat.cooldown = interval
  }

  for (let i = shots.length - 1; i >= 0; i--) {
    const shot = shots[i]
    const speed = shot.speed ?? shotSpeed
    let travel = Math.min(speed * Math.min(dt, shot.life), shot.remaining)
    const fraction=survival.map.obstacles.length ? wallFraction(survival.map,shot,{x:shot.x+shot.vx*travel/speed,y:shot.y+shot.vy*travel/speed},4) : 1
    travel*=fraction
    let consumed = false
    if (shot.burst) strikeStorm(combat, survival, shot, travel)
    while (!shot.burst && !consumed) {
      const target = struckEnemy(shot, travel, enemies)
      if (target < 0) break
      if (shot.blast) {
        explode(combat, survival, enemies[target], shot.blast, shot.damage, shot.castAt)
        consumed = true
        break
      }
      const enemy = enemies[target]
      shot.pierced?.add(enemy)
      hit(combat, survival, target, shot.damage, true, 'manual', undefined, shot.castAt)
      if (shot.extraHits) shot.extraHits--
      else consumed = true
    }
    shot.x += shot.vx * travel / speed
    shot.y += shot.vy * travel / speed
    shot.life -= dt
    if (shot.flight !== undefined) shot.flight += dt
    shot.remaining -= travel
    if (fraction<1 || consumed || shot.life <= 0 || shot.remaining <= 0 || shot.x < 0 || shot.y < 0
      || shot.x > survival.map.width || shot.y > survival.map.height) {
      if (!consumed && shot.blast) explode(combat, survival, shot, shot.blast, shot.damage)
      shots.splice(i, 1)
    }
  }

  for (const orbit of orbitPositions(ranks.orbit, player, elapsed)) {
    for (let index = enemies.length - 1; index >= 0; index--) {
      const enemy = enemies[index]
      if ((enemy.x - orbit.x) ** 2 + (enemy.y - orbit.y) ** 2 > (enemiesConfig[enemy.kind].radius + orbitRule.hitRadius) ** 2) continue
      if ((combat.orbitHits.get(enemy) ?? 0) > elapsed) continue
      combat.orbitHits.set(enemy, elapsed + orbitRule.repeatSeconds)
      hit(combat, survival, index, classRule.damage * powerScale * orbitRule.damageScale, true, 'physical')
    }
  }

  if (combat.necromancy) updateSummons(combat.necromancy, survival, player, dt, power / spec.damage * (combat.treeAttacks?.summon??1), combat.specialization,
    (index, damage) => hit(combat, survival, index, damage, true, 'physical', 'summon'))
  updateAutomaticSkills(combat, survival, player)
  resolveReactions(combat.resonance, survival, player, classRule.damage * powerScale, combat,
    (index, damage) => hit(combat, survival, index, damage, false, 'reaction'), spec)

  collectLoot(combat, survival, player, dt)
  ageEffects(effects, dt)
  offerLevel(combat, player, survival.elapsed)
}
