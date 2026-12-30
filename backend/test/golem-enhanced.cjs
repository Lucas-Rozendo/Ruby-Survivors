const assert=require('node:assert/strict')
const rules=require('../build/rules.json')
const {createMatch,advance,choose,reproduce}=require('../build/match.js')
const {updateSurvival}=require('../build/survival.js')
const {updateCombat}=require('../build/combat.js')
const {coreOpen,golemDamageScale,encounterRules}=require('../build/golemEncounter.js')
const {matchStatus}=require('../build/matchStatus.js')
const dt=1/rules.hz,zero={x:0,y:0}
function encounter(distance,health=1,hero='mage',map='classic'){
  const m=createMatch(19,hero,undefined,true,true,map,false,true),s=m.survival;s.nextSpawn=Infinity
  const e={kind:'golem',x:m.position.x-distance,y:m.position.y,...rules.enemies.golem,maxHealth:rules.enemies.golem.health,power:1,phase:0,facing:1}
  e.health*=health;s.enemies.push(e);m.combat.critRandom=()=>1
  const step=(p=m.position)=>updateSurvival(s,p,undefined,s.map.bounds,dt)
  return {m,s,e,step}
}
function until(a,condition,p=a.m.position){for(let i=0;i<400&&!condition();i++)a.step(p);assert(condition(),'condition not reached')}
const quake=encounter(48,.3);quake.step();assert.equal(quake.e.golemEncounter.phase,3);assert.equal(quake.e.golemCast.kind,'seismic');assert.equal(quake.e.golemCast.pulses,2)
const hp=quake.s.health,escape={x:quake.e.x+170,y:quake.e.y};until(quake,()=>quake.e.golemCast.released,escape)
assert.equal(quake.s.golemWaves.length,2);assert(quake.s.golemWaves[1].starts>quake.s.golemWaves[0].starts);assert(!coreOpen(quake.e,quake.s.elapsed))
until(quake,()=>coreOpen(quake.e,quake.s.elapsed),escape);assert.equal(quake.s.health,hp);assert.equal(quake.s.golemWaves.length,0);assert.equal(golemDamageScale(quake.e,quake.s.elapsed),1.55)
assert.equal(matchStatus(quake.m.combat,quake.s).boss.vulnerable,true)
until(quake,()=>!coreOpen(quake.e,quake.s.elapsed),escape);assert.equal(golemDamageScale(quake.e,quake.s.elapsed),.85)
const caught=encounter(58);caught.step();until(caught,()=>caught.s.health<100);assert.equal(caught.s.health,71)
const after=caught.s.health;while(caught.s.golemWaves.length)caught.step();assert.equal(caught.s.health,after)
for(const [hp,phase,spots] of [[1,1,1],[.6,2,2],[.3,3,3]]){
  const a=encounter(145,hp);a.step();assert.equal(a.e.golemEncounter.phase,phase);assert.equal(a.e.golemCast.kind,'eruption')
  const cast=a.e.golemCast;assert.equal([cast.center,cast.extra,cast.extra2].filter(Boolean).length,spots)
  const locked={...cast.center},safe={x:locked.x+150,y:locked.y};until(a,()=>cast.released,safe);assert.deepEqual(cast.center,locked);assert.equal(a.s.health,100);assert.equal(a.s.impacts.length,spots)
}
const rock=encounter(385);rock.step();assert.equal(rock.e.golemCast.kind,'rock');const original={...rock.e.golemCast.center},away={x:original.x,y:original.y+100}
until(rock,()=>!!rock.s.golemRock,away);assert.deepEqual(rock.s.golemRock.center,original);assert(!coreOpen(rock.e,rock.s.elapsed));until(rock,()=>!rock.s.golemRock,away);assert.equal(rock.s.health,100);assert(coreOpen(rock.e,rock.s.elapsed))
const wall=encounter(145,1,'mage','ruinedCloister');wall.s.enemies=[];wall.s.golemWaves.push({x:555,y:100,starts:0,ends:.72,radius:118,damage:29,hit:false});for(let i=0;i<44;i++)wall.step({x:620,y:100});assert.equal(wall.s.health,100)
const dodge=encounter(48);dodge.step();until(dodge,()=>dodge.e.golemCast.released);dodge.s.immunity=0;dodge.s.dodge.active=true;dodge.step({x:dodge.e.x+32,y:dodge.e.y});assert.equal(dodge.s.health,100)

