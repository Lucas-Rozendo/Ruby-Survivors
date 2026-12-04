const assert = require('node:assert/strict')
const rules = require('../build/rules.json')
const { createMatch, advance, choose } = require('../build/match.js')
const { drawUpgrades, equippedStats, updateCombat, xpForLevel } = require('../build/combat.js')
const { staffProjectiles } = require('../build/weapons.js')
const dt = 1 / rules.hz
const zero = { x: 0, y: 0 }

function arena(classId, weapon) {
  const match = createMatch(4, classId)
  const { combat, survival, position } = match
  survival.nextSpawn = Infinity
  combat.critRandom = () => 1
  combat.level = 9
  combat.xp = xpForLevel(9)
  advance(match, zero)
  assert.deepEqual(combat.offers, rules.weaponsByClass[classId])
  assert(!choose(match, classId === 'knight' ? 'staff' : 'sword'))
  assert(choose(match, weapon))
  assert.equal(combat.weapon.tier, 1)
  const target = (x, y) => {
    const enemy = { kind: 'slime', x: position.x + x, y: position.y + y, health: 500, maxHealth: 500,
      speed: 0, damage: 0, facing: 1, phase: 0, power: 1 }
    survival.enemies.push(enemy)
    return enemy
  }
  const step = (firing = false, aim = 0) => {
    survival.elapsed += dt
    updateCombat(combat, survival, position, dt, aim, firing)
  }
  return { match, combat, survival, target, step }
}

for (const [classId, options] of Object.entries(rules.weaponsByClass)) for (const id of options) {
  const { match, combat } = arena(classId, id)
  const initial = equippedStats(combat)
  combat.ranks.power = 2
  combat.ranks.double = 2
  combat.ranks.pierce = 1
  combat.ranks.arc = 1
  for (const [level, path] of [[20, 'weaponReach'], [30, 'weaponTempo']]) {
    combat.level = level - 1
    combat.xp = xpForLevel(level - 1)
    advance(match, zero)
    assert.deepEqual(combat.offers, ['weaponForce', 'weaponReach', 'weaponTempo'])
    assert(!choose(match, options.find(other => other !== id)))
    assert(choose(match, path))
  }
  assert.equal(combat.weapon.id, id)
  assert.equal(combat.weapon.tier, 3)
  assert.equal(combat.ranks.power, 2)
  assert.equal(combat.ranks.double, 2)
  assert.equal(combat.ranks.pierce, 1)
  assert.equal(combat.ranks.arc, 1)
  const final = equippedStats(combat)
  assert(final.range > initial.range && final.damage > initial.damage && final.interval < initial.interval)
  if (id === 'staff') assert.equal(staffProjectiles(combat.weapon, combat.ranks.double), 6)
  for (let i = 0; i < 50; i++) {
    assert(drawUpgrades(combat).every(item => !rules.weapons[id].excludedUpgrades.includes(item)))
  }
}

for (const id of ['sword','axe','spear']) {
  const { combat, survival, target, step } = arena('knight', id)
  const close = target(48, 0), long = target(100, 0), side = target(0, 60), back = target(-36, 0)
  const stats = equippedStats(combat)
  step(true)
  assert.equal(close.health, 500)
  for (let i = 0; i < Math.ceil(stats.windup / dt); i++) step(false, 32)
  assert.equal(close.health, 500 - stats.damage)
  assert.equal(long.health, id === 'spear' ? 500 - stats.damage : 500)
  assert.equal(side.health, id === 'axe' ? 500 - stats.damage : 500)
  assert.equal(back.health, 500)
  assert(survival.elapsed > 0 && combat.effects.some(fx => fx.kind === (id === 'spear' ? 'thrust' : 'slash')))
  step(true)
  assert.equal(close.health, 500 - stats.damage)
}

const staff = arena('mage', 'staff')
staff.combat.weapon.tier = 3
staff.combat.ranks.double = 2
staff.step(true)
assert.equal(staff.combat.shots.length, 6)
assert.equal(new Set(staff.combat.shots.map(shot => shot.vy)).size, 6)

const ray = arena('mage', 'ray')
const front = ray.target(40, 0), far = ray.target(141, 9), off = ray.target(76, 40), turn = ray.target(0, 88)
const rayDamage = equippedStats(ray.combat).damage
ray.step(true)
assert(Math.abs(front.health - (500 - rayDamage)) < 1e-9 && Math.abs(far.health - front.health) < 1e-9)
assert.equal(off.health, 500)
for (let i = 0; i < 6; i++) ray.step(true, 16)
assert.equal(turn.health, 500)
for (let i = 0; i < 30; i++) ray.step(false, 16)
assert.equal(turn.health, 500)
ray.step(true, 16)
assert.equal(turn.health, 500 - rayDamage)
assert.equal(ray.combat.shots.length, 0)

const cat = arena('mage', 'cataclysm')
const impact = cat.target(94, 0), splash = cat.target(99, 23), safe = cat.target(94, 40)
cat.step(true)
for (let i = 0; i < 45; i++) cat.step()
assert.equal(impact.health, 500 - equippedStats(cat.combat).damage)
assert.equal(splash.health, impact.health)
assert.equal(safe.health, 500)
const miss = arena('mage', 'cataclysm')
miss.step(true)
let burst
for (let i = 0; i < 60 && !burst; i++) {
  miss.step()
  burst = miss.combat.effects.find(fx => fx.kind === 'explosion')
}
assert(burst && Math.abs(burst.x - miss.match.position.x - equippedStats(miss.combat).range) < 1e-6)

for (const weapon of ['staff', 'cataclysm']) {
  const caster = arena('mage', weapon)
  caster.step(true, 16)
  const shot = caster.combat.shots.reduce((best, item) => Math.abs(item.muzzle.x) < Math.abs(best.muzzle.x) ? item : best)
  const { weaponGrip, weaponTip } = require('../build/weapons.js')
  assert.equal(shot.muzzle.y, weaponGrip.forward + weaponTip[weapon] - weaponGrip.height)
}

for (const [classId, weapon] of [['mage', 'cataclysm'], ['knight', 'axe']]) {
  const pact = arena(classId, weapon)
  pact.combat.ranks.leech = rules.upgrades.leech.max
  const amount = pact.combat.maxHealth * rules.upgrades.leech.max * rules.upgrades.leech.bonus
  pact.survival.health = 50
  const durable = pact.target(34, 0)
  pact.step(true)
  while (durable.health === 500) pact.step()
  assert.equal(pact.survival.health, 50, 'dano sem abate não cura')

  function defeatGroup() {
    pact.survival.enemies.length = 0
    for (let i = 0; i < 10; i++) pact.target(35 + i, 0).health = 1
    pact.combat.cooldown = 0
    pact.step(true)
    for (let i = 0; i < 20; i++) pact.step()
    assert.equal(pact.survival.enemies.length, 0)
  }
  defeatGroup()
  assert.equal(pact.survival.health, 50 + Math.floor(amount))
  defeatGroup()
  assert.equal(pact.survival.health, 50 + Math.floor(amount), 'outra horda no mesmo segundo não cura')
  for (let i = 0; i < rules.hz; i++) pact.step()
  defeatGroup()
  assert.equal(pact.survival.health, 50 + Math.floor(amount * 2), 'o pacto volta após o intervalo')
}
console.log('OK: seis armas, três marcos, efeitos e limites de alcance, abertura, cadência e projéteis.')
