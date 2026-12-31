import { isClassId, isCompetitiveClassId } from '../game/classes'
import type { ClassId } from '../game/classes'
import { classicGameMap } from '../game/session'
import { isMapId } from '../game/maps'
import type { MapId } from '../game/maps'
import type { Session } from '../game/session'
import type { MatchStatus } from '../game/matchStatus'
import { emptyEquipment, starterInventory, validEquipment } from '../game/equipment'
import type { EquipmentId, EquipmentLoadout, EquipmentSlot } from '../game/equipment'
import { validRewards, cemeteryChestRewards } from '../game/equipmentLoot'
import type { EquipmentReward } from '../game/equipmentLoot'
import { emptyTalents, validTalentSnapshot, validTalentKit } from '../game/talents'
import type { CharacterTalents, TalentBuild, TalentSnapshot } from '../game/talents'
import { defaultActives } from '../game/activeSkills'
import { permanentXp, permanentXpCap, validObjectives, masteredRegion, regionUnlock, regionRewards } from '../game/hybridProgression'
import { validWeaponPlan } from '../game/weapons'
import type { WeaponChoice } from '../game/weapons'

export const saveKey = 'ruby-survivors.player-save'
export const legacyAudioKey = 'ruby-survivors.audio'
export const invalidSaveKey = saveKey + '.invalid'
export const saveVersion = 7

export type AudioSettings = { volume: number; muted: boolean }
export type MatchRecord = {
  id: string; mode: Session['mode']; classId: ClassId; finishedAt: number
  seconds: number; kills: number; level: number; bosses: number; survived: boolean; score: number | null
  loot?: EquipmentReward[]
  mapId?: MapId
  elites?: number
  objectives?: string[]
}
export type PlayerSave = {
  version: typeof saveVersion
  progress: { matches: number; victories: number; seconds: number; kills: number; bosses: number; bestLevel: number }
  unlocks: string[]
  settings: { audio: AudioSettings }
  history: MatchRecord[]
  inventory: { itemId: string; quantity: number }[]
  equipment: Record<ClassId, EquipmentLoadout>
  talents: Record<ClassId, CharacterTalents>
  weaponPlans: Record<ClassId, readonly WeaponChoice[]>
}
const emptyWeaponPlans=():PlayerSave['weaponPlans']=>({mage:[],knight:[],archer:[],necromancer:[]})
const emptyTrees = () => ({mage:emptyTalents('mage'),knight:emptyTalents('knight'),archer:emptyTalents('archer'),necromancer:emptyTalents('necromancer')})

// Derive permanent progression from the existing unique adventure receipts, including older saves.
export function characterProgress(data: Pick<PlayerSave,'history'>, hero: ClassId) {
  const xp=data.history.filter(r=>r.mode==='adventure'&&r.classId===hero).reduce((sum,r)=>Math.min(permanentXpCap,sum+permanentXp(r)),0)
  return {xp,level:1+Math.floor(xp/100)}
}
export function adventureReceiptProgress(data:Pick<PlayerSave,'history'>,localId:string){
  const index=data.history.findIndex(record=>record.id===`adventure:${localId}`&&record.mode==='adventure')
  if(index<0)return undefined
  const record=data.history[index]
  const before=characterProgress({history:data.history.slice(0,index)},record.classId)
  const after=characterProgress({history:data.history.slice(0,index+1)},record.classId)
  return {...after,gained:after.xp-before.xp,levels:after.level-before.level}
}
export function characterBuild(data: PlayerSave, hero: ClassId): TalentSnapshot {
  const {nodes,core}=data.talents[hero]
  return {level:characterProgress(data,hero).level,nodes:[...nodes],core}
}
export function updateTalents(hero: ClassId, build: TalentBuild) {
  return updatePlayerSave(data=>{
    const snapshot={...build,level:characterProgress(data,hero).level}
    if(!validTalentSnapshot(hero,snapshot)) throw Error('Talentos inválidos')
    const kit=data.talents[hero].kit
    data.talents[hero]={nodes:[...build.nodes],core:build.core,kit:validTalentKit(hero,build,kit)?kit:defaultActives(hero)}
  })
}
export function equipTalentKit(hero: ClassId, kit: CharacterTalents['kit']) {
  return updatePlayerSave(data=>{
    if(!validTalentKit(hero,data.talents[hero],kit)) throw Error('Habilidade bloqueada')
    data.talents[hero]={...data.talents[hero],kit:[...kit] as CharacterTalents['kit']}
  })
}
export function setWeaponPlan(hero:ClassId,plan:readonly WeaponChoice[]){
  return updatePlayerSave(data=>{
    if(!validWeaponPlan(hero,characterProgress(data,hero).level,plan))throw Error('Invalid weapon plan')
    data.weaponPlans[hero]=[...plan]
  })
}

