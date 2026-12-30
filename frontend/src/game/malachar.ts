import rules from './rules.json'
import type { Enemy, Survival } from './survival'
import type { Vector } from './movement'
import { freeAt, wallFraction } from './mapCollision'
import { tacticRules } from './enemyTactics'

export type MalacharAttack='edict'|'eclipse'|'summon'
export type RitualRay={origin:Vector;end:Vector}
export type MalacharCast={kind:MalacharAttack;origin:Vector;started:number;strike:number;end:number;angle:number;rays:readonly RitualRay[];spots:readonly Vector[];hit:boolean;released:boolean;phase:1|2|3;repeat:boolean;damage:number}
export type Malachar={phase:1|2|3;openUntil:number;hurtAt:number;warded:boolean;summoned:number;summonAt:number;last?:MalacharAttack;cast?:MalacharCast}
export const malacharRules={name:'Malachar — O Sumo Sacerdote',health:780,speed:70,contact:22,closedScale:.85,wardScale:.55,openScale:1.5,
  edict:{range:250,width:12,damage:26,windup:1.05,duration:.22},eclipse:{range:112,width:14,damage:30,windup:1.25,duration:.36},
  summon:{windup:1.55,interrupt:45,lifetime:9,budget:6,limit:3},recovery:[1.5,1.35,1.2],cooldown:[.7,.6,.5],breakWindow:2.1} as const
