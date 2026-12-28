import { startArena } from '../frontend/src/game/arenaEngine'
import { loadActors } from '../frontend/src/game/actorArt'
import { loadRareCrystalArt } from '../frontend/src/game/dropArt'
import { choose } from '../frontend/src/game/match'
import rules from '../frontend/src/game/rules.json'
import samples from '../backend/test/fixtures.json'
import { scenes, ticks, replay, snapshot, summary, round } from './scenes.mjs'

const next = () => new Promise(resolve => requestAnimationFrame(() => resolve(performance.now())))
const heap = () => performance.memory ? round(performance.memory.usedJSHeapSize / 1048576) : null
const canvas = document.querySelector('canvas')
const silence = { play() {} }
const warm = 60

async function measure(scene, actors, drops) {
  const sample = samples.find(s => s.seed === scene.seed && s.result.classId === scene.hero)
  const stream = replay(sample, choose)
  let keys
  const { match, render, update } = startArena(canvas, actors, drops,
    () => keys.movement, () => keys, () => {}, scene.seed, scene.hero,
    { ticks: 0, commands: [], choices: [] }, silence, () => {})
  function step() {
    keys = stream.input(match.tick + 1)
    update()
    stream.resolve(match)
    if (match.survival.ended) throw Error('Early end')
  }
  const begin = scene.start * rules.hz
  while (match.tick < begin - warm) step()
  for (let i = 0; i < warm; i++) { await next(); step(); render(1) }

  const intervals = [], draw = [], memory = [heap()]
  let last = await next()
  for (let i = 0; i < ticks; i++) {
    if (document.hidden) throw Error('Hidden document')
    step()
    const t = performance.now()
    render(1)
    draw.push(performance.now() - t)
    if ((i + 1) % 60 === 0) memory.push(heap())
    const current = await next()
    intervals.push(current - last)
    last = current
  }
  if (match.tick !== begin + ticks || !draw.some(x => x > 0)) throw Error('Invalid sample')
  const intervalMs = summary(intervals)
  return { fps: round(1000 * ticks / intervals.reduce((a, b) => a + b)), intervalMs,
    drawMs: summary(draw), over16_7: intervals.filter(t => t > 16.7).length,
    over100: intervals.filter(t => t > 100).length, heapMiB: memory, end: snapshot(match) }
}

async function run() {
  if (rules.version !== 13 || rules.hz !== 60) throw Error('Expected v13 at 60 Hz')
  const [actors, drops] = await Promise.all([loadActors(), loadRareCrystalArt()])
  const results = {}
  for (const scene of scenes) {
    results[scene.name] = [await measure(scene, actors, drops)]
    await fetch('./scene', { method: 'POST', body: scene.name + ' ' + results[scene.name][0].fps })
  }
  return { userAgent: navigator.userAgent, viewport: [innerWidth, innerHeight], dpr: devicePixelRatio,
    canvas: [canvas.width, canvas.height], crossOriginIsolated, warm, ticks, results }
}

run().catch(e => ({ error: String(e), stack: e.stack }))
  .then(data => fetch('./result', { method: 'POST', body: JSON.stringify(data) }))
