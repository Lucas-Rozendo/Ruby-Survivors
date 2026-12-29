const assert = require('node:assert/strict')
const rules = require('../build/rules.json')
const { createMatch, advance, choose } = require('../build/match.js')
const { drawUpgrades, equippedStats } = require('../build/combat.js')
const { automaticStats, secondarySlots, relicSlot, relicHealthBonus, specialDamageScale } = require('../build/skills.js')
const { inventoryStats, matchStatus } = require('../build/matchStatus.js')
const zero = { x: 0, y: 0 }
const close = (a, b) => assert(Math.abs(a - b) < 1e-7, `${a} != ${b}`)

function setup(classId) {
  const m = createMatch(42, classId)
  m.survival.nextSpawn = Infinity
  m.combat.critRandom = () => 1
  const pick = (id, allowed = true) => {
    m.combat.offers = [id]
    assert.equal(choose(m, id), allowed, id)
    m.combat.offers = []
  }
  const target = (x, y) => {
    const e = { x: m.position.x + x, y: m.position.y + y, kind: 'slime', health: 1000, maxHealth: 1000,
      speed: 0, damage: 0, power: 1, phase: 0, facing: 1 }
    m.survival.enemies.push(e)
    return e
  }
  return { m, c: m.combat, s: m.survival, pick, target }
}

for (const classId of ['mage', 'knight']) {
  const { m, c, s, pick, target } = setup(classId)
  const start = matchStatus(c, s)
  assert.deepEqual(secondarySlots(c), [])
  assert.equal(relicSlot(c), undefined)
  const idle = target(80, 0)
  advance(m, zero)
  assert.equal(idle.health, 1000)
  assert.equal(c.shots.length, 0)
  assert.equal(c.swing, null)
  pick('runicShard')
  pick('ashSeal')
  assert.deepEqual(secondarySlots(c), ['runicShard', 'ashSeal'])
  pick('orbit', false)
  const first = target(30, 0), tie = target(-30, 0), outside = target(0, 120)
  const shard = automaticStats('runicShard', 1, classId, 0)
  const seal = automaticStats('ashSeal', 1, classId, 0)
  advance(m, zero, 0, false)
  close(first.health, 1000 - shard.damage - seal.damage)
  close(tie.health, 1000 - seal.damage)
  assert.equal(outside.health, 1000)
  assert.equal(c.shots.length, 0)
  assert.equal(c.swing, null)
  assert.equal(c.specialCharge, 0)
  assert.equal(c.lastCast, null)
  const hitAt = c.hitCount
  const timer = c.skillReadyAt.runicShard
  for (let t = 0; t < rules.skills.runicShard.intervalTicks - 1; t++) advance(m, zero)
  assert.equal(c.hitCount, hitAt)
  pick('runicShard')
  assert.equal(c.skillReadyAt.runicShard, timer, 'evolution cannot reset cooldown')
  assert(automaticStats('runicShard', 2, classId, 0).damage > shard.damage)
  advance(m, zero)
  assert.equal(c.hitCount, hitAt + 1)
  pick('runicShard')
  pick('runicShard', false)
  pick('ashSeal'); pick('ashSeal'); pick('ashSeal', false)
  const initialMax = c.maxHealth
  pick('rubyHeart')
  pick('ironSigil', false)
  pick('rubyHeart'); pick('rubyHeart'); pick('rubyHeart', false)
  assert.equal(c.maxHealth, initialMax + 3 * relicHealthBonus(classId))
  assert.equal(s.health, c.maxHealth)
  assert.equal(relicSlot(c), 'rubyHeart')
  pick('specialAttunement'); pick('specialAttunement'); pick('specialAttunement', false)
  close(specialDamageScale(c.skillRanks), 1.4)
  assert.equal(start.skillRanks.runicShard, 0)
  assert.equal(start.skillRanks.rubyHeart, 0)
  assert.equal(c.skillRanks.specialAttunement, 2)
  for (let i = 0; i < 50; i++) assert(drawUpgrades(c).every(id => !['orbit', ...Object.keys(rules.skills)].includes(id)))
  pick('power')
  const skillRanks = { ...c.skillRanks }
  const before = automaticStats('runicShard', 3, classId, c.ranks.power)
  pick(rules.weaponsByClass[classId][1]); pick('weaponForce'); pick('weaponReach')
  assert.deepEqual(c.skillRanks, skillRanks)
  assert.deepEqual(automaticStats('runicShard', 3, classId, c.ranks.power), before)
  assert.equal(c.ranks.power, 1)
  assert(equippedStats(c).damage > 0)
  s.enemies.length = 0
  c.specialCharge = rules.combat.specialCost
  advance(m, zero, 0, false, false)
  assert.equal(c.specialUses, 0)
  advance(m, zero, 0, false, true)
  assert.equal(c.specialUses, 1)
  const power = rules.classes[classId].specialDamage * (1 + rules.upgrades.power.bonus) * 1.4
  if (classId === 'mage') close(c.shots.find(shot => shot.burst).damage, power)
  else close(c.whirlwind.power, power)

  const guard = setup(classId)
  guard.pick('orbit'); guard.pick('ashSeal'); guard.pick('runicShard', false)
  guard.pick('ironSigil'); guard.pick('armor'); guard.pick('ironSigil')
  guard.pick('rubyHeart', false)
  close(guard.s.damageReduction, rules.upgrades.armor.bonus + 2 * rules.skills.ironSigil.bonus)
  close(inventoryStats(matchStatus(guard.c, guard.s)).reduction, guard.s.damageReduction)
  // Auto kill uses the same loot pipeline once, without generating special energy.
  const kill = setup(classId)
  kill.pick('ashSeal')
  const e = kill.target(25, 0); e.health = 1
  kill.c.dropRandom = () => 0
  advance(kill.m, zero)
  assert.equal(kill.c.kills, 1)
  assert.equal(kill.c.crystals.length, 1)
  assert.equal(kill.c.specialCharge, 0)
  advance(kill.m, zero)
  assert.equal(kill.c.kills, 1)
}
console.log('OK: two automatic slots, one relic, manual special, caps, target ordering, cooldown, loot, evolution, snapshots and both classes.')
