const assert = require('node:assert/strict')
const rules = require('../build/rules.json')
const { createMatch, advance, choose, recordCommand, reproduce } = require('../build/match.js')
const { equippedStats } = require('../build/combat.js')
const { matchStatus, inventoryStats } = require('../build/matchStatus.js')
const { emptyEquipment, equipmentCatalog, equipmentIds, starterIds, validEquipment, echoDodge } = require('../build/equipment.js')
const { aimFromVector } = require('../build/aim.js')
const { criticalDamage } = require('../build/progression.js')
const { execFileSync } = require('node:child_process')
const path = require('node:path')
const zero = { x: 0, y: 0 }
const near = (a, b) => assert(Math.abs(a - b) < 1e-7, a + ' != ' + b)
const loadout = classId => ({ weapon: classId === 'mage' ? 'cinder-rod' : 'oath-blade',
  armor: 'slate-mail', boots: 'nightstep', ring1: 'ember-band', ring2: 'pale-eye',
  amulet: 'hollow-bell', relic: 'crimson-anchor' })
const controlled = (classId, equipment) => {
  const m = createMatch(151, classId, equipment)
  m.survival.nextSpawn = Infinity
  return m
}
const enemy = (m, dx, dy = 0) => ({ x: m.position.x + dx, y: m.position.y + dy,
  health: 1000, maxHealth: 1000, speed: 0, damage: 0, kind: 'slime', phase: 0, facing: 1, power: 1 })
