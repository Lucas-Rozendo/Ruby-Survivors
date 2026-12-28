export type Vector = { x: number; y: number }

export const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value))

export function move(position: Vector, input: Vector, distance: number, min: Vector, max: Vector): Vector {
  const scale = distance / Math.max(1, Math.hypot(input.x, input.y))
  return {
    x: clamp(position.x + input.x * scale, min.x, max.x),
    y: clamp(position.y + input.y * scale, min.y, max.y),
  }
}
