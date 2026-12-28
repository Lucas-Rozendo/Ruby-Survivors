const assert = require('node:assert/strict')
const rules = require('../build/rules.json')
const { createMatch, advance, choose, cameraView } = require('../build/match.js')
const { equippedStats, xpForLevel } = require('../build/combat.js')
const { updateSurvival } = require('../build/survival.js')

const config = rules.attacks.golem
const dt = 1 / rules.hz
const { minX, minY, maxX, maxY, startX, startY } = rules.arena
const bounds = { min: { x: minX, y: minY }, max: { x: maxX, y: maxY } }
const zero = { x: 0, y: 0 }

function encounter(distance, classId = 'mage', enraged = false) {
  const match = createMatch(19, classId)
  const { survival } = match
  survival.nextSpawn = Infinity
  const boss = { kind: 'golem', x: startX - distance, y: startY, ...rules.enemies.golem,
    maxHealth: rules.enemies.golem.health, power: 1, phase: 0, facing: 1 }
  const player = { ...match.position }
  if (enraged) boss.health = boss.maxHealth * config.rageThreshold
  survival.enemies.push(boss)
  const step = (position = player) => updateSurvival(survival, position, cameraView(position.x, position.y), bounds, dt)
  return { match, boss, survival, player, step }
}

for (const [distance, kind] of [[48, 'seismic'], [145, 'eruption'], [385, 'rock'], [505, 'eruption']]) {
  for (const classId of ['mage', 'knight']) {
    const a = encounter(distance, classId)
    const hp = a.survival.health
    a.step()
    const cast = a.boss.golemCast
    assert.equal(cast.kind, kind)
    assert(Math.abs(cast.strikeAt - cast.startedAt - config[kind].windup) < 1e-9)
    const origin = { x: a.boss.x, y: a.boss.y }
    while (!cast.released) {
      assert.equal(a.survival.health, hp)
      a.step()
      assert.deepEqual({ x: a.boss.x, y: a.boss.y }, origin)
    }
    if (kind === 'rock') {
      const rock = a.survival.golemRock
      assert(rock && rock.impactAt > a.survival.elapsed)
      assert.deepEqual(rock.center, a.player)
      while (a.survival.golemRock) {
        assert.equal(a.survival.health, hp)
        a.step()
      }
    }
    assert.equal(a.survival.health, hp - config[kind].damage)
    assert(a.survival.impacts.some(fx => fx.golem === kind))
    const dodge = encounter(distance, classId)
    dodge.step()
    const safeHp = dodge.survival.health
    const timeToImpact = config[kind].windup + (kind === 'rock' ? config.rock.maxFlight : 0)
    for (let i = 1; i <= Math.ceil(timeToImpact / dt) + 2; i++)
      dodge.step({ x: dodge.player.x, y: dodge.player.y + rules.arena.speed * dt * i })
    assert.equal(dodge.survival.health, safeHp)
  }
}

const tracking = encounter(385)
tracking.step()
const originalTarget = tracking.boss.golemCast.center
for (let i = 1; i <= 42; i++) tracking.step({ x: tracking.player.x, y: tracking.player.y + i * 2 })
assert.deepEqual(tracking.survival.golemRock.center, originalTarget)
tracking.survival.enemies.length = 0
while (tracking.survival.golemRock) tracking.step()
assert.equal(tracking.survival.health, rules.classes.mage.health - config.rock.damage)

const rage = encounter(145, 'mage', true)
rage.step()
assert(rage.boss.rageAt !== undefined)
assert.equal(rage.survival.golemSound, 'golemRage')
assert(rage.boss.golemCast.extra)
assert(Math.abs(rage.boss.attackAt - rage.boss.golemCast.strikeAt - config.interval * config.rageInterval) < 1e-9)
while (!rage.boss.golemCast.released) rage.step()
assert.equal(rage.survival.impacts.length, 2)
const normal = encounter(550)
const faster = encounter(550, 'mage', true)
for (const a of [normal, faster]) {
  a.boss.attackAt = 9
  a.step()
}
assert(Math.abs((faster.boss.x - normal.boss.x) - rules.enemies.golem.speed * dt * (config.rageSpeed - 1)) < 1e-9)

function farPattern() {
  const a = encounter(360, 'mage', true)
  const casts = []
  for (let i = 0; i < 14 * rules.hz; i++) {
    a.survival.immunity = 1
    a.step()
    const cast = a.boss.golemCast
    if (cast?.startedAt === a.survival.elapsed) casts.push([cast.kind, cast.startedAt])
  }
  return casts
}
const pattern = farPattern()
assert.deepEqual(pattern, farPattern())
assert(pattern.length >= 4)
assert.deepEqual(pattern.slice(0, 3).map(([kind]) => kind), ['rock', 'eruption', 'seismic'])
assert(pattern.every(([kind], i) => i === 0 || kind !== pattern[i - 1][0]))

for (const [classId, weapons] of Object.entries(rules.weaponsByClass)) for (const weapon of weapons) {
  const a = encounter(classId === 'mage' ? 120 : 62, classId)
  const { match, boss, survival } = a
  const { combat } = match
  for (const [level, choice] of [[10, weapon], [20, 'weaponReach'], [30, 'weaponForce']]) {
    combat.level = level - 1
    combat.xp = xpForLevel(level - 1)
    advance(match, zero)
    assert(choose(match, choice))
  }
  combat.ranks.power = 3
  let sawRage = false
  const desired = Math.min(equippedStats(combat).range - 9, classId === 'mage' ? 150 : 69)
  for (let i = 0; i < 28 * rules.hz && !survival.ended && boss.health > 0; i++) {
    const dx = boss.x - match.position.x
    const dy = boss.y - match.position.y
    const distance = Math.hypot(dx, dy)
    const cast = boss.golemCast
    const danger = cast && !cast.released && Math.hypot(cast.center.x - match.position.x,
      cast.center.y - match.position.y) < config[cast.kind].radius + rules.survival.radius + 16
    const rock = survival.golemRock
    const dodgeRock = rock && Math.hypot(rock.center.x - match.position.x,
      rock.center.y - match.position.y) < config.rock.radius + rules.survival.radius + 14
    const motion = danger && cast.kind === 'seismic' ? { x: -Math.sign(dx), y: -Math.sign(dy) }
      : danger || dodgeRock ? { x: -Math.sign(dy), y: Math.sign(dx) || 1 }
      : distance > desired + 5 ? { x: Math.sign(dx), y: Math.sign(dy) }
      : distance < desired - 8 ? { x: -Math.sign(dx), y: -Math.sign(dy) } : zero
    const aim = (Math.round(Math.atan2(dy, dx) * rules.combat.aimSteps / (2 * Math.PI))
      + rules.combat.aimSteps) % rules.combat.aimSteps
    advance(match, motion, aim, true)
    sawRage ||= boss.rageAt !== undefined
  }
  assert(sawRage && boss.health <= 0 && combat.bossesDefeated === 1 && survival.health > 0,
    `${weapon}: boss=${boss.health}, player=${survival.health}, rage=${sawRage}`)
  console.log(`${classId}/${weapon}: Golem derrotado em ${survival.elapsed.toFixed(1)} s, vida ${survival.health}.`)
}
console.log('OK: preparação, alcance, esquiva, rocha em trânsito, alternância e fúria.')
