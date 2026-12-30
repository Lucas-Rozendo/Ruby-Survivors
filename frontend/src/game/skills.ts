import rules from './rules.json'
import type { Progress } from './combat'
import type { ClassId } from './classes'
import { classes } from './classes'

export const skills = rules.skills
export type SkillId = keyof typeof skills
export type SecondaryId = 'orbit' | 'runicShard' | 'ashSeal'
export type RelicId = 'rubyHeart' | 'ironSigil'
export type SkillRanks = Record<SkillId, number>
export const skillIds = Object.keys(skills) as SkillId[]
export const secondaryIds: readonly SecondaryId[] = ['orbit', 'runicShard', 'ashSeal']
export const relicIds: readonly RelicId[] = ['rubyHeart', 'ironSigil']
export const isSkill = (id: string): id is SkillId => Object.hasOwn(skills, id)
export const emptySkillRanks = (): SkillRanks => ({ runicShard: 0, ashSeal: 0, rubyHeart: 0, ironSigil: 0, specialAttunement: 0 })

type SkillBuild = { ranks: Readonly<{ orbit: number }>; skillRanks: Readonly<SkillRanks>; actives?: {slots:readonly string[]} }
export function skillRank(build: SkillBuild, id: SecondaryId | SkillId) {
  return id === 'orbit' ? build.ranks.orbit : build.skillRanks[id]
}
export const secondarySlots = (build: SkillBuild) => secondaryIds.filter(id => skillRank(build, id) > 0 && (id === 'orbit' || !build.actives?.slots.includes(id)))
export const relicSlot = (build: SkillBuild) => relicIds.find(id => skillRank(build, id) > 0)
export function canAcquireOrbit(build: SkillBuild) {
  return build.ranks.orbit > 0 || secondarySlots(build).length < rules.skillSlots.secondary
}
export function canAcquireSkill(build: SkillBuild, id: SkillId) {
  const rank = build.skillRanks[id]
  const rule = skills[id]
  if (rank >= rule.max) return false
  if (rule.slot === 'secondary') return build.actives?.slots.some(active => active === id) || rank > 0 || secondarySlots(build).length < rules.skillSlots.secondary
  if (rule.slot === 'relic') return rank > 0 || relicIds.filter(key => build.skillRanks[key] > 0).length < rules.skillSlots.relic
  return true
}

export const specialDamageScale = (ranks: Readonly<SkillRanks>) => 1 + ranks.specialAttunement * skills.specialAttunement.bonus
export const relicArmor = (ranks: Readonly<SkillRanks>) => ranks.ironSigil * skills.ironSigil.bonus
export const relicHealthBonus = (id: ClassId) => Math.round(classes[id].health * skills.rubyHeart.bonus)

export function automaticStats(id: 'runicShard' | 'ashSeal', rank: number, classId: ClassId, powerRank: number) {
  const rule = skills[id]
  const extra = Math.max(0, rank - 1)
  return { range: rule.range + extra * rule.rangeBonus, interval: rule.intervalTicks / rules.hz,
    damage: classes[classId].damage * (1 + powerRank * rules.upgrades.power.bonus) * (rule.damageScale + extra * rule.damageBonus) }
}

// Each automatic skill owns a timer. With no valid target it stays ready rather than wasting a cast.
export function automaticReady(combat: Progress, id: 'runicShard' | 'ashSeal', elapsed: number) {
  return !combat.actives?.slots.includes(id) && combat.skillRanks[id] > 0 && elapsed + 1e-8 >= combat.skillReadyAt[id]
}
