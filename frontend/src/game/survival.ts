import rules from './rules.json'
import { clamp } from './movement'
import { cameraView } from './camera'
import type { Vector } from './movement'
import { buffActive, emptyBuffs, protectionScale } from './rareDrops'
import { updateGolemRock } from './golem'
import { updateEnemies } from './enemyAI'
import { separateEnemies } from './collisions'
import { createDodge } from './dodge'
import { createRandom } from './random'
export { createRandom } from './random'
import type { GolemAttack, GolemCast, GolemRock } from './golem'
import { updateGolemWaves } from './golemEncounter'
import type { GolemEncounter, GolemWave } from './golemEncounter'
import { createExecutioner, executionerRules } from './executioner'
import type { Executioner } from './executioner'
import { createTharok, tharokRules } from './tharok'
import type { Tharok } from './tharok'
import { createVarkh, varkhBuried, varkhRules } from './varkh'
import type { Varkh } from './varkh'
import { createMalachar, malacharRules } from './malachar'
import type { Malachar } from './malachar'

import { getMap } from './maps'
import type { MapDefinition } from './maps'
import { createNavigation, freeAt, wallFraction } from './mapCollision'
import { createExploration } from './cemeteryExploration'
import { createForest, forestDamage } from './forestExploration'
import { createMine, mineDamage } from './mineExploration'
import { createCatacombs, catacombDamage } from './catacombExploration'
import { createTactics, tacticalWaveKind } from './enemyTactics'
import type { EnemyTactics } from './enemyTactics'

export const survivalConfig = rules.survival

export const enemiesConfig = rules.enemies

export type EnemyKind = keyof typeof enemiesConfig

export const isBoss = (kind: EnemyKind) => kind === 'miniboss' || kind === 'golem'
type Area = Vector & { remaining: number; radius: number; damage: number }
export type Enemy = Vector & {
  kind: EnemyKind; health: number; maxHealth: number; speed: number; damage: number; power: number
  rubyUntil?: number
  shadowUntil?: number
  combo?: import('./combos').ComboTarget
  comboFrozenUntil?: number
  comboVulnerableUntil?: number
  phase: number; facing: number; attackAt?: number; castAt?: number; area?: Area
  golemCast?: GolemCast; lastGolemAttack?: GolemAttack; rageAt?: number
  tactics?: EnemyTactics
  golemEncounter?: GolemEncounter
  executioner?:Executioner
  tharok?:Tharok
  varkh?:Varkh
  malachar?:Malachar
  malacharAcolyte?:true
}
export type View = Vector & { width: number; height: number }
export type SurvivalStatus = { health: number; seconds: number; ended: boolean }
export type Bounds = { min: Vector; max: Vector }
type HostileShot = Vector & { vx: number; vy: number; life: number; damage: number }

export const elapsedSeconds = (state: Survival) => Math.floor(state.elapsed + 1e-8)

export function createSurvival(seed: number, health = Number(survivalConfig.health), map: MapDefinition = getMap(), tactical = false,golemEnhanced=false,regionalBoss=false) {
  return {
    map, navigation: createNavigation(), exploration: createExploration(map), forest: createForest(map), mine: createMine(map), catacomb: createCatacombs(map),
    enemies: [] as Enemy[], tactical,
    collisionX: new Float64Array(survivalConfig.enemyLimit),
    collisionY: new Float64Array(survivalConfig.enemyLimit),
    collisionRadius: new Float64Array(survivalConfig.enemyLimit),
    anchored: new Uint8Array(survivalConfig.enemyLimit),
    health,
    damageReduction: 0,
    buffs: emptyBuffs(),
    healReserve: 0,
    wards: 0,
    elapsed: 0,
    immunity: 0,
    dodge: createDodge(),
    nextSpawn: Number(survivalConfig.firstSpawn),
    wave: 0,
    bossIndex: 0,
    hostileShots: [] as HostileShot[],
    impacts: [] as (Vector & { radius: number; life: number; golem?: GolemAttack })[],
    golemRock: undefined as GolemRock | undefined,
    golemEnhanced, golemWaves: [] as GolemWave[], regionalBoss,
    golemSound: undefined as 'golemRage' | 'golemThrow' | 'golemQuake' | 'golemCrystal' | 'golemCrash' | undefined,
    ended: false,
    random: createRandom(seed),
  }
}

export type Survival = ReturnType<typeof createSurvival>

