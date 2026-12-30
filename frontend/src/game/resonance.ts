import rules from './rules.json'
import { moveBody } from './mapCollision'
import { effect } from './effects'
import type { Effect } from './effects'
import type { Vector } from './movement'
import type { Enemy, Survival } from './survival'
import { isBoss } from './survival'
import { echoDodge } from './equipment'

export type Element = 'fire' | 'ice' | 'physical'
const config = rules.resonance
const tickAt = (elapsed: number) => Math.round(elapsed * rules.hz)
type Burst = Vector & { element: Element; due: number; count: number; seen: Set<Enemy> }

export function createResonance() {
  return { pending: [] as Burst[], ready: { fire: 0, ice: 0, physical: 0 },
    activations: 0, last: null as Element | null }
}
type Resonance = ReturnType<typeof createResonance>

export function prime(enemy: Enemy, elapsed: number) {
  enemy.rubyUntil = tickAt(elapsed) + config.markTicks
}

// Only on a successful dodge activation. Stable tie order follows enemy spawn order.
export function primeDodgeEcho(survival: Survival, player: Vector) {
  const nearest = survival.enemies.map((enemy, index) => ({ enemy, index,
    distance: (enemy.x - player.x) ** 2 + (enemy.y - player.y) ** 2 }))
    .filter(target => target.distance <= echoDodge.radius ** 2)
    .sort((a, b) => a.distance - b.distance || a.index - b.index)
  for (const { enemy } of nearest.slice(0, echoDodge.targets)) prime(enemy, survival.elapsed)
}

export function trigger(state: Resonance, enemy: Enemy, element: Element, elapsed: number) {
  const tick = tickAt(elapsed)
  if ((enemy.rubyUntil ?? 0) <= tick || tick < state.ready[element]) return
  delete enemy.rubyUntil
  state.ready[element] = tick + config.cooldownTicks
  state.pending.push({ x: enemy.x, y: enemy.y, element, due: tick, count: 1, seen: new Set() })
}

// Fixed radial spokes. A target touching several shards takes one hit.
function touchesShard(dx: number, dy: number, radius: number) {
  const step = 2 * Math.PI / config.ice.shards
  const angle = Math.round(Math.atan2(dy, dx) / step) * step
  return Math.abs(dx * Math.sin(angle) - dy * Math.cos(angle)) <= radius + config.ice.width
}

function push(enemy: Enemy, origin: Vector, player: Vector, survival: Survival) {
  if (isBoss(enemy.kind) || enemy.kind === 'elite') return
  let dx = enemy.x - origin.x, dy = enemy.y - origin.y
  if (!dx && !dy) { dx = enemy.x - player.x; dy = enemy.y - player.y }
  const scale = config.physical.push / (Math.hypot(dx, dy) || 1)
  const pos=moveBody(survival.map,enemy,{x:enemy.x+dx*scale,y:enemy.y+dy*scale},rules.enemies[enemy.kind].radius)
  enemy.x=pos.x;enemy.y=pos.y
}

// Resolve after direct hits, so removing enemies never invalidates the original attack loop.
// Only fire may enqueue a successor. Reserve its mark before damage, even if the host dies.
export function resolveReactions(state: Resonance, survival: Survival, player: Vector, power: number,
  visuals: { effects: Effect[] }, damage: (index: number, amount: number) => void,
  modifier?: { element: Element | null; reactionDamage: number; reactionRange: number }) {
  const tick = tickAt(survival.elapsed)
  const { enemies } = survival
  for (let i = state.pending.length - 1; i >= 0; i--) {
    const burst = state.pending[i]
    if (tick < burst.due) continue
    state.pending.splice(i, 1)
    const { element, seen } = burst
    const boosted = modifier?.element === element ? modifier : undefined
    const radius = config[element].radius * (boosted?.reactionRange ?? 1)
    const scale = config[element].scale * (boosted?.reactionDamage ?? 1)
    if (element === 'fire' && burst.count < config.fire.maxBursts) {
      let next: Enemy | undefined, best = config.fire.linkRange ** 2
      for (const enemy of enemies) {
        if (seen.has(enemy) || (enemy.rubyUntil ?? 0) <= tick) continue
        const d = (enemy.x - burst.x) ** 2 + (enemy.y - burst.y) ** 2
        if (d > best || (next && d === best)) continue
        best = d
        next = enemy
      }
      if (next) {
        delete next.rubyUntil
        state.pending.push({ x: next.x, y: next.y, element, count: burst.count + 1,
          due: tick + config.fire.delayTicks, seen })
      }
    }
    for (let j = enemies.length - 1; j >= 0; j--) {
      const enemy = enemies[j]
      if (seen.has(enemy)) continue
      const dx = enemy.x - burst.x, dy = enemy.y - burst.y
      const body = rules.enemies[enemy.kind].radius
      if (dx * dx + dy * dy > (radius + body) ** 2) continue
      if (element === 'ice' && !touchesShard(dx, dy, body)) continue
      seen.add(enemy)
      damage(j, power * scale)
      if (element === 'physical' && enemy.health > 0) push(enemy, burst, player,survival)
    }
    state.last = element
    state.activations++
    effect(visuals, burst, element, .32, { radius })
  }
}
