const assert=require('node:assert/strict')
const rules=require('../build/rules.json')
const {createMatch,advance,choose,reproduce}=require('../build/match.js')
const {updateSurvival}=require('../build/survival.js')
const {updateCombat}=require('../build/combat.js')
const {createTharok,tharokRules,tharokOpen,tharokScale,tharokBranchContact}=require('../build/tharok.js')
const {matchStatus}=require('../build/matchStatus.js')
const {validRewards,rollEquipmentLoot,createEquipmentLoot}=require('../build/equipmentLoot.js')
const {equipmentBonuses,emptyEquipment}=require('../build/equipment.js')
const dt=1/rules.hz,zero={x:0,y:0}
function encounter(distance,ratio=1,map='classic',hero='mage'){
  const m=createMatch(19,hero,undefined,true,true,map,false,true),s=m.survival;s.nextSpawn=Infinity
  const e={kind:'golem',x:m.position.x-distance,y:m.position.y,health:740*ratio,maxHealth:740,speed:68,damage:24,power:1,phase:0,facing:1,tharok:createTharok()}
  s.enemies.push(e);m.combat.critRandom=()=>1
  return {m,s,e,g:e.tharok,step:(p=m.position)=>updateSurvival(s,p,undefined,s.map.bounds,dt)}
}
function until(a,condition,p=a.m.position){for(let i=0;i<400&&!condition();i++)a.step(p);assert(condition(),'condition not reached')}
for(const [map,enabled,expected] of [['cursedForest',true,true],['cursedForest',false,false],['condemnedCemetery',true,false],['classic',true,false]]){
  const m=createMatch(19,'mage',undefined,true,true,map,false,true,enabled),s=m.survival,i=s.map.bosses.findIndex(b=>b.kind==='golem')
  s.bossIndex=i;s.elapsed=s.map.bosses[i].at-dt;s.nextSpawn=Infinity
  for(let j=0;j<120&&!s.enemies.length;j++)updateSurvival(s,m.position,undefined,s.map.bounds,dt)
  const e=s.enemies.find(e=>e.kind==='golem');assert(e);assert.equal(!!e.tharok,expected)
  if(expected){assert.equal(e.health,740);assert.equal(matchStatus(m.combat,s).boss.name,tharokRules.name)}
  if(map==='condemnedCemetery')assert(e.executioner)
}
for(const [ratio,count] of [[1,3],[.25,5]]){
  const a=encounter(170,ratio);a.step();const c=a.g.cast;assert.equal(c.kind,'roots');assert.equal(c.spots.length,count);assert.equal(a.g.phase,ratio===1?1:3)
  const locked=JSON.stringify(c.spots);assert(c.spots.every((q,i)=>i===0||q.at>c.spots[i-1].at));until(a,()=>a.s.elapsed>=c.strike,{x:a.m.position.x,y:a.m.position.y+75});assert.equal(JSON.stringify(c.spots),locked);assert(!tharokOpen(a.e,a.s.elapsed))
  until(a,()=>tharokOpen(a.e,a.s.elapsed),{x:a.m.position.x,y:a.m.position.y+75});assert.equal(a.s.health,100);assert.equal(tharokScale(a.e,a.s.elapsed),1.5)
  assert(matchStatus(a.m.combat,a.s).boss.vulnerable);until(a,()=>!tharokOpen(a.e,a.s.elapsed));assert.equal(tharokScale(a.e,a.s.elapsed),.85)
}
const roots=encounter(170);roots.step();until(roots,()=>tharokOpen(roots.e,roots.s.elapsed));assert.equal(roots.s.health,72)
const branch=encounter(65);branch.step();assert.equal(branch.g.cast.kind,'branch');assert(tharokBranchContact(branch.g.cast,branch.m.position));until(branch,()=>tharokOpen(branch.e,branch.s.elapsed));assert.equal(branch.s.health,70)
const flank=encounter(65);flank.step();until(flank,()=>tharokOpen(flank.e,flank.s.elapsed),{x:flank.e.x-65,y:flank.e.y});assert.equal(flank.s.health,100)
for(const ratio of [.6,.25]){
  const a=encounter(160,ratio);a.g.last='roots';a.step();const c=a.g.cast;assert.equal(c.kind,'thorns');assert.equal(c.spots.length,ratio===.6?2:3)
  until(a,()=>a.s.elapsed>=c.strike+.3,{x:a.m.position.x+95,y:a.m.position.y});assert.equal(a.s.health,100);assert(!tharokOpen(a.e,a.s.elapsed));a.s.dodge.active=true;a.step();assert.equal(a.s.health,100);a.s.dodge.active=false
  until(a,()=>tharokOpen(a.e,a.s.elapsed));assert.equal(a.s.health,75)
}
const wall=encounter(65,1,'ruinedCloister');wall.e.x=555;wall.e.y=100;wall.g.cast={kind:'branch',origin:{x:555,y:100},angle:0,started:0,strike:.1,end:.24,spots:[],hit:false,phase:1};until(wall,()=>tharokOpen(wall.e,wall.s.elapsed),{x:620,y:100});assert.equal(wall.s.health,100)
for(const open of [false,true]){const a=encounter(48);if(open)a.g.openUntil=10;const before=a.e.health;updateCombat(a.m.combat,a.s,a.m.position,.2,32,true);assert(Math.abs(before-a.e.health-rules.classes.mage.damage*(open?1.5:.85))<1e-8)}
const dead=encounter(48);dead.e.health=1;dead.s.health=60;updateCombat(dead.m.combat,dead.s,dead.m.position,.2,32,true);assert.equal(dead.s.health,85);assert.equal(dead.m.combat.bossesDefeated,1);assert.deepEqual(dead.m.combat.equipmentLoot.rewards,[{itemId:'heartseed',quantity:1}]);assert(validRewards(dead.m.combat.equipmentLoot.rewards,dead.m.combat.kills));assert(dead.m.combat.effects.some(f=>f.tharok));assert.equal(dead.s.enemies.length,0)
const gear=equipmentBonuses({...emptyEquipment(),relic:'heartseed'});assert.equal(gear.speed,.08);assert.equal(gear.armor,.05);assert.equal(gear.cadence,-.04)
const loot=createEquipmentLoot(12);for(let i=0;i<500;i++)rollEquipmentLoot(loot,'mage',{kind:'elite',x:0,y:0},0);assert(!loot.rewards.some(item=>item.itemId==='heartseed'))
const m=createMatch(19,'mage',undefined,true,true,'cursedForest',false,true,true),replay={ticks:0,commands:[],choices:[],mapId:'cursedForest',golemVersion:1,regionalBossVersion:1}
while(!m.survival.ended){advance(m,zero);while(m.combat.offers.length){const id=m.combat.offers[0];assert(choose(m,id));replay.choices.push([m.tick,id])}}
replay.ticks=m.tick;assert.equal(reproduce(19,replay,'mage',undefined,undefined,true,true).health,m.survival.health);assert.throws(()=>reproduce(19,replay,'mage'));assert.throws(()=>reproduce(19,{...replay,mapId:'classic'},'mage',undefined,undefined,true,true))
for(const hero of ['mage','knight']){
  const desired=hero==='mage'?140:59,a=encounter(desired,1,'classic',hero);a.m.combat.ranks.power=3;a.m.combat.ranks.boots=2
  const seen=new Set()
  for(let i=0;i<60*rules.hz&&!a.s.ended&&a.e.health>0;i++){
    const p=a.m.position,dx=a.e.x-p.x,dy=a.e.y-p.y,d=Math.hypot(dx,dy),c=a.g.cast
    const approach={x:dx/d,y:dy/d},away={x:-dx/d,y:-dy/d},side={x:-dy/d,y:dx/d}
    let motion=d>desired+5?approach:d<desired-5?away:zero
    if(c&&a.s.elapsed<c.end){
      const danger=c.kind==='branch'?tharokBranchContact(c,p,15):c.spots.some(q=>q.until>a.s.elapsed&&Math.hypot(q.x-p.x,q.y-p.y)<tharokRules[c.kind].radius+15)
      motion=danger?(c.kind==='thorns'?away:side):zero
    }
    const aim=(Math.round(Math.atan2(dy,dx)*rules.combat.aimSteps/(2*Math.PI))+rules.combat.aimSteps)%rules.combat.aimSteps
    advance(a.m,motion,aim,true,a.m.combat.specialCharge>=rules.combat.specialCost);seen.add(a.g.phase);while(a.m.combat.offers.length)choose(a.m,a.m.combat.offers[0])
  }
  assert(a.e.health<=0&&a.s.health>0&&seen.has(2)&&seen.has(3),`${hero}: hp=${a.s.health}, boss=${a.e.health}, phases=${[...seen]}`)
  console.log(`${hero}: Tharok derrotado em ${a.s.elapsed.toFixed(1)} s, HP ${a.s.health}`)
}
console.log(`Tharok: spawn regional, fases, ataques, esquiva, cobertura, vulnerabilidade, relíquia exclusiva e replay (${m.tick} ticks)`)
