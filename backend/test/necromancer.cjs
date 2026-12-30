const assert = require('node:assert/strict')
const { performance } = require('node:perf_hooks')
const { createMatch, advance, choose } = require('../build/match.js')
const { updateCombat, equippedStats } = require('../build/combat.js')
const { createNecromancy, summonLimit, raiseFromHit, commandSummons, updateSummons, slowEnemy } = require('../build/necromancy.js')
const { necromancerCombat: cfg } = require('../build/necromancerRules.js')
const { specializationChoices } = require('../build/specializations.js')
const { offerLevel, xpForLevel } = require('../build/progression.js')
const { isCompetitiveClassId } = require('../build/classes.js')
const { fitsSlot } = require('../build/equipment.js')
const rules = require('../build/rules.json')
const dt = 1/rules.hz, zero = {x:0,y:0}
const make = () => {
  const m = createMatch(163,'necromancer',undefined,true,true)
  m.survival.nextSpawn = Infinity; m.combat.critRandom = () => 1
  return m
}
const enemy = (p, dx,dy=0,kind='slime',health=10000) => ({
  x:p.x+dx,y:p.y+dy,kind,health,maxHealth:health,damage:0,speed:0,power:1,phase:0,facing:1
})
assert(!isCompetitiveClassId('necromancer'))
assert.throws(()=>createMatch(163,'necromancer'))
assert(fitsSlot('ossuary-crook','weapon','necromancer'))
assert(!fitsSlot('ossuary-crook','weapon','mage'))
const m=make(), c=m.combat,s=m.survival,p=m.position
assert.equal(c.weapon.id,'shadowStaff')
const target=enemy(p,50)
s.enemies.push(target)
advance(m,zero,0,true)
for(let i=0;i<60;i++) advance(m,zero)
assert.equal(c.necromancy.summons.length,1)
assert(target.health<target.maxHealth-equippedStats(c).damage)
assert(c.resonance.activations>0)
assert(target.shadowUntil>0)
assert.equal(c.necromancy.serial,1,'summon attacks must not create summons')
for(const id of specializationChoices.necromancer){
  const a=make(), c=a.combat,s=a.survival,p=a.position,n=c.necromancy
  c.level=4;c.xp=xpForLevel(4);offerLevel(c,p)
  assert.deepEqual(c.offers,specializationChoices.necromancer);assert(choose(a,id))
  const common=enemy(p,105), elite=enemy(p,110,35,'elite'),boss=enemy(p,110,-35,'golem')
  s.enemies.push(common,elite,boss)
  for(let i=0;i<30;i++) raiseFromHit(n,p,i*2,id)
  assert.equal(n.summons.length,summonLimit(id))
  n.summons.length=0
  c.specialCharge=rules.combat.specialCost
  advance(a,zero,0,false,true)
  assert.equal(c.specialUses,1);assert.equal(c.specialCharge,0)
  assert.equal(n.summons.length,summonLimit(id))
  assert(common.health<10000 && common.shadowUntil>s.elapsed)
  assert(elite.health<10000 && boss.health<10000)
  assert.equal(elite.shadowUntil,undefined);assert.equal(boss.shadowUntil,undefined)
  assert(n.command.x>p.x)
  assert(n.summons.every(u=>u.expires>s.elapsed))
  const cooldown=n.summons[0].nextAttack
  commandSummons(n,p,s.elapsed,id)
  assert.equal(n.summons[0].nextAttack,cooldown)
  s.elapsed+=cfg.lifetime+1
  updateSummons(n,s,p,dt,23,id,assert.fail)
  assert.equal(n.summons.length,0)
  assert.equal(n.command,null)
}
// Specialization modifiers are independent from the manual weapon multiplier.
// A cached target outside the leash is invalidated even before its retarget timer.
for(const [id,multiplier] of [['bonewarden',.85],['soulreaper',1.4],['gravebinder',1]]){
  const a=make(),s=a.survival,p=a.position,n=createNecromancy()
  const victim=enemy(p,10)
  s.enemies.push(victim)
  raiseFromHit(n,p,0,id)
  const unit=n.summons[0];unit.x=p.x;unit.y=p.y
  s.elapsed=1
  let damage=0
  updateSummons(n,s,p,dt,23,id,(_,value)=>damage=value)
  assert(Math.abs(damage-23*cfg.damageScale*multiplier)<1e-9)
  assert.equal(victim.shadowUntil,1+cfg.slowSeconds*(id==='gravebinder'?2:1))
  victim.x=p.x+cfg.leash+50
  s.elapsed+=dt
  updateSummons(n,s,p,dt,23,id,assert.fail)
  assert.equal(unit.target,undefined)
}
const b=make(), bc=b.combat,bs=b.survival,bp=b.position
for(let i=0;i<96;i++) bs.enemies.push(enemy(bp,105+(i%8)*2,Math.floor(i/8)*2))
bc.specialCharge=rules.combat.specialCost
updateCombat(bc,bs,bp,dt,0,false,true)
assert.equal(bs.enemies.filter(e=>e.health<10000).length,cfg.commandTargets)
assert.equal(bc.necromancy.summons.length,4)
assert.equal(bc.specialCharge,0)
// Isolate summon overhead under fixed stationary hordes and keep the simulation deterministic.
for(const count of [100,300,500]){
  const run=()=>{
    const a=make(),c=a.combat,s=a.survival,p=a.position
    c.specialization='bonewarden'
    for(let i=0;i<count;i++) s.enemies.push(enemy(p,55+(i%25)*6,Math.floor(i/25)*5))
    commandSummons(c.necromancy,p,0,c.specialization)
    let strikes=0
    const start=performance.now()
    for(let tick=1;tick<=600;tick++){
      s.elapsed=tick*dt
      updateSummons(c.necromancy,s,p,dt,23,c.specialization,(i,damage)=>{strikes++;s.enemies[i].health-=damage})
      assert(c.necromancy.summons.length<=6)
    }
    return { elapsed:performance.now()-start, strikes, state: JSON.stringify([s.enemies,c.necromancy]) }
  }
  run();const a=run(),b=run()
  assert.equal(a.state,b.state);assert.equal(a.strikes,b.strikes); assert(a.strikes>0)
  console.log(count+' enemies: 600 ticks, '+((a.elapsed+b.elapsed)/2).toFixed(2)+' ms (summons only), '+a.strikes+' strikes')
}
// Full fixed-step simulation with collision resolution, stationary high-HP enemies,
// no spawning, no renderer; paired scenarios differ only by summons.
for(const count of [100,300,500]){
  const simulate=enabled=>{
    const a=make(), c=a.combat,s=a.survival,p=a.position
    c.specialization='bonewarden'
    for(let i=0;i<count;i++) s.enemies.push(enemy(p,38+(i%25)*20,-180+Math.floor(i/25)*20))
    if(enabled) commandSummons(c.necromancy,p,0,c.specialization)
    const start=performance.now()
    for(let i=0;i<600;i++) advance(a,zero)
    const ms=performance.now()-start
    assert.equal(s.enemies.length,count)
    assert(c.effects.length<=64)
    assert(c.necromancy.summons.length<=6)
    if(enabled) assert(c.hitCount>0)
    return {ms, hits:c.hitCount, state: JSON.stringify([s.enemies,c.necromancy,c.effects,c.kills])}
  }
  simulate(false);simulate(true)
  const control=simulate(false),a=simulate(true),b=simulate(true)
  assert.equal(a.state,b.state)
  console.log(count+' enemies, full simulation 600 ticks: no summons '+control.ms.toFixed(2)+' ms; 6 summons '+((a.ms+b.ms)/2).toFixed(2)+' ms; '+a.hits+' hits')
}
console.log('OK: necromancer manual marks, summons, attack and cooldown caps, all specializations, command, slow immunity, equipment and deterministic hordes.')
