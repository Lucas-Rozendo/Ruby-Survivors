const assert=require('node:assert/strict')
const {createMatch,advance,choose,recordCommand,reproduce}=require('../build/match.js')
const {defaultActives}=require('../build/activeSkills.js')
const {offerLevel,chooseUpgrade}=require('../build/progression.js')
const {validWeaponPlan,isWeapon,isWeaponPath}=require('../build/weapons.js')
const {isSpecialization}=require('../build/specializations.js')
const {updateMineEvents}=require('../build/mineExploration.js')
const {updateExploration,vigilTicks}=require('../build/cemeteryExploration.js')
const {updateForestEvents,forestRules,forestZones}=require('../build/forestExploration.js')
const {updateCatacombEvents}=require('../build/catacombExploration.js')
const {dropLoot}=require('../build/loot.js')
const rules=require('../build/rules.json')
const talents={level:10,nodes:[],core:null},kit=defaultActives('mage'),plan=['ray']
const setup=(map='classic')=>createMatch(42,'mage',undefined,true,true,map,false,false,false,true,kit,true,talents,plan)
assert(!validWeaponPlan('mage',9,plan));assert(!validWeaponPlan('mage',10,['axe']))
const m=setup(),c=m.combat
assert.equal(c.weapon.id,'ray')
c.xp=200
offerLevel(c,m.position,59);assert.equal(c.offers.length,0)
for(let i=1;i<=5;i++){
  offerLevel(c,m.position,i*60);assert.equal(c.offers.length,3)
  assert(c.offers.every(id=>!isWeapon(id)&&!isWeaponPath(id)&&!isSpecialization(id)))
  m.survival.elapsed=i*60;assert(chooseUpgrade(c,m.survival,m.position,c.offers[0]))
  assert.equal(c.offers.length,0)
}
assert.equal(c.level,6);assert.equal(c.xp,98)
offerLevel(c,m.position,420);assert.equal(c.offers.length,0)
const mine=setup('abyssalMines')
for(const id of ['western-core','eastern-core','mine-forge']){
  const p=mine.survival.map.pointsOfInterest.find(p=>p.id===id)
  updateMineEvents(mine.combat,mine.survival,p);updateMineEvents(mine.combat,mine.survival,p)
}
assert.equal(mine.combat.xp,16);assert.equal(mine.combat.hybrid.objectives.length,3)
const cemetery=setup('condemnedCemetery')
for(const id of ['grave-chest','memory-altar','hidden-ossuary','mourning-altar']){
  const p=cemetery.survival.map.pointsOfInterest.find(p=>p.id===id)
  for(let i=0;i<(id==='memory-altar'?vigilTicks:2);i++)updateExploration(cemetery.combat,cemetery.survival,p)
}
assert.equal(cemetery.combat.xp,22);assert.equal(cemetery.combat.hybrid.objectives.length,4)
const forest=setup('cursedForest')
for(const [i,zone] of forestZones.slice(0,2).entries()){
  forest.survival.elapsed=i===0?0:5
  const p=forest.survival.map.pointsOfInterest.find(p=>p.id===zone.id)
  for(let j=0;j<=forestRules.cleanseTicks;j++)updateForestEvents(forest.combat,forest.survival,p)
}
forest.survival.health--
updateForestEvents(forest.combat,forest.survival,forest.survival.map.pointsOfInterest.find(p=>p.id==='dew-spring'))
assert.equal(forest.combat.xp,16);assert.equal(forest.combat.hybrid.objectives.length,3)
const catacomb=setup('crimsonCatacombs')
for(const [i,id] of ['vow-seal','eclipse-seal','crimson-reliquary'].entries()){
  catacomb.survival.elapsed=i===0?4.5:i===1?7.5:8
  const p=catacomb.survival.map.pointsOfInterest.find(p=>p.id===id)
  updateCatacombEvents(catacomb.combat,catacomb.survival,p);updateCatacombEvents(catacomb.combat,catacomb.survival,p)
}
assert.equal(catacomb.combat.xp,16);assert.equal(catacomb.combat.hybrid.objectives.length,3)
dropLoot(cemetery.combat,cemetery.survival,{...cemetery.position,kind:'elite'})
assert.equal(cemetery.combat.crystals.at(-1).xp,2*rules.progression.xpByKind.elite)
const r=setup(),replay={ticks:0,commands:[],choices:[],flowVersion:1,activeVersion:1,activeLoadout:kit,comboVersion:1,talentVersion:1,talents,hybridVersion:1,weaponPlan:plan}
while(!r.survival.ended){
  const n=r.tick+1,dist=e=>(e.x-r.position.x)**2+(e.y-r.position.y)**2
  const target=r.survival.enemies.reduce((best,e)=>!best||dist(e)<dist(best)?e:best,null)
  const aim=target?((Math.round(Math.atan2(target.y-r.position.y,target.x-r.position.x)*64/(2*Math.PI))%64)+64)%64:0
  const input=target&&dist(target)<55**2?{x:Math.sign(r.position.x-target.x),y:Math.sign(r.position.y-target.y)}:{x:0,y:0}
  const attack={aim,firing:true,special:n%131===1,dodge:n%113===1,active:n%31===1?1:n%53===1?2:0}
  recordCommand(replay,n,input,attack);advance(r,input,aim,true,attack.special,attack.dodge,false,attack.active)
  while(r.combat.offers.length){const id=r.combat.offers[0];assert(choose(r,id));replay.choices.push([r.tick,id])}
}
replay.ticks=r.tick
assert(replay.choices.length>0)
const result=reproduce(42,replay,'mage',undefined,undefined,true,true)
assert.equal(result.health,r.survival.health);assert.equal(result.kills,r.combat.kills);assert.equal(result.level,r.combat.level)
assert.deepEqual(result.position,r.position);assert.equal(result.elites,r.combat.hybrid.elites)
assert.throws(()=>reproduce(42,{...replay,weaponPlan:['axe']},'mage',undefined,undefined,true,true),/Invalid hybrid/)
console.log(`Hybrid: five gated offers, banked XP, objective rewards, elite loot, permanent weapon and ${replay.ticks} tick replay.`)
