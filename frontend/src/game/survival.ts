import rules from './rules.json'
import { clamp } from './movement'
import type { Vector } from './movement'
import { buffActive, emptyBuffs, protectionScale } from './rareDrops'
import { updateGolem, updateGolemRock } from './golem'
import type { GolemAttack, GolemCast, GolemRock } from './golem'

export const survivalConfig = rules.survival

export const enemiesConfig = rules.enemies

export type EnemyKind = keyof typeof enemiesConfig
type Wave = Omit<(typeof rules.waves)[number], 'pool'> & { pool: EnemyKind[] }
const waves = rules.waves as Wave[]
const bossSchedule = rules.bosses as { at: number; kind: EnemyKind }[]
export const isBoss = (kind: EnemyKind) => kind === 'miniboss' || kind === 'golem'
const attacks = rules.attacks
const maxEnemyRadius = Math.max(...Object.values(enemiesConfig).map(enemy => enemy.radius))
type Area = Vector & { remaining: number; radius: number; damage: number }
export type Enemy = Vector & {
  kind: EnemyKind; health: number; maxHealth: number; speed: number; damage: number; power: number
  phase: number; facing: number; attackAt?: number; castAt?: number; area?: Area
  golemCast?: GolemCast; lastGolemAttack?: GolemAttack; rageAt?: number
}
export type View = Vector & { width: number; height: number }
export type SurvivalStatus = { health: number; seconds: number; ended: boolean }
export type Bounds = { min: Vector; max: Vector }
type HostileShot = Vector & { vx: number; vy: number; life: number; damage: number }

export const elapsedSeconds = (state: Survival) => Math.floor(state.elapsed + 1e-8)

