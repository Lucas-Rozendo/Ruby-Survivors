const assert=require('node:assert/strict')
const {createMatch,advance,choose,reproduce,recordCommand}=require('../build/match.js')
const {getMap}=require('../build/maps.js')
const {freeAt,wallFraction}=require('../build/mapCollision.js')
const {forestRules,forestZones,forestPhase,forestDamage}=require('../build/forestExploration.js')
const rules=require('../build/rules.json')
const map=getMap('cursedForest'),zero={x:0,y:0},dt=1/rules.hz
assert.throws(()=>createMatch(7,'mage',undefined,false,false,map.id))
const cell=p=>Math.floor(p.y/32)*map.columns+Math.floor(p.x/32),center=i=>({x:(i%map.columns+.5)*32,y:(Math.floor(i/map.columns)+.5)*32})
const radius=rules.survival.radius,seen=new Set([cell(map.start)]),queue=[cell(map.start)]
for(let h=0;h<queue.length;h++){
  const i=queue[h],x=i%map.columns,y=Math.floor(i/map.columns)
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
    if(x+dx<0||x+dx>=map.columns||y+dy<0||y+dy>=map.rows)continue
    const j=i+dx+dy*map.columns
    if(!seen.has(j)&&freeAt(map,center(j),radius)&&wallFraction(map,center(i),center(j),radius)===1){seen.add(j);queue.push(j)}
  }
}
for(const p of map.pointsOfInterest){assert(freeAt(map,p,radius));assert(seen.has(cell(p)),p.name)}
const [spring,north,east,crossing]=map.pointsOfInterest
assert.equal(forestPhase(4.5,forestZones[0]).phase,'warning');assert.equal(forestPhase(6,forestZones[0]).phase,'strike')
const make=()=>{const m=createMatch(7,'mage',undefined,true,true,map.id);m.survival.nextSpawn=Infinity;return m}
const m=make(),s=m.survival
const stay=(p,n)=>{m.position={x:p.x,y:p.y};for(let i=0;i<n;i++)advance(m,zero)}
s.elapsed=5;stay(north,1);assert.equal(s.health,m.combat.maxHealth)
s.elapsed=6-dt;stay(north,1);assert.equal(s.health,m.combat.maxHealth-forestRules.damage)
s.immunity=0;stay(north,1);assert.equal(s.health,m.combat.maxHealth-forestRules.damage)
s.elapsed=14-dt;stay(north,1);assert.equal(s.health,m.combat.maxHealth-forestRules.damage*2)
assert.equal(forestDamage(s.forest,map,crossing,0),0)
// Channel breaks when leaving or when warning starts, and a completed totem permanently removes its pulse.
s.elapsed=16;stay(north,forestRules.cleanseTicks-1);assert(!s.forest.purified[0]);stay(map.start,1);assert.equal(s.forest.channel[0],0)
s.elapsed=20.5-2*dt;stay(north,3);assert.equal(s.forest.channel[0],0)
s.elapsed=24;stay(north,forestRules.cleanseTicks);assert(s.forest.purified[0]);assert(s.buffs.agility>s.elapsed)
const old=s.health;s.elapsed=30-dt;s.immunity=0;stay(north,1);assert.equal(s.health,old)
s.elapsed=37;stay(east,forestRules.cleanseTicks);assert(s.forest.purified[1]);assert(s.buffs.protection>s.elapsed)
stay(spring,1);assert(s.forest.springUsed);assert(s.health>old);const hp=s.health;stay(spring,10);assert.equal(s.health,hp)
assert.equal(forestDamage(s.forest,map,crossing,41),forestRules.damage)
const dodger=make();dodger.position={x:crossing.x,y:crossing.y};dodger.survival.elapsed=1-dt
advance(dodger,{x:1,y:0},0,false,false,true);assert.equal(dodger.survival.health,dodger.combat.maxHealth)
const replay={mapId:map.id,ticks:0,commands:[],choices:[]},run=createMatch(7,'mage',undefined,true,true,map.id)
while(!run.survival.ended){const input={x:0,y:-1},attack={aim:48,firing:true,special:false};recordCommand(replay,run.tick+1,input,attack);advance(run,input,attack.aim,true)
  while(run.combat.offers.length){const id=run.combat.offers[0];assert(choose(run,id));replay.choices.push([run.tick,id])}}
replay.ticks=run.tick;const again=reproduce(7,replay,'mage',undefined,undefined,true,true)
assert.equal(again.health,run.survival.health);assert.deepEqual(again.position,run.position);assert.equal(again.kills,run.combat.kills)
console.log('Forest: accessible POIs, pulse/dodge, interrupted purification, both rewards, spring and replay',replay.ticks,'ticks')
