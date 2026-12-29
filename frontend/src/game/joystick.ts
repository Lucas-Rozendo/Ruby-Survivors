import type { Vector } from './movement'

const neutral = { x: 0, y: 0 }
const directions: Vector[] = [
  { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }, { x: -1, y: 1 },
  { x: -1, y: 0 }, { x: -1, y: -1 }, { x: 0, y: -1 }, { x: 1, y: -1 },
]

export function bindJoystick(pad: HTMLDivElement, thumb: HTMLSpanElement, onAim?: (direction: Vector) => void, enabled = () => true) {
  let pointer: number | null = null
  let center = neutral
  let radius = 1
  let direction = neutral

  function clear() {
    const id = pointer
    pointer = null
    direction = neutral
    thumb.style.transform = ''
    pad.classList.remove('engaged')
    if (id !== null && pad.hasPointerCapture(id)) pad.releasePointerCapture(id)
  }

  function move(event: PointerEvent) {
    if (event.pointerId !== pointer) return
    const x = event.clientX - center.x
    const y = event.clientY - center.y
    const distance = Math.hypot(x, y)
    const scale = radius / Math.max(radius, distance)
    thumb.style.transform = `translate(${x * scale}px, ${y * scale}px)`
    // The official replay accepts integer axes; the motor normalizes diagonals.
    const sector = Math.round(Math.atan2(y, x) / (Math.PI / 4))
    direction = distance < radius * 0.24 ? neutral : directions[(sector + 8) % 8]
    if (onAim) onAim(distance < radius * 0.24 ? neutral : { x, y })
  }

  function down(event: PointerEvent) {
    if (!enabled() || pointer !== null || event.button !== 0) return
    event.preventDefault()
    const rect = pad.getBoundingClientRect()
    center = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
    radius = Math.max(1, rect.width * 0.32)
    pad.setPointerCapture(event.pointerId)
    pointer = event.pointerId
    pad.classList.add('engaged')
    move(event)
  }

  const end = (event: PointerEvent) => { if (event.pointerId === pointer) clear() }
  const listeners = new AbortController()
  const options = { signal: listeners.signal }
  pad.addEventListener('pointerdown', down, options)
  pad.addEventListener('pointermove', move, options)
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
    pad.addEventListener(name, end, options)
  window.addEventListener('blur', clear, options)
  window.addEventListener('pagehide', clear, options)
  window.addEventListener('resize', clear, options)
  document.addEventListener('visibilitychange', clear, options)

  return {
    clear,
    read: () => pointer === null ? null : direction,
    dispose() {
      listeners.abort()
      clear()
    },
  }
}
