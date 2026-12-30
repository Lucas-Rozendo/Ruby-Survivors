const assert = require('node:assert/strict')
const { performance } = require('node:perf_hooks')
const { getMap, mapIds, regionAt } = require('../build/maps.js')
const { freeAt, wallFraction, moveBody, routeTarget, createNavigation } = require('../build/mapCollision.js')
const { createMatch, advance, choose, reproduce, recordCommand } = require('../build/match.js')
const { createSurvival, updateSurvival } = require('../build/survival.js')
const { updateCombat } = require('../build/combat.js')
const { cameraView, drawCamera, screenPlayer } = require('../build/camera.js')
const rules = require('../build/rules.json')
const dt=1/rules.hz, zero={x:0,y:0}
const classic=getMap(), map=getMap('ruinedCloister')
assert.deepEqual(mapIds,['classic','ruinedCloister','condemnedCemetery','cursedForest','abyssalMines','crimsonCatacombs'])
assert.deepEqual(classic.start,{x:rules.arena.startX,y:rules.arena.startY})
assert.deepEqual(classic.waves,rules.waves)
assert.deepEqual(classic.bosses,rules.bosses)
assert.equal(classic.obstacles.length,0)
assert(Object.isFrozen(map) && Object.isFrozen(map.tileset.wall) && Object.isFrozen(map.waves[0].pool))
assert.deepEqual(map.waves[0].pool,['slime','slime','bat'])
assert.throws(()=>getMap('missing'))
assert.throws(()=>createMatch(171,'mage',undefined,false,false,map.id))
assert.equal(map.tiles.length,map.columns*map.rows)
assert.equal(map.regions.length,3)
assert.equal(map.pointsOfInterest.length,3)
for(const p of [map.start,...map.pointsOfInterest])assert(freeAt(map,p,9))
assert.equal(regionAt(map,{x:300,y:100}).id,'west')
assert.equal(regionAt(map,map.start).id,'crossing')
assert.equal(regionAt(map,{x:1500,y:100}).id,'east')
assert.deepEqual(cameraView(1800,900,738,303,map),{width:738,height:303,x:map.width-738,y:map.height-303})
const view=drawCamera(1792,896,738,303,.05,true,0,3,map)
assert(view.cameraX<=map.width-738 && view.cameraY<=map.height-303)
assert.deepEqual(screenPlayer({x:1792,y:896},738,303,zero,map),{x:738,y:303})
const wall={x:576,y:384}, left={x:530,y:448}, right={x:660,y:448}
assert(!freeAt(map,{x:wall.x+16,y:wall.y+16},9))
assert(wallFraction(map,left,right,9)<1)
assert(moveBody(map,left,right,9).x<wall.x-9)
assert.equal(wallFraction(map,{x:530,y:290},{x:660,y:290},24),1)
assert.deepEqual(moveBody(map,{x:530,y:290},{x:660,y:290},9),{x:660,y:290})
// All footprints find a route through the openings instead of getting stuck at walls.
for(const radius of [8,9,11,16,24]){
  for(const [start,goal] of [[left,right],[right,left],[{x:1320,y:448},{x:1100,y:448}]]) {
    let p={...start};const nav=createNavigation()
    for(let i=0;i<1600&&Math.hypot(p.x-goal.x,p.y-goal.y)>3;i++){
      const t=routeTarget(map,nav,p,goal,radius),dx=t.x-p.x,dy=t.y-p.y,length=Math.hypot(dx,dy)
      if(!length)break
      p=moveBody(map,p,{x:p.x+dx*Math.min(1,2/length),y:p.y+dy*Math.min(1,2/length)},radius)
      assert(freeAt(map,p,radius))
    }
    assert(Math.hypot(p.x-goal.x,p.y-goal.y)<=3,'route failed for r='+radius+' from '+JSON.stringify(start)+' ended '+JSON.stringify(p))
  }
}
function make(hero='mage'){
  const m=createMatch(171,hero,undefined,true,true,map.id)
  m.survival.nextSpawn=Infinity
  return m
}
function enemy(p,kind='slime',speed=0) {
  return {...p,kind,health:10000,maxHealth:10000,speed,damage:0,power:1,phase:0,facing:1}
}
const dash=make();dash.position={x:556,y:448}
for(let i=0;i<45;i++)advance(dash,{x:1,y:0},0,false,false,i===0)
assert(dash.position.x<567 && freeAt(map,dash.position,9))
dash.position={x:540,y:290}
for(let i=0;i<55;i++)advance(dash,{x:1,y:0},0,false,false)
assert(dash.position.x>608)
const a=make();a.position=left
const target=enemy(right);a.survival.enemies.push(target)
for(let i=0;i<120;i++)advance(a,zero,0,true)
assert.equal(target.health,10000,'manual projectile passed wall')
const ray=make();ray.position={x:550,y:448};ray.combat.weapon.id='ray'
const victim=enemy({x:635,y:448});ray.survival.enemies.push(victim)
updateCombat(ray.combat,ray.survival,ray.position,dt,0,true)
assert.equal(victim.health,10000,'beam passed wall')
const hostile=make();hostile.position=right
hostile.survival.hostileShots.push({...left,vx:1000,vy:0,life:1,damage:50})
for(let i=0;i<20;i++)advance(hostile,zero)
assert.equal(hostile.survival.health,hostile.combat.maxHealth)
assert.equal(hostile.survival.hostileShots.length,0)
// Spawn validation and pressure on separating bodies near obstacles.
const s=createSurvival(171,100000,map)
const p={x:640,y:290}
for(let t=0;t<900;t++){
  updateSurvival(s,p,undefined,map.bounds,dt)
  for(const e of s.enemies)assert(freeAt(map,e,rules.enemies[e.kind].radius))
}
assert(s.enemies.length>0)
const crowd=make()
for(let j=0;j<96;j++)crowd.survival.enemies.push(enemy({x:550-(j%8)*18,y:395+Math.floor(j/8)*18},'slime',43))
crowd.position={x:680,y:448}
const start=performance.now()
for(let i=0;i<600;i++){
  advance(crowd,zero)
  for(const e of crowd.survival.enemies)assert(freeAt(map,e,rules.enemies[e.kind].radius))
}
assert(crowd.survival.enemies.some(e=>e.x>608),'horde did not cross passage')
console.log('96 enemies / 600 ticks with wall navigation, including assertions:',(performance.now()-start).toFixed(1),'ms')
// Record a real adventure until death/time limit; verify map identity and replay.
const m=createMatch(171,'mage',undefined,true,true,map.id)
const replay={ticks:0,commands:[],choices:[],mapId:map.id}
while(!m.survival.ended){
  const input=m.tick<200?{x:0,y:-1}:m.tick<700?{x:-1,y:0}:zero
  const attack={aim:0,firing:m.tick%180<60,special:false}
  recordCommand(replay,m.tick+1,input,attack);advance(m,input,attack.aim,attack.firing)
  replay.ticks=m.tick
  while(m.combat.offers.length){
    const id=m.combat.offers[0];assert(choose(m,id));replay.choices.push([m.tick,id])
  }
}
const result=reproduce(171,replay,'mage',undefined,undefined,true,true)
assert.equal(result.mapId,map.id)
assert.deepEqual(result.position,m.position);assert.equal(result.kills,m.combat.kills)
assert.equal(result.health,m.survival.health);assert.deepEqual(result,reproduce(171,replay,'mage',undefined,undefined,true,true))
assert.throws(()=>reproduce(171,replay,'mage'))
assert.throws(()=>reproduce(171,replay,'mage',undefined,undefined,true,true,'classic'))
assert.throws(()=>reproduce(171,{...replay,mapId:'missing'},'mage',undefined,undefined,true,true))
console.log('OK: map data, links, camera, movement, dodge, wall projectiles, spawns, horde routing, adventure-only replay, '+replay.ticks+' ticks.')
