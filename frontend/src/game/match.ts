import rules from './rules.json'
import { buffActive, movementSpeed } from './rareDrops'
import { move } from './movement'
import type { Vector } from './movement'
import { createSurvival, elapsedSeconds, updateSurvival } from './survival'
import { createCombat, updateCombat, equippedStats, castActive } from './combat'
import { chooseUpgrade } from './progression'
import type { Choice } from './progression'
import { classes, isClassId, specialCost } from './classes'
import type { ClassId } from './classes'
import { advanceDodge, dodgeRule } from './dodge'
import { echoDodge } from './equipment'
import type { EquipmentLoadout } from './equipment'
import { primeDodgeEcho } from './resonance'
import { specializationModifiers } from './specializations'

import { getMap, isMapId } from './maps'
import type { MapId } from './maps'
import { moveBody } from './mapCollision'
import { updateExploration } from './cemeteryExploration'
import { updateForestEvents } from './forestExploration'
import { updateMineEvents } from './mineExploration'
import { updateCatacombEvents } from './catacombExploration'
import { attackMotion, clearFlow, createFlow, queueFlow, responsiveMotion } from './combatFlow'
import { validActiveLoadout } from './activeSkills'
import type { ActiveLoadout } from './activeSkills'
import { validTalentSnapshot, validTalentKit } from './talents'
import type { TalentSnapshot } from './talents'
import { validWeaponPlan } from './weapons'
import type { WeaponChoice } from './weapons'

type Command = [tick: number, x: number, y: number, aim: number, firing: 0 | 1, special: 0 | 1, dodge?: 0 | 1, reset?: 0 | 1, active?: number]
export type Replay = { ticks: number; commands: Command[]; choices: [number, Choice][]; mapId?: MapId; tacticsVersion?: 1; golemVersion?:1; regionalBossVersion?:1; flowVersion?:1; activeVersion?:1; activeLoadout?:ActiveLoadout; comboVersion?:1; talentVersion?:1; talents?:TalentSnapshot; hybridVersion?:1; weaponPlan?:readonly WeaponChoice[]; refinementVersion?:1 }
const dt = 1 / rules.hz

export { cameraView } from './camera'

