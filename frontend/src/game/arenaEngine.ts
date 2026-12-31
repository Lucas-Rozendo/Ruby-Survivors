import { advance, choose, createMatch, recordCommand } from './match'
import type { Replay } from './match'
import { screenPlayer } from './camera'
import { createArenaRenderer } from './arenaRenderer'
import { defaultGraphics } from './graphicsArt'
import type { GraphicsLevel } from './graphicsArt'
import { heroDeathSeconds } from './heroArt'
import { playChanges, soundState } from './arenaAudio'
import { aimAngle } from './aim'
import rules from './rules.json'
import type { bindAttack } from './attackInput'
import type { MovementInput } from './keyboard'
import { survivalConfig } from './survival'
import { activeBoss, hudChanged, matchStatus } from './matchStatus'
import type { MatchStatus } from './matchStatus'
import type { Choice } from './progression'
import type { GameAudio } from './audio'
import type { ClassId } from './classes'
import type { EquipmentLoadout } from './equipment'
import { clearFlow } from './combatFlow'
import type { ActiveLoadout } from './activeSkills'
import type { TalentSnapshot } from './talents'
import type { WeaponChoice } from './weapons'

import type { MapId } from './maps'
const step = 1 / rules.hz

export function startArena(canvas: HTMLCanvasElement, actors: HTMLImageElement, dropSheet: HTMLImageElement, readMovement: MovementInput,
  readAttack: (...args: Parameters<ReturnType<typeof bindAttack>['read']>) => {
    aim: number; firing: boolean; special: boolean; dodge?: boolean; active?: number
  },
  onStatus: (status: MatchStatus) => void, seed: number, classId: ClassId, replay: Replay, audio: GameAudio,
  onPause: (paused: boolean) => void, shakeEnabled: () => boolean = () => false, equipment?: Readonly<EquipmentLoadout>, adventureLoot = false, specializationsEnabled = false,mapId: MapId = 'classic', activeLoadout?: ActiveLoadout,talents?:TalentSnapshot,weaponPlan?:readonly WeaponChoice[], heroes?: HTMLImageElement, graphicsLevel: () => GraphicsLevel = () => defaultGraphics) {
  const regionalBoss=specializationsEnabled&&(mapId==='condemnedCemetery'||mapId==='cursedForest'||mapId==='abyssalMines'||mapId==='crimsonCatacombs')
  const match = createMatch(seed, classId, equipment, adventureLoot, specializationsEnabled,mapId,specializationsEnabled,specializationsEnabled,regionalBoss,specializationsEnabled,activeLoadout,Boolean(activeLoadout),talents,weaponPlan,replay.refinementVersion===1)
  const renderer = createArenaRenderer(canvas, actors, dropSheet,mapId,heroes)
  if(replay.mapId !== undefined && replay.mapId !== mapId) throw Error('Replay map mismatch')
  if(mapId !== 'classic') replay.mapId=mapId
  if(specializationsEnabled){replay.tacticsVersion=1;replay.golemVersion=1}
  if(regionalBoss)replay.regionalBossVersion=1
  if(match.flow)replay.flowVersion=1
  if(match.combat.actives) { replay.activeVersion=1; replay.activeLoadout=match.combat.actives.slots }
  if(match.combat.combos) replay.comboVersion=1
  if(talents){replay.talentVersion=1;replay.talents=talents}
  if(weaponPlan!==undefined){replay.hybridVersion=1;replay.weaponPlan=weaponPlan}
  const { survival, combat } = match
  let reported = matchStatus(combat, survival)

  let position = match.position
  let previous = position
  let facing = 1
  let aim = 0
  let walking = false
  let animationTime = 0
  let movementAngle = 0, hurtAt = -Infinity, activeAt = -Infinity, activeAngle = 0
  let deathStart: number | null = null, deathTimer = 0
  let inputReset = false
  let lastStrongImpact = -Infinity, poseFreezeUntil = -Infinity, frozenPoseAt = -Infinity, frozenAnimationTime = 0
  const trail: { x: number; y: number; tick: number; facing: number }[] = []
  let offset = { x: 0, y: 0 }
  let renderedPlayer: { x: number; y: number } | undefined
  let specialAngle = 0
  let lastTime: number | undefined
  let accumulator = 0
  let request = 0
  let choiceTimer = 0
  let choiceDeadline = 0
  let disposed = false
  let manualPause = false
  let pausedAt = document.hidden || !document.hasFocus() ? performance.now() : null

  function render(blend: number, deathAge?: number) {
    const rendered = renderer.render(match, {
      previous, facing, aim, walking, movementAngle, hurtAge: survival.elapsed - hurtAt,
      activeAge: survival.elapsed - activeAt, activeAngle, deathAge, animationTime: match.tick < poseFreezeUntil ? frozenAnimationTime : animationTime, specialAngle,
      ...(match.flow ? { trail, trailTick: match.tick, poseTime: match.tick < poseFreezeUntil ? frozenPoseAt : survival.elapsed } : {}),
    }, blend, shakeEnabled(), graphicsLevel())
    offset = rendered
    renderedPlayer = rendered.player
  }

  function resize() {
    if (renderer.resize()) {
      renderedPlayer = undefined
      if (combat.offers.length || pausedAt !== null) render(1)
    }
  }
  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)

  function update() {
    const before = soundState(match)
    const healthBefore = survival.health
    const bufferedActives = match.flow?.active.map(intent => intent?.aim)
    const input = readMovement()
    const attack = readAttack(renderedPlayer ?? screenPlayer(position, canvas.width, canvas.height, offset,survival.map), canvas.width, canvas.height)
    aim = attack.aim
    previous = position
    const reset = inputReset
    inputReset = false
    const specialAim = attack.special ? aim : match.flow?.special?.aim ?? aim
    recordCommand(replay, match.tick + 1, input, { ...attack, reset })
    advance(match, input, aim, attack.firing, attack.special, attack.dodge, reset, attack.active)
    const { usedSpecial } = playChanges(audio, before, match)
    if (usedSpecial) specialAngle = aimAngle(specialAim)
    if (survival.health < healthBefore) hurtAt = survival.elapsed
    const activeSlot = combat.actives?.readyAt.findIndex((at,i) => at !== before.activeReadyAt?.[i]) ?? -1
    if (activeSlot >= 0) {
      activeAt = survival.elapsed
      activeAngle = aimAngle((attack.active ?? 0) & (1 << activeSlot) ? aim : bufferedActives?.[activeSlot] ?? aim)
    }
    replay.ticks = match.tick
    position = match.position
    const aimX = Math.cos(aimAngle(combat.swing?.aim ?? aim))
    if (Math.abs(aimX) > 0.05) facing = Math.sign(aimX)
    const moving = position.x !== previous.x || position.y !== previous.y
    if (moving) movementAngle = Math.atan2(position.y - previous.y, position.x - previous.x)
    animationTime = match.flow ? animationTime + step * (moving ? Math.max(.4, Math.hypot(position.x - previous.x, position.y - previous.y) / 2) : 1)
      : moving === walking ? animationTime + step : 0
    walking = moving
    if (match.flow) {
      if (survival.dodge.active && match.tick % 2 === 0 && moving) {
        trail.push({ ...previous, tick: match.tick, facing: Math.abs(survival.dodge.x) > .05 ? Math.sign(survival.dodge.x) : facing })
        if (trail.length > 5) trail.shift()
      }
      while (trail.length && match.tick - trail[0].tick > 9) trail.shift()
      if (combat.lastStrongImpactAt !== lastStrongImpact) {
        lastStrongImpact = combat.lastStrongImpactAt
        if (match.tick >= poseFreezeUntil + 6) { frozenPoseAt = survival.elapsed; frozenAnimationTime = animationTime; poseFreezeUntil = match.tick + 3 }
      }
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
    if (deathStart !== null) {
      render(1, Math.min(heroDeathSeconds, (now - deathStart) / 1000))
      if (now - deathStart >= heroDeathSeconds * 1000) finishDeath()
      else request = requestAnimationFrame(tick)
      return
    }
    if (lastTime !== undefined) accumulator += Math.min((now - lastTime) / 1000, 0.1)
    lastTime = now
    while (accumulator >= step && !survival.ended && !combat.offers.length) {
      update()
      accumulator -= step
    }
    // Only adventure holds the result briefly for the death sequence. The
    // simulation, replay and timer have already stopped at the lethal tick.
    if (heroes && adventureLoot && survival.ended && survival.health === 0) {
      deathStart = now
      render(1, 0)
      deathTimer = window.setTimeout(finishDeath, heroDeathSeconds * 1000 + 100)
      request = requestAnimationFrame(tick)
      return
    }
    render(survival.ended || combat.offers.length ? 1 : accumulator / step)
    if (combat.offers.length) choiceDeadline = performance.now() + survivalConfig.choiceSeconds * 1000
    const boss = activeBoss(survival)
    if (hudChanged(reported, combat, survival, boss)) {
      reported = matchStatus(combat, survival, survivalConfig.choiceSeconds, boss)
      onStatus(reported)
    }
    schedule()
  }

  function finishDeath() {
    if (disposed || deathStart === null) return
    deathStart = null
    cancelAnimationFrame(request); request = 0
    clearTimeout(deathTimer); deathTimer = 0
    reported = matchStatus(combat, survival)
    onStatus(reported)
  }

  const resetTime = () => {
    lastTime = undefined
    accumulator = 0
    previous = position
  }
  function stopLoop() {
    cancelAnimationFrame(request)
    clearTimeout(choiceTimer)
    clearTimeout(deathTimer)
    deathStart = null
    request = choiceTimer = deathTimer = 0
    resetTime()
  }
  function pause() {
    if (deathStart !== null) { finishDeath(); return }
    if (pausedAt !== null || disposed || survival.ended) return
    pausedAt = performance.now()
    if (match.flow) { clearFlow(match.flow); inputReset = true; trail.length = 0 }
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
