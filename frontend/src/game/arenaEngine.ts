import { advance, cameraView, choose, createMatch } from './match'
import { crystalArt } from './dropArt'
import { agilityScale, buffActive, buffSeconds, timedBuffs } from './rareDrops'
import { aimAngle } from './aim'
import type { Replay } from './match'
import rules from './rules.json'
import type { bindAttack } from './attackInput'
import type { MovementInput } from './movement'
import { paintArena } from './paintArena'
import { drawActor, enemyArtSize } from './actorArt'
import { elapsedSeconds, enemiesConfig, isBoss, survivalConfig } from './survival'
import { activeBoss, equippedStats, matchStatus, orbitPositions } from './combat'
import type { MatchStatus, Choice } from './combat'
import type { GameAudio } from './audio'
import type { ClassId } from './classes'
import { drawEnergyLine, drawWeapon } from './weaponArt'
import { weaponGrip, weaponTip } from './weapons'
import { drawStormSeal, drawStormShard, drawWhirlwind } from './specialArt'
import { golemImpactDuration } from './golem'
import type { GolemAttack } from './golem'
import { drawBoulder, drawGolemImpact, drawGolemWarning, drawThrownBoulder } from './golemArt'

const step = 1 / rules.hz
const sparks = Array.from({ length: 12 }, (_, i) => {
  const angle = Math.PI / 9 + i * Math.PI / 6
  return [Math.cos(angle), Math.sin(angle)]
})
let terrainArt: HTMLCanvasElement | undefined

