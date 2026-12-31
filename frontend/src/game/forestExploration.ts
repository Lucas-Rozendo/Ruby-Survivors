import rules from './rules.json'
import type { MapDefinition } from './maps'
import type { Vector } from './movement'
import type { Survival } from './survival'
import type { Progress } from './combat'
import { heal } from './loot'
import { effect } from './effects'
import { wallFraction } from './mapCollision'
import { claimObjective } from './hybridProgression'

export const forestRules = { cycle: 8, warningAt: 4.5, strikeAt: 6, cleanseTicks: 2*rules.hz, damage: 14 } as const
export const forestZones = [
  { id: 'thorn-north', radius: 92, offset: 0 },
  { id: 'thorn-east', radius: 92, offset: 3 },
  { id: 'thorn-crossing', radius: 108, offset: 5 },
] as const
export type ForestZone = typeof forestZones[number]
export function createForest(map: MapDefinition) {
  return map.id === 'cursedForest' ? { purified: [false,false], channel: [0,0], hitCycle: [-1,-1,-1], springUsed: false,
    nearby: -1 } : undefined
}
export type ForestState = NonNullable<ReturnType<typeof createForest>>
export function forestPhase(elapsed: number, zone: ForestZone, purified = false) {
  const time = (Math.round(elapsed*rules.hz)/rules.hz + zone.offset)
  const cycle = Math.floor(time/forestRules.cycle), phase = time%forestRules.cycle
  return { cycle, phase: purified ? 'purified' as const : phase>=forestRules.strikeAt ? 'strike' as const : phase>=forestRules.warningAt ? 'warning' as const : 'rest' as const }
}
export const forestPoint = (map: MapDefinition, id: string) => map.pointsOfInterest.find(p=>p.id===id)!
const near = (player: Vector, point: Vector, radius: number) => (player.x-point.x)**2+(player.y-point.y)**2<=radius**2

// One contact per zone/pulse. The normal damage pipeline applies armor, wards and dodge immunity.
export function forestDamage(state: ForestState,map: MapDefinition,player: Vector,elapsed: number) {
  let damage=0
  state.nearby=-1
  forestZones.forEach((zone,i)=>{
    const p=forestPoint(map,zone.id), f=forestPhase(elapsed,zone,state.purified[i])
    if(near(player,p,zone.radius+rules.survival.radius)) {
      state.nearby=i
      if(f.phase==='strike' && state.hitCycle[i]!==f.cycle) {state.hitCycle[i]=f.cycle;damage=Math.max(damage,forestRules.damage)}
    }
  })
  return damage
}

export function updateForestEvents(combat: Progress,survival: Survival,player: Vector) {
  const s=survival.forest
  if(!s||survival.ended)return
  for(let i=0;i<2;i++){
    const zone=forestZones[i],point=forestPoint(survival.map,zone.id)
    if(s.purified[i])continue
    const canChannel=forestPhase(survival.elapsed,zone).phase==='rest' && near(player,point,38) && wallFraction(survival.map,player,point)===1
    s.channel[i]=canChannel?s.channel[i]+1:0
    if(s.channel[i]>=forestRules.cleanseTicks){
      s.purified[i]=true
      claimObjective(combat,i===0?'sap-totem':'veil-totem',6)
      const buff=i===0?'agility':'protection'
      survival.buffs[buff]=Math.max(survival.buffs[buff],survival.elapsed+15)
      effect(combat,point,'collect',.8)
    }
  }
  const spring=forestPoint(survival.map,'dew-spring')
  if(!s.springUsed && survival.health<combat.maxHealth && near(player,spring,40) && wallFraction(survival.map,player,spring)===1){
    s.springUsed=true;claimObjective(combat,'dew-spring',4);heal(combat,survival,combat.maxHealth*.35);effect(combat,spring,'collect',.8)
  }
}

export function forestHint(state: Readonly<{ purified: readonly boolean[]; channel: readonly number[]; springUsed: boolean; nearby: number }>,elapsed: number) {
  if(state.nearby>=0){
    const i=state.nearby,f=forestPhase(elapsed,forestZones[i],state.purified[i])
    if(f.phase==='warning')return 'Raízes prestes a despertar! Saia do círculo.'
    if(f.phase==='strike')return 'Espinhos ativos — contorne a área ou use a esquiva.'
    if(i<2 && !state.purified[i] && state.channel[i]>0)return `Purificação: ${Math.ceil((forestRules.cleanseTicks-state.channel[i])/rules.hz)} s`
  }
  if(!state.purified[0])return 'Totem da Seiva ao norte: aproxime-se durante o repouso por 2 s.'
  if(!state.purified[1])return 'Totem do Véu a leste: purifique durante o repouso.'
  return state.springUsed?'Totens purificados. A raiz central permanece perigosa.':'Totens purificados • fonte de cura a sudoeste.'
}
