const assert=require('node:assert/strict')
const {talentBranches,validTalentSnapshot,validTalentKit,spentPoints,talentAttacks}=require('../build/talents.js')
const {createMatch,advance,choose,recordCommand,reproduce}=require('../build/match.js')
const {castActive,equippedStats}=require('../build/combat.js')
const {defaultActives,activeChoices}=require('../build/activeSkills.js')
const {offerLevel,xpForLevel}=require('../build/progression.js')
const zero={x:0,y:0}
const setup=(hero,talents,kit=defaultActives(hero))=>createMatch(42,hero,undefined,true,true,'classic',false,false,false,true,kit,true,talents)
for(const [hero,branches] of Object.entries(talentBranches)){
  assert.equal(branches.length,3)
  const [a,b,c]=branches
  const nodes=[...a.nodes,...b.nodes].map(n=>n.id), build={level:15,nodes,core:a.core}
  assert(validTalentSnapshot(hero,build));assert.equal(spentPoints(hero,build),6)
  assert(!validTalentSnapshot(hero,{...build,level:14}))
  assert(!validTalentSnapshot(hero,{...build,nodes:[...nodes,c.nodes[0].id]}))
  assert(!validTalentSnapshot(hero,{...build,nodes:[a.nodes[1].id]}))
  assert(!validTalentSnapshot(hero,{...build,nodes:[a.nodes[0].id,a.nodes[0].id]}))
  assert(!validTalentSnapshot(hero,{level:1,nodes:[a.nodes[0].id],core:null}))
  assert(!validTalentSnapshot(hero,{level:4,nodes:[a.nodes[0].id],core:a.core}))
  const m=setup(hero,build);assert.equal(m.combat.specialization,a.core)
  assert.equal(m.survival.health,m.combat.maxHealth)
  assert.equal(m.survival.damageReduction,m.combat.treeModifiers.armor+m.combat.equipment.bonuses.armor)
  const unlocked=branches.find(branch=>branch.nodes.some(n=>n.unlock))
  const alternate=[activeChoices[hero][2],defaultActives(hero)[0]]
  assert(!validTalentKit(hero,{nodes:[],core:null},alternate))
  assert(validTalentKit(hero,{nodes:unlocked.nodes.map(n=>n.id),core:null},alternate))
  assert.throws(()=>setup(hero,{level:1,nodes:[],core:null},alternate),/Invalid talent build/)
  assert.doesNotThrow(()=>setup(hero,{level:4,nodes:unlocked.nodes.map(n=>n.id),core:null},alternate))
  const noCore=setup(hero,{level:1,nodes:[],core:null});noCore.combat.level=4;noCore.combat.xp=xpForLevel(4);offerLevel(noCore.combat,noCore.position)
  assert(!noCore.combat.offers.some(id=>branches.some(b=>id===b.core)))
}
const dual={level:15,nodes:['pyroclast:1','pyroclast:2','frostweaver:1'],core:'pyroclast'}
const mage=setup('mage',dual), normal=setup('mage',{level:1,nodes:[],core:null})
assert.equal(mage.combat.maxHealth,normal.combat.maxHealth+8)
assert(Math.abs(equippedStats(mage.combat).damage/equippedStats(normal.combat).damage-1.12*1.06)<1e-9)
for(const m of [mage,normal]){m.combat.critRandom=()=>1;m.survival.enemies.push({x:m.position.x+72,y:m.position.y,health:10000,maxHealth:10000,kind:'slime',speed:0,damage:0,phase:0,facing:1,power:1});assert(castActive(m.combat,m.survival,m.position,1,0))}
assert(Math.abs((10000-mage.survival.enemies[0].health)/(10000-normal.survival.enemies[0].health)-1.12*1.06*1.15)<1e-9)
assert.equal(talentAttacks('necromancer',{nodes:['bonewarden:1','bonewarden:2'],core:null}).summon,1.15)
assert.equal(setup('archer',{level:5,nodes:['veilpiercer:1'],core:'veilpiercer'}).combat.treeModifiers.pierce,3)
const kit=defaultActives('mage'),m=setup('mage',dual)
const replay={ticks:0,commands:[],choices:[],flowVersion:1,activeVersion:1,activeLoadout:kit,comboVersion:1,talentVersion:1,talents:dual}
while(!m.survival.ended){const n=m.tick+1,attack={aim:0,firing:n%20<16,special:n%131===1,dodge:n%113===1,active:n%31===1?1:n%53===1?2:0};recordCommand(replay,n,{x:1,y:0},attack);advance(m,{x:1,y:0},0,attack.firing,attack.special,attack.dodge,false,attack.active);while(m.combat.offers.length){const id=m.combat.offers[0];assert(choose(m,id));replay.choices.push([m.tick,id])}}
replay.ticks=m.tick
const result=reproduce(42,replay,'mage',undefined,undefined,true,true)
assert.deepEqual(result.position,m.position);assert.equal(result.kills,m.combat.kills);assert.equal(result.health,m.survival.health);assert.equal(result.specialization,'pyroclast')
assert.throws(()=>reproduce(42,{...replay,talentVersion:2},'mage',undefined,undefined,true,true),/Invalid talent/)
assert.throws(()=>reproduce(42,{...replay,talents:{...dual,nodes:['sentinel:1']}},'mage',undefined,undefined,true,true),/Invalid talent/)
console.log(`Talents: 12 branches, 24 nodes, prerequisites, two branches, actual combat bonuses, kits and ${replay.ticks} tick replay.`)
