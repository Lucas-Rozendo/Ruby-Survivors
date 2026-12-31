import type { Vector } from './movement'
import type { RareCrystal } from './rareDrops'
import type { EnemyKind } from './survival'

const maxEffects = 64

export type Effect = Vector & {
  kind: 'hit' | 'kill' | 'collect' | 'level' | 'slash' | 'thrust' | 'explosion' | 'storm' | 'volley' | 'shadowCommand' | 'whirlwind' | 'runicShard' | 'ashSeal' | 'fire' | 'ice' | 'physical' | 'combo'
  life: number; duration: number; damage?: number; radius?: number; angle?: number; arc?: number; critical?: boolean
  crystal?: RareCrystal; defeated?: EnemyKind; facing?: number; powered?: boolean; major?: boolean; pulse?: number
  golemEnhanced?:true
  executioner?:true
  tharok?:true
  varkh?:true
  malachar?:true
  activeElement?: 'ice' | 'fire' | 'physical'
}

export function effect(combat: { effects: Effect[] }, position: Vector, kind: Effect['kind'], duration: number,
  details?: Omit<Effect, keyof Vector | 'kind' | 'life' | 'duration'>) {
  if (combat.effects.length >= maxEffects) {
    const expendable = combat.effects.findIndex(fx => fx.powered && !fx.major)
    const ordinary = combat.effects.findIndex(fx=>fx.kind!=='combo'&&!fx.activeElement)
    combat.effects.splice(expendable>=0?expendable:Math.max(0,ordinary), 1)
  }
  combat.effects.push({ x: position.x, y: position.y, kind, life: duration, duration, ...details })
}

export function ageEffects(effects: Effect[], dt: number) {
  let visibleEffects = 0
  for (const effect of effects) {
    effect.life -= dt
    if (effect.life > 0) effects[visibleEffects++] = effect
  }
  effects.length = visibleEffects
}
