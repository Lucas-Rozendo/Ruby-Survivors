import rules from './rules.json'
import type { Enemy, Survival, Bounds } from './survival'
import type { Vector } from './movement'
import type { GolemAttack, GolemCast } from './golem'
import { golemImpactDuration } from './golem'
import { clamp } from './movement'
import { freeAt, wallFraction } from './mapCollision'

export type GolemPhase=1|2|3
export type GolemEncounter={phase:GolemPhase;openFrom:number;openUntil:number;hurtAt:number;attackPhase:GolemPhase}
export type GolemWave=Vector & { starts:number;ends:number;radius:number;damage:number;hit:boolean }
export const encounterRules={thresholds:[.7,.35],closedScale:.85,openScale:1.55,waveDuration:.72,waveGap:.64,waveStart:18,waveThickness:9,
  waveRadius:[98,108,118],recovery:[1.35,1.25,1.15],cooldown:[.7,.55,.4]} as const
const config=rules.attacks.golem
type Hurt=(state:Survival,damage:number)=>void
export const coreOpen=(e:{readonly golemEncounter?:Readonly<GolemEncounter>}|undefined,elapsed:number)=>!!e?.golemEncounter&&elapsed>=e.golemEncounter.openFrom&&elapsed<e.golemEncounter.openUntil
export function golemDamageScale(e:Enemy,elapsed:number){return e.golemEncounter?(coreOpen(e,elapsed)?encounterRules.openScale:encounterRules.closedScale):1}
export function waveRadius(w:Readonly<GolemWave>,now:number){return encounterRules.waveStart+(w.radius-encounterRules.waveStart)*clamp((now-w.starts)/(w.ends-w.starts),0,1)}
export function updateGolemWaves(s:Survival,p:Vector,hurt:Hurt){
  for(let i=s.golemWaves.length-1;i>=0;i--){
    const w=s.golemWaves[i];if(s.elapsed<w.starts)continue
    const radius=waveRadius(w,s.elapsed),previous=waveRadius(w,s.elapsed-1/rules.hz),distance=Math.hypot(p.x-w.x,p.y-w.y),band=encounterRules.waveThickness+rules.survival.radius
    if(!w.hit&&distance>=previous-band&&distance<=radius+band&&wallFraction(s.map,w,p)===1){w.hit=true;hurt(s,w.damage)}
    if(s.elapsed>=w.ends)s.golemWaves.splice(i,1)
  }
}
function eruption(s:Survival,p:Vector,target:Vector,hurt:Hurt){
  const {radius,damage}=config.eruption
  if(Math.hypot(p.x-target.x,p.y-target.y)<=radius+rules.survival.radius&&wallFraction(s.map,target,p)===1)hurt(s,damage)
  s.impacts.push({...target,radius,life:golemImpactDuration.eruption,golem:'eruption'})
}
function selectAttack(e:Enemy,distance:number):GolemAttack|undefined{
  const order:GolemAttack[]=distance<=98?['seismic','eruption','rock']:distance<195?['eruption','rock','seismic']:['rock','eruption','seismic']
  const eligible=order.filter(a=>distance<=(a==='seismic'?encounterRules.waveRadius[(e.golemEncounter?.phase??1)-1]:config[a].range)&&(a!=='rock'||distance>=config.rock.minRange))
  return eligible.find(a=>a!==e.lastGolemAttack)??eligible[0]
}
export function updateEnhancedGolem(s:Survival,e:Enemy,p:Vector,distance:number,bounds:Bounds,hurt:Hurt,canSee:boolean){
  const now=s.elapsed,phase:GolemPhase=e.health<=e.maxHealth*encounterRules.thresholds[1]?3:e.health<=e.maxHealth*encounterRules.thresholds[0]?2:1
  const g=e.golemEncounter??(e.golemEncounter={phase:1,attackPhase:1,openFrom:Infinity,openUntil:-Infinity,hurtAt:-Infinity})
  if(phase>g.phase){g.phase=phase;s.golemSound='golemRage';if(phase===3)e.rageAt=now}
  const cast=e.golemCast
  if(cast){
    if(!cast.released&&now>=cast.strikeAt){
      cast.released=true;let finish=now
      if(cast.kind==='seismic'){
        for(let i=0;i<(cast.pulses??1);i++){
          const starts=now+i*encounterRules.waveGap,ends=starts+encounterRules.waveDuration
          s.golemWaves.push({...cast.center,starts,ends,radius:cast.waveRadius??98,damage:g.attackPhase===3?24:29,hit:false});finish=ends
        }
        s.golemSound='golemQuake'
      }else if(cast.kind==='eruption'){
        for(const center of [cast.center,cast.extra,cast.extra2])if(center)eruption(s,p,center,hurt)
        s.golemSound='golemCrystal';finish=now+.15
      }else{
        const origin={x:e.x,y:e.y},rock=config.rock,flight=clamp(Math.hypot(origin.x-cast.center.x,origin.y-cast.center.y)/rock.speed,rock.minFlight,rock.maxFlight)
        finish=now+flight;s.golemRock={origin,center:cast.center,facing:e.facing,startedAt:now,impactAt:finish};s.golemSound='golemThrow'
      }
      g.openFrom=finish;g.openUntil=finish+encounterRules.recovery[g.attackPhase-1];e.attackAt=g.openUntil+encounterRules.cooldown[g.attackPhase-1]
    }
    if(!cast.released||now<g.openUntil)return true
    e.golemCast=undefined
  }
  if(!canSee||now<(e.attackAt??0))return false
  const kind=selectAttack(e,distance);if(!kind)return false
  const center=kind==='seismic'?{x:e.x,y:e.y}:{...p}
  const windup=kind==='seismic'?1.05:kind==='eruption'?1: .85
  const next:GolemCast={kind,startedAt:now,strikeAt:now+windup,center,released:false}
  if(kind==='seismic'){next.waveRadius=encounterRules.waveRadius[g.phase-1];next.pulses=g.phase===3?2:1}
  if(kind==='eruption'&&g.phase>=2){
    const dx=(p.x-e.x)/(distance||1),dy=(p.y-e.y)/(distance||1)
    for(const sign of g.phase===3?[1,-1]:[1]){
      const target={x:clamp(p.x-dy*config.eruption.spread*sign,bounds.min.x,bounds.max.x),y:clamp(p.y+dx*config.eruption.spread*sign,bounds.min.y,bounds.max.y)}
      if(freeAt(s.map,target,1)&&Math.hypot(target.x-center.x,target.y-center.y)>=config.eruption.radius&&wallFraction(s.map,center,target)===1){if(!next.extra)next.extra=target;else next.extra2=target}
    }
  }
  g.attackPhase=g.phase;g.openFrom=Infinity;g.openUntil=-Infinity;e.golemCast=next;e.lastGolemAttack=kind;return true
}
