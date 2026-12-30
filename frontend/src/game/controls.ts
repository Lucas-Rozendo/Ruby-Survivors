import { bindKeyboard } from './keyboard'
import { bindJoystick } from './joystick'
import { bindAttack } from './attackInput'

type Controls = {
  canvas: HTMLCanvasElement
  pad: HTMLDivElement; thumb: HTMLSpanElement
  aimPad: HTMLDivElement; aimThumb: HTMLSpanElement
  attackButton: HTMLButtonElement; specialButton: HTMLButtonElement
  dodgeButton?: HTMLButtonElement
  activeButtons?: readonly [HTMLButtonElement,HTMLButtonElement]
}

export function bindControls({ canvas, pad, thumb, aimPad, aimThumb, attackButton, specialButton, dodgeButton, activeButtons }: Controls,
  enabled: () => boolean) {
  const keyboard = bindKeyboard(enabled)
  const joystick = bindJoystick(pad, thumb, undefined, enabled)
  const attack = bindAttack(canvas, aimPad, aimThumb, attackButton, specialButton, enabled, dodgeButton, activeButtons)
  const clearInput = () => { keyboard.clear(); joystick.clear(); attack.clear() }
  const gestures = new AbortController()
  const options = { passive: false, signal: gestures.signal }
  const preventGesture = (event: Event) => event.preventDefault()
  const screen = canvas.closest('.match-screen')
  screen?.addEventListener('gesturestart', preventGesture, options)
  screen?.addEventListener('gesturechange', preventGesture, options)
  screen?.addEventListener('wheel', event => {
    if ((event as WheelEvent).ctrlKey) event.preventDefault()
  }, options)

  return {
    readMovement: () => joystick.read() ?? keyboard.read(),
    readAttack: attack.read,
    clear: clearInput,
    dispose() {
      keyboard.dispose()
      joystick.dispose()
      attack.dispose()
      gestures.abort()
    },
  }
}
