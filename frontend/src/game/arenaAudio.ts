import type { GameAudio } from './audio'
import type { Match } from './match'

export function soundState({ combat, survival }: Match) {
  return {
    kills: combat.kills, collected: combat.collected, rareCollected: combat.rareCollected,
    level: combat.level, specialUses: combat.specialUses, spinPulse: combat.whirlwind?.next, struck: combat.swing?.struck,
    immunity: survival.immunity, bossIndex: survival.bossIndex, bossesDefeated: combat.bossesDefeated,
    hits: combat.hitCount, criticals: combat.criticalHits, dodgeUses: survival.dodge.uses,
    lastCast: combat.lastCast, reactions: combat.resonance.activations, equipmentCollected: combat.equipmentLoot?.count ?? 0,
    activeReadyAt: combat.actives?.readyAt.slice(),
    combos: combat.combos?.completed ?? 0,
  }
}

export function playChanges(audio: Pick<GameAudio, 'play'>, before: ReturnType<typeof soundState>, { combat, survival }: Match) {
  const { kills, collected, rareCollected, level, specialUses, spinPulse, struck,
    immunity, bossIndex, bossesDefeated } = before
  const knight = combat.classId === 'knight'
  const usedSpecial = combat.specialUses > specialUses
  if (survival.dodge.uses > before.dodgeUses) audio.play('dodge')
  if (combat.actives && combat.actives.readyAt.some((at,i) => at !== before.activeReadyAt?.[i])) audio.play('attack')
  if (usedSpecial) {
    audio.play(knight ? 'whirlwind' : 'storm')
  } else if (spinPulse !== undefined && combat.whirlwind?.next !== spinPulse) audio.play('sweep')
  if (survival.health === 0) audio.play('death')
  else if (survival.immunity > immunity) audio.play('damage')
  if (survival.bossIndex > bossIndex || combat.bossesDefeated > bossesDefeated) audio.play('boss')
  if (survival.golemSound) audio.play(survival.golemSound)
  if (combat.level > level) audio.play('level')
  if (combat.collected > collected || combat.rareCollected > rareCollected || (combat.equipmentLoot?.count ?? 0) > before.equipmentCollected) audio.play('collect')
  if (combat.kills - kills >= 3) audio.play('shatter')
  else if (combat.kills > kills) audio.play('kill')
  if (combat.resonance.activations > before.reactions && combat.resonance.last) audio.play(combat.resonance.last)
  if ((combat.combos?.completed ?? 0) > before.combos) audio.play('combo')
  if (combat.criticalHits > before.criticals) audio.play('critical')
  else if (combat.hitCount > before.hits && combat.kills === kills) audio.play('impact')
  if (!usedSpecial && knight && !struck && combat.swing?.struck) audio.play('sword')
  else if (!usedSpecial && !knight && combat.lastCast !== before.lastCast) {
    audio.play('attack')
  }
  return { usedSpecial }
}
