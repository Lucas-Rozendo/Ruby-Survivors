const assert = require('node:assert/strict')
const { createMatch, advance, choose, recordCommand, reproduce } = require('../build/match.js')
const { createFlow, responsiveMotion, bufferTicks } = require('../build/combatFlow.js')
const { dodgeRule } = require('../build/dodge.js')
const { freeAt } = require('../build/mapCollision.js')
const rules = require('../build/rules.json')
const zero = { x: 0, y: 0 }, right = { x: 1, y: 0 }, diagonal = { x: 1, y: 1 }
const near = (a,b) => assert(Math.abs(a-b)<1e-7, `${a} != ${b}`)
const setup = (classId='knight', weapon='sword', map='classic') => {
  const m=createMatch(19,classId,undefined,true,true,map,false,false,false,true)
  m.survival.nextSpawn=Infinity; m.combat.weapon.id=weapon; return m
}
const target = m => ({ x:m.position.x+45,y:m.position.y,health:1000,maxHealth:1000,damage:0,speed:0,kind:'slime',facing:1,phase:0,power:1 })
// Eight directions with identical diagonal length, immediate reversal, finite braking.
for(const input of [right,diagonal,{x:0,y:1},{x:-1,y:1},{x:-1,y:0},{x:-1,y:-1},{x:0,y:-1},{x:1,y:-1}]) {
  const f=createFlow(); for(let i=1;i<=3;i++) near(Math.hypot(...Object.values(responsiveMotion(f,input,1))),i/3)
  const reverse=responsiveMotion(f,{x:-input.x,y:-input.y},1); assert(reverse.x*input.x+reverse.y*input.y<0)
  near(Math.hypot(...Object.values(responsiveMotion(f,zero,1))),.5); near(Math.hypot(...Object.values(responsiveMotion(f,zero,1))),0)
}
const light=setup(), heavy=setup('knight','axe'); for(const m of [light,heavy]) advance(m,right,0,true)
const starts=[light.position.x,heavy.position.x]; for(let i=0;i<6;i++) for(const m of [light,heavy]) advance(m,right)
assert(light.position.x-starts[0]>heavy.position.x-starts[1]); assert(heavy.position.x>starts[1])
// Preparation can be cancelled before damage; dodge direction stays locked and does not start attacks.
for(const [classId,weapon] of [['knight','axe'],['archer','bow']]) {
  const m=setup(classId,weapon); m.survival.enemies.push(target(m)); advance(m,zero,0,true)
  assert(m.combat.swing&&!m.combat.swing.struck); advance(m,right,0,false,false,true)
  assert(m.survival.dodge.active); assert.equal(m.combat.swing,null); assert.equal(m.combat.cooldown,0)
  for(let i=1;i<dodgeRule[classId].durationTicks;i++) { advance(m,{x:-1,y:0},0,true); assert(m.survival.dodge.active); assert.equal(m.combat.swing,null) }
  assert.equal(m.combat.hitCount,0); assert.equal(m.combat.shots.length,0); assert.equal(m.survival.dodge.uses,1)
  advance(m,zero,0,true); assert(m.combat.swing); assert.equal(m.survival.dodge.uses,1)
}
// A committed impact locks dodge briefly; a later cancel cannot reset cadence or deal damage twice.
const committed=setup('knight','axe'); committed.combat.critRandom=()=>1; committed.survival.enemies.push(target(committed)); advance(committed,zero,0,true)
while(!committed.combat.swing.struck)advance(committed,zero)
assert.equal(committed.combat.hitCount,1); assert.equal(committed.combat.lastStrongImpactAt,committed.survival.elapsed)
advance(committed,right,0,false,false,true); assert(!committed.survival.dodge.active)
for(let i=0;i<10;i++)advance(committed,zero); assert.equal(committed.survival.dodge.uses,0)
const cooldown=committed.combat.cooldown; advance(committed,right,0,false,false,true); assert(committed.survival.dodge.active); assert(committed.combat.cooldown>0&&committed.combat.cooldown<cooldown); assert.equal(committed.combat.hitCount,1)
// One tap shortly before readiness executes exactly once, in its captured direction.
const buffered=setup('mage','staff'); buffered.combat.cooldown=2.5/rules.hz; advance(buffered,zero,16,true)
advance(buffered,zero,32); advance(buffered,zero,32); assert.equal(buffered.combat.lastCast.aim,16); const cast=buffered.combat.lastCast
for(let i=0;i<bufferTicks+2;i++)advance(buffered,zero,32); assert.equal(buffered.combat.lastCast,cast)
const expired=setup('mage','staff'); expired.combat.cooldown=12/rules.hz; advance(expired,zero,16,true)
for(let i=0;i<14;i++)advance(expired,zero,32); assert.equal(expired.combat.lastCast,null)
const reset=setup('mage','staff'); reset.combat.cooldown=2.5/rules.hz; advance(reset,zero,16,true); advance(reset,zero,32,false,false,false,true); advance(reset,zero,32); assert.equal(reset.combat.lastCast,null)
// Short dodge buffer executes at the end of cooldown, without refreshing an active dodge.
const dodge=setup(); dodge.survival.dodge.cooldown=3; advance(dodge,diagonal,0,false,false,true); assert(!dodge.survival.dodge.active)
advance(dodge,diagonal); advance(dodge,diagonal); assert(dodge.survival.dodge.active); near(dodge.survival.dodge.x,1/Math.SQRT2)
const wall=setup('knight','sword','ruinedCloister'), obstacle=wall.survival.map.obstacles[0]
wall.position={x:obstacle.x-rules.survival.radius-4,y:100}
for(let i=0;i<20;i++){advance(wall,right,0,false,false,i===0);assert(freeAt(wall.survival.map,wall.position,rules.survival.radius));assert(wall.position.x<=obstacle.x-rules.survival.radius)}
const duringDodge=setup('mage','staff');duringDodge.combat.specialCharge=rules.combat.specialCost
advance(duringDodge,right,0,false,false,true)
for(let i=1;i<dodgeRule.mage.durationTicks-2;i++)advance(duringDodge,right)
advance(duringDodge,right,16,false,true);assert.equal(duringDodge.combat.specialUses,0)
while(duringDodge.survival.dodge.active)advance(duringDodge,zero,32)
assert.equal(duringDodge.combat.specialUses,1);assert.equal(duringDodge.combat.specialCharge,0)
// Real new-version adventure replay; reset is a recorded event, not elapsed wall-clock time.
const live=createMatch(72,'mage',undefined,true,true,'classic',false,false,false,true), replay={ticks:0,commands:[],choices:[],flowVersion:1}
while(!live.survival.ended){const tick=live.tick+1,input=tick%120<60?right:{x:-1,y:0};const attack={aim:tick%120<60?0:32,firing:tick%13<7,special:tick%100===1,dodge:tick%101===1,reset:tick%113===1};recordCommand(replay,tick,input,attack);advance(live,input,attack.aim,attack.firing,attack.special,attack.dodge,attack.reset);while(live.combat.offers.length){const choice=live.combat.offers[0];assert(choose(live,choice));replay.choices.push([live.tick,choice])}}
replay.ticks=live.tick;const result=reproduce(72,replay,'mage',undefined,undefined,true,true);assert.deepEqual(result.position,live.position);assert.equal(result.health,live.survival.health);assert.equal(result.kills,live.combat.kills);assert.deepEqual(result,reproduce(72,replay,'mage',undefined,undefined,true,true));assert(replay.commands.some(c=>c.length===8));assert.throws(()=>reproduce(72,replay,'mage'));assert.throws(()=>reproduce(72,{...replay,flowVersion:undefined},'mage',undefined,undefined,true,true))
console.log(`OK: eight directions, heavy/light movement, preparation/impact cancel, dodge cooldown, input buffer/reset, versioned replay (${replay.ticks} ticks).`)