const defaultAudio = (): AudioSettings => ({ volume: 50, muted: false })
export function newPlayerSave(): PlayerSave {
  return {
    version: saveVersion,
    progress: { matches: 0, victories: 0, seconds: 0, kills: 0, bosses: 0, bestLevel: 0 },
    unlocks: ['class:mage', 'class:knight', 'class:archer', 'class:necromancer'], settings: { audio: defaultAudio() }, history: [], inventory: starterInventory(),
    equipment: { mage: emptyEquipment(), knight: emptyEquipment(), archer: emptyEquipment(), necromancer: emptyEquipment() },
    talents: emptyTrees(),
    weaponPlans: emptyWeaponPlans(),
  }
}

const object = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const count = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0
const identifier = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 160
function validAudio(v: unknown): v is AudioSettings {
  return object(v) && typeof v.volume === 'number' && Number.isFinite(v.volume)
    && v.volume >= 0 && v.volume <= 100 && typeof v.muted === 'boolean'
}
function validRecord(v: unknown): v is MatchRecord {
  return object(v) && identifier(v.id) && (v.mode === 'adventure' || v.mode === 'competitive')
    && (v.mode === 'competitive' ? isCompetitiveClassId(v.classId) : isClassId(v.classId)) && count(v.finishedAt)
    && count(v.seconds) && count(v.kills) && count(v.level) && v.level > 0 && count(v.bosses)
    && typeof v.survived === 'boolean' && (v.mode === 'adventure' ? v.score === null : count(v.score))
    && (v.mapId === undefined || (v.mode === 'adventure' && isMapId(v.mapId)))
    && ((v.elites===undefined&&v.objectives===undefined)||(v.mode==='adventure'&&count(v.elites)&&v.elites+v.bosses<=v.kills&&validObjectives(v.mapId as MapId|undefined,v.objectives)))
    && (v.loot === undefined || (v.mode === 'adventure' && validRewards(v.loot, v.kills, v.mapId === 'condemnedCemetery' ? cemeteryChestRewards : [])))
}
function validSave(v: unknown): v is PlayerSave {
  if (!object(v) || v.version !== saveVersion || !object(v.progress) || !object(v.settings)) return false
  const p = v.progress
  return count(p.matches) && count(p.victories) && p.victories <= p.matches && count(p.seconds)
    && count(p.kills) && count(p.bosses) && count(p.bestLevel) && validAudio(v.settings.audio)
    && Array.isArray(v.unlocks) && v.unlocks.every(identifier) && new Set(v.unlocks).size === v.unlocks.length
    && Array.isArray(v.history) && v.history.every(validRecord)
    && new Set(v.history.map(r => r.id)).size === v.history.length
    && Array.isArray(v.inventory) && v.inventory.every(i => object(i) && identifier(i.itemId) && count(i.quantity) && i.quantity > 0)
    && new Set(v.inventory.map(i => i.itemId)).size === v.inventory.length
    && object(v.equipment) && Object.keys(v.equipment).length === 4
    && validEquipment(v.equipment.mage, 'mage', v.inventory)
    && validEquipment(v.equipment.knight, 'knight', v.inventory)
    && validEquipment(v.equipment.archer, 'archer', v.inventory)
    && validEquipment(v.equipment.necromancer, 'necromancer', v.inventory)
    && object(v.talents) && Object.keys(v.talents).length===4
    && object(v.weaponPlans) && Object.keys(v.weaponPlans).length===4
    && (['mage','knight','archer','necromancer'] as const).every(hero=>{
      const tree=(v.talents as Record<string,unknown>)[hero]
      return object(tree)&&validTalentSnapshot(hero,{...tree,level:characterProgress({history:v.history as MatchRecord[]},hero).level})
        &&validTalentKit(hero,tree as CharacterTalents,tree.kit)
        &&validWeaponPlan(hero,characterProgress({history:v.history as MatchRecord[]},hero).level,(v.weaponPlans as Record<string,unknown>)[hero])
    })
}

