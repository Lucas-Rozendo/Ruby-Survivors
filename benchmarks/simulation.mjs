// Run after build:replay. Load the three pre-13.1 modules in memory.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { compileFunction } from 'node:vm'
import { fileURLToPath } from 'node:url'
import os from 'node:os'
import { summary, ticks, repeats, scenes, replay, snapshot } from './scenes.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const require = createRequire(new URL('../backend/build/match.js', import.meta.url))
const ts = require('../../frontend/node_modules/typescript')
const rules = require('./rules.json')
const ref = process.argv[2] || '850c709'
function before(name) {
  const source = execFileSync('git', ['show', ref + ':frontend/src/game/' + name + '.ts'], { cwd: root, encoding: 'utf8' })
  return ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.CommonJS, esModuleInterop: true } }).outputText
}
const after = name => readFileSync(require.resolve('./' + name), 'utf8')
function load(js, overrides = {}) {
  const exports = {}
  compileFunction(js, ['exports', 'require'])(exports, id => overrides[id] ?? require(id))
  return exports
}
function api(js) {
  const collisions = load(js('collisions'))
  const survival = load(js('survival'), { './collisions': collisions })
  const engine = load(js('match'), { './survival': survival })
  return { ...engine, ...collisions }
}
const engines = { before: api(before), after: api(after) }
const seed = 2
const input = { x: 0, y: 0 }
function stress(engine, size, dense = false) {
  const m = engine.createMatch(seed, 'knight')
  const s = m.survival
  for (const key of ['collisionX', 'collisionY', 'collisionRadius', 'anchored'])
    s[key] = new s[key].constructor(size)
  s.nextSpawn = Infinity
  s.immunity = 10
  for (let i = 0; i < size; i++) {
    const kind = ['slime', 'guardian', 'bat', 'elite'][i % 4]
    const config = rules.enemies[kind]
    const x = m.position.x + (s.random() - .5) * (dense ? 70 : 1400)
    const y = m.position.y + (s.random() - .5) * (dense ? 70 : 640)
    s.enemies.push({ x, y, kind, health: config.health, maxHealth: config.health, speed: config.speed,
      damage: config.damage, power: 1, phase: s.random(), facing: 1 })
  }
  return m
}
function compare(size, dense) {
  const a = stress(engines.before, size, dense), b = stress(engines.after, size, dense)
  for (let t = 0; t < ticks; t++) {
    engines.before.advance(a, input)
    engines.after.advance(b, input)
    assert.equal(a.survival.enemies.length, size)
    assert.deepEqual(a.survival.enemies, b.survival.enemies)
    assert.deepEqual(snapshot(a), snapshot(b))
  }
}
function time(engine, size, dense) {
  const m = stress(engine, size, dense)
  const ms = []
  for (let t = 0; t < ticks; t++) {
    const start = performance.now()
    engine.advance(m, input)
    ms.push(performance.now() - start)
  }
  return summary(ms)
}
function original(engine) {
  const results = {}
  for (const f of require('../test/fixtures.json')) {
    const windows = scenes.filter(s => s.hero === f.result.classId && s.seed === f.seed)
    if (!windows.length) continue
    const m = engine.createMatch(f.seed, f.result.classId)
    const stream = replay(f, engine.choose)
    for (const scene of windows) {
      const end = scene.start * rules.hz + ticks
      const log = []
      while (m.tick < end) {
        const i = stream.input(m.tick + 1)
        const start = performance.now()
        engine.advance(m, i.movement, i.aim, i.firing, i.special)
        const ms = performance.now() - start
        stream.resolve(m)
        if (m.tick > end - ticks) log.push(ms)
      }
      assert.deepEqual(snapshot(m), require('../../benchmarks/engine-v13.json').results[scene.name].runs[0].end)
      results[scene.name] = summary(log)
    }
  }
  return results
}
function paired(run) {
  const data = { before: [], after: [] }
  for (const engine of Object.values(engines)) run(engine)
  for (let i = 0; i < repeats; i++)
    for (const key of i % 2 ? ['after', 'before'] : ['before', 'after']) data[key].push(run(engines[key]))
  return data
}
const results = { ref, node: process.version, cpu: os.cpus()[0].model, os: os.version(), seed, ticks, repeats,
  scenes: paired(original), stress: {} }
for (const size of [100, 300, 500]) {
  for (const dense of [false, true]) {
    compare(size, dense)
    results.stress[size + (dense ? '-dense' : '')] = paired(engine => time(engine, size, dense))
  }
}
console.log(JSON.stringify(results, null, 2))
