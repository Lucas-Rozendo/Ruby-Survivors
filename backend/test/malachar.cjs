const assert=require('node:assert/strict')
const rules=require('../build/rules.json')
const {createMatch,advance,choose,reproduce}=require('../build/match.js')
const {updateSurvival}=require('../build/survival.js')
const {updateCombat}=require('../build/combat.js')
const {createMalachar,malacharRules,malacharOpen,malacharScale,ritualContact}=require('../build/malachar.js')
const {matchStatus}=require('../build/matchStatus.js')
const {validRewards,rollEquipmentLoot,createEquipmentLoot}=require('../build/equipmentLoot.js')
const {equipmentBonuses,emptyEquipment}=require('../build/equipment.js')
const dt=1/rules.hz,zero={x:0,y:0}
function encounter(distance,ratio=1,map='classic',hero='mage'){
  const m=createMatch(19,hero,undefined,true,true,map,true,true),s=m.survival;s.nextSpawn=Infinity
  const e={kind:'golem',x:m.position.x-distance,y:m.position.y,health:780*ratio,maxHealth:780,speed:70,damage:22,power:1,phase:0,facing:1,malachar:createMalachar()}
  s.enemies.push(e);m.combat.critRandom=()=>1
  return {m,s,e,g:e.malachar,step:(p=m.position)=>updateSurvival(s,p,undefined,s.map.bounds,dt)}
}
function until(a,condition,p=a.m.position){for(let i=0;i<800&&!condition();i++)a.step(p);assert(condition(),'condition not reached')}
for(const [map,enabled,expected] of [['crimsonCatacombs',true,true],['crimsonCatacombs',false,false],['abyssalMines',true,false],['cursedForest',true,false],['condemnedCemetery',true,false],['classic',true,false]]){
  const m=createMatch(19,'mage',undefined,true,true,map,true,true,enabled),s=m.survival,i=s.map.bosses.findIndex(b=>b.kind==='golem');s.bossIndex=i;s.elapsed=s.map.bosses[i].at-dt;s.nextSpawn=Infinity
  for(let j=0;j<120&&!s.enemies.length;j++)updateSurvival(s,m.position,undefined,s.map.bounds,dt)
  const e=s.enemies.find(e=>e.kind==='golem');assert(e);assert.equal(!!e.malachar,expected);if(expected){assert.equal(e.health,780);assert.equal(matchStatus(m.combat,s).boss.name,malacharRules.name)}
  if(map==='abyssalMines')assert(e.varkh);if(map==='condemnedCemetery')assert(e.executioner);if(map==='cursedForest')assert(e.tharok)
}
for(const [ratio,count] of [[1,1],[.6,3]]){const a=encounter(160,ratio);a.g.summonAt=Infinity;a.step();const c=a.g.cast;assert.equal(c.kind,'edict');assert.equal(c.rays.length,count);assert(ritualContact(c.rays[count===1?0:1],a.m.position,malacharRules.edict.width));until(a,()=>malacharOpen(a.e,a.s.elapsed));assert.equal(a.s.health,74);assert.equal(malacharScale(a.e,a.s.elapsed),1.5)}
const dodge=encounter(160);dodge.step();dodge.s.dodge.active=true;until(dodge,()=>malacharOpen(dodge.e,dodge.s.elapsed));assert.equal(dodge.s.health,100)
const cross=encounter(65);cross.step();const ritual=cross.g.cast;assert.equal(ritual.kind,'eclipse');assert.equal(ritual.rays.length,4);const safe={x:cross.m.position.x+45,y:cross.m.position.y+45};until(cross,()=>malacharOpen(cross.e,cross.s.elapsed),safe);assert.equal(cross.s.health,100);assert.equal(matchStatus(cross.m.combat,cross.s).boss.vulnerable,true)
const double=encounter(65,.25);double.g.summonAt=Infinity;double.step();const first=double.g.cast;until(double,()=>double.g.cast.repeat,{x:double.m.position.x+45,y:double.m.position.y+45});assert(!malacharOpen(double.e,double.s.elapsed));assert.equal(double.g.cast.angle,first.angle+Math.PI/4);until(double,()=>malacharOpen(double.e,double.s.elapsed),{x:double.m.position.x+60,y:double.m.position.y});assert.equal(double.s.health,100)
const wall=encounter(60,1,'ruinedCloister');wall.e.x=480;wall.e.y=100;wall.step({x:540,y:100});assert.equal(wall.g.cast.kind,'eclipse');const ray=wall.g.cast.rays.find(r=>r.end.x>r.origin.x);assert(ray.end.x<576);until(wall,()=>malacharOpen(wall.e,wall.s.elapsed),{x:620,y:100});assert.equal(wall.s.health,100)
for(const ratio of [.6,.25]){const a=encounter(160,ratio);a.step();const c=a.g.cast;assert.equal(c.kind,'summon');assert.equal(c.spots.length,ratio===.6?2:3);assert(matchStatus(a.m.combat,a.s).boss.channeling);until(a,()=>a.g.warded);assert.equal(a.g.summoned,c.spots.length);assert.equal(a.s.enemies.filter(e=>e.malacharAcolyte).length,c.spots.length);assert.equal(malacharScale(a.e,a.s.elapsed),.55);assert(matchStatus(a.m.combat,a.s).boss.warded)
  // Actual combat kill of a summoned thrall must not grant XP, kill, loot, or special charge.
  const thrall=a.s.enemies.find(e=>e.malacharAcolyte);thrall.x=a.m.position.x-48;thrall.y=a.m.position.y;thrall.health=1;const before={kills:a.m.combat.kills,charge:a.m.combat.specialCharge,rewards:a.m.combat.equipmentLoot.count};updateCombat(a.m.combat,a.s,a.m.position,.2,32,true);assert(!a.s.enemies.includes(thrall));assert.deepEqual({kills:a.m.combat.kills,charge:a.m.combat.specialCharge,rewards:a.m.combat.equipmentLoot.count},before)
  for(let i=a.s.enemies.length-1;i>=0;i--)if(a.s.enemies[i].malacharAcolyte)a.s.enemies.splice(i,1);a.step();assert(malacharOpen(a.e,a.s.elapsed));assert(!a.g.warded);assert(a.g.openUntil-a.s.elapsed>2)
}
const interrupted=encounter(48,.6);interrupted.m.combat.ranks.power=3;interrupted.step();assert.equal(interrupted.g.cast.kind,'summon');const deadline=interrupted.g.cast.strike;for(let i=0;i<180&&!malacharOpen(interrupted.e,interrupted.s.elapsed);i++){interrupted.step();updateCombat(interrupted.m.combat,interrupted.s,interrupted.m.position,dt,32,true)}assert(malacharOpen(interrupted.e,interrupted.s.elapsed));assert(interrupted.s.elapsed<deadline);assert.equal(interrupted.g.summoned,0);assert(!interrupted.s.enemies.some(e=>e.malacharAcolyte))
const expiry=encounter(160,.6);expiry.step();until(expiry,()=>expiry.g.warded);expiry.g.summonAt=Infinity;const escape={x:expiry.m.position.x+200,y:expiry.m.position.y+200};until(expiry,()=>!expiry.g.warded,escape);assert(!expiry.s.enemies.some(e=>e.malacharAcolyte));assert(malacharOpen(expiry.e,expiry.s.elapsed))
const full=encounter(160,.25);full.g.summoned=6;full.step();assert.notEqual(full.g.cast.kind,'summon')
for(const open of [false,true]){const a=encounter(48);if(open)a.g.openUntil=10;const before=a.e.health;updateCombat(a.m.combat,a.s,a.m.position,.2,32,true);assert(Math.abs(before-a.e.health-rules.classes.mage.damage*(open?1.5:.85))<1e-8)}
const dead=encounter(48,.6);dead.step();until(dead,()=>dead.g.warded);dead.e.health=1;dead.s.health=60;for(const other of dead.s.enemies)if(other.malacharAcolyte){other.x=dead.m.position.x+190;other.y=dead.m.position.y+150}updateCombat(dead.m.combat,dead.s,dead.m.position,.2,32,true);assert.equal(dead.s.health,85);assert.equal(dead.m.combat.bossesDefeated,1);assert.deepEqual(dead.m.combat.equipmentLoot.rewards,[{itemId:'crimson-seal',quantity:1}]);assert(validRewards(dead.m.combat.equipmentLoot.rewards,dead.m.combat.kills));assert(dead.m.combat.effects.some(f=>f.malachar));dead.step();assert.equal(dead.s.enemies.length,0)
const gear=equipmentBonuses({...emptyEquipment(),relic:'crimson-seal'});assert.equal(gear.cadence,.14);assert.equal(gear.armor,-.03);assert.equal(gear.health,12)
const loot=createEquipmentLoot(12);for(let i=0;i<500;i++)rollEquipmentLoot(loot,'mage',{kind:'elite',x:0,y:0},0);assert(!loot.rewards.some(item=>item.itemId==='crimson-seal'))
const m=createMatch(19,'mage',undefined,true,true,'crimsonCatacombs',true,true,true),replay={ticks:0,commands:[],choices:[],mapId:'crimsonCatacombs',tacticsVersion:1,golemVersion:1,regionalBossVersion:1}
while(!m.survival.ended){advance(m,zero);while(m.combat.offers.length){const id=m.combat.offers[0];assert(choose(m,id));replay.choices.push([m.tick,id])}}
replay.ticks=m.tick;assert.equal(reproduce(19,replay,'mage',undefined,undefined,true,true).health,m.survival.health);assert.throws(()=>reproduce(19,replay,'mage'));assert.throws(()=>reproduce(19,{...replay,mapId:'classic'},'mage',undefined,undefined,true,true))
console.log(`Malachar: spawn, feixes, eclipse duplo, paredes, esquiva, acólitos, interrupção, expiração, recompensa e replay (${m.tick} ticks)`)