const pick = (m, id) => {
  m.combat.offers = [id]
  assert(choose(m, id))
}
assert.equal(new Set(equipmentIds.map(id => equipmentCatalog[id].rarity)).size, 5)
assert.equal(starterIds.length, 8)
for (const classId of ['mage', 'knight']) {
  const gear = loadout(classId)
  assert(validEquipment(gear, classId))
  assert(!validEquipment({ ...gear, ring2: gear.ring1 }, classId))
  assert(!validEquipment({ ...gear, weapon: 'slate-mail' }, classId))
  const m = controlled(classId, gear), base = controlled(classId)
  const c = m.combat, s = m.survival
  assert(Object.isFrozen(c.equipment.slots))
  assert(Object.isFrozen(c.equipment.bonuses))
  gear.armor = null
  assert.equal(c.equipment.slots.armor, 'slate-mail')
  assert.equal(s.health, base.survival.health + 10)
  assert.equal(c.maxHealth, base.combat.maxHealth + 10)
  near(s.damageReduction, .04)
  const initialStats = equippedStats(c), baseStats = equippedStats(base.combat)
  near(initialStats.damage, baseStats.damage * (1 + (classId === 'mage' ? .08 : .10) + .06))
  near(initialStats.interval, baseStats.interval / 1.12)
  const stats = inventoryStats(matchStatus(c, s))
  near(stats.damage, initialStats.damage)
  near(stats.attacksPerSecond, 1 / initialStats.interval)
  near(stats.crit, .09)
  near(stats.speed, rules.arena.speed * 1.04)
  near(stats.reduction, .04)
  const x = m.position.x
  advance(m, { x: 1, y: 0 })
  near(m.position.x - x, stats.speed / rules.hz)
  // Incoming damage and subsequent armor/relic level choices stack, rather than replace the equipment.
  s.hostileShots.push({ ...m.position, vx: 0, vy: 0, life: 1, damage: 100 })
  advance(m, zero)
  assert.equal(s.health, c.maxHealth - 96)
  pick(m, 'armor')
  pick(m, 'ironSigil')
  near(s.damageReduction, .04 + rules.upgrades.armor.bonus + rules.skills.ironSigil.bonus)
  pick(m, 'vitality')
  assert(c.maxHealth > rules.classes[classId].health + 10)
  // The main attack remains manual and enhanced even after evolving.
  for (const weapon of rules.weaponsByClass[classId]) {
    const a = controlled(classId, loadout(classId)), b = controlled(classId)
    pick(a, weapon); pick(b, weapon)
    const actual = equippedStats(a.combat), original = equippedStats(b.combat)
    near(actual.damage, original.damage * (1 + (classId === 'mage' ? .08 : .10) + .06))
    near(actual.interval, original.interval / 1.12)
    a.combat.critRandom = () => .07 // critical only because of the equipped ring
    const e = enemy(a, 42)
    a.survival.enemies.push(e)
    advance(a, zero)
    assert.equal(e.health, 1000)
    advance(a, zero, 0, true)
    near(a.combat.cooldown, actual.interval)
    for (let i = 0; i < 50 && e.health === 1000; i++) advance(a, zero)
    assert(a.combat.criticalHits >= 1 && a.combat.criticalHits <= actual.projectiles)
    near(e.health, 1000 - actual.damage * criticalDamage(0) * a.combat.criticalHits)
  }
  // Legendary: three closest (including stable tie), refresh once per successful dodge.
  const d = controlled(classId, loadout(classId))
  const enemies = [enemy(d, 30, -16), enemy(d, 30, 16), enemy(d, 55), enemy(d, 65), enemy(d, 150)]
  d.survival.enemies.push(...enemies)
  advance(d, zero, 0, false, false, true)
  const marked = enemies.slice(0, 3)
  assert(marked.every(e => e.rubyUntil === rules.resonance.markTicks + 1))
  assert(enemies.slice(3).every(e => e.rubyUntil === undefined))
  assert(enemies.every(e => e.health === 1000))
  assert.equal(d.survival.dodge.cooldown, rules.combat.dodge[classId].cooldownTicks + echoDodge.extraCooldownTicks)
  assert.equal(d.combat.resonance.activations, 0)
  advance(d, zero, 0, false, false, true)
  assert(marked.every(e => e.rubyUntil === rules.resonance.markTicks + 1))
  pick(d, 'runicShard')
  advance(d, zero)
  assert.equal(d.combat.resonance.last, 'ice')
  assert.equal(d.combat.resonance.activations, 1)
  assert(d.combat.resonance.pending.length === 0)
  // No gear = original start, exact fixtures verified by determinism.cjs.
  const invalid = controlled(classId, { ...emptyEquipment(), weapon: 'unknown' })
  assert.deepEqual(invalid.combat.equipment.slots, emptyEquipment())
  // Complete natural game with equipped loadout, replay using its fixed snapshot.
  const run = createMatch(151, classId, loadout(classId))
  const replay = { ticks: 0, commands: [], choices: [] }
  let aim = 0
  while (!run.survival.ended) {
    const closest = run.survival.enemies.reduce((best, e) => !best
      || Math.hypot(e.x-run.position.x, e.y-run.position.y) < Math.hypot(best.x-run.position.x, best.y-run.position.y) ? e : best, null)
    if (closest) aim = aimFromVector(closest.x - run.position.x, closest.y - run.position.y, aim)
    const attack = { aim, firing: Boolean(closest), dodge: run.tick % 180 === 0, special: run.combat.specialCharge === rules.combat.specialCost }
    recordCommand(replay, run.tick + 1, zero, attack)
    advance(run, zero, aim, attack.firing, attack.special, attack.dodge)
    replay.ticks = run.tick
    while (run.combat.offers.length) {
      const id = run.combat.offers[0]
      assert(choose(run, id))
      replay.choices.push([run.tick, id])
    }
  }
  const result = reproduce(151, replay, classId, undefined, loadout(classId))
  assert.deepEqual(result, { classId, health: run.survival.health, seconds: Math.floor(run.survival.elapsed + 1e-8),
    kills: run.combat.kills, bosses: run.combat.bossesDefeated, level: run.combat.level, position: run.position })
  console.log(classId + ': ' + replay.ticks + ' equipped replay ticks.')
}
// The official worker accepts only seed/class/replay; injected equipment cannot boost ranking.
const sample = require('./fixtures-v16.json')[0]
const validated = JSON.parse(execFileSync(process.execPath, [path.join(__dirname, '../replay.cjs')], {
  input: JSON.stringify({ seed: sample.seed, replay: sample, classId: sample.result.classId, equipment: loadout(sample.result.classId) }),
  encoding: 'utf8',
}))
const { position: _, agilityTransitions: __, ...official } = validated
assert.deepEqual(official, sample.result)
console.log('OK: starter items, all 5 rarities, both classes, all 6 weapons, gear stats, legendary dodge, synergy and replay.')
