const assert=require('node:assert/strict')
const rules=require('../build/rules.json')
const {createMatch,advance,choose,reproduce}=require('../build/match.js')
const {updateSurvival}=require('../build/survival.js')
const {updateCombat}=require('../build/combat.js')
const {createExecutioner,executionerRules,executionerOpen,executionerScale,executionerContact}=require('../build/executioner.js')
const {matchStatus}=require('../build/matchStatus.js')
const {validRewards}=require('../build/equipmentLoot.js')
const dt=1/rules.hz,zero={x:0,y:0}
function encounter(distance,ratio=1,map='classic',hero='mage'){
  const m=createMatch(19,hero,undefined,true,true,map,false,true),s=m.survival;s.nextSpawn=Infinity
  const e={kind:'golem',x:m.position.x-distance,y:m.position.y,health:660*ratio,maxHealth:660,speed:72,damage:22,power:1,phase:0,facing:1,executioner:createExecutioner()}
  s.enemies.push(e);m.combat.critRandom=()=>1
  return {m,s,e,g:e.executioner,step:(p=m.position)=>updateSurvival(s,p,undefined,s.map.bounds,dt)}
}
function until(a,condition,p=a.m.position){for(let i=0;i<400&&!condition();i++)a.step(p);assert(condition(),'condition not reached')}
for(const [map,enabled,expected] of [['condemnedCemetery',true,true],['condemnedCemetery',false,false],['classic',true,false]]){
  const m=createMatch(19,'mage',undefined,true,true,map,false,true,enabled),s=m.survival;const i=s.map.bosses.findIndex(b=>b.kind==='golem')
  s.bossIndex=i;s.elapsed=s.map.bosses[i].at-dt;s.nextSpawn=Infinity
  for(let j=0;j<60&&!s.enemies.length;j++)updateSurvival(s,m.position,undefined,s.map.bounds,dt)
  const e=s.enemies.find(e=>e.kind==='golem');assert(e);assert.equal(!!e.executioner,expected)
  if(expected){assert.equal(e.health,660);assert.equal(matchStatus(m.combat,s).boss.name,executionerRules.name)}
}
const sweep=encounter(65);sweep.step();assert.equal(sweep.g.cast.kind,'sweep');until(sweep,()=>sweep.g.cast.released);assert.equal(sweep.s.health,72)
assert(executionerOpen(sweep.e,sweep.s.elapsed));assert.equal(executionerScale(sweep.e,sweep.s.elapsed),1.45)
until(sweep,()=>!executionerOpen(sweep.e,sweep.s.elapsed));assert.equal(sweep.s.health,72);assert.equal(executionerScale(sweep.e,sweep.s.elapsed),.9)
const double=encounter(65,.25);double.step();assert.equal(double.g.phase,3);const first=double.g.cast
until(double,()=>double.g.cast.second,{x:double.e.x-70,y:double.e.y});assert(!executionerOpen(double.e,double.s.elapsed));assert.equal(double.g.cast.angle,first.angle+Math.PI)
until(double,()=>double.g.cast.released);assert.equal(double.s.health,100);assert(executionerOpen(double.e,double.s.elapsed))
assert.equal(matchStatus(double.m.combat,double.s).boss.vulnerable,true)
for(const dodge of [false,true]){
  const a=encounter(180);a.step();const cast=a.g.cast;assert.equal(cast.kind,'chain');assert(executionerContact(cast,a.m.position))
  until(a,()=>cast.released,dodge?{x:a.m.position.x,y:a.m.position.y+50}:a.m.position);assert.equal(a.s.health,dodge?100:74)
}
for(const [distance,hp] of [[45,100],[110,73],[180,100]]){
  const a=encounter(110,.6);a.step();assert.equal(a.g.phase,2);assert.equal(a.g.cast.kind,'toll');until(a,()=>a.g.cast.released,{x:a.e.x+distance,y:a.e.y});assert.equal(a.s.health,hp)
}
const dodge=encounter(65);dodge.step();dodge.s.dodge.active=true;until(dodge,()=>dodge.g.cast.released);assert.equal(dodge.s.health,100)
const wall=encounter(65,1,'ruinedCloister');wall.e.x=555;wall.e.y=100;wall.g.cast={kind:'sweep',origin:{x:555,y:100},angle:0,startedAt:0,strikeAt:.1,length:0,second:false,released:false,phase:1};until(wall,()=>wall.g.cast.released,{x:620,y:100});assert.equal(wall.s.health,100)
for(const open of [false,true]){
  const a=encounter(48);if(open)a.g.openUntil=10;const hp=a.e.health;updateCombat(a.m.combat,a.s,a.m.position,.2,32,true)
  assert(Math.abs(hp-a.e.health-rules.classes.mage.damage*(open?1.45:.9))<1e-8);assert.equal(a.g.hurtAt,a.s.elapsed)
}
const dead=encounter(48);dead.e.health=1;dead.s.health=60;updateCombat(dead.m.combat,dead.s,dead.m.position,.2,32,true)
assert.equal(dead.m.combat.bossesDefeated,1);assert.equal(dead.s.health,85);assert.deepEqual(dead.m.combat.equipmentLoot.rewards,[{itemId:'hollow-bell',quantity:1}]);assert(validRewards(dead.m.combat.equipmentLoot.rewards,dead.m.combat.kills));assert(dead.m.combat.effects.some(f=>f.executioner))
const m=createMatch(19,'mage',undefined,true,true,'condemnedCemetery',false,true,true),replay={ticks:0,commands:[],choices:[],mapId:'condemnedCemetery',golemVersion:1,regionalBossVersion:1}
while(!m.survival.ended){advance(m,zero);while(m.combat.offers.length){const id=m.combat.offers[0];assert(choose(m,id));replay.choices.push([m.tick,id])}}
replay.ticks=m.tick;assert.equal(reproduce(19,replay,'mage',undefined,undefined,true,true).health,m.survival.health)
assert.throws(()=>reproduce(19,replay,'mage'));assert.throws(()=>reproduce(19,{...replay,mapId:'classic'},'mage',undefined,undefined,true,true))
// Isolated skill-based policies: step out of the lane/sector, close in only when safe.
for(const hero of ['mage','knight']){
  const desired=hero==='mage'?125:53,a=encounter(desired,1,'classic',hero);a.m.combat.ranks.power=3;a.m.combat.ranks.boots=2
  const seen=new Set()
  for(let i=0;i<60*rules.hz&&!a.s.ended&&a.e.health>0;i++){
    const p=a.m.position,dx=a.e.x-p.x,dy=a.e.y-p.y,d=Math.hypot(dx,dy),cast=a.g.cast
    const radial={x:dx/d,y:dy/d},tangent={x:-dy/d,y:dx/d}
    let motion=d>desired+5?radial:d<desired-5?{x:-radial.x,y:-radial.y}:zero
    if(cast&&!cast.released){
      if(executionerContact(cast,p,15))motion=cast.kind==='toll'?(hero==='mage'?{x:-radial.x,y:-radial.y}:radial):tangent
      else motion=zero
    }
    const aim=(Math.round(Math.atan2(dy,dx)*rules.combat.aimSteps/(2*Math.PI))+rules.combat.aimSteps)%rules.combat.aimSteps
    advance(a.m,motion,aim,true,a.m.combat.specialCharge>=rules.combat.specialCost)
    seen.add(a.g.phase);while(a.m.combat.offers.length)choose(a.m,a.m.combat.offers[0])
  }
  assert(a.e.health<=0&&a.s.health>0&&seen.has(2)&&seen.has(3),`${hero}: hp=${a.s.health}, boss=${a.e.health}, phases=${[...seen]}`)
  console.log(`${hero}: Carrasco derrotado em ${a.s.elapsed.toFixed(1)} s, HP ${a.s.health}`)
}
console.log(`Carrasco: spawn regional, fases, golpes, esquiva, cobertura, vulnerabilidade, loot, replay (${m.tick} ticks)`)