// Each future schema version must add a migration from its predecessor here,
// then validate the migrated result. Never downgrade or overwrite a newer version.
const migrations: Partial<Record<number, (data: unknown) => unknown>> = {
  1: value => {
    if (!object(value) || !Array.isArray(value.inventory)
      || !value.inventory.every(i => object(i) && identifier(i.itemId) && count(i.quantity) && i.quantity > 0)) return value
    return { ...value, version: 2, inventory: starterInventory(value.inventory),
      equipment: { mage: emptyEquipment(), knight: emptyEquipment() } }
  },
  2: value => object(value) ? { ...value, version: 3 } : value,
  3: value => {
    if (!object(value) || !object(value.equipment) || Object.keys(value.equipment).length !== 2
      || !Object.hasOwn(value.equipment, 'mage') || !Object.hasOwn(value.equipment, 'knight')
      || !Array.isArray(value.unlocks) || !value.unlocks.every(identifier)) return value
    return {
      ...value, version: 4,
      unlocks: value.unlocks.includes('class:archer') ? value.unlocks : [...value.unlocks, 'class:archer'],
      equipment: { ...value.equipment, archer: emptyEquipment() },
    }
  },
  4: value => {
    if (!object(value) || !object(value.equipment) || Object.keys(value.equipment).length !== 3
      || !Object.hasOwn(value.equipment, 'mage') || !Object.hasOwn(value.equipment, 'knight')
      || !Object.hasOwn(value.equipment, 'archer')
      || !Array.isArray(value.unlocks) || !value.unlocks.every(identifier)) return value
    return {
      ...value, version: 5,
      unlocks: value.unlocks.includes('class:necromancer') ? value.unlocks : [...value.unlocks, 'class:necromancer'],
      equipment: { ...value.equipment, necromancer: emptyEquipment() },
    }
  },
  5: value => object(value) ? {...value,version:6,talents:emptyTrees()} : value,
  6: value => object(value) ? {...value,version:7,weaponPlans:emptyWeaponPlans()} : value,
}
function decode(raw: string): { data: PlayerSave; migrated: boolean } | 'future' | 'invalid' {
  try {
    let value: unknown = JSON.parse(raw)
    if (!object(value) || !count(value.version)) return 'invalid'
    if (value.version > saveVersion) return 'future'
    let version = value.version
    const migrated = version !== saveVersion
    while (version < saveVersion) {
      const migrate = migrations[version]
      if (!migrate) return 'invalid'
      value = migrate(value)
      if (!object(value) || value.version !== ++version) return 'invalid'
    }
    return validSave(value) ? { data: value, migrated } : 'invalid'
  } catch { return 'invalid' }
}

