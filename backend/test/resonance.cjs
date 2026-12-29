const assert = require('node:assert/strict')
const rules = require('../build/rules.json')
const { createMatch, choose, advance } = require('../build/match.js')
const { prime, trigger, resolveReactions } = require('../build/resonance.js')
const { orbitPositions } = require('../build/abilities.js')
const zero = { x: 0, y: 0 }
const dt = 1 / rules.hz
function setup(classId = 'mage') {
  const m = createMatch(143, classId)
  const { combat: c, survival: s, position: p } = m
  s.nextSpawn = Infinity
  c.critRandom = () => 1
  const add = (x, y = 0, kind = 'slime') => {
    const e = { x: p.x + x, y: p.y + y, health: 1000, maxHealth: 1000,
      damage: 0, speed: 0, kind, phase: 0, facing: 1, power: 1 }
    s.enemies.push(e)
    return e
  }
  const pick = id => { c.offers = [id]; assert(choose(m, id)) }
  return { m, c, s, p, add, pick, r: c.resonance }
}

for (const [hero, weapons] of Object.entries(rules.weaponsByClass)) for (const weapon of weapons) {
  for (const [id, element] of Object.entries({ orbit: 'physical', ashSeal: 'fire', runicShard: 'ice' })) {
    const { m, c, s, p, add, pick, r } = setup(hero)
    pick(weapon)
    const e = add(42)
    advance(m, zero, 0, true)
    for (let i = 0; i < 40 && !e.rubyUntil; i++) advance(m, zero)
    assert(e.rubyUntil, weapon)
    assert.equal(r.activations, 0)
    pick(id)
    if (id === 'orbit') Object.assign(e, orbitPositions(1, p, s.elapsed + dt)[0])
    advance(m, zero)
    assert.equal(r.last, element, weapon + '/' + id)
    assert.equal(r.activations, 1)
    assert.equal(e.rubyUntil, undefined)
    assert(c.effects.some(f => f.kind === element))
    assert.equal(c.specialCharge, 0)
    assert.equal(c.specialUses, 0)
  }
}
{
  const { add, r, c, s, p } = setup()
  const group = Array.from({ length: 96 }, (_, i) => add(20 + i * 12))
  group.forEach(e => prime(e, 0))
  trigger(r, group[0], 'fire', 0)
  trigger(r, group[1], 'fire', 0)
  const hits = new Set()
  for (let tick = 0; tick < 300; tick++) {
    s.elapsed = tick * dt
    resolveReactions(r, s, p, 10, c, i => { assert(!hits.has(i)); hits.add(i) })
    assert(r.pending.length <= 1)
  }
  assert.equal(r.activations, rules.resonance.fire.maxBursts)
  assert(hits.size > 5 && hits.size < group.length)
  assert.equal(r.pending.length, 0)
}
{
  const { add, r, c, s, p } = setup()
  const e = add(30)
  prime(e, 0)
  trigger(r, e, 'ice', rules.resonance.markTicks * dt)
  assert.equal(r.pending.length, 0)
  prime(e, 0)
  trigger(r, e, 'ice', 0)
  const aligned = add(110), gap = add(105, 31)
  const hits = []
  resolveReactions(r, s, p, 10, c, i => hits.push(s.enemies[i]))
  assert.deepEqual(hits, [aligned, e])
  assert(!hits.includes(gap))
}
{
  const { add, r, c, s, p } = setup()
  const e = add(35), boss = add(60, 0, 'golem')
  const before = e.x, bossX = boss.x
  prime(e, 0)
  trigger(r, e, 'physical', 0)
  resolveReactions(r, s, p, 10, c, () => {})
  assert.equal(e.x, before + rules.resonance.physical.push)
  assert.equal(boss.x, bossX)
}
{
  const { m, c, s, add, pick } = setup()
  const e = add(40)
  prime(e, 0)
  pick('runicShard')
  c.dropRandom = () => 0
  e.health = rules.classes.mage.damage * rules.skills.runicShard.damageScale + 1
  let rolls = 0
  c.critRandom = () => { rolls++; return 1 }
  advance(m, zero)
  assert.equal(s.enemies.length, 0)
  assert.equal(c.kills, 1)
  assert.equal(c.crystals.length, 1)
  assert.equal(rolls, 1)
  assert.equal(c.specialCharge, 0)
}
console.log('OK: 18 weapon/secondary pairs, 96 targets, bounded chain, expiry, shards, push, loot and no recursive damage.')
