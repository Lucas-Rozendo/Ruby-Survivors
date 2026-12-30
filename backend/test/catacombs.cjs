const assert=require('node:assert/strict')
const {createMatch,advance,choose,reproduce,recordCommand}=require('../build/match.js')
const {getMap}=require('../build/maps.js')
const {freeAt,wallFraction}=require('../build/mapCollision.js')
const {ritualPhase,ritualBeam,ritualRules}=require('../build/catacombExploration.js')
const rules=require('../build/rules.json')
const map=getMap('crimsonCatacombs'),zero={x:0,y:0}
assert.throws(()=>createMatch(9,'mage',undefined,false,false,map.id))
const cell=p=>Math.floor(p.y/32)*map.columns+Math.floor(p.x/32),center=i=>({x:(i%map.columns+.5)*32,y:(Math.floor(i/map.columns)+.5)*32})
for(const radius of [rules.survival.radius,rules.enemies.golem.radius]){
  const seen=new Set([cell(map.start)]),queue=[cell(map.start)]
  for(let h=0;h<queue.length;h++){
    const i=queue[h],x=i%map.columns,y=Math.floor(i/map.columns)
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      if(x+dx<0||x+dx>=map.columns||y+dy<0||y+dy>=map.rows)continue
      const j=i+dx+dy*map.columns
      if(!seen.has(j)&&freeAt(map,center(j),radius)&&wallFraction(map,center(i),center(j),radius)===1){seen.add(j);queue.push(j)}
    }
  }
  for(const p of map.pointsOfInterest){assert(freeAt(map,p,radius),p.id);assert(seen.has(cell(p)),p.id+' radius '+radius)}
}
const [west,east,sealW,sealE,altar]=map.pointsOfInterest
assert.equal(ritualPhase(3,0).phase,'warning');assert.equal(ritualPhase(4.5,0).phase,'strike')
assert.equal(ritualPhase(4.5,0).vertical,false);assert.equal(ritualPhase(10.5,0).vertical,true)
assert.equal(ritualBeam(west,false).width,288)
const make=()=>{const m=createMatch(9,'mage',undefined,true,true,map.id);m.survival.nextSpawn=Infinity;return m}
const m=make(),s=m.survival
const step=(p,t,dodge=false)=>{m.position={x:p.x,y:p.y};s.elapsed=t-1/rules.hz;advance(m,dodge?{x:1,y:0}:zero,0,false,false,dodge)}
step(altar,1);assert(!s.catacomb.blessed)
step(sealW,2);assert(!s.catacomb.seals[0])
step(west,3);assert.equal(s.health,m.combat.maxHealth)
step(west,4.5);assert.equal(s.health,m.combat.maxHealth-ritualRules.damage)
s.immunity=0;step(west,4.6);assert.equal(s.health,m.combat.maxHealth-ritualRules.damage)
step(sealW,4.7);assert(s.catacomb.seals[0]);assert.equal(s.health,m.combat.maxHealth-ritualRules.damage)
step(altar,5);assert(!s.catacomb.blessed)
step(sealE,6);assert(!s.catacomb.seals[1]);step(sealE,7.5);assert(s.catacomb.seals[1])
// Vertical pulse: lateral refuge is safe, but the same north/south approach is now dangerous.
const safe=make();safe.position={x:west.x+90,y:west.y};safe.survival.elapsed=10.5-1/rules.hz;advance(safe,zero);assert.equal(safe.survival.health,safe.combat.maxHealth)
const dodger=make();dodger.position={x:west.x,y:west.y};dodger.survival.elapsed=4.5-1/rules.hz;advance(dodger,{x:1,y:0},0,false,false,true);assert.equal(dodger.survival.health,dodger.combat.maxHealth)
step(altar,11);assert(s.catacomb.blessed);assert.equal(s.health,m.combat.maxHealth);assert(s.buffs.fury>s.elapsed)
const fury=s.buffs.fury;step(altar,11.5);assert.equal(s.buffs.fury,fury)
s.immunity=0;step(west,16.5);assert.equal(s.health,m.combat.maxHealth-ritualRules.damage) // blessing does not disable rituals
// Navigate from actual spawn into west hall and replay the encounter without teleports.
const replay={mapId:map.id,ticks:0,commands:[],choices:[]},run=createMatch(9,'mage',undefined,true,true,map.id)
let visited=false
while(!run.survival.ended){const input=run.tick<100?{x:0,y:-1}:run.tick<240?{x:-1,y:0}:run.tick<300?{x:0,y:-1}:run.tick<465?{x:-1,y:0}:zero,attack={aim:32,firing:true,special:false}
  recordCommand(replay,run.tick+1,input,attack);advance(run,input,attack.aim,true)
  visited||=run.survival.catacomb.nearby===0
  while(run.combat.offers.length){const id=run.combat.offers[0];assert(choose(run,id));replay.choices.push([run.tick,id])}}
assert(visited,'route did not reach ritual chamber')
replay.ticks=run.tick;const again=reproduce(9,replay,'mage',undefined,undefined,true,true)
assert.equal(again.health,run.survival.health);assert.deepEqual(again.position,run.position);assert.equal(again.kills,run.combat.kills)
console.log('Catacombs: navigation, alternating beams, safe corners, dodge, seal timing, one-time blessing and replay',replay.ticks,'ticks')
