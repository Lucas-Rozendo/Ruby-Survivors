import { equipmentIds, equipmentItem, isEquipmentId, rarityOrder } from './equipment'
import type { EquipmentId, Rarity } from './equipment'
import type { ClassId } from './classes'
import { classes } from './classes'
import type { Vector } from './movement'
import type { EnemyKind } from './survival'
import { createRandom } from './random'

export type EquipmentReward = { itemId: EquipmentId; quantity: number }
export type EquipmentDrop = Vector & { itemId: EquipmentId; expires: number }
export const cemeteryChestRewards = ['iron-pendant', 'garnet-loop'] as const satisfies readonly EquipmentId[]
export const equipmentLootRules = {
  chance: .02, pickupRadius: 22, lifetime: 45, groundLimit: 32,
  commonWeights: [55, 25, 15, 4, 1], eliteWeights: [0, 0, 70, 25, 5],
} as const

// One RNG stream exclusively for loot. No draws from any combat/drop streams.
export function createEquipmentLoot(seed: number) {
  return { random: createRandom(seed ^ 0x732be541), ground: [] as EquipmentDrop[],
    rewards: [] as EquipmentReward[], count: 0, eliteRewards: 0 }
}
export type EquipmentLoot = ReturnType<typeof createEquipmentLoot>
const pools = Object.fromEntries((Object.keys(classes) as ClassId[]).map(hero => [hero,
  Object.fromEntries(rarityOrder.map(rarity => [rarity, equipmentIds.filter(id => {
    const item = equipmentItem(id)
    return id !== 'heartseed' && id !== 'abyssal-fang' && id !== 'crimson-seal' && item.rarity === rarity && (!item.classId || item.classId === hero)
  })]))])) as Record<ClassId, Record<Rarity, EquipmentId[]>>

function chooseItem(state: EquipmentLoot, classId: ClassId, elite: boolean) {
  const weights = elite ? equipmentLootRules.eliteWeights : equipmentLootRules.commonWeights
  let roll = state.random() * 100
  let index = weights.findIndex(weight => (roll -= weight) < 0)
  if (index < 0) index = weights.length - 1
  const options = pools[classId][rarityOrder[index]]
  return options[Math.floor(state.random() * options.length)]
}
export function secure(state: EquipmentLoot, itemId: EquipmentId) {
  const existing = state.rewards.find(item => item.itemId === itemId)
  if (existing) existing.quantity++
  else state.rewards.push({ itemId, quantity: 1 })
  state.count++
}

// Elites give a guaranteed secured reward; ordinary kills may leave a collectible.
// Bosses retain their existing loot behavior. Returns true for a direct elite reward.
export function rollEquipmentLoot(state: EquipmentLoot, classId: ClassId, enemy: Vector & { kind: EnemyKind }, elapsed: number) {
  if (enemy.kind === 'golem' || enemy.kind === 'miniboss') return false
  if (enemy.kind === 'elite') {
    secure(state, chooseItem(state, classId, true))
    state.eliteRewards++
    return true
  }
  if (state.random() >= equipmentLootRules.chance || state.ground.length >= equipmentLootRules.groundLimit) return false
  state.ground.push({ itemId: chooseItem(state, classId, false), x: enemy.x, y: enemy.y,
    expires: elapsed + equipmentLootRules.lifetime })
  return false
}
export function collectEquipmentLoot(state: EquipmentLoot, player: Vector, elapsed: number, onPickup: (drop: EquipmentDrop) => void) {
  for (let i = state.ground.length - 1; i >= 0; i--) {
    const drop = state.ground[i]
    if (elapsed >= drop.expires) state.ground.splice(i, 1)
    else if ((drop.x - player.x) ** 2 + (drop.y - player.y) ** 2 <= equipmentLootRules.pickupRadius ** 2) {
      state.ground.splice(i, 1)
      secure(state, drop.itemId)
      onPickup(drop)
    }
  }
}
export function validRewards(value: unknown, kills: number, oneTimeRewards: readonly EquipmentId[] = []): value is EquipmentReward[] {
  if (!Array.isArray(value) || value.length > equipmentIds.length) return false
  const seen = new Set<EquipmentId>()
  let total = 0, allowance = 0
  for (const item of value) {
    if (!item || typeof item !== 'object' || !isEquipmentId(item.itemId) || seen.has(item.itemId)
      || !Number.isSafeInteger(item.quantity) || item.quantity <= 0) return false
    seen.add(item.itemId)
    total += item.quantity
    if (oneTimeRewards.includes(item.itemId)) allowance++
    if (!Number.isSafeInteger(total)) return false
  }
  return total-allowance <= kills
}
