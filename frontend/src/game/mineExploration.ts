import rules from './rules.json'
import { mineBridges } from './maps'
import type { MapDefinition } from './maps'
import type { Vector } from './movement'
import type { Survival } from './survival'
import type { Progress } from './combat'
import { heal } from './loot'
import { effect } from './effects'
import { wallFraction } from './mapCollision'
import { claimObjective } from './hybridProgression'

export const mineRules={ triggerRadius:108, blastRadius:86, warningTicks:Math.round(1.4*rules.hz), burstTicks:Math.round(.35*rules.hz), cooldownTicks:7*rules.hz, damage:20 } as const
type Phase='ready'|'warning'|'burst'|'cooldown'
type Crystal={phase:Phase;until:number}
export function createMine(map:MapDefinition){
  return map.id==='abyssalMines'?{cores:[false,false],stabilized:false,crystals:mineBridges.map(()=>({phase:'ready',until:0} as Crystal)),nearby:-1}:undefined
}
export type MineState=NonNullable<ReturnType<typeof createMine>>
const near=(a:Vector,b:Vector,r:number)=>(a.x-b.x)**2+(a.y-b.y)**2<=r*r
export const minePoint=(map:MapDefinition,id:string)=>map.pointsOfInterest.find(p=>p.id===id)!
export const minePhase=(state:{readonly stabilized:boolean;readonly crystals:readonly Readonly<Crystal>[]},i:number)=>state.stabilized?'stable':state.crystals[i].phase

// The blast is triggered by the player's approach, not an absolute clock. Once armed,
// it detonates even if the player retreats; a single damage check uses the normal hurt pipeline.
export function mineDamage(state:MineState,map:MapDefinition,player:Vector,elapsed:number){
  state.nearby=-1
  if(state.stabilized)return 0
  const tick=Math.round(elapsed*rules.hz)
  let damage=0
  for(let i=0;i<mineBridges.length;i++){
    const c=state.crystals[i],p=minePoint(map,mineBridges[i].id)
    if(near(player,p,mineRules.triggerRadius+24))state.nearby=i
    if(c.phase==='ready'&&near(player,p,mineRules.triggerRadius)){
      c.phase='warning';c.until=tick+mineRules.warningTicks
    }else if(c.phase==='warning'&&tick>=c.until){
      c.phase='burst';c.until=tick+mineRules.burstTicks
      if(near(player,p,mineRules.blastRadius+rules.survival.radius))damage=Math.max(damage,mineRules.damage)
    }else if(c.phase==='burst'&&tick>=c.until){
      c.phase='cooldown';c.until=tick+mineRules.cooldownTicks
    }else if(c.phase==='cooldown'&&tick>=c.until){c.phase='ready';c.until=0}
  }
  return damage
}

export function updateMineEvents(combat:Progress,survival:Survival,player:Vector){
  const s=survival.mine
  if(!s||survival.ended||s.stabilized)return
  const reach=(id:string,r:number)=>{const p=minePoint(survival.map,id);return near(player,p,r)&&wallFraction(survival.map,player,p)===1}
  for(const [i,id] of ['western-core','eastern-core'].entries())if(!s.cores[i]&&reach(id,38)){
    s.cores[i]=true;claimObjective(combat,id);effect(combat,player,'collect',.7)
  }
  if(s.cores.every(Boolean)&&reach('mine-forge',44)){
    s.stabilized=true;s.nearby=-1
    claimObjective(combat,'mine-forge',8)
    heal(combat,survival,combat.maxHealth*.25)
    survival.buffs.protection=Math.max(survival.buffs.protection,survival.elapsed+15)
    effect(combat,player,'collect',.8)
  }
}

export function mineHint(state:Readonly<{cores:readonly boolean[];stabilized:boolean;crystals:readonly Readonly<Crystal>[];nearby:number}>,elapsed:number){
  if(state.stabilized)return 'Forja ativa • pontes estabilizadas.'
  if(state.nearby>=0){
    const c=state.crystals[state.nearby]
    if(c.phase==='warning')return `Cristal instável! Explosão em ${Math.max(.1,(Math.ceil((c.until-Math.round(elapsed*rules.hz))/rules.hz*10)/10)).toFixed(1)} s — atravesse ou recue.`
    if(c.phase==='burst')return 'Descarga do rubi!'
    if(c.phase==='cooldown')return 'Cristal descarregado • janela para atravessar.'
  }
  if(!state.cores[0])return 'Núcleo do Eco a oeste • escolha uma ponte.'
  if(!state.cores[1])return 'Núcleo Abissal a leste • atravesse a fenda.'
  return 'Dois núcleos reunidos • retorne à forja central.'
}