export function createMatch(seed: number, classId: ClassId = 'mage', loadout?: Readonly<EquipmentLoadout>, adventureLoot = false, specializationsEnabled = false, mapId: MapId = 'classic', tactical = false,golemEnhanced=false,regionalBoss=false,flowEnabled=false, activeLoadout?:ActiveLoadout, combosEnabled=false,talents?:TalentSnapshot,weaponPlan?:readonly WeaponChoice[],refined=false) {
  if (mapId !== 'classic' && !specializationsEnabled) throw Error('Map requires adventure mode')
  const map = getMap(mapId)
  if (activeLoadout && !flowEnabled) throw Error('Active skills require combat flow')
  const combat = createCombat(seed, classId, loadout, adventureLoot, specializationsEnabled, activeLoadout, combosEnabled,talents,weaponPlan,refined)
  const survival = createSurvival(seed, combat.maxHealth, map, specializationsEnabled && tactical,specializationsEnabled&&golemEnhanced,specializationsEnabled&&regionalBoss&&(mapId==='condemnedCemetery'||mapId==='cursedForest'||mapId==='abyssalMines'||mapId==='crimsonCatacombs'))
  survival.damageReduction = combat.equipment.bonuses.armor + (combat.treeModifiers?.armor??0)
  return { tick: 0, survival, combat,
    position: { ...map.start }, flow: specializationsEnabled && flowEnabled ? createFlow() : undefined }
}
export type Match = ReturnType<typeof createMatch>
const movementAgility = ({ survival }: Match) => buffActive(survival.buffs.agility, survival.elapsed + dt)
export function advance(m: Match, input: Vector, aim = 0, firing = false, special = false, dodge = false, reset = false, active = 0) {
  m.tick++
  const flow = m.flow
  if (flow && reset) clearFlow(flow)
  const motion = flow ? attackMotion(m.combat, m.survival.elapsed, m.combat.swing ? equippedStats(m.combat).windup : 0) : undefined
  if (flow) queueFlow(flow, m.tick, aim, firing, special, dodge, m.combat.actives ? active : 0,m.combat.refined?input:undefined)
  const gear = m.combat.equipment.bonuses
  const spec = m.combat.treeModifiers??specializationModifiers(m.combat.specialization)
  const oldUses = m.survival.dodge.uses
  const dodging = advanceDodge(m.survival.dodge, m.combat.classId, flow?.dodge?.direction??input, flow?.dodge?.aim ?? aim,
    flow ? Boolean(flow.dodge && motion?.dodgeAllowed) : dodge,
    (gear.dodgeEcho ? echoDodge.extraCooldownTicks : 0) + spec.dodgeCooldown)
  if (flow && dodging) {
    flow.velocity = { x: 0, y: 0 }
    if (m.survival.dodge.uses !== oldUses) {
      flow.dodge = undefined
      // Only uncommitted attacks can refund preparation; recovery never resets cadence.
      if (m.combat.swing && !m.combat.swing.struck) m.combat.cooldown = 0
      m.combat.swing = null
    }
  }
  const bounds = m.survival.map.bounds, { min,max } = bounds
  const wanted = dodging
    ? move(m.position, m.survival.dodge, dodgeRule[m.combat.classId].speed * spec.dodgeSpeed * dt, min, max)
    : move(m.position, flow ? responsiveMotion(flow, input, motion!.movement) : input, movementSpeed(m.combat.ranks.boots, movementAgility(m)) * (1 + gear.speed) * spec.movement * dt, min, max)
  m.position = m.survival.map.obstacles.length ? moveBody(m.survival.map,m.position,wanted,rules.survival.radius) : wanted
  updateSurvival(m.survival, m.position, undefined, bounds, dt)
  if (m.combat.combos && m.survival.dodge.uses !== oldUses) {
    m.combat.combos.lastDodgeAt = m.survival.elapsed
    m.combat.combos.chargeX = m.survival.dodge.x
    m.combat.combos.chargeY = m.survival.dodge.y
  }
  if (gear.dodgeEcho && m.survival.dodge.uses !== oldUses) primeDodgeEcho(m.survival, m.position)
  const oldSwing = m.combat.swing, oldCast = m.combat.lastCast, oldSpecial = m.combat.specialUses
  const useSpecial = flow ? !dodging && Boolean(flow.special) && !motion?.preparing && motion?.dodgeAllowed
    && m.combat.specialCharge === specialCost && !m.combat.whirlwind
    && m.survival.elapsed >= m.combat.lastSpecialAt + classes[m.combat.classId].specialLock : special
  const bufferedAim = flow && !dodging ? ((useSpecial ? flow.special?.aim : undefined) ?? (!firing ? flow.attack?.aim : undefined) ?? aim) : aim
  let activeCast = false
  if (flow && !dodging && !useSpecial && !motion?.preparing && motion?.dodgeAllowed
    && m.survival.elapsed >= m.combat.lastSpecialAt + classes[m.combat.classId].specialLock) {
    for (const slot of [0, 1] as const) {
      const intent = flow.active[slot]
      if (intent && castActive(m.combat, m.survival, m.position, slot, intent.aim)) {
        flow.active[slot] = undefined; activeCast = true; break
      }
    }
  }
  updateCombat(m.combat, m.survival, m.position, dt, bufferedAim,
    flow ? !dodging && !useSpecial && !activeCast && Boolean(firing || flow.attack) : firing, useSpecial)
  if (flow) {
    if (m.combat.specialUses !== oldSpecial) flow.special = undefined
    if ((m.combat.swing && m.combat.swing !== oldSwing) || (!oldSwing && m.combat.lastCast !== oldCast)) flow.attack = undefined
    if (m.combat.offers.length || m.survival.ended) clearFlow(flow)
  }
  if (m.survival.exploration) updateExploration(m.combat, m.survival, m.position)
  if (m.survival.forest) updateForestEvents(m.combat,m.survival,m.position)
  if (m.survival.mine) updateMineEvents(m.combat,m.survival,m.position)
  if (m.survival.catacomb) updateCatacombEvents(m.combat,m.survival,m.position)
}
export function choose(m: Match, id: Choice) {
  return chooseUpgrade(m.combat, m.survival, m.position, id)
}

export function recordCommand(replay: Replay, tick: number, input: Vector, attack: { aim: number; firing: boolean; special: boolean; dodge?: boolean; reset?: boolean; active?:number }) {
  const { aim } = attack
  const firing = attack.firing ? 1 : 0
  const last = replay.commands.at(-1)
  if (input.x !== (last?.[1] ?? 0) || input.y !== (last?.[2] ?? 0)
    || aim !== (last?.[3] ?? 0) || firing !== (last?.[4] ?? 0) || attack.special || attack.dodge || (replay.flowVersion && attack.reset) || (replay.activeVersion && attack.active)) {
    const command: Command = [tick, input.x, input.y, aim, firing, attack.special ? 1 : 0]
    if (replay.activeVersion && attack.active) command.push(attack.dodge ? 1 : 0, attack.reset ? 1 : 0, attack.active)
    else if (replay.flowVersion && attack.reset) command.push(attack.dodge ? 1 : 0, 1)
    else if (attack.dodge) command.push(1)
    replay.commands.push(command)
  }
}

