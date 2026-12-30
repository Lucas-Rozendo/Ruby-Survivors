import rules from './rules.json'
import { clamp } from './movement'
import type { Vector } from './movement'
import type { Bounds, Enemy, Survival } from './survival'
import { wallFraction } from './mapCollision'

const config = rules.attacks.golem
export type GolemAttack = 'seismic' | 'eruption' | 'rock'
export type GolemCast = {
  kind: GolemAttack; startedAt: number; strikeAt: number; center: Vector; extra?: Vector; released: boolean
  extra2?: Vector; waveRadius?: number; pulses?: number
}
export type GolemRock = {
  origin: Vector; center: Vector; facing: number; startedAt: number; impactAt: number
}
export const golemImpactDuration = { seismic: .49, eruption: .64, rock: .4 }
const closeAttacks: GolemAttack[] = ['seismic', 'eruption', 'rock']
const middleAttacks: GolemAttack[] = ['eruption', 'rock', 'seismic']
const farAttacks: GolemAttack[] = ['rock', 'eruption']
type Hurt = (state: Survival, damage: number) => void

function impact(state: Survival, kind: GolemAttack, center: Vector, player: Vector, hurt: Hurt) {
  const { radius, damage } = config[kind]
  if ((center.x - player.x) ** 2 + (center.y - player.y) ** 2 <= (radius + rules.survival.radius) ** 2)
    hurt(state, damage)
  state.impacts.push({ ...center, radius, life: golemImpactDuration[kind], golem: kind })
}

export function updateGolemRock(state: Survival, player: Vector, hurt: Hurt) {
  const rock = state.golemRock
  if (!rock || state.elapsed < rock.impactAt) return
  if(state.golemEnhanced)impact(state,'rock',rock.center,player,(s,damage)=>{
    if(wallFraction(s.map,rock.center,player)===1)hurt(s,damage)
  })
  else impact(state, 'rock', rock.center, player, hurt)
  state.golemRock = undefined
  state.golemSound = 'golemCrash'
}

export function updateGolem(state: Survival, enemy: Enemy, player: Vector, distance: number, bounds: Bounds, hurt: Hurt, canSee = true) {
  const time = state.elapsed
  if (enemy.rageAt === undefined && enemy.health <= enemy.maxHealth * config.rageThreshold) {
    enemy.rageAt = time
    state.golemSound = 'golemRage'
  }
  const cast = enemy.golemCast
  if (cast) {
    if (!cast.released && time >= cast.strikeAt) {
      cast.released = true
      if (cast.kind === 'rock') {
        const origin = { x: enemy.x, y: enemy.y }
        const rock = config.rock
        const flight = clamp(Math.hypot(origin.x - cast.center.x, origin.y - cast.center.y) / rock.speed,
          rock.minFlight, rock.maxFlight)
        state.golemRock = { origin, center: cast.center, facing: enemy.facing, startedAt: time, impactAt: time + flight }
        state.golemSound = 'golemThrow'
      } else {
        impact(state, cast.kind, cast.center, player, hurt)
        if (cast.extra) impact(state, cast.kind, cast.extra, player, hurt)
        state.golemSound = cast.kind === 'seismic' ? 'golemQuake' : 'golemCrystal'
      }
    }
    if (time < cast.strikeAt + config.recovery) return true
    enemy.golemCast = undefined
  }
  if (!canSee || time < (enemy.attackAt ?? 0)) return false

  const priorities = distance <= config.seismic.radius + rules.survival.radius ? closeAttacks
    : distance < 195 ? middleAttacks : farAttacks
  let first: GolemAttack | undefined
  let kind: GolemAttack | undefined
  for (const option of priorities) {
    if (distance > config[option].range || (option === 'rock' && distance < config.rock.minRange)) continue
    first ??= option
    if (option !== enemy.lastGolemAttack) {
      kind = option
      break
    }
  }
  kind ??= first
  if (!kind) return false
  const strikeAt = time + config[kind].windup
  const center = kind === 'seismic' ? { x: enemy.x, y: enemy.y } : { ...player }
  let extra: Vector | undefined
  if (kind === 'eruption' && enemy.rageAt !== undefined) {
    const dx = distance > 1 ? (player.x - enemy.x) / distance : enemy.facing
    const dy = distance > 1 ? (player.y - enemy.y) / distance : 0
    const offset = config.eruption.spread
    const x = clamp(center.x + dx * offset, bounds.min.x, bounds.max.x)
    const y = clamp(center.y + dy * offset, bounds.min.y, bounds.max.y)
    if (Math.hypot(x - center.x, y - center.y) >= config.eruption.radius) extra = { x, y }
  }
  enemy.golemCast = { kind, startedAt: time, strikeAt, center, extra, released: false }
  enemy.lastGolemAttack = kind
  enemy.attackAt = strikeAt + config.interval * (enemy.rageAt === undefined ? 1 : config.rageInterval)
  return true
}