// The real pre-12.2 format has only a standalone audio preference.
function legacySave(): PlayerSave {
  const data = newPlayerSave()
  try {
    const old: unknown = JSON.parse(localStorage.getItem(legacyAudioKey) ?? 'null')
    if (object(old) && typeof old.volume === 'number' && Number.isFinite(old.volume) && typeof old.muted === 'boolean')
      data.settings.audio = { volume: Math.max(0, Math.min(100, old.volume)), muted: old.muted }
  } catch { /* Invalid legacy settings use defaults. */ }
  return data
}

type LoadState = { data: PlayerSave; state: 'ready' | 'new' | 'invalid' | 'future' | 'unavailable'; raw?: string }
export function readPlayerSave(): LoadState {
  try {
    const raw = localStorage.getItem(saveKey)
    if (raw === null) return { data: legacySave(), state: 'new' }
    const result = decode(raw)
    if (typeof result === 'string') return { data: legacySave(), state: result, raw }
    return { data: result.data, state: 'ready' }
  } catch { return { data: newPlayerSave(), state: 'unavailable' } }
}

// Read the latest data before patching a single section; never write an older
// schema over a newer one. Preserve corrupt bytes before replacing them.
export function updatePlayerSave(update: (data: PlayerSave) => void): boolean {
  const current = readPlayerSave()
  if (current.state === 'future' || current.state === 'unavailable') return false
  try {
    update(current.data)
    if (!validSave(current.data)) return false
    if (current.state === 'invalid') localStorage.setItem(invalidSaveKey, current.raw!)
    localStorage.setItem(saveKey, JSON.stringify(current.data))
    return true
  } catch { return false }
}

export function setEquipment(classId: ClassId, slot: EquipmentSlot, id: EquipmentId | null) {
  return updatePlayerSave(data => {
    const next = { ...data.equipment[classId], [slot]: id }
    if (!validEquipment(next, classId, data.inventory)) throw Error('Invalid equipment')
    data.equipment[classId] = next
  })
}

export function recordMatch(session: Session, status: MatchStatus, score: number | null): boolean {
  if (session.mode === 'competitive' && !classicGameMap(session.game)) return false
  const hybrid=session.mode==='adventure'&&session.game.weaponPlan!==undefined
  if(hybrid&&(!status.ended||!status.hybrid))return false
  const record: MatchRecord = {
    id: session.mode === 'competitive' ? `competitive:${session.id}` : `adventure:${session.localId}`,
    mode: session.mode, classId: session.game.classId, finishedAt: Date.now(),
    seconds: status.seconds, kills: status.kills, level: status.level, bosses: status.bossesDefeated,
    survived: status.health > 0, score,
    ...(session.mode === 'adventure' && session.game.mapId && session.game.mapId !== 'classic' ? { mapId: session.game.mapId } : {}),
    ...(session.mode === 'adventure' && status.loot !== undefined ? { loot: status.loot } : {}),
    ...(hybrid&&status.hybrid?{elites:status.hybrid.elites,objectives:[...status.hybrid.objectives]}:{}),
  }
  if (status.classId !== record.classId || !validRecord(record)) return false
  return updatePlayerSave(data => {
    if (data.history.some(item => item.id === record.id)) return
    // Write the collected items and the receipt together, once per completed run.
    const rewards=[...(record.loot??[])]
    if(masteredRegion(record.mapId,record.objectives??[])&&!data.unlocks.includes(regionUnlock(record.mapId))){
      data.unlocks.push(regionUnlock(record.mapId))
      rewards.push({itemId:regionRewards[record.mapId],quantity:1})
    }
    for (const item of rewards) {
      const existing = data.inventory.find(i => i.itemId === item.itemId)
      if (existing) existing.quantity += item.quantity
      else data.inventory.push({ ...item })
    }
    data.history.push(record)
    const p = data.progress
    p.matches++; p.victories += Number(record.survived); p.seconds += record.seconds
    p.kills += record.kills; p.bosses += record.bosses; p.bestLevel = Math.max(p.bestLevel, record.level)
  })
}
