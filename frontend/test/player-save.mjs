// Run from frontend. No browser, server or production data.
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true } })
try {
  const { saveKey, legacyAudioKey, invalidSaveKey, readPlayerSave, updatePlayerSave, recordMatch, newPlayerSave, setEquipment } =
    await vite.ssrLoadModule('/src/services/playerSave.ts')
  const { starterIds, emptyEquipment } = await vite.ssrLoadModule('/src/game/equipment.ts')
  const { readAudioSettings, saveAudioSettings } = await vite.ssrLoadModule('/src/services/storage.ts')
  const mem = new Map(), storage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) }
  globalThis.localStorage = storage
  assert.deepEqual(readPlayerSave().data, newPlayerSave())
  mem.set(legacyAudioKey, JSON.stringify({ volume: 25, muted: true }))
  assert.deepEqual(readAudioSettings(), { volume: 25, muted: true })
  assert(updatePlayerSave(data => { data.unlocks.push('future:test'); data.inventory.push({ itemId: 'future:test', quantity: 2 }) }))
  assert.equal(JSON.parse(mem.get(saveKey)).version, 3)
  assert(saveAudioSettings({ volume: 75, muted: false }))
  const session = { mode: 'adventure', localId: 'a', game: { classId: 'mage' } }
  const status = { classId: 'mage', seconds: 30, kills: 9, level: 3, bossesDefeated: 1, health: 0 }
  assert(recordMatch(session, status, null))
  assert(recordMatch(session, status, null))
  assert(recordMatch({ ...session, localId: 'b' }, { ...status, health: 1, seconds: 480 }, null))
  assert(!recordMatch(session, { ...status, classId: 'knight' }, null))
  const online = { mode: 'competitive', id: 'official', game: { classId: 'mage' } }
  assert(!recordMatch(online, status, null))
  assert(recordMatch(online, status, 123))
  assert(recordMatch(online, status, 123))
  const saved = readPlayerSave().data
  assert.deepEqual(saved.progress, { matches: 3, victories: 1, seconds: 540, kills: 27, bosses: 3, bestLevel: 3 })
  assert.equal(saved.history.length, 3)
  assert.deepEqual(saved.history.map(r => r.score), [null, null, 123])
  assert(saved.unlocks.includes('future:test'))
  assert.equal(saved.inventory.length, starterIds.length + 1)
  assert.deepEqual(saved.inventory.find(i => i.itemId === 'future:test'), { itemId: 'future:test', quantity: 2 })
  assert.deepEqual(saved.settings.audio, { volume: 75, muted: false })
  const raw = mem.get(saveKey)
  assert.deepEqual(JSON.parse(raw), saved)
  assert(!updatePlayerSave(data => { data.inventory[0].quantity = -1 }))
  assert.equal(mem.get(saveKey), raw)
  // Migrate a real v1-shaped save (with a pre-existing inventory ID/quantity).
  const { equipment: _, ...old } = saved
  mem.set(saveKey, JSON.stringify({ ...old, version: 1, inventory: [{ itemId: 'future:test', quantity: 2 },
    { itemId: 'cinder-rod', quantity: 3 }] }))
  const migration = readPlayerSave()
  assert.equal(migration.state, 'ready')
  assert.deepEqual(migration.data.history, saved.history)
  assert.deepEqual(migration.data.progress, saved.progress)
  assert.deepEqual(migration.data.settings, saved.settings)
  assert.deepEqual(migration.data.unlocks, saved.unlocks)
  assert.equal(migration.data.inventory.find(i => i.itemId === 'cinder-rod').quantity, 3)
  assert.equal(migration.data.inventory.length, starterIds.length + 1)
  assert.deepEqual(migration.data.equipment, { mage: emptyEquipment(), knight: emptyEquipment() })
  assert(setEquipment('mage', 'weapon', 'cinder-rod'))
  assert(setEquipment('knight', 'weapon', 'oath-blade'))
  assert(setEquipment('mage', 'ring1', 'ember-band'))
  assert(setEquipment('mage', 'ring2', 'pale-eye'))
  assert(setEquipment('mage', 'relic', 'crimson-anchor'))
  const equippedRaw = mem.get(saveKey)
  for (const [slot, id] of [['ring2', 'ember-band'], ['weapon', 'oath-blade'], ['armor', 'nightstep'], ['relic', 'unknown']]) {
    assert(!setEquipment('mage', slot, id))
    assert.equal(mem.get(saveKey), equippedRaw)
  }
  assert(!updatePlayerSave(data => { data.inventory = data.inventory.filter(i => i.itemId !== 'cinder-rod') }))
  assert.equal(mem.get(saveKey), equippedRaw)
  assert(setEquipment('mage', 'ring1', null))
  assert.equal(readPlayerSave().data.equipment.mage.ring1, null)
  assert.equal(readPlayerSave().data.equipment.knight.weapon, 'oath-blade')
  assert(saveAudioSettings({ volume: 33, muted: false }))
  assert.equal(readPlayerSave().data.equipment.mage.relic, 'crimson-anchor')
  const previous = readPlayerSave().data
  mem.set(saveKey, JSON.stringify({ ...previous, version: 2 }))
  assert.deepEqual(readPlayerSave().data, previous)
  assert(!setEquipment('mage', 'weapon', 'violet-spire'))
  const earnedSession = { ...session, localId: 'earned' }
  const secured = { ...status, ended: true, loot: [{ itemId: 'violet-spire', quantity: 1 }, { itemId: 'cinder-rod', quantity: 2 }] }
  const beforeLoot = mem.get(saveKey)
  globalThis.localStorage = { ...storage, setItem() { throw Error('quota') } }
  assert(!recordMatch(earnedSession, secured, null))
  assert.equal(mem.get(saveKey), beforeLoot)
  globalThis.localStorage = storage
  assert(recordMatch(earnedSession, secured, null))
  const receipt = mem.get(saveKey)
  assert(recordMatch(earnedSession, secured, null))
  assert.equal(mem.get(saveKey), receipt)
  assert.equal(readPlayerSave().data.inventory.find(i => i.itemId === 'violet-spire').quantity, 1)
  assert.equal(readPlayerSave().data.inventory.find(i => i.itemId === 'cinder-rod').quantity, 5)
  assert.deepEqual(readPlayerSave().data.history.at(-1).loot, secured.loot)
  assert(setEquipment('mage', 'weapon', 'violet-spire'))
  assert(!setEquipment('knight', 'weapon', 'violet-spire'))
  assert(recordMatch({ ...online, id: 'cannot-grant' }, { ...status, loot: [{ itemId: 'crypt-edge', quantity: 1 }] }, 50))
  assert(!readPlayerSave().data.inventory.some(i => i.itemId === 'crypt-edge'))
  for (const loot of [[{ itemId: 'unknown', quantity: 1 }], [{ itemId: 'violet-spire', quantity: 999 }], [{ itemId: 'violet-spire', quantity: -1 }]]) {
    const last = mem.get(saveKey)
    assert(!recordMatch({ ...session, localId: 'bad-loot' }, { ...status, loot }, null))
    assert.equal(mem.get(saveKey), last)
  }
  for (const corrupt of ['{', 'null', JSON.stringify({ ...saved, progress: { ...saved.progress, kills: -1 } }),
    JSON.stringify({ ...saved, history: [saved.history[0], saved.history[0]] }), JSON.stringify({ ...saved, version: 0 }),
    JSON.stringify({ ...saved, equipment: { ...saved.equipment, mage: { ...emptyEquipment(), ring1: 'ember-band', ring2: 'ember-band' } } }),
    JSON.stringify({ ...saved, equipment: { ...saved.equipment, mage: { ...emptyEquipment(), weapon: 'oath-blade' } } }),
    JSON.stringify({ ...saved, inventory: [], equipment: { ...saved.equipment, mage: { ...emptyEquipment(), weapon: 'cinder-rod' } } })]) {
    mem.set(saveKey, corrupt)
    assert.equal(readPlayerSave().state, 'invalid')
    assert.equal(readPlayerSave().data.history.length, 0)
    assert(updatePlayerSave(() => {}))
    assert.equal(mem.get(invalidSaveKey), corrupt)
    assert.equal(readPlayerSave().state, 'ready')
  }
  const future = JSON.stringify({ version: 4, future: 'preserve' })
  mem.set(saveKey, future)
  assert.equal(readPlayerSave().state, 'future')
  assert(!saveAudioSettings({ volume: 10, muted: true }))
  assert(!recordMatch(session, status, null))
  assert(!setEquipment('mage', 'weapon', 'cinder-rod'))
  assert.equal(mem.get(saveKey), future)
  mem.set(saveKey, raw)
  globalThis.localStorage = { ...storage, setItem() { throw Error('quota') } }
  assert(!recordMatch({ ...session, localId: 'quota' }, status, null))
  assert.equal(mem.get(saveKey), raw)
  mem.set(saveKey, '{')
  assert(!updatePlayerSave(() => {}))
  assert.equal(mem.get(saveKey), '{')
  globalThis.localStorage = { getItem() { throw Error('blocked') } }
  assert.equal(readPlayerSave().state, 'unavailable')
  assert.deepEqual(readAudioSettings(), { volume: 50, muted: false })
  assert(!saveAudioSettings({ volume: 99, muted: false }))
  console.log('OK: save v3, prior migration, ownership, slots, class, duplicate rings, loot receipts/retry, competitive isolation, corruption and future schema.')
} finally { await vite.close() }
