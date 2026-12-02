import { aimFromPointer, aimFromVector } from './aim'
import { bindJoystick } from './joystick'
import type { Vector } from './movement'

export function bindAttack(canvas: HTMLCanvasElement, pad: HTMLDivElement, thumb: HTMLSpanElement,
  button: HTMLButtonElement, specialButton: HTMLButtonElement, enabled: () => boolean) {
  let aim = 0
  let mouse: Vector | null = null
  let mouseId: number | null = null
  let buttonId: number | null = null
  let queued = false
  let specialQueued = false
  const stick = bindJoystick(pad, thumb, ({ x, y }) => {
    mouse = null
    aim = aimFromVector(x, y, aim)
  })
  const listeners = new AbortController()
  const options = { signal: listeners.signal }

  const move = (event: PointerEvent) => {
    if (event.pointerType === 'mouse' || event.pointerType === 'pen')
      mouse = { x: event.clientX, y: event.clientY }
  }

  function clear() {
    const capturedMouse = mouseId
    const capturedButton = buttonId
    mouseId = buttonId = null
    queued = false
    specialQueued = false
    mouse = null
    stick.clear()
    if (capturedMouse !== null && canvas.hasPointerCapture(capturedMouse)) canvas.releasePointerCapture(capturedMouse)
    if (capturedButton !== null && button.hasPointerCapture(capturedButton)) button.releasePointerCapture(capturedButton)
    button.classList.remove('engaged')
  }

  canvas.addEventListener('pointermove', move, options)
  pad.addEventListener('pointerdown', () => { if (stick.read() !== null) queued = true }, options)
  pad.addEventListener('pointercancel', () => { queued = false }, options)
  canvas.addEventListener('pointerdown', event => {
    if (event.pointerType === 'touch' || event.button !== 0 || mouseId !== null) return
    move(event)
    mouseId = event.pointerId
    queued = true
    canvas.setPointerCapture(event.pointerId)
  }, options)
  button.addEventListener('pointerdown', event => {
    if (event.button !== 0 || buttonId !== null) return
    buttonId = event.pointerId
    button.setPointerCapture(event.pointerId)
    button.classList.add('engaged')
    queued = true
  }, options)
  button.addEventListener('click', event => { if (event.detail === 0) queued = true }, options)
  specialButton.addEventListener('click', () => { if (enabled()) specialQueued = true }, options)
  window.addEventListener('keydown', event => {
    if (event.code !== 'Space' || !enabled() || event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return
    if (event.target instanceof HTMLElement &&
      (event.target.isContentEditable || event.target.closest('button, input, select, textarea, a, [role="button"]'))) return
    event.preventDefault()
    if (!event.repeat) specialQueued = true
  }, options)
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    canvas.addEventListener(type, event => {
      if (event.pointerId !== mouseId || (type === 'pointerup' && event.button !== 0)) return
      mouseId = null
      if (type !== 'pointerup') queued = false
    }, options)
    button.addEventListener(type, event => {
      if (event.pointerId !== buttonId) return
      buttonId = null
      button.classList.remove('engaged')
      if (type !== 'pointerup') queued = false
    }, options)
  }
  window.addEventListener('blur', clear, options)
  window.addEventListener('pagehide', clear, options)
  document.addEventListener('visibilitychange', clear, options)

  return {
    read(player: Vector, width: number, height: number) {
      const aiming = stick.read() !== null
      if (mouse && !aiming) aim = aimFromPointer(mouse, canvas.getBoundingClientRect(), player, width, height, aim)
      const firing = queued || mouseId !== null || buttonId !== null || aiming
      const special = specialQueued
      queued = false
      specialQueued = false
      return { aim, firing, special }
    },
    clear,
    dispose() { listeners.abort(); clear(); stick.dispose() },
  }
}
