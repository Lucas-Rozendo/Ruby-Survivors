import rules from './rules.json'
import { specialCost } from './classes'
import type { Progress } from './combat'
import { effect } from './effects'
import type { Vector } from './movement'
import { regeneration, upgrades } from './progression'
import { buffActive, crystalRules, rareDrops, rollRareCrystal } from './rareDrops'
import { isBoss } from './survival'
import type { Enemy, Survival } from './survival'
import { collectEquipmentLoot, rollEquipmentLoot } from './equipmentLoot'
import { eliteCrystal } from './enemyTactics'

const progression = rules.progression
const crystalLimit = 250

export function heal(combat: Progress, survival: Survival, amount: number) {
  combat.healing += amount
  const gained = Math.floor(combat.healing + 1e-9)
  survival.health = Math.min(combat.maxHealth, survival.health + gained)
  combat.healing = survival.health === combat.maxHealth ? 0 : Math.max(0, combat.healing - gained)
}

export function dropLoot(combat: Progress, survival: Survival, enemy: Enemy) {
  if(enemy.tactics?.role==='thrall')return
  const boss = isBoss(enemy.kind)
  if (boss || enemy.kind === 'elite' || combat.dropRandom() < progression.commonDropChance) {
    if (combat.crystals.length >= crystalLimit) combat.crystals.shift()
    const xp = progression.xpByKind[enemy.kind] * (combat.hybrid&&(boss||enemy.kind==='elite')?2:1)
    combat.crystals.push({ x: enemy.x, y: enemy.y, xp })
  }
  const drop = progression.healthDrop
  if (!boss && combat.healthDropRandom() < drop.chance && combat.healthDrops.length < drop.limit)
    combat.healthDrops.push({ x: enemy.x, y: enemy.y, expires: survival.elapsed + drop.lifetime })
  if (!boss) {
    const guaranteed=eliteCrystal(enemy)
    const kind = guaranteed ?? rollRareCrystal(combat.rareDropRandom())
    if(guaranteed&&combat.rareDrops.length>=rareDrops.limit)combat.rareDrops.shift()
    if (kind && combat.rareDrops.length < rareDrops.limit) {
      combat.rareDrops.push({ kind, x: enemy.x, y: enemy.y, expires: survival.elapsed + rareDrops.lifetime })
    }
  }
  if (combat.equipmentLoot && rollEquipmentLoot(combat.equipmentLoot, combat.classId, enemy, survival.elapsed))
    effect(combat, enemy, 'collect', .45)
}

export function collectLoot(combat: Progress, survival: Survival, player: Vector, dt: number) {
  const { ranks, crystals } = combat
  const { elapsed } = survival
  if (combat.equipmentLoot) collectEquipmentLoot(combat.equipmentLoot, player, elapsed,
    drop => effect(combat, drop, 'collect', .45))
  const magnetRange = 48 * (1 + ranks.magnet * upgrades.magnet.bonus)
  for (let i = crystals.length - 1; i >= 0; i--) {
    const crystal = crystals[i]
    const dx = player.x - crystal.x
    const dy = player.y - crystal.y
    if (Math.abs(dx) > magnetRange || Math.abs(dy) > magnetRange) continue
    const distance = Math.hypot(dx, dy)
    if (distance <= 13) {
      combat.xp += crystal.xp
      combat.collected++
      effect(combat, crystal, 'collect', 0.25)
      crystals.splice(i, 1)
    } else if (distance <= magnetRange) {
      const pull = Math.min(1, 245 * dt / distance)
      crystal.x += dx * pull
      crystal.y += dy * pull
    }
  }

  if (ranks.regen > 0) heal(combat, survival, regeneration(combat.maxHealth, ranks.regen) * dt)

  for (let i = combat.healthDrops.length - 1; i >= 0; i--) {
    const drop = combat.healthDrops[i]
    if (elapsed >= drop.expires) {
      combat.healthDrops.splice(i, 1)
    } else if (survival.health < combat.maxHealth && (drop.x - player.x) ** 2 + (drop.y - player.y) ** 2 <= 16 ** 2) {
      heal(combat, survival, Math.round(combat.maxHealth * progression.healthDrop.healFraction))
      effect(combat, drop, 'collect', 0.35)
      combat.healthDrops.splice(i, 1)
    }
  }

  for (let i = combat.rareDrops.length - 1; i >= 0; i--) {
    const drop = combat.rareDrops[i]
    if (!buffActive(drop.expires, elapsed)) {
      combat.rareDrops.splice(i, 1)
      continue
    }
    if ((drop.x - player.x) ** 2 + (drop.y - player.y) ** 2 > 16 ** 2) continue
    if (drop.kind === 'energy') {
      if (combat.specialCharge === specialCost) continue
      combat.specialCharge = Math.min(specialCost, combat.specialCharge + specialCost * crystalRules.energy.bonus)
    } else {
      survival.buffs[drop.kind] = elapsed + crystalRules[drop.kind].duration
    }
    combat.rareCollected++
    effect(combat, drop, 'collect', 0.45, { crystal: drop.kind })
    combat.rareDrops.splice(i, 1)
  }
}
