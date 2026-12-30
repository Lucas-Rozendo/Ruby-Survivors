const assert = require('node:assert/strict')
const { createMatch, advance, choose, reproduce } = require('../build/match.js')
const { equippedStats, effectiveCriticalChance } = require('../build/combat.js')
const { matchStatus, inventoryStats } = require('../build/matchStatus.js')
const { classes, isClassId, isCompetitiveClassId } = require('../build/classes.js')
const { archerCombat } = require('../build/archerRules.js')
const { emptyEquipment, fitsSlot } = require('../build/equipment.js')
const { offerLevel, xpForLevel, drawUpgrades } = require('../build/progression.js')
const { specializationChoices, specializationModifiers } = require('../build/specializations.js')
const { weaponOffers } = require('../build/weapons.js')
const rules = require('../build/rules.json')
const { hz } = rules, cfg = classes.archer
const zero = { x: 0, y: 0 }
const close = (a, b) => assert(Math.abs(a - b) < 1e-8, `${a} != ${b}`)
assert(isClassId('archer') && !isCompetitiveClassId('archer'))
assert.throws(() => createMatch(162, 'archer'))
assert.throws(() => reproduce(162, { ticks: 0, commands: [], choices: [] }, 'archer'))

function setup(loadout) {
  const m = createMatch(162, 'archer', loadout, true, true)
  m.survival.nextSpawn = Infinity
  m.combat.critRandom = () => 1
  const target = (x, y = 0, hp = 1000, kind = 'slime') => {
    const enemy = { x: m.position.x + x, y: m.position.y + y, kind,
      health: hp, maxHealth: hp, damage: 0, speed: 0, power: 1, phase: 0, facing: 1 }
    m.survival.enemies.push(enemy)
    return enemy
  }
  const idle = (n, aim = 0) => { for (let i = 0; i < n; i++) advance(m, zero, aim) }
  return { m, c: m.combat, s: m.survival, target, idle }
}
const shot = setup()
assert.equal(shot.c.weapon.id, 'bow')
assert.equal(shot.s.health, cfg.health)
assert.equal(equippedStats(shot.c).extraHits, 1)
const a = shot.target(58), b = shot.target(115), c = shot.target(172), off = shot.target(67, 40), back = shot.target(-65)
advance(shot.m, zero, 0, true)
assert(shot.c.swing && !shot.c.swing.struck && !shot.c.shots.length)
shot.idle(Math.ceil(archerCombat.windup * hz), rules.combat.aimSteps / 2)
assert(shot.c.swing.struck && shot.c.shots.some(s => s.arrow && s.vx > 0 && s.speed === archerCombat.speed))
shot.idle(hz)
for (const e of [a, b]) { assert.equal(e.health, 1000 - cfg.damage); assert(e.rubyUntil > 0) }
for (const e of [c, off, back]) assert.equal(e.health, 1000)
assert.equal(shot.c.hitCount, 2)
// Crit threshold is above the original base and visible in the pause inventory.
const crit = setup()
crit.c.critRandom = () => rules.progression.criticalChance + .01
const target = crit.target(60)
advance(crit.m, zero, 0, true); crit.idle(hz)
close(1000 - target.health, cfg.damage * rules.progression.criticalDamage)
assert.equal(crit.c.criticalHits, 1)
close(inventoryStats(matchStatus(crit.c, crit.s)).crit, rules.progression.criticalChance + archerCombat.critBonus)
// Seven directional arrows share their hit set: no overlap spam or charge refund.
const volley = setup()
const first = volley.target(65), second = volley.target(180, 30), behind = volley.target(-65), wide = volley.target(45, 130)
volley.c.specialCharge = rules.combat.specialCost
advance(volley.m, zero, 0, false, true)
assert.equal(volley.c.shots.length, cfg.specialShots)
assert(volley.c.shots.every(s => s.arrow && s.burst && s.vx > 0 && s.speed === archerCombat.specialSpeed))
volley.idle(hz)
assert.equal(first.health, 1000 - cfg.specialDamage)
assert.equal(second.health, 1000 - cfg.specialDamage)
assert.equal(behind.health, 1000); assert.equal(wide.health, 1000)
assert.equal(volley.c.specialCharge, 0)
assert.equal(volley.c.hitCount, 2)
const crowd = setup()
const horde = Array.from({ length: 96 }, (_, i) => crowd.target(46 + Math.floor(i / 12) * 34, (i % 12 - 5.5) * 26))
crowd.c.specialCharge = rules.combat.specialCost
advance(crowd.m, zero, 0, false, true); crowd.idle(hz)
const damaged = horde.filter(enemy => enemy.health < 1000)
assert(damaged.length > 5 && damaged.length < 96)
assert(damaged.every(enemy => enemy.health === 1000 - cfg.specialDamage))
assert.equal(crowd.c.hitCount, damaged.length)
// The piercer specialization and both upgrade ranks allow six distinct targets,
// never a seventh, even when a projectile overlaps a body for several frames.
const piercing = setup()
piercing.c.level = 4; piercing.c.xp = xpForLevel(4); offerLevel(piercing.c, piercing.m.position)
assert(choose(piercing.m, 'veilpiercer'))
piercing.c.ranks.pierce = rules.upgrades.pierce.max
const line = Array.from({ length: 7 }, (_, i) => piercing.target(40 + i * 32))
advance(piercing.m, zero, 0, true); piercing.idle(hz)
for (const e of line.slice(0, 6)) close(1000 - e.health, cfg.damage * .9)
assert.equal(line[6].health, 1000)
assert.equal(piercing.c.hitCount, 6)
// Manual arrows mark, the existing ice secondary can consume the mark.
const synergy = setup()
const marked = synergy.target(60)
advance(synergy.m, zero, 0, true); synergy.idle(40)
assert(marked.rubyUntil > 0)
synergy.c.skillRanks.runicShard = 1
advance(synergy.m, zero)
assert.equal(synergy.c.resonance.last, 'ice')
assert.equal(marked.rubyUntil, undefined)
// Gear, all three specializations, all three evolutions, no incompatible upgrades.
assert(fitsSlot('veil-bow', 'weapon', 'archer'))
assert(!fitsSlot('veil-bow', 'weapon', 'mage'))
assert(!fitsSlot('oath-blade', 'weapon', 'archer'))
const gear = { ...emptyEquipment(), weapon: 'veil-bow' }
for (const id of specializationChoices.archer) {
  const { m, c, s } = setup(gear)
  for (let i = 0; i < 20; i++) assert(drawUpgrades(c).every(id => id !== 'double' && id !== 'arc'))
  c.level = 4; c.xp = xpForLevel(c.level); offerLevel(c, m.position)
  assert.deepEqual(c.offers, specializationChoices.archer)
  assert(!choose(m, 'pyroclast'))
  assert(choose(m, id) && !choose(m, id))
  const spec = specializationModifiers(id), stats = equippedStats(c)
  close(stats.damage, cfg.damage * 1.1 * spec.damage)
  close(stats.range, cfg.range * spec.range)
  close(stats.interval, cfg.attackInterval / spec.cadence)
  assert.equal(stats.extraHits, 1 + spec.pierce)
  close(effectiveCriticalChance('archer', 0, .06, id), rules.progression.criticalChance + archerCombat.critBonus + .06 + spec.crit)
  for (const level of [10, 20, 30]) {
    c.level = level - 1; c.xp = xpForLevel(c.level); offerLevel(c, m.position)
    assert.deepEqual(c.offers, weaponOffers('archer', level))
    assert(choose(m, c.offers[(level / 10) - 1]))
    assert.equal(c.weapon.id, 'bow')
  }
  assert.equal(c.weapon.tier, 3)
  assert.equal(c.specialization, id)
  c.ranks.pierce = rules.upgrades.pierce.max
  assert.equal(equippedStats(c).extraHits, 1 + spec.pierce + rules.upgrades.pierce.max)
  c.specialCharge = rules.combat.specialCost
  advance(m, zero, 0, false, true)
  const special = c.effects.find(e => e.kind === 'volley')
  close(special.arc, archerCombat.specialArcDegrees * Math.PI / 180 * spec.specialArc)
  assert(c.shots.every(a => a.stormSpecialization === id))
  close(c.shots[0].damage, cfg.specialDamage * spec.specialDamage)
  advance(m, { x: 1, y: 0 }, 0, false, false, true)
  assert.equal(s.dodge.cooldown, archerCombat.dodge.cooldownTicks + spec.dodgeCooldown)
}
console.log('OK: archer locked aim, preparation, precision, base/upgrade penetration, criticals, directional special, synergy, evolutions, gear and competitive isolation.')
