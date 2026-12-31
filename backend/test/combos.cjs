const assert = require('node:assert/strict')
const { createMatch, advance, choose, recordCommand, reproduce } = require('../build/match.js')
const { castActive } = require('../build/combat.js')
const { defaultActives } = require('../build/activeSkills.js')
const { comboHit, createCombos } = require('../build/combos.js')
const { aimFromVector } = require('../build/aim.js')

const zero = { x: 0, y: 0 }
function setup(hero, enabled = true, dx = 72, dy = 0, kind = 'slime') {
  const m = createMatch(88, hero, undefined, true, true, 'classic', false, false, false, true, defaultActives(hero), enabled)
  m.survival.nextSpawn = Infinity
  m.combat.critRandom = () => 1
  const t = { x: m.position.x + dx, y: m.position.y + dy, health: 10000, maxHealth: 10000, speed: 0, damage: 0, kind, phase: 0, facing: 1, power: 1 }
  if (kind === 'miniboss') t.attackAt = Infinity
  m.survival.enemies.push(t)
  return { m, t }
}
const step = (m, firing = false, dodge = false, active = 0) => advance(m, zero, 0, firing, false, dodge, false, active)
const cast = (m, slot) => assert(castActive(m.combat, m.survival, m.position, slot, 0))
function until(m, predicate, firing = false, limit = 100) {
  for (let i = 0; i < limit && !predicate(); i++) step(m, firing)
  assert(predicate(), `condition not reached: ${m.combat.classId}`)
}
function finish(m, t, slot) {
  const health = t.health
  cast(m, slot)
  assert.equal(m.combat.combos.completed, 1)
  assert.equal(t.combo, undefined)
  assert.equal(t.comboVulnerableUntil, undefined)
  assert(t.health < health)
  assert.equal(m.combat.lastStrongImpactAt, m.survival.elapsed)
  assert(m.combat.effects.some(fx => fx.kind === 'combo'))
  step(m)
}

