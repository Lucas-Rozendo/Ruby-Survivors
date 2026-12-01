import { clamp, move } from './movement'
import type { MovementInput } from './movement'
import { height, paintArena, width } from './paintArena'

const step = 1 / 60
const speed = 132
const frameSize = 48
const map = { x: width * 2, y: height * 2 }
const min = { x: 34, y: 38 }
const max = { x: map.x - 34, y: map.y - 24 }

export async function loadSprite(url: string) {
  const image = new Image()
  image.src = url
  await image.decode()
  return image
}

export function startArena(canvas: HTMLCanvasElement, mage: HTMLImageElement, readMovement: MovementInput) {
  const context = canvas.getContext('2d', { alpha: false })
  const background = document.createElement('canvas')
  background.width = width
  background.height = height
  const terrain = background.getContext('2d')
  if (!context || !terrain) throw new Error('Canvas 2D indisponível')
  paintArena(terrain)
  const ctx = context

  let position = { x: 460, y: 210 }
  let previous = position
  let facing = 1
  let walking = false
  let animationTime = 0
  let lastTime: number | undefined
  let accumulator = 0
  let request = 0

  function resize() {
    const { width: cssWidth, height: cssHeight } = canvas.getBoundingClientRect()
    if (!cssWidth || !cssHeight) return
    const scale = Math.min(248 / cssHeight, map.x / cssWidth)
    canvas.width = Math.max(1, Math.round(cssWidth * scale))
    canvas.height = Math.max(1, Math.round(cssHeight * scale))
    ctx.imageSmoothingEnabled = false
  }
  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)

  function update() {
    const input = readMovement()
    previous = position
    position = move(position, input, speed * step, min, max)
    if (input.x !== 0) facing = Math.sign(input.x)
    const moving = position.x !== previous.x || position.y !== previous.y
    animationTime = moving === walking ? animationTime + step : 0
    walking = moving
  }

  function render(blend: number) {
    const x = Math.round(previous.x + (position.x - previous.x) * blend)
    const y = Math.round(previous.y + (position.y - previous.y) * blend)
    const viewWidth = canvas.width
    const viewHeight = canvas.height
    const cameraX = Math.round(clamp(x - viewWidth / 2, 0, map.x - viewWidth))
    const cameraY = Math.round(clamp(y - viewHeight / 2, 0, map.y - viewHeight))
    ctx.drawImage(background, -cameraX, -cameraY, map.x, map.y)

    const screenX = x - cameraX
    const screenY = y - cameraY
    ctx.fillStyle = '#100a17bb'
    ctx.beginPath()
    ctx.ellipse(screenX, screenY, 12, 4, 0, 0, Math.PI * 2)
    ctx.fill()
    const frame = walking ? 2 + Math.floor(animationTime * 10) % 4 : Math.floor(animationTime * 3) % 2
    ctx.save()
    ctx.translate(screenX, screenY)
    ctx.scale(facing, 1)
    ctx.drawImage(mage, frame * frameSize, 0, frameSize, frameSize, -24, -42, frameSize, frameSize)
    ctx.restore()
  }

  function tick(now: number) {
    if (lastTime !== undefined) accumulator += Math.min((now - lastTime) / 1000, 0.1)
    lastTime = now
    while (accumulator >= step) {
      update()
      accumulator -= step
    }
    render(accumulator / step)
    request = requestAnimationFrame(tick)
  }

  const resetTime = () => {
    lastTime = undefined
    accumulator = 0
    previous = position
  }
  document.addEventListener('visibilitychange', resetTime)
  request = requestAnimationFrame(tick)
  return () => {
    cancelAnimationFrame(request)
    observer.disconnect()
    document.removeEventListener('visibilitychange', resetTime)
  }
}
