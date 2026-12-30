const assert=require('node:assert/strict')
const {createMatch,advance,choose,reproduce,recordCommand}=require('../build/match.js')
const {createTactics,tacticRules,protectedDamageScale,tacticalWaveKind,updateTactics}=require('../build/enemyTactics.js')
const {updateCombat}=require('../build/combat.js')
const {dropLoot}=require('../build/loot.js')
const {freeAt}=require('../build/mapCollision.js')
const rules=require('../build/rules.json'),dt=1/rules.hz,zero={x:0,y:0}
const make=(map='classic')=>{const m=createMatch(42,'mage',undefined,true,true,map,true);m.survival.nextSpawn=Infinity;m.combat.critRandom=()=>1;return m}
const add=(m,kind,role,dx,dy,extra={})=>{const c=rules.enemies[kind],e={x:m.position.x+dx,y:m.position.y+dy,kind,health:c.health,maxHealth:c.health,speed:c.speed,damage:c.damage,power:1,phase:.2,facing:1,tactics:{role,nextAt:0},...extra};m.survival.enemies.push(e);return e}
const step=(m,n)=>{for(let i=0;i<n;i++)advance(m,zero)}
assert.equal(createTactics('slime',0,0).role,'pursuer');assert.equal(createTactics('bat',0,0).role,'flanker')
assert.equal(createTactics('guardian',0,0).role,'ward');assert.equal(createTactics('cultist',0,0).role,'ranged')
assert.deepEqual([.1,.5,.9].map(x=>createTactics('elite',x,0).role),['charger','summoner','controller']);assert.equal(createTactics('golem',0,0),undefined)
assert.equal(createMatch(42).survival.tactical,false);assert.equal(createMatch(42,'mage',undefined,true,true).survival.tactical,false)
assert.equal(createMatch(42,'mage',undefined,false,false,'classic',true).survival.tactical,false)

const chase=make(),slime=add(chase,'slime','pursuer',100,0),bat=add(chase,'bat','flanker',-100,0),y=bat.y
step(chase,20);assert(slime.x<chase.position.x+100);assert.notEqual(bat.y,y)
const ranged=make(),caster=add(ranged,'cultist','ranged',125,0),p={...ranged.position}
step(ranged,1);assert.equal(caster.tactics.cast.phase,'warning');assert.deepEqual(caster.tactics.cast.target,p)
ranged.position.y+=65;step(ranged,Math.ceil(rules.attacks.cultist.windup*rules.hz)+2);assert.equal(ranged.survival.hostileShots.length,1)
assert.equal(ranged.survival.hostileShots[0].vy,0,'ranged shot must not retarget after warning')
const retreat=make(),r=add(retreat,'cultist','ranged',45,0);r.tactics.nextAt=99;step(retreat,10);assert(r.x>retreat.position.x+45)

const shield=make(),victim=add(shield,'slime','pursuer',32,0,{health:100,maxHealth:100,speed:0}),guard=add(shield,'guardian','ward',32,55,{speed:0})
add(shield,'guardian','ward',32,-55,{speed:0});assert.equal(protectedDamageScale(shield.survival,victim),.7);assert.equal(protectedDamageScale(shield.survival,guard),1)
updateCombat(shield.combat,shield.survival,shield.position,.2,0,true);assert(Math.abs(victim.health-(100-rules.classes.mage.damage*.7))<1e-9)
const wall=make('ruinedCloister');wall.position={x:555,y:100};const wv=add(wall,'slime','pursuer',0,0);add(wall,'guardian','ward',65,0);assert.equal(protectedDamageScale(wall.survival,wv),1)

const charge=make(),ram=add(charge,'elite','charger',100,0);step(charge,1);assert.equal(ram.tactics.cast.phase,'warning')
const end={...ram.tactics.cast.target},start=ram.x;charge.position.y+=75;step(charge,25);assert.equal(ram.x,start);assert.deepEqual(ram.tactics.cast.target,end)
step(charge,Math.ceil(tacticRules.chargeWindup*rules.hz));assert(ram.x<start);assert.equal(charge.survival.health,charge.combat.maxHealth)
const wallCharge=make('ruinedCloister');wallCharge.position={x:545,y:120};const wallRam=add(wallCharge,'elite','charger',-75,0)
step(wallCharge,1);assert(wallRam.tactics.cast.target.x<=576-rules.enemies.elite.radius+1e-6)
step(wallCharge,100);assert(freeAt(wallCharge.survival.map,wallRam,rules.enemies.elite.radius));assert(wallRam.x<=576-rules.enemies.elite.radius+1e-6)

