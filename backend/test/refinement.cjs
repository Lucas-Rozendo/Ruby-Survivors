const assert=require('node:assert/strict')
const {createMatch,advance,choose,recordCommand,reproduce}=require('../build/match.js')
const {defaultActives,selectActiveSlot}=require('../build/activeSkills.js')
const {comboGuide}=require('../build/combos.js')
const {attackMotion}=require('../build/combatFlow.js')
const {castActive,equippedStats}=require('../build/combat.js')
const {matchStatus}=require('../build/matchStatus.js')
const {effect}=require('../build/effects.js')
const rules=require('../build/rules.json')
const zero={x:0,y:0},right={x:1,y:0},left={x:-1,y:0}
const talents={level:10,nodes:[],core:null}
const setup=(hero='knight',plan=['axe'],refined=true)=>{
  const m=createMatch(73,hero,undefined,true,true,'classic',false,false,false,true,defaultActives(hero),true,talents,plan,refined)
  m.survival.nextSpawn=Infinity
  return m
}
// Same input stream: new version captures the request direction; old replay still uses execution direction.
for(const refined of [true,false]){
  const m=setup('knight',['axe'],refined)
  m.survival.dodge.cooldown=3
  advance(m,right,0,false,false,true)
  advance(m,left);advance(m,left)
  assert.equal(m.survival.dodge.x,refined?1:-1)
  assert.equal(m.survival.dodge.uses,1)
}
const m=setup()
m.survival.enemies.push({x:m.position.x+45,y:m.position.y,health:10000,maxHealth:10000,damage:0,speed:0,kind:'slime',facing:1,phase:0,power:1})
advance(m,zero,0,true)
for(let i=0;i<60&&!m.combat.swing.struck;i++)advance(m,zero)
assert(m.combat.swing.struck)
assert.equal(m.combat.swing.struckAt,m.survival.elapsed)
assert(!attackMotion(m.combat,m.survival.elapsed+.11,equippedStats(m.combat).windup).dodgeAllowed)
assert(attackMotion(m.combat,m.survival.elapsed+.121,equippedStats(m.combat).windup).dodgeAllowed)
const hits=m.combat.hitCount
for(let i=0;i<5;i++)advance(m,zero)
advance(m,right,0,false,false,true)
for(let i=0;i<6&&!m.survival.dodge.active;i++)advance(m,right)
assert(m.survival.dodge.active)
assert.equal(m.combat.hitCount,hits);assert(m.combat.cooldown>0)
// An actual buffered charge sets the correct combo direction even after movement is reversed.
const knight=setup()
knight.survival.dodge.cooldown=3
advance(knight,right,0,false,false,true);advance(knight,left);advance(knight,left)
while(knight.survival.dodge.active)advance(knight,zero)
const enemy={x:knight.position.x+40,y:knight.position.y,health:10000,maxHealth:10000,damage:0,speed:0,kind:'slime',facing:1,phase:0,power:1}
knight.survival.enemies.push(enemy)
advance(knight,zero,0,false,false,false,false,2);assert.equal(enemy.combo?.stage,2)
advance(knight,zero,0,false,false,false,false,1);assert.equal(knight.combat.combos.completed,1)
assert.equal(enemy.combo,undefined)
assert(knight.combat.actives.readyAt[0]>knight.combat.actives.readyAt[1])
assert(!castActive(knight.combat,knight.survival,knight.position,0,0))
const mage=setup('mage',[])
mage.combat.cooldown=1/rules.hz+1e-12
advance(mage,zero,0,true);assert(mage.combat.lastCast)
mage.combat.cooldown=1
mage.survival.buffs.agility=mage.survival.elapsed+10
assert(matchStatus(mage.combat,mage.survival).primaryCooldown<1)
mage.survival.buffs.agility=mage.survival.elapsed+.01
assert.equal(matchStatus(mage.combat,mage.survival).primaryCooldown,1)
assert.deepEqual(selectActiveSlot(defaultActives('mage'),0,'ashSeal'),['ashSeal','runicShard'])
assert.match(comboGuide('mage',['rubyLance','ashSeal'],'staff'),/Equipe Estilhaço/)
assert.match(comboGuide('knight',['ashSeal','rubyThrust'],'sword'),/Corte de Ferro ou use o machado/)
assert.match(comboGuide('knight',['ashSeal','rubyThrust'],'axe'),/golpe de machado/)
const fx={effects:[]}
effect(fx,zero,'combo',.4,{radius:38})
for(let i=0;i<80;i++)effect(fx,zero,'hit',.4,{damage:1})
assert(fx.effects.some(e=>e.kind==='combo'));assert.equal(fx.effects.length,64)
const archer=setup('archer',[])
assert(castActive(archer.combat,archer.survival,archer.position,1,0))
assert(archer.combat.effects.some(e=>e.kind==='slash'&&e.activeElement==='fire'))
// Replay with all five systems enabled; build and direction changes are purely deterministic.
const kit=defaultActives('mage'), plan=['ray'], live=createMatch(42,'mage',undefined,true,true,'classic',false,false,false,true,kit,true,talents,plan,true)
const replay={ticks:0,commands:[],choices:[],flowVersion:1,activeVersion:1,activeLoadout:kit,comboVersion:1,talentVersion:1,talents,hybridVersion:1,weaponPlan:plan,refinementVersion:1}
while(!live.survival.ended){
  const n=live.tick+1,dist=e=>(e.x-live.position.x)**2+(e.y-live.position.y)**2
  const target=live.survival.enemies.reduce((best,e)=>!best||dist(e)<dist(best)?e:best,null)
  const aim=target?((Math.round(Math.atan2(target.y-live.position.y,target.x-live.position.x)*64/(2*Math.PI))%64)+64)%64:0
  const input=target&&dist(target)<55**2?{x:Math.sign(live.position.x-target.x),y:Math.sign(live.position.y-target.y)}:zero
  const attack={aim,firing:true,special:n%131===1,dodge:n%113===1,active:n%31===1?1:n%53===1?2:0,reset:n%223===1}
  recordCommand(replay,n,input,attack);advance(live,input,aim,true,attack.special,attack.dodge,attack.reset,attack.active)
  while(live.combat.offers.length){const choice=live.combat.offers[0];assert(choose(live,choice));replay.choices.push([live.tick,choice])}
}
replay.ticks=live.tick
assert(replay.choices.length>0)
const result=reproduce(42,replay,'mage',undefined,undefined,true,true)
assert.equal(result.health,live.survival.health);assert.equal(result.level,live.combat.level);assert.equal(result.kills,live.combat.kills)
assert.deepEqual(result.position,live.position)
assert.throws(()=>reproduce(42,{...replay,refinementVersion:2},'mage',undefined,undefined,true,true),/Invalid refinement/)
console.log(`Refinement: captured direction, real impact lock, knight combo, cooldown, slot swap, effects and ${live.tick} replay ticks.`)
