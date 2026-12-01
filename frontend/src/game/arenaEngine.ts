import { clamp, move } from './movement'
import type { MovementInput } from './movement'
import { height, paintArena, width } from './paintArena'
import { makeEnemySprites } from './enemySprites'
import { createSurvival, isBoss, survivalConfig, updateSurvival } from './survival'
import { chooseUpgrade, createCombat, matchStatus, orbitPositions, updateCombat } from './combat'
import type { MatchStatus, Upgrade } from './combat'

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

export function startArena(canvas: HTMLCanvasElement, mage: HTMLImageElement, readMovement: MovementInput,
  onStatus: (status: MatchStatus) => void, seed = Date.now()) {
  const context = canvas.getContext('2d', { alpha: false })
  const background = document.createElement('canvas')
  background.width = width
  background.height = height
  const terrain = background.getContext('2d')
  if (!context || !terrain) throw new Error('Canvas 2D indisponível')
  paintArena(terrain)
  const ctx = context
  const survival = createSurvival(seed)
  const combat = createCombat(seed)
  const sprites = makeEnemySprites()
  let reported = matchStatus(combat, survival)

  let position = { x: 460, y: 210 }
  let previous = position
  let facing = 1
  let walking = false
  let animationTime = 0
  let lastTime: number | undefined
  let accumulator = 0
  let request = 0
  let choiceDeadline = 0

  function resize() {
    const { width: cssWidth, height: cssHeight } = canvas.getBoundingClientRect()
    if (!cssWidth || !cssHeight) return
    const scale = Math.min(248 / cssHeight, (map.x - 120) / cssWidth)
    canvas.width = Math.max(1, Math.round(cssWidth * scale))
    canvas.height = Math.max(1, Math.round(cssHeight * scale))
    ctx.imageSmoothingEnabled = false
    if (combat.offers.length) render(1)
  }
  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)

  function viewport(x: number, y: number) {
    return {
      x: Math.round(clamp(x - canvas.width / 2, 0, map.x - canvas.width)),
      y: Math.round(clamp(y - canvas.height / 2, 0, map.y - canvas.height)),
      width: canvas.width, height: canvas.height,
    }
  }

  function update() {
    const input = readMovement()
    previous = position
    position = move(position, input, speed * (1 + combat.ranks.boots * 0.15) * step, min, max)
    if (input.x !== 0) facing = Math.sign(input.x)
    const moving = position.x !== previous.x || position.y !== previous.y
    animationTime = moving === walking ? animationTime + step : 0
    walking = moving
    updateSurvival(survival, position, viewport(position.x, position.y), { min, max }, step)
    updateCombat(combat, survival, position, step)
  }

  function render(blend: number) {
    const x = Math.round(previous.x + (position.x - previous.x) * blend)
    const y = Math.round(previous.y + (position.y - previous.y) * blend)
    const { x: cameraX, y: cameraY, width: viewWidth, height: viewHeight } = viewport(x, y)
    ctx.drawImage(background, -cameraX, -cameraY, map.x, map.y)

    function crystal(worldX: number, worldY: number, size: number, color: string) {
      const px = Math.round(worldX - cameraX)
      const py = Math.round(worldY - cameraY)
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.moveTo(px, py - size)
      ctx.lineTo(px + size * 0.7, py)
      ctx.lineTo(px, py + size)
      ctx.lineTo(px - size * 0.7, py)
      ctx.fill()
      ctx.fillStyle = '#fff3ef'
      ctx.fillRect(px - 1, py - size / 2, 2, size / 2)
    }

    for (const drop of combat.crystals) crystal(drop.x, drop.y, 4 + drop.xp, '#f5ac55')
    function areaRing(px: number, py: number, radius: number, color: string, fill: string) {
      ctx.beginPath()
      ctx.arc(px - cameraX, py - cameraY, radius, 0, Math.PI * 2)
      ctx.fillStyle = fill
      ctx.fill()
      ctx.strokeStyle = color
      ctx.lineWidth = 2
      ctx.stroke()
    }
    for (const enemy of survival.enemies) {
      const area = enemy.area
      if (area) areaRing(area.x, area.y, area.radius, '#ff8b75', area.remaining < 0.35 ? '#ff624f66' : '#ff624f33')
    }
    for (const impact of survival.impacts) areaRing(impact.x, impact.y, impact.radius, '#ffdeaa', '#ff946999')
    for (const enemy of survival.enemies) {
      const enemyX = Math.round(enemy.x - cameraX)
      const enemyY = Math.round(enemy.y - cameraY)
      const size = enemy.kind === 'golem' ? 56 : isBoss(enemy.kind) ? 36 : 24
      if (enemyX < -size || enemyX > viewWidth + size || enemyY < -size || enemyY > viewHeight + size) continue
      const pace = enemy.kind === 'bat' ? 11 : 5
      const frame = Math.floor((survival.elapsed + enemy.phase) * pace) % 2
      ctx.save()
      ctx.translate(enemyX, enemyY)
      ctx.scale(enemy.facing, 1)
      ctx.scale(size / 24, size / 24)
      ctx.drawImage(sprites[enemy.kind][frame], -12, -20)
      ctx.restore()
    }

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
    if (survival.immunity > 0 && Math.floor(survival.immunity * 14) % 2 === 1) {
      ctx.filter = 'brightness(1.9) saturate(0.5)'
    }
    ctx.drawImage(mage, frame * frameSize, 0, frameSize, frameSize, -24, -42, frameSize, frameSize)
    ctx.restore()

    for (const shot of combat.shots) {
      ctx.strokeStyle = '#ed477588'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(shot.x - cameraX - shot.vx * 0.035, shot.y - cameraY - shot.vy * 0.035)
      ctx.lineTo(shot.x - cameraX, shot.y - cameraY)
      ctx.stroke()
      crystal(shot.x, shot.y, 5, '#f7548d')
    }
    for (const shot of survival.hostileShots) crystal(shot.x, shot.y, 5, '#cba1ff')
    for (const orbit of orbitPositions(combat, { x, y }, survival.elapsed)) {
      crystal(orbit.x, orbit.y, 7, '#bd85ff')
    }
    for (const fx of combat.effects) {
      const progress = 1 - fx.life / fx.duration
      ctx.globalAlpha = 1 - progress
      ctx.strokeStyle = fx.kind === 'level' || fx.kind === 'collect' ? '#ffd887' : '#ff719e'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(fx.x - cameraX, fx.y - cameraY, 4 + progress * (fx.kind === 'level' ? 45 : 15), 0, Math.PI * 2)
      ctx.stroke()
      if (fx.kind === 'kill' || fx.kind === 'collect') {
        ctx.fillStyle = ctx.strokeStyle
        for (let i = 0; i < 6; i++) {
          const angle = i * Math.PI / 3
          const distance = 4 + progress * 24
          ctx.fillRect(fx.x - cameraX + Math.cos(angle) * distance,
            fx.y - cameraY + Math.sin(angle) * distance, 3, 3)
        }
      }
      if (fx.damage !== undefined) {
        ctx.fillStyle = '#ffe0b6'
        ctx.font = 'bold 12px monospace'
        ctx.textAlign = 'center'
        ctx.fillText(String(Math.round(fx.damage)), fx.x - cameraX, fx.y - cameraY - 16 - progress * 18)
      }
    }
    ctx.globalAlpha = 1
  }

  function select(id: Upgrade) {
    if (!chooseUpgrade(combat, survival, position, id)) return
    choiceDeadline = combat.offers.length ? performance.now() + survivalConfig.choiceSeconds * 1000 : 0
    reported = matchStatus(combat, survival)
    onStatus(reported)
    resetTime()
  }

  function tick(now: number) {
    if (combat.offers.length) {
      const seconds = Math.ceil((choiceDeadline - performance.now()) / 1000)
      if (seconds <= 0) select(combat.offers[0])
      else if (seconds !== reported.choiceSeconds) {
        reported = matchStatus(combat, survival, seconds)
        onStatus(reported)
      }
      request = requestAnimationFrame(tick)
      return
    }
    if (lastTime !== undefined) accumulator += Math.min((now - lastTime) / 1000, 0.1)
    lastTime = now
    while (accumulator >= step && !survival.ended && !combat.offers.length) {
      update()
      accumulator -= step
    }
    render(survival.ended || combat.offers.length ? 1 : accumulator / step)
    if (combat.offers.length) choiceDeadline = performance.now() + survivalConfig.choiceSeconds * 1000
    const status = matchStatus(combat, survival)
    if (survival.ended || combat.offers.length || reported.kills !== combat.kills || reported.xp !== combat.xp
      || reported.health !== survival.health || reported.seconds !== status.seconds
      || reported.boss?.name !== status.boss?.name || reported.boss?.health !== status.boss?.health) {
      reported = status
      onStatus(reported)
    }
    if (!survival.ended) request = requestAnimationFrame(tick)
  }

  const resetTime = () => {
    lastTime = undefined
    accumulator = 0
    previous = position
  }
  document.addEventListener('visibilitychange', resetTime)
  request = requestAnimationFrame(tick)
  return {
    choose: select,
    dispose() {
      cancelAnimationFrame(request)
      observer.disconnect()
      document.removeEventListener('visibilitychange', resetTime)
    },
  }
}