export function createRandom(seed: number) {
  let randomState = seed >>> 0
  return () => {
    randomState = (randomState + 0x6d2b79f5) >>> 0
    let value = Math.imul(randomState ^ (randomState >>> 15), randomState | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

export function createSurvival(seed: number, health = Number(survivalConfig.health)) {
  return {
    enemies: [] as Enemy[],
    collisionX: new Float64Array(survivalConfig.enemyLimit),
    collisionY: new Float64Array(survivalConfig.enemyLimit),
    collisionRadius: new Float64Array(survivalConfig.enemyLimit),
    anchored: new Uint8Array(survivalConfig.enemyLimit),
    health,
    damageReduction: 0,
    buffs: emptyBuffs(),
    healReserve: 0,
    wards: 0,
    elapsed: 0,
    immunity: 0,
    nextSpawn: Number(survivalConfig.firstSpawn),
    wave: 0,
    bossIndex: 0,
    hostileShots: [] as HostileShot[],
    impacts: [] as (Vector & { radius: number; life: number; golem?: GolemAttack })[],
    golemRock: undefined as GolemRock | undefined,
    golemSound: undefined as 'golemRage' | 'golemThrow' | 'golemQuake' | 'golemCrystal' | 'golemCrash' | undefined,
    ended: false,
    random: createRandom(seed),
  }
}

export type Survival = ReturnType<typeof createSurvival>

function spawn(state: Survival, view: View, bounds: Bounds, kind: EnemyKind) {
  const config = enemiesConfig[kind]
  const { spawnPadding: pad, spawnBand: band } = survivalConfig
  const minX = Math.max(bounds.min.x, view.x - band)
  const minY = Math.max(bounds.min.y, view.y - band)
  const maxX = Math.min(bounds.max.x, view.x + view.width + band)
  const maxY = Math.min(bounds.max.y, view.y + view.height + band)
  const wave = waves[state.wave]
  const boss = isBoss(kind)
  const health = Math.round(config.health * (boss ? 1 : wave.health))
  for (let attempt = 0; attempt < 30; attempt++) {
    const x = minX + state.random() * (maxX - minX)
    const y = minY + state.random() * (maxY - minY)
    if (x >= view.x - pad && x <= view.x + view.width + pad
      && y >= view.y - pad && y <= view.y + view.height + pad) continue
    if (state.enemies.some(enemy => (enemy.x - x) ** 2 + (enemy.y - y) ** 2
      < (enemiesConfig[enemy.kind].radius + config.radius) ** 2)) continue
    state.enemies.push({
      x, y, kind, health, maxHealth: health, phase: state.random(), facing: 1,
      speed: config.speed * (boss ? 1 : wave.speed),
      damage: Math.round(config.damage * (boss ? 1 : wave.damage)),
      power: boss ? 1 : wave.damage,
      attackAt: undefined, castAt: undefined, area: undefined,
      golemCast: undefined, lastGolemAttack: undefined, rageAt: undefined,
    })
    return true
  }
  return false
}

function hurt(state: Survival, damage: number) {
  if (state.immunity > 0 || damage <= 0) return
  const protection = protectionScale(buffActive(state.buffs.protection, state.elapsed))
  const reduced = Math.max(1, Math.round(damage * (1 - state.damageReduction) * protection))
  if (state.wards > 0) state.wards--
  else {
    const absorbed = Math.min(reduced, state.healReserve)
    state.healReserve -= absorbed
    state.health = Math.max(0, state.health - reduced + absorbed)
  }
  state.immunity = survivalConfig.immunity
}

function attack(state: Survival, enemy: Enemy, player: Vector, dx: number, dy: number, distance: number, dt: number) {
  if (enemy.area) {
    const area = enemy.area
    area.remaining -= dt
    if (area.remaining <= 0) {
      if (Math.hypot(player.x - area.x, player.y - area.y) <= area.radius + survivalConfig.radius) hurt(state, area.damage)
      state.impacts.push({ x: area.x, y: area.y, radius: area.radius, life: 0.28 })
      enemy.area = undefined
    }
    return true
  }
  const kind = enemy.kind
  if (kind !== 'cultist' && kind !== 'miniboss') return false
  if (kind === 'cultist' && enemy.castAt !== undefined) {
    if (state.elapsed < enemy.castAt) return true
    enemy.castAt = undefined
    const shot = attacks.cultist
    if (state.hostileShots.length < survivalConfig.hostileShotLimit) {
      const angle = Math.atan2(dy, dx)
      state.hostileShots.push({ x: enemy.x, y: enemy.y, vx: Math.cos(angle) * shot.speed,
        vy: Math.sin(angle) * shot.speed, life: shot.lifetime, damage: Math.round(shot.damage * enemy.power) })
    }
    return true
  }
  const config = attacks[kind]
  if (distance > config.range) return false
  if (state.elapsed >= (enemy.attackAt ?? 0)) {
    enemy.attackAt = state.elapsed + config.interval
    if (kind === 'cultist') {
      enemy.castAt = state.elapsed + attacks.cultist.windup
    } else {
      const area = attacks[kind]
      enemy.area = { x: player.x, y: player.y, remaining: area.windup, radius: area.radius, damage: area.damage }
    }
  }
  return kind === 'cultist' || Boolean(enemy.area)
}

function separateEnemies(state: Survival) {
  const { enemies, collisionX: x, collisionY: y, collisionRadius: radius, anchored } = state
  const size = enemies.length
  if (size < 2) return
  for (let i = 0; i < size; i++) {
    const enemy = enemies[i]
    x[i] = enemy.x
    y[i] = enemy.y
    radius[i] = enemiesConfig[enemy.kind].radius
    anchored[i] = Number(Boolean(enemy.golemCast))
  }
  // Cheap axis checks skip distant pairs while preserving the ordered contact resolution.
  for (let i = 0; i < size; i++) {
    let px = x[i], py = y[i]
    const r = radius[i]
    const maxGap = r + maxEnemyRadius
    for (let j = i + 1; j < size; j++) {
      const dx = x[j] - px
      if (Math.abs(dx) >= maxGap) continue
      const dy = y[j] - py
      if (Math.abs(dy) >= maxGap) continue
      const gap = r + radius[j]
      const distanceSquared = dx * dx + dy * dy
      if (distanceSquared >= gap * gap) continue
      const distance = Math.sqrt(distanceSquared)
      const push = (gap - distance) / 2
      const offsetX = distance ? dx / distance * push : push
      const offsetY = distance ? dy / distance * push : 0
      const firstWeight = anchored[i] ? 0 : anchored[j] ? 2 : 1
      const secondWeight = 2 - firstWeight
      px -= offsetX * firstWeight
      py -= offsetY * firstWeight
      x[j] += offsetX * secondWeight
      y[j] += offsetY * secondWeight
    }
    enemies[i].x = px
    enemies[i].y = py
  }
}

export function updateSurvival(state: Survival, player: Vector, view: View, bounds: Bounds, dt: number) {
  if (state.ended) return
  state.golemSound = undefined
  state.elapsed = Math.min(survivalConfig.duration, state.elapsed + dt)
  state.immunity = Math.max(0, state.immunity - dt)
  const next = waves[state.wave + 1]
  if (next && state.elapsed + 1e-8 >= next.at) state.wave++
  const boss = bossSchedule[state.bossIndex]
  if (boss && state.elapsed + 1e-8 >= boss.at && spawn(state, view, bounds, boss.kind)) state.bossIndex++
  const { interval, pool, cap, count } = waves[state.wave]
  const limit = Math.min(cap, survivalConfig.enemyLimit - (bossSchedule.length - state.bossIndex))
  if (state.elapsed >= state.nextSpawn) {
    if (state.enemies.length >= limit && state.elapsed >= survivalConfig.repositionAt) {
      // Release spawn slots held by stragglers well outside every viewport.
      const margin = survivalConfig.repositionMargin
      let remaining = survivalConfig.repositionCount
      for (let i = 0; i < state.enemies.length && remaining > 0; i++) {
        const enemy = state.enemies[i]
        if (isBoss(enemy.kind) || enemy.area) continue
        if (enemy.x < view.x - margin || enemy.x > view.x + view.width + margin
          || enemy.y < view.y - margin || enemy.y > view.y + view.height + margin) {
          state.enemies.splice(i--, 1)
          remaining--
        }
      }
    }
    let spawned = false
    for (let i = 0; i < count && state.enemies.length < limit; i++) {
      const kind = pool[Math.floor(state.random() * pool.length)]
      spawned = spawn(state, view, bounds, kind) || spawned
    }
    state.nextSpawn = state.elapsed + (spawned || state.enemies.length >= limit ? interval : 0.2)
  }

  const enemies = state.enemies
  for (const enemy of enemies) {
    const dx = player.x - enemy.x
    const dy = player.y - enemy.y
    const distance = Math.hypot(dx, dy)
    if (!enemy.golemCast && Math.abs(dx) > 1) enemy.facing = Math.sign(dx)
    const casting = enemy.kind === 'golem' ? updateGolem(state, enemy, player, distance, bounds, hurt)
      : attack(state, enemy, player, dx, dy, distance, dt)
    if (casting || distance === 0) continue
    const speed = enemy.rageAt === undefined ? enemy.speed : enemy.speed * attacks.golem.rageSpeed
    const progress = Math.min(1, speed * dt / distance)
    enemy.x += dx * progress
    enemy.y += dy * progress
  }

  separateEnemies(state)

  for (const enemy of enemies) {
    enemy.x = clamp(enemy.x, bounds.min.x, bounds.max.x)
    enemy.y = clamp(enemy.y, bounds.min.y, bounds.max.y)
    const { radius } = enemiesConfig[enemy.kind]
    const dx = enemy.x - player.x
    const dy = enemy.y - player.y
    const gap = radius + survivalConfig.radius
    if (dx * dx + dy * dy <= gap * gap) hurt(state, enemy.damage)
  }
  updateGolemRock(state, player, hurt)
  for (let i = state.hostileShots.length - 1; i >= 0; i--) {
    const shot = state.hostileShots[i]
    shot.x += shot.vx * dt
    shot.y += shot.vy * dt
    shot.life -= dt
    const contact = Math.hypot(shot.x - player.x, shot.y - player.y) <= survivalConfig.radius + 4
    if (contact) hurt(state, shot.damage)
    if (contact || shot.life <= 0) state.hostileShots.splice(i, 1)
  }
  for (let i = state.impacts.length - 1; i >= 0; i--) {
    state.impacts[i].life -= dt
    if (state.impacts[i].life <= 0) state.impacts.splice(i, 1)
  }
  if (state.elapsed >= survivalConfig.duration - 1e-8) state.elapsed = survivalConfig.duration
  state.ended = state.health === 0 || state.elapsed >= survivalConfig.duration
}
