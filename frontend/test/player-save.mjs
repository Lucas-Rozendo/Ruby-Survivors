// Run from frontend. No browser, server or production data.
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true } })
try {
  const { saveKey, legacyAudioKey, invalidSaveKey, readPlayerSave, updatePlayerSave, recordMatch, newPlayerSave } =
    await vite.ssrLoadModule('/src/services/playerSave.ts')
  const { readAudioSettings, saveAudioSettings } = await vite.ssrLoadModule('/src/services/storage.ts')
  const mem = new Map(), storage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) }
  globalThis.localStorage = storage
  assert.deepEqual(readPlayerSave().data, newPlayerSave())
  mem.set(legacyAudioKey, JSON.stringify({ volume: 25, muted: true }))
  assert.deepEqual(readAudioSettings(), { volume: 25, muted: true })
  assert(updatePlayerSave(data => { data.unlocks.push('future:test'); data.inventory.push({ itemId: 'future:test', quantity: 2 }) }))
  assert.equal(JSON.parse(mem.get(saveKey)).version, 1)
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
  assert.deepEqual(saved.inventory, [{ itemId: 'future:test', quantity: 2 }])
  assert.deepEqual(saved.settings.audio, { volume: 75, muted: false })
  const raw = mem.get(saveKey)
  assert.deepEqual(JSON.parse(raw), saved)
  assert(!updatePlayerSave(data => { data.inventory[0].quantity = -1 }))
  assert.equal(mem.get(saveKey), raw)
  for (const corrupt of ['{', 'null', JSON.stringify({ ...saved, progress: { ...saved.progress, kills: -1 } }),
    JSON.stringify({ ...saved, history: [saved.history[0], saved.history[0]] }), JSON.stringify({ ...saved, version: 0 })]) {
    mem.set(saveKey, corrupt)
    assert.equal(readPlayerSave().state, 'invalid')
    assert.equal(readPlayerSave().data.history.length, 0)
    assert(updatePlayerSave(() => {}))
    assert.equal(mem.get(invalidSaveKey), corrupt)
    assert.equal(readPlayerSave().state, 'ready')
  }
  const future = JSON.stringify({ version: 2, future: 'preserve' })
  mem.set(saveKey, future)
  assert.equal(readPlayerSave().state, 'future')
  assert(!saveAudioSettings({ volume: 10, muted: true }))
  assert(!recordMatch(session, status, null))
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
  console.log('OK: save v1, legacy migration, sections, history, retries, corruption, future schema and unavailable storage.')
} finally { await vite.close() }
