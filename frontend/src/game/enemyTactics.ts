import rules from './rules.json'
import type { Enemy, EnemyKind, Survival } from './survival'
import type { Vector } from './movement'
import type { RareCrystal } from './rareDrops'
import type { MapDefinition } from './maps'
import { freeAt, moveBody, wallFraction } from './mapCollision'
import { necromancerCombat } from './necromancerRules'

export type TacticalRole='pursuer'|'flanker'|'ward'|'ranged'|'charger'|'summoner'|'controller'|'thrall'
type Cast={phase:'warning'|'dash'|'zone'|'recovery';until:number;target:Vector;nextHit?:number}
export type EnemyTactics={role:TacticalRole;nextAt:number;cast?:Cast;summoned?:number;expires?:number}
export const tacticRules={aura:84,wardScale:.7,eliteCap:4,chargeRange:145,chargeSpeed:255,chargeWindup:.8,
  summonWindup:1.1,summonLimit:6,summonBudget:4,summonLifetime:12,zoneRadius:43,zoneWindup:1.15,zoneLifetime:2.5,zoneDamage:12,zoneCap:3} as const
const eliteRoles=['charger','summoner','controller'] as const
const config=rules.enemies
const squared=(a:Vector,b:Vector)=>(a.x-b.x)**2+(a.y-b.y)**2
const boss=(e:Readonly<Enemy>)=>e.kind==='miniboss'||e.kind==='golem'
const clear=(s:{map:MapDefinition},a:Vector,b:Vector,r=0)=>!s.map.obstacles.length||wallFraction(s.map,a,b,r)===1
export function createTactics(kind:EnemyKind,phase:number,elapsed:number):EnemyTactics|undefined{
  if(kind==='golem'||kind==='miniboss')return
  const role:TacticalRole=kind==='elite'?eliteRoles[Math.min(2,Math.floor(phase*3))]:kind==='bat'?'flanker':kind==='guardian'?'ward':kind==='cultist'?'ranged':'pursuer'
  return {role,nextAt:elapsed+1.5+phase*1.5}
}
export function tacticalWaveKind(s:Survival,pool:readonly EnemyKind[],roll:number):EnemyKind{
  const early=s.wave>=3&&s.wave<5
  const index=Math.floor(roll*(pool.length+Number(early)))
  const kind=pool[index]??'elite'
  return kind==='elite'&&s.enemies.filter(e=>e.kind==='elite').length>=tacticRules.eliteCap?'guardian':kind
}
export function eliteCrystal(enemy:Enemy):RareCrystal|undefined{
  if(enemy.kind!=='elite')return
  switch(enemy.tactics?.role){case 'charger':return 'fury';case 'summoner':return 'energy';case 'controller':return 'protection'}
}
export function protectedDamageScale(s:{readonly tactical:boolean;readonly map:MapDefinition;readonly enemies:readonly Readonly<Enemy>[]},e:Readonly<Enemy>){
  if(!s.tactical||boss(e)||e.tactics?.role==='ward'||e.tactics?.role==='thrall')return 1
  return s.enemies.some(w=>w!==e&&w.health>0&&w.tactics?.role==='ward'&&squared(w,e)<=tacticRules.aura**2&&clear(s,w,e))?tacticRules.wardScale:1
}
function walk(s:Survival,e:Enemy,target:Vector,dt:number,scale=1){
  const dx=target.x-e.x,dy=target.y-e.y,len=Math.hypot(dx,dy)
  if(!len)return
  const slow=(e.shadowUntil??0)>s.elapsed?necromancerCombat.slowScale:1
  const f=Math.min(1,e.speed*scale*slow*dt/len),next=moveBody(s.map,e,{x:e.x+dx*f,y:e.y+dy*f},config[e.kind].radius)
  if(Math.abs(dx)>1)e.facing=Math.sign(dx)
  e.x=next.x;e.y=next.y
}
function keepRange(s:Survival,e:Enemy,player:Vector,distance:number,minimum:number,maximum:number,dt:number){
  if(distance<minimum&&distance>0){
    const target={x:e.x+(e.x-player.x)/distance*48,y:e.y+(e.y-player.y)/distance*48}
    if(freeAt(s.map,target,config[e.kind].radius)&&clear(s,e,target,config[e.kind].radius))walk(s,e,target,dt,.85)
    return true
  }
  return distance<=maximum
}
function chargeTarget(s:Survival,e:Enemy,p:Vector){
  const dx=p.x-e.x,dy=p.y-e.y,len=Math.hypot(dx,dy)||1,reach=tacticRules.chargeRange
  const end={x:e.x+dx/len*reach,y:e.y+dy/len*reach},radius=config[e.kind].radius
  // Stop at the first solid tile or arena boundary, matching the warning endpoint.
  const fraction=wallFraction(s.map,e,end,radius)
  return moveBody(s.map,e,{x:e.x+(end.x-e.x)*fraction,y:e.y+(end.y-e.y)*fraction},radius)
}
function shot(s:Survival,e:Enemy,p:Vector){
  const a=rules.attacks.cultist
  if(s.hostileShots.length>=rules.survival.hostileShotLimit||!clear(s,e,p,4))return
  const dx=p.x-e.x,dy=p.y-e.y,len=Math.hypot(dx,dy)||1
  s.hostileShots.push({x:e.x,y:e.y,vx:dx/len*a.speed,vy:dy/len*a.speed,life:a.lifetime,damage:Math.round(a.damage*e.power)})
}
function summonSlots(s:Survival){
  const wave=s.map.waves[s.wave],reserved=s.map.bosses.length-s.bossIndex
  return Math.max(0,Math.min(tacticRules.summonLimit-s.enemies.filter(e=>e.tactics?.role==='thrall').length,wave.cap-s.enemies.length,rules.survival.enemyLimit-reserved-s.enemies.length))
}
function summon(s:Survival,e:Enemy,p:Vector){
  const t=e.tactics!,count=Math.min(2,summonSlots(s),tacticRules.summonBudget-(t.summoned??0))
  let created=0
  for(let i=0;i<8&&created<count;i++){
    const angle=(e.phase+i/8)*Math.PI*2,x=e.x+Math.cos(angle)*42,y=e.y+Math.sin(angle)*42,pos={x,y},radius=config.slime.radius
    if(!freeAt(s.map,pos,radius)||!clear(s,e,pos,radius)||squared(pos,p)<38**2||s.enemies.some(other=>squared(pos,other)<(radius+config[other.kind].radius)**2))continue
    s.enemies.push({...pos,kind:'slime',health:22,maxHealth:22,speed:67,damage:Math.round(7*e.power),power:e.power,phase:e.phase,facing:1,
      tactics:{role:'thrall',nextAt:0,expires:s.elapsed+tacticRules.summonLifetime}})
    created++
  }
  t.summoned=(t.summoned??0)+created
}

