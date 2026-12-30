const assert = require('node:assert/strict')
const { createMatch, advance, reproduce } = require('../build/match.js')
const { rollEquipmentLoot, collectEquipmentLoot, createEquipmentLoot, equipmentLootRules, validRewards } = require('../build/equipmentLoot.js')
const { equipmentItem, rarityOrder, starterInventory, starterIds, equipmentIds, compareEquipment } = require('../build/equipment.js')
const { matchStatus, hudChanged } = require('../build/matchStatus.js')
const { dropLoot } = require('../build/loot.js')
const rules = require('../build/rules.json')
const zero = { x: 0, y: 0 }
const common = { kind: 'slime', x: 20, y: 20 }
const elite = { ...common, kind: 'elite' }
assert.equal(starterInventory().length, starterIds.length)
const bossRelics = ['heartseed', 'abyssal-fang', 'crimson-seal']
assert.equal(equipmentIds.length, 16 + bossRelics.length)
assert(bossRelics.every(id => equipmentIds.includes(id) && !starterIds.includes(id)))
assert(!starterInventory().some(i => i.itemId === 'violet-spire'))
for (const hero of ['mage', 'knight', 'archer', 'necromancer']) {
  const loot = createEquipmentLoot(152)
  // Chance boundary, rarity ranges, dimensions and expiry.
  loot.random = () => equipmentLootRules.chance
  assert(!rollEquipmentLoot(loot, hero, common, 0))
  assert.equal(loot.ground.length, 0)
  for (const [roll, rarity] of [[.1, 'common'], [.6, 'uncommon'], [.85, 'rare'], [.96, 'epic'], [.995, 'legendary']]) {
    const seq = [0, roll, 0]
    loot.random = () => seq.shift()
    rollEquipmentLoot(loot, hero, common, 5)
    assert.equal(equipmentItem(loot.ground.at(-1).itemId).rarity, rarity)
  }
  assert.equal(loot.count, 0)
  collectEquipmentLoot(loot, { x: 500, y: 500 }, 6, assert.fail)
  assert.equal(loot.ground.length, 5)
  let picked = 0
  collectEquipmentLoot(loot, common, 6, () => picked++)
  assert.equal(picked, 5)
  assert.equal(loot.count, 5)
  collectEquipmentLoot(loot, common, 6, assert.fail)
  assert.equal(loot.count, 5)
  loot.random = () => 0
  for (let i = 0; i < 100; i++) rollEquipmentLoot(loot, hero, common, 10)
  assert.equal(loot.ground.length, equipmentLootRules.groundLimit)
  for (let i = 0; i < 6; i++) assert(rollEquipmentLoot(loot, hero, elite, 10))
  assert.equal(loot.eliteRewards, 6)
  assert.equal(loot.count, 11)
  assert(loot.rewards.some(i => i.quantity >= 6 && rarityOrder.indexOf(equipmentItem(i.itemId).rarity) >= 2))
  collectEquipmentLoot(loot, common, 10 + equipmentLootRules.lifetime, assert.fail)
  assert.equal(loot.ground.length, 0)
  for (const boss of ['golem', 'miniboss']) {
    loot.random = assert.fail
    assert(!rollEquipmentLoot(loot, hero, { ...common, kind: boss }, 11))
  }
  // Roll every class-specific pool; only usable class items enter the adventure.
  const seeded = createEquipmentLoot(152), repeated = createEquipmentLoot(152)
  for (const l of [seeded, repeated]) for (let i = 0; i < 1000; i++) {
    rollEquipmentLoot(l, hero, elite, i)
    assert(l.rewards.every(r => !equipmentItem(r.itemId).classId || equipmentItem(r.itemId).classId === hero))
  }
  assert.deepEqual(seeded.rewards, repeated.rewards)
  assert(!seeded.rewards.some(r => bossRelics.includes(r.itemId)))
  assert.equal(seeded.count, 1000)
  assert(validRewards(seeded.rewards, 1000))
}
// Actual kill and collection via the same combat/loot flow used in the arena.
const game = createMatch(152, 'mage', undefined, true), c = game.combat, s = game.survival
s.nextSpawn = Infinity
c.equipmentLoot.random = () => 0
c.critRandom = () => 1
const enemy = (kind, x) => ({ x: game.position.x + x, y: game.position.y, kind, health: 1, maxHealth: 1,
  speed: 0, damage: 0, power: 1, phase: 0, facing: 1 })
s.enemies.push(enemy('slime', 42))
for (let i = 0; i < 40 && c.kills === 0; i++) advance(game, zero, 0, true)
assert.equal(c.kills, 1)
assert.equal(c.equipmentLoot.ground.length, 1)
assert.equal(c.equipmentLoot.count, 0)
const pre = matchStatus(c, s)
game.position = { ...c.equipmentLoot.ground[0] }
advance(game, zero)
assert.equal(c.equipmentLoot.ground.length, 0)
assert(hudChanged(pre, c, s, undefined))
const snapshot = matchStatus(c, s)
assert.equal(snapshot.lootCount, 1)
s.enemies.push(enemy('elite', 42))
c.cooldown = 0
for (let i = 0; i < 40 && c.kills === 1; i++) advance(game, zero, 0, true)
assert.equal(c.kills, 2)
assert.equal(c.equipmentLoot.eliteRewards, 1)
assert.equal(c.equipmentLoot.count, 2)
assert.equal(snapshot.lootCount, 1)
assert.equal(snapshot.loot.reduce((n, r) => n + r.quantity, 0), 1)
const competitive = createMatch(152, 'mage')
dropLoot(competitive.combat, competitive.survival, enemy('elite', 42))
assert.equal(competitive.combat.equipmentLoot, undefined)
assert.equal(matchStatus(competitive.combat, competitive.survival).loot, undefined)
assert.equal(compareEquipment('cinder-rod', 'violet-spire').find(r => r.key === 'damage').delta, 4)
assert.equal(compareEquipment('nightstep', 'ash-treads').find(r => r.key === 'speed').delta, -3)
assert(!validRewards([{ itemId: 'not-an-item', quantity: 1 }], 1))
assert(!validRewards([{ itemId: 'cinder-rod', quantity: 2 }], 1))
assert(!validRewards([{ itemId: 'cinder-rod', quantity: 1 }, { itemId: 'cinder-rod', quantity: 1 }], 2))
// Replay same completed competitive fixtures with loot enabled; gameplay unchanged.
let total = 0
for (const sample of require('./fixtures-v16.json')) {
  const base = reproduce(sample.seed, sample, sample.result.classId)
  const adventure = () => reproduce(sample.seed, sample, sample.result.classId, undefined, undefined, true)
  const result = adventure()
  assert.deepEqual(result, adventure())
  const { loot, ...unchanged } = result
  assert.deepEqual(unchanged, base)
  assert(validRewards(loot, base.kills))
  total += loot.reduce((n, r) => n + r.quantity, 0)
}
assert(total > 0)
console.log('OK: drops, rarity pools, elite guaranteed, cap, expiry, actual combat pickup, comparisons, isolated RNG, deterministic loot in 41865 ticks; secured ' + total + ' pieces.')
