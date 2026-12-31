// Run from frontend. The real drawing code runs against a no-op 2D context.
// benchmarks/browser.mjs exercises the browser's actual rasterization.
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { readFileSync } from 'node:fs'
import { replay as replayStream } from '../../benchmarks/scenes.mjs'
import checkTicks from '../../backend/test/determinism.cjs'

const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true } })
const load = file => vite.ssrLoadModule('/src/game/' + file + '.ts')
const noop = () => {}
const ctx = new Proxy({ createRadialGradient: () => ({ addColorStop: noop }) },
  { get: (target, key) => target[key] ?? noop })
const element = () => Object.assign(new EventTarget(), {
  style: {}, classList: { add: noop, remove: noop }, closest: () => null,
  setPointerCapture: noop, hasPointerCapture: () => false,
  getBoundingClientRect: () => ({ width: 100, height: 100, left: 0, top: 0 }),
  getContext: () => ctx,
})
const canvas = element()
globalThis.document = Object.assign(new EventTarget(), { hasFocus: () => true, createElement: element })
globalThis.window = new EventTarget()
globalThis.HTMLElement = globalThis.HTMLInputElement = class {}
let frame, resize
globalThis.requestAnimationFrame = callback => { frame = callback; return 1 }
globalThis.cancelAnimationFrame = () => { frame = undefined }
globalThis.ResizeObserver = class {
  constructor(callback) { resize = callback }
  observe() {}
  disconnect() { resize = undefined }
}

