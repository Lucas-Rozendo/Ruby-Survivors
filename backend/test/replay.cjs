const assert = require('node:assert/strict')
const fixtures = require('./fixtures.json')
const { reproduce } = require('../build/match.js')
const { hz, survival } = require('../build/rules.json')
assert(fixtures.some(sample => sample.result.health === 0))
assert(fixtures.some(sample => sample.result.health > 0 && sample.result.seconds === survival.duration
  && sample.ticks === survival.duration * hz))
let agilityReplays = 0
for (const sample of fixtures) {
  const play = (replay, trace) => reproduce(sample.seed, replay, sample.result.classId, trace)
  const trace = []
  const { position, ...result } = play(sample, trace)
  if (trace.length) {
    assert.deepEqual(trace, [360, 1259])
    agilityReplays++
  }
  assert.deepEqual(result, sample.result)
  assert.throws(() => play({ ...sample, ticks: sample.ticks - 1 }))
  if (sample.choices.length) assert.throws(() => play({ ...sample, choices: [] }))
}
assert.equal(agilityReplays, 1)
console.log('OK: replays de morte e vitória, ticks e escolhas adulterados.')