const zone=make(),hex=add(zone,'elite','controller',125,0);step(zone,1);assert.equal(hex.tactics.cast.phase,'warning')
const center={...hex.tactics.cast.target};step(zone,Math.ceil(tacticRules.zoneWindup*rules.hz)+3);assert.equal(hex.tactics.cast.phase,'zone');assert.deepEqual(hex.tactics.cast.target,center)
assert(zone.survival.health<zone.combat.maxHealth);const hurt=zone.survival.health;zone.position.y+=80;step(zone,70);assert.equal(zone.survival.health,hurt)
const dodge=make(),d=add(dodge,'elite','controller',125,0);step(dodge,1);dodge.survival.elapsed=d.tactics.cast.until;advance(dodge,zero);advance(dodge,{x:1,y:0},0,false,false,true);assert.equal(dodge.survival.health,dodge.combat.maxHealth)

const summoner=make(),bell=add(summoner,'elite','summoner',145,0);step(summoner,1);assert.equal(bell.tactics.cast.phase,'warning');step(summoner,Math.ceil(tacticRules.summonWindup*rules.hz)+2)
const thralls=summoner.survival.enemies.filter(e=>e.tactics.role==='thrall');assert.equal(thralls.length,2);assert(thralls.every(e=>freeAt(summoner.survival.map,e,rules.enemies.slime.radius)))
// Summoned units are not renewable XP, energy, kills or permanent equipment.
const farm=make(),f=add(farm,'slime','thrall',32,0,{health:1,speed:0});updateCombat(farm.combat,farm.survival,farm.position,.2,0,true)
assert(!farm.survival.enemies.includes(f));assert.equal(farm.combat.kills,0);assert.equal(farm.combat.crystals.length,0);assert.equal(farm.combat.specialCharge,0);assert.equal(farm.combat.equipmentLoot.count,0)
summoner.survival.elapsed=thralls[0].tactics.expires;bell.tactics.nextAt=Infinity;step(summoner,1);assert(!thralls.some(e=>summoner.survival.enemies.includes(e)))
const capped=make(),b=add(capped,'elite','summoner',145,0);for(let i=0;i<tacticRules.summonLimit;i++)add(capped,'slime','thrall',200,i*20)
step(capped,1);assert.equal(b.tactics.cast,undefined)
const exhausted=make(),spent=add(exhausted,'elite','summoner',145,0,{tactics:{role:'summoner',nextAt:0,summoned:tacticRules.summonBudget}});step(exhausted,1);assert.equal(spent.tactics.cast,undefined)

const loot=make();for(const [role,gem] of [['charger','fury'],['summoner','energy'],['controller','protection']]){
  const elite=add(loot,'elite',role,100,0);dropLoot(loot.combat,loot.survival,elite);assert.equal(loot.combat.rareDrops.at(-1).kind,gem);assert(loot.combat.rareDrops.length<=rules.progression.rareDrops.limit)
}
assert.equal(loot.combat.equipmentLoot.eliteRewards,3);loot.survival.wave=3;assert.equal(tacticalWaveKind(loot.survival,['slime','bat'],.999),'elite');add(loot,'elite','charger',0,100);assert.equal(tacticalWaveKind(loot.survival,['slime','bat'],.999),'guardian')

// Native adventure replay with versioned tactics; old unversioned runs still use their original behavior.
const replay={ticks:0,commands:[],choices:[],tacticsVersion:1},run=createMatch(2,'knight',undefined,true,true,'classic',true),roles=new Set()
while(!run.survival.ended){const e=run.survival.enemies.reduce((best,e)=>!best||Math.hypot(e.x-run.position.x,e.y-run.position.y)<Math.hypot(best.x-run.position.x,best.y-run.position.y)?e:best,null)
  const input=[{x:1,y:0},{x:0,y:1},{x:-1,y:0},{x:0,y:-1}][Math.floor(run.tick/180)%4],aim=e?(Math.round(Math.atan2(e.y-run.position.y,e.x-run.position.x)*rules.combat.aimSteps/(2*Math.PI))+rules.combat.aimSteps)%rules.combat.aimSteps:0,attack={aim,firing:true,special:run.combat.specialCharge>=100}
  recordCommand(replay,run.tick+1,input,attack);advance(run,input,aim,true,attack.special)
  for(const e of run.survival.enemies)if(e.tactics)roles.add(e.tactics.role)
  while(run.combat.offers.length){const id=run.combat.offers[0];assert(choose(run,id));replay.choices.push([run.tick,id])}
}
replay.ticks=run.tick;const again=reproduce(2,replay,'knight',undefined,undefined,true,true)
assert.equal(again.health,run.survival.health);assert.equal(again.kills,run.combat.kills);assert.deepEqual(again.position,run.position);assert(roles.has('pursuer'))
assert.throws(()=>reproduce(2,replay,'knight'))
console.log('Tactics: pursuit/flank, ranged aim, nonstacking ward, wall-safe charge, zone/dodge, bounded summons, elite rewards, versioned replay',replay.ticks,'ticks',Array.from(roles).join(','))
