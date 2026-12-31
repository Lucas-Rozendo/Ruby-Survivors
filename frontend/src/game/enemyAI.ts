import rules from './rules.json'
import type { Vector } from './movement'
import type { Bounds, Enemy, Survival } from './survival'
import { updateGolem } from './golem'

import { necromancerCombat } from './necromancerRules'
import { moveBody, routeTarget, wallFraction } from './mapCollision'
import { updateTactics } from './enemyTactics'
import { updateEnhancedGolem } from './golemEncounter'
import { updateExecutioner } from './executioner'
import { updateTharok } from './tharok'
import { updateVarkh } from './varkh'
import { updateMalachar } from './malachar'
const { attacks, survival: survivalConfig } = rules
type Hurt = (state: Survival, damage: number) => void

function attack(state: Survival, enemy: Enemy, player: Vector, dx: number, dy: number, distance: number, dt: number, hurt: Hurt, canSee = true) {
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
  if (!canSee || distance > config.range) return false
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
    if ((enemy.comboFrozenUntil ?? 0) > state.elapsed) continue
    const dx = player.x - enemy.x
    const dy = player.y - enemy.y
    const distance = Math.hypot(dx, dy)
    if (!enemy.golemCast && !enemy.executioner?.cast && !enemy.tharok?.cast && !enemy.varkh?.cast && !enemy.malachar?.cast && Math.abs(dx) > 1) enemy.facing = Math.sign(dx)
    const map=state.map, tiled=map.obstacles.length>0
    const canSee=!tiled || wallFraction(map,enemy,player)===1
    if(state.tactical&&enemy.tactics&&updateTactics(state,enemy,player,dt,hurt,canSee))continue
    const casting = enemy.malachar?updateMalachar(state,enemy,player,distance,canSee,hurt):enemy.varkh?updateVarkh(state,enemy,player,distance,canSee,hurt):enemy.tharok?updateTharok(state,enemy,player,distance,canSee,hurt):enemy.executioner?updateExecutioner(state,enemy,player,distance,canSee,hurt):enemy.kind === 'golem' ? (state.golemEnhanced?updateEnhancedGolem:updateGolem)(state, enemy, player, distance, bounds, hurt,canSee)
      : state.tactical&&enemy.tactics?false:attack(state, enemy, player, dx, dy, distance, dt, hurt,canSee)
    if (casting || distance === 0) continue
    const speed = enemy.rageAt === undefined ? enemy.speed : enemy.speed * attacks.golem.rageSpeed
    const effectiveSpeed=speed * ((enemy.shadowUntil ?? 0) > state.elapsed ? necromancerCombat.slowScale : 1)
    if(tiled) {
      const radius=rules.enemies[enemy.kind].radius
      const target=routeTarget(map,state.navigation,enemy,player,radius)
      const tx=target.x-enemy.x, ty=target.y-enemy.y, length=Math.hypot(tx,ty)
      if(length>0) {
        const t=Math.min(1,effectiveSpeed*dt/length)
        const next=moveBody(map,enemy,{x:enemy.x+tx*t,y:enemy.y+ty*t},radius)
        if(Math.abs(tx)>1)enemy.facing=Math.sign(tx)
        enemy.x=next.x;enemy.y=next.y
      }
      continue
    }
    const progress = Math.min(1, effectiveSpeed * dt / distance)
    enemy.x += dx * progress
    enemy.y += dy * progress
  }
}
