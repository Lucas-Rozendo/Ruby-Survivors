import type { Vector } from './movement'

// v13 orbit parameters are shared by the simulation and Canvas.
export const orbitRule = { radius: 42, radiansPerSecond: 2.8, hitRadius: 6, repeatSeconds: 0.55, damageScale: 0.8 } as const

export function orbitPositions(count: number, player: Vector, time: number) {
  return Array.from({ length: count }, (_, index) => {
    const angle = time * orbitRule.radiansPerSecond + index * 2 * Math.PI / count
    return { x: player.x + Math.cos(angle) * orbitRule.radius, y: player.y + Math.sin(angle) * orbitRule.radius }
  })
}
