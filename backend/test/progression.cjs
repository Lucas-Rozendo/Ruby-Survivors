const assert = require('node:assert/strict')
const { createMatch, advance, choose } = require('../build/match.js')
const { drawUpgrades, xpForLevel, attackPeriod, updateCombat } = require('../build/combat.js')
const { classes, combat, progression, survival: config, upgrades, hz } = require('../build/rules.json')
const zero = { x: 0, y: 0 }
const dt = 1 / hz

const xp = Array.from({ length: config.maxLevel }, (_, i) => xpForLevel(i + 1))
assert.equal(xp[0], 3)
assert(xp.every((value, i) => i === 0 || value > xp[i - 1]))
assert(xp.at(-1) > config.maxLevel + 2)
assert.equal(progression.commonDropChance, 0.6)
for (const id of ['mage', 'knight']) for (let seed = 0; seed < 64; seed++) {
  const { combat: c } = createMatch(seed, id)
  for (const key of Object.keys(upgrades)) c.ranks[key] = key === 'boots' || key === 'magnet' ? 0 : upgrades[key].max
  const draw = drawUpgrades(c)
  assert.equal(new Set(draw).size, 3)
  assert(draw.slice(0, 2).every(key => key === 'boots' || key === 'magnet'))
  assert(['mend', 'surge', 'ward'].includes(draw[2]))
  c.ranks.boots = upgrades.boots.max
  c.ranks.magnet = upgrades.magnet.max
  assert.deepEqual(drawUpgrades(c).sort(), ['mend', 'surge', 'ward'])
  assert.deepEqual(drawUpgrades(createMatch(seed, id).combat), drawUpgrades(createMatch(seed, id).combat))
  assert(drawUpgrades(createMatch(seed, id).combat).every(key => !classes[id].excludedUpgrades.includes(key)))
}

const m = createMatch(8, 'knight')
m.survival.nextSpawn = Infinity
m.combat.xp = xpForLevel(1) + xpForLevel(2)
advance(m, zero)
assert.equal(m.combat.level, 2)
assert.equal(m.combat.offers.length, 3)
assert(choose(m, m.combat.offers[0]))
assert.equal(m.combat.level, 3)
assert.equal(m.combat.offers.length, 3)
assert(choose(m, m.combat.offers[0]))
assert.equal(m.combat.offers.length, 0)
assert.equal(m.tick, 1)

function arena(classId = 'mage') {
  const m = createMatch(9, classId)
  m.survival.nextSpawn = Infinity
  m.combat.critRandom = () => 1
  const target = (x, y, health = 1, kind = 'slime', damage = 0) => {
    const e = { x: m.position.x + x, y: m.position.y + y, kind, health, maxHealth: health,
      damage, speed: 0, power: 1, phase: 0, facing: 1 }
    m.survival.enemies.push(e)
    return e
  }
  const pick = key => { m.combat.offers = [key]; assert(choose(m, key)) }
  return { m, c: m.combat, s: m.survival, target, pick }
}
const reserves = arena('knight')
reserves.pick('mend')
assert.equal(reserves.s.healReserve, 28)
reserves.pick('ward')
reserves.target(1, 0, 100, 'slime', 20)
advance(reserves.m, zero)
assert.equal(reserves.s.health, 140)
assert.equal(reserves.s.wards, 0)
reserves.s.immunity = 0
advance(reserves.m, zero)
assert.equal(reserves.s.health, 140)
assert.equal(reserves.s.healReserve, 8)
reserves.c.specialCharge = combat.specialCost
reserves.pick('surge')
assert.equal(reserves.c.energyReserve, 5)
advance(reserves.m, zero, 0, false, true)
assert.equal(reserves.c.specialCharge, 5)
assert.equal(reserves.c.energyReserve, 0)

const sustain = arena('knight')
sustain.pick('vitality')
assert.equal(sustain.c.maxHealth, 161)
sustain.s.health = 100
sustain.pick('regen')
sustain.pick('armor')
sustain.target(0, 0, 100, 'slime', 30)
advance(sustain.m, zero)
assert.equal(sustain.s.health, 72)
sustain.s.enemies.length = 0
for (let i = 0; i < hz; i++) advance(sustain.m, zero)
assert.equal(sustain.s.health, 73)

const mage = arena()
mage.c.dropRandom = () => 0.9
mage.c.critRandom = () => 0.08
mage.c.ranks.crit = mage.c.ranks.critPower = mage.c.ranks.pierce = mage.c.ranks.leech = mage.c.ranks.energy = 1
mage.s.health = 20
const first = mage.target(20, 0, 30)
const elite = mage.target(41, 0, 30, 'elite')
const third = mage.target(62, 0, 30)
updateCombat(mage.c, mage.s, mage.m.position, 0.2, 0, true)
assert(first.health <= 0 && elite.health <= 0 && third.health === 30)
assert.equal(mage.c.kills, 2)
assert.equal(mage.c.specialCharge, 4.8)
assert.equal(mage.s.health, 24)
assert.deepEqual(mage.c.crystals.map(drop => drop.xp), [progression.eliteXp])
assert(mage.c.effects.filter(fx => fx.kind === 'kill').every(fx => fx.critical))
assert.equal(attackPeriod(1) * (1 + upgrades.cast.bonus), classes.mage.attackInterval)

const knight = arena('knight')
knight.c.ranks.arc = 1
const side = knight.target(15, 48, 100)
advance(knight.m, zero, 0, true)
for (let i = 0; i < Math.ceil(classes.knight.windup * hz); i++) advance(knight.m, zero)
assert.equal(side.health, 100 - classes.knight.damage)
console.log('OK: curva de XP, drops, sorteio, limites, classes, níveis consecutivos, reservas e efeitos.')
