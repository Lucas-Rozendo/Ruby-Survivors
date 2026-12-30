import rules from './rules.json'
import { moveBody } from './mapCollision'
import type { Enemy, Survival } from './survival'
import type { Vector } from './movement'

const enemiesConfig = rules.enemies
const { shotSpeed } = rules.combat

// The order of pair resolution matters: each displacement affects the next pair.
export function separateEnemies(state: Survival) {
  const { enemies } = state
  const size = enemies.length
  if (size > state.collisionX.length) {
    state.collisionX = new Float64Array(size)
    state.collisionY = new Float64Array(size)
    state.collisionRadius = new Float64Array(size)
    state.anchored = new Uint8Array(size)
  }
  const { collisionX: x, collisionY: y, collisionRadius: radius, anchored } = state
  for (let i = 0; i < size; i++) {
    const enemy = enemies[i]
    x[i] = enemy.x
    y[i] = enemy.y
    radius[i] = enemiesConfig[enemy.kind].radius
    anchored[i] = Number(Boolean(enemy.golemCast || enemy.executioner?.cast || enemy.tharok?.cast || enemy.varkh?.cast || enemy.malachar?.cast || enemy.tactics?.cast?.phase==='warning' || enemy.tactics?.cast?.phase==='dash'))
  }
  for (let i = 0; i < size; i++) {
    let px = x[i], py = y[i]
    const r = radius[i]
    // One squared-distance branch avoids two unpredictable axis branches in crowds.
    for (let j = i + 1; j < size; j++) {
      const dx = x[j] - px
      const dy = y[j] - py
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
    if (state.map.obstacles.length) {
      const next=moveBody(state.map,enemies[i],{x:px,y:py},r)
      enemies[i].x=next.x; enemies[i].y=next.y
      x[i]=next.x; y[i]=next.y
    } else {
      enemies[i].x = px
      enemies[i].y = py
    }
  }
}

type MovingShot = Vector & { vx: number; vy: number; speed?: number; pierced?: WeakSet<Enemy> }

export function contactDistance(shot: MovingShot, enemy: Enemy, ux: number, uy: number, travel: number) {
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

export function struckEnemy(shot: MovingShot, travel: number, enemies: Enemy[]) {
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
