import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { scenes, repeats, ticks, summary, round } from './scenes.mjs'

const dir = process.argv[2]
const read = file => JSON.parse(readFileSync(dir ? resolve(dir, file) : new URL(file, import.meta.url), 'utf8').replace(/^\uFEFF/, ''))
const sim = read('engine-v13.json'), web = read('canvas-v13.json'), load = read('load-v13.json')
const median = series => summary(series).p50
assert.deepEqual(sim.scenes, scenes)
assert.equal(web.ticks, ticks)
assert.equal(sim.ticks, ticks)
assert.equal(sim.repeats, repeats)
const table = {}
for (const scene of scenes) {
  const { runs, counts } = sim.results[scene.name]
  const frames = web.results[scene.name]
  assert.equal(runs.length, repeats)
  assert.equal(frames.length, repeats)
  for (const run of [...runs, ...frames]) {
    assert.deepEqual(run.end, runs[0].end, scene.name)
    assert.equal(run.end.tick, scene.start * 60 + ticks)
    for (const key of ['advanceMs', 'separateMs', 'drawMs', 'intervalMs']) {
      if (key in run) assert.equal(run[key].n, ticks)
    }
  }
  const percentiles = (series, key) => ['p50', 'p95', 'p99'].map(q => median(series.map(r => r[key][q])))
  const sum = key => frames.reduce((n, r) => n + r[key], 0)
  const heap = frames.flatMap(r => r.heapMiB).filter(Number.isFinite)
  table[scene.name] = {
    advance: percentiles(runs, 'advanceMs'), separation: percentiles(runs, 'separateMs'),
    draw: percentiles(frames, 'drawMs'), interval: percentiles(frames, 'intervalMs'),
    fps: median(frames.map(r => r.fps)), slow: sum('over16_7'), stall: sum('over100'),
    peakHeapMiB: heap.length ? round(Math.max(...heap)) : null,
    maxEntities: counts.total.max, maxEnemies: counts.enemies.max,
  }
}
assert.deepEqual(load.map(r => r.players), [10, 30, 50])
for (const r of load) assert.equal(r.status[200], r.players)
console.log(JSON.stringify(table))
