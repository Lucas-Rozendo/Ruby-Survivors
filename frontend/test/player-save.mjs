// Run from frontend. No browser, server or production data.
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true } })
try {
  const { saveKey, legacyAudioKey, invalidSaveKey, readPlayerSave, updatePlayerSave, recordMatch, newPlayerSave, setEquipment, characterProgress, adventureReceiptProgress, updateTalents, equipTalentKit, setWeaponPlan } =
    await vite.ssrLoadModule('/src/services/playerSave.ts')
  const { starterIds, emptyEquipment } = await vite.ssrLoadModule('/src/game/equipment.ts')
  const { readAudioSettings, readPendingResult, savePendingResult, saveAudioSettings, readGraphicsSettings, saveGraphicsSettings } = await vite.ssrLoadModule('/src/services/storage.ts')
  const { beginSession, finishSession } = await vite.ssrLoadModule('/src/services/matchFlow.ts')
  const { openMatch, finalize } = await vite.ssrLoadModule('/src/services/matches.ts')
  const { loadRanking } = await vite.ssrLoadModule('/src/services/ranking.ts')
  const { competitive } = await vite.ssrLoadModule('/src/game/session.ts')
  const mem = new Map(), storage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) }
  globalThis.localStorage = storage
  assert.equal(readGraphicsSettings(),'medium')
  saveGraphicsSettings('high');assert.equal(readGraphicsSettings(),'high')
  saveGraphicsSettings('invalid');assert.equal(readGraphicsSettings(),'high')
  mem.set('ruby-survivors.graphics','bad');assert.equal(readGraphicsSettings(),'medium')
  assert(!mem.has(saveKey),'Device graphics preference must not write progression')
  mem.delete('ruby-survivors.graphics')
  assert.deepEqual(readPlayerSave().data, newPlayerSave())
  mem.set(legacyAudioKey, JSON.stringify({ volume: 25, muted: true }))
  assert.deepEqual(readAudioSettings(), { volume: 25, muted: true })
  assert(updatePlayerSave(data => { data.unlocks.push('future:test'); data.inventory.push({ itemId: 'future:test', quantity: 2 }) }))
  assert.equal(JSON.parse(mem.get(saveKey)).version, 7)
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
  mem.set(saveKey, JSON.stringify({ ...old, version: 1, unlocks: old.unlocks.filter(id => id !== 'class:archer' && id !== 'class:necromancer'), inventory: [{ itemId: 'future:test', quantity: 2 },
    { itemId: 'cinder-rod', quantity: 3 }] }))
  const migration = readPlayerSave()
  assert.equal(migration.state, 'ready')
  assert.deepEqual(migration.data.history, saved.history)
  assert.deepEqual(migration.data.progress, saved.progress)
  assert.deepEqual(migration.data.settings, saved.settings)
  assert.deepEqual(migration.data.unlocks, [...old.unlocks.filter(id => id !== 'class:archer' && id !== 'class:necromancer'), 'class:archer', 'class:necromancer'])
  assert.equal(migration.data.inventory.find(i => i.itemId === 'cinder-rod').quantity, 3)
  assert.equal(migration.data.inventory.length, starterIds.length + 1)
  assert.deepEqual(migration.data.equipment, { mage: emptyEquipment(), knight: emptyEquipment(), archer: emptyEquipment(), necromancer: emptyEquipment() })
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
  const { archer: _oldArcher, necromancer: _oldNecromancer, ...previousEquipment } = previous.equipment
  for (const version of [2, 3]) {
    mem.set(saveKey, JSON.stringify({ ...previous, version, unlocks: previous.unlocks.filter(id => id !== 'class:archer' && id !== 'class:necromancer'), equipment: previousEquipment }))
    assert.deepEqual(readPlayerSave().data, { ...previous, unlocks: [...previous.unlocks.filter(id => id !== 'class:archer' && id !== 'class:necromancer'), 'class:archer', 'class:necromancer'] })
  }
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
  assert(!setEquipment('archer', 'weapon', 'violet-spire'))
  const archerSession = { mode: 'adventure', localId: 'archer-loot', game: { classId: 'archer' } }
  const archerStatus = { ...status, classId: 'archer', loot: [{ itemId: 'veil-bow', quantity: 1 }] }
  assert(!setEquipment('archer', 'weapon', 'veil-bow'))
  assert(recordMatch(archerSession, archerStatus, null))
  const archerReceipt = mem.get(saveKey)
  assert(recordMatch(archerSession, archerStatus, null))
  assert.equal(archerReceipt, mem.get(saveKey))
  assert(setEquipment('archer', 'weapon', 'veil-bow'))
  assert(!setEquipment('mage', 'weapon', 'veil-bow'))
  assert(setEquipment('archer', 'armor', 'slate-mail'))
  assert.equal(readPlayerSave().data.equipment.mage.armor, null)
  assert.equal(readPlayerSave().data.equipment.knight.armor, null)
  assert.equal(readPlayerSave().data.equipment.archer.weapon, 'veil-bow')
  assert.equal(readPlayerSave().data.history.at(-1).classId, 'archer')
  const archerPlay = await beginSession('adventure', '', 'archer')
  assert.equal(archerPlay.game.classId, 'archer')
  assert.equal(archerPlay.game.equipment.weapon, 'veil-bow')
  assert(Object.isFrozen(archerPlay.game.equipment))
  assert(!recordMatch({ ...online, game: { classId: 'archer' } }, archerStatus, 100))
  assert.deepEqual(readPlayerSave().data.history.at(-1).loot, archerStatus.loot)
  // Real v4 save: preserve Archer loadout, loot history and unrelated fields.
  const v5 = readPlayerSave().data
  const { necromancer: _necromancer, ...v4Equipment } = v5.equipment
  mem.set(saveKey, JSON.stringify({ ...v5, version: 4, unlocks: v5.unlocks.filter(id => id !== 'class:necromancer'), equipment: v4Equipment }))
  assert.deepEqual(readPlayerSave().data, v5)
  assert(setEquipment('necromancer', 'armor', 'slate-mail'))
  assert(!setEquipment('necromancer', 'weapon', 'veil-bow'))
  assert(!setEquipment('necromancer', 'weapon', 'cinder-rod'))
  assert.deepEqual(readPlayerSave().data.equipment.archer, v5.equipment.archer)
  assert.deepEqual(readPlayerSave().data.equipment.mage, v5.equipment.mage)
  const necromancerPlay = await beginSession('adventure', '', 'necromancer')
  assert.equal(necromancerPlay.game.classId, 'necromancer')
  assert.equal(necromancerPlay.game.equipment.armor, 'slate-mail')
  assert(Object.isFrozen(necromancerPlay.game.equipment))
  const necromancerStatus = { ...status, classId: 'necromancer' }
  assert(!setEquipment('necromancer', 'weapon', 'ossuary-crook'))
  assert(recordMatch(necromancerPlay, { ...necromancerStatus, ended:true, hybrid:{objectives:[],elites:0}, loot: [{ itemId: 'ossuary-crook', quantity: 1 }] }, null))
  assert(setEquipment('necromancer', 'weapon', 'ossuary-crook'))
  assert(!setEquipment('mage', 'weapon', 'ossuary-crook'))
  assert(!setEquipment('archer', 'weapon', 'ossuary-crook'))
  assert.equal((await beginSession('adventure', '', 'necromancer')).game.equipment.weapon, 'ossuary-crook')
  assert.equal(readPlayerSave().data.history.at(-1).classId, 'necromancer')
  assert(!recordMatch({ ...online, game: { classId: 'necromancer' } }, necromancerStatus, 100))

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
  const future = JSON.stringify({ version: 8, future: 'preserve' })
  mem.set(saveKey, future)
  assert.equal(readPlayerSave().state, 'future')
  assert(!saveAudioSettings({ volume: 10, muted: true }))
  assert(!recordMatch(session, status, null))
  assert(!setEquipment('mage', 'weapon', 'cinder-rod'))
  assert.equal(mem.get(saveKey), future)
  // An adventure-only class must not make a single competitive network request or replace a valid receipt.
  globalThis.sessionStorage = { ...storage, removeItem: k => mem.delete(k) }
  const pendingKey = 'ruby-survivors-pending-result'
  const legitimatePending = { session: { ...competitive, ...online, game: { classId: 'mage', seed: 10, replay: { ticks: 60, commands: [], choices: [] } } }, status, player: 'P' }
  savePendingResult(legitimatePending)
  assert.equal(readPendingResult().session.game.classId, 'mage')
  const injectedPending = { ...legitimatePending, session: { ...legitimatePending.session, game: { ...legitimatePending.session.game, classId: 'archer' } }, status: archerStatus }
  const pendingRaw = mem.get(pendingKey)
  savePendingResult(injectedPending)
  assert.equal(mem.get(pendingKey), pendingRaw)
  mem.set(pendingKey, JSON.stringify(injectedPending))
  assert.equal(readPendingResult(), null)
  mem.set(pendingKey, pendingRaw)
  globalThis.fetch = async () => { assert.fail('archer must not contact competitive server') }
  await assert.rejects(beginSession('competitive', 'P', 'archer'), /aventura/)
  await assert.rejects(openMatch('P', 'archer', 'test'), /aventura/)
  await assert.rejects(finalize(injectedPending.session, archerStatus, assert.fail), /incompatível/)
  await assert.rejects(finishSession(injectedPending.session, archerStatus, 'P', assert.fail), /incompatível/)
  assert.equal(mem.get(pendingKey), pendingRaw)
  await assert.rejects(beginSession('competitive', 'P', 'necromancer'), /aventura/)
  await assert.rejects(openMatch('P', 'necromancer', 'test'), /aventura/)
  const necromancerPending = { ...injectedPending, session: { ...injectedPending.session, game: { ...injectedPending.session.game, classId: 'necromancer' } }, status: necromancerStatus }
  savePendingResult(necromancerPending)
  assert.equal(mem.get(pendingKey), pendingRaw)
  mem.set(pendingKey, JSON.stringify(necromancerPending))
  assert.equal(readPendingResult(), null)
  mem.set(pendingKey, pendingRaw)
  await assert.rejects(finalize(necromancerPending.session, necromancerStatus, assert.fail), /incompatível/)
  await assert.rejects(finishSession(necromancerPending.session, necromancerStatus, 'P', assert.fail), /incompatível/)
  assert.equal(mem.get(pendingKey), pendingRaw)
  globalThis.fetch = async () => Response.json({ results: [{ classId: 'mage' }, { classId: 'archer' }, { classId: 'necromancer' }, { classId: 'knight' }] })
  assert.deepEqual((await loadRanking()).map(row => row.classId), ['mage', 'knight'])
  mem.set(saveKey, raw)
  const cemeterySession = { ...session, localId: 'cemetery', game: { ...session.game, mapId: 'condemnedCemetery' } }
  const cemeteryStatus = { ...status, kills: 0, loot: [{ itemId: 'iron-pendant', quantity: 1 }, { itemId: 'garnet-loop', quantity: 1 }] }
  assert(recordMatch(cemeterySession, cemeteryStatus, null))
  const afterCemetery = JSON.stringify(readPlayerSave().data)
  assert(recordMatch(cemeterySession, cemeteryStatus, null))
  assert.equal(JSON.stringify(readPlayerSave().data), afterCemetery)
  assert(!recordMatch({ ...session, localId: 'classic-with-chests' }, cemeteryStatus, null))
  assert(!recordMatch({ ...cemeterySession, localId: 'third-chest' }, { ...cemeteryStatus, loot: [{ itemId: 'iron-pendant', quantity: 3 }] }, null))
  assert(!recordMatch({ ...cemeterySession, localId: 'unexpected-chest' }, { ...cemeteryStatus, loot: [{ itemId: 'ember-band', quantity: 1 }] }, null))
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
  globalThis.localStorage=storage
  const legacyV5={...saved,version:5};delete legacyV5.talents
  mem.set(saveKey,JSON.stringify(legacyV5))
  assert.deepEqual(readPlayerSave().data.history,saved.history)
  assert.deepEqual(readPlayerSave().data.equipment,saved.equipment)
  assert.equal(characterProgress(readPlayerSave().data,'knight').level,1)
  assert(!updateTalents('knight',{nodes:['sentinel:1'],core:null}))
  assert(!equipTalentKit('mage',['rubyLance','ashSeal']))
  const earned={...session,localId:'tree-xp'}
  assert(recordMatch(earned,{...status,kills:400,bossesDefeated:0},null))
  const xp=characterProgress(readPlayerSave().data,'mage')
  assert(xp.level>=15)
  assert(recordMatch(earned,{...status,kills:400,bossesDefeated:0},null))
  assert.deepEqual(characterProgress(readPlayerSave().data,'mage'),xp)
  assert(!updateTalents('mage',{nodes:['arcanist:2'],core:null}))
  assert(!updateTalents('mage',{nodes:['sentinel:1'],core:null}))
  const build={nodes:['arcanist:1','arcanist:2','pyroclast:1'],core:'arcanist'}
  assert(updateTalents('mage',build));assert(equipTalentKit('mage',['rubyLance','ashSeal']))
  const v6=readPlayerSave().data
  mem.set(saveKey,JSON.stringify({...v6,version:6,weaponPlans:undefined}))
  assert.deepEqual(readPlayerSave().data,v6)
  assert(setWeaponPlan('mage',['ray']))
  assert(!setWeaponPlan('knight',['axe']))
  assert(!setWeaponPlan('mage',['axe']))
  const expedition=await beginSession('adventure','','mage')
  assert.deepEqual(expedition.game.weaponPlan,['ray'])
  assert(Object.isFrozen(expedition.game.weaponPlan))
  assert.deepEqual(expedition.game.activeLoadout,['rubyLance','ashSeal'])
  assert.deepEqual(expedition.game.talents,{...build,level:xp.level})
  assert(Object.isFrozen(expedition.game.talents.nodes))
  assert(updateTalents('mage',{nodes:[],core:null}))
  assert.deepEqual(readPlayerSave().data.talents.mage.kit,['runicShard','ashSeal'])
  assert.deepEqual(expedition.game.talents.nodes,build.nodes)
  assert(!recordMatch({...online,id:'tree-injected',game:{...online.game,talents:expedition.game.talents}},status,100))
  const regional=await beginSession('adventure','','knight','abyssalMines')
  const objectives=['western-core','eastern-core','mine-forge']
  const outcome={...status,classId:'knight',ended:true,hybrid:{objectives,elites:1}}
  assert(!recordMatch(regional,{...outcome,ended:false},null))
  assert(!recordMatch(regional,{...outcome,hybrid:{objectives:['unknown'],elites:1}},null))
  const beforeMastery=readPlayerSave().data
  assert(recordMatch(regional,outcome,null));assert(recordMatch(regional,outcome,null))
  const mastered=readPlayerSave().data
  assert.equal(characterProgress(mastered,'knight').xp,267)
  assert.deepEqual(adventureReceiptProgress(mastered,regional.localId),{xp:267,level:3,gained:267,levels:2})
  assert.equal(expedition.game.replay.refinementVersion,1)
  const capped={history:[{id:'adventure:cap1',mode:'adventure',classId:'mage',kills:579,seconds:0,bosses:0,survived:false},{id:'adventure:cap2',mode:'adventure',classId:'mage',kills:10,seconds:0,bosses:0,survived:false}]}
  assert.deepEqual(adventureReceiptProgress(capped,'cap2'),{xp:2900,level:30,gained:5,levels:1})
  assert.deepEqual(characterProgress(mastered,'mage'),characterProgress(beforeMastery,'mage'))
  assert(mastered.unlocks.includes('region:abyssalMines:mastered'))
  const quantity=data=>data.inventory.find(i=>i.itemId==='husk-coat')?.quantity??0
  assert.equal(quantity(mastered),quantity(beforeMastery)+1)
  const another=await beginSession('adventure','','archer','abyssalMines')
  assert(recordMatch(another,{...outcome,classId:'archer'},null))
  assert.equal(quantity(readPlayerSave().data),quantity(mastered))
  assert(!recordMatch({...online,id:'hybrid-injected',game:{...online.game,weaponPlan:[]}},status,100))
  assert(!recordMatch({...online,id:'refinement-injected',game:{...online.game,replay:{refinementVersion:1}}},status,100))
  console.log('OK: save v7, v1-v6 migrations, unique adventure XP, talent prerequisites, respec, frozen kit and competitive isolation.')
} finally { await vite.close() }
