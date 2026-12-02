export type Vector = { x: number; y: number }
export type MovementInput = () => Vector

const directions: Partial<Record<string, Vector>> = {
  KeyW: { x: 0, y: -1 }, ArrowUp: { x: 0, y: -1 },
  KeyS: { x: 0, y: 1 }, ArrowDown: { x: 0, y: 1 },
  KeyA: { x: -1, y: 0 }, ArrowLeft: { x: -1, y: 0 },
  KeyD: { x: 1, y: 0 }, ArrowRight: { x: 1, y: 0 },
}

export function bindKeyboard(canvas: HTMLCanvasElement) {
  const held = new Set<string>()
  const press = (event: KeyboardEvent) => {
    if (!directions[event.code] || event.altKey || event.metaKey || event.ctrlKey) return
    event.preventDefault()
    held.add(event.code)
  }
  const release = (event: KeyboardEvent) => { held.delete(event.code) }
  const clear = () => held.clear()
  const visibility = () => { if (document.hidden) clear() }

  canvas.addEventListener('keydown', press)
  window.addEventListener('keyup', release)
  canvas.addEventListener('blur', clear)
  window.addEventListener('blur', clear)
  window.addEventListener('pagehide', clear)
  document.addEventListener('visibilitychange', visibility)

  const read: MovementInput = () => ({
    x: Number(held.has('KeyD') || held.has('ArrowRight')) - Number(held.has('KeyA') || held.has('ArrowLeft')),
    y: Number(held.has('KeyS') || held.has('ArrowDown')) - Number(held.has('KeyW') || held.has('ArrowUp')),
  })
  return {
    read,
    dispose() {
      canvas.removeEventListener('keydown', press)
      window.removeEventListener('keyup', release)
      canvas.removeEventListener('blur', clear)
      window.removeEventListener('blur', clear)
      window.removeEventListener('pagehide', clear)
      document.removeEventListener('visibilitychange', visibility)
    },
  }
}

export const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value))

export function move(position: Vector, input: Vector, distance: number, min: Vector, max: Vector): Vector {
  const scale = distance / Math.max(1, Math.hypot(input.x, input.y))
  return {
    x: clamp(position.x + input.x * scale, min.x, max.x),
    y: clamp(position.y + input.y * scale, min.y, max.y),
  }
}
