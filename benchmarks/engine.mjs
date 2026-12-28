import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { compileFunction } from 'node:vm'
import os from 'node:os'
import { PerformanceObserver } from 'node:perf_hooks'
import { scenes, ticks, repeats, replay, snapshot, summary, round } from './scenes.mjs'

const require = createRequire(new URL('../backend/build/match.js', import.meta.url))
const engine = require('./match')
const rules = require('./rules.json')
const samples = require('../test/fixtures.json')
assert.deepEqual(rules, require('../../frontend/src/game/rules.json'))
assert.equal(rules.version, 13)
assert.equal(rules.hz, 60)
const fixtures = samples.filter(f => scenes.some(s => s.seed === f.seed && s.hero === f.result.classId))
assert.equal(fixtures.length, 2)
const samplesByScene = Object.fromEntries(scenes.map(s => [s.name, []]))

// Keep counters out of timed runs. Only instrument an in-memory copy of the compiled module.
function instrument(mode, probe) {
  const survivalSource = readFileSync(require.resolve('./survival'), 'utf8')
  let source = mode === 'time' ? survivalSource : readFileSync(require.resolve('./collisions'), 'utf8')
  function insert(marker, code) {
    assert.equal(source.split(marker).length, 2, 'Recheck instrumentation at ' + marker)
    source = source.replace(marker, code)
  }
  if (mode === 'time') {
    // Keep the timer immediately around the call, without wrapping the measured function.
    const call = '(0, collisions_1.separateEnemies)(state);'
    insert(call, 'const t0 = performance.now(); ' + call + ' probe.ms = performance.now() - t0;')
  } else {
    insert('const size = enemies.length;', 'const size = enemies.length; probe.pairs = size * (size - 1) / 2; probe.tests = probe.overlap = 0;')
    insert('const distanceSquared = dx', 'probe.tests++; const distanceSquared = dx')
    insert('const distance = Math.sqrt(distanceSquared);', 'probe.overlap++; const distance = Math.sqrt(distanceSquared);')
  }
  function load(js, resolve) {
    const exports = {}
    compileFunction(js, ['exports', 'require', 'probe'])(exports, resolve, probe)
    return exports
  }
  const measured = load(source, require)
  const survival = mode === 'time' ? measured
    : load(survivalSource, id => id === './collisions' ? measured : require(id))
  return load(readFileSync(require.resolve('./match'), 'utf8'), id => id === './survival' ? survival : require(id))
}

function population({ survival: s, combat: c, position: p }) {
  const v = engine.cameraView(p.x, p.y)
  let centers = 0, golem = 0
  for (const e of s.enemies) {
    if (e.x >= v.x && e.x < v.x + v.width && e.y >= v.y && e.y < v.y + v.height) {
      centers++
      if (e.kind === 'golem') golem++
    }
  }
  const shots = c.shots.length + s.hostileShots.length + Number(!!s.golemRock)
  const drops = c.crystals.length + c.healthDrops.length + c.rareDrops.length
  return { enemies: s.enemies.length, centers, golem, shots, drops, effects: c.effects.length,
    total: 1 + s.enemies.length + shots + drops }
}

const gc = [], memory = []
const observer = new PerformanceObserver(entries => {
  for (const e of entries.getEntries()) gc.push(e.duration)
})
const mib = n => round(n / 1048576)
function sampleMemory() {
  const { rss, heapUsed } = process.memoryUsage()
  memory.push([mib(rss), mib(heapUsed)])
}

function run(api, mode, probe) {
  for (const sample of fixtures) {
    const m = api.createMatch(sample.seed, sample.result.classId)
    const stream = replay(sample, api.choose)
    const windows = scenes.filter(s => s.seed === sample.seed && s.hero === sample.result.classId)
    const batch = Object.fromEntries(windows.map(s => [s.name, []]))
    while (m.tick < sample.ticks) {
      const input = stream.input(m.tick + 1)
      const start = performance.now()
      api.advance(m, input.movement, input.aim, input.firing, input.special)
      const ms = performance.now() - start
      stream.resolve(m)
      if (mode === 'sim' && m.tick % 60 === 0) sampleMemory()
      for (const s of windows) {
        const offset = m.tick - s.start * rules.hz
        if (offset < 1 || offset > ticks) continue
        const log = batch[s.name]
        if (mode === 'sim') log.push(ms)
        if (mode === 'time') log.push(probe.ms)
        if (mode === 'count') log.push({ ...population(m), ...probe })
        if (offset !== ticks) continue
        const end = snapshot(m)
        const runs = samplesByScene[s.name]
        if (runs.length) assert.deepEqual(end, runs[0].end)
        if (mode === 'sim') runs.push({ advanceMs: summary(log), end })
        if (mode === 'time') runs.find(r => !r.separateMs).separateMs = summary(log)
        if (mode === 'count') {
          const counts = Object.fromEntries(Object.keys(log[0]).map(k => [k, summary(log.map(row => row[k]))]))
          runs[0].counts = counts
        }
      }
    }
    const s = m.survival, c = m.combat
    assert(s.ended)
    assert.deepEqual({ classId: c.classId, kills: c.kills, health: s.health, seconds: Math.floor(s.elapsed + 1e-8),
      bosses: c.bossesDefeated, level: c.level }, sample.result)
  }
}

run(engine, 'warm')
await new Promise(resolve => setImmediate(resolve))
observer.observe({ entryTypes: ['gc'] })
sampleMemory()
for (let i = 0; i < repeats; i++) run(engine, 'sim')
sampleMemory()
await new Promise(resolve => setTimeout(resolve, 40))
observer.disconnect()
for (const mode of ['time', 'count']) {
  const probe = {}, api = instrument(mode, probe)
  run(api, 'warm', probe)
  for (let i = 0; i < (mode === 'time' ? repeats : 1); i++) run(api, mode, probe)
}
const results = {}
for (const [name, runs] of Object.entries(samplesByScene)) {
  assert.equal(runs.length, repeats)
  const counts = runs[0].counts
  delete runs[0].counts
  results[name] = { counts, runs }
}
console.log(JSON.stringify({
  system: { os: os.version(), release: os.release(), arch: os.arch(), cpu: os.cpus()[0].model.trim(),
    logical: os.cpus().length, ramMiB: mib(os.totalmem()), node: process.version, v8: process.versions.v8 },
  scenes, ticks, repeats, results,
  memory: { samples: memory.length, firstMiB: memory[0], lastMiB: memory.at(-1),
    peakRSSMiB: Math.max(...memory.map(m => m[0])), peakHeapMiB: Math.max(...memory.map(m => m[1])),
    gcMs: gc.length ? summary(gc) : null },
}, null, 2))
