import rules from './rules.json'
import { clamp } from './movement'
import type { Vector } from './movement'

const a = rules.arena

export function cameraView(x: number, y: number, width = a.viewWidth, height = a.viewHeight) {
  return { width, height,
    x: Math.round(clamp(x - width / 2, 0, a.width - width)),
    y: Math.round(clamp(y - height / 2, 0, a.height - height)) }
}

export function drawCamera(x: number, y: number, width: number, height: number, specialAge: number, shake: boolean,
  impactAge = Infinity, strength = 0) {
  const view = cameraView(x, y, width, height)
  const decay = shake && specialAge < .28 ? 1 - specialAge / .28 : 0
  const impact = shake && impactAge >= 0 && impactAge < .10 ? (1 - impactAge / .10) * strength : 0
  const cameraX = Math.max(0, Math.min(a.width - width,
    view.x + (decay ? Math.round(Math.sin(specialAge * 97) * decay * 3) : 0)
      + (impact ? Math.round(Math.cos(impactAge * 112) * impact) : 0)))
  const cameraY = Math.max(0, Math.min(a.height - height,
    view.y + (decay ? Math.round(Math.sin(specialAge * 71) * decay * 2) : 0)
      + (impact ? Math.round(Math.sin(impactAge * 83) * impact * .6) : 0)))
  return { cameraX, cameraY, offset: { x: cameraX - view.x, y: cameraY - view.y } }
}

// Input follows the last rendered shake but uses the current simulation position.
export function screenPlayer(position: Vector, width: number, height: number, offset: Vector) {
  const view = cameraView(position.x, position.y, width, height)
  return { x: position.x - view.x - offset.x, y: position.y - view.y - offset.y }
}
