import { getMap } from './maps'
import type { MapDefinition } from './maps'
import { necromancerCombat as config } from './necromancerRules'
import type { SpecializationId } from './specializations'
import type { Vector } from './movement'
import { isBoss } from './survival'
import type { Enemy, Survival } from './survival'

export type Summon = Vector & {
  id: number; expires: number; nextAttack: number; nextTarget: number
  target?: Enemy; facing: number; lastAttack: number
}
export const summonLimit = (spec?: SpecializationId | null) => spec === 'bonewarden' ? 6 : config.summonLimit
const summonPower = (spec?: SpecializationId | null) => spec === 'bonewarden' ? .85 : spec === 'soulreaper' ? 1.4 : 1
const slowTime = (spec?: SpecializationId | null) => config.slowSeconds * (spec === 'gravebinder' ? 2 : 1)
export function createNecromancy() {
  return { summons: [] as Summon[], nextSummon: 0, serial: 0,
    command: null as (Vector & { expires: number }) | null }
}
export type Necromancy = ReturnType<typeof createNecromancy>
const squared = (a: Vector, b: Vector) => (a.x-b.x)**2 + (a.y-b.y)**2
const common = (e: Enemy) => !isBoss(e.kind) && e.kind !== 'elite'
const clamp = (p: Vector,map: MapDefinition) => {
  const {min,max}=map.bounds
  p.x = Math.max(min.x, Math.min(max.x,p.x))
  p.y = Math.max(min.y, Math.min(max.y,p.y))
}
function spawn(state: Necromancy, pos: Vector, now: number, spec?: SpecializationId | null,map: MapDefinition = getMap()) {
  if (state.summons.length >= summonLimit(spec)) return
  const id = state.serial++
  const angle = id * 2.399963229728653
  const summon: Summon = { id, x: pos.x + Math.cos(angle)*15, y: pos.y + Math.sin(angle)*15,
    expires: now + config.lifetime, nextAttack: now + .25, nextTarget: now, facing: 1, lastAttack: -Infinity }
  clamp(summon,map)
  state.summons.push(summon)
}
export function raiseFromHit(state: Necromancy, pos: Vector, now: number, spec?: SpecializationId | null,map: MapDefinition = getMap()) {
  if (now < state.nextSummon || state.summons.length >= summonLimit(spec)) return
  spawn(state, pos, now, spec,map)
  state.nextSummon = now + config.summonCooldown
}
export function commandSummons(state: Necromancy, pos: Vector, now: number, spec?: SpecializationId | null,map: MapDefinition = getMap()) {
  state.command = { ...pos, expires: now + config.commandSeconds }
  clamp(state.command,map)
  while (state.summons.length < summonLimit(spec)) spawn(state, state.command, now, spec,map)
  for (const summon of state.summons) {
    summon.expires = now + config.lifetime
    summon.target = undefined
    summon.nextTarget = now
    // No attack cooldown reset: repeated commands cannot multiply strikes.
  }
}
export function slowEnemy(enemy: Enemy, now: number, spec?: SpecializationId | null) {
  if (common(enemy)) enemy.shadowUntil = Math.max(enemy.shadowUntil ?? 0, now + slowTime(spec))
}
export function updateSummons(state: Necromancy, survival: Survival, player: Vector, dt: number,
  power: number, spec: SpecializationId | null, strike: (index: number, damage: number) => void) {
  const now = survival.elapsed, enemies = survival.enemies
  if (state.command && state.command.expires <= now) state.command = null
  for (let i = state.summons.length-1; i >= 0; i--) if (state.summons[i].expires <= now) state.summons.splice(i, 1)
  const center = state.command && squared(state.command, player) <= config.leash**2 ? state.command : player
  for (const unit of state.summons) {
    if (squared(unit, player) > (config.leash*2)**2) {
      unit.x = player.x; unit.y = player.y
      unit.target = undefined
      unit.nextTarget = now
    }
    const outside = squared(unit, player) > config.leash**2
    if (outside) unit.target = undefined
    else if (unit.nextTarget <= now || (unit.target && (unit.target.health <= 0 || squared(unit.target, player) > config.leash**2))) {
      unit.nextTarget = now + config.targetInterval
      unit.target = undefined
      let best = config.leash**2
      for (const enemy of enemies) {
        const distance = squared(enemy, center)
        if (distance >= best || squared(enemy, player) > config.leash**2) continue
        best = distance
        unit.target = enemy
      }
    }
    const target = unit.target
    const angle = unit.id * 2.399963229728653
    const dest = target ?? { x: center.x + Math.cos(angle)*35, y: center.y + Math.sin(angle)*35 }
    const dx = dest.x-unit.x, dy = dest.y-unit.y, len = Math.hypot(dx, dy)
    if (Math.abs(dx) > 1) unit.facing = Math.sign(dx)
    const stop = target ? config.reach : 5
    if (len > stop) {
      const travel = Math.min(len-stop, config.speed*dt)
      unit.x += dx/len*travel; unit.y += dy/len*travel
      clamp(unit,survival.map)
    }
    if (!target || squared(unit, target) > config.reach**2+1e-6 || now < unit.nextAttack) continue
    const index = enemies.indexOf(target)
    if (index < 0) { unit.target = undefined; continue }
    unit.nextAttack = now + config.attackInterval
    unit.lastAttack = now
    slowEnemy(target, now, spec)
    strike(index, power * config.damageScale * summonPower(spec))
  }
}
