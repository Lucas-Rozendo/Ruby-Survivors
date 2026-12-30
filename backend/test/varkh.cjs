const assert=require('node:assert/strict')
const rules=require('../build/rules.json')
const {createMatch,advance,choose,reproduce}=require('../build/match.js')
const {updateSurvival}=require('../build/survival.js')
const {updateCombat}=require('../build/combat.js')
const {createVarkh,varkhRules,varkhOpen,varkhBuried,varkhScale,varkhSegmentContact}=require('../build/varkh.js')
const {matchStatus}=require('../build/matchStatus.js')
const {freeAt}=require('../build/mapCollision.js')
const {validRewards,rollEquipmentLoot,createEquipmentLoot}=require('../build/equipmentLoot.js')
const {equipmentBonuses,emptyEquipment}=require('../build/equipment.js')
const dt=1/rules.hz,zero={x:0,y:0}
function encounter(distance,ratio=1,map='classic',hero='mage'){
  const m=createMatch(19,hero,undefined,true,true,map,false,true),s=m.survival;s.nextSpawn=Infinity
  const e={kind:'golem',x:m.position.x-distance,y:m.position.y,health:760*ratio,maxHealth:760,speed:76,damage:23,power:1,phase:0,facing:1,varkh:createVarkh()}
  s.enemies.push(e);m.combat.critRandom=()=>1
  return {m,s,e,g:e.varkh,step:(p=m.position)=>updateSurvival(s,p,undefined,s.map.bounds,dt)}
}
function until(a,condition,p=a.m.position){for(let i=0;i<500&&!condition();i++)a.step(p);assert(condition(),'condition not reached')}
for(const [map,enabled,expected] of [['abyssalMines',true,true],['abyssalMines',false,false],['cursedForest',true,false],['condemnedCemetery',true,false],['classic',true,false]]){
  const m=createMatch(19,'mage',undefined,true,true,map,false,true,enabled),s=m.survival,i=s.map.bosses.findIndex(b=>b.kind==='golem');s.bossIndex=i;s.elapsed=s.map.bosses[i].at-dt;s.nextSpawn=Infinity
  for(let j=0;j<120&&!s.enemies.length;j++)updateSurvival(s,m.position,undefined,s.map.bounds,dt)
  const e=s.enemies.find(e=>e.kind==='golem');assert(e);assert.equal(!!e.varkh,expected)
  if(expected){assert.equal(e.health,760);assert.equal(matchStatus(m.combat,s).boss.name,varkhRules.name)}
  if(map==='condemnedCemetery')assert(e.executioner);if(map==='cursedForest')assert(e.tharok)
}
const charge=encounter(160);charge.step();const c=charge.g.cast;assert.equal(c.kind,'tunnel');assert(varkhSegmentContact(c.origin,c.target,charge.m.position));const locked={...c.target}
until(charge,()=>varkhBuried(charge.e,charge.s.elapsed),{x:charge.m.position.x,y:charge.m.position.y+95});assert.equal(varkhScale(charge.e,charge.s.elapsed),.45);assert.deepEqual(c.target,locked)
until(charge,()=>varkhOpen(charge.e,charge.s.elapsed),{x:charge.m.position.x,y:charge.m.position.y+95});assert.equal(charge.s.health,100);assert.deepEqual({x:charge.e.x,y:charge.e.y},locked);assert.equal(varkhScale(charge.e,charge.s.elapsed),1.55);assert(matchStatus(charge.m.combat,charge.s).boss.vulnerable)
until(charge,()=>!varkhOpen(charge.e,charge.s.elapsed),{x:charge.m.position.x,y:charge.m.position.y+95});assert.equal(varkhScale(charge.e,charge.s.elapsed),.8)
const hit=encounter(160);hit.step();until(hit,()=>varkhOpen(hit.e,hit.s.elapsed));assert.equal(hit.s.health,69)
const evade=encounter(160);evade.step();evade.s.dodge.active=true;until(evade,()=>varkhOpen(evade.e,evade.s.elapsed));assert.equal(evade.s.health,100)
for(const escaped of [false,true]){const a=encounter(65);a.step();const c=a.g.cast;assert.equal(c.kind,'ambush');const p=escaped?{x:a.m.position.x,y:a.m.position.y+95}:a.m.position;until(a,()=>varkhBuried(a.e,a.s.elapsed),p);assert(!varkhOpen(a.e,a.s.elapsed));assert.equal(a.s.health,100);until(a,()=>varkhOpen(a.e,a.s.elapsed),p);assert.equal(a.s.health,escaped?100:68)}
for(const ratio of [.6,.3]){const a=encounter(160,ratio);a.g.last='tunnel';a.step();const c=a.g.cast;assert.equal(c.kind,'shards');assert.equal(a.g.phase,ratio===.6?2:3);assert.equal(c.spots.length,ratio===.6?3:5);assert(c.spots.every((q,i)=>i===0||q.at>c.spots[i-1].at));until(a,()=>varkhOpen(a.e,a.s.elapsed));assert.equal(a.s.health,72)}
const avoidShards=encounter(160,.3);avoidShards.g.last='tunnel';avoidShards.step();until(avoidShards,()=>varkhOpen(avoidShards.e,avoidShards.s.elapsed),{x:avoidShards.m.position.x+120,y:avoidShards.m.position.y+120});assert.equal(avoidShards.s.health,100)
const twice=encounter(160,.3);twice.step();const safe={x:twice.m.position.x,y:twice.m.position.y+100};until(twice,()=>twice.g.cast.repeat,safe);assert(!varkhOpen(twice.e,twice.s.elapsed));const second=twice.g.cast;assert.equal(second.kind,'tunnel');assert(Math.abs(second.strike-second.started-.85)<1e-8)
until(twice,()=>varkhOpen(twice.e,twice.s.elapsed),{x:safe.x+150,y:safe.y});assert.equal(twice.s.health,100)
const wall=encounter(60,1,'ruinedCloister');wall.e.x=480;wall.e.y=100;wall.g.last='ambush';wall.step({x:540,y:100});const w=wall.g.cast;assert.equal(w.kind,'tunnel');assert(w.target.x<552);until(wall,()=>varkhOpen(wall.e,wall.s.elapsed),{x:540,y:185});assert(freeAt(wall.s.map,wall.e,rules.enemies.golem.radius));assert(wall.e.x<552)
const bridge=encounter(160,1,'abyssalMines');bridge.e.x=610;bridge.e.y=300;bridge.step({x:785,y:300});assert.equal(bridge.g.cast.kind,'tunnel');assert(bridge.g.cast.target.x>832)
for(let i=0;i<250&&!varkhOpen(bridge.e,bridge.s.elapsed);i++){bridge.step({x:785,y:360});assert(freeAt(bridge.s.map,bridge.e,rules.enemies.golem.radius))}assert(varkhOpen(bridge.e,bridge.s.elapsed))
for(const open of [false,true]){const a=encounter(48);if(open)a.g.openUntil=10;const hp=a.e.health;updateCombat(a.m.combat,a.s,a.m.position,.2,32,true);assert(Math.abs(hp-a.e.health-rules.classes.mage.damage*(open?1.55:.8))<1e-8)}
const dead=encounter(48);dead.e.health=1;dead.s.health=60;updateCombat(dead.m.combat,dead.s,dead.m.position,.2,32,true);assert.equal(dead.s.health,85);assert.equal(dead.m.combat.bossesDefeated,1);assert.deepEqual(dead.m.combat.equipmentLoot.rewards,[{itemId:'abyssal-fang',quantity:1}]);assert(validRewards(dead.m.combat.equipmentLoot.rewards,dead.m.combat.kills));assert(dead.m.combat.effects.some(f=>f.varkh));assert.equal(dead.s.enemies.length,0)
const gear=equipmentBonuses({...emptyEquipment(),relic:'abyssal-fang'});assert.equal(gear.damage,.12);assert.equal(gear.crit,.04);assert.equal(gear.speed,-.06)
const loot=createEquipmentLoot(12);for(let i=0;i<500;i++)rollEquipmentLoot(loot,'mage',{kind:'elite',x:0,y:0},0);assert(!loot.rewards.some(item=>item.itemId==='abyssal-fang'))
const m=createMatch(19,'mage',undefined,true,true,'abyssalMines',false,true,true),replay={ticks:0,commands:[],choices:[],mapId:'abyssalMines',golemVersion:1,regionalBossVersion:1}
while(!m.survival.ended){advance(m,zero);while(m.combat.offers.length){const id=m.combat.offers[0];assert(choose(m,id));replay.choices.push([m.tick,id])}}
replay.ticks=m.tick;assert.equal(reproduce(19,replay,'mage',undefined,undefined,true,true).health,m.survival.health);assert.throws(()=>reproduce(19,replay,'mage'));assert.throws(()=>reproduce(19,{...replay,mapId:'classic'},'mage',undefined,undefined,true,true))
for(const hero of ['mage','knight']){
  const desired=hero==='mage'?140:59,a=encounter(desired,1,'classic',hero);a.m.combat.ranks.power=3;a.m.combat.ranks.boots=2
  const seen=new Set()
  for(let i=0;i<65*rules.hz&&!a.s.ended&&a.e.health>0;i++){
    const p=a.m.position,dx=a.e.x-p.x,dy=a.e.y-p.y,d=Math.hypot(dx,dy)||1,c=a.g.cast,approach={x:dx/d,y:dy/d},away={x:-dx/d,y:-dy/d}
    let motion=d>desired+5?approach:d<desired-5?away:zero
    if(c&&a.s.elapsed<c.end){
      if(c.kind==='tunnel'){
        const lx=c.target.x-c.origin.x,ly=c.target.y-c.origin.y,l=Math.hypot(lx,ly)||1,sign=Math.sign((p.x-c.origin.x)*(-ly)+(p.y-c.origin.y)*lx)||1
        motion=varkhSegmentContact(c.origin,c.target,p,43)?{x:-ly/l*sign,y:lx/l*sign}:zero
      }else if(c.kind==='ambush'){
        const bx=p.x-c.target.x,by=p.y-c.target.y,b=Math.hypot(bx,by);motion=b<78?(b>1?{x:bx/b,y:by/b}:{x:-dy/d,y:dx/d}):zero
      }else motion=c.spots.some(q=>q.until>a.s.elapsed&&Math.hypot(q.x-p.x,q.y-p.y)<48)?{x:-dy/d,y:dx/d}:zero
    }
    const aim=(Math.round(Math.atan2(dy,dx)*rules.combat.aimSteps/(2*Math.PI))+rules.combat.aimSteps)%rules.combat.aimSteps
    advance(a.m,motion,aim,true,a.m.combat.specialCharge>=rules.combat.specialCost);seen.add(a.g.phase);while(a.m.combat.offers.length)choose(a.m,a.m.combat.offers[0])
  }
  assert(a.e.health<=0&&a.s.health>0&&seen.has(2)&&seen.has(3),`${hero}: hp=${a.s.health}, boss=${a.e.health}, phases=${[...seen]}`)
  console.log(`${hero}: Varkh derrotada em ${a.s.elapsed.toFixed(1)} s, HP ${a.s.health}`)
}
console.log(`Varkh: spawn, investida móvel, emboscada, fragmentos, duas investidas, paredes, esquiva, vulnerabilidade, recompensa e replay (${m.tick} ticks)`)
