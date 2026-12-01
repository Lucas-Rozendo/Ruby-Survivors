import rules from './rules.json'
import { clamp, move } from './movement'
import type { Vector } from './movement'
import { createSurvival, updateSurvival } from './survival'
import { createCombat, updateCombat, chooseUpgrade } from './combat'
import type { Upgrade } from './combat'

export type Replay = { ticks: number; commands: [number, number, number][]; choices: [number, Upgrade][] }
const a = rules.arena
const min = { x: a.minX, y: a.minY }, max = { x: a.maxX, y: a.maxY }
export function createMatch(seed: number) {
  return { tick: 0, survival: createSurvival(seed), combat: createCombat(seed),
    position: { x: a.startX, y: a.startY } }
}
type Match = ReturnType<typeof createMatch>
export function advance(m: Match, input: Vector) {
  const dt = 1 / rules.hz
  m.tick++
  m.position = move(m.position, input, a.speed * (1 + m.combat.ranks.boots * 0.15) * dt, min, max)
  // Use the largest supported viewport for spawning on every device.
  const view = { width: a.viewWidth, height: a.viewHeight,
    x: Math.round(clamp(m.position.x - a.viewWidth / 2, 0, a.width - a.viewWidth)),
    y: Math.round(clamp(m.position.y - a.viewHeight / 2, 0, a.height - a.viewHeight)) }
  updateSurvival(m.survival, m.position, view, { min, max }, dt)
  updateCombat(m.combat, m.survival, m.position, dt)
}
export function choose(m: Match, id: Upgrade) {
  return chooseUpgrade(m.combat, m.survival, m.position, id)
}
export function reproduce(seed: number, replay: Replay) {
  const m = createMatch(seed)
  let ci = 0, ui = 0, input = { x: 0, y: 0 }
  while (m.tick < replay.ticks) {
    if (m.survival.ended) throw Error('ticks after end')
    const cmd = replay.commands[ci]
    if (cmd && cmd[0] === m.tick + 1) { input = { x: cmd[1], y: cmd[2] }; ci++ }
    advance(m, input)
    while (m.combat.offers.length) {
      const pick = replay.choices[ui++]
      if (!pick || pick[0] !== m.tick || !choose(m, pick[1])) throw Error('invalid choice')
    }
  }
  if (!m.survival.ended || ci !== replay.commands.length || ui !== replay.choices.length) throw Error('incomplete replay')
  return { health: m.survival.health, seconds: Math.floor(m.survival.elapsed), kills: m.combat.kills,
    bosses: m.combat.bossesDefeated, level: m.combat.level, position: m.position }
}
