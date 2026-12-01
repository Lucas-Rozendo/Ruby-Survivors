import { clamp } from './movement'
import type { Vector } from './movement'

export const survivalConfig = {
  health: 100,
  radius: 9,
  immunity: 0.85,
  duration: 180,
  firstSpawn: 1,
  enemyLimit: 60,
  spawnPadding: 24,
  choiceSeconds: 8,
  hostileShotLimit: 40,
} as const

export const enemiesConfig = {
  slime: { name: 'Ruby Slime', speed: 34, health: 18, damage: 8, radius: 9 },
  bat: { name: 'Shadow Bat', speed: 82, health: 12, damage: 11, radius: 8 },
  guardian: { name: 'Skeleton Guardian', speed: 43, health: 45, damage: 18, radius: 11 },
  cultist: { name: 'Crimson Cultist', speed: 46, health: 48, damage: 12, radius: 10 },
  miniboss: { name: 'Ruby Golem Menor', speed: 33, health: 220, damage: 15, radius: 16 },
  golem: { name: 'Ruby Golem', speed: 39, health: 620, damage: 24, radius: 24 },
} as const

export type EnemyKind = keyof typeof enemiesConfig
const waves: { at: number; interval: number; pool: EnemyKind[] }[] = [
  { at: 0, interval: 1.9, pool: ['slime'] },
  { at: 15, interval: 1.45, pool: ['slime', 'bat'] },
  { at: 30, interval: 1, pool: ['slime', 'slime', 'bat'] },
  { at: 60, interval: 0.9, pool: ['slime', 'bat'] },
  { at: 90, interval: 0.76, pool: ['slime', 'bat', 'guardian', 'cultist'] },
  { at: 120, interval: 0.53, pool: ['bat', 'guardian', 'cultist', 'slime'] },
  { at: 150, interval: 0.57, pool: ['bat', 'guardian', 'cultist'] },
]
const bossSchedule = [{ at: 60, kind: 'miniboss' }, { at: 150, kind: 'golem' }] as const
export const isBoss = (kind: EnemyKind) => kind === 'miniboss' || kind === 'golem'
const attacks = {
  cultist: { range: 155, interval: 2.25, speed: 112, lifetime: 2.5, damage: 10 },
  miniboss: { range: 100, radius: 43, windup: 1.1, interval: 4, damage: 16 },
  golem: { range: 145, radius: 62, windup: 1.15, interval: 3.5, damage: 25 },
} as const
type Area = Vector & { remaining: number; radius: number; damage: number }
export type Enemy = Vector & { kind: EnemyKind; health: number; phase: number; facing: number; attackAt?: number; area?: Area }
export type View = Vector & { width: number; height: number }
export type SurvivalStatus = { health: number; seconds: number; ended: boolean }
type Bounds = { min: Vector; max: Vector }

