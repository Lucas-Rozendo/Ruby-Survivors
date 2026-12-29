const assert = require('node:assert/strict')
const rules = require('../build/rules.json')
const { createMatch, advance, choose, recordCommand, reproduce } = require('../build/match.js')
const { equippedStats } = require('../build/combat.js')
const { matchStatus } = require('../build/matchStatus.js')
const { criticalChance, criticalDamage } = require('../build/progression.js')
const { weaponTip, weaponGrip } = require('../build/weapons.js')
const zero = { x: 0, y: 0 }, right = { x: 1, y: 0 }, diagonal = { x: 1, y: 1 }
const near = (actual, expected) => assert(Math.abs(actual - expected) < 1e-7, actual + ' != ' + expected)
const controlled = classId => {
  const m = createMatch(14, classId)
  m.survival.nextSpawn = Infinity
  return m
}
const enemy = (m, x, y) => ({ x, y, health: 1000, maxHealth: 1000, damage: 8,
  speed: 0, kind: 'slime', facing: 1, phase: 0, power: 1 })

for (const classId of ['mage', 'knight']) {
  const config = rules.combat.dodge[classId]
  const m = controlled(classId)
  const start = { ...m.position }
  const hp = m.survival.health
  m.survival.wards = 1
  for (let i = 0; i < config.durationTicks; i++) {
    const distance = (i + 1) * config.speed / rules.hz / Math.SQRT2
    m.survival.enemies = [enemy(m, start.x + distance, start.y + distance)]
    m.survival.hostileShots.push({ x: start.x + distance, y: start.y + distance, vx: 0, vy: 0, life: 1, damage: 10 })
    advance(m, i === 0 ? diagonal : { x: -1, y: 0 }, 0, false, false, true)
    assert(m.survival.dodge.active)
    near(m.position.x, start.x + distance)
    near(m.position.y, start.y + distance)
    assert.equal(m.survival.health, hp)
    assert.equal(m.survival.wards, 1)
  }
  const end = { ...m.position }
  m.survival.enemies = [enemy(m, end.x, end.y)]
  advance(m, zero, 0, false, false, true)
  assert(!m.survival.dodge.active)
  assert.equal(m.survival.wards, 0)
  assert.equal(m.survival.dodge.uses, 1)
  assert(matchStatus(m.combat, m.survival).dodgeCooldown > 0)
  m.survival.enemies = []
  while (m.tick < config.cooldownTicks) advance(m, zero, 0, false, false, true)
  assert.equal(m.survival.dodge.uses, 1)
  advance(m, zero, rules.combat.aimSteps / 4, false, false, true)
  assert.equal(m.survival.dodge.uses, 2)
  near(m.position.x, end.x)
  near(m.position.y, end.y + config.speed / rules.hz)
  const edge = controlled(classId)
  edge.position.x = rules.arena.maxX - 1
  advance(edge, right, 0, false, false, true)
  assert.equal(edge.position.x, rules.arena.maxX)
  assert(edge.survival.dodge.active)
  // Cooldown and direction depend on ticks, not on normal movement modifiers.
  const buffed = controlled(classId)
  buffed.combat.ranks.boots = 5
  buffed.survival.buffs.agility = 100
  advance(buffed, right, 0, false, false, true)
  near(buffed.position.x - start.x, config.speed / rules.hz)
}

for (const [classId, weapons] of Object.entries(rules.weaponsByClass)) for (const weapon of weapons) {
  const m = controlled(classId)
  const c = m.combat
  c.weapon.id = weapon
  c.ranks.crit = 1
  c.ranks.critPower = 1
  c.critRandom = () => criticalChance(1) - .0001
  const target = enemy(m, m.position.x + 48, m.position.y)
  m.survival.enemies.push(target)
  const stats = equippedStats(c)
  advance(m, zero, 0, true)
  if (classId === 'mage') {
    assert.equal(c.lastCast.weapon, weapon)
    assert.equal(c.lastCast.aim, 0)
    if (weapon !== 'ray') {
      near(c.shots[0].muzzle.x, weaponGrip.forward + weaponTip[weapon])
      near(c.shots[0].muzzle.y, -weaponGrip.height)
    }
  }
  for (let i = 0; i < rules.hz && !c.hitCount; i++) advance(m, zero, rules.combat.aimSteps / 2, false)
  assert.equal(c.hitCount, 1, weapon)
  assert.equal(c.criticalHits, 1, weapon)
  near(1000 - target.health, stats.damage * criticalDamage(1))
  assert(c.effects.some(fx => fx.kind === 'hit' && fx.critical))
}

// Natural, unmodified matches that exercise both command widths and direction locking.
function sample(classId) {
  const seed = 42
  const m = createMatch(seed, classId)
  const replay = { ticks: 0, commands: [], choices: [] }
  while (!m.survival.ended) {
    const t = m.tick
    const input = t < 20 ? diagonal : t < 110 ? right : zero
    const attack = { aim: Math.floor(rules.combat.aimSteps * 3 / 8), firing: false, special: false,
      dodge: [0, 1, 8, 110, 112, 220].includes(t) }
    recordCommand(replay, t + 1, input, attack)
    advance(m, input, attack.aim, attack.firing, attack.special, attack.dodge)
    replay.ticks = m.tick
    while (m.combat.offers.length) {
      const id = m.combat.offers[0]
      assert(choose(m, id))
      replay.choices.push([m.tick, id])
    }
  }
  assert(m.survival.dodge.uses >= 2)
  assert(replay.commands.some(row => row.length === 6) && replay.commands.some(row => row.length === 7))
  const result = reproduce(seed, replay, classId)
  assert.deepEqual(result.position, m.position)
  assert.equal(result.health, m.survival.health)
  assert.deepEqual(reproduce(seed, replay, classId), result)
  const { position, ...summary } = result
  const commands = replay.commands.map(row => row.slice())
  commands[0][6] = 2
  assert.throws(() => reproduce(seed, { ...replay, commands }, classId), /invalid command/)
  return { seed, ...replay, result: summary, position }
}
const samples = ['mage', 'knight'].map(sample)
if (process.argv.includes('--fixtures')) process.stdout.write(JSON.stringify(samples))
else console.log('OK: dodge cooldown, locking, bounds, immunity, both classes, six weapons, criticals, muzzle and complete replays.')
