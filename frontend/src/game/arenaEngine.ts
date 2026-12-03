import { advance, cameraView, choose, createMatch } from './match'
import { aimAngle } from './aim'
import type { Replay } from './match'
import rules from './rules.json'
import type { bindAttack } from './attackInput'
import type { MovementInput } from './movement'
import { paintArena } from './paintArena'
import { makeEnemySprites } from './enemySprites'
import { elapsedSeconds, enemiesConfig, isBoss, survivalConfig } from './survival'
import { activeBoss, attackPeriod, matchStatus, orbitPositions, swordArc } from './combat'
import type { MatchStatus, Choice } from './combat'
import type { GameAudio } from './audio'
import { classes } from './classes'
import type { ClassId } from './classes'
import { drawKnightSword, knightSprites } from './knightSprites'

const step = 1 / rules.hz
const frameSize = 48
const sparks = Array.from({ length: 4 }, (_, i) => {
  const angle = Math.PI / 4 + i * Math.PI / 2
  return [Math.cos(angle), Math.sin(angle)]
})
let assets: { background: HTMLCanvasElement; sprites: ReturnType<typeof makeEnemySprites> } | undefined

export async function loadSprite(url: string) {
  const image = new Image()
  image.src = url
  await image.decode()
  return image
}

export function startArena(canvas: HTMLCanvasElement, mage: HTMLImageElement | null, readMovement: MovementInput,
  readAttack: ReturnType<typeof bindAttack>['read'],
  onStatus: (status: MatchStatus) => void, seed: number, classId: ClassId, replay: Replay, audio: GameAudio,
  onPause: (paused: boolean) => void) {
  const context = canvas.getContext('2d', { alpha: false })
  if (!context) throw new Error('Canvas 2D indisponível')
  if (!assets) {
    const background = document.createElement('canvas')
    background.width = rules.arena.width / 2
    background.height = rules.arena.height / 2
    const terrain = background.getContext('2d')
    if (!terrain) throw new Error('Canvas 2D indisponível')
    paintArena(terrain)
    assets = { background, sprites: makeEnemySprites() }
  }
  const { background, sprites } = assets
  const ctx = context
  const match = createMatch(seed, classId)
  const knight = classId === 'knight' ? knightSprites() : null
  const { survival, combat } = match
  let reported = matchStatus(combat, survival)

  let position = match.position
  let previous = position
  let facing = 1
  let aim = 0
  let walking = false
  let animationTime = 0
  let lastTime: number | undefined
  let accumulator = 0
  let request = 0
  let choiceTimer = 0
  let choiceDeadline = 0
  let disposed = false
  let pausedAt = document.hidden || !document.hasFocus() ? performance.now() : null

  function resize() {
    const { width: cssWidth, height: cssHeight } = canvas.getBoundingClientRect()
    if (!cssWidth || !cssHeight) return
    const scale = Math.min(rules.arena.viewHeight / cssHeight, rules.arena.viewWidth / cssWidth)
    const nextWidth = Math.max(1, Math.round(cssWidth * scale))
    const nextHeight = Math.max(1, Math.round(cssHeight * scale))
    if (canvas.width !== nextWidth) canvas.width = nextWidth
    if (canvas.height !== nextHeight) canvas.height = nextHeight
    ctx.imageSmoothingEnabled = false
    if (combat.offers.length || pausedAt !== null) render(1)
  }
  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)

  function update() {
    const { cooldown, kills, collected, level, specialUses } = combat
    const struck = combat.swing?.struck
    const immunity = survival.immunity
    const bossIndex = survival.bossIndex
    const bossesDefeated = combat.bossesDefeated
    const input = readMovement()
    const view = cameraView(position.x, position.y, canvas.width, canvas.height)
    const attack = readAttack({ x: position.x - view.x, y: position.y - view.y }, view.width, view.height)
    aim = attack.aim
    const firing = attack.firing ? 1 : 0
    previous = position
    const last = replay.commands.at(-1)
    if (input.x !== (last?.[1] ?? 0) || input.y !== (last?.[2] ?? 0)
      || aim !== (last?.[3] ?? 0) || firing !== (last?.[4] ?? 0) || attack.special)
      replay.commands.push([match.tick + 1, input.x, input.y, aim, firing, attack.special ? 1 : 0])
    advance(match, input, aim, attack.firing, attack.special)
    const usedSpecial = combat.specialUses > specialUses
    if (usedSpecial) audio.play(knight ? 'whirlwind' : 'storm')
    if (survival.health === 0) audio.play('death')
    else if (survival.immunity > immunity) audio.play('damage')
    if (survival.bossIndex > bossIndex || combat.bossesDefeated > bossesDefeated) audio.play('boss')
    if (combat.level > level) audio.play('level')
    if (combat.collected > collected) audio.play('collect')
    if (combat.kills > kills) audio.play('kill')
    if (!usedSpecial && knight && !struck && combat.swing?.struck) audio.play('sword')
    else if (!usedSpecial && !knight && combat.cooldown > cooldown) audio.play('attack')
    replay.ticks = match.tick
    position = match.position
    const aimX = Math.cos(aimAngle(combat.swing?.aim ?? aim))
    if (Math.abs(aimX) > 0.05) facing = Math.sign(aimX)
    const moving = position.x !== previous.x || position.y !== previous.y
    animationTime = moving === walking ? animationTime + step : 0
    walking = moving

  }

  function render(blend: number) {
    const x = Math.round(previous.x + (position.x - previous.x) * blend)
    const y = Math.round(previous.y + (position.y - previous.y) * blend)
    const { x: cameraX, y: cameraY, width: viewWidth, height: viewHeight } = cameraView(x, y, canvas.width, canvas.height)
    ctx.drawImage(background, cameraX / 2, cameraY / 2, viewWidth / 2, viewHeight / 2,
      0, 0, viewWidth, viewHeight)
    const visible = (px: number, py: number, margin: number) => px >= cameraX - margin
      && px <= cameraX + viewWidth + margin && py >= cameraY - margin && py <= cameraY + viewHeight + margin

    function crystal(worldX: number, worldY: number, size: number, color: string) {
      if (!visible(worldX, worldY, size)) return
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
      if (!visible(px, py, radius + 2)) return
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
      const size = enemy.kind === 'golem' ? 56 : isBoss(enemy.kind) ? 36 : enemy.kind === 'elite' ? 30 : 24
      if (enemyX < -size || enemyX > viewWidth + size || enemyY < -size || enemyY > viewHeight + size) continue
      const pace = enemy.kind === 'bat' ? 11 : 5
      const frame = Math.floor((survival.elapsed + enemy.phase) * pace) % 2
      ctx.save()
      ctx.translate(enemyX, enemyY)
      ctx.scale(enemy.facing, 1)
      ctx.drawImage(sprites[enemy.kind][frame], -size / 2, Math.round(-size * 20 / 24), size, size)
      ctx.restore()
      if (enemy.castAt !== undefined) {
        const remaining = enemy.castAt - survival.elapsed
        crystal(enemy.x, enemy.y - 20, remaining < 0.15 ? 5 : 3, '#fbd3ff')
      }
    }

    const screenX = x - cameraX
    const screenY = y - cameraY
    const angle = aimAngle(aim)
    const ready = Math.max(0, 1 - combat.cooldown / attackPeriod(combat.ranks.cast, classId))
    const aimingX = Math.round(screenX + Math.cos(angle) * 32)
    const aimingY = Math.round(screenY + Math.sin(angle) * 32)
    ctx.strokeStyle = ready >= 1 ? '#ffd490b0' : '#dd83a978'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.arc(aimingX, aimingY, 4, 0, Math.PI * 2)
    ctx.stroke()
    if (ready < 1) {
      ctx.strokeStyle = '#ffd490'
      ctx.beginPath()
      ctx.arc(aimingX, aimingY, 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ready)
      ctx.stroke()
    }
    ctx.fillStyle = '#100a17bb'
    ctx.beginPath()
    ctx.ellipse(screenX, screenY, 12, 4, 0, 0, Math.PI * 2)
    ctx.fill()
    const stepFrame = Math.floor(animationTime * 10) % 4
    const swing = combat.swing
    const swingAge = swing ? survival.elapsed - swing.started : 0
    const strikeProgress = swing
      ? Math.max(0, Math.min(1, (swingAge - classes.knight.windup) / classes.knight.swingDuration)) : 0
    const knightFrame = swing ? !swing.struck ? 5 : strikeProgress < 1 ? 6 : 7
      : walking ? 1 + stepFrame : Math.floor(animationTime * 3) % 2 ? 8 : 0
    ctx.save()
    ctx.translate(screenX, screenY)
    ctx.scale(facing, 1)
    if (survival.immunity > 0 && Math.floor(survival.immunity * 14) % 2 === 1) {
      ctx.globalAlpha = 0.52
    }
    if (knight) ctx.drawImage(knight[knightFrame], -24, -42, frameSize, frameSize)
    else if (mage) {
      const frame = walking ? 2 + stepFrame : Math.floor(animationTime * 3) % 2
      // Render the staff separately so it can aim.
      ctx.drawImage(mage, frame * frameSize, 0, 34, frameSize, -24, -42, 34, frameSize)
    }
    ctx.restore()
    ctx.save()
    ctx.translate(screenX + facing * 7, screenY - 15)
    if (knight) {
      const spin = combat.effects.find(fx => fx.kind === 'whirlwind')
      const recovery = Math.max(0.01, attackPeriod(combat.ranks.cast, 'knight')
        - classes.knight.windup - classes.knight.swingDuration)
      const resetBlade = swing ? Math.max(0, Math.min(1, combat.cooldown / recovery)) : 0
      const swordAngle = swing ? aimAngle(swing.aim) + swordArc(combat.ranks.arc) * (strikeProgress - 0.5) * resetBlade : angle
      ctx.rotate(spin ? angle + 2 * Math.PI * (1 - spin.life / spin.duration) : swordAngle)
      drawKnightSword(ctx)
    } else {
      ctx.rotate(angle)
      ctx.fillStyle = '#342034'
      ctx.fillRect(-4, -2, 20, 4)
      ctx.fillStyle = '#be9068'
      ctx.fillRect(-3, -1, 18, 2)
      ctx.fillStyle = ready < 0.14 ? '#ffedbd' : '#e84f76'
      ctx.fillRect(14, -3, 5, 6)
      ctx.fillStyle = '#ffbec2'
      ctx.fillRect(16, -2, 2, 2)
    }
    ctx.restore()

    for (const shot of combat.shots) {
      if (!visible(shot.x, shot.y, 17)) continue
      ctx.strokeStyle = shot.burst ? '#ffae76c0' : '#ed477588'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(shot.x - cameraX - shot.vx * 0.035, shot.y - cameraY - shot.vy * 0.035)
      ctx.lineTo(shot.x - cameraX, shot.y - cameraY)
      ctx.stroke()
      crystal(shot.x, shot.y, shot.burst ? 6 : 5, shot.burst ? '#ff896f' : '#f7548d')
    }
    for (const shot of survival.hostileShots) crystal(shot.x, shot.y, 5, '#cba1ff')
    for (const orbit of orbitPositions(combat, { x, y }, survival.elapsed)) {
      crystal(orbit.x, orbit.y, 7, '#bd85ff')
    }
    for (const fx of combat.effects) {
      if (!visible(fx.x, fx.y, (fx.radius ?? 50) + 8)) continue
      const progress = 1 - fx.life / fx.duration
      ctx.globalAlpha = 1 - progress
      if (fx.radius !== undefined) {
        const px = fx.x - cameraX, py = fx.y - cameraY
        const radius = fx.kind === 'storm' ? fx.radius * (0.3 + progress * 0.7) : fx.radius
        const arc = fx.arc ?? 0
        const from = fx.angle === undefined ? 0 : fx.angle - arc / 2
        const to = fx.angle === undefined ? Math.PI * 2 : fx.angle + arc / 2
        ctx.strokeStyle = fx.kind === 'storm' ? '#ffac83' : '#ffe0b6'
        ctx.fillStyle = '#e8467068'
        ctx.lineWidth = fx.kind === 'slash' ? 3 : 5
        ctx.beginPath()
        if (fx.angle !== undefined) ctx.moveTo(px, py)
        ctx.arc(px, py, radius, from, to)
        if (fx.kind === 'slash') { ctx.closePath(); ctx.fill() }
        ctx.stroke()
        continue
      }
      ctx.strokeStyle = fx.kind === 'level' || fx.kind === 'collect' ? '#ffd887' : '#ff719e'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(fx.x - cameraX, fx.y - cameraY, 4 + progress * (fx.kind === 'level' ? 45 : 15), 0, Math.PI * 2)
      ctx.stroke()
      if (fx.kind === 'kill' || fx.kind === 'collect') {
        ctx.fillStyle = ctx.strokeStyle
        const distance = 4 + progress * 24
        for (const [dx, dy] of sparks) {
          ctx.fillRect(fx.x - cameraX + dx * distance, fx.y - cameraY + dy * distance, 3, 3)
        }
      }
      if (fx.damage !== undefined) {
        ctx.fillStyle = fx.critical ? '#ffc260' : '#ffe0b6'
        ctx.font = 'bold 12px monospace'
        ctx.textAlign = 'center'
        ctx.fillText(String(Math.round(fx.damage)), fx.x - cameraX, fx.y - cameraY - 16 - progress * 18)
      }
    }
    ctx.globalAlpha = 1
    if (survival.immunity > 0.6) {
      ctx.strokeStyle = '#ff668d'
      ctx.globalAlpha = (survival.immunity - 0.6) * 2.5
      ctx.lineWidth = 4
      ctx.strokeRect(2, 2, viewWidth - 4, viewHeight - 4)
      ctx.globalAlpha = 1
    }
  }

  function select(id: Choice, level = combat.level) {
    if (disposed || pausedAt !== null || level !== combat.level || !choose(match, id)) return
    clearTimeout(choiceTimer)
    choiceTimer = 0
    replay.choices.push([match.tick, id])
    choiceDeadline = combat.offers.length ? performance.now() + survivalConfig.choiceSeconds * 1000 : 0
    if (combat.offers.length) audio.play('level')
    reported = matchStatus(combat, survival)
    onStatus(reported)
    resetTime()
    schedule()
  }

  function schedule() {
    if (disposed || pausedAt !== null || survival.ended || request || choiceTimer) return
    if (combat.offers.length) {
      const remaining = choiceDeadline - performance.now()
      const seconds = Math.ceil(remaining / 1000)
      choiceTimer = window.setTimeout(countdown, remaining <= 0 ? 0 : remaining - (seconds - 1) * 1000 + 4)
      return
    }
    request = requestAnimationFrame(tick)
  }

  function countdown() {
    choiceTimer = 0
    if (disposed || pausedAt !== null || !combat.offers.length) return
    const seconds = Math.ceil((choiceDeadline - performance.now()) / 1000)
    if (seconds <= 0) select(combat.offers[0])
    else {
      if (seconds !== reported.choiceSeconds) {
        reported = matchStatus(combat, survival, seconds)
        onStatus(reported)
      }
      schedule()
    }
  }

  function tick(now: number) {
    request = 0
    if (disposed || pausedAt !== null) return
    if (lastTime !== undefined) accumulator += Math.min((now - lastTime) / 1000, 0.1)
    lastTime = now
    while (accumulator >= step && !survival.ended && !combat.offers.length) {
      update()
      accumulator -= step
    }
    render(survival.ended || combat.offers.length ? 1 : accumulator / step)
    if (combat.offers.length) choiceDeadline = performance.now() + survivalConfig.choiceSeconds * 1000
    const boss = activeBoss(survival)
    if (survival.ended || combat.offers.length || reported.kills !== combat.kills || reported.xp !== combat.xp
      || reported.health !== survival.health || reported.seconds !== elapsedSeconds(survival)
      || reported.specialCharge !== combat.specialCharge
      || reported.boss?.name !== (boss && enemiesConfig[boss.kind].name)
      || (boss && reported.boss?.health !== Math.ceil(boss.health))) {
      reported = matchStatus(combat, survival, survivalConfig.choiceSeconds, boss)
      onStatus(reported)
    }
    schedule()
  }

  const resetTime = () => {
    lastTime = undefined
    accumulator = 0
    previous = position
  }
  function stopLoop() {
    cancelAnimationFrame(request)
    clearTimeout(choiceTimer)
    request = choiceTimer = 0
    resetTime()
  }
  function pause() {
    if (pausedAt !== null || disposed || survival.ended) return
    pausedAt = performance.now()
    stopLoop()
    audio.stop()
    onPause(true)
  }
  function visibility() {
    if (document.hidden || !document.hasFocus()) {
      pause()
      return
    }
    if (pausedAt === null || disposed) return
    if (combat.offers.length) choiceDeadline += performance.now() - pausedAt
    pausedAt = null
    audio.resume()
    onPause(false)
    schedule()
  }
  document.addEventListener('visibilitychange', visibility)
  window.addEventListener('blur', pause)
  window.addEventListener('focus', visibility)
  window.addEventListener('pagehide', pause)
  window.addEventListener('pageshow', visibility)
  onPause(pausedAt !== null)
  schedule()
  return {
    choose: select,
    dispose() {
      disposed = true
      stopLoop()
      audio.stop(survival.health === 0)
      observer.disconnect()
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('blur', pause)
      window.removeEventListener('focus', visibility)
      window.removeEventListener('pagehide', pause)
      window.removeEventListener('pageshow', visibility)
    },
  }
}
