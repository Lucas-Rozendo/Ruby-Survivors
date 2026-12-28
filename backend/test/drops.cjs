const assert = require('node:assert/strict')
const { createMatch, advance } = require('../build/match.js')
const { matchStatus } = require('../build/combat.js')
const { createRandom } = require('../build/survival.js')
const { crystalRules, rareDrops, rollRareCrystal } = require('../build/rareDrops.js')
const { arena, combat, hz, progression, survival } = require('../build/rules.json')

const zero = { x: 0, y: 0 }
const right = { x: 1, y: 0 }
const closeTo = (actual, expected) => assert(Math.abs(actual - expected) < 1e-9, actual + ' != ' + expected)
function controlledArena() {
  const m = createMatch(10)
  m.survival.nextSpawn = Infinity
  m.combat.critRandom = () => 1
  m.combat.dropRandom = () => 1
  m.combat.healthDropRandom = () => 1
  m.combat.rareDropRandom = () => 1
  m.combat.weapon.id = 'ray'
  return m
}
function enemy(m, { x = 60, y = 0, health = 1, kind = 'slime', damage = 0 } = {}) {
  const target = { x: m.position.x + x, y: m.position.y + y, health, maxHealth: health,
    speed: 0, damage, kind, facing: 1, phase: 0, power: 1 }
  m.survival.enemies.push(target)
  return target
}
function place(m, kind, x = m.position.x, expires = m.survival.elapsed + rareDrops.lifetime) {
  m.combat.rareDrops.push({ x, y: m.position.y, kind, expires })
}
function fire(m) {
  m.combat.cooldown = 0
  advance(m, zero, 0, true)
}

assert.equal(progression.healthDrop.chance, 0.04)
assert.deepEqual([0, .005, .010, .014, .019].map(rollRareCrystal), ['fury', 'agility', 'protection', 'energy', undefined])
const random = createRandom(1234)
const counts = { fury: 0, agility: 0, protection: 0, energy: 0 }
for (let i = 0; i < 100_000; i++) {
  const kind = rollRareCrystal(random())
  if (kind) counts[kind]++
}
for (const [kind, count] of Object.entries(counts)) {
  const mean = 100_000 * crystalRules[kind].chance
  assert(Math.abs(count - mean) < 4 * Math.sqrt(mean))
}

const loot = controlledArena()
loot.combat.rareDropRandom = () => 0
loot.combat.healthDropRandom = () => 0
for (const kind of ['golem', 'miniboss']) {
  enemy(loot, { kind })
  fire(loot)
}
assert.equal(loot.combat.rareDrops.length, 0)
assert.equal(loot.combat.healthDrops.length, 0)
for (const kind of ['slime', 'elite', 'bat']) {
  enemy(loot, { kind })
  fire(loot)
}
assert.equal(loot.combat.rareDrops.length, rareDrops.limit)
assert.equal(loot.combat.healthDrops.length, progression.healthDrop.limit)

const fury = controlledArena()
place(fury, 'fury', fury.position.x + 17)
advance(fury, zero)
assert.equal(fury.combat.rareDrops.length, 1)
advance(fury, right)
assert.equal(fury.combat.rareDrops.length, 0)
assert.equal(matchStatus(fury.combat, fury.survival).buffs.fury, 15)
const firstExpiry = fury.survival.buffs.fury
for (let i = 0; i < 3 * hz; i++) advance(fury, zero)
assert.equal(matchStatus(fury.combat, fury.survival).buffs.fury, 12)
place(fury, 'fury')
advance(fury, zero)
closeTo(fury.survival.buffs.fury - firstExpiry, 3 + 1 / hz)
const target = enemy(fury, { health: 1000 })
fire(fury)
assert.equal(target.health, 1000 - 8 * 1.5)
for (let i = 1; i < 15 * hz; i++) advance(fury, zero)
assert.equal(matchStatus(fury.combat, fury.survival).buffs.fury, 0)
fire(fury)
assert.equal(target.health, 1000 - 8 * 1.5 - 8)

const agile = controlledArena()
agile.combat.ranks.boots = 1
const baseStep = arena.speed * (1 + arena.bootsBonus) / hz
place(agile, 'agility')
advance(agile, zero)
const startX = agile.position.x
advance(agile, right)
closeTo(agile.position.x - startX, baseStep * 1.30)
agile.combat.cooldown = 0.2
advance(agile, zero)
closeTo(agile.combat.cooldown, 0.2 - (1.30 / hz))
for (let i = 2; i < 15 * hz - 1; i++) advance(agile, zero)
const expiredX = agile.position.x
advance(agile, right)
closeTo(agile.position.x - expiredX, baseStep)
assert.equal(matchStatus(agile.combat, agile.survival).buffs.agility, 0)

const shield = controlledArena()
shield.survival.damageReduction = 0.18
place(shield, 'protection')
place(shield, 'fury')
advance(shield, zero)
const attacker = enemy(shield, { x: 0, health: 100, damage: 30 })
advance(shield, zero)
assert.equal(shield.survival.health, 88)
shield.survival.enemies.length = 0
for (let i = 1; i < 10 * hz - 1; i++) advance(shield, zero)
shield.survival.enemies.push(attacker)
advance(shield, zero)
assert.equal(shield.survival.health, 63)
assert.deepEqual(matchStatus(shield.combat, shield.survival).buffs, { fury: 5, agility: 0, protection: 0 })

const energy = controlledArena()
place(energy, 'energy')
advance(energy, zero)
assert.equal(energy.combat.specialCharge, combat.specialCost * 0.4)
energy.combat.specialCharge = combat.specialCost
place(energy, 'energy')
advance(energy, zero)
assert.equal(energy.combat.rareDrops.length, 1)
energy.combat.specialCharge = combat.specialCost - 1
advance(energy, zero)
assert.equal(energy.combat.specialCharge, combat.specialCost)
assert.equal(energy.combat.energyReserve, 0)
assert.equal(energy.combat.rareDrops.length, 0)
place(energy, 'energy', energy.position.x, energy.survival.elapsed + 1 / hz)
energy.combat.specialCharge = 0
advance(energy, zero)
assert.equal(energy.combat.specialCharge, 0)
assert.equal(energy.combat.rareDrops.length, 0)
assert.equal(survival.duration, 480)
console.log('OK: drops raros, cura intacta, coleta, duracao, renovacao, efeitos e expiracao.')
