import rules from './rules.json'
import type { MapDefinition } from './maps'
import type { Vector } from './movement'
import type { Survival } from './survival'
import type { Progress } from './combat'
import { heal } from './loot'
import { effect } from './effects'
import { wallFraction } from './mapCollision'
import { claimObjective } from './hybridProgression'

export const ritualRules={cycle:6,warningAt:3,strikeAt:4.5,reach:144,halfWidth:36,damage:22} as const
export const rituals=[{id:'vow-ritual',seal:'vow-seal',offset:0},{id:'eclipse-ritual',seal:'eclipse-seal',offset:3}] as const
export function createCatacombs(map:MapDefinition){
  return map.id==='crimsonCatacombs'?{seals:[false,false],hitCycle:[-1,-1],blessed:false,nearby:-1}:undefined
}
export type CatacombState=NonNullable<ReturnType<typeof createCatacombs>>
export const ritualPoint=(map:MapDefinition,id:string)=>map.pointsOfInterest.find(p=>p.id===id)!
export function ritualPhase(elapsed:number,i:number){
  const time=Math.round(elapsed*rules.hz)/rules.hz+rituals[i].offset
  const cycle=Math.floor(time/ritualRules.cycle),phase=time%ritualRules.cycle
  return {cycle,vertical:(cycle+i)%2===1,phase:phase>=ritualRules.strikeAt?'strike' as const:phase>=ritualRules.warningAt?'warning' as const:'rest' as const}
}
export function ritualBeam(point:Vector,vertical:boolean){
  const w=vertical?ritualRules.halfWidth:ritualRules.reach,h=vertical?ritualRules.reach:ritualRules.halfWidth
  return {x:point.x-w,y:point.y-h,width:w*2,height:h*2}
}
const near=(a:Vector,b:Vector,r:number)=>(a.x-b.x)**2+(a.y-b.y)**2<=r*r
export function catacombDamage(s:CatacombState,map:MapDefinition,player:Vector,elapsed:number){
  let damage=0;s.nearby=-1
  rituals.forEach((ritual,i)=>{
    const p=ritualPoint(map,ritual.id),f=ritualPhase(elapsed,i),b=ritualBeam(p,f.vertical),r=rules.survival.radius
    if(Math.abs(player.x-p.x)<=176&&Math.abs(player.y-p.y)<=176)s.nearby=i
    // Circle against the exact rectangular warning footprint; one damage contact per pulse.
    const dx=player.x-Math.max(b.x,Math.min(b.x+b.width,player.x)),dy=player.y-Math.max(b.y,Math.min(b.y+b.height,player.y))
    if(f.phase==='strike'&&s.hitCycle[i]!==f.cycle&&dx*dx+dy*dy<=r*r){s.hitCycle[i]=f.cycle;damage=Math.max(damage,ritualRules.damage)}
  })
  return damage
}
export function updateCatacombEvents(combat:Progress,survival:Survival,player:Vector){
  const s=survival.catacomb;if(!s||survival.ended||s.blessed)return
  const reach=(id:string,r:number)=>{const p=ritualPoint(survival.map,id);return near(player,p,r)&&wallFraction(survival.map,player,p)===1}
  rituals.forEach((ritual,i)=>{
    if(!s.seals[i]&&ritualPhase(survival.elapsed,i).phase==='strike'&&reach(ritual.seal,34)){
      s.seals[i]=true;claimObjective(combat,ritual.seal);effect(combat,player,'collect',.7)
    }
  })
  if(s.seals.every(Boolean)&&reach('crimson-reliquary',42)){
    s.blessed=true;claimObjective(combat,'crimson-reliquary',8);heal(combat,survival,combat.maxHealth*.3)
    survival.buffs.fury=Math.max(survival.buffs.fury,survival.elapsed+20);effect(combat,player,'collect',.8)
  }
}
export function catacombHint(s:{readonly seals:readonly boolean[];readonly blessed:boolean;readonly nearby:number},elapsed:number){
  if(s.nearby>=0){
    const i=s.nearby,f=ritualPhase(elapsed,i),direction=f.vertical?'vertical':'horizontal'
    if(f.phase==='warning')return `Feixe ${direction} iminente! Fuja da faixa âmbar.`
    if(f.phase==='strike')return s.seals[i]?`Feixe ${direction} ativo — fique fora da faixa.`:'Selo desperto! Recolha-o no canto seguro.'
  }
  if(s.blessed)return 'Juramento consagrado. Os rituais continuam ativos.'
  if(s.seals.every(Boolean))return 'Dois selos reunidos — relicário ao norte da nave.'
  return !s.seals[0]?'Selo dos Votos a oeste: recolha durante a descarga.':'Selo do Eclipse a leste: recolha durante a descarga.'
}
