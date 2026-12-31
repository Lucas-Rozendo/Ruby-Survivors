import rules from './rules.json'
import type { Progress } from './combat'
import type { MapId } from './maps'
import type { EquipmentId } from './equipment'

export const expeditionThresholds=[8,14,20,26,34] as const
export const expeditionInterval=60*rules.hz
export const regionObjectives={
  condemnedCemetery:['grave-chest','memory-altar','hidden-ossuary','mourning-altar'],
  cursedForest:['sap-totem','veil-totem','dew-spring'],
  abyssalMines:['western-core','eastern-core','mine-forge'],
  crimsonCatacombs:['vow-seal','eclipse-seal','crimson-reliquary'],
} as const satisfies Partial<Record<MapId,readonly string[]>>
export const regionRewards={condemnedCemetery:'iron-pendant',cursedForest:'ash-treads',abyssalMines:'husk-coat',crimsonCatacombs:'garnet-loop'} as const satisfies Record<keyof typeof regionObjectives,EquipmentId>
export type ObjectiveRegion=keyof typeof regionObjectives
export function objectivesFor(map?:MapId): readonly string[] {
  return map&&Object.hasOwn(regionObjectives,map)?regionObjectives[map as ObjectiveRegion]:[]
}
export function validObjectives(map:MapId|undefined,value:unknown):value is string[] {
  const allowed=objectivesFor(map)
  return Array.isArray(value)&&value.length<=allowed.length&&new Set(value).size===value.length&&value.every(id=>allowed.includes(id))
}
export function masteredRegion(map:MapId|undefined,objectives:readonly string[]):map is ObjectiveRegion {
  const required=objectivesFor(map)
  return required.length>0&&required.every(id=>objectives.includes(id))
}
export const regionUnlock=(map:ObjectiveRegion)=>`region:${map}:mastered`
export function createHybrid(){return {lastOfferTick:0,objectives:[] as string[],elites:0}}
export function claimObjective(combat:Progress,id:string,points=4){
  const state=combat.hybrid
  if(!state||state.objectives.includes(id))return
  state.objectives.push(id)
  combat.xp+=points
}
export const expeditionXp=(level:number)=>expeditionThresholds[Math.min(level-1,expeditionThresholds.length-1)]
export const permanentXpCap=2900
export type PermanentReward={kills:number;seconds:number;bosses:number;survived:boolean;elites?:number;objectives?:readonly string[];mapId?:MapId}
export function permanentXp(reward:PermanentReward){
  return Math.min(permanentXpCap,reward.kills*5+Math.floor(reward.seconds/12)+reward.bosses*80+(reward.survived?100:0)
    +(reward.elites??0)*15+(reward.objectives?.length??0)*25+(masteredRegion(reward.mapId,reward.objectives??[])?50:0))
}
