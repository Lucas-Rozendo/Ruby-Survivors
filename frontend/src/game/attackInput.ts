import { aimFromPointer, aimFromVector } from './aim'
import { bindJoystick } from './joystick'
import type { Vector } from './movement'

export function bindAttack(canvas: HTMLCanvasElement, pad: HTMLDivElement, thumb: HTMLSpanElement,
  button: HTMLButtonElement, specialButton: HTMLButtonElement, enabled: () => boolean, dodgeButton?: HTMLButtonElement, activeButtons?: readonly [HTMLButtonElement,HTMLButtonElement]) {
  let aim = 0
  let mouse: Vector | null = null
  let mouseId: number | null = null
  let buttonId: number | null = null
  let queued = false
  let specialQueued = false
  let dodgeQueued = false
  let activeQueued = 0
  const stick = bindJoystick(pad, thumb, ({ x, y }) => {
    mouse = null
    aim = aimFromVector(x, y, aim)
  }, enabled)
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
    dodgeQueued = false
    activeQueued = 0
    mouse = null
    stick.clear()
    if (capturedMouse !== null && canvas.hasPointerCapture(capturedMouse)) canvas.releasePointerCapture(capturedMouse)
    if (capturedButton !== null && button.hasPointerCapture(capturedButton)) button.releasePointerCapture(capturedButton)
    button.classList.remove('engaged')
  }

  canvas.addEventListener('pointermove', move, options)
  pad.addEventListener('pointerdown', () => {
    const direction = stick.read()
    if (enabled() && direction && (direction.x || direction.y)) queued = true
  }, options)
  pad.addEventListener('pointercancel', () => { queued = false }, options)
  canvas.addEventListener('pointerdown', event => {
    if (!enabled() || event.pointerType === 'touch' || event.button !== 0 || mouseId !== null) return
    move(event)
    mouseId = event.pointerId
    queued = true
    canvas.setPointerCapture(event.pointerId)
  }, options)
  button.addEventListener('pointerdown', event => {
    if (!enabled() || event.button !== 0 || buttonId !== null) return
    buttonId = event.pointerId
    button.setPointerCapture(event.pointerId)
    button.classList.add('engaged')
    queued = true
  }, options)
  button.addEventListener('click', event => { if (enabled() && event.detail === 0) queued = true }, options)
  // Adventure buttons respond on press, not release. Keyboard/accessibility clicks still work.
  const pulse = (control:HTMLButtonElement|undefined,queue:()=>void) => {
    if(activeButtons)control?.addEventListener('pointerdown',event=>{if(enabled()&&event.button===0)queue()},options)
    control?.addEventListener('click',event=>{if(enabled()&&(!activeButtons||!event.detail))queue()},options)
  }
  pulse(specialButton,()=>{specialQueued=true})
  pulse(dodgeButton,()=>{dodgeQueued=true})
  activeButtons?.forEach((control,slot)=>pulse(control,()=>{activeQueued|=1<<slot}))
  window.addEventListener('keydown', event => {
    const dodgeKey = event.code === 'ShiftLeft' || event.code === 'ShiftRight'
    const activeKey = activeButtons && (event.code === 'KeyQ' ? 1 : event.code === 'KeyE' ? 2 : 0)
    if ((!dodgeKey && !activeKey && event.code !== 'Space') || !enabled() || event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return
    const focusedCombatButton=activeButtons&&[button,specialButton,dodgeButton,...activeButtons].includes(event.target as HTMLButtonElement)
    if (event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.closest(
      dodgeKey || activeKey || focusedCombatButton ? 'input, select, textarea, [role="textbox"]' : 'button, input, select, textarea, a, [role="button"]'))) return
    event.preventDefault()
    if (!event.repeat) {
      if (dodgeKey) dodgeQueued = true
      else if (activeKey) activeQueued |= activeKey
      else specialQueued = true
    }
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
      if (!enabled()) { clear(); return { aim, firing: false, special: false, dodge: false, ...(activeButtons ? {active:0} : {}) } }
      const direction = stick.read()
      const aiming = direction !== null && Boolean(direction.x || direction.y)
      if (mouse && !aiming) aim = aimFromPointer(mouse, canvas.getBoundingClientRect(), player, width, height, aim)
      const firing = queued || mouseId !== null || buttonId !== null || aiming
      const special = specialQueued
      const dodge = dodgeQueued
      const active = activeQueued
      queued = false
      specialQueued = false
      dodgeQueued = false
      activeQueued = 0
      return { aim, firing, special, dodge, ...(activeButtons ? {active} : {}) }
    },
    clear,
    dispose() { listeners.abort(); clear(); stick.dispose() },
  }
}
