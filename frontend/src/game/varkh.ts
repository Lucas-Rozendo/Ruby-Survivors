import rules from './rules.json'
import type { Enemy, Survival } from './survival'
import type { Vector } from './movement'
import { freeAt, wallFraction } from './mapCollision'

export type VarkhAttack='tunnel'|'ambush'|'shards'
export type VarkhSpot=Vector & {at:number;until:number}
export type VarkhCast={kind:VarkhAttack;origin:Vector;target:Vector;started:number;strike:number;arrive:number;end:number;spots:readonly VarkhSpot[];hit:boolean;phase:1|2|3;repeat:boolean}
export type Varkh={phase:1|2|3;openUntil:number;hurtAt:number;last?:VarkhAttack;cast?:VarkhCast}
export const varkhRules={name:'Varkh — A Serpente Abissal',health:760,speed:76,contact:23,closedScale:.8,buriedScale:.45,openScale:1.55,
  tunnel:{range:270,width:27,damage:31,windup:1.1,travel:.55},ambush:{range:220,radius:60,damage:32,windup:1.25,travel:.38},
  shards:{range:240,radius:31,damage:28,windup:1.25,duration:.22,stagger:.18},recovery:[1.55,1.4,1.3],cooldown:[.75,.65,.55]} as const
export const createVarkh=():Varkh=>({phase:1,openUntil:-Infinity,hurtAt:-Infinity})
export const varkhOpen=(e:{readonly varkh?:Readonly<Varkh>}|undefined,now:number)=>!!e?.varkh&&now<e.varkh.openUntil
export const varkhBuried=(e:{readonly varkh?:Readonly<Varkh>}|undefined,now:number)=>{const c=e?.varkh?.cast;return !!c&&c.kind!=='shards'&&now>=c.strike&&now<c.arrive}
export const varkhScale=(e:Enemy,now:number)=>varkhOpen(e,now)?varkhRules.openScale:varkhBuried(e,now)?varkhRules.buriedScale:varkhRules.closedScale

