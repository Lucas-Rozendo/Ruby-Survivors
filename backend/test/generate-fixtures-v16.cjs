// Reuse historical input streams, not their obsolete upgrade choices or results.
// Generate v16 fixtures after the replay build: node backend/test/generate-fixtures-v16.cjs
const assert = require('node:assert/strict')
const { writeFileSync } = require('node:fs')
const { join } = require('node:path')
const { createMatch, advance, choose, recordCommand, reproduce } = require('../build/match.js')
const { aimFromVector } = require('../build/aim.js')
const { hz, survival, arena, classes } = require('../build/rules.json')
const historical = require('./fixtures.json')

const order = ['regen', 'leech', 'armor', 'rubyHeart', 'ironSigil', 'power', 'ashSeal', 'runicShard', 'orbit',
  'vitality', 'cast', 'magnet', 'specialAttunement', 'boots', 'crit', 'critPower', 'range', 'energy', 'arc', 'double', 'pierce']

function simulate(sample, autonomous = false) {
  const classId = sample.result.classId
  const m = createMatch(sample.seed, classId)
  const replay = { ticks: 0, commands: [], choices: [] }
  let ci = 0, input = { x: 0, y: 0 }, aim = 0, firing = false
  let oldChoice = 0
  while (!m.survival.ended) {
    let special = false, dodge = false
    const cmd = sample.commands[ci]
    if (autonomous) {
      const p = m.position, c = m.combat, enemies = m.survival.enemies
      let nearest, distance = Infinity, loot, lootDistance = Infinity
      let dangerX = 0, dangerY = 0
      for (const enemy of enemies) {
        const d = Math.hypot(enemy.x - p.x, enemy.y - p.y)
        if (d < distance) { distance = d; nearest = enemy }
        if (d > 0 && d < 100) {
          dangerX += (p.x - enemy.x) * (100 - d) / d
          dangerY += (p.y - enemy.y) * (100 - d) / d
        }
      }
      for (const crystal of c.crystals) {
        const d = Math.hypot(crystal.x - p.x, crystal.y - p.y)
        if (d < lootDistance) { lootDistance = d; loot = crystal }
      }
      if (m.survival.health < c.maxHealth * .8) for (const drop of c.healthDrops) {
        const d = Math.hypot(drop.x - p.x, drop.y - p.y)
        if (d < 110) { loot = drop; lootDistance = d; break }
      }
      const target = distance < 44 ? null : loot && lootDistance < 155 ? loot : nearest
      let dx = target ? target.x - p.x : nearest ? p.x - nearest.x : arena.startX - p.x
      let dy = target ? target.y - p.y : nearest ? p.y - nearest.y : arena.startY - p.y
      if (distance < 48) { dx += dangerX * 2; dy += dangerY * 2 }
      if (p.x < arena.minX + 65) dx += 65
      if (p.x > arena.maxX - 65) dx -= 65
      if (p.y < arena.minY + 65) dy += 65
      if (p.y > arena.maxY - 65) dy -= 65
      if (p.x < arena.minX + 20 && dx < 0) dx = 1
      if (p.x > arena.maxX - 20 && dx > 0) dx = -1
      if (p.y < arena.minY + 20 && dy < 0) dy = 1
      if (p.y > arena.maxY - 20 && dy > 0) dy = -1
      input = { x: Math.abs(dx) > 5 ? Math.sign(dx) : 0, y: Math.abs(dy) > 5 ? Math.sign(dy) : 0 }
      aim = nearest ? aimFromVector(nearest.x - p.x, nearest.y - p.y, aim) : aim
      firing = Boolean(nearest)
      const rule = classes[classId]
      dodge = distance < 27 && m.survival.dodge.cooldown <= 1
      special = c.specialCharge === 25 && distance < 100 && !c.whirlwind && m.survival.elapsed >= c.lastSpecialAt + rule.specialLock
    } else if (cmd?.[0] === m.tick + 1) {
      input = { x: cmd[1], y: cmd[2] }; aim = cmd[3]; firing = !!cmd[4]; special = !!cmd[5]; dodge = !!cmd[6]
      ci++
    }
    const attack = { aim, firing, special, dodge }
    recordCommand(replay, m.tick + 1, input, attack)
    advance(m, input, aim, firing, special, dodge)
    replay.ticks = m.tick
    while (m.combat.offers.length) {
      const offers = m.combat.offers
      const prior = sample.choices[oldChoice++]?.[1]
      const id = autonomous && offers.includes('axe') ? 'axe' : !autonomous && offers.includes(prior)
        ? prior : order.find(id => offers.includes(id)) ?? offers[0]
      assert(choose(m, id))
      replay.choices.push([m.tick, id])
    }
  }
  const agility = []
  const { position, ...result } = reproduce(sample.seed, replay, classId, agility)
  const score = (result.kills - result.bosses) * 50 + result.bosses * 1000 + result.seconds * 10
    + (result.level - 1) * 100 + (result.seconds === survival.duration && result.health > 0 ? 500 : 0)
  console.log(classId, sample.seed, result, m.combat.skillRanks, 'agility', agility.length)
  return { seed: sample.seed, ...replay, result, score, agility }
}

const fixtures = historical.map(sample => simulate(sample))
if (!fixtures.some(row => row.result.health > 0 && row.ticks === survival.duration * hz)) {
  const victory = historical.find(row => row.result.seconds === survival.duration)
  for (const seed of [victory.seed, 3, 4, 5, 6, 7, 8, 10, 11, 12]) {
    const candidate = simulate({ ...victory, seed }, true)
    if (candidate.result.health > 0 && candidate.ticks === survival.duration * hz) {
      fixtures[historical.indexOf(victory)] = candidate
      break
    }
  }
}
assert(fixtures.some(row => row.result.health === 0), 'death fixture')
assert(fixtures.some(row => row.result.health > 0 && row.ticks === survival.duration * hz), 'victory fixture')
assert(fixtures.some(row => row.agility.length), 'agility fixture')
writeFileSync(join(__dirname, 'fixtures-v16.json'), JSON.stringify(fixtures) + '\n')
