const assert = require('node:assert/strict')
const { createMatch, advance, cameraView } = require('../build/match.js')
const { aimFromVector, aimFromPointer } = require('../build/aim.js')
const { updateCombat, attackPeriod } = require('../build/combat.js')
const { combat, classes, hz, arena } = require('../build/rules.json')
const mage = classes.mage

const origin = { x: arena.startX, y: arena.startY }
const view = cameraView(origin.x, origin.y, 233, 283)
const screen = { x: origin.x - view.x, y: origin.y - view.y }
const rect = { left: 58, top: 21, width: 466, height: 566 }
assert.equal(aimFromPointer({ x: 58 + screen.x * 2, y: 21 + (screen.y - 24) * 2 },
  rect, screen, view.width, view.height, 7), combat.aimSteps * 3 / 4)
assert.equal(aimFromVector(1, 1, 0), combat.aimSteps / 8)
assert.equal(aimFromVector(0, 0, 21), 21)

function setup() {
  const m = createMatch(123)
  m.combat.critRandom = () => 1
  m.survival.nextSpawn = Infinity
  const enemy = (dx, dy) => {
    const target = { x: origin.x + dx, y: origin.y + dy, kind: 'slime', health: 60, maxHealth: 60,
      damage: 5, speed: 0, power: 1, phase: 0, facing: 1 }
    m.survival.enemies.push(target)
    return target
  }
  return { ...m, enemy, tickCombat: (aim, firing, dt = 1 / hz) =>
    updateCombat(m.combat, m.survival, origin, dt, aim, firing) }
}

const idle = setup()
idle.enemy(80, 0)
for (let i = 0; i < hz; i++) idle.tickCombat(0, false)
assert.equal(idle.combat.shots.length, 0)
assert.equal(idle.survival.enemies[0].health, 60)

const aimed = setup()
const wrongSide = aimed.enemy(-28, 0)
const far = aimed.enemy(55, 0)
const first = aimed.enemy(32, 0)
aimed.tickCombat(0, true, 0.2)
assert.equal(wrongSide.health, 60)
assert.equal(first.health, 60 - mage.damage)
assert.equal(far.health, 60)
assert.equal(aimed.combat.cooldown, attackPeriod(0))
for (let i = 0; i < 10; i++) aimed.tickCombat(0, true)
assert.equal(first.health, 60 - mage.damage)
for (let i = 0; i < hz; i++) aimed.tickCombat(0, true)
assert(first.health < 60 - mage.damage)

for (const rank of [0, 1]) {
  const m = setup()
  m.combat.ranks.range = rank
  const victim = m.enemy(mage.range + 20, 0)
  m.tickCombat(0, true)
  assert.equal(m.combat.shots[0].vx, combat.shotSpeed)
  assert.equal(m.combat.shots[0].damage, mage.damage)
  for (let i = 0; i < hz; i++) m.tickCombat(0, false)
  assert.equal(victim.health, rank ? 60 - mage.damage : 60)
  assert.equal(m.combat.shots.length, 0)
}
const rapid = setup()
rapid.combat.ranks.cast = 1
rapid.combat.ranks.power = 1
rapid.tickCombat(0, true)
assert(rapid.combat.cooldown < attackPeriod(0))
assert(rapid.combat.shots[0].damage > mage.damage)
const movement = createMatch(321)
advance(movement, {x: -1, y: 0}, combat.aimSteps / 4, true)
assert(movement.position.x < origin.x && movement.combat.shots[0].vy > 0)
console.log('OK: mira, câmera, combate manual, primeiro impacto, cooldown e alcance.')
