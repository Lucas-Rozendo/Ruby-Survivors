import rules from './rules.json'
import { agilityScale, buffActive, buffSeconds, crystalRules, furyScale, rareDrops, rollRareCrystal } from './rareDrops'
import type { BuffTimers, RareCrystal } from './rareDrops'
import { aimAngle } from './aim'
import { classes, specialCost } from './classes'
import type { ClassId } from './classes'
import type { Vector } from './movement'
import { createRandom, elapsedSeconds, enemiesConfig, isBoss, survivalConfig } from './survival'
import type { Enemy, EnemyKind, Survival, SurvivalStatus } from './survival'
import { evolveWeapon, isWeapon, isWeaponPath, startingWeapon, weaponConversion, weaponOffers, weaponStats } from './weapons'
import type { Weapon, WeaponChoice } from './weapons'
import { weaponGrip, weaponTip } from './weapons'

export const upgrades = rules.upgrades
export const reserves = rules.reserves

export type Upgrade = keyof typeof upgrades
export type Choice = Upgrade | keyof typeof reserves | WeaponChoice
export const isUpgrade = (id: Choice): id is Upgrade => Object.hasOwn(upgrades, id)
type Shot = Vector & {
  vx: number; vy: number; life: number; remaining: number; damage: number
  blast?: number; speed?: number
  muzzle?: Vector; flight?: number
  burst?: WeakSet<Enemy>; stormHits?: WeakSet<Enemy>; pierced?: WeakSet<Enemy>; extraHits?: number
}
type Crystal = Vector & { xp: number }
type Effect = Vector & {
  kind: 'hit' | 'kill' | 'collect' | 'level' | 'slash' | 'thrust' | 'explosion' | 'storm' | 'whirlwind'
  life: number; duration: number; damage?: number; radius?: number; angle?: number; arc?: number; critical?: boolean
  crystal?: RareCrystal; defeated?: EnemyKind; facing?: number; powered?: boolean; major?: boolean; pulse?: number
}
type Progress = ReturnType<typeof createCombat>
export type MatchStatus = SurvivalStatus & {
  maxHealth: number; kills: number; level: number; xp: number; xpNeeded: number
  offers: { id: Choice; rank: number }[]
  bossesDefeated: number
  classId: ClassId
  weapon: Weapon
  upgradeRanks: Readonly<Record<Upgrade, number>>
  buffs: BuffTimers
  specialCharge: number
  boss: { name: string; health: number; maxHealth: number } | null
  choiceSeconds: number
}

const { shotSpeed, shotLifetime, eliteEnergy, bossEnergy } = rules.combat
const progression = rules.progression
export const attackPeriod = (rank: number, classId: ClassId = 'mage') =>
  classes[classId].attackInterval / (1 + rank * upgrades.cast.bonus)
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
const limits = { effects: 64, crystals: 250, shots: 48 }
const upgradeIds = Object.keys(upgrades) as Upgrade[]
const reserveIds = Object.keys(reserves) as (keyof typeof reserves)[]
export const emptyUpgradeRanks = () => Object.fromEntries(upgradeIds.map(id => [id, 0])) as Record<Upgrade, number>

export function createCombat(seed: number, classId: ClassId = 'mage') {
  return {
    classId,
    weapon: startingWeapon(classId),
    random: createRandom(seed ^ 0x9e3779b9),
    dropRandom: createRandom(seed ^ 0x85ebca6b),
    healthDropRandom: createRandom(seed ^ 0x27d4eb2f),
    rareDropRandom: createRandom(seed ^ 0x4cf5ad43),
    critRandom: createRandom(seed ^ 0xc2b2ae35),
    ranks: emptyUpgradeRanks(),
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
    swing: null as { aim: number; started: number; struck: boolean } | null,
    specialCharge: 0,
    energyReserve: 0,
    specialUses: 0,
    lastSpecialAt: -Infinity,
    whirlwind: null as { started: number; next: number; power: number; angle: number } | null,
    healing: 0,
    nextLeechAt: 0,
    maxHealth: Number(classes[classId].health),
  }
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
    maxHealth: enemy.maxHealth } : null
  return {
    health: survival.health, maxHealth: combat.maxHealth, ended: survival.ended,
    seconds: elapsedSeconds(survival), kills: combat.kills, level: combat.level,
    xp: combat.xp, xpNeeded: xpForLevel(combat.level),
    offers: combat.offers.map(id => ({ id, rank: isUpgrade(id) ? combat.ranks[id] : 0 })),
    bossesDefeated: combat.bossesDefeated, boss, choiceSeconds,
    classId: combat.classId, specialCharge: combat.specialCharge,
    buffs: {
      fury: buffSeconds(survival.buffs.fury, survival.elapsed),
      agility: buffSeconds(survival.buffs.agility, survival.elapsed),
      protection: buffSeconds(survival.buffs.protection, survival.elapsed),
    },
    weapon: combat.weapon, upgradeRanks: { ...combat.ranks },
  }
}

