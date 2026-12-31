import rules from './rules.json'
import type { MapDefinition } from './maps'
import type { Vector } from './movement'
import type { Progress } from './combat'
import type { Survival } from './survival'
import { secure, cemeteryChestRewards } from './equipmentLoot'
import { heal } from './loot'
import { effect } from './effects'
import { wallFraction } from './mapCollision'
import { claimObjective } from './hybridProgression'

export const vigilTicks = 5 * rules.hz
export function createExploration(map: MapDefinition) {
  return map.id === 'condemnedCemetery' ? { opened: false, altar: false, secret: false, blessing: false, vigil: 0 } : undefined
}
export type Exploration = NonNullable<ReturnType<typeof createExploration>>

export function updateExploration(combat: Progress, survival: Survival, player: Vector) {
  const state = survival.exploration
  const loot = combat.equipmentLoot
  if (!state || !loot || survival.ended) return
  const near = (id: string, radius: number) => {
    const p = survival.map.pointsOfInterest.find(p => p.id === id)!
    return (p.x-player.x)**2 + (p.y-player.y)**2 <= radius**2 && wallFraction(survival.map,player,p) === 1
  }
  if (!state.opened && near('grave-chest', 40)) {
    state.opened = true
    claimObjective(combat,'grave-chest')
    secure(loot, cemeteryChestRewards[0])
    effect(combat, player, 'collect', .6)
  }
  if (!state.altar) {
    state.vigil = near('memory-altar', 52) ? state.vigil + 1 : 0
    if (state.vigil >= vigilTicks) {
      state.altar = true
      claimObjective(combat,'memory-altar',6)
      heal(combat, survival, combat.maxHealth * .3)
      survival.buffs.protection = Math.max(survival.buffs.protection, survival.elapsed+15)
      effect(combat, player, 'collect', .8)
    }
  }
  if (state.altar && !state.secret && near('hidden-ossuary', 36)) {
    state.secret = true
    claimObjective(combat,'hidden-ossuary',8)
    secure(loot, cemeteryChestRewards[1])
    effect(combat, player, 'collect', .8)
  }
  if (!state.blessing && near('mourning-altar', 36)) {
    state.blessing = true
    claimObjective(combat,'mourning-altar')
    survival.buffs.fury = Math.max(survival.buffs.fury, survival.elapsed+15)
    effect(combat, player, 'collect', .8)
  }
}

export function explorationHint(state: Readonly<Exploration>) {
  if (state.vigil > 0 && !state.altar) return `Vigília: ${Math.ceil((vigilTicks-state.vigil)/rules.hz)} s — permaneça no círculo`
  if (!state.opened) return 'Baú do Coveiro a sudoeste • aproxime-se para abrir'
  if (!state.altar) return 'Altar ao norte • permaneça por 5 segundos'
  if (!state.secret) return 'Memória restaurada • siga os rubis até o ossuário a nordeste'
  if (!state.blessing) return 'Altar da Brasa Fúnebre a sudeste • bênção de combate'
  return 'Todos os segredos encontrados'
}
