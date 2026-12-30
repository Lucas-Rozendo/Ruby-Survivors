import rules from './rules.json'
import type { Enemy, Survival } from './survival'
import type { Vector } from './movement'
import { freeAt, wallFraction } from './mapCollision'

export type TharokAttack = 'roots'|'branch'|'thorns'
export type TharokSpot = Vector & { at:number; until:number }
export type TharokCast = { kind:TharokAttack; origin:Vector; angle:number; started:number; strike:number; end:number; spots:readonly TharokSpot[]; hit:boolean; phase:1|2|3 }
export type Tharok = {phase:1|2|3; openUntil:number; hurtAt:number; last?:TharokAttack; cast?:TharokCast}
export const tharokRules = { name:'Tharok — O Devorador de Raízes', health:740,speed:68,contact:24,closedScale:.85,openScale:1.5,
  branch:{radius:112,arc:Math.PI/2,damage:30,windup:1.05}, roots:{range:265,radius:29,damage:28,windup:1.1,interval:.24,duration:.22},
  thorns:{range:220,radius:33,damage:25,windup:1.2,duration:1.55}, recovery:[1.6,1.4,1.25],cooldown:[.8,.65,.5] } as const
export const createTharok=():Tharok=>({phase:1,openUntil:-Infinity,hurtAt:-Infinity})
export const tharokOpen=(e:{readonly tharok?:Readonly<Tharok>}|undefined,now:number)=>!!e?.tharok&&now<e.tharok.openUntil
export const tharokScale=(e:Enemy,now:number)=>tharokOpen(e,now)?tharokRules.openScale:tharokRules.closedScale

export function tharokBranchContact(c:Readonly<TharokCast>,p:Vector,r=rules.survival.radius){
  const dx=p.x-c.origin.x,dy=p.y-c.origin.y,d=Math.hypot(dx,dy),angle=Math.atan2(dy,dx)-c.angle
  return d<=tharokRules.branch.radius+r && Math.abs(Math.atan2(Math.sin(angle),Math.cos(angle)))<=tharokRules.branch.arc+Math.asin(Math.min(1,r/Math.max(1,d)))
}
export function updateTharok(s:Survival,e:Enemy,p:Vector,distance:number,canSee:boolean,hurt:(s:Survival,n:number)=>void){
  const g=e.tharok!,now=s.elapsed,phase=e.health<=e.maxHealth*.3?3:e.health<=e.maxHealth*.65?2:1
  g.phase=Math.max(g.phase,phase) as Tharok['phase']
  const cast=g.cast
  if(cast){
    if(now>=cast.strike&&now<cast.end&&!cast.hit){
      const inDanger=cast.kind==='branch'?tharokBranchContact(cast,p)&&wallFraction(s.map,cast.origin,p)===1:
        cast.spots.some(spot=>now>=spot.at&&now<spot.until&&Math.hypot(p.x-spot.x,p.y-spot.y)<=tharokRules[cast.kind as 'roots'|'thorns'].radius+rules.survival.radius&&wallFraction(s.map,spot,p)===1)
      if(inDanger&&!s.dodge.active&&s.immunity<=0){hurt(s,tharokRules[cast.kind].damage);cast.hit=true}
    }
    if(now<cast.end)return true
    if(g.openUntil===-Infinity){g.openUntil=cast.end+tharokRules.recovery[cast.phase-1];e.attackAt=g.openUntil+tharokRules.cooldown[cast.phase-1]}
    if(now<g.openUntil)return true
    g.cast=undefined
  }
  if(!canSee||now<(e.attackAt??0))return false
  const order:TharokAttack[]=distance<=112?['branch','roots','thorns']:['roots','thorns','branch']
  const eligible=order.filter(k=>k==='branch'?distance<=tharokRules.branch.radius:k==='roots'?distance>=52&&distance<=tharokRules.roots.range:g.phase>=2&&distance>=45&&distance<=tharokRules.thorns.range)
  const kind=eligible[(eligible.indexOf(g.last!)+1)%eligible.length];if(!kind)return false
  const origin={x:e.x,y:e.y},angle=Math.atan2(p.y-e.y,p.x-e.x),ux=Math.cos(angle),uy=Math.sin(angle)
  const strike=now+tharokRules[kind].windup-(g.phase===3?.12:0),spots:TharokSpot[]=[]
  if(kind==='roots'){
    const offsets=g.phase===3?[-112,-56,0,56,112]:[-56,0,56]
    for(const offset of offsets){const length=distance+offset;if(length<40||length>tharokRules.roots.range+56)continue
      const q={x:origin.x+ux*length,y:origin.y+uy*length};if(!freeAt(s.map,q,tharokRules.roots.radius)||wallFraction(s.map,origin,q)!==1)continue
      const at=strike+spots.length*tharokRules.roots.interval;spots.push({...q,at,until:at+tharokRules.roots.duration})}
  }else if(kind==='thorns'){
    const offsets=g.phase===3?[0,-74,74]:[0,74*(e.facing||1)]
    for(const offset of offsets){const q={x:p.x-uy*offset,y:p.y+ux*offset};if(freeAt(s.map,q,22)&&wallFraction(s.map,origin,q)===1)spots.push({...q,at:strike,until:strike+tharokRules.thorns.duration})}
  }
  if(kind!=='branch'&&!spots.length)return false
  const first=spots[0]?.at??strike,end=kind==='branch'?strike+.14:Math.max(...spots.map(q=>q.until))
  g.cast={kind,origin,angle,started:now,strike:first,end,spots,hit:false,phase:g.phase};g.last=kind;g.openUntil=-Infinity;return true
}