export const createMalachar=():Malachar=>({phase:1,openUntil:-Infinity,hurtAt:-Infinity,warded:false,summoned:0,summonAt:0})
export const malacharOpen=(e:{readonly malachar?:Readonly<Malachar>}|undefined,now:number)=>!!e?.malachar&&!e.malachar.warded&&now<e.malachar.openUntil
export const malacharScale=(e:Enemy,now:number)=>malacharOpen(e,now)?malacharRules.openScale:e.malachar?.warded?malacharRules.wardScale:malacharRules.closedScale
export function malacharHit(e:Enemy,now:number,damage:number){const g=e.malachar!;g.hurtAt=now;if(g.cast?.kind==='summon'&&!g.cast.released&&now<g.cast.strike)g.cast.damage+=damage}
export function ritualContact(ray:Readonly<RitualRay>,p:Vector,r:number){const dx=ray.end.x-ray.origin.x,dy=ray.end.y-ray.origin.y,t=Math.max(0,Math.min(1,((p.x-ray.origin.x)*dx+(p.y-ray.origin.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p.x-ray.origin.x-dx*t,p.y-ray.origin.y-dy*t)<=r+rules.survival.radius}
function rays(s:Survival,origin:Vector,angles:readonly number[],range:number,width:number){return angles.flatMap(a=>{const target={x:origin.x+Math.cos(a)*range,y:origin.y+Math.sin(a)*range},f=wallFraction(s.map,origin,target,width);return f*range<14?[]:[{origin,end:{x:origin.x+(target.x-origin.x)*f,y:origin.y+(target.y-origin.y)*f}}]})}
const acolyteCount=(s:Survival)=>s.enemies.filter(e=>e.malacharAcolyte&&e.health>0).length
function slots(s:Survival,g:Malachar){return Math.max(0,Math.min(malacharRules.summon.limit-acolyteCount(s),malacharRules.summon.budget-g.summoned,tacticRules.summonLimit-s.enemies.filter(e=>e.tactics?.role==='thrall').length,rules.survival.enemyLimit-(s.map.bosses.length-s.bossIndex)-s.enemies.length))}
function summonSpots(s:Survival,e:Enemy,p:Vector,count:number){const result:Vector[]=[];for(let i=0;i<12&&result.length<count;i++){const angle=i*Math.PI/6+e.phase*Math.PI*2,q={x:e.x+Math.cos(angle)*58,y:e.y+Math.sin(angle)*58};if(freeAt(s.map,q,9)&&wallFraction(s.map,e,q,9)===1&&Math.hypot(q.x-p.x,q.y-p.y)>38&&!s.enemies.some(a=>Math.hypot(a.x-q.x,a.y-q.y)<rules.enemies[a.kind].radius+9)&&!result.some(a=>Math.hypot(a.x-q.x,a.y-q.y)<25))result.push(q)}return result}
function summon(s:Survival,e:Enemy,p:Vector,c:MalacharCast){const g=e.malachar!,count=slots(s,g);let added=0;for(const q of c.spots){if(added>=count)break;if(!freeAt(s.map,q,9)||Math.hypot(q.x-p.x,q.y-p.y)<27||s.enemies.some(a=>Math.hypot(a.x-q.x,a.y-q.y)<rules.enemies[a.kind].radius+9))continue
  s.enemies.push({...q,kind:'slime',health:30,maxHealth:30,speed:69,damage:8,power:1,phase:e.phase,facing:1,malacharAcolyte:true,tactics:{role:'thrall',nextAt:0,expires:s.elapsed+malacharRules.summon.lifetime}});added++}
  g.summoned+=added;g.warded=added>0
}
function expose(e:Enemy,now:number,duration:number){const g=e.malachar!;g.cast=undefined;g.warded=false;g.openUntil=now+duration;e.attackAt=g.openUntil+malacharRules.cooldown[g.phase-1]}
function eclipse(s:Survival,origin:Vector,angle:number,phase:1|2|3,repeat:boolean):MalacharCast{const now=s.elapsed,strike=now+(repeat?.9:malacharRules.eclipse.windup-(phase===3?.12:0));return {kind:'eclipse',origin,angle,started:now,strike,end:strike+malacharRules.eclipse.duration,rays:rays(s,origin,[0,1,2,3].map(n=>angle+n*Math.PI/2),malacharRules.eclipse.range,malacharRules.eclipse.width),spots:[],hit:false,released:false,phase,repeat,damage:0}}
export function updateMalachar(s:Survival,e:Enemy,p:Vector,distance:number,canSee:boolean,hurt:(s:Survival,n:number)=>void){
  const g=e.malachar!,now=s.elapsed,phase=e.health<=e.maxHealth*.3?3:e.health<=e.maxHealth*.65?2:1
  g.phase=Math.max(g.phase,phase) as Malachar['phase']
  if(g.warded&&!acolyteCount(s)){expose(e,now,malacharRules.breakWindow);return true}
  const c=g.cast
  if(c){
    if(c.kind==='summon'&&!c.released&&c.damage>=malacharRules.summon.interrupt){expose(e,now,malacharRules.breakWindow);return true}
    if(!c.released&&now>=c.strike){c.released=true;if(c.kind==='summon')summon(s,e,p,c)}
    if(c.kind!=='summon'&&now>=c.strike&&now<c.end&&!c.hit&&!s.dodge.active&&s.immunity<=0&&c.rays.some(ray=>ritualContact(ray,p,malacharRules[c.kind as 'edict'|'eclipse'].width)&&wallFraction(s.map,ray.origin,p)===1)){hurt(s,malacharRules[c.kind].damage);c.hit=true}
    if(now<c.end)return true
    if(c.kind==='eclipse'&&c.phase===3&&!c.repeat){g.cast=eclipse(s,c.origin,c.angle+Math.PI/4,c.phase,true);return true}
    if(g.warded){g.cast=undefined;e.attackAt=now+malacharRules.cooldown[c.phase-1];return true}
    expose(e,now,malacharRules.recovery[c.phase-1]);return true
  }
  if(now<g.openUntil)return true
  if(!canSee||now<(e.attackAt??0))return false
  const origin={x:e.x,y:e.y},angle=Math.atan2(p.y-e.y,p.x-e.x)
  if(g.phase>=2&&!g.warded&&now>=g.summonAt&&distance<=210){const spots=summonSpots(s,e,p,Math.min(g.phase===3?3:2,slots(s,g)));if(spots.length){const strike=now+malacharRules.summon.windup;g.cast={kind:'summon',origin,angle,started:now,strike,end:strike+.35,rays:[],spots,hit:false,released:false,phase:g.phase,repeat:false,damage:0};g.summonAt=now+7;g.openUntil=-Infinity;return true}}
  const kind=g.last==='edict'&&distance<=200||distance<=75&&g.last!=='eclipse'?'eclipse':'edict'
  if(kind==='edict'&&distance>malacharRules.edict.range||kind==='eclipse'&&distance>200)return false
  if(kind==='eclipse')g.cast=eclipse(s,{...p},g.phase===1?0:g.phase===2?Math.PI/4:0,g.phase,false)
  else{const strike=now+malacharRules.edict.windup-(g.phase===3?.12:0),angles=g.phase===1?[angle]:[angle-.42,angle,angle+.42];const beams=rays(s,origin,angles,malacharRules.edict.range,malacharRules.edict.width);if(!beams.length)return false;g.cast={kind,origin,angle,started:now,strike,end:strike+malacharRules.edict.duration,rays:beams,spots:[],hit:false,released:false,phase:g.phase,repeat:false,damage:0}}
  if(!g.cast.rays.length){g.cast=undefined;return false}g.last=kind;g.openUntil=-Infinity;return true
}
