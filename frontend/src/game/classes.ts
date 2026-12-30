import rules from './rules.json'
import { archerRule } from './archerRules'

import { necromancerRule } from './necromancerRules'
export const classes = { ...rules.classes, archer: archerRule, necromancer: necromancerRule }
export type ClassId = keyof typeof classes
export type CompetitiveClassId = keyof typeof rules.classes
export const specialCost = rules.combat.specialCost

export const isClassId = (value: unknown): value is ClassId =>
  typeof value === 'string' && Object.hasOwn(classes, value)
export const isCompetitiveClassId = (value: unknown): value is CompetitiveClassId =>
  typeof value === 'string' && Object.hasOwn(rules.classes, value)
