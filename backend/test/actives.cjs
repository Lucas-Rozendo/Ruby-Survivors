const assert=require('node:assert/strict')
const {activeSkills,activeChoices,defaultActives,validActiveLoadout}=require('../build/activeSkills.js')
const {createMatch,advance,choose,recordCommand,reproduce}=require('../build/match.js')
const {castActive}=require('../build/combat.js')
const {matchStatus}=require('../build/matchStatus.js')
const {automaticReady,secondarySlots}=require('../build/skills.js')
const {prime}=require('../build/resonance.js')
const {dodgeRule}=require('../build/dodge.js')
const rules=require('../build/rules.json')
const zero={x:0,y:0},right={x:1,y:0}
const setup=(hero,kit=defaultActives(hero),map='classic')=>{const m=createMatch(88,hero,undefined,true,true,map,false,false,false,true,kit);m.survival.nextSpawn=Infinity;m.combat.critRandom=()=>1;return m}
const enemy=(m,dx=40,dy=0)=>({x:m.position.x+dx,y:m.position.y+dy,health:10000,maxHealth:10000,speed:0,damage:0,kind:'slime',phase:0,facing:1,power:1})
const step=(m,mask=0,aim=0,dodge=false,reset=false)=>advance(m,zero,aim,false,false,dodge,reset,mask)
for(const hero of Object.keys(activeChoices)) {
  assert(validActiveLoadout(hero,defaultActives(hero)));assert(!validActiveLoadout(hero,[activeChoices[hero][0],activeChoices[hero][0]]))
  for(const id of activeChoices[hero]) {
    const kit=[id,activeChoices[hero].find(other=>other!==id)],m=setup(hero,kit),t=enemy(m);m.survival.enemies.push(t)
    step(m,1);assert(t.health<10000,`${hero}/${id}`);assert.equal(m.combat.specialCharge,0)
    assert(matchStatus(m.combat,m.survival).activeSlots[0].cooldown>0);assert.equal(m.combat.actives.readyAt[1],0)
    const first=m.combat.actives.readyAt[0];step(m,1);assert.equal(m.combat.actives.readyAt[0],first)
    step(m,2);assert(m.combat.actives.readyAt[1]>0);assert.equal(m.combat.actives.readyAt[0],first)
    assert.equal(m.combat.actives.slots[0],id)
  }
}
assert.throws(()=>setup('mage',['ironSweep','ashSeal']));assert.throws(()=>createMatch(1,'mage',undefined,false,false,'classic',false,false,false,true,defaultActives('mage')))
const converted=setup('mage');converted.combat.skillRanks.runicShard=1;converted.combat.skillRanks.ashSeal=1;converted.combat.ranks.orbit=1
assert(!automaticReady(converted.combat,'runicShard',100));assert(!automaticReady(converted.combat,'ashSeal',100));assert.deepEqual(secondarySlots(converted.combat),['orbit'])
const marked=enemy(converted,70);converted.survival.enemies.push(marked);prime(marked,0);step(converted,1);assert(converted.combat.resonance.activations>0)
const automatic=setup('mage',['rubyLance','ashSeal']);automatic.combat.skillRanks.runicShard=1;assert(automaticReady(automatic.combat,'runicShard',0))
const wall=setup('mage',defaultActives('mage'),'ruinedCloister');const obstacle=wall.survival.map.obstacles[0];wall.position={x:obstacle.x-25,y:100};const behind=enemy(wall,70);wall.survival.enemies.push(behind);step(wall,1);assert.equal(behind.health,10000)
const pending=setup('mage');step(pending,0,0,true);for(let i=1;i<dodgeRule.mage.durationTicks-2;i++)step(pending);step(pending,1);assert.equal(pending.combat.actives.readyAt[0],0);while(pending.survival.dodge.active)step(pending);assert(pending.combat.actives.readyAt[0]>0)
const reset=setup('mage');step(reset,0,0,true);step(reset,1);step(reset,0,0,false,true);for(let i=0;i<20;i++)step(reset);assert.equal(reset.combat.actives.readyAt[0],0)
const m=createMatch(23,'mage',undefined,true,true,'classic',false,false,false,true,defaultActives('mage')),replay={ticks:0,commands:[],choices:[],flowVersion:1,activeVersion:1,activeLoadout:defaultActives('mage')}
while(!m.survival.ended){const tick=m.tick+1,attack={aim:0,firing:tick%20<16,special:tick%131===1,dodge:tick%113===1,active:tick%31===1?1:tick%53===1?2:0,reset:tick%173===1};recordCommand(replay,tick,right,attack);advance(m,right,attack.aim,attack.firing,attack.special,attack.dodge,attack.reset,attack.active);while(m.combat.offers.length){const id=m.combat.offers[0];assert(choose(m,id));replay.choices.push([m.tick,id])}}
replay.ticks=m.tick;const result=reproduce(23,replay,'mage',undefined,undefined,true,true);assert.deepEqual(result.position,m.position);assert.equal(result.health,m.survival.health);assert.equal(result.kills,m.combat.kills);assert.deepEqual(result,reproduce(23,replay,'mage',undefined,undefined,true,true));assert(replay.commands.some(c=>c.length===9));assert.throws(()=>reproduce(23,replay,'mage'));assert.throws(()=>reproduce(23,{...replay,activeLoadout:['ironSweep','ashSeal']},'mage',undefined,undefined,true,true))
console.log(`Actives: ${Object.keys(activeSkills).length} skills, slots, cooldowns, elements, walls, passives, dodge buffer and replay (${replay.ticks} ticks).`)
