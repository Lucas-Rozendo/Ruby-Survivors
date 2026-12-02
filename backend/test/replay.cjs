const assert = require('node:assert/strict')
const fixtures = require('./fixtures.json')
const { reproduce } = require('../build/match.js')
const { hz, survival } = require('../build/rules.json')
assert(fixtures.some(sample => sample.result.health === 0))
assert(fixtures.some(sample => sample.result.health > 0 && sample.result.seconds === survival.duration
  && sample.ticks === survival.duration * hz))
for (const sample of fixtures) {
  const { position, ...result } = reproduce(sample.seed, sample)
  assert.deepEqual(result, sample.result)
  assert.throws(() => reproduce(sample.seed, { ...sample, ticks: sample.ticks - 1 }))
  assert.throws(() => reproduce(sample.seed, { ...sample, choices: [] }))
}
console.log('OK: replays de morte e vitória, ticks e escolhas adulterados.')
