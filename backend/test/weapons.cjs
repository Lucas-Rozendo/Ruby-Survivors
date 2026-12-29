const assert = require('node:assert/strict')
const rules = require('../build/rules.json')
const { createMatch, advance, choose } = require('../build/match.js')
const { drawUpgrades, emptyUpgradeRanks, equippedStats, matchStatus, updateCombat, xpForLevel } = require('../build/combat.js')
const { evolveWeapon, weaponStats } = require('../build/weapons.js')
const dt = 1 / rules.hz
const zero = { x: 0, y: 0 }

function arena(classId, weapon, acquired = []) {
  const match = createMatch(4, classId)
  const { combat, survival, position } = match
  survival.nextSpawn = Infinity
  combat.critRandom = () => 1
  for (const upgrade of acquired) {
    combat.offers = [upgrade]
    assert(choose(match, upgrade))
  }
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

const closeTo = (actual, expected) => assert(Math.abs(actual - expected) < 1e-9, actual + ' != ' + expected)
const paths = Object.keys(rules.weaponEvolution.paths)
for (const [classId, options] of Object.entries(rules.weaponsByClass)) for (const id of options) {
  for (const second of paths) for (const third of paths) {
    const m = createMatch(4, classId)
    const { combat, survival } = m
    survival.nextSpawn = Infinity
    const acquired = ['power', 'cast', 'range', 'vitality', 'regen', 'crit',
      ...(classId === 'mage' ? ['double', 'pierce'] : ['arc', 'boots'])]
    for (const upgrade of acquired) {
      combat.offers = [upgrade]
      assert(choose(m, upgrade))
    }
    survival.health -= 20
    const originalRanks = { ...combat.ranks }
    const startingHealth = survival.health
    const startingMaxHealth = combat.maxHealth
    const beforeSwitch = equippedStats(combat)
    const startingBase = weaponStats(combat.weapon, classId, emptyUpgradeRanks())
    closeTo(beforeSwitch.damage / startingBase.damage, 1.15)
    closeTo(beforeSwitch.range / startingBase.range, 1.18)
    closeTo(startingBase.interval / beforeSwitch.interval, 1.15)
    assert.equal(startingMaxHealth, rules.classes[classId].health + Math.round(rules.classes[classId].health * 0.15))

    for (const [level, choice] of [[10, id], [20, second], [30, third]]) {
      combat.level = level - 1
      combat.xp = xpForLevel(combat.level)
      advance(m, zero)
      assert.deepEqual(combat.offers, level === 10 ? options : paths)
      assert(!choose(m, level === 10 ? (classId === 'mage' ? 'sword' : 'staff') : id))
      const preview = weaponStats(evolveWeapon(combat.weapon, choice), classId, originalRanks)
      assert(choose(m, choice))
      assert.equal(combat.weapon.id, id)
      assert.equal(combat.weapon.tier, level / 10)
      assert.deepEqual(combat.ranks, originalRanks)
      assert.equal(combat.maxHealth, startingMaxHealth)
      assert.equal(survival.health, startingHealth)
      const inventory = matchStatus(combat, survival)
      assert.deepEqual(inventory.upgradeRanks, originalRanks)
      const equipped = equippedStats(combat)
      assert.deepEqual(weaponStats(inventory.weapon, classId, inventory.upgradeRanks), equipped)
      assert.deepEqual(equipped, preview)

      const base = weaponStats(combat.weapon, classId, emptyUpgradeRanks())
      closeTo(equipped.damage / base.damage, 1.15)
      const tempo = combat.weapon.paths.weaponTempo * rules.weaponEvolution.paths.weaponTempo.bonus
      closeTo(equipped.interval, base.interval * (1 + tempo) / (1.15 + tempo))
      closeTo(equipped.range / base.range, id === 'cataclysm' || id === 'ray' ? 1.23 : 1.18)
      closeTo(equipped.width - base.width, id === 'ray' || id === 'spear' ? 1 : 0)
      const reach = 1 + combat.weapon.paths.weaponReach * rules.weaponEvolution.paths.weaponReach.bonus
      closeTo(equipped.blast - base.blast, id === 'cataclysm' ? 2 * reach : 0)
      assert.equal(equipped.projectiles, id === 'staff' ? base.projectiles + 1 : 1)
      assert.equal(equipped.extraHits, id === 'staff' ? 1 : 0)
      if (id === 'staff' || id === 'sword') assert(equipped.damage > beforeSwitch.damage)
      const draws = new Set(Array.from({ length: 100 }, () => drawUpgrades(combat)).flat())
      for (const converted of Object.keys(rules.weapons[id].conversions)) {
        assert(draws.has(converted), 'converted improvement remains eligible: ' + converted)
      }
    }
    // Verify the permanent movement and healing bonuses still affect live ticks.
    const startX = m.position.x
    combat.healing = 0
    for (let i = 0; i < rules.hz; i++) advance(m, { x: 1, y: 0 })
    closeTo(m.position.x - startX, rules.arena.speed * (classId === 'mage' ? 1 : 1.15))
    assert.equal(survival.health - startingHealth, Math.floor(startingMaxHealth * rules.upgrades.regen.bonus))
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

const wideRay = arena('mage', 'ray', ['double', 'pierce', 'crit', 'critPower'])
wideRay.combat.critRandom = () => 0.08
const lateral = wideRay.target(40, 17)
const extended = wideRay.target(188, 0)
const outside = wideRay.target(40, 18)
wideRay.step(true)
const criticalDamage = equippedStats(wideRay.combat).damage * 1.75
closeTo(lateral.health, 500 - criticalDamage)
closeTo(extended.health, 500 - criticalDamage)
assert.equal(outside.health, 500)

const wideSpear = arena('knight', 'spear', ['arc'])
const spearEdge = wideSpear.target(70, 16)
const spearOutside = wideSpear.target(70, 17)
wideSpear.step(true)
for (let i = 0; i < Math.ceil(equippedStats(wideSpear.combat).windup / dt); i++) wideSpear.step()
assert(spearEdge.health < 500)
assert.equal(spearOutside.health, 500)

const wideBlast = arena('mage', 'cataclysm', ['double'])
wideBlast.target(94, 0)
const blastEdge = wideBlast.target(94, 36)
const blastOutside = wideBlast.target(94, 37)
wideBlast.step(true)
for (let i = 0; i < 45; i++) wideBlast.step()
assert(blastEdge.health < 500)
assert.equal(blastOutside.health, 500)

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