export function startArena(canvas: HTMLCanvasElement, actors: HTMLImageElement, dropSheet: HTMLImageElement, readMovement: MovementInput,
  readAttack: ReturnType<typeof bindAttack>['read'],
  onStatus: (status: MatchStatus) => void, seed: number, classId: ClassId, replay: Replay, audio: GameAudio,
  onPause: (paused: boolean) => void, shakeEnabled: () => boolean = () => false) {
  const context = canvas.getContext('2d', { alpha: false })
  if (!context) throw new Error('Canvas 2D indisponível')
  if (!terrainArt) {
    const background = document.createElement('canvas')
    background.width = rules.arena.width / 2
    background.height = rules.arena.height / 2
    const terrain = background.getContext('2d')
    if (!terrain) throw new Error('Canvas 2D indisponível')
    paintArena(terrain)
    terrainArt = background
  }
  const background = terrainArt
  const ctx = context
  const match = createMatch(seed, classId)
  const knight = classId === 'knight'
  const { survival, combat } = match
  let reported = matchStatus(combat, survival)

  let position = match.position
  let previous = position
  let facing = 1
  let aim = 0
  let walking = false
  let animationTime = 0
  let castStarted = -1
  let channeling = false
  let shakeX = 0, shakeY = 0
  let specialAngle = 0
  let lastTime: number | undefined
  let accumulator = 0
  let request = 0
  let choiceTimer = 0
  let choiceDeadline = 0
  let disposed = false
  let manualPause = false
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
    const { cooldown, kills, collected, rareCollected, level, specialUses } = combat
    const spinPulse = combat.whirlwind?.next
    const struck = combat.swing?.struck
    const immunity = survival.immunity
    const bossIndex = survival.bossIndex
    const bossesDefeated = combat.bossesDefeated
    const input = readMovement()
    const view = cameraView(position.x, position.y, canvas.width, canvas.height)
    const attack = readAttack({ x: position.x - view.x - shakeX, y: position.y - view.y - shakeY }, view.width, view.height)
    channeling = attack.firing
    aim = attack.aim
    const firing = attack.firing ? 1 : 0
    previous = position
    const last = replay.commands.at(-1)
    if (input.x !== (last?.[1] ?? 0) || input.y !== (last?.[2] ?? 0)
      || aim !== (last?.[3] ?? 0) || firing !== (last?.[4] ?? 0) || attack.special)
      replay.commands.push([match.tick + 1, input.x, input.y, aim, firing, attack.special ? 1 : 0])
    advance(match, input, aim, attack.firing, attack.special)
    const usedSpecial = combat.specialUses > specialUses
    if (usedSpecial) {
      specialAngle = aimAngle(aim)
      audio.play(knight ? 'whirlwind' : 'storm')
    } else if (spinPulse !== undefined && combat.whirlwind?.next !== spinPulse) audio.play('sweep')
    if (survival.health === 0) audio.play('death')
    else if (survival.immunity > immunity) audio.play('damage')
    if (survival.bossIndex > bossIndex || combat.bossesDefeated > bossesDefeated) audio.play('boss')
    if (survival.golemSound) audio.play(survival.golemSound)
    if (combat.level > level) audio.play('level')
    if (combat.collected > collected || combat.rareCollected > rareCollected) audio.play('collect')
    if (combat.kills - kills >= 3) audio.play('shatter')
    else if (combat.kills > kills) audio.play('kill')
    if (!usedSpecial && knight && !struck && combat.swing?.struck) audio.play('sword')
    else if (!usedSpecial && !knight && combat.cooldown > cooldown) {
      castStarted = survival.elapsed
      audio.play('attack')
    }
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
    const view = cameraView(x, y, canvas.width, canvas.height)
    const { width: viewWidth, height: viewHeight } = view
    const specialAge = survival.elapsed - combat.lastSpecialAt
    const decay = shakeEnabled() && specialAge < .28 ? 1 - specialAge / .28 : 0
    const cameraX = Math.max(0, Math.min(rules.arena.width - viewWidth,
      view.x + (decay ? Math.round(Math.sin(specialAge * 97) * decay * 3) : 0)))
    const cameraY = Math.max(0, Math.min(rules.arena.height - viewHeight,
      view.y + (decay ? Math.round(Math.sin(specialAge * 71) * decay * 2) : 0)))
    shakeX = cameraX - view.x
    shakeY = cameraY - view.y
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
      ctx.fillStyle = '#ffedd4'
      ctx.beginPath()
      ctx.moveTo(px, py - size + 1)
      ctx.lineTo(px, py + size * .65)
      ctx.lineTo(px - size * .51, py - 1)
      ctx.fill()
    }

    for (const drop of combat.crystals) crystal(drop.x, drop.y, 4 + drop.xp, '#f5ac55')
    for (const drop of combat.healthDrops) {
      if (!visible(drop.x, drop.y, 10)) continue
      const px = Math.round(drop.x - cameraX), py = Math.round(drop.y - cameraY)
      ctx.fillStyle = '#250e20'
      ctx.fillRect(px - 6, py - 5, 12, 11)
      ctx.fillRect(px - 3, py - 9, 6, 5)
      ctx.fillStyle = '#e9b37e'
      ctx.fillRect(px - 2, py - 8, 4, 3)
      ctx.fillStyle = '#d74267'
      ctx.fillRect(px - 5, py - 4, 10, 9)
      ctx.fillStyle = '#fff0d7'
      ctx.fillRect(px - 1, py - 3, 2, 7)
      ctx.fillRect(px - 3, py - 1, 6, 3)
    }
    for (const drop of combat.rareDrops) {
      if (!visible(drop.x, drop.y, 22)) continue
      const px = Math.round(drop.x - cameraX)
      const py = Math.round(drop.y - cameraY)
      const bob = Math.round(Math.sin(survival.elapsed * 5 + drop.x) * 2)
      shadow(px, py, 23)
      ctx.drawImage(dropSheet, crystalArt[drop.kind].tile * 16, 0, 16, 16, px - 12, py - 22 + bob, 24, 24)
    }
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
    function warnGolem(px: number, py: number, kind: GolemAttack, progress: number) {
      const { radius } = rules.attacks.golem[kind]
      if (visible(px, py, radius + 2)) drawGolemWarning(ctx, px - cameraX, py - cameraY, radius, kind, progress)
    }
    for (const enemy of survival.enemies) {
      const area = enemy.area
      if (area) areaRing(area.x, area.y, area.radius, '#ff8b75', area.remaining < 0.35 ? '#ff624f66' : '#ff624f33')
      const cast = enemy.golemCast
      if (!cast || cast.released) continue
      const progress = (survival.elapsed - cast.startedAt) / (cast.strikeAt - cast.startedAt)
      warnGolem(cast.center.x, cast.center.y, cast.kind, progress * (cast.kind === 'rock' ? .5 : 1))
      if (cast.extra) warnGolem(cast.extra.x, cast.extra.y, cast.kind, progress)
    }
    const rock = survival.golemRock
    if (rock) {
      const flight = (survival.elapsed - rock.startedAt) / (rock.impactAt - rock.startedAt)
      warnGolem(rock.center.x, rock.center.y, 'rock', .5 + flight * .5)
    }
    for (const impact of survival.impacts) {
      if (impact.golem) {
        if (visible(impact.x, impact.y, impact.radius + 55)) drawGolemImpact(ctx,
          impact.x - cameraX, impact.y - cameraY, impact.radius, impact.golem,
          1 - impact.life / golemImpactDuration[impact.golem])
        continue
      }
      const progress = Math.max(0, 1 - impact.life / .28)
      ctx.globalAlpha = 1 - progress
      areaRing(impact.x, impact.y, impact.radius, '#ffdaaa', '#d168503f')
      areaRing(impact.x, impact.y, impact.radius * (.3 + progress * .65), '#e88a65', '#6f403525')
      if (visible(impact.x, impact.y, impact.radius + 12)) {
        const px = impact.x - cameraX, py = impact.y - cameraY
        ctx.fillStyle = '#bc967f'
        for (const [dx, dy] of sparks) {
          const distance = impact.radius * (.28 + progress * .7)
          ctx.fillRect(Math.round(px + dx * distance), Math.round(py + dy * distance - 8 * progress), 3, 2)
        }
      }
      ctx.globalAlpha = 1
    }
    function shadow(px: number, py: number, size: number) {
      ctx.fillStyle = '#090b11ab'
      ctx.beginPath()
      ctx.ellipse(px + 2, py + 1, size * .28, size * .10, 0, 0, Math.PI * 2)
      ctx.fill()
    }
    for (const enemy of survival.enemies) {
      const enemyX = Math.round(enemy.x - cameraX)
      const enemyY = Math.round(enemy.y - cameraY)
      const size = enemyArtSize(enemy.kind)
      if (enemyX < -size || enemyX > viewWidth + size || enemyY < -size || enemyY > viewHeight + size) continue
      const pace = enemy.kind === 'bat' ? 13 : enemy.rageAt !== undefined ? 7 : isBoss(enemy.kind) ? 5 : 9
      const time = survival.elapsed
      const walkingFrame = 1 + Math.floor((time + enemy.phase) * pace) % 4
      let frame = walkingFrame
      const cast = enemy.golemCast
      const charge = cast ? Math.min(1, (time - cast.startedAt) / (cast.strikeAt - cast.startedAt)) : 0
      if (cast) {
        const recoil = time - cast.strikeAt
        if (cast.kind === 'seismic') frame = cast.released ? (recoil < .14 ? 7 : 8) : charge < .42 ? 5 : 6
        if (cast.kind === 'eruption') frame = cast.released ? (recoil < .24 ? 14 : 8) : charge < .42 ? 12 : 13
        if (cast.kind === 'rock') frame = cast.released ? (recoil < .24 ? 17 : 8) : charge < .47 ? 15 : 16
      } else if (enemy.area) {
        const windup = rules.attacks.miniboss.windup
        frame = enemy.area.remaining > windup * .55 ? 5 : 6
      } else if (enemy.kind === 'miniboss' && enemy.attackAt !== undefined) {
        const config = rules.attacks.miniboss
        const impactAge = time - (enemy.attackAt - config.interval + config.windup)
        if (impactAge >= -step && impactAge < .26) frame = impactAge < .12 ? 7 : 8
      } else if (enemy.castAt !== undefined) {
        frame = enemy.castAt - time > .22 ? 5 : 6
      } else if (enemy.kind === 'cultist' && enemy.attackAt !== undefined) {
        const castAge = time - (enemy.attackAt - rules.attacks.cultist.interval + rules.attacks.cultist.windup)
        frame = castAge >= 0 && castAge < .18 ? 7 : 0
      }
      shadow(enemyX, enemyY, size)
      ctx.save()
      ctx.translate(enemyX, enemyY)
      ctx.scale(enemy.facing, 1)
      drawActor(ctx, actors, enemy.kind, frame, 0, 0, size)
      if (enemy.rageAt !== undefined) {
        const pulse = .48 + .23 * Math.sin((time - enemy.rageAt) * 11)
        const height = frame === 6 ? -52 : frame === 7 || frame === 12 || frame === 15 ? -34 : -42
        ctx.globalAlpha = pulse
        ctx.fillStyle = '#ff715e'
        ctx.fillRect(-4, height, 9, 6)
        ctx.fillRect(-30, height - 16, 4, 4)
        ctx.fillRect(29, height - 16, 4, 4)
        ctx.fillStyle = '#ffddac'
        ctx.fillRect(-1, height + 1, 3, 3)
        ctx.globalAlpha = 1
      }
      if (cast?.kind === 'rock' && !cast.released) {
        const lift = Math.max(0, (charge - .18) / .82)
        drawBoulder(ctx, 31, -4 - 50 * lift, .62 + .38 * lift, .28 * lift)
      }
      ctx.restore()
      if (enemy.castAt !== undefined) {
        const remaining = enemy.castAt - survival.elapsed
        crystal(enemy.x, enemy.y - 20, remaining < 0.15 ? 5 : 3, '#fbd3ff')
      }
    }

    const screenX = x - cameraX
    const screenY = y - cameraY
    const angle = aimAngle(aim)
    const { id: weapon } = combat.weapon
    const stats = equippedStats(combat)
    const ready = Math.max(0, 1 - combat.cooldown / stats.interval)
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
    shadow(screenX, screenY, 52)
    const stepFrame = Math.floor(animationTime * 10) % 4
    const swing = combat.swing
    const swingAge = swing ? survival.elapsed - swing.started : 0
    const strikeProgress = swing
      ? Math.max(0, Math.min(1, (swingAge - stats.windup) / stats.sweep)) : 0
    const knightFrame = swing ? !swing.struck ? 5 : strikeProgress < 1 ? 6 : 7
      : walking ? 1 + stepFrame : Math.floor(animationTime * 3) % 2 ? 8 : 0
    const spin = knight && specialAge < rules.classes.knight.specialLock
    const storm = combat.effects.find(fx => fx.kind === 'storm')
    const castAge = survival.elapsed - castStarted
    const attackInterval = stats.interval / agilityScale(buffActive(survival.buffs.agility, survival.elapsed))
    const rayOn = weapon === 'ray' && !storm && (castAge < .08 || (channeling && castAge <= attackInterval + step))
    const mageFrame = storm || rayOn ? 6 : castAge < .22 ? castAge < .10 ? 6 : 7
      : walking ? 1 + stepFrame : Math.floor(animationTime * 3) % 2 ? 8 : 0
    ctx.save()
    ctx.translate(screenX, screenY)
    ctx.scale(facing, 1)
    if (survival.immunity > 0 && Math.floor(survival.immunity * 14) % 2 === 1) {
      ctx.globalAlpha = 0.52
    }
    drawActor(ctx, actors, classId, knight ? spin ? 5 + Math.floor(specialAge * 22) % 3 : knightFrame : mageFrame, 0, 0, 55)
    ctx.restore()
    ctx.save()
    const spinAngle = spin ? specialAngle + specialAge * Math.PI * 2 / rules.classes.knight.specialPulseInterval : angle
    ctx.translate(screenX + (spin ? Math.cos(spinAngle) : knight ? facing : Math.cos(angle)) * weaponGrip.forward,
      screenY - weaponGrip.height + (knight ? 0 : Math.sin(angle) * weaponGrip.forward))
    if (knight) {
      const recovery = Math.max(0.01, stats.interval - stats.windup - stats.sweep)
      const resetBlade = swing ? Math.max(0, Math.min(1, combat.cooldown / recovery)) : 0
      const sweep = weapon === 'spear' ? 0 : stats.arc
      const swordAngle = swing ? aimAngle(swing.aim) + sweep * (strikeProgress - 0.5) * resetBlade : angle
      ctx.rotate(spin ? spinAngle : swordAngle)
      if (weapon === 'spear' && swing) ctx.translate(swing.struck ? 13 * (1 - strikeProgress) : -7, 0)
    } else {
      ctx.rotate(angle)
      if (weapon === 'cataclysm' && castAge < .13) ctx.translate(-5 * Math.sin(Math.PI * castAge / .13), 0)
    }
    drawWeapon(ctx, weapon, Boolean(storm) || rayOn || castAge < .11)
    if (rayOn) drawEnergyLine(ctx, weaponTip.ray, 0, 0, stats.range - weaponTip.ray - weaponGrip.forward,
      stats.width, 1 - ready, true)
    ctx.restore()

    for (const shot of combat.shots) {
      const flight = shot.flight ?? 0
      const launch = Math.max(0, 1 - flight / .18)
      const shotX = shot.x + (shot.muzzle?.x ?? 0) * launch
      const shotY = shot.y + (shot.muzzle?.y ?? 0) * launch
      if (!visible(shotX, shotY, shot.burst ? 31 : 17)) continue
      if (shot.burst) {
        drawStormShard(ctx, shot.x - cameraX, shot.y - cameraY, Math.atan2(shot.vy, shot.vx), shot.life)
        continue
      }
      ctx.strokeStyle = shot.blast ? '#ff824cbb' : '#ed477588'
      ctx.lineWidth = shot.blast ? 6 : 3
      ctx.beginPath()
      const trail = Math.min(flight, .035)
      const tail = Math.max(0, 1 - (flight - trail) / .18)
      ctx.moveTo(shot.x - cameraX - shot.vx * trail + (shot.muzzle?.x ?? 0) * tail,
        shot.y - cameraY - shot.vy * trail + (shot.muzzle?.y ?? 0) * tail)
      ctx.lineTo(shotX - cameraX, shotY - cameraY)
      ctx.stroke()
      crystal(shotX, shotY, shot.blast ? 9 : 5, shot.blast ? '#ff896f' : '#f7548d')
    }
    if (rock) drawThrownBoulder(ctx, rock, survival.elapsed, cameraX, cameraY)
    for (const shot of survival.hostileShots) crystal(shot.x, shot.y, 5, '#cba1ff')
    for (const orbit of orbitPositions(combat, { x, y }, survival.elapsed)) {
      crystal(orbit.x, orbit.y, 7, '#bd85ff')
    }
    let specialDamageLabels = 0
    for (const fx of combat.effects) {
      if (!visible(fx.x, fx.y, (fx.radius ?? 50) + 8)) continue
      const progress = 1 - fx.life / fx.duration
      ctx.globalAlpha = 1 - progress
      if (fx.defeated) {
        ctx.save()
        ctx.translate(Math.round(fx.x - cameraX), Math.round(fx.y - cameraY))
        ctx.scale(fx.facing ?? 1, 1)
        drawActor(ctx, actors, fx.defeated, 9 + Math.min(2, Math.floor(progress * 4)), 0, 0, enemyArtSize(fx.defeated))
        ctx.restore()
      }
      if (fx.radius !== undefined) {
        const px = fx.x - cameraX, py = fx.y - cameraY
        if (fx.kind === 'whirlwind') {
          drawWhirlwind(ctx, px, py, fx.radius, fx.angle ?? 0, fx.pulse ?? 0, progress)
          continue
        }
        if (fx.kind === 'storm') {
          drawStormSeal(ctx, px, py, fx.radius, progress)
          continue
        }
        if (fx.kind === 'thrust' && fx.angle !== undefined) {
          const reach = weaponTip.spear + 13 * (1 - progress)
          drawEnergyLine(ctx, px + (Math.cos(fx.angle) < 0 ? -1 : 1) * weaponGrip.forward + Math.cos(fx.angle) * reach,
            py - weaponGrip.height + Math.sin(fx.angle) * reach, fx.angle, Math.max(8, fx.radius - reach), 7, progress, false)
          continue
        }
        if (fx.kind === 'explosion') {
          const radius = fx.radius * (.42 + progress * .58)
          ctx.fillStyle = '#cf3a476e'
          ctx.strokeStyle = '#ffc380'
          ctx.lineWidth = 3
          ctx.beginPath()
          ctx.arc(px, py, radius, 0, Math.PI * 2)
          ctx.fill()
          ctx.stroke()
          ctx.fillStyle = '#fff1b9'
          for (const [dx, dy] of sparks) ctx.fillRect(px + dx * radius, py + dy * radius, 3, 2)
          continue
        }
        const slash = fx.kind === 'slash'
        const radius = slash ? weaponTip[weapon] + (fx.radius - weaponTip[weapon]) * Math.min(1, .55 + progress) : fx.radius
        const arc = fx.arc ?? 0
        const start = fx.angle === undefined ? 0 : fx.angle - arc / 2
        const from = slash ? start + arc * Math.max(0, progress - .52) : start
        const to = slash ? start + arc * Math.min(1, progress + .22)
          : fx.angle === undefined ? Math.PI * 2 : fx.angle + arc / 2
        ctx.strokeStyle = '#ffd9ac'
        ctx.fillStyle = '#c14c63bf'
        ctx.lineWidth = 2
        ctx.beginPath()
        const bladeX = slash ? px + (Math.cos(fx.angle ?? 0) < 0 ? -1 : 1) * weaponGrip.forward : px
        const bladeY = slash ? py - weaponGrip.height : py
        ctx.arc(bladeX, bladeY, radius, from, to)
        if (slash) {
          ctx.arc(bladeX, bladeY, weaponTip[weapon] + (radius - weaponTip[weapon]) * progress, to, from, true)
          ctx.closePath()
          ctx.fill()
        }
        ctx.stroke()
        ctx.strokeStyle = '#fff3da'
        ctx.beginPath()
        ctx.arc(bladeX, bladeY, radius * .94, from + (to - from) * .09, to - (to - from) * .1)
        ctx.stroke()
        continue
      }
      ctx.strokeStyle = fx.crystal ? crystalArt[fx.crystal].color
        : fx.powered ? '#ffb28d' : fx.kind === 'level' || fx.kind === 'collect' ? '#ffd887' : '#ff719e'
      if (!fx.powered || fx.major) {
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(fx.x - cameraX, fx.y - cameraY, 4 + progress * (fx.kind === 'level' ? 45 : 15), 0, Math.PI * 2)
        ctx.stroke()
      }
      if (fx.kind === 'kill' || fx.kind === 'collect' || (fx.powered && progress < .35)) {
        ctx.fillStyle = ctx.strokeStyle
        const distance = 4 + progress * (fx.powered ? 35 : 24)
        for (let i = 0; i < sparks.length; i += fx.powered ? 2 : 1) {
          const [dx, dy] = sparks[i]
          ctx.fillRect(fx.x - cameraX + dx * distance, fx.y - cameraY + dy * distance, fx.powered ? 4 : 3, 2)
        }
      }
      if (fx.damage !== undefined && (!fx.powered || fx.major || specialDamageLabels++ < 6)) {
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
    channeling = false
    castStarted = -1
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
      || timedBuffs.some(id => reported.buffs[id] !== buffSeconds(survival.buffs[id], survival.elapsed))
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
    channeling = false
    stopLoop()
    audio.stop()
    reported = matchStatus(combat, survival)
    onStatus(reported)
    onPause(true)
  }
  function visibility() {
    if (manualPause || document.hidden || !document.hasFocus()) {
      pause()
      return
    }
    if (pausedAt === null || disposed) return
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
    setManualPause(value: boolean) {
      manualPause = value
      visibility()
    },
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
