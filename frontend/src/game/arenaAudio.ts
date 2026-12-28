import type { GameAudio } from './audio'
import type { Match } from './match'

export function soundState({ combat, survival }: Match) {
  return {
    cooldown: combat.cooldown, kills: combat.kills, collected: combat.collected, rareCollected: combat.rareCollected,
    level: combat.level, specialUses: combat.specialUses, spinPulse: combat.whirlwind?.next, struck: combat.swing?.struck,
    immunity: survival.immunity, bossIndex: survival.bossIndex, bossesDefeated: combat.bossesDefeated,
  }
}

export function playChanges(audio: Pick<GameAudio, 'play'>, before: ReturnType<typeof soundState>, { combat, survival }: Match) {
  const { cooldown, kills, collected, rareCollected, level, specialUses, spinPulse, struck,
    immunity, bossIndex, bossesDefeated } = before
  const knight = combat.classId === 'knight'
  let cast = false
  const usedSpecial = combat.specialUses > specialUses
  if (usedSpecial) {
    audio.play(knight ? 'whirlwind' : 'storm')
  } else if (spinPulse !== undefined && combat.whirlwind?.next !== spinPulse) audio.play('sweep')
  if (survival.health === 0) audio.play('death')
  else if (survival.immunity > immunity) audio.play('damage')
  if (survival.bossIndex > bossIndex || combat.bossesDefeated > bossesDefeated) audio.play('boss')
  if (survival.golemSound) audio.play(survival.golemSound)
  if (combat.level > level) audio.play('level')
  if (combat.collected > collected || combat.rareCollected > rareCollected) audio.play('collect')
  if (combat.kills - kills >= 3) audio.play('shatter')
  else if (combat.kills > kills) audio.play('kill')
  if (!usedSpecial && knight && !struck && combat.swing?.struck) audio.play('sword')
  else if (!usedSpecial && !knight && combat.cooldown > cooldown) {
    cast = true
    audio.play('attack')
  }
  return { usedSpecial, cast }
}
