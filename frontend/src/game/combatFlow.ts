import type { Progress } from './combat'
import type { Vector } from './movement'
import type { WeaponId } from './weapons'

export const bufferTicks = 6
type Intent = { until: number; aim: number }
export function createFlow() {
  return { velocity: { x: 0, y: 0 }, held: false, attack: undefined as Intent | undefined,
    special: undefined as Intent | undefined, dodge: undefined as (Intent & {direction?:Vector}) | undefined,
    active: [undefined, undefined] as [Intent | undefined, Intent | undefined] }
}
export type CombatFlow = ReturnType<typeof createFlow>
export function clearFlow(flow: CombatFlow) { Object.assign(flow, createFlow()) }

// Direction changes immediately; acceleration is scalar for the chosen heading.
// Two ticks to stop, three to reach full speed, never drift against a new input.
export function responsiveMotion(flow: CombatFlow, input: Vector, scale: number): Vector {
  const magnitude = Math.hypot(input.x, input.y)
  const old = Math.hypot(flow.velocity.x, flow.velocity.y)
  const target = magnitude > 0 ? Math.min(1, magnitude) * scale : 0
  const speed = old < target ? Math.min(target, old + 1 / 3) : Math.max(target, old - .5)
  const direction = magnitude ? { x: input.x / magnitude, y: input.y / magnitude }
    : old ? { x: flow.velocity.x / old, y: flow.velocity.y / old } : { x: 0, y: 0 }
  flow.velocity = { x: direction.x * speed, y: direction.y * speed }
  return flow.velocity
}

// Movement and dodge windows use the existing weapon preparation/recovery.
const profiles: Record<WeaponId, { move: number; lock: number }> = {
  sword: { move: .85, lock: .045 }, axe: { move: .45, lock: .12 }, spear: { move: .72, lock: .07 },
  staff: { move: .95, lock: .025 }, ray: { move: .82, lock: .055 }, cataclysm: { move: .55, lock: .11 },
  bow: { move: .8, lock: .055 }, shadowStaff: { move: .9, lock: .035 },
}
export function attackMotion(combat: Progress, elapsed: number, windup: number) {
  const profile = profiles[combat.weapon.id]
  const swing = combat.swing
  const age = swing ? swing.struckAt===undefined?elapsed-swing.started-windup:elapsed-swing.struckAt : combat.lastCast?.weapon === combat.weapon.id
    ? elapsed - combat.lastCast.at : Infinity
  const preparing = Boolean(swing && !swing.struck)
  const locked = !preparing && age < profile.lock
  const recovery = !preparing && age >= profile.lock && age < profile.lock + .12
  const movement = preparing || locked ? profile.move : recovery
    ? profile.move + (1 - profile.move) * (age - profile.lock) / .12 : 1
  return { movement, dodgeAllowed: !locked, preparing }
}

export function queueFlow(flow: CombatFlow, tick: number, aim: number, firing: boolean, special: boolean, dodge: boolean, active = 0, direction?:Vector) {
  for (const key of ['attack', 'special', 'dodge'] as const)
    if (flow[key] && flow[key]!.until < tick) flow[key] = undefined
  const intent = () => ({ until: tick + bufferTicks - 1, aim })
  if (firing && !flow.held) flow.attack = intent()
  if (special) flow.special = intent()
  if (dodge) flow.dodge = {...intent(),...(direction?{direction:{...direction}}:{})}
  for (const slot of [0, 1] as const) {
    if (flow.active[slot] && flow.active[slot]!.until < tick) flow.active[slot] = undefined
    if (active & (1 << slot)) flow.active[slot] = intent()
  }
  flow.held = firing
}
