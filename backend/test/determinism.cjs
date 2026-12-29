// Regression reference: v16 (the v13 baseline remains in the historical commit).
// Hash ordered, observable state
// after each tick, including pending offers, then apply the recorded choices.
const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const samples = require('./fixtures-v16.json')
const expected = {
  "mage/12345/5234": "4de48a893a1ebce4700f9ca5716a27de9629b3b3e5d7a659d2659af2dab8527d",
  "knight/2/28800": "7dfb188fba042a8477fd955b64711472eae3ae52a07c33ae62a100d0b9687380",
  "knight/12345/3302": "98d1422da03a4514b06f4994b46978bc2fae021bb6f70a7a9b24c1ab6a737ca7",
  "knight/9/4529": "c340ca11ae5d8f6f54df9770fa7dd660550a4e3472293426596e34cf65b3957e"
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
        s.dodge, s.damageReduction, c.maxHealth, c.skillRanks, c.skillReadyAt, c.resonance.ready, c.resonance.activations,
        c.resonance.pending.map(b => [b.element, b.x, b.y, b.count, b.due, s.enemies.map(e => b.seen.has(e))])]))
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
    if (process.argv.includes('--print-v16')) console.log(JSON.stringify(key) + ': ' + JSON.stringify(hash) + ',')
    else assert.equal(hash, expected[key], key)
  }
  console.log('OK: v16 tick-by-tick' + (draw ? ' with renderer' : '') + ', ' + samples.reduce((sum, s) => sum + s.ticks, 0) + ' ticks.')
}

module.exports = checkTicks
if (require.main === module) checkTicks(require('../build/match.js'))
