import rules from './rules.json'
import type { Vector } from './movement'

const steps = rules.combat.aimSteps
const turn = Math.PI * 2
export const aimAngle = (aim: number) => aim * turn / steps

export function aimFromVector(x: number, y: number, previous: number) {
  if (!x && !y) return previous
  return (Math.round(Math.atan2(y, x) * steps / turn) + steps) % steps
}

export function aimFromPointer(point: Vector, rect: { left: number; top: number; width: number; height: number },
  player: Vector, width: number, height: number, previous: number) {
  if (!rect.width || !rect.height) return previous
  const x = (point.x - rect.left) * width / rect.width - player.x
  const y = (point.y - rect.top) * height / rect.height - player.y
  if (x * x + y * y < 4) return previous
  return aimFromVector(x, y, previous)
}
