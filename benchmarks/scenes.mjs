// Shared by the Node replay and Canvas harnesses. Times are in simulation seconds.
export const scenes = [
  { name: 'abertura', seed: 2, hero: 'knight', start: 30 },
  { name: 'mago', seed: 12345, hero: 'mage', start: 65 },
  { name: 'horda', seed: 2, hero: 'knight', start: 400 },
  { name: 'golem', seed: 2, hero: 'knight', start: 445 },
]
export const ticks = 300
export const repeats = 3
export const round = x => Math.round(x * 1e6) / 1e6

export function summary(values) {
  const sorted = [...values].sort((a, b) => a - b)
  const q = p => round(sorted[Math.ceil(p * sorted.length) - 1])
  return { n: sorted.length, mean: round(values.reduce((a, b) => a + b, 0) / values.length),
    p50: q(.5), p95: q(.95), p99: q(.99), max: q(1) }
}

export function replay(sample, choose) {
  let ci = 0, ui = 0, movement = { x: 0, y: 0 }, aim = 0, firing = false
  return {
    input(tick) {
      const row = sample.commands[ci]
      let special = false, dodge = false
      if (row && row[0] === tick) {
        movement = { x: row[1], y: row[2] }
        aim = row[3]
        firing = !!row[4]
        special = !!row[5]
        dodge = !!row[6]
        ci++
      }
      return { movement, aim, firing, special, dodge }
    },
    resolve(m) {
      while (m.combat.offers.length) {
        const row = sample.choices[ui++]
        if (!row || row[0] !== m.tick || !choose(m, row[1])) throw Error('Divergent choice at ' + m.tick)
      }
    },
  }
}

export function snapshot({ tick, combat: c, survival: s, position: p }) {
  return { tick, health: s.health, level: c.level, kills: c.kills, bosses: c.bossesDefeated,
    x: round(p.x), y: round(p.y), enemies: s.enemies.length,
    golem: s.enemies.some(e => e.kind === 'golem'), xp: c.xp }
}
