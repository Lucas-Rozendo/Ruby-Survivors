import rules from './rules.json'
import { aimAngle } from './aim'
import type { ClassId } from './classes'
import type { Vector } from './movement'
import { archerCombat } from './archerRules'

import { necromancerCombat } from './necromancerRules'
export const dodgeRule = { ...rules.combat.dodge, archer: archerCombat.dodge, necromancer: necromancerCombat.dodge }
export function createDodge() {
  return { remaining: 0, cooldown: 0, active: false, x: 0, y: 0, uses: 0 }
}
export type Dodge = ReturnType<typeof createDodge>

// Called once per fixed simulation tick, before movement and incoming damage.
export function advanceDodge(state: Dodge, classId: ClassId, input: Vector, aim: number, requested: boolean, extraCooldown = 0) {
  const config = dodgeRule[classId]
  state.cooldown = Math.max(0, state.cooldown - 1)
  if (requested && state.cooldown === 0 && state.remaining === 0) {
    const angle = aimAngle(aim)
    const vector = input.x || input.y ? input : { x: Math.cos(angle), y: Math.sin(angle) }
    const norm = Math.hypot(vector.x, vector.y)
    state.x = vector.x / norm
    state.y = vector.y / norm
    state.remaining = config.durationTicks
    state.cooldown = config.cooldownTicks + extraCooldown
    state.uses++
  }
  state.active = state.remaining > 0
  if (state.active) state.remaining--
  return state.active
}
