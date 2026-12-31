// Run from the frontend directory. Use Vite's TS/JSON resolution without a browser or an HTTP server.
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true } })
const load = file => vite.ssrLoadModule('/src/' + file + '.ts')
try {
  const { finalize } = await load('services/matches')
  const { beginSession, finishSession } = await load('services/matchFlow')
  const { readPendingResult, saveAudioSettings, readAudioSettings } = await load('services/storage')
  const { readPlayerSave, setEquipment } = await load('services/playerSave')
  const rules = JSON.parse(readFileSync('src/game/rules.json'))
  const { createMatch, choose } = await load('game/match')
  const { inventoryStats, matchStatus, hudChanged } = await load('game/matchStatus')
  const { equippedStats } = await load('game/combat')
  const { furyScale, agilityScale } = await load('game/rareDrops')
  for (const [classId, weapons] of Object.entries(rules.weaponsByClass)) {
    for (const weapon of weapons) {
      const m = createMatch(2, classId)
      const { combat, survival } = m
      const initial = matchStatus(combat, survival)
      const pick = id => {
        combat.offers = [id]
        assert(choose(m, id))
      }
      const upgrades = classId === 'mage' ? ['double', 'pierce'] : ['arc']
      for (const id of [...upgrades, 'power', 'crit', 'ward', 'power', 'ward', weapon,
        'weaponReach', 'weaponTempo', 'weaponForce']) pick(id)
      assert(!choose(m, 'power'))
      assert.deepEqual(initial.acquired, {})
      survival.buffs.fury = survival.buffs.agility = 5
      const snapshot = matchStatus(combat, survival)
      assert.deepEqual(Object.keys(snapshot.acquired), [...upgrades, 'power', 'crit', 'ward'])
      assert.equal(snapshot.acquired.ward, 2)
      assert.equal(snapshot.acquired.power, 2)
      assert.equal(snapshot.weapon.id, weapon)
      const stats = inventoryStats(snapshot)
      const actual = equippedStats(combat)
      for (const k of ['projectiles', 'range', 'width', 'blast', 'arc']) assert.equal(stats[k], actual[k])
      assert.equal(stats.damage, actual.damage * furyScale(true))
      assert.equal(stats.attacksPerSecond, agilityScale(true) / actual.interval)
      assert.equal(stats.crit, rules.progression.criticalChance + rules.upgrades.crit.bonus)
      survival.elapsed = 5
      assert.equal(inventoryStats(matchStatus(combat, survival)).damage, actual.damage)
    }
  }
  console.log('OK: inventory, weapons, conversions, evolution, buffs and reserves.')
  const { PauseInventory } = await vite.ssrLoadModule('/src/components/PauseInventory.tsx')
  const build = createMatch(42, 'mage')
  const renderInventory = () => renderToStaticMarkup(createElement(PauseInventory, { status: matchStatus(build.combat, build.survival) }))
  const emptyInventory = renderInventory()
  assert(emptyInventory.includes('Ruby Storm') && (emptyInventory.match(/Espaço vazio/g) ?? []).length === 3)
  for (const id of ['runicShard', 'orbit', 'ironSigil', 'specialAttunement']) {
    build.combat.offers = [id]
    assert(choose(build, id))
  }
  const equippedInventory = renderInventory()
  for (const name of ['Estilhaço Rúnico', 'Crystal Orbit', 'Sigilo de Ferro', 'Ruby Storm']) assert(equippedInventory.includes(name))
  assert(!equippedInventory.includes('Espaço vazio'))
  assert(equippedInventory.includes('Nível 2') && equippedInventory.includes('120%'))
  console.log('OK: equipped and empty skill slots in pause inventory.')
  const { specializationChoices, specializations, specializationLevel } = await load('game/specializations')
  const { offerLevel, xpForLevel } = await load('game/progression')
  const { GameArena } = await vite.ssrLoadModule('/src/components/GameArena.tsx')
  const { defaultActives } = await load('game/activeSkills')
  const kit=defaultActives('mage')
  const activeMatch=createMatch(12,'mage',undefined,true,true,'classic',false,false,false,true,kit)
  const activeStatus=matchStatus(activeMatch.combat,activeMatch.survival)
  const activeBar=renderToStaticMarkup(createElement(GameArena,{game:{seed:12,classId:'mage',activeLoadout:kit,replay:{ticks:0,commands:[],choices:[]}},player:'',onStatus:()=>{},...activeStatus,specialReady:false,manualPause:false,adventureLoot:true}))
  assert(activeBar.includes('Barra de habilidades')&&activeBar.includes('Estilhaço Rúnico')&&activeBar.includes('Selo de Cinzas')&&activeBar.includes('Recarga'))
  const { ResultPage } = await vite.ssrLoadModule('/src/pages/PreviewPages.tsx')
  const resultMarkup = renderToStaticMarkup(createElement(ResultPage, { player: '', mode: 'adventure', result: {...activeStatus, health: 0}, score: null, home: () => {}, retry: () => {}, ranking: () => {} }))
  assert(resultMarkup.includes('data-outcome="defeat"') && resultMarkup.includes('result-portrait') && resultMarkup.includes('Espólios da aventura'))
  const {HomePage}=await vite.ssrLoadModule('/src/pages/HomePage.tsx')
  const noop=()=>{}
  const homeProps={player:'',setPlayer:noop,play:noop,offlineReady:null,ranking:noop,equipment:noop,classId:'mage',setClassId:noop,mapId:'classic',setMapId:noop,activeKit:kit,setActiveKit:noop,setBuild:noop}
  const lockedTree=renderToStaticMarkup(createElement(HomePage,{...homeProps,build:{level:1,nodes:[],core:null}}))
  const unlockedTree=renderToStaticMarkup(createElement(HomePage,{...homeProps,build:{level:5,nodes:['arcanist:1','arcanist:2'],core:'arcanist'}}))
  assert(lockedTree.includes('Árvore de habilidades')&&lockedTree.includes('Piromancia')&&!lockedTree.includes('<option value="rubyLance"'))
  assert(unlockedTree.includes('<option value="rubyLance"')&&unlockedTree.includes('Núcleo escolhido'))
  for (const [classId, ids] of Object.entries(specializationChoices)) {
    const adventure = createMatch(161, classId, undefined, true, true)
    const { combat, survival } = adventure
    assert(renderToStaticMarkup(createElement(PauseInventory, { status: matchStatus(combat, survival) }))
      .includes('Especialização disponível no nível 5'))
    combat.level = specializationLevel - 1
    combat.xp = xpForLevel(combat.level)
    offerLevel(combat, adventure.position)
    const status = matchStatus(combat, survival)
    const modal = renderToStaticMarkup(createElement(GameArena, {
      game: { seed: 161, classId, replay: { ticks: 0, commands: [], choices: [] } }, player: '', onStatus: () => {},
      ...status, upgradeRanks: status.upgradeRanks, specialReady: false, manualPause: false, adventureLoot: true,
    }))
    assert(modal.includes('Especialização de classe'))
    for (const id of ids) assert(modal.includes(specializations[id].name) && modal.includes(specializations[id].special))
    assert(choose(adventure, ids[1]))
    const selected = renderToStaticMarkup(createElement(PauseInventory, { status: matchStatus(combat, survival) }))
    assert(selected.includes(specializations[ids[1]].name) && selected.includes(specializations[ids[1]].special))
  }
  const necromancerBuild = createMatch(42, 'necromancer', undefined, true, true)
  const originalNecromancerStatus = matchStatus(necromancerBuild.combat, necromancerBuild.survival)
  assert.equal(originalNecromancerStatus.summonCount, 0)
  assert.equal(originalNecromancerStatus.summonLimit, 4)
  necromancerBuild.combat.level = specializationLevel - 1
  necromancerBuild.combat.xp = xpForLevel(necromancerBuild.combat.level)
  offerLevel(necromancerBuild.combat, necromancerBuild.position)
  assert(choose(necromancerBuild, 'bonewarden'))
  const specialized = matchStatus(necromancerBuild.combat, necromancerBuild.survival)
  assert.equal(specialized.summonLimit, 6)
  assert(hudChanged(originalNecromancerStatus, necromancerBuild.combat, necromancerBuild.survival))
  const { raiseFromHit } = await load('game/necromancy')
  raiseFromHit(necromancerBuild.combat.necromancy, necromancerBuild.position, 0, necromancerBuild.combat.specialization)
  assert.equal(matchStatus(necromancerBuild.combat, necromancerBuild.survival).summonCount, 1)
  assert(hudChanged(specialized, necromancerBuild.combat, necromancerBuild.survival))
  console.log('OK: three specialization cards per class; selected specialization and summons in pause, HUD count/cap refresh.')
  const memory = new Map()
  globalThis.localStorage = globalThis.sessionStorage = {
    getItem: k => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v), removeItem: k => memory.delete(k),
  }
  const key = 'ruby-survivors-pending-result'
  const status = { classId: 'mage', health: 0, seconds: 1, kills: 0, level: 1, bossesDefeated: 0, ended:true, hybrid:{objectives:[],elites:0} }
  const legacy = JSON.stringify({ session: { id: 'old', classId: 'mage', seed: 2,
    replay: { ticks: 60, commands: [], choices: [] } }, status, player: 'A' })
  memory.set(key, legacy)
  assert.equal(readPendingResult().session.game.seed, 2)
  const calls = []
  globalThis.fetch = async (url, options) => {
    calls.push([url, JSON.parse(options.body)])
    return Response.json({ id: 'test', classId: 'mage', seed: 2, config: rules })
  }
  const onlineFetch = globalThis.fetch
  globalThis.fetch = async () => { calls.push('unexpected'); throw Error('offline') }
  await assert.rejects(beginSession('competitive', 'Arqueiro', 'archer'), /somente na aventura/)
  const archerAdventure = await beginSession('adventure', '', 'archer')
  assert.equal(archerAdventure.game.classId, 'archer')
  assert.deepEqual(archerAdventure.game.activeLoadout,defaultActives('archer'))
  const custom=await beginSession('adventure','','mage','classic',['ashSeal','runicShard'])
  assert.deepEqual(custom.game.activeLoadout,['ashSeal','runicShard']);assert(Object.isFrozen(custom.game.activeLoadout))
  await assert.rejects(beginSession('adventure','','mage','classic',['rubyLance','ashSeal']),/bloqueadas/)
  await assert.rejects(beginSession('adventure','','mage','classic',['ironSweep','ashSeal']),/incompatíveis/)
  assert.equal(archerAdventure.game.equipment.weapon, null)
  await assert.rejects(beginSession('competitive', 'Necromante', 'necromancer'), /somente na aventura/)
  const necromancerAdventure = await beginSession('adventure', '', 'necromancer')
  assert.equal(necromancerAdventure.game.classId, 'necromancer')
  assert.equal(necromancerAdventure.game.equipment.weapon, null)
  assert.equal(calls.length, 0)
  assert(setEquipment('knight', 'weapon', 'oath-blade'))
  assert(setEquipment('mage', 'armor', 'slate-mail'))
  const local = await beginSession('adventure', '', 'knight')
  assert.equal(local.mode, 'adventure')
  assert.equal(local.game.classId, 'knight')
  assert(Number.isInteger(local.game.seed))
  assert(!('id' in local))
  assert.equal(local.game.replay.ticks, 0)
  assert.equal(local.game.equipment.weapon, 'oath-blade')
  assert(Object.isFrozen(local.game.equipment))
  assert(setEquipment('knight', 'weapon', null))
  assert.equal(local.game.equipment.weapon, 'oath-blade')
  await assert.rejects(finalize(local, status, assert.fail), /Sessão incompatível/)

  assert.equal(await finishSession(local, { ...status, classId: 'knight' }, 'A', assert.fail, assert.fail), null)
  assert.equal(readPlayerSave().data.history.length, 1)
  assert.equal(calls.length, 0)
  assert.equal(memory.get(key), legacy)
  globalThis.fetch = onlineFetch
  const online = await beginSession('competitive', 'A', 'mage')
  assert.equal(calls[0][1].mode, 'competitive')
  assert.equal(calls[0][1].rulesVersion, rules.version)
  assert.equal(online.game.seed, 2)
  assert(!('equipment' in online.game))
  assert(!('equipment' in calls[0][1]))
  globalThis.fetch = async () => { throw Error('offline') }
  await assert.rejects(finishSession(online, status, 'A', assert.fail), /offline/)
  assert.equal(readPlayerSave().data.history.length, 1)
  const pending = readPendingResult()
  assert.deepEqual(pending.session, online)
  const pendingBeforeLocal = memory.get(key)
  const offlineRetry = await beginSession('adventure', '', 'mage')
  assert.notEqual(offlineRetry.game.replay, local.game.replay)
  assert.equal(offlineRetry.game.equipment.armor, 'slate-mail')
  await finishSession(offlineRetry, status, '', assert.fail, assert.fail)
  assert.equal(memory.get(key), pendingBeforeLocal)
  await assert.rejects(beginSession('competitive', 'A', 'mage'), /offline/)
  assert.equal(memory.get(key), pendingBeforeLocal)
  globalThis.fetch = async (url, options) => {
    assert.equal(url, '/api/partidas/test/finalizar')
    assert.deepEqual(JSON.parse(options.body), {
      mode: 'competitive', rulesVersion: rules.version, engineVersion: 1, ...online.game.replay,
      result: { classId: 'mage', health: 0, seconds: 1, kills: 0, level: 1, bosses: 0 },
    })
    return Response.json({ result: { score: 42 } }, { status: 409 })
  }
  assert.equal(await finishSession(pending.session, pending.status, 'A', assert.fail, assert.fail), 42)
  assert.equal(await finishSession(pending.session, pending.status, 'A', assert.fail, assert.fail), 42)
  assert.equal(readPlayerSave().data.history.length, 3)
  assert.equal(readPlayerSave().data.history.at(-1).score, 42)
  assert.equal(readPendingResult(), null)
  for (const bad of [{ mode: 'adventure' }, { rulesVersion: 12 }, { engineVersion: 2 }]) {
    memory.set(key, JSON.stringify({ ...pending, session: { ...online, ...bad } }))
    assert.equal(readPendingResult(), null)
  }
  for (const classId of [undefined, 'knight']) {
    memory.set(key, JSON.stringify({ ...pending, status: { ...status, classId } }))
    assert.equal(readPendingResult(), null)
  }
  // New maps are local-only, keep the map in session and replay, and annotate
  // new-map history without changing the legacy v5 or competitive records.
  globalThis.fetch = assert.fail
  assert.equal(local.game.mapId, undefined)
  assert.equal(online.game.replay.mapId, undefined)
  await assert.rejects(beginSession('competitive', 'A', 'mage', 'ruinedCloister'), /somente na aventura/)
  await assert.rejects(beginSession('adventure', '', 'mage', 'unknown'), /Mapa inválido/)
  const mapped = await beginSession('adventure', '', 'mage', 'ruinedCloister')
  assert.equal(mapped.game.mapId, 'ruinedCloister')
  assert.equal(mapped.game.replay.mapId, 'ruinedCloister')
  assert.equal(await finishSession(mapped, status, '', assert.fail, assert.fail), null)
  assert.equal(readPlayerSave().data.history.at(-1).mapId, 'ruinedCloister')
  for (const game of [
    { ...online.game, mapId: 'ruinedCloister' },
    { ...online.game, replay: { ...online.game.replay, mapId: 'ruinedCloister' } },
  ]) {
    const injected = { ...online, game }
    await assert.rejects(finalize(injected, status, assert.fail), /Sessão incompatível/)
    await assert.rejects(finishSession(injected, status, 'A', assert.fail), /Sessão incompatível/)
    memory.set(key, JSON.stringify({ ...pending, session: injected }))
    assert.equal(readPendingResult(), null)
  }
  memory.delete(key)
  console.log('OK: map selection metadata, save history and competitive map injection guard.')
  saveAudioSettings({ volume: 20, muted: true })
  assert.deepEqual(readAudioSettings(), { volume: 20, muted: true })
  console.log('OK: local/competitive isolation, legacy receipts, retry, audio settings.')
} finally {
  await vite.close()
}