// Real combat impacts use the same core multiplier; death cancels pending attacks and emits the new sprite animation.
for(const open of [false,true]){
  const a=encounter(48);a.step();const g=a.e.golemEncounter;if(open){g.openFrom=0;g.openUntil=10}
  const hp=a.e.health;updateCombat(a.m.combat,a.s,a.m.position,.2,32,true)
  assert(Math.abs(hp-a.e.health-rules.classes.mage.damage*(open?1.55:.85))<1e-8);assert.equal(g.hurtAt,a.s.elapsed)
}
const dead=encounter(48);dead.step();dead.e.health=1;dead.s.golemWaves.push({x:1,y:1,starts:0,ends:1,radius:99,damage:5,hit:false});updateCombat(dead.m.combat,dead.s,dead.m.position,.2,32,true)
assert.equal(dead.m.combat.bossesDefeated,1);assert.equal(dead.s.golemWaves.length,0);assert(dead.m.combat.effects.some(f=>f.defeated==='golem'&&f.golemEnhanced))

// Versioned new adventure replay, while unmarked sessions retain the previous encounter.
const m=createMatch(19,'mage',undefined,true,true,'classic',false,true),replay={ticks:0,commands:[],choices:[],golemVersion:1}
while(!m.survival.ended){advance(m,zero);while(m.combat.offers.length){const id=m.combat.offers[0];assert(choose(m,id));replay.choices.push([m.tick,id])}}
replay.ticks=m.tick;assert.equal(reproduce(19,replay,'mage',undefined,undefined,true,true).health,m.survival.health)
assert.throws(()=>reproduce(19,replay,'mage'));assert.equal(createMatch(19,'mage',undefined,true,true).survival.golemEnhanced,false)

// Isolated boss playtest with upgraded mage/knight; no artificial extra HP.
for(const hero of ['mage','knight']){
  const a=encounter(hero==='mage'?145:65,1,hero);a.m.combat.ranks.power=3;a.m.combat.ranks.boots=2
  const seen=new Set(),desired=hero==='mage'?140:60
  for(let i=0;i<60*rules.hz&&!a.s.ended&&a.e.health>0;i++){
    const p=a.m.position,dx=a.e.x-p.x,dy=a.e.y-p.y,dist=Math.hypot(dx,dy),cast=a.e.golemCast
    const hazard=cast&&!cast.released&&[cast.center,cast.extra,cast.extra2].some(c=>c&&Math.hypot(c.x-p.x,c.y-p.y)<(cast.waveRadius??rules.attacks.golem[cast.kind].radius)+20)
    const rock=a.s.golemRock,rockDanger=rock&&Math.hypot(rock.center.x-p.x,rock.center.y-p.y)<rules.attacks.golem.rock.radius+20
    const waveDanger=a.s.golemWaves.some(w=>Math.hypot(w.x-p.x,w.y-p.y)<w.radius+25)
    const motion=waveDanger||hazard&&cast.kind==='seismic'?{x:-Math.sign(dx),y:-Math.sign(dy)}:hazard||rockDanger?{x:-Math.sign(dy),y:Math.sign(dx)||1}:dist>desired+5?{x:Math.sign(dx),y:Math.sign(dy)}:dist<desired-9?{x:-Math.sign(dx),y:-Math.sign(dy)}:zero
    const aim=(Math.round(Math.atan2(dy,dx)*rules.combat.aimSteps/(2*Math.PI))+rules.combat.aimSteps)%rules.combat.aimSteps
    advance(a.m,motion,aim,true,a.m.combat.specialCharge>=rules.combat.specialCost)
    if(a.e.golemEncounter)seen.add(a.e.golemEncounter.phase)
    while(a.m.combat.offers.length)choose(a.m,a.m.combat.offers[0])
  }
  assert(a.e.health<=0&&a.s.health>0&&seen.has(2)&&seen.has(3),`${hero}: hp=${a.s.health}, boss=${a.e.health}, phases=${[...seen]}`)
  console.log(`${hero}: Golem enhanced defeated in ${a.s.elapsed.toFixed(1)} sec, hp ${a.s.health}`)
}
console.log('Enhanced Golem: three phases, locked telegraphs, waves, dodge, wall cover, core, death, versioned replay')
