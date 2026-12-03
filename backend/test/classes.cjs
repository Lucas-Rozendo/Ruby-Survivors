const assert = require('node:assert/strict')
const { createMatch, advance } = require('../build/match.js')
const { classes, combat, hz } = require('../build/rules.json')

function setup(classId) {
  const m = createMatch(44, classId)
  m.combat.critRandom = () => 1
  m.survival.nextSpawn = Infinity
  const idle = (ticks, special = false) => {
    for (let i = 0; i < ticks; i++) advance(m, { x: 0, y: 0 }, 0, false, special)
  }
  const target = (x, y, health = 100, kind = 'slime') => {
    const enemy = { x: m.position.x + x, y: m.position.y + y, kind, health, maxHealth: health,
      damage: 0, speed: 0, power: 1, phase: 0, facing: 1 }
    m.survival.enemies.push(enemy)
    return enemy
  }
  return { m, c: m.combat, idle, target }
}

assert(classes.knight.health > classes.mage.health && classes.knight.range < classes.mage.range)
const melee = setup('knight')
assert.equal(melee.m.survival.health, classes.knight.health)
const northEast = melee.target(44, -21)
const southEast = melee.target(44, 21)
const outsideArc = melee.target(-32, 0)
const outsideRange = melee.target(classes.knight.range + 10, 0)
advance(melee.m, { x: 0, y: 0 }, 0, true)
assert(melee.c.swing && !melee.c.swing.struck)
assert.equal(northEast.health, 100)
for (let i = 0; i < Math.ceil(classes.knight.windup * hz); i++) {
  advance(melee.m, { x: 0, y: 0 }, combat.aimSteps / 2, false)
}
assert.equal(northEast.health, 100 - classes.knight.damage)
assert.equal(southEast.health, 100 - classes.knight.damage)
assert.equal(outsideArc.health, 100)
assert.equal(outsideRange.health, 100)
assert(melee.c.swing.struck)
assert.equal(melee.c.effects.find(fx => fx.kind === 'slash').radius, classes.knight.range)
melee.idle(hz)
assert.equal(melee.c.swing, null)
assert.equal(melee.c.shots.length, 0)

const energy = setup('knight')
energy.idle(1, true)
assert.equal(energy.c.specialUses, 0)
energy.target(32, -18, 1, 'slime')
energy.target(32, 17, 1, 'elite')
energy.target(51, 0, 1, 'miniboss')
advance(energy.m, { x: 0, y: 0 }, 0, true)
energy.idle(Math.ceil(classes.knight.windup * hz))
assert.equal(energy.c.specialCharge, 1 + combat.eliteEnergy + combat.bossEnergy)
assert.equal(energy.c.kills, 3)
energy.c.specialCharge = combat.specialCost
const behind = energy.target(-80, 0, 1)
const safe = energy.target(classes.knight.specialRange + 20, 0)
energy.idle(1, true)
assert(behind.health <= 0)
assert.equal(safe.health, 100)
assert.equal(energy.c.specialUses, 1)
assert.equal(energy.c.specialCharge, 0)
assert(energy.c.effects.some(fx => fx.kind === 'whirlwind' && fx.radius === classes.knight.specialRings[0]))
energy.idle(1, true)
assert.equal(energy.c.specialUses, 1)

const caster = setup('mage')
assert.equal(caster.m.survival.health, classes.mage.health)
const closeBoss = caster.target(18, 0, 780, 'golem')
const rear = caster.target(-65, 0)
const safeDistance = caster.target(0, classes.mage.specialRange + 24)
caster.c.specialCharge = combat.specialCost
caster.idle(1, true)
assert.equal(caster.c.specialUses, 1)
assert(caster.c.shots.length >= classes.mage.specialShots - 1)
assert(caster.c.effects.some(fx => fx.kind === 'storm'))
caster.idle(hz)
assert(closeBoss.health < 780 && closeBoss.health > 670)
assert.equal(rear.health, 100 - classes.mage.specialDamage)
assert.equal(safeDistance.health, 100)
assert.equal(caster.c.specialCharge, 0)

for (let seed = 0; seed < 60; seed++) {
  const m = createMatch(seed, 'knight')
  m.survival.nextSpawn = Infinity
  m.combat.xp = 3
  advance(m, { x: 0, y: 0 })
  assert(m.combat.offers.length === 3 && !m.combat.offers.includes('double'))
}
console.log('OK: classes, preparação, arco, recuperação, energia, Ruby Storm, Crimson Whirlwind e upgrades.')
