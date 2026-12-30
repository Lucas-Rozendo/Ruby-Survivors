const assert=require('node:assert/strict')
const {createMatch,advance,choose,reproduce,recordCommand}=require('../build/match.js')
const {getMap,mineBridges}=require('../build/maps.js')
const {freeAt,wallFraction,moveBody}=require('../build/mapCollision.js')
const {mineRules,mineDamage}=require('../build/mineExploration.js')
const rules=require('../build/rules.json')
const map=getMap('abyssalMines'),zero={x:0,y:0},dt=1/rules.hz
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
  for(const p of map.pointsOfInterest){assert(freeAt(map,p,radius),p.id);assert(seen.has(cell(p)),p.name+' radius '+radius)}
  for(const b of mineBridges){const a={x:b.x-32,y:b.y+b.height/2},end={x:b.x+b.width+32,y:a.y};assert.equal(wallFraction(map,a,end,radius),1)}
}
const from={x:600,y:640},to={x:860,y:640}
assert(wallFraction(map,from,to,9)<1);assert(moveBody(map,from,to,9).x<640)
const [west,east,forge,bridge]=map.pointsOfInterest
const make=()=>{const m=createMatch(9,'mage',undefined,true,true,map.id);m.survival.nextSpawn=Infinity;return m}
const m=make(),s=m.survival
const stay=(p,n)=>{m.position={x:p.x,y:p.y};for(let i=0;i<n;i++)advance(m,zero)}
stay(map.start,1);assert(s.mine.crystals.every(c=>c.phase==='ready'))
stay(bridge,1);assert.equal(s.mine.crystals[0].phase,'warning');assert.equal(s.health,m.combat.maxHealth)
stay(bridge,mineRules.warningTicks-1);assert.equal(s.health,m.combat.maxHealth)
stay(bridge,1);assert.equal(s.health,m.combat.maxHealth-mineRules.damage);assert.equal(s.mine.crystals[0].phase,'burst')
s.immunity=0;stay(bridge,1);assert.equal(s.health,m.combat.maxHealth-mineRules.damage)
stay(map.start,mineRules.burstTicks+mineRules.cooldownTicks);assert.equal(s.mine.crystals[0].phase,'ready')
stay(bridge,1);stay(map.start,mineRules.warningTicks);assert.equal(s.health,m.combat.maxHealth-mineRules.damage);assert.equal(s.mine.crystals[0].phase,'burst')
const dodger=make();dodger.position={x:bridge.x,y:bridge.y};advance(dodger,zero)
for(let i=0;i<mineRules.warningTicks-1;i++)advance(dodger,zero)
advance(dodger,{x:1,y:0},0,false,false,true);assert.equal(dodger.survival.health,dodger.combat.maxHealth)
stay(forge,1);assert(!s.mine.stabilized);stay(west,1);stay(west,10);assert.deepEqual(s.mine.cores,[true,false]);stay(forge,1);assert(!s.mine.stabilized)
stay(east,1);stay(forge,1);assert(s.mine.stabilized);assert.equal(s.health,m.combat.maxHealth);assert(s.buffs.protection>s.elapsed)
const protection=s.buffs.protection;stay(forge,10);assert.equal(s.buffs.protection,protection)
assert.equal(mineDamage(s.mine,map,bridge,s.elapsed+100),0)
// Natural route from spawn onto the lower west bridge; replay crosses an actual trigger.
const replay={mapId:map.id,ticks:0,commands:[],choices:[]},run=createMatch(9,'mage',undefined,true,true,map.id)
let triggered=false
while(!run.survival.ended){const input=run.tick<12?{x:1,y:0}:run.tick<85?{x:0,y:-1}:run.tick<245?{x:-1,y:0}:zero,attack={aim:32,firing:true,special:false}
  recordCommand(replay,run.tick+1,input,attack);advance(run,input,attack.aim,true)
  triggered||=run.survival.mine.crystals.some(c=>c.phase!=='ready')
  while(run.combat.offers.length){const id=run.combat.offers[0];assert(choose(run,id));replay.choices.push([run.tick,id])}}
assert(triggered,'route did not activate a bridge crystal')
replay.ticks=run.tick;const again=reproduce(9,replay,'mage',undefined,undefined,true,true)
assert.equal(again.health,run.survival.health);assert.deepEqual(again.position,run.position);assert.equal(again.kills,run.combat.kills)
console.log('Mines: four bridges, boss clearance, abyss, triggered blast/dodge, core/forge and replay',replay.ticks,'ticks')
