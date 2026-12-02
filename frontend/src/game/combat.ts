import rules from './rules.json'
import { aimAngle } from './aim'
import { classes, specialCost } from './classes'
import type { ClassId } from './classes'
import type { Vector } from './movement'
import { createRandom, elapsedSeconds, enemiesConfig, isBoss, survivalConfig } from './survival'
import type { Enemy, Survival, SurvivalStatus } from './survival'

export const upgrades = rules.upgrades

export type Upgrade = keyof typeof upgrades
type Shot = Vector & { vx: number; vy: number; life: number; remaining: number; damage: number; burst?: WeakSet<Enemy> }
type Crystal = Vector & { xp: number }
type Effect = Vector & {
  kind: 'hit' | 'kill' | 'collect' | 'level' | 'slash' | 'storm' | 'whirlwind'
  life: number; duration: number; damage?: number; radius?: number; angle?: number
}
type Progress = ReturnType<typeof createCombat>
export type MatchStatus = SurvivalStatus & {
  maxHealth: number; kills: number; level: number; xp: number; xpNeeded: number
  offers: { id: Upgrade; rank: number }[]
  bossesDefeated: number
  classId: ClassId
  specialCharge: number
  boss: { name: string; health: number; maxHealth: number } | null
  choiceSeconds: number
}

const { shotSpeed, shotLifetime, rangeBonus, eliteEnergy, bossEnergy } = rules.combat
const knight = classes.knight
export const swordArc = knight.arcDegrees * Math.PI / 180
export const attackPeriod = (rank: number, classId: ClassId = 'mage') =>
  classes[classId].attackInterval * (1 - rank * 0.12)
const xpForLevel = (level: number) => level + 2
// At level 20, even a player who stacks upgrades still gets three choices.
const { maxLevel } = survivalConfig
const limits = { effects: 64, crystals: 250, shots: 36 }

export function createCombat(seed: number, classId: ClassId = 'mage') {
  return {
    classId,
    random: createRandom(seed ^ 0x9e3779b9),
    ranks: { power: 0, boots: 0, cast: 0, vitality: 0, regen: 0, magnet: 0, double: 0, range: 0, orbit: 0 },
    shots: [] as Shot[],
    crystals: [] as Crystal[],
    effects: [] as Effect[],
    orbitHits: new WeakMap<Enemy, number>(),
    offers: [] as Upgrade[],
    level: 1,
    xp: 0,
    collected: 0,
    kills: 0,
    bossesDefeated: 0,
    cooldown: 0,
    swing: null as { aim: number; started: number; struck: boolean } | null,
    specialCharge: 0,
    specialUses: 0,
    healing: 0,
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
    offers: combat.offers.map(id => ({ id, rank: combat.ranks[id] })),
    bossesDefeated: combat.bossesDefeated, boss, choiceSeconds,
    classId: combat.classId, specialCharge: combat.specialCharge,
  }
}

function effect(combat: Progress, position: Vector, kind: Effect['kind'], duration: number,
  details?: Pick<Effect, 'damage' | 'radius' | 'angle'>) {
  if (combat.effects.length >= limits.effects) combat.effects.shift()
  combat.effects.push({ x: position.x, y: position.y, kind, life: duration, duration, ...details })
}

function offerLevel(combat: Progress, player: Vector) {
  const needed = xpForLevel(combat.level)
  if (combat.level >= maxLevel || combat.xp < needed) return
  combat.xp -= needed
  combat.level++
  if (combat.level === maxLevel) combat.xp = Math.min(combat.xp, xpForLevel(maxLevel))
  const excluded: readonly string[] = classes[combat.classId].excludedUpgrades
  const pool = (Object.keys(upgrades) as Upgrade[]).filter(id => combat.ranks[id] < upgrades[id].max && !excluded.includes(id))
  combat.offers = Array.from({ length: 3 }, () => pool.splice(Math.floor(combat.random() * pool.length), 1)[0])
  effect(combat, player, 'level', 0.65)
}