function spawn(state: Survival, view: View, bounds: Bounds, kind: EnemyKind) {
  const config = enemiesConfig[kind]
  const { spawnPadding: pad, spawnBand: band } = survivalConfig
  const minX = Math.max(bounds.min.x, view.x - band)
  const minY = Math.max(bounds.min.y, view.y - band)
  const maxX = Math.min(bounds.max.x, view.x + view.width + band)
  const maxY = Math.min(bounds.max.y, view.y + view.height + band)
  const wave = state.map.waves[state.wave]
  const modifiers = state.map.enemies[kind]
  const boss = isBoss(kind)
  const health = Math.round(config.health * (boss ? 1 : wave.health) * (modifiers?.health ?? 1))
  for (let attempt = 0; attempt < 30; attempt++) {
    const x = minX + state.random() * (maxX - minX)
    const y = minY + state.random() * (maxY - minY)
    if (x >= view.x - pad && x <= view.x + view.width + pad
      && y >= view.y - pad && y <= view.y + view.height + pad) continue
    if (state.map.obstacles.length && !freeAt(state.map,{x,y},config.radius)) continue
    if (state.enemies.some(enemy => (enemy.x - x) ** 2 + (enemy.y - y) ** 2
      < (enemiesConfig[enemy.kind].radius + config.radius) ** 2)) continue
    // v13 consumes one spawn RNG draw for the walking phase. Keep it in sequence.
    const enemy:Enemy={
      x, y, kind, health, maxHealth: health, phase: state.random(), facing: 1,
      speed: config.speed * (boss ? 1 : wave.speed) * (modifiers?.speed ?? 1),
      damage: Math.round(config.damage * (boss ? 1 : wave.damage) * (modifiers?.damage ?? 1)),
      power: (boss ? 1 : wave.damage) * (modifiers?.damage ?? 1),
      attackAt: undefined, castAt: undefined, area: undefined,
      golemCast: undefined, lastGolemAttack: undefined, rageAt: undefined,
    }
    if(state.tactical) enemy.tactics=createTactics(enemy.kind,enemy.phase,state.elapsed)
    if(kind==='golem'&&state.regionalBoss&&state.map.id==='condemnedCemetery'){
      enemy.health=enemy.maxHealth=executionerRules.health;enemy.speed=executionerRules.speed;enemy.damage=executionerRules.contact;enemy.executioner=createExecutioner()
    }
    if(kind==='golem'&&state.regionalBoss&&state.map.id==='cursedForest'){
      enemy.health=enemy.maxHealth=tharokRules.health;enemy.speed=tharokRules.speed;enemy.damage=tharokRules.contact;enemy.tharok=createTharok()
    }
    if(kind==='golem'&&state.regionalBoss&&state.map.id==='abyssalMines'){
      enemy.health=enemy.maxHealth=varkhRules.health;enemy.speed=varkhRules.speed;enemy.damage=varkhRules.contact;enemy.varkh=createVarkh()
    }
    if(kind==='golem'&&state.regionalBoss&&state.map.id==='crimsonCatacombs'){
      enemy.health=enemy.maxHealth=malacharRules.health;enemy.speed=malacharRules.speed;enemy.damage=malacharRules.contact;enemy.malachar=createMalachar()
    }
    state.enemies.push(enemy)
    return true
  }
  return false
}

function hurt(state: Survival, damage: number) {
  if (state.dodge.active || state.immunity > 0 || damage <= 0) return
  const protection = protectionScale(buffActive(state.buffs.protection, state.elapsed))
  const reduced = Math.max(1, Math.round(damage * (1 - state.damageReduction) * protection))
  if (state.wards > 0) state.wards--
  else {
    const absorbed = Math.min(reduced, state.healReserve)
    state.healReserve -= absorbed
    state.health = Math.max(0, state.health - reduced + absorbed)
  }
  state.immunity = survivalConfig.immunity
}

function spawnView(player: Vector,map: MapDefinition) {
  return cameraView(player.x, player.y, map.camera.viewWidth, map.camera.spawnViewHeight,map)
}

