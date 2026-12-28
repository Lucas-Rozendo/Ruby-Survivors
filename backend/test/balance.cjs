const assert = require('node:assert/strict')
const { createMatch, advance, cameraView, choose } = require('../build/match.js')
const { createSurvival, updateSurvival, elapsedSeconds } = require('../build/survival.js')
const { arena, survival, waves, bosses, attacks, enemies, hz } = require('../build/rules.json')

assert.equal(survival.duration, 480)
assert.equal(arena.width, 1536)
assert.equal(arena.height, 736)
const visibleGain = arena.viewWidth * arena.spawnViewHeight / (648 * 248) - 1
assert(visibleGain >= 0.25 && visibleGain <= 0.35)
assert.equal(arena.viewHeight - arena.spawnViewHeight, 20)
assert(survival.spawnPadding - 20 >= 40)
assert(enemies.slime.health > 18 && enemies.bat.health > 18 && enemies.elite.health > 18 * 4)
assert.deepEqual(bosses.map(boss => boss.at), [180, 270, 360, 420])
for (let i = 1; i < waves.length; i++) {
  for (const stat of ['at', 'speed', 'health', 'damage']) assert(waves[i][stat] > waves[i - 1][stat], stat)
  assert(waves[i].cap >= waves[i - 1].cap && waves[i].count >= waves[i - 1].count)
}

const bounds = { min: { x: arena.minX, y: arena.minY }, max: { x: arena.maxX, y: arena.maxY } }
const dt = 1 / hz
const start = { x: arena.startX, y: arena.startY }
for (const player of [start, bounds.min, bounds.max]) {
  const view = cameraView(player.x, player.y)
  for (const [w, h] of [[arena.viewWidth, 240], [160, arena.viewHeight]]) {
    const inner = cameraView(player.x, player.y, w, h)
    assert(inner.x >= view.x && inner.x + w <= view.x + view.width)
    assert(inner.y >= view.y && inner.y + h <= view.y + view.height)
  }
  for (const [index, wave] of waves.entries()) {
    for (let seed = 1; seed <= 8; seed++) {
      const state = createSurvival(seed)
      state.elapsed = wave.at
      state.wave = index
      state.bossIndex = bosses.filter(boss => boss.at < wave.at).length
      state.nextSpawn = 0
      updateSurvival(state, player, view, bounds, dt)
      assert(state.enemies.length > 0)
      assert(state.enemies.length <= wave.count + 1)
      for (const enemy of state.enemies) {
        const margin = 48 // Includes even the largest sprite after one movement tick.
        assert(enemy.x < view.x - margin || enemy.x > view.x + view.width + margin
          || enemy.y < view.y - margin || enemy.y > view.y + view.height + margin)
        assert(enemy.x >= bounds.min.x && enemy.y >= bounds.min.y
          && enemy.x <= bounds.max.x && enemy.y <= bounds.max.y)
      }
    }
  }
}

const shotTest = createSurvival(11)
const view = cameraView(start.x, start.y)
shotTest.nextSpawn = Infinity
shotTest.enemies.push({ kind: 'cultist', x: start.x - 90, y: start.y, health: 52, maxHealth: 52,
  speed: 46, power: 1.2, damage: 12, phase: 0, facing: 1 })
updateSurvival(shotTest, start, view, bounds, dt)
assert(shotTest.enemies[0].castAt > shotTest.elapsed)
assert.equal(shotTest.hostileShots.length, 0)
const dodge = { x: start.x, y: start.y + 60 }
for (let i = 0; i < Math.ceil(attacks.cultist.windup * hz) - 1; i++)
  updateSurvival(shotTest, start, view, bounds, dt)
updateSurvival(shotTest, start, view, bounds, dt)
updateSurvival(shotTest, dodge, view, bounds, dt)
assert(shotTest.hostileShots.length > 0)
const shot = shotTest.hostileShots[0]
assert(Math.abs(Math.hypot(shot.vx, shot.vy) - attacks.cultist.speed) < 1e-8)
for (let i = 0; i < 45; i++) updateSurvival(shotTest, { x: dodge.x + 80, y: dodge.y }, view, bounds, dt)
assert.equal(shotTest.health, survival.health)

const match = createMatch(42)
match.survival.wave = waves.length - 1
match.survival.elapsed = 450
match.survival.bossIndex = bosses.length
const then = performance.now()
let peak = 0
const distant = { x: arena.minX, y: arena.minY }
match.combat.crystals.push(...Array.from({ length: 250 }, () => ({ ...distant, xp: 1 })))
for (let i = 0; i < 2; i++) {
  match.combat.healthDrops.push({ ...distant, expires: 481 })
  match.combat.rareDrops.push({ ...distant, kind: 'fury', expires: 481 })
}
for (let i = 0; i < 30 * hz; i++) {
  match.survival.immunity = 1 // Keep the performance sample running under full enemy pressure.
  advance(match, { x: 0, y: 0 })
  peak = Math.max(peak, match.survival.enemies.length)
  assert(match.survival.enemies.length <= survival.enemyLimit)
  assert(match.survival.hostileShots.length <= survival.hostileShotLimit)
  while (match.combat.offers.length) choose(match, match.combat.offers[0])
}
assert.equal(elapsedSeconds(match.survival), 480)
assert(match.survival.ended)
assert.equal(peak, survival.enemyLimit)
assert.equal(match.combat.crystals.length, 250)
assert.equal(match.combat.healthDrops.length, 2)
assert.equal(match.combat.rareDrops.length, 2)
console.log(`OK: câmera, spawn, ondas, esquiva, 08:00 e limites. Pico ${peak} inimigos, média ${((performance.now() - then) / (30 * hz)).toFixed(3)} ms/tick.`)
