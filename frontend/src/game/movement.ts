export type Vector = { x: number; y: number }
export type MovementInput = () => Vector

const directions: Partial<Record<string, Vector>> = {
  KeyW: { x: 0, y: -1 }, ArrowUp: { x: 0, y: -1 },
  KeyS: { x: 0, y: 1 }, ArrowDown: { x: 0, y: 1 },
  KeyA: { x: -1, y: 0 }, ArrowLeft: { x: -1, y: 0 },
  KeyD: { x: 1, y: 0 }, ArrowRight: { x: 1, y: 0 },
}

function editing(target: EventTarget | null) {
  return target instanceof HTMLElement && (target.isContentEditable
    || Boolean(target.closest('input:not([type="range"]), textarea, select, [role="textbox"]')))
}

const onSlider = (target: EventTarget | null) => target instanceof HTMLInputElement && target.type === 'range'

export function bindKeyboard(enabled: () => boolean) {
  const held = new Set<string>()
  const press = (event: KeyboardEvent) => {
    if (!Object.hasOwn(directions, event.code) || !enabled() || editing(event.target)
      || (event.code.startsWith('Arrow') && onSlider(event.target))
      || event.isComposing || event.altKey || event.metaKey || event.ctrlKey) return
    event.preventDefault()
    if (!event.repeat) held.add(event.code)
  }
  const release = (event: KeyboardEvent) => { held.delete(event.code) }
  const clear = () => held.clear()
  const visibility = () => { if (document.hidden) clear() }
  const focus = (event: FocusEvent) => {
    if (editing(event.target)) clear()
    else if (onSlider(event.target))
      for (const code of held) { if (code.startsWith('Arrow')) held.delete(code) }
  }

  const listeners = new AbortController()
  const options = { signal: listeners.signal }
  const capture = { ...options, capture: true }
  window.addEventListener('keydown', press, capture)
  window.addEventListener('keyup', release, capture)
  document.addEventListener('focusin', focus, options)
  window.addEventListener('blur', clear, options)
  window.addEventListener('pagehide', clear, options)
  document.addEventListener('visibilitychange', visibility, options)

  const read: MovementInput = () => ({
    x: Number(held.has('KeyD') || held.has('ArrowRight')) - Number(held.has('KeyA') || held.has('ArrowLeft')),
    y: Number(held.has('KeyS') || held.has('ArrowDown')) - Number(held.has('KeyW') || held.has('ArrowUp')),
  })
  return {
    read,
    clear,
    dispose() {
      clear()
      listeners.abort()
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