export function updateSurvival(state: Survival, player: Vector, view: View | undefined, bounds: Bounds, dt: number) {
  if (state.ended) return
  const waves=state.map.waves, bossSchedule=state.map.bosses
  state.golemSound = undefined
  state.elapsed = Math.min(survivalConfig.duration, state.elapsed + dt)
  if(state.tactical||state.regionalBoss&&state.map.id==='crimsonCatacombs') for(let i=state.enemies.length-1;i>=0;i--){
    const expires=state.enemies[i].tactics?.expires
    if(expires!==undefined&&state.elapsed>=expires)state.enemies.splice(i,1)
  }
  state.immunity = Math.max(0, state.immunity - dt)
  if(state.forest)hurt(state,forestDamage(state.forest,state.map,player,state.elapsed))
  if(state.mine)hurt(state,mineDamage(state.mine,state.map,player,state.elapsed))
  if(state.catacomb)hurt(state,catacombDamage(state.catacomb,state.map,player,state.elapsed))
  const next = waves[state.wave + 1]
  if (next && state.elapsed + 1e-8 >= next.at) state.wave++
  const boss = bossSchedule[state.bossIndex]
  if (boss && state.elapsed + 1e-8 >= boss.at) {
    view ??= spawnView(player,state.map)
    if (spawn(state, view, bounds, boss.kind)) state.bossIndex++
  }
  const { interval, pool, cap, count } = waves[state.wave]
  const ritualReserve=state.regionalBoss&&state.map.id==='crimsonCatacombs'&&state.elapsed>=390&&(state.bossIndex<bossSchedule.length||state.enemies.some(e=>e.malachar))?Math.max(0,malacharRules.summon.limit-state.enemies.filter(e=>e.malacharAcolyte).length):0
  const limit = Math.min(cap, survivalConfig.enemyLimit - (bossSchedule.length - state.bossIndex)-ritualReserve)
  if (state.elapsed >= state.nextSpawn) {
    view ??= spawnView(player,state.map)
    if (state.enemies.length >= limit && state.elapsed >= survivalConfig.repositionAt) {
      // Release spawn slots held by stragglers well outside every viewport.
      const margin = survivalConfig.repositionMargin
      let remaining = survivalConfig.repositionCount
      for (let i = 0; i < state.enemies.length && remaining > 0; i++) {
        const enemy = state.enemies[i]
        if (isBoss(enemy.kind) || enemy.area || enemy.tactics?.cast) continue
        if (enemy.x < view.x - margin || enemy.x > view.x + view.width + margin
          || enemy.y < view.y - margin || enemy.y > view.y + view.height + margin) {
          state.enemies.splice(i--, 1)
          remaining--
        }
      }
    }
    let spawned = false
    for (let i = 0; i < count && state.enemies.length < limit; i++) {
      const roll=state.random()
      const kind = state.tactical?tacticalWaveKind(state,pool,roll):pool[Math.floor(roll * pool.length)]
      spawned = spawn(state, view, bounds, kind) || spawned
    }
    state.nextSpawn = state.elapsed + (spawned || state.enemies.length >= limit ? interval : 0.2)
  }

  updateEnemies(state, player, bounds, dt, hurt)
  separateEnemies(state)

  for (let i = 0; i < state.enemies.length; i++) {
    const enemy = state.enemies[i]
    enemy.x = clamp(enemy.x, bounds.min.x, bounds.max.x)
    enemy.y = clamp(enemy.y, bounds.min.y, bounds.max.y)
    const radius = state.collisionRadius[i]
    const dx = enemy.x - player.x
    const dy = enemy.y - player.y
    const gap = radius + survivalConfig.radius
    if (dx * dx + dy * dy <= gap * gap && !varkhBuried(enemy,state.elapsed)) hurt(state, enemy.damage)
  }
  updateGolemRock(state, player, hurt)
  if(state.golemEnhanced)updateGolemWaves(state,player,hurt)
  for (let i = state.hostileShots.length - 1; i >= 0; i--) {
    const shot = state.hostileShots[i]
    const next={x:shot.x+shot.vx*dt,y:shot.y+shot.vy*dt}
    if (state.map.obstacles.length && wallFraction(state.map,shot,next,4)<1) {
      state.hostileShots.splice(i,1)
      continue
    }
    shot.x = next.x
    shot.y = next.y
    shot.life -= dt
    const contact = Math.hypot(shot.x - player.x, shot.y - player.y) <= survivalConfig.radius + 4
    if (contact) hurt(state, shot.damage)
    if (contact || shot.life <= 0) state.hostileShots.splice(i, 1)
  }
  for (let i = state.impacts.length - 1; i >= 0; i--) {
    state.impacts[i].life -= dt
    if (state.impacts[i].life <= 0) state.impacts.splice(i, 1)
  }
  if (state.elapsed >= survivalConfig.duration - 1e-8) state.elapsed = survivalConfig.duration
  state.ended = state.health === 0 || state.elapsed >= survivalConfig.duration
}