// Returns false for ordinary pursuit, so existing pathfinding and boss logic remain authoritative.
export function updateTactics(s:Survival,e:Enemy,p:Vector,dt:number,hurt:(s:Survival,damage:number)=>void,canSee:boolean):boolean{
  const t=e.tactics!,now=s.elapsed,dx=p.x-e.x,dy=p.y-e.y,distance=Math.hypot(dx,dy)
  if(t.role==='pursuer'||t.role==='thrall')return false
  if(t.role==='flanker'){
    if(!canSee||distance<29||distance>230)return false
    const angle=Math.atan2(dy,dx)+(e.phase<.5?-1:1)*.85
    const target={x:p.x-Math.cos(angle)*18,y:p.y-Math.sin(angle)*18}
    if(!freeAt(s.map,target,config.bat.radius)||!clear(s,e,target,config.bat.radius))return false
    // Approach at an oblique angle, collapsing onto the hero once inside the contact band.
    const side=e.phase<.5?-1:1,offset=Math.min(65,distance*.55)
    const flank={x:p.x-dy/(distance||1)*offset*side,y:p.y+dx/(distance||1)*offset*side}
    if(!freeAt(s.map,flank,config.bat.radius)||!clear(s,e,flank,config.bat.radius))return false
    walk(s,e,flank,dt);return true
  }
  if(t.role==='ward'){
    if(distance<32)return false
    let ally:Enemy|undefined,best=112**2
    for(const a of s.enemies){if(a===e||boss(a)||!(a.kind==='cultist'||a.kind==='elite'))continue
      const d=squared(e,a);if(d<best&&clear(s,e,a)){ally=a;best=d}}
    if(ally){const ax=p.x-ally.x,ay=p.y-ally.y,len=Math.hypot(ax,ay)||1,target={x:ally.x+ax/len*34,y:ally.y+ay/len*34}
      if(freeAt(s.map,target,config.guardian.radius)&&clear(s,e,target,config.guardian.radius)){walk(s,e,target,dt);return true}}
    return false
  }
  const cast=t.cast
  if(cast){
    if(cast.phase==='recovery'){
      if(now<cast.until)return true
      t.cast=undefined
    }else if(cast.phase==='warning'){
      if(now<cast.until)return true
      if(t.role==='charger'){cast.phase='dash';cast.until=now+.7;return true}
      if(t.role==='controller'){cast.phase='zone';cast.until=now+tacticRules.zoneLifetime;cast.nextHit=now;return true}
      if(t.role==='summoner')summon(s,e,p)
      if(t.role==='ranged'){shot(s,e,cast.target);e.castAt=undefined}
      cast.phase='recovery';cast.until=now+(t.role==='ranged'?.3:.55);return true
    }else if(cast.phase==='dash'){
      const d=Math.hypot(cast.target.x-e.x,cast.target.y-e.y)
      if(now>=cast.until||d<2){cast.phase='recovery';cast.until=now+.65;return true}
      walk(s,e,cast.target,dt,tacticRules.chargeSpeed/e.speed);return true
    }else if(cast.phase==='zone'){
      if(now>=cast.until){t.cast=undefined}
      else{
        if(now>=(cast.nextHit??0)&&squared(p,cast.target)<=(tacticRules.zoneRadius+rules.survival.radius)**2&&clear(s,cast.target,p)){
          hurt(s,Math.round(tacticRules.zoneDamage*e.power));cast.nextHit=now+.85
        }
        return canSee&&keepRange(s,e,p,distance,85,145,dt)
      }
    }
  }
  if(!canSee)return false
  const begin=(target:Vector,windup:number,cooldown:number)=>{t.cast={phase:'warning',until:now+windup,target};t.nextAt=now+cooldown}
  if(t.role==='charger'&&distance>=42&&distance<=155&&now>=t.nextAt){
    const target=chargeTarget(s,e,p)
    if(squared(e,target)>36**2){begin(target,tacticRules.chargeWindup,4.2);return true}
  }
  if(t.role==='ranged'){
    const a=rules.attacks.cultist
    if(distance>=60&&distance<=a.range&&now>=t.nextAt){begin({...p},a.windup,a.interval);e.castAt=t.cast!.until;e.attackAt=t.nextAt;return true}
    return keepRange(s,e,p,distance,90,145,dt)
  }
  if(t.role==='summoner'){
    if((t.summoned??0)>=tacticRules.summonBudget)return false
    if(distance<=180&&now>=t.nextAt&&(t.summoned??0)<tacticRules.summonBudget&&summonSlots(s)>0){begin({x:e.x,y:e.y},tacticRules.summonWindup,7);return true}
    return keepRange(s,e,p,distance,95,155,dt)
  }
  if(t.role==='controller'){
    if(distance<=180&&now>=t.nextAt&&s.enemies.filter(e=>e.tactics?.role==='controller'&&e.tactics.cast&&(e.tactics.cast.phase==='zone'||e.tactics.cast.phase==='warning')).length<tacticRules.zoneCap){begin({...p},tacticRules.zoneWindup,5.8);return true}
    return keepRange(s,e,p,distance,80,145,dt)
  }
  return false
}
