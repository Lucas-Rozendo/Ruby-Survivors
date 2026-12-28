import rules from './rules.json'

export const classes = rules.classes
export type ClassId = keyof typeof classes
export const specialCost = rules.combat.specialCost

export const isClassId = (value: unknown): value is ClassId =>
  typeof value === 'string' && Object.hasOwn(classes, value)