export function varkhSegmentContact(a:Vector,b:Vector,p:Vector,r=varkhRules.tunnel.width+rules.survival.radius){
  const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)))
  return Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t)<=r
}
// The locked displacement uses the boss footprint and never crosses a cliff or the abyss.
function destination(s:Survival,e:Enemy,p:Vector,range:number,extra:number){
  const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy),ux=d?dx/d:e.facing,uy=d?dy/d:0
  const {min,max}=s.map.bounds,r=rules.enemies.golem.radius
  const limitX=ux>0?(max.x-e.x)/ux:ux<0?(min.x-e.x)/ux:Infinity,limitY=uy>0?(max.y-e.y)/uy:uy<0?(min.y-e.y)/uy:Infinity
  const length=Math.max(0,Math.min(range,d+extra,limitX,limitY))
  const end={x:e.x+ux*length,y:e.y+uy*length},fraction=wallFraction(s.map,e,end,r)
  const clipped=Math.max(0,length*fraction-(fraction<1?.02:0));return {x:e.x+ux*clipped,y:e.y+uy*clipped}
}
function tunnel(s:Survival,e:Enemy,p:Vector,phase:1|2|3,repeat:boolean):VarkhCast|undefined{
  const now=s.elapsed,target=destination(s,e,p,varkhRules.tunnel.range,55),origin={x:e.x,y:e.y}
  if(Math.hypot(target.x-origin.x,target.y-origin.y)<46)return undefined
  const strike=now+(repeat?.85:varkhRules.tunnel.windup-(phase===3?.12:0)),arrive=strike+varkhRules.tunnel.travel
  if(Math.abs(target.x-origin.x)>1)e.facing=Math.sign(target.x-origin.x)
  return {kind:'tunnel',origin,target,started:now,strike,arrive,end:arrive+.12,spots:[],hit:false,phase,repeat}
}
export function updateVarkh(s:Survival,e:Enemy,p:Vector,distance:number,canSee:boolean,hurt:(s:Survival,n:number)=>void){
  const g=e.varkh!,now=s.elapsed,phase=e.health<=e.maxHealth*.35?3:e.health<=e.maxHealth*.7?2:1
  g.phase=Math.max(g.phase,phase) as Varkh['phase']
  const c=g.cast
  if(c){
    if(c.kind!=='shards'&&now>=c.strike&&now<=c.end){
      const old={x:e.x,y:e.y},t=Math.min(1,(now-c.strike)/(c.arrive-c.strike));e.x=c.origin.x+(c.target.x-c.origin.x)*t;e.y=c.origin.y+(c.target.y-c.origin.y)*t
      if(c.kind==='tunnel'&&!c.hit&&now<c.arrive+.06&&varkhSegmentContact(old,e,p)&&wallFraction(s.map,e,p)===1&&!s.dodge.active&&s.immunity<=0){hurt(s,varkhRules.tunnel.damage);c.hit=true}
    }
    if(!c.hit&&now<c.end&&!s.dodge.active&&s.immunity<=0){
      const hit=c.kind==='ambush'?now>=c.arrive&&Math.hypot(p.x-c.target.x,p.y-c.target.y)<=varkhRules.ambush.radius+rules.survival.radius&&wallFraction(s.map,c.target,p)===1:
        c.kind==='shards'&&c.spots.some(q=>now>=q.at&&now<q.until&&Math.hypot(p.x-q.x,p.y-q.y)<=varkhRules.shards.radius+rules.survival.radius&&wallFraction(s.map,q,p)===1)
      if(hit){hurt(s,varkhRules[c.kind].damage);c.hit=true}
    }
    if(now<c.end)return true
    if(g.openUntil===-Infinity){
      if(c.kind==='tunnel'&&c.phase===3&&!c.repeat&&wallFraction(s.map,e,p)===1){const second=tunnel(s,e,p,c.phase,true);if(second){g.cast=second;return true}}
      g.openUntil=c.end+varkhRules.recovery[c.phase-1];e.attackAt=g.openUntil+varkhRules.cooldown[c.phase-1]
    }
    if(now<g.openUntil)return true
    g.cast=undefined
  }
  if(!canSee||now<(e.attackAt??0))return false
  const order:VarkhAttack[]=distance<=85?['ambush','tunnel','shards']:['tunnel','shards','ambush']
  const eligible=order.filter(k=>k==='tunnel'?distance<=varkhRules.tunnel.range&&distance>=50:k==='ambush'?distance<=varkhRules.ambush.range:g.phase>=2&&distance<=varkhRules.shards.range)
  if(!eligible.length)return false
  const kind=eligible[(eligible.indexOf(g.last!)+1)%eligible.length]
  const origin={x:e.x,y:e.y},strike=now+varkhRules[kind].windup-(g.phase===3?.12:0)
  let next:VarkhCast|undefined
  if(kind==='tunnel')next=tunnel(s,e,p,g.phase,false)
  if(kind==='ambush'||kind==='tunnel'&&!next){
    const target=destination(s,e,p,varkhRules.ambush.range,0),arrive=strike+varkhRules.ambush.travel
    next={kind:'ambush',origin,target,started:now,strike,arrive,end:arrive+.23,spots:[],hit:false,phase:g.phase,repeat:false}
  }
  if(kind==='shards'){
    const angle=Math.atan2(p.y-e.y,p.x-e.x),ux=Math.cos(angle),uy=Math.sin(angle),offsets=g.phase===3?[[0,0],[0,-70],[0,70],[70,0],[-70,0]]:[[0,0],[0,-70],[0,70]],spots:VarkhSpot[]=[]
    for(const [a,b] of offsets){const q={x:p.x+a*ux-b*uy,y:p.y+a*uy+b*ux};if(freeAt(s.map,q,15)&&wallFraction(s.map,origin,q)===1){const at=strike+spots.length*varkhRules.shards.stagger;spots.push({...q,at,until:at+varkhRules.shards.duration})}}
    if(spots.length)next={kind,origin,target:{...p},started:now,strike,arrive:strike,end:Math.max(...spots.map(q=>q.until)),spots,hit:false,phase:g.phase,repeat:false}
  }
  if(!next){g.last=kind;return false}
  g.last=next.kind;g.openUntil=-Infinity;g.cast=next;return true
}
