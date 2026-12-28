import rules from './rules.json'
import { buffActive, movementSpeed } from './rareDrops'
import { cameraView } from './camera'
import { move } from './movement'
import type { Vector } from './movement'
import { createSurvival, elapsedSeconds, updateSurvival } from './survival'
import { createCombat, updateCombat } from './combat'
import { chooseUpgrade } from './progression'
import type { Choice } from './progression'
import { classes, isClassId } from './classes'
import type { ClassId } from './classes'

type Command = [tick: number, x: number, y: number, aim: number, firing: 0 | 1, special: 0 | 1]
export type Replay = { ticks: number; commands: Command[]; choices: [number, Choice][] }
const a = rules.arena
const dt = 1 / rules.hz
const min = { x: a.minX, y: a.minY }, max = { x: a.maxX, y: a.maxY }

export { cameraView } from './camera'

export function createMatch(seed: number, classId: ClassId = 'mage') {
  return { tick: 0, survival: createSurvival(seed, classes[classId].health), combat: createCombat(seed, classId),
    position: { x: a.startX, y: a.startY } }
}
export type Match = ReturnType<typeof createMatch>
const movementAgility = ({ survival }: Match) => buffActive(survival.buffs.agility, survival.elapsed + dt)
export function advance(m: Match, input: Vector, aim = 0, firing = false, special = false) {
  m.tick++
  m.position = move(m.position, input, movementSpeed(m.combat.ranks.boots, movementAgility(m)) * dt, min, max)
  // Keep spawn positions stable. The additional visible strip fits inside spawnPadding.
  const view = cameraView(m.position.x, m.position.y, a.viewWidth, a.spawnViewHeight)
  updateSurvival(m.survival, m.position, view, { min, max }, dt)
  updateCombat(m.combat, m.survival, m.position, dt, aim, firing, special)
}
export function choose(m: Match, id: Choice) {
  return chooseUpgrade(m.combat, m.survival, m.position, id)
}

export function recordCommand(replay: Replay, tick: number, input: Vector, attack: { aim: number; firing: boolean; special: boolean }) {
  const { aim } = attack
  const firing = attack.firing ? 1 : 0
  const last = replay.commands.at(-1)
  if (input.x !== (last?.[1] ?? 0) || input.y !== (last?.[2] ?? 0)
    || aim !== (last?.[3] ?? 0) || firing !== (last?.[4] ?? 0) || attack.special)
    replay.commands.push([tick, input.x, input.y, aim, firing, attack.special ? 1 : 0])
}

export function reproduce(seed: number, replay: Replay, classId: ClassId = 'mage', agilityTransitions?: number[]) {
  if (!isClassId(classId)) throw Error('invalid class')
  const m = createMatch(seed, classId)
  let ci = 0, ui = 0, aim = 0, firing = false, input = { x: 0, y: 0 }
  let agile = false
  while (m.tick < replay.ticks) {
    if (m.survival.ended) throw Error('ticks after end')
    const cmd = replay.commands[ci]
    let special = false
    if (cmd && cmd[0] === m.tick + 1) {
      if (cmd.length !== 6 || !cmd.slice(1, 3).every(value => Number.isInteger(value) && Math.abs(value) <= 1)
        || !Number.isInteger(cmd[3]) || cmd[3] < 0 || cmd[3] >= rules.combat.aimSteps
        || (cmd[4] !== 0 && cmd[4] !== 1) || (cmd[5] !== 0 && cmd[5] !== 1)) throw Error('invalid command')
      input = { x: cmd[1], y: cmd[2] }
      aim = cmd[3]
      firing = cmd[4] === 1
      special = cmd[5] === 1
      ci++
    }
    if (agilityTransitions) {
      const active = movementAgility(m)
      if (active !== agile) {
        agilityTransitions.push(m.tick + 1)
        agile = active
      }
    }
    advance(m, input, aim, firing, special)
    while (m.combat.offers.length) {
      const pick = replay.choices[ui++]
      if (!pick || pick[0] !== m.tick || !choose(m, pick[1])) throw Error('invalid choice')
    }
  }
  if (!m.survival.ended || ci !== replay.commands.length || ui !== replay.choices.length) throw Error('incomplete replay')
  return { classId, health: m.survival.health, seconds: elapsedSeconds(m.survival), kills: m.combat.kills,
    bosses: m.combat.bossesDefeated, level: m.combat.level, position: m.position }
}
