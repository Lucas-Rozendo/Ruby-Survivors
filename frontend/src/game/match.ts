import rules from './rules.json'
import { buffActive, movementSpeed } from './rareDrops'
import { move } from './movement'
import type { Vector } from './movement'
import { createSurvival, elapsedSeconds, updateSurvival } from './survival'
import { createCombat, updateCombat } from './combat'
import { chooseUpgrade } from './progression'
import type { Choice } from './progression'
import { isClassId } from './classes'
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

type Command = [tick: number, x: number, y: number, aim: number, firing: 0 | 1, special: 0 | 1, dodge?: 0 | 1]
export type Replay = { ticks: number; commands: Command[]; choices: [number, Choice][]; mapId?: MapId; tacticsVersion?: 1; golemVersion?:1; regionalBossVersion?:1 }
const dt = 1 / rules.hz

export { cameraView } from './camera'

export function createMatch(seed: number, classId: ClassId = 'mage', loadout?: Readonly<EquipmentLoadout>, adventureLoot = false, specializationsEnabled = false, mapId: MapId = 'classic', tactical = false,golemEnhanced=false,regionalBoss=false) {
  if (mapId !== 'classic' && !specializationsEnabled) throw Error('Map requires adventure mode')
  const map = getMap(mapId)
  const combat = createCombat(seed, classId, loadout, adventureLoot, specializationsEnabled)
  const survival = createSurvival(seed, combat.maxHealth, map, specializationsEnabled && tactical,specializationsEnabled&&golemEnhanced,specializationsEnabled&&regionalBoss&&(mapId==='condemnedCemetery'||mapId==='cursedForest'||mapId==='abyssalMines'||mapId==='crimsonCatacombs'))
  survival.damageReduction = combat.equipment.bonuses.armor
  return { tick: 0, survival, combat,
    position: { ...map.start } }
}
export type Match = ReturnType<typeof createMatch>
const movementAgility = ({ survival }: Match) => buffActive(survival.buffs.agility, survival.elapsed + dt)
export function advance(m: Match, input: Vector, aim = 0, firing = false, special = false, dodge = false) {
  m.tick++
  const gear = m.combat.equipment.bonuses
  const spec = specializationModifiers(m.combat.specialization)
  const oldUses = m.survival.dodge.uses
  const dodging = advanceDodge(m.survival.dodge, m.combat.classId, input, aim, dodge,
    (gear.dodgeEcho ? echoDodge.extraCooldownTicks : 0) + spec.dodgeCooldown)
  const bounds = m.survival.map.bounds, { min,max } = bounds
  const wanted = dodging
    ? move(m.position, m.survival.dodge, dodgeRule[m.combat.classId].speed * spec.dodgeSpeed * dt, min, max)
    : move(m.position, input, movementSpeed(m.combat.ranks.boots, movementAgility(m)) * (1 + gear.speed) * spec.movement * dt, min, max)
  m.position = m.survival.map.obstacles.length ? moveBody(m.survival.map,m.position,wanted,rules.survival.radius) : wanted
  updateSurvival(m.survival, m.position, undefined, bounds, dt)
  if (gear.dodgeEcho && m.survival.dodge.uses !== oldUses) primeDodgeEcho(m.survival, m.position)
  updateCombat(m.combat, m.survival, m.position, dt, aim, firing, special)
  if (m.survival.exploration) updateExploration(m.combat, m.survival, m.position)
  if (m.survival.forest) updateForestEvents(m.combat,m.survival,m.position)
  if (m.survival.mine) updateMineEvents(m.combat,m.survival,m.position)
  if (m.survival.catacomb) updateCatacombEvents(m.combat,m.survival,m.position)
}
export function choose(m: Match, id: Choice) {
  return chooseUpgrade(m.combat, m.survival, m.position, id)
}

export function recordCommand(replay: Replay, tick: number, input: Vector, attack: { aim: number; firing: boolean; special: boolean; dodge?: boolean }) {
  const { aim } = attack
  const firing = attack.firing ? 1 : 0
  const last = replay.commands.at(-1)
  if (input.x !== (last?.[1] ?? 0) || input.y !== (last?.[2] ?? 0)
    || aim !== (last?.[3] ?? 0) || firing !== (last?.[4] ?? 0) || attack.special || attack.dodge) {
    const command: Command = [tick, input.x, input.y, aim, firing, attack.special ? 1 : 0]
    if (attack.dodge) command.push(1)
    replay.commands.push(command)
  }
}

export function reproduce(seed: number, replay: Replay, classId: ClassId = 'mage', agilityTransitions?: number[], loadout?: Readonly<EquipmentLoadout>, adventureLoot = false, specializationsEnabled = false, mapId?: MapId) {
  if (!isClassId(classId)) throw Error('invalid class')
  if (replay.mapId !== undefined && !isMapId(replay.mapId)) throw Error('Invalid replay map')
  if (replay.mapId !== undefined && mapId !== undefined && replay.mapId !== mapId) throw Error('Replay map mismatch')
  if(replay.tacticsVersion!==undefined&&(replay.tacticsVersion!==1||!specializationsEnabled))throw Error('Invalid tactics version')
  if(replay.golemVersion!==undefined&&(replay.golemVersion!==1||!specializationsEnabled))throw Error('Invalid golem version')
  if(replay.regionalBossVersion!==undefined&&(replay.regionalBossVersion!==1||!specializationsEnabled||!['condemnedCemetery','cursedForest','abyssalMines','crimsonCatacombs'].includes(replay.mapId??mapId??'classic')))throw Error('Invalid regional boss version')
  const m = createMatch(seed, classId, loadout, adventureLoot, specializationsEnabled, replay.mapId ?? mapId ?? 'classic',replay.tacticsVersion===1,replay.golemVersion===1,replay.regionalBossVersion===1)
  let ci = 0, ui = 0, aim = 0, firing = false, input = { x: 0, y: 0 }
  let agile = false
  while (m.tick < replay.ticks) {
    if (m.survival.ended) throw Error('ticks after end')
    const cmd = replay.commands[ci]
    let special = false, dodge = false
    if (cmd && cmd[0] === m.tick + 1) {
      if ((cmd.length !== 6 && cmd.length !== 7) || ![cmd[1], cmd[2]].every(value => Number.isInteger(value) && Math.abs(value) <= 1)
        || !Number.isInteger(cmd[3]) || cmd[3] < 0 || cmd[3] >= rules.combat.aimSteps
        || (cmd[4] !== 0 && cmd[4] !== 1) || (cmd[5] !== 0 && cmd[5] !== 1)
        || (cmd.length === 7 && cmd[6] !== 0 && cmd[6] !== 1)) throw Error('invalid command')
      input = { x: cmd[1], y: cmd[2] }
      aim = cmd[3]
      firing = cmd[4] === 1
      special = cmd[5] === 1
      dodge = cmd[6] === 1
      ci++
    }
    if (agilityTransitions) {
      const active = movementAgility(m)
      if (active !== agile) {
        agilityTransitions.push(m.tick + 1)
        agile = active
      }
    }
    advance(m, input, aim, firing, special, dodge)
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
    ...(m.combat.equipmentLoot ? { loot: m.combat.equipmentLoot.rewards } : {}) }
}