export function reproduce(seed: number, replay: Replay, classId: ClassId = 'mage', agilityTransitions?: number[], loadout?: Readonly<EquipmentLoadout>, adventureLoot = false, specializationsEnabled = false, mapId?: MapId) {
  if (!isClassId(classId)) throw Error('invalid class')
  if (replay.mapId !== undefined && !isMapId(replay.mapId)) throw Error('Invalid replay map')
  if (replay.mapId !== undefined && mapId !== undefined && replay.mapId !== mapId) throw Error('Replay map mismatch')
  if(replay.tacticsVersion!==undefined&&(replay.tacticsVersion!==1||!specializationsEnabled))throw Error('Invalid tactics version')
  if(replay.golemVersion!==undefined&&(replay.golemVersion!==1||!specializationsEnabled))throw Error('Invalid golem version')
  if(replay.flowVersion!==undefined&&(replay.flowVersion!==1||!specializationsEnabled))throw Error('Invalid flow version')
  if (replay.activeVersion !== undefined || replay.activeLoadout !== undefined) {
    if (replay.activeVersion !== 1 || replay.flowVersion !== 1 || !specializationsEnabled || !validActiveLoadout(classId,replay.activeLoadout)) throw Error('Invalid active version/loadout')
  }
  if (replay.comboVersion !== undefined && (replay.comboVersion !== 1 || replay.activeVersion !== 1 || !specializationsEnabled)) throw Error('Invalid combo version')
  if(replay.talentVersion!==undefined||replay.talents!==undefined) {
    if(replay.talentVersion!==1||replay.activeVersion!==1||!specializationsEnabled||!validTalentSnapshot(classId,replay.talents)||!validTalentKit(classId,replay.talents,replay.activeLoadout)) throw Error('Invalid talent version/build')
  }
  if(replay.hybridVersion!==undefined||replay.weaponPlan!==undefined){
    if(replay.hybridVersion!==1||replay.talentVersion!==1||!specializationsEnabled||!replay.talents||!validWeaponPlan(classId,replay.talents.level,replay.weaponPlan))throw Error('Invalid hybrid version/build')
  }
  if(replay.regionalBossVersion!==undefined&&(replay.regionalBossVersion!==1||!specializationsEnabled||!['condemnedCemetery','cursedForest','abyssalMines','crimsonCatacombs'].includes(replay.mapId??mapId??'classic')))throw Error('Invalid regional boss version')
  if(replay.refinementVersion!==undefined&&(replay.refinementVersion!==1||replay.hybridVersion!==1||replay.comboVersion!==1||!specializationsEnabled))throw Error('Invalid refinement version')
  const m = createMatch(seed, classId, loadout, adventureLoot, specializationsEnabled, replay.mapId ?? mapId ?? 'classic',replay.tacticsVersion===1,replay.golemVersion===1,replay.regionalBossVersion===1,replay.flowVersion===1,replay.activeLoadout,replay.comboVersion===1,replay.talents,replay.weaponPlan,replay.refinementVersion===1)
  let ci = 0, ui = 0, aim = 0, firing = false, input = { x: 0, y: 0 }
  let agile = false
  while (m.tick < replay.ticks) {
    if (m.survival.ended) throw Error('ticks after end')
    const cmd = replay.commands[ci]
    let special = false, dodge = false, reset = false, active = 0
    if (cmd && cmd[0] === m.tick + 1) {
      if ((cmd.length !== 6 && cmd.length !== 7 && !(replay.flowVersion === 1 && cmd.length === 8 && cmd[7] === 1)
        && !(replay.activeVersion === 1 && cmd.length === 9 && (cmd[7] === 0 || cmd[7] === 1) && Number.isInteger(cmd[8]) && cmd[8]! >= 1 && cmd[8]! <= 3)) || ![cmd[1], cmd[2]].every(value => Number.isInteger(value) && Math.abs(value) <= 1)
        || !Number.isInteger(cmd[3]) || cmd[3] < 0 || cmd[3] >= rules.combat.aimSteps
        || (cmd[4] !== 0 && cmd[4] !== 1) || (cmd[5] !== 0 && cmd[5] !== 1)
        || (cmd.length >= 7 && cmd[6] !== 0 && cmd[6] !== 1)) throw Error('invalid command')
      input = { x: cmd[1], y: cmd[2] }
      aim = cmd[3]
      firing = cmd[4] === 1
      special = cmd[5] === 1
      dodge = cmd[6] === 1
      reset = cmd[7] === 1
      active = cmd[8] ?? 0
      ci++
    }
    if (agilityTransitions) {
      const active = movementAgility(m)
      if (active !== agile) {
        agilityTransitions.push(m.tick + 1)
        agile = active
      }
    }
    advance(m, input, aim, firing, special, dodge, reset, active)
    while (m.combat.offers.length) {
      const pick = replay.choices[ui++]
      if (!pick || pick[0] !== m.tick || !choose(m, pick[1])) throw Error('invalid choice')
    }
  }
  if (!m.survival.ended || ci !== replay.commands.length || ui !== replay.choices.length) throw Error('incomplete replay')
  return { classId, health: m.survival.health, seconds: elapsedSeconds(m.survival), kills: m.combat.kills,
    bosses: m.combat.bossesDefeated, level: m.combat.level, position: m.position,
    ...(specializationsEnabled ? { specialization: m.combat.specialization } : {}),
    ...(m.survival.map.id !== 'classic' ? { mapId: m.survival.map.id } : {}),
    ...(m.combat.hybrid?{objectives:[...m.combat.hybrid.objectives],elites:m.combat.hybrid.elites}:{}),
    ...(m.combat.equipmentLoot ? { loot: m.combat.equipmentLoot.rewards } : {}) }
}
