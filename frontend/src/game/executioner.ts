import rules from './rules.json'
import type { Enemy, Survival } from './survival'
import type { Vector } from './movement'
import { wallFraction } from './mapCollision'

export type ExecutionerAttack='sweep'|'chain'|'toll'
export type ExecutionerCast={kind:ExecutionerAttack;origin:Vector;angle:number;startedAt:number;strikeAt:number;length:number;second:boolean;released:boolean;phase:1|2|3}
export type Executioner={phase:1|2|3;openUntil:number;hurtAt:number;last?:ExecutionerAttack;cast?:ExecutionerCast;impact?:{cast:ExecutionerCast;at:number}}
export const executionerRules={name:'Carrasco das Almas',health:660,speed:72,contact:22,closedScale:.9,openScale:1.45,
  sweep:{radius:94,arc:Math.PI*5/12,damage:28,windup:1.05},chain:{range:255,width:14,damage:26,windup:1.15},
  toll:{inner:57,outer:144,damage:27,windup:1.3},secondWindup:.85,recovery:[1.45,1.35,1.25],cooldown:[.7,.6,.5]} as const
export const createExecutioner=():Executioner=>({phase:1,openUntil:-Infinity,hurtAt:-Infinity})
export const executionerOpen=(e:{readonly executioner?:Readonly<Executioner>}|undefined,now:number)=>!!e?.executioner&&now<e.executioner.openUntil
export const executionerScale=(e:Enemy,now:number)=>executionerOpen(e,now)?executionerRules.openScale:executionerRules.closedScale
const delta=(a:number,b:number)=>Math.atan2(Math.sin(a-b),Math.cos(a-b))
export function executionerContact(c:Readonly<ExecutionerCast>,p:Vector,r=rules.survival.radius){
  const dx=p.x-c.origin.x,dy=p.y-c.origin.y,d=Math.hypot(dx,dy)
  if(c.kind==='sweep')return d<=executionerRules.sweep.radius+r&&Math.abs(delta(Math.atan2(dy,dx),c.angle))<=executionerRules.sweep.arc+Math.asin(Math.min(1,r/Math.max(1,d)))
  if(c.kind==='toll')return d+r>=executionerRules.toll.inner&&d-r<=executionerRules.toll.outer
  const along=dx*Math.cos(c.angle)+dy*Math.sin(c.angle),across=-dx*Math.sin(c.angle)+dy*Math.cos(c.angle)
  // Capsule includes the player's collision radius at both ends.
  return Math.hypot(across,along-Math.max(0,Math.min(c.length,along)))<=executionerRules.chain.width+r
}
export function updateExecutioner(s:Survival,e:Enemy,p:Vector,distance:number,canSee:boolean,hurt:(s:Survival,damage:number)=>void){
  const g=e.executioner!,now=s.elapsed,phase=e.health<=e.maxHealth*.3?3:e.health<=e.maxHealth*.65?2:1
  g.phase=Math.max(g.phase,phase) as Executioner['phase']
  if(g.impact&&now-g.impact.at>=.3)g.impact=undefined
  const cast=g.cast
  if(cast){
    if(!cast.released&&now>=cast.strikeAt){
      cast.released=true;g.impact={cast:{...cast},at:now}
      if(executionerContact(cast,p)&&wallFraction(s.map,cast.origin,p)===1)hurt(s,executionerRules[cast.kind].damage)
      if(cast.kind==='sweep'&&cast.phase===3&&!cast.second){
        g.cast={...cast,angle:cast.angle+Math.PI,startedAt:now,strikeAt:now+executionerRules.secondWindup,second:true,released:false};e.facing*=-1;return true
      }
      g.openUntil=now+executionerRules.recovery[cast.phase-1];e.attackAt=g.openUntil+executionerRules.cooldown[cast.phase-1]
    }
    if(!cast.released||now<g.openUntil)return true
    g.cast=undefined
  }
  if(!canSee||now<(e.attackAt??0))return false
  const order:ExecutionerAttack[]=distance<=94?['sweep','toll','chain']:distance<=144?['toll','chain','sweep']:['chain','toll','sweep']
  const eligible=order.filter(k=>k==='sweep'?distance<=executionerRules.sweep.radius:k==='toll'?g.phase>=2&&distance<=executionerRules.toll.outer:distance>=55&&distance<=executionerRules.chain.range)
  const kind=eligible.find(k=>k!==g.last)??eligible[0];if(!kind)return false
  const origin={x:e.x,y:e.y},angle=Math.atan2(p.y-e.y,p.x-e.x),end={x:e.x+Math.cos(angle)*executionerRules.chain.range,y:e.y+Math.sin(angle)*executionerRules.chain.range}
  const length=kind==='chain'?executionerRules.chain.range*wallFraction(s.map,origin,end,executionerRules.chain.width):0
  if(kind==='chain'&&length<24)return false
  g.cast={kind,origin,angle,startedAt:now,strikeAt:now+executionerRules[kind].windup,length,second:false,released:false,phase:g.phase}
  g.last=kind;g.openUntil=-Infinity;return true
}
