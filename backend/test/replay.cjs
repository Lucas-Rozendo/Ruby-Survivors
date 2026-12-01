const assert = require('node:assert/strict')
const fixtures = require('./fixtures.json')
const { reproduce } = require('../build/match.js')
for (const sample of fixtures) {
  const { position, ...result } = reproduce(sample.seed, sample)
  assert.deepEqual(result, sample.result)
  assert.throws(() => reproduce(sample.seed, { ...sample, ticks: sample.ticks - 1 }))
  assert.throws(() => reproduce(sample.seed, { ...sample, choices: [] }))
}
console.log('OK: replays de morte e vitória, ticks e escolhas adulterados.')