{
  const { m,t } = setup('mage')
  cast(m,0); assert.equal(t.combo.stage,1); assert(t.comboFrozenUntil > 0)
  t.speed = 30; const x = t.x; step(m); assert.equal(t.x,x); t.speed = 0
  until(m, () => t.combo?.stage === 2, true)
  assert(t.rubyUntil > Math.round(m.survival.elapsed * 60))
  assert(t.comboVulnerableUntil > m.survival.elapsed)
  finish(m,t,1); assert(m.combat.resonance.activations > 0)
}
{
  const { m,t } = setup('knight',true,108)
  step(m,false,true); until(m, () => !m.survival.dodge.active)
  cast(m,1); assert.equal(t.combo.stage,2)
  finish(m,t,0)
  const missed = setup('knight'); cast(missed.m,1); assert.equal(missed.t.combo,undefined)
  const reverse = setup('knight',true,72)
  advance(reverse.m,{x:-1,y:0},0,false,false,true); until(reverse.m, () => !reverse.m.survival.dodge.active)
  cast(reverse.m,1); assert.equal(reverse.t.combo,undefined)
}
{
  const { m,t } = setup('archer')
  until(m, () => t.combo?.stage === 1, true)
  cast(m,0); assert.equal(t.combo.stage,2)
  const before = m.combat.resonance.activations; step(m)
  assert(m.combat.resonance.activations > before)
  until(m, () => m.combat.combos.completed === 1, true)
  assert.equal(t.combo,undefined); assert(m.combat.effects.some(fx=>fx.kind==='combo'))
}
{
  const { m,t } = setup('necromancer',true,65)
  cast(m,1); assert.equal(t.combo.stage,1); assert(t.shadowUntil > 0)
  until(m, () => t.combo?.stage === 2, true)
  assert(m.combat.necromancy.summons.length > 0)
  finish(m,t,0); assert(m.combat.resonance.activations > 0)
}
{
  const { m,t } = setup('mage',false)
  cast(m,0); assert.equal(t.combo,undefined); assert.equal(t.comboFrozenUntil,undefined)
  const boss = setup('mage',true,72,0,'miniboss')
  cast(boss.m,0); assert.equal(boss.t.comboFrozenUntil,undefined)
  const missed = setup('mage',true,72,72); cast(missed.m,0); assert.equal(missed.t.combo,undefined)
  const target = setup('mage'); cast(target.m,0); cast(target.m,1); assert.equal(target.m.combat.combos.completed,0)
}
// Per-target sequence, expiry, no duplicate finisher, resistant scaling and old projectile rejection.
{
  const { t } = setup('archer'), other = { ...t }, state = createCombos()
  assert.equal(comboHit(state,'archer',t,1,'light',true,false).stage,1)
  assert.equal(comboHit(state,'archer',other,1.1,'frostArrow',true,false).stage,undefined)
  assert.equal(comboHit(state,'archer',t,1.2,'frostArrow',true,false).stage,2)
  assert.equal(comboHit(state,'archer',t,1.3,'light',true,false,1).finish,false)
  assert.equal(comboHit(state,'archer',t,1.4,undefined,false,false).scale,1.2)
  assert.equal(comboHit(state,'archer',t,1.5,'light',true,false).scale,1.4)
  assert.equal(comboHit(state,'archer',t,1.6,'emberVolley',true,false).finish,false)
  assert.equal(comboHit(state,'archer',t,2,'light',true,false).stage,1)
  assert.equal(comboHit(state,'archer',t,4.5,'frostArrow',true,false).stage,undefined)
  const boss = { ...t, kind:'miniboss', combo:undefined }
  comboHit(state,'archer',boss,5,'light',true,false); comboHit(state,'archer',boss,5.2,'frostArrow',true,false)
  assert.equal(comboHit(state,'archer',boss,5.3,undefined,false,false).scale,1.1)
  assert.equal(comboHit(state,'archer',boss,5.4,'light',true,false).scale,1.18)
  comboHit(state,'archer',boss,6,'light',true,false); comboHit(state,'archer',boss,6.1,'frostArrow',true,false)
  assert.equal(comboHit(state,'archer',boss,8.2,undefined,false,false).scale,1)
  assert.equal(comboHit(state,'archer',boss,8.7,'light',true,false).finish,false)
}
// A versioned adventure is replayed through the same active input stream.
const kit = defaultActives('mage')
const m = createMatch(23,'mage',undefined,true,true,'classic',false,false,false,true,kit,true)
const replay = { ticks:0, commands:[], choices:[], flowVersion:1, activeVersion:1, activeLoadout:kit, comboVersion:1 }
while (!m.survival.ended) {
  const tick = m.tick+1, now = m.survival.elapsed
  const distance = e => Math.hypot(e.x-m.position.x,e.y-m.position.y)
  const near = m.survival.enemies.slice().sort((a,b)=>distance(a)-distance(b))
  const target = near.find(e=>e.combo?.until>now && distance(e)<145)
    ?? near.find(e=>e.health>45 && distance(e)<145) ?? near[0]
  const threat = near[0], retreat = threat && distance(threat)<85
  const input = retreat ? {x:Math.sign(m.position.x-threat.x),y:Math.sign(m.position.y-threat.y)} : zero
  const aim = target ? aimFromVector(target.x-m.position.x,target.y-m.position.y,0) : 0
  const stage = target?.combo?.until>now ? target.combo.stage : 0
  const active = stage===0 && target && target.health>45 && distance(target)<145 && m.combat.actives.readyAt[0]<=now ? 1
    : stage===2 && distance(target)<115 && distance(target)>25 && m.combat.actives.readyAt[1]<=now ? 2 : 0
  const attack = {aim, firing:!active, special:false, dodge:!!(retreat && distance(threat)<30 && !m.survival.dodge.cooldown), active}
  recordCommand(replay,tick,input,attack); advance(m,input,attack.aim,attack.firing,attack.special,attack.dodge,false,attack.active)
  while(m.combat.offers.length){const id=m.combat.offers[0];assert(choose(m,id));replay.choices.push([m.tick,id])}
}
replay.ticks=m.tick
assert(m.combat.combos.completed>0,`replay must exercise a completed combo (${m.tick} ticks, ${m.combat.kills} kills, ${m.combat.level} levels)`)
const result = reproduce(23,replay,'mage',undefined,undefined,true,true)
assert.equal(result.health,m.survival.health); assert.equal(result.kills,m.combat.kills); assert.deepEqual(result.position,m.position)
assert.deepEqual(result,reproduce(23,replay,'mage',undefined,undefined,true,true))
assert.throws(()=>reproduce(23,{...replay,comboVersion:2},'mage',undefined,undefined,true,true),/Invalid combo version/)
assert.throws(()=>reproduce(23,{...replay,activeVersion:undefined,activeLoadout:undefined},'mage',undefined,undefined,true,true),/Invalid combo version/)
console.log(`Combos: four classes, real hit chains, expiry, dodge direction, immunity, effects and replay (${replay.ticks} ticks, ${m.combat.combos.completed} finishers).`)
