import rules from './rules.json'
import type { Vector } from './movement'
import type { Bounds, Enemy, Survival } from './survival'
import { updateGolem } from './golem'

import { necromancerCombat } from './necromancerRules'
const { attacks, survival: survivalConfig } = rules
type Hurt = (state: Survival, damage: number) => void

function attack(state: Survival, enemy: Enemy, player: Vector, dx: number, dy: number, distance: number, dt: number, hurt: Hurt) {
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

export function updateEnemies(state: Survival, player: Vector, bounds: Bounds, dt: number, hurt: Hurt) {
  const enemies = state.enemies
  for (const enemy of enemies) {
    const dx = player.x - enemy.x
    const dy = player.y - enemy.y
    const distance = Math.hypot(dx, dy)
    if (!enemy.golemCast && Math.abs(dx) > 1) enemy.facing = Math.sign(dx)
    const casting = enemy.kind === 'golem' ? updateGolem(state, enemy, player, distance, bounds, hurt)
      : attack(state, enemy, player, dx, dy, distance, dt, hurt)
    if (casting || distance === 0) continue
    const speed = enemy.rageAt === undefined ? enemy.speed : enemy.speed * attacks.golem.rageSpeed
    const progress = Math.min(1, speed * ((enemy.shadowUntil ?? 0) > state.elapsed ? necromancerCombat.slowScale : 1) * dt / distance)
    enemy.x += dx * progress
    enemy.y += dy * progress
  }
}
