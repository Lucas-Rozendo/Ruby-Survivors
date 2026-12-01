import { clamp } from './movement'
import type { Vector } from './movement'

export const survivalConfig = {
  health: 100,
  radius: 9,
  immunity: 0.85,
  duration: 180,
  firstSpawn: 1,
  spawnInterval: 2.6,
  minimumInterval: 0.55,
  acceleration: 0.028,
  enemyLimit: 60,
  spawnPadding: 24,
} as const

export const enemiesConfig = {
  slime: { name: 'Ruby Slime', speed: 34, health: 18, damage: 8, radius: 9 },
  bat: { name: 'Shadow Bat', speed: 82, health: 12, damage: 11, radius: 8 },
  guardian: { name: 'Skeleton Guardian', speed: 43, health: 45, damage: 18, radius: 11 },
} as const

export type EnemyKind = keyof typeof enemiesConfig
export type Enemy = Vector & { kind: EnemyKind; health: number; phase: number; facing: number }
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
    ended: false,
    random: createRandom(seed),
  }
}

export type Survival = ReturnType<typeof createSurvival>

function spawn(state: Survival, view: View, bounds: Bounds) {
  const roll = state.random()
  const kind = state.elapsed >= 22 && roll < 0.26 ? 'guardian'
    : state.elapsed >= 10 && roll < 0.63 ? 'bat' : 'slime'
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

export function updateSurvival(state: Survival, player: Vector, view: View, bounds: Bounds, dt: number) {
  if (state.ended) return
  state.elapsed = Math.min(survivalConfig.duration, state.elapsed + dt)
  state.immunity = Math.max(0, state.immunity - dt)
  if (state.elapsed >= state.nextSpawn && state.enemies.length < survivalConfig.enemyLimit) {
    const interval = Math.max(survivalConfig.minimumInterval,
      survivalConfig.spawnInterval - state.elapsed * survivalConfig.acceleration)
    state.nextSpawn = state.elapsed + (spawn(state, view, bounds) ? interval : 0.2)
  }

  const enemies = state.enemies
  for (const enemy of enemies) {
    const dx = player.x - enemy.x
    const dy = player.y - enemy.y
    const distance = Math.hypot(dx, dy)
    if (distance === 0) continue
    if (Math.abs(dx) > 1) enemy.facing = Math.sign(dx)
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
    if (dx * dx + dy * dy > gap * gap || state.immunity > 0) continue
    state.health = Math.max(0, state.health - damage)
    state.immunity = survivalConfig.immunity
  }
  state.ended = state.health === 0 || state.elapsed >= survivalConfig.duration
}
