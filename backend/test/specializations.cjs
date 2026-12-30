const assert = require('node:assert/strict')
const { createMatch, advance, choose, recordCommand, reproduce } = require('../build/match.js')
const { equippedStats, matchStatus } = require('../build/combat.js')
const { inventoryStats } = require('../build/matchStatus.js')
const { specializationChoices, specializationModifiers, specializationLevel } = require('../build/specializations.js')
const { offerLevel, xpForLevel, armorReduction } = require('../build/progression.js')
const { startingWeapon, weaponOffers } = require('../build/weapons.js')
const { prime } = require('../build/resonance.js')
const { aimFromVector } = require('../build/aim.js')
const rules = require('../build/rules.json')
const { hz, combat, arena } = rules
const { classes } = require('../build/classes.js')
const zero = { x: 0, y: 0 }
const close = (actual, expected) => assert(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`)

function select(classId, id) {
  const m = createMatch(161, classId, undefined, true, true)
  const c = m.combat, s = m.survival
  s.nextSpawn = Infinity
  c.critRandom = () => 1
  c.level = specializationLevel - 1
  c.xp = xpForLevel(c.level)
  offerLevel(c, m.position)
  assert.deepEqual(c.offers, specializationChoices[classId])
  assert(!choose(m, specializationChoices[classId === 'mage' ? 'knight' : 'mage'][0]))
  assert(choose(m, id))
  assert(!choose(m, id))
  assert.equal(c.specialization, id)
  assert.equal(c.offers.length, 0)
  return m
}

for (const classId of ['mage', 'knight']) {
  const ids = specializationChoices[classId]
  const legacy = createMatch(161, classId)
  legacy.combat.level = specializationLevel - 1
  legacy.combat.xp = xpForLevel(legacy.combat.level)
  offerLevel(legacy.combat, legacy.position)
  assert(legacy.combat.offers.every(id => !ids.includes(id)))
  assert(!choose(legacy, ids[0]))
  assert.equal(matchStatus(legacy.combat, legacy.survival).specialization, undefined)
  for (const id of ids) {
    const m = select(classId, id), c = m.combat, s = m.survival
    const spec = specializationModifiers(id)
    assert.equal(c.maxHealth, classes[classId].health + spec.health)
    assert.equal(s.health, c.maxHealth)
    assert.equal(matchStatus(c, s).specialization, id)
    assert.equal(s.damageReduction, spec.armor)
    // Every specialization preserves all three weapon evolutions and their modifiers.
    for (const weaponId of weaponOffers(classId, 10)) {
      c.weapon = { ...startingWeapon(classId), id: weaponId, tier: 1 }
      const base = equippedStats({ ...c, specialization: null })
      const stats = equippedStats(c)
      close(stats.damage, base.damage * spec.damage)
      close(stats.range, base.range * spec.range)
      close(stats.interval, base.interval / spec.cadence)
      close(stats.windup, base.windup * spec.windup)
      const shown = inventoryStats(matchStatus(c, s))
      close(shown.damage, stats.damage)
      close(shown.range, stats.range)
      close(shown.reduction, spec.armor)
    }
    c.offers = ['armor']
    assert(choose(m, 'armor'))
    close(s.damageReduction, armorReduction(1) + spec.armor)
    c.level = 9
    c.xp = xpForLevel(9)
    offerLevel(c, m.position)
    assert.deepEqual(c.offers, weaponOffers(classId, 10))
    assert(choose(m, c.offers[1]))
    assert.equal(c.specialization, id)
    const p = m.position
    advance(m, { x: 1, y: 0 }, 0, false, false, true)
    close(m.position.x - p.x, combat.dodge[classId].speed * spec.dodgeSpeed / hz)
    assert.equal(s.dodge.cooldown, combat.dodge[classId].cooldownTicks + spec.dodgeCooldown)
    const target = { x: m.position.x + 30, y: m.position.y, kind: 'slime', speed: 0,
      health: 10000, maxHealth: 10000, damage: 0, power: 1, phase: 0, facing: 1 }
    s.enemies.push(target)
    prime(target, s.elapsed)
    c.specialCharge = combat.specialCost
    advance(m, zero, 0, false, true)
    assert.equal(c.specialUses, 1)
    assert.equal(c.specialCharge, 0)
    if (classId === 'mage') {
      assert(c.shots.every(shot => !shot.burst || shot.stormSpecialization === id))
      assert(c.shots.some(shot => shot.burst && shot.damage === classes.mage.specialDamage * spec.specialDamage))
      for (let i = 0; i < 12; i++) advance(m, zero)
      assert.equal(c.resonance.activations, spec.element ? 1 : 0)
      if (spec.element) {
        assert.equal(c.resonance.last, spec.element)
        close(c.effects.find(fx => fx.kind === spec.element).radius, rules.resonance[spec.element].radius * spec.reactionRange)
        assert.equal(target.rubyUntil, undefined)
      }
    } else {
      assert.equal(c.whirlwind.power, classes.knight.specialDamage * spec.specialDamage)
      close(c.whirlwind.pulseInterval, classes.knight.specialPulseInterval * spec.pulseInterval)
      assert.equal(s.wards, spec.ward ? 1 : 0)
    }
  }
}
// Fixed-seed, unmodified adventures. Record actual movement, aim and choices,
// then replay to natural death or time limit, including persistent loot RNG.
function run(classId, id, seed) {
  const m = createMatch(seed, classId, undefined, true, true)
  const replay = { ticks: 0, commands: [], choices: [] }
  const priority = ['regen', 'leech', 'armor', 'rubyHeart', 'ironSigil', 'power', 'ashSeal', 'runicShard',
    'vitality', 'cast', 'magnet', 'orbit', 'specialAttunement', 'boots', 'crit', 'range']
  while (!m.survival.ended) {
    const p = m.position, c = m.combat, s = m.survival
    let enemy, distance = Infinity, crystal, lootDistance = Infinity, dangerX = 0, dangerY = 0
    for (const e of s.enemies) {
      const d = Math.hypot(e.x - p.x, e.y - p.y)
      if (d < distance) { distance = d; enemy = e }
      if (d > 0 && d < 100) { dangerX += (p.x - e.x) * (100 - d) / d; dangerY += (p.y - e.y) * (100 - d) / d }
    }
    for (const xp of c.crystals) {
      const d = Math.hypot(xp.x - p.x, xp.y - p.y)
      if (d < lootDistance) { lootDistance = d; crystal = xp }
    }
    if (s.health < c.maxHealth * .8) for (const drop of c.healthDrops) {
      const d = Math.hypot(drop.x - p.x, drop.y - p.y)
      if (d < 110) { crystal = drop; lootDistance = d; break }
    }
    const safe = classId === 'archer' ? 80 : (classId === 'mage' || classId === 'necromancer') ? 65 : 44
    const target = distance < safe ? null : crystal && lootDistance < 155 ? crystal : enemy
    let dx = target ? target.x - p.x : enemy ? p.x - enemy.x : arena.startX - p.x
    let dy = target ? target.y - p.y : enemy ? p.y - enemy.y : arena.startY - p.y
    if (distance < safe + 4) { dx += dangerX * 2; dy += dangerY * 2 }
    if (p.x < arena.minX + 65) dx += 65
    if (p.x > arena.maxX - 65) dx -= 65
    if (p.y < arena.minY + 65) dy += 65
    if (p.y > arena.maxY - 65) dy -= 65
    const input = { x: Math.abs(dx) > 5 ? Math.sign(dx) : 0, y: Math.abs(dy) > 5 ? Math.sign(dy) : 0 }
    const aim = enemy ? aimFromVector(enemy.x - p.x, enemy.y - p.y, 0) : 0
    const firing = Boolean(enemy)
    const special = c.specialCharge === combat.specialCost && distance < (classId === 'archer' ? 220 : classId === 'necromancer' ? 175 : 100) && !c.whirlwind && s.elapsed >= c.lastSpecialAt + classes[classId].specialLock
    const dodge = distance < 27 && s.dodge.cooldown <= 1
    recordCommand(replay, m.tick + 1, input, { aim, firing, special, dodge })
    advance(m, input, aim, firing, special, dodge)
    replay.ticks = m.tick
    while (c.offers.length) {
      const pick = c.offers.includes(id) ? id : priority.find(key => c.offers.includes(key)) ?? c.offers[0]
      assert(choose(m, pick))
      replay.choices.push([m.tick, pick])
    }
  }
  assert.equal(m.combat.specialization, id, `${classId}/${id}/${seed} level ${m.combat.level}`)
  const actual = reproduce(seed, replay, classId, undefined, undefined, true, true)
  assert.deepEqual(actual, reproduce(seed, replay, classId, undefined, undefined, true, true))
  assert.equal(actual.specialization, id)
  assert.equal(actual.kills, m.combat.kills)
  assert.equal(actual.level, m.combat.level)
  assert.equal(actual.health, m.survival.health)
  assert.deepEqual(actual.position, m.position)
  assert.deepEqual(actual.loot, m.combat.equipmentLoot.rewards)
  assert.throws(() => reproduce(seed, replay, classId, undefined, undefined, true))
  console.log(id, 'ticks', replay.ticks, 'level', actual.level)
}
for (const [classId, ids] of Object.entries(specializationChoices)) for (const id of ids) run(classId, id, 2)
console.log('OK: original six specializations, all 18 old weapon combinations, effects, progression, movement and twelve adventure replays.')