export function createRandom(seed: number) {
  let randomState = seed >>> 0
  return () => {
    randomState = (randomState + 0x6d2b79f5) >>> 0
    let value = Math.imul(randomState ^ (randomState >>> 15), randomState | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

export function createSurvival(seed: number) {
  return {
    enemies: [] as Enemy[],
    health: Number(survivalConfig.health),
    elapsed: 0,
    immunity: 0,
    nextSpawn: Number(survivalConfig.firstSpawn),
    wave: 0,
    bossIndex: 0,
    hostileShots: [] as (Vector & { vx: number; vy: number; life: number })[],
    impacts: [] as (Vector & { radius: number; life: number })[],
    ended: false,
    random: createRandom(seed),
  }
}

export type Survival = ReturnType<typeof createSurvival>

function spawn(state: Survival, view: View, bounds: Bounds, kind: EnemyKind) {
  const config = enemiesConfig[kind]
  const pad = survivalConfig.spawnPadding
  for (let attempt = 0; attempt < 30; attempt++) {
    const x = bounds.min.x + state.random() * (bounds.max.x - bounds.min.x)
    const y = bounds.min.y + state.random() * (bounds.max.y - bounds.min.y)
    if (x >= view.x - pad && x <= view.x + view.width + pad
      && y >= view.y - pad && y <= view.y + view.height + pad) continue
    if (state.enemies.some(enemy => (enemy.x - x) ** 2 + (enemy.y - y) ** 2
      < (enemiesConfig[enemy.kind].radius + config.radius) ** 2)) continue
    state.enemies.push({ x, y, kind, health: config.health, phase: state.random(), facing: 1 })
    return true
  }
  return false
}

function hurt(state: Survival, damage: number) {
  if (state.immunity > 0) return
  state.health = Math.max(0, state.health - damage)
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
  if (kind !== 'cultist' && kind !== 'miniboss' && kind !== 'golem') return false
  const config = attacks[kind]
  if (distance > config.range) return false
  if (state.elapsed >= (enemy.attackAt ?? 0)) {
    enemy.attackAt = state.elapsed + config.interval
    if (kind === 'cultist') {
      const shot = attacks.cultist
      if (state.hostileShots.length < survivalConfig.hostileShotLimit) {
        const angle = Math.atan2(dy, dx)
        state.hostileShots.push({ x: enemy.x, y: enemy.y, vx: Math.cos(angle) * shot.speed,
          vy: Math.sin(angle) * shot.speed, life: shot.lifetime })
      }
    } else {
      const area = attacks[kind]
      enemy.area = { x: player.x, y: player.y, remaining: area.windup, radius: area.radius, damage: area.damage }
    }
  }
  return kind === 'cultist' || Boolean(enemy.area)
}

export function updateSurvival(state: Survival, player: Vector, view: View, bounds: Bounds, dt: number) {
  if (state.ended) return
  state.elapsed = Math.min(survivalConfig.duration, state.elapsed + dt)
  state.immunity = Math.max(0, state.immunity - dt)
  const next = waves[state.wave + 1]
  if (next && state.elapsed + 1e-8 >= next.at) state.wave++
  const boss = bossSchedule[state.bossIndex]
  if (boss && state.elapsed + 1e-8 >= boss.at && spawn(state, view, bounds, boss.kind)) state.bossIndex++
  // Two slots stay available for the scheduled bosses.
  if (state.elapsed >= state.nextSpawn && state.enemies.length < survivalConfig.enemyLimit - 2) {
    const { interval, pool } = waves[state.wave]
    const kind = pool[Math.floor(state.random() * pool.length)]
    state.nextSpawn = state.elapsed + (spawn(state, view, bounds, kind) ? interval : 0.2)
  }

  const enemies = state.enemies
  for (const enemy of enemies) {
    const dx = player.x - enemy.x
    const dy = player.y - enemy.y
    const distance = Math.hypot(dx, dy)
    if (Math.abs(dx) > 1) enemy.facing = Math.sign(dx)
    if (attack(state, enemy, player, dx, dy, distance, dt) || distance === 0) continue
    const progress = Math.min(1, enemiesConfig[enemy.kind].speed * dt / distance)
    enemy.x += dx * progress
    enemy.y += dy * progress
  }

  for (let index = 0; index < enemies.length; index++) {
    const enemy = enemies[index]
    const radius = enemiesConfig[enemy.kind].radius
    for (let otherIndex = index + 1; otherIndex < enemies.length; otherIndex++) {
      const other = enemies[otherIndex]
      const dx = other.x - enemy.x
      const dy = other.y - enemy.y
      const gap = radius + enemiesConfig[other.kind].radius
      const distanceSquared = dx * dx + dy * dy
      if (distanceSquared >= gap * gap) continue
      const distance = Math.sqrt(distanceSquared)
      const push = (gap - distance) / 2
      const offsetX = distance ? dx / distance * push : push
      const offsetY = distance ? dy / distance * push : 0
      enemy.x -= offsetX
      enemy.y -= offsetY
      other.x += offsetX
      other.y += offsetY
    }
  }

  for (const enemy of enemies) {
    enemy.x = clamp(enemy.x, bounds.min.x, bounds.max.x)
    enemy.y = clamp(enemy.y, bounds.min.y, bounds.max.y)
    const { radius, damage } = enemiesConfig[enemy.kind]
    const dx = enemy.x - player.x
    const dy = enemy.y - player.y
    const gap = radius + survivalConfig.radius
    if (dx * dx + dy * dy <= gap * gap) hurt(state, damage)
  }
  for (let i = state.hostileShots.length - 1; i >= 0; i--) {
    const shot = state.hostileShots[i]
    shot.x += shot.vx * dt
    shot.y += shot.vy * dt
    shot.life -= dt
    const contact = Math.hypot(shot.x - player.x, shot.y - player.y) <= survivalConfig.radius + 4
    if (contact) hurt(state, attacks.cultist.damage)
    if (contact || shot.life <= 0) state.hostileShots.splice(i, 1)
  }
  for (let i = state.impacts.length - 1; i >= 0; i--) {
    state.impacts[i].life -= dt
    if (state.impacts[i].life <= 0) state.impacts.splice(i, 1)
  }
  if (state.elapsed >= survivalConfig.duration - 1e-8) state.elapsed = survivalConfig.duration
  state.ended = state.health === 0 || state.elapsed >= survivalConfig.duration
}