try {
  const rules = (await vite.ssrLoadModule('/src/game/rules.json')).default
  const { drawCamera, screenPlayer } = await load('camera')
  const { aimFromPointer } = await load('aim')
  const { width, height } = rules.arena
  for (const p of [{ x: 0, y: 0 }, { x: width / 2, y: height / 2 }, { x: width, y: height }]) {
    for (const shake of [false, true]) {
      const { cameraX, cameraY, offset } = drawCamera(p.x, p.y, 738, 303, .02, shake)
      const screen = screenPlayer(p, 738, 303, offset)
      assert.deepEqual(screen, { x: p.x - cameraX, y: p.y - cameraY })
      if (!shake || p.x === width) assert.deepEqual(offset, { x: 0, y: 0 })
      else assert.deepEqual(offset, { x: 3, y: 2 })
      const rect = { left: 10, top: 30, width: 1476, height: 606 }
      const pointer = { x: screen.x * 2 + 10, y: screen.y * 2 + 50 }
      assert.equal(aimFromPointer(pointer, rect, screen, 738, 303, 0), rules.combat.aimSteps / 4)
    }
  }

  const { bindControls } = await load('controls')
  const pad = element(), aimPad = element(), specialButton = element(), dodgeButton = element()
  let enabled = true
  const controls = bindControls({ canvas, pad, aimPad, specialButton, dodgeButton, attackButton: element(),
    thumb: element(), aimThumb: element() }, () => enabled)
  const send = (target, type, data) => target.dispatchEvent(Object.assign(new Event(type), data))
  send(window, 'keydown', { code: 'KeyA' })
  assert.deepEqual(controls.readMovement(), { x: -1, y: 0 })
  const touch = { pointerType: 'touch', pointerId: 1, button: 0, clientX: 90, clientY: 90 }
  send(pad, 'pointerdown', touch)
  send(aimPad, 'pointerdown', { ...touch, pointerId: 2, clientX: 50 })
  send(specialButton, 'click')
  assert.deepEqual(controls.readMovement(), { x: 1, y: 1 })
  send(dodgeButton, 'click')
  assert.deepEqual(controls.readAttack(), { aim: rules.combat.aimSteps / 4, firing: true, special: true, dodge: true })
  assert.equal(controls.readAttack().special, false)
  assert.equal(controls.readAttack().dodge, false)
  send(window, 'keydown', { code: 'ShiftLeft', repeat: false })
  assert.equal(controls.readAttack().dodge, true)
  send(window, 'keydown', { code: 'ShiftLeft', repeat: true })
  assert.equal(controls.readAttack().dodge, false)
  enabled = false
  send(dodgeButton, 'click')
  assert.equal(controls.readAttack().dodge, false)
  enabled = true
  controls.clear()
  assert.deepEqual(controls.readMovement(), { x: 0, y: 0 })
  assert.equal(controls.readAttack().firing, false)
  controls.dispose()
  const qButton=element(), eButton=element()
  const activeControls=bindControls({canvas,pad:element(),thumb:element(),aimPad:element(),aimThumb:element(),
    attackButton:element(),specialButton:element(),dodgeButton:element(),activeButtons:[qButton,eButton]},()=>enabled)
  send(window,'keydown',{code:'KeyQ',repeat:false});send(eButton,'click')
  assert.equal(activeControls.readAttack().active,3);assert.equal(activeControls.readAttack().active,0)
  send(qButton,'pointerdown',{button:0,pointerType:'touch'});assert.equal(activeControls.readAttack().active,1)
  send(qButton,'click',{detail:1});assert.equal(activeControls.readAttack().active,0)
  send(window,'keydown',{code:'KeyE',repeat:true});assert.equal(activeControls.readAttack().active,0)
  send(window,'keydown',{code:'KeyE',repeat:false});activeControls.clear();assert.equal(activeControls.readAttack().active,0)
  activeControls.dispose()

  const { startArena } = await load('arenaEngine')
  const events = []
  const audio = { play: cue => events.push(cue), stop: () => events.push('stop'), resume: () => events.push('resume') }
  const replay = { commands: [], choices: [], ticks: 0 }
  const arena = startArena(canvas, {}, {}, () => ({ x: 1, y: 0 }),
    () => ({ aim: 0, firing: true, special: false }), noop, 2, 'mage', replay, audio, noop)
  frame(0)
  frame(55)
  assert.equal(replay.ticks, 3)
  assert.deepEqual(replay.commands, [[1, 1, 0, 0, 1, 0]])
  assert(events.includes('attack'))
  arena.setManualPause(true)
  assert.equal(frame, undefined)
  canvas.getBoundingClientRect = () => ({ width: 1920, height: 1080 })
  resize()
  assert.equal(canvas.height, rules.arena.viewHeight)
  assert.equal(ctx.imageSmoothingEnabled, false)
  arena.setManualPause(false)
  frame(20000)
  assert.equal(replay.ticks, 3)
  frame(20020)
  assert.equal(replay.ticks, 4)
  assert.deepEqual(events.slice(-2), ['stop', 'resume'])
  arena.dispose()
  assert.equal(frame, undefined)
  assert.equal(resize, undefined)
  console.log('OK: camera, aim, shake, keyboard, touch, pause, resize, timing, audio, recording.')

  // Adventure records the flow version and clears buffered commands on a pause/resume tick.
  const flowReplay = { commands: [], choices: [], ticks: 0 }
  let flowInput = { aim: 0, firing: false, special: false, dodge: true }
  const flowArena = startArena(canvas, {}, {}, () => ({ x: 1, y: 0 }), () => flowInput,
    noop, 2, 'mage', flowReplay, audio, noop, () => true, undefined, true, true)
  frame(0); frame(55)
  assert.equal(flowReplay.flowVersion, 1)
  assert.equal(flowReplay.commands[0][6], 1)
  flowArena.setManualPause(true)
  flowInput = { aim: 0, firing: false, special: false, dodge: false }
  flowArena.setManualPause(false); frame(1000); frame(1020)
  assert.equal(flowReplay.commands.at(-1)[7], 1)
  flowArena.dispose()

  // Drive the real scheduler with irregular frames and resolve upgrades through its public API.
  const sample = JSON.parse(readFileSync('../backend/test/fixtures-v16.json')).find(s => s.result.seconds === 480)
  const recorded = { commands: [], choices: [], ticks: 0 }
  const stream = replayStream(sample)
  window.setTimeout = setTimeout
  let input, status, now = 0
  const run = startArena(canvas, {}, {}, () => {
    input = stream.input(recorded.ticks + 1)
    return input.movement
  }, () => input, next => { status = next }, sample.seed, sample.result.classId, recorded, audio, noop, () => true)
  try {
    for (let i = 0; i < sample.ticks && !status?.ended; i++) {
      const next = frame
      frame = undefined
      next(now)
      now += i % 2 ? 82 : 13
      while (status?.offers.length) {
        const [tick, id] = sample.choices[recorded.choices.length]
        assert.equal(recorded.ticks, tick)
        assert(status.offers.some(offer => offer.id === id))
        run.choose(id)
        assert.deepEqual(recorded.choices.at(-1), [tick, id])
      }
    }
    assert(status.ended)
    assert.equal(recorded.ticks, sample.ticks)
    assert.deepEqual(recorded.commands, sample.commands)
    assert.deepEqual(recorded.choices, sample.choices)
    const { classId, health, seconds, kills, level, bossesDefeated: bosses } = status
    assert.deepEqual({ classId, health, seconds, kills, level, bosses }, sample.result)
    console.log('OK: complete arena replay, ' + recorded.commands.length + ' commands, ' + recorded.choices.length + ' choices.')
  } finally {
    run.dispose()
  }

  // New hero death poses hold adventure presentation only; result and replay
  // remain frozen on exactly the lethal tick.
  const deathReplay = { commands: [], choices: [], ticks: 0 }
  let deathStatus, finished = 0
  const deathSounds = []
  const deathRun = startArena(canvas, {}, {}, () => ({ x: 0, y: 0 }),
    () => ({ aim: 0, firing: false, special: false }), next => {
      deathStatus = next
      if (next.ended) finished++
    }, 42, 'mage', deathReplay, { ...audio, play: cue => deathSounds.push(cue) }, noop,
    () => false, undefined, true, true, 'classic', undefined, undefined, undefined, {})
  try {
    let clock=0
    for(let i=0;i<5000&&!deathSounds.includes('death');i++){
      assert(frame)
      frame(clock);clock+=100
    }
    assert(deathSounds.includes('death'),'Expected a lethal tick')
    const lethalTick = deathReplay.ticks, count = deathReplay.commands.length
    assert.equal(finished,0)
    frame(clock)
    assert.equal(deathReplay.ticks,lethalTick)
    assert.equal(finished,0)
    frame(clock+600)
    assert.equal(finished,1)
    assert.equal(deathStatus.health,0)
    assert.equal(deathReplay.ticks,lethalTick)
    assert.equal(deathReplay.commands.length,count)
    assert.equal(frame,undefined)
  } finally { deathRun.dispose() }
  console.log('OK: hero death sequence freezes adventure at the lethal tick and delivers result once.')

  const { createArenaRenderer } = await load('arenaRenderer')
  const renderer = createArenaRenderer(canvas, {}, {}, 'classic', {})
  renderer.resize()
  const { graphicsLevels } = await load('graphicsArt')
  checkTicks(await load('match'), (m, previous, aim) => {
    renderer.render(m, { previous, aim, walking: true, facing: 1, animationTime: m.survival.elapsed,
      specialAngle: 0 }, 0.5, true, graphicsLevels[Math.floor(m.tick/60)%graphicsLevels.length])
  })
  const { createMatch, advance, choose } = await load('match')
  const flowing = createMatch(185,'knight',undefined,true,true,'classic',false,false,false,true)
  flowing.combat.weapon.id = 'axe'
  advance(flowing,{x:1,y:1},0,false,false,true)
  const flowState=JSON.stringify(flowing)
  const trail=[{...flowing.survival.map.start,tick:flowing.tick,facing:1}]
  renderer.render(flowing,{previous:flowing.position,aim:0,walking:true,facing:1,animationTime:0,specialAngle:0,
    poseTime:flowing.survival.elapsed,trail,trailTick:flowing.tick},.5,true)
  assert.equal(JSON.stringify(flowing),flowState)
  console.log('OK: adventure flow, pause reset, trail and visual pose without simulation mutation.')
  const { defaultActives } = await load('activeSkills')
  const { soundState, playChanges } = await load('arenaAudio')
  const combo = createMatch(185,'mage',undefined,true,true,'classic',false,false,false,true,defaultActives('mage'),true)
  const t = { x:combo.position.x+72,y:combo.position.y,kind:'slime',health:10000,maxHealth:10000,phase:0,facing:1,speed:0,damage:0,power:1 }
  combo.survival.enemies.push(t)
  const { castActive } = await load('combat')
  const renderCombo = () => {
    const snapshot=JSON.stringify(combo)
    renderer.render(combo,{previous:combo.position,aim:0,walking:false,facing:1,animationTime:combo.survival.elapsed,specialAngle:0},.5,true)
    assert.equal(JSON.stringify(combo),snapshot)
  }
  assert(castActive(combo.combat,combo.survival,combo.position,0,0));renderCombo()
  for(let i=0;i<60&&t.combo?.stage!==2;i++) advance(combo,{x:0,y:0},0,true)
  assert.equal(t.combo?.stage,2);renderCombo()
  const beforeCombo=soundState(combo);assert(castActive(combo.combat,combo.survival,combo.position,1,0));renderCombo()
  const sounds=[];playChanges({play:cue=>sounds.push(cue)},beforeCombo,combo);assert(sounds.includes('combo'))
  console.log('OK: combo freeze, vulnerability, finisher visuals and sound without simulation mutation.')
  const { specializationChoices, specializationLevel } = await load('specializations')
  const { offerLevel, xpForLevel } = await load('progression')
  for (const [classId, ids] of Object.entries(specializationChoices)) for (const id of ids) {
    const m = createMatch(161, classId, undefined, true, true)
    m.combat.level = specializationLevel - 1
    m.combat.xp = xpForLevel(m.combat.level)
    offerLevel(m.combat, m.position)
    assert(choose(m, id))
    m.combat.specialCharge = rules.combat.specialCost
    advance(m, { x: 0, y: 0 }, 0, false, true)
    const before = JSON.stringify(m)
    renderer.render(m, { previous: m.position, aim: 0, walking: false, facing: 1, animationTime: m.survival.elapsed,
      specialAngle: 0 }, .5, false)
    assert.equal(JSON.stringify(m), before)
  }
  console.log('OK: all twelve specialized heroes render without modifying simulation.')
  const demo = createMatch(171,'mage',undefined,true,true,'ruinedCloister')
  const tiled = createArenaRenderer(canvas, {}, {}, 'ruinedCloister')
  tiled.resize()
  advance(demo,{x:1,y:0},0,true)
  const snapshot=JSON.stringify(demo)
  tiled.render(demo,{previous:demo.position,aim:0,walking:true,facing:1,animationTime:demo.survival.elapsed,specialAngle:0},.5,false)
  assert.equal(JSON.stringify(demo),snapshot)
  console.log('OK: tiled map renderer preserves simulation state.')
} finally {
  await vite.close()
}
