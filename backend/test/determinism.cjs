// Regression reference: unmodified v13 from b985427. Hash ordered, observable state
// after each tick, including pending offers, then apply the recorded choices.
const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const samples = require('./fixtures.json')
const expected = {
  "mage/12345/5183": "417e2093e26c0f55096d7abdfaf092e1bea1c9c8564a55f563ebe59880ba99e5",
  "knight/2/28800": "3c5ee0fcf9393275f8468acdd9761855db687c62dd2b7068bd655d111ece420e",
  "knight/12345/4928": "8dbd1913210b6ba62b008322ebb6e943a15a1068a045aded2ccec43600815a8d",
  "knight/9/4981": "8df8e2e80c381e5d665d10329b8667dc67ed0da818c774165649cca268d6d117"
}

function checkTicks({ createMatch, advance, choose }, draw) {
  for (const sample of samples) {
    const m = createMatch(sample.seed, sample.result.classId)
    const digest = createHash('sha256')
    let ci = 0, ui = 0, x = 0, y = 0, aim = 0, fire = 0
    while (m.tick < sample.ticks) {
      let special = 0
      if (sample.commands[ci]?.[0] === m.tick + 1) {
        [, x, y, aim, fire, special] = sample.commands[ci++]
      }
      const previous = m.position
      advance(m, { x, y }, aim, !!fire, !!special)
      draw?.(m, previous, aim)
      const { survival: s, combat: c } = m
      digest.update(JSON.stringify([m.tick, m.position, s.health, s.immunity, s.wave, s.buffs, s.enemies,
        s.hostileShots, s.golemRock, s.impacts, c.shots, c.effects, c.crystals, c.healthDrops,
        c.rareDrops, c.specialCharge, c.level, c.xp, c.kills, c.ranks, c.weapon, c.offers]))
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
    assert.equal(digest.digest('hex'), expected[key], key)
  }
  console.log('OK: v13 tick-by-tick' + (draw ? ' with renderer' : '') + ', ' + samples.reduce((sum, s) => sum + s.ticks, 0) + ' ticks.')
}

module.exports = checkTicks
if (require.main === module) checkTicks(require('../build/match.js'))
