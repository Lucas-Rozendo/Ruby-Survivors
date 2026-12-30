const assert = require('node:assert/strict')
const {createMatch, advance, choose, reproduce, recordCommand} = require('../build/match.js')
const {getMap} = require('../build/maps.js')
const {freeAt, wallFraction} = require('../build/mapCollision.js')
const {vigilTicks, explorationHint} = require('../build/cemeteryExploration.js')
const {validRewards} = require('../build/equipmentLoot.js')
const rules = require('../build/rules.json')
const map=getMap('condemnedCemetery'), zero={x:0,y:0}
assert.throws(()=>createMatch(7,'mage',undefined,false,false,map.id))
// BFS using the same swept footprint as gameplay. Every landmark must actually be reachable.
const center=(i)=>({x:(i%map.columns+.5)*32,y:(Math.floor(i/map.columns)+.5)*32})
const cell=p=>Math.floor(p.y/32)*map.columns+Math.floor(p.x/32)
const radius=rules.survival.radius, seen=new Set([cell(map.start)]),queue=[cell(map.start)]
for(let head=0;head<queue.length;head++){
  const i=queue[head],x=i%map.columns,y=Math.floor(i/map.columns)
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
    if(x+dx<0||x+dx>=map.columns||y+dy<0||y+dy>=map.rows)continue
    const j=i+dx+dy*map.columns
    if(!seen.has(j)&&freeAt(map,center(j),radius)&&wallFraction(map,center(i),center(j),radius)===1){seen.add(j);queue.push(j)}
  }
}
for(const p of map.pointsOfInterest){assert(freeAt(map,p,radius));assert(seen.has(cell(p)),p.name)}
const m=createMatch(7,'mage',undefined,true,true,map.id)
m.survival.nextSpawn=Infinity
const [chest,altar,secret,blessing]=map.pointsOfInterest
const stay=(p,ticks)=>{m.position={x:p.x,y:p.y};for(let i=0;i<ticks;i++)advance(m,zero)}
stay(secret,10);assert.equal(m.combat.equipmentLoot.count,0)
stay(chest,10);stay(chest,10);assert.equal(m.combat.equipmentLoot.count,1)
m.survival.health=50
stay(altar,vigilTicks-1);assert(!m.survival.exploration.altar)
stay(chest,1);assert.equal(m.survival.exploration.vigil,0)
stay(altar,vigilTicks);assert(m.survival.exploration.altar);assert.equal(m.survival.health,80)
assert(m.survival.buffs.protection>m.survival.elapsed)
stay(secret,10);stay(secret,10);assert.equal(m.combat.equipmentLoot.count,2)
assert(validRewards(m.combat.equipmentLoot.rewards,2));assert(!validRewards(m.combat.equipmentLoot.rewards,0))
stay(blessing,1);assert(m.survival.exploration.blessing);const expires=m.survival.buffs.fury
stay(blessing,20);assert.equal(m.survival.buffs.fury,expires)
assert.match(explorationHint(m.survival.exploration),/Todos/)
const replay={mapId:map.id,ticks:0,commands:[],choices:[]}
const run=createMatch(7,'mage',undefined,true,true,map.id)
while(!run.survival.ended){
  const input={x:0,y:-1},attack={aim:48,firing:true,special:false}
  recordCommand(replay,run.tick+1,input,attack);advance(run,input,attack.aim,true)
  while(run.combat.offers.length){const id=run.combat.offers[0];assert(choose(run,id));replay.choices.push([run.tick,id])}
}
replay.ticks=run.tick
const again=reproduce(7,replay,'mage',undefined,undefined,true,true)
assert.deepEqual(again.loot,run.combat.equipmentLoot.rewards);assert.deepEqual(again.position,run.position);assert.equal(again.health,run.survival.health)
console.log('Cemetery: reachable landmarks, unique loot, interrupted vigil, altar, secret and replay',replay.ticks,'ticks')
