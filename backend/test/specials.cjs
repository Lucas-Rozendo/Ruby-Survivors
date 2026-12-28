const assert = require('node:assert/strict')
const { createMatch } = require('../build/match.js')
const { updateCombat } = require('../build/combat.js')
const rules = require('../build/rules.json')
const dt = 1 / rules.hz
function arena(classId) {
  const { combat, survival, position } = createMatch(11, classId)
  combat.critRandom = () => 1
  combat.dropRandom = () => 1
  combat.specialCharge = rules.combat.specialCost
  const spawn = (x, y, health, kind = 'guardian') => {
    const enemy = { x: position.x + x, y: position.y + y, health, maxHealth: health,
      kind, damage: 0, speed: 0, phase: 0, facing: 1, power: 1 }
    survival.enemies.push(enemy)
    return enemy
  }
  const step = (special = false) => {
    survival.elapsed += dt
    updateCombat(combat, survival, position, dt, 0, false, special)
  }
  return { combat, survival, position, spawn, step }
}

const mage = arena('mage')
const mageRule = rules.classes.mage
const target = mage.spawn(108, 0, 500)
const far = mage.spawn(290, 0, 70)
const outside = mage.spawn(340, 0, 100)
mage.step(true)
assert.equal(mage.combat.shots.length, mageRule.specialShots)
// Keep one ray to prove that the target is hit once and the same ray continues through it.
mage.combat.shots.splice(1)
for (let i = 0; i < 80; i++) mage.step(true)
assert.equal(target.health, 500 - mageRule.specialDamage)
assert.equal(far.health, 70 - mageRule.specialDamage)
assert.equal(outside.health, 100)
assert.equal(mage.combat.shots.length, 0)
assert.equal(mage.combat.specialUses, 1)

function horde(classId) {
  const a = arena(classId)
  a.combat.ranks.power = 6
  const { elite, golem, guardian } = rules.enemies
  const eliteEnemy = a.spawn(0, 0, Math.round(elite.health * 1.53), 'elite')
  const boss = a.spawn(0, 0, golem.health, 'golem')
  for (let ring = 0; ring < 4; ring++) {
    for (let j = 0; j < 23; j++) {
      const angle = 2 * Math.PI * j / 23
      const radius = 31 + ring * 22
      a.spawn(Math.cos(angle) * radius, Math.sin(angle) * radius, Math.round(guardian.health * 1.53))
    }
  }
  a.step(true)
  for (let i = 0; i < 80; i++) a.step(true)
  assert(a.combat.kills >= 85)
  assert(eliteEnemy.health > 0 && eliteEnemy.health < eliteEnemy.maxHealth)
  assert(boss.health > boss.maxHealth * .70 && boss.health < boss.maxHealth)
  assert.equal(a.combat.specialCharge, 0)
  assert.equal(a.combat.specialUses, 1)
  assert.equal(a.combat.shots.length, 0)
  assert(a.combat.effects.length <= 64)
  console.log(classId + ': ' + a.combat.kills + '/92 comuns eliminados; elite e chefe sobrevivem.')
}
horde('mage')
horde('knight')

const knight = arena('knight')
const knightRule = rules.classes.knight
const common = knight.spawn(85, 0, 500)
const elite = knight.spawn(95, 0, 500, 'elite')
const boss = knight.spawn(101, 0, 780, 'golem')
const safe = knight.spawn(knightRule.specialRange + 1, 0, 500)
const start = common.x
const fixed = [elite.x, boss.x]
const pulses = new Set()
for (let i = 0; i < 36; i++) {
  knight.step(i === 0)
  for (const effect of knight.combat.effects) if (effect.kind === 'whirlwind') pulses.add(effect.pulse)
  if (i === 0) assert.equal(common.health, 500 - knightRule.specialDamage)
}
assert.deepEqual([...pulses], [0, 1, 2])
assert.equal(common.x, start + 3 * knightRule.specialPush)
assert.equal(common.health, 500 - 3 * knightRule.specialDamage)
assert.deepEqual([elite.x, boss.x], fixed)
assert.equal(safe.health, 500)
assert.equal(knight.combat.specialCharge, 0)
console.log('OK: perfuração sem repetição por raio, alcance, três pulsos, repulsão e carga.')