export function chooseUpgrade(combat: Progress, survival: Survival, player: Vector, id: Upgrade) {
  if (survival.ended || !combat.offers.includes(id)) return false
  combat.ranks[id]++
  if (id === 'vitality') {
    combat.maxHealth += 20
    survival.health += 20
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

function hit(combat: Progress, enemies: Enemy[], index: number, power: number, charge = true) {
  const enemy = enemies[index]
  enemy.health -= power
  if (enemy.health > 0) {
    effect(combat, enemy, 'hit', 0.42, { damage: power })
    return
  }
  enemies.splice(index, 1)
  combat.kills++
  if (isBoss(enemy.kind)) combat.bossesDefeated++
  if (charge) combat.specialCharge = Math.min(specialCost, combat.specialCharge +
    (isBoss(enemy.kind) ? bossEnergy : enemy.kind === 'elite' ? eliteEnergy : 1))
  if (combat.crystals.length >= limits.crystals) combat.crystals.shift()
  const xp = isBoss(enemy.kind) ? 8 : enemy.kind === 'elite' ? 3
    : enemy.kind === 'guardian' || enemy.kind === 'cultist' ? 2 : 1
  combat.crystals.push({ x: enemy.x, y: enemy.y, xp })
  effect(combat, enemy, 'kill', 0.42, { damage: power })
}

function struckEnemy(shot: Shot, x: number, y: number, travel: number, enemies: Enemy[]) {
  const ux = shot.vx / shotSpeed
  const uy = shot.vy / shotSpeed
  let target = -1
  let closest = Infinity
  for (let i = 0; i < enemies.length; i++) {
    const enemy = enemies[i]
    if (shot.burst?.has(enemy)) continue
    const radius = enemiesConfig[enemy.kind].radius + 4
    const dx = enemy.x - x
    const dy = enemy.y - y
    const along = dx * ux + dy * uy
    if (along < -radius || along > travel + radius) continue
    const side = dx * uy - dy * ux
    if (Math.abs(side) > radius) continue
    const reach = Math.sqrt(radius * radius - side * side)
    if (along + reach < 0) continue
    const entry = Math.max(0, along - reach)
    if (entry > travel || entry >= closest) continue
    target = i
    closest = entry
  }
  return target
}

function strikeArea(combat: Progress, player: Vector, enemies: Enemy[], radius: number, power: number, angle?: number) {
  const ux = angle === undefined ? 0 : Math.cos(angle)
  const uy = angle === undefined ? 0 : Math.sin(angle)
  const threshold = Math.cos(swordArc / 2)
  for (let index = enemies.length - 1; index >= 0; index--) {
    const dx = enemies[index].x - player.x
    const dy = enemies[index].y - player.y
    const distance = dx * dx + dy * dy
    if (distance > radius * radius || (angle !== undefined && dx * ux + dy * uy < Math.sqrt(distance) * threshold)) continue
    hit(combat, enemies, index, power, angle !== undefined)
  }
}

export function updateCombat(combat: Progress, survival: Survival, player: Vector, dt: number,
  aim: number, firing: boolean, special = false) {
  if (combat.offers.length || survival.ended) return
  const { ranks, shots, crystals, effects } = combat
  const { enemies, elapsed } = survival
  const classRule = classes[combat.classId]
  const powerScale = 1 + ranks.power * 0.25
  const power = classRule.damage * powerScale
  const range = classRule.range * (1 + ranks.range * rangeBonus)
  combat.cooldown = Math.max(0, combat.cooldown - dt)
  if (special && combat.specialCharge === specialCost) {
    combat.specialCharge = 0
    combat.specialUses++
    combat.swing = null
    combat.cooldown = Math.max(combat.cooldown, classRule.specialLock)
    const specialPower = classRule.specialDamage * powerScale
    if (combat.classId === 'knight') {
      strikeArea(combat, player, enemies, classRule.specialRange, specialPower)
      effect(combat, player, 'whirlwind', 0.42, { radius: classRule.specialRange })
    } else {
      const count = classes.mage.specialShots
      if (shots.length + count > limits.shots) shots.splice(0, shots.length + count - limits.shots)
      const burst = new WeakSet<Enemy>()
      const direction = aimAngle(aim)
      for (let i = 0; i < count; i++) {
        const angle = direction + Math.PI * 2 * i / count
        shots.push({ ...player, vx: Math.cos(angle) * shotSpeed, vy: Math.sin(angle) * shotSpeed,
          life: shotLifetime, remaining: classRule.specialRange, damage: specialPower, burst })
      }
      effect(combat, player, 'storm', 0.4, { radius: 43 })
    }
  }
  if (combat.swing && !combat.swing.struck && elapsed + 1e-8 >= combat.swing.started + knight.windup) {
    combat.swing.struck = true
    const angle = aimAngle(combat.swing.aim)
    strikeArea(combat, player, enemies, range, power, angle)
    effect(combat, player, 'slash', knight.swingDuration, { radius: range, angle })
  }
  if (combat.cooldown === 0) combat.swing = null
  if (combat.cooldown === 0 && firing && combat.classId === 'knight') {
    combat.swing = { aim, started: elapsed, struck: false }
    combat.cooldown = attackPeriod(ranks.cast, combat.classId)
  } else if (combat.cooldown === 0 && firing && shots.length < limits.shots - classes.mage.specialShots) {
    const angle = aimAngle(aim)
    const vx = Math.cos(angle)
    const vy = Math.sin(angle)
    const count = 1 + ranks.double
    for (let i = 0; i < count && shots.length < limits.shots; i++) {
      const offset = (i - (count - 1) / 2) * 7
      shots.push({ x: player.x - vy * offset, y: player.y + vx * offset,
        vx: vx * shotSpeed, vy: vy * shotSpeed, life: shotLifetime,
        remaining: range, damage: power })
    }
    combat.cooldown = attackPeriod(ranks.cast, combat.classId)
  }

  for (let i = shots.length - 1; i >= 0; i--) {
    const shot = shots[i]
    const travel = Math.min(shotSpeed * Math.min(dt, shot.life), shot.remaining)
    const target = struckEnemy(shot, shot.x, shot.y, travel, enemies)
    shot.x += shot.vx * travel / shotSpeed
    shot.y += shot.vy * travel / shotSpeed
    shot.life -= dt
    shot.remaining -= travel
    if (target >= 0) {
      shot.burst?.add(enemies[target])
      hit(combat, enemies, target, shot.damage, !shot.burst)
    }
    if (target >= 0 || shot.life <= 0 || shot.remaining <= 0 || shot.x < 0 || shot.y < 0
      || shot.x > rules.arena.width || shot.y > rules.arena.height) shots.splice(i, 1)
  }

  for (const orbit of orbitPositions(combat, player, elapsed)) {
    for (let index = enemies.length - 1; index >= 0; index--) {
      const enemy = enemies[index]
      if ((enemy.x - orbit.x) ** 2 + (enemy.y - orbit.y) ** 2 > (enemiesConfig[enemy.kind].radius + 6) ** 2) continue
      if ((combat.orbitHits.get(enemy) ?? 0) > elapsed) continue
      combat.orbitHits.set(enemy, elapsed + 0.55)
      hit(combat, enemies, index, power * 0.8)
    }
  }

  const magnetRange = 48 + ranks.magnet * 22
  for (let i = crystals.length - 1; i >= 0; i--) {
    const crystal = crystals[i]
    const dx = player.x - crystal.x
    const dy = player.y - crystal.y
    if (Math.abs(dx) > magnetRange || Math.abs(dy) > magnetRange) continue
    const distance = Math.hypot(dx, dy)
    if (distance <= 13) {
      combat.xp = Math.min(combat.xp + crystal.xp, combat.level === maxLevel ? xpForLevel(maxLevel) : Infinity)
      combat.collected++
      effect(combat, crystal, 'collect', 0.25)
      crystals.splice(i, 1)
    } else if (distance <= magnetRange) {
      const pull = Math.min(1, 245 * dt / distance)
      crystal.x += dx * pull
      crystal.y += dy * pull
    }
  }

  if (survival.health < combat.maxHealth) {
    combat.healing += ranks.regen * 0.65 * dt
    if (combat.healing >= 1) {
      survival.health++
      combat.healing--
    }
  } else combat.healing = 0

  let visibleEffects = 0
  for (const effect of effects) {
    effect.life -= dt
    if (effect.life > 0) effects[visibleEffects++] = effect
  }
  effects.length = visibleEffects
  offerLevel(combat, player)
}
