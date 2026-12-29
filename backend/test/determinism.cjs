// Regression reference: v15 (the v13 baseline remains in the historical commit).
// Hash ordered, observable state
// after each tick, including pending offers, then apply the recorded choices.
const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const samples = require('./fixtures-v15.json')
const expected = {
  "mage/12345/5234": "fefd4a84c1d0ff350bfca2c0c5d60d76ec802303d58db3f0c53b1518bbf19a2e",
  "knight/2/28800": "ed455cbc996f051be6358fac991f957336ff0ab53ab19f78201d9569b9b449cc",
  "knight/12345/3302": "1b0bc3b19d4ebf8313eef7579138b41de6f8d01a55a31cdf2cea980e77e29591",
  "knight/9/4529": "9c0c56fb36f8809431f36ca76a64a534ef97ab81b0ce1fc3025fb98ba0ce25b7"
}

function checkTicks({ createMatch, advance, choose }, draw) {
  for (const sample of samples) {
    const m = createMatch(sample.seed, sample.result.classId)
    const digest = createHash('sha256')
    let ci = 0, ui = 0, x = 0, y = 0, aim = 0, fire = 0
    while (m.tick < sample.ticks) {
      let special = 0, dodge = 0
      if (sample.commands[ci]?.[0] === m.tick + 1) {
        [, x, y, aim, fire, special, dodge = 0] = sample.commands[ci++]
      }
      const previous = m.position
      advance(m, { x, y }, aim, !!fire, !!special, !!dodge)
      draw?.(m, previous, aim)
      const { survival: s, combat: c } = m
      digest.update(JSON.stringify([m.tick, m.position, s.health, s.immunity, s.wave, s.buffs, s.enemies,
        s.hostileShots, s.golemRock, s.impacts, c.shots, c.effects, c.crystals, c.healthDrops,
        c.rareDrops, c.specialCharge, c.level, c.xp, c.kills, c.ranks, c.weapon, c.offers,
        s.dodge, s.damageReduction, c.maxHealth, c.skillRanks, c.skillReadyAt]))
      while (c.offers.length) {
        const [tick, id] = sample.choices[ui++]
        assert.equal(tick, m.tick)
        assert(choose(m, id))
      }
    }
    assert.equal(ci, sample.commands.length)
    assert.equal(ui, sample.choices.length)
    assert(m.survival.ended)
    const key = [sample.result.classId, sample.seed, sample.ticks].join('/')
    const hash = digest.digest('hex')
    if (process.argv.includes('--print-v15')) console.log(JSON.stringify(key) + ': ' + JSON.stringify(hash) + ',')
    else assert.equal(hash, expected[key], key)
  }
  console.log('OK: v15 tick-by-tick' + (draw ? ' with renderer' : '') + ', ' + samples.reduce((sum, s) => sum + s.ticks, 0) + ' ticks.')
}

module.exports = checkTicks
if (require.main === module) checkTicks(require('../build/match.js'))