function effect(combat: Progress, position: Vector, kind: Effect['kind'], duration: number,
  details?: Omit<Effect, keyof Vector | 'kind' | 'life' | 'duration'>) {
  if (combat.effects.length >= limits.effects) {
    const expendable = combat.effects.findIndex(fx => fx.powered && !fx.major)
    combat.effects.splice(Math.max(0, expendable), 1)
  }
  combat.effects.push({ x: position.x, y: position.y, kind, life: duration, duration, ...details })
}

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

function offerLevel(combat: Progress, player: Vector) {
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
  if (isUpgrade(id)) combat.ranks[id]++
  if (isWeapon(id) || isWeaponPath(id)) {
    combat.weapon = evolveWeapon(combat.weapon, id)
    combat.shots.length = 0
    combat.swing = null
  } else if (id === 'vitality') {
    const bonus = Math.round(classes[combat.classId].health * upgrades.vitality.bonus)
    combat.maxHealth += bonus
    survival.health += bonus
  } else if (id === 'armor') {
    survival.damageReduction = combat.ranks.armor * upgrades.armor.bonus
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

export function orbitPositions(combat: Progress, player: Vector, time: number) {
  return Array.from({ length: combat.ranks.orbit }, (_, index) => {
    const angle = time * 2.8 + index * 2 * Math.PI / combat.ranks.orbit
    return { x: player.x + Math.cos(angle) * 42, y: player.y + Math.sin(angle) * 42 }
  })
}

function heal(combat: Progress, survival: Survival, amount: number) {
  combat.healing += amount
  const gained = Math.floor(combat.healing + 1e-9)
  survival.health = Math.min(combat.maxHealth, survival.health + gained)
  combat.healing = survival.health === combat.maxHealth ? 0 : Math.max(0, combat.healing - gained)
}

function hit(combat: Progress, survival: Survival, index: number, power: number, charge = true) {
  const { enemies } = survival
  const enemy = enemies[index]
  power *= furyScale(buffActive(survival.buffs.fury, survival.elapsed))
  const critical = combat.critRandom() < progression.criticalChance + combat.ranks.crit * upgrades.crit.bonus
  if (critical) power *= progression.criticalDamage + combat.ranks.critPower * upgrades.critPower.bonus
  enemy.health -= power
  if (enemy.health > 0) {
    effect(combat, enemy, 'hit', 0.42, { damage: power, critical, powered: !charge,
      major: !charge && targetGroup(enemy) !== 'common' })
    return
  }
  enemies.splice(index, 1)
  combat.kills++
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
  if (boss || elite || combat.dropRandom() < progression.commonDropChance) {
    if (combat.crystals.length >= limits.crystals) combat.crystals.shift()
    const xp = progression.xpByKind[enemy.kind]
    combat.crystals.push({ x: enemy.x, y: enemy.y, xp })
  }
  const drop = progression.healthDrop
  if (!boss && combat.healthDropRandom() < drop.chance && combat.healthDrops.length < drop.limit)
    combat.healthDrops.push({ x: enemy.x, y: enemy.y, expires: survival.elapsed + drop.lifetime })
  if (!boss) {
    const kind = rollRareCrystal(combat.rareDropRandom())
    if (kind && combat.rareDrops.length < rareDrops.limit) {
      combat.rareDrops.push({ kind, x: enemy.x, y: enemy.y, expires: survival.elapsed + rareDrops.lifetime })
    }
  }
  effect(combat, enemy, 'kill', boss ? 0.8 : 0.42,
    { damage: power, critical, defeated: enemy.kind, facing: enemy.facing, powered: !charge, major: !charge && (boss || elite) })
}

function contactDistance(shot: Shot, enemy: Enemy, ux: number, uy: number, travel: number) {
  const radius = enemiesConfig[enemy.kind].radius + 4
  const dx = enemy.x - shot.x, dy = enemy.y - shot.y
  const along = dx * ux + dy * uy
  if (along < -radius || along > travel + radius) return Infinity
  const side = dx * uy - dy * ux
  if (Math.abs(side) > radius) return Infinity
  const reach = Math.sqrt(radius * radius - side * side)
  const entry = Math.max(0, along - reach)
  return along + reach < 0 || entry > travel ? Infinity : entry
}

function struckEnemy(shot: Shot, travel: number, enemies: Enemy[]) {
  const speed = shot.speed ?? shotSpeed
  const ux = shot.vx / speed
  const uy = shot.vy / speed
  let target = -1
  let closest = Infinity
  for (let i = 0; i < enemies.length; i++) {
    const enemy = enemies[i]
    if (shot.pierced?.has(enemy)) continue
    const entry = contactDistance(shot, enemy, ux, uy, travel)
    if (entry >= closest) continue
    target = i
    closest = entry
  }
  return target
}

function strikeArea(combat: Progress, player: Vector, survival: Survival, radius: number, power: number,
  angle?: number, arc = 0, charge = angle !== undefined) {
  const { enemies } = survival
  const ux = angle === undefined ? 0 : Math.cos(angle)
  const uy = angle === undefined ? 0 : Math.sin(angle)
  const threshold = Math.cos(arc / 2)
  for (let index = enemies.length - 1; index >= 0; index--) {
    const dx = enemies[index].x - player.x
    const dy = enemies[index].y - player.y
    const distance = dx * dx + dy * dy
    if (distance > radius * radius || (angle !== undefined && dx * ux + dy * uy < Math.sqrt(distance) * threshold)) continue
    hit(combat, survival, index, power, charge)
  }
}

function strikeLine(combat: Progress, player: Vector, survival: Survival, range: number,
  width: number, power: number, angle: number) {
  const ux = Math.cos(angle), uy = Math.sin(angle)
  const { enemies } = survival
  for (let index = enemies.length - 1; index >= 0; index--) {
    const enemy = enemies[index]
    const x = enemy.x - player.x, y = enemy.y - player.y
    const along = x * ux + y * uy
    if (along < 0 || along > range || Math.abs(x * uy - y * ux) > width + enemiesConfig[enemy.kind].radius) continue
    hit(combat, survival, index, power)
  }
}

export function equippedStats(combat: Progress) {
  return weaponStats(combat.weapon, combat.classId, combat.ranks)
}

function explode(combat: Progress, survival: Survival, position: Vector, radius: number, damage: number) {
  strikeArea(combat, position, survival, radius, damage, undefined, 0, true)
  effect(combat, position, 'explosion', .32, { radius })
}

const { specialResistance, stormRepeatDamage } = rules.combat
const targetGroup = (enemy: Enemy) => isBoss(enemy.kind) ? 'boss' : enemy.kind === 'elite' ? 'elite' : 'common'

function strikeStorm(combat: Progress, survival: Survival, shot: Shot, travel: number) {
  const { burst, stormHits } = shot
  if (!burst || !stormHits) return
  const ux = shot.vx / shotSpeed, uy = shot.vy / shotSpeed
  for (let i = survival.enemies.length - 1; i >= 0; i--) {
    const enemy = survival.enemies[i]
    if (burst.has(enemy) || contactDistance(shot, enemy, ux, uy, travel) === Infinity) continue
    const group = targetGroup(enemy)
    const scale = stormHits.has(enemy) ? stormRepeatDamage[group]
      : group === 'common' ? 1 : specialResistance[group]
    burst.add(enemy)
    stormHits.add(enemy)
    hit(combat, survival, i, shot.damage * scale, false)
  }
}

function updateWhirlwind(combat: Progress, survival: Survival, player: Vector) {
  const spin = combat.whirlwind
  if (!spin) return
  const config = classes.knight
  while (spin.next < config.specialRings.length
    && survival.elapsed + 1e-8 >= spin.started + spin.next * config.specialPulseInterval) {
    const pulse = spin.next++
    const radius = config.specialRings[pulse]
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
      const a = rules.arena
      enemy.x = Math.max(a.minX, Math.min(a.maxX, enemy.x + nx * config.specialPush))
      enemy.y = Math.max(a.minY, Math.min(a.maxY, enemy.y + ny * config.specialPush))
    }
    effect(combat, player, 'whirlwind', 0.26, { radius, angle: spin.angle, pulse })
  }
  if (spin.next === config.specialRings.length) combat.whirlwind = null
}

export function updateCombat(combat: Progress, survival: Survival, player: Vector, dt: number,
  aim: number, firing: boolean, special = false) {
  if (combat.offers.length || survival.ended) return
  const { ranks, shots, crystals, effects } = combat
  const { enemies, elapsed } = survival
  const classRule = classes[combat.classId]
  const powerScale = 1 + ranks.power * upgrades.power.bonus
  const { weapon } = combat
  const { damage: power, range, interval, windup, sweep, arc, width, speed, blast, projectiles: count, extraHits } = equippedStats(combat)
  const agility = buffActive(survival.buffs.agility, elapsed) && elapsed >= combat.lastSpecialAt + classRule.specialLock
  combat.cooldown = Math.max(0, combat.cooldown - dt * agilityScale(agility))
  if (special && combat.specialCharge === specialCost && !combat.whirlwind
    && elapsed >= combat.lastSpecialAt + classRule.specialLock) {
    combat.specialCharge = Math.min(combat.energyReserve, specialCost)
    combat.energyReserve -= combat.specialCharge
    combat.specialUses++
    combat.lastSpecialAt = elapsed
    combat.swing = null
    combat.cooldown = Math.max(combat.cooldown, classRule.specialLock)
    const specialPower = classRule.specialDamage * powerScale
    if (combat.classId === 'knight') {
      combat.whirlwind = { started: elapsed, next: 0, power: specialPower, angle: aimAngle(aim) }
    } else {
      const count = classes.mage.specialShots
      if (shots.length + count > limits.shots) shots.splice(0, shots.length + count - limits.shots)
      const stormHits = new WeakSet<Enemy>()
      const direction = aimAngle(aim)
      for (let i = 0; i < count; i++) {
        const angle = direction + Math.PI * 2 * i / count
        shots.push({ ...player, vx: Math.cos(angle) * shotSpeed, vy: Math.sin(angle) * shotSpeed,
          life: classes.mage.specialLifetime, remaining: classRule.specialRange, damage: specialPower,
          burst: new WeakSet(), stormHits })
      }
      effect(combat, player, 'storm', 0.43, { radius: 108 })
    }
  }
  updateWhirlwind(combat, survival, player)
  if (combat.swing && !combat.swing.struck && elapsed + 1e-8 >= combat.swing.started + windup) {
    combat.swing.struck = true
    const angle = aimAngle(combat.swing.aim)
    if (weapon.id === 'spear') {
      strikeLine(combat, player, survival, range, width, power, angle)
      effect(combat, player, 'thrust', sweep, { radius: range, angle })
    } else {
      strikeArea(combat, player, survival, range, power, angle, arc)
      effect(combat, player, 'slash', sweep, { radius: range, angle, arc })
    }
  }
  if (combat.cooldown === 0) combat.swing = null
  if (combat.cooldown === 0 && firing && combat.classId === 'knight') {
    combat.swing = { aim, started: elapsed, struck: false }
    combat.cooldown = interval
  } else if (combat.cooldown === 0 && firing && weapon.id === 'ray') {
    strikeLine(combat, player, survival, range, width, power, aimAngle(aim))
    combat.cooldown = interval
  } else if (combat.cooldown === 0 && firing && shots.length < limits.shots - classes.mage.specialShots) {
    const angle = aimAngle(aim)
    const vx = Math.cos(angle)
    const vy = Math.sin(angle)
    const limit = limits.shots - classes.mage.specialShots
    const reach = weaponGrip.forward + weaponTip[weapon.id]
    for (let i = 0; i < count && shots.length < limit; i++) {
      const offset = (i - (count - 1) / 2) * 7
      const direction = angle + (weapon.tier ? offset * .024 : 0)
      shots.push({ x: player.x - vy * offset, y: player.y + vx * offset,
        vx: Math.cos(direction) * speed, vy: Math.sin(direction) * speed,
        muzzle: { x: vx * reach + vy * offset, y: vy * reach - weaponGrip.height - vx * offset }, flight: 0,
        life: weapon.tier ? Math.max(shotLifetime, range / speed) : shotLifetime,
        remaining: range, damage: power,
        ...(blast ? { blast, speed } : extraHits ? { pierced: new WeakSet<Enemy>(), extraHits } : {}) })
    }
    combat.cooldown = interval
  }

  for (let i = shots.length - 1; i >= 0; i--) {
    const shot = shots[i]
    const speed = shot.speed ?? shotSpeed
    const travel = Math.min(speed * Math.min(dt, shot.life), shot.remaining)
    let consumed = false
    if (shot.burst) strikeStorm(combat, survival, shot, travel)
    while (!shot.burst && !consumed) {
      const target = struckEnemy(shot, travel, enemies)
      if (target < 0) break
      if (shot.blast) {
        explode(combat, survival, enemies[target], shot.blast, shot.damage)
        consumed = true
        break
      }
      const enemy = enemies[target]
      shot.pierced?.add(enemy)
      hit(combat, survival, target, shot.damage)
      if (shot.extraHits) shot.extraHits--
      else consumed = true
    }
    shot.x += shot.vx * travel / speed
    shot.y += shot.vy * travel / speed
    shot.life -= dt
    if (shot.flight !== undefined) shot.flight += dt
    shot.remaining -= travel
    if (consumed || shot.life <= 0 || shot.remaining <= 0 || shot.x < 0 || shot.y < 0
      || shot.x > rules.arena.width || shot.y > rules.arena.height) {
      if (!consumed && shot.blast) explode(combat, survival, shot, shot.blast, shot.damage)
      shots.splice(i, 1)
    }
  }

  for (const orbit of orbitPositions(combat, player, elapsed)) {
    for (let index = enemies.length - 1; index >= 0; index--) {
      const enemy = enemies[index]
      if ((enemy.x - orbit.x) ** 2 + (enemy.y - orbit.y) ** 2 > (enemiesConfig[enemy.kind].radius + 6) ** 2) continue
      if ((combat.orbitHits.get(enemy) ?? 0) > elapsed) continue
      combat.orbitHits.set(enemy, elapsed + 0.55)
      hit(combat, survival, index, classRule.damage * powerScale * 0.8)
    }
  }

  const magnetRange = 48 * (1 + ranks.magnet * upgrades.magnet.bonus)
  for (let i = crystals.length - 1; i >= 0; i--) {
    const crystal = crystals[i]
    const dx = player.x - crystal.x
    const dy = player.y - crystal.y
    if (Math.abs(dx) > magnetRange || Math.abs(dy) > magnetRange) continue
    const distance = Math.hypot(dx, dy)
    if (distance <= 13) {
      combat.xp += crystal.xp
      combat.collected++
      effect(combat, crystal, 'collect', 0.25)
      crystals.splice(i, 1)
    } else if (distance <= magnetRange) {
      const pull = Math.min(1, 245 * dt / distance)
      crystal.x += dx * pull
      crystal.y += dy * pull
    }
  }

  if (ranks.regen > 0) heal(combat, survival, combat.maxHealth * ranks.regen * upgrades.regen.bonus * dt)

  for (let i = combat.healthDrops.length - 1; i >= 0; i--) {
    const drop = combat.healthDrops[i]
    if (elapsed >= drop.expires) {
      combat.healthDrops.splice(i, 1)
    } else if (survival.health < combat.maxHealth && (drop.x - player.x) ** 2 + (drop.y - player.y) ** 2 <= 16 ** 2) {
      heal(combat, survival, Math.round(combat.maxHealth * progression.healthDrop.healFraction))
      effect(combat, drop, 'collect', 0.35)
      combat.healthDrops.splice(i, 1)
    }
  }

  for (let i = combat.rareDrops.length - 1; i >= 0; i--) {
    const drop = combat.rareDrops[i]
    if (!buffActive(drop.expires, elapsed)) {
      combat.rareDrops.splice(i, 1)
      continue
    }
    if ((drop.x - player.x) ** 2 + (drop.y - player.y) ** 2 > 16 ** 2) continue
    if (drop.kind === 'energy') {
      if (combat.specialCharge === specialCost) continue
      combat.specialCharge = Math.min(specialCost, combat.specialCharge + specialCost * crystalRules.energy.bonus)
    } else {
      survival.buffs[drop.kind] = elapsed + crystalRules[drop.kind].duration
    }
    combat.rareCollected++
    effect(combat, drop, 'collect', 0.45, { crystal: drop.kind })
    combat.rareDrops.splice(i, 1)
  }

  let visibleEffects = 0
  for (const effect of effects) {
    effect.life -= dt
    if (effect.life > 0) effects[visibleEffects++] = effect
  }
  effects.length = visibleEffects
  offerLevel(combat, player)
}
