import type { ClassId } from './classes'
import type { Element } from './resonance'

// Adventure-only modifiers. Neutral defaults keep the competitive v16 rules unchanged.
export const specializationLevel = 5
export type Modifiers = {
  damage: number; cadence: number; range: number; windup: number; movement: number
  health: number; armor: number; dodgeCooldown: number; dodgeSpeed: number
  specialDamage: number; specialRange: number; pulseInterval: number; ward: boolean
  element: Element | null; reactionDamage: number; reactionRange: number
  crit: number; pierce: number; specialArc: number
}
const neutral: Readonly<Modifiers> = {
  damage: 1, cadence: 1, range: 1, windup: 1, movement: 1,
  health: 0, armor: 0, dodgeCooldown: 0, dodgeSpeed: 1,
  specialDamage: 1, specialRange: 1, pulseInterval: 1, ward: false,
  element: null, reactionDamage: 1, reactionRange: 1,
  crit: 0, pierce: 0, specialArc: 1,
}
type Definition = {
  name: string; role: string; description: string; special: string; color: string
  icon: 'ashSeal' | 'runicShard' | 'energy' | 'armor' | 'power' | 'boots' | 'crit' | 'pierce'
  modifiers: Partial<Modifiers>
}
export const specializations = {
  pyroclast: {
    name: 'Piroclasta', role: 'Fogo · Explosões', icon: 'ashSeal', color: '#ff9966',
    description: '+12% dano manual; reações de fogo +25% dano e +15% raio. Tempestade incendeia marcas, mas perde 10% de alcance.',
    special: 'Tempestade de Brasas', modifiers: { damage: 1.12, specialRange: .9, element: 'fire', reactionDamage: 1.25, reactionRange: 1.15 },
  },
  frostweaver: {
    name: 'Tecelão de Geada', role: 'Gelo · Controle de distância', icon: 'runicShard', color: '#8bdbe8',
    description: '+15% alcance manual; estilhaçamento +25% raio. Tempestade quebra marcas de gelo, com +15% alcance e −15% dano.',
    special: 'Tempestade de Geada', modifiers: { range: 1.15, specialRange: 1.15, specialDamage: .85, element: 'ice', reactionRange: 1.25 },
  },
  arcanist: {
    name: 'Lapidário Arcano', role: 'Arcano · Cadência', icon: 'energy', color: '#c6a4f1',
    description: '+20% cadência e +10% alcance manual, −10% dano por golpe. Tempestade arcana causa +15% dano.',
    special: 'Tempestade Arcana', modifiers: { cadence: 1.2, range: 1.1, damage: .9, specialDamage: 1.15 },
  },
  sentinel: {
    name: 'Guardião da Vigília', role: 'Defesa · Proteção', icon: 'armor', color: '#e2c58b',
    description: '+20 PV e +8 pontos percentuais de redução de dano, −10% dano manual. Redemoinho concede uma proteção contra o próximo golpe (não acumula).',
    special: 'Redemoinho da Vigília', modifiers: { health: 20, armor: .08, damage: .9, ward: true },
  },
  breaker: {
    name: 'Quebra-Muralhas', role: 'Armas pesadas · Impacto', icon: 'power', color: '#e68972',
    description: '+25% dano e +15% alcance manual, −20% cadência e +20% preparação. Redemoinho causa +20% dano.',
    special: 'Redemoinho Demolidor', modifiers: { damage: 1.25, range: 1.15, cadence: .8, windup: 1.2, specialDamage: 1.2 },
  },
  crimsonstep: {
    name: 'Passo Carmesim', role: 'Mobilidade · Esquiva', icon: 'boots', color: '#8fc7a4',
    description: '+15% movimento, +20% velocidade de esquiva e −0,33 s de recarga; −10% dano manual. Redemoinho tem pulsos 30% mais próximos.',
    special: 'Redemoinho Veloz', modifiers: { movement: 1.15, dodgeCooldown: -20, dodgeSpeed: 1.2, damage: .9, pulseInterval: .7 },
  },
  amberEye: {
    name: 'Olho de Âmbar', role: 'Precisão · Críticos', icon: 'crit', color: '#f2c673',
    description: '+12 p.p. de chance crítica e +10% alcance manual; −10% cadência. Salva +20% dano e abertura 25% menor.',
    special: 'Salva da Mira Áurea', modifiers: { crit: .12, range: 1.1, cadence: .9, specialDamage: 1.2, specialArc: .75 },
  },
  veilpiercer: {
    name: 'Fende-Véu', role: 'Perfuração · Fileiras', icon: 'pierce', color: '#78d5ae',
    description: 'A flecha atravessa dois alvos adicionais, mas causa −10% dano manual. Salva +20% alcance.',
    special: 'Salva da Fenda Verde', modifiers: { pierce: 2, damage: .9, specialRange: 1.2 },
  },
  duskScout: {
    name: 'Batedor do Ocaso', role: 'Mobilidade · Cadência', icon: 'boots', color: '#a6b7e1',
    description: '+18% cadência, +10% movimento e −0,25 s na recarga da esquiva; −10% dano manual. Salva 25% mais aberta.',
    special: 'Salva do Ocaso', modifiers: { cadence: 1.18, movement: 1.1, dodgeCooldown: -15, damage: .9, specialArc: 1.25 },
  },
  bonewarden: {
    name: 'Guardião do Ossário', role: 'Invocações · Quantidade', icon: 'armor', color: '#c6d9a4',
    description: 'Até seis sentinelas; ataques das criaturas −15%, dano manual −10%. Cortejo renova todo o grupo.',
    special: 'Legião do Ossário', modifiers: { damage: .9 },
  },
  soulreaper: {
    name: 'Ceifador de Almas', role: 'Sombras · Dano', icon: 'power', color: '#d1a2ea',
    description: '+40% dano das sentinelas e +15% dano manual e especial; −15% cadência.',
    special: 'Cortejo das Almas', modifiers: { damage: 1.15, cadence: .85, specialDamage: 1.15 },
  },
  gravebinder: {
    name: 'Carcereiro do Véu', role: 'Controle · Debilitação', icon: 'runicShard', color: '#83d4b1',
    description: 'Dobra a duração da lentidão em inimigos comuns, +20% raio do especial, −10% dano manual.',
    special: 'Círculo do Silêncio', modifiers: { specialRange: 1.2, damage: .9 },
  },
} as const satisfies Record<string, Definition>
export type SpecializationId = keyof typeof specializations
export const specializationChoices: Record<ClassId, readonly SpecializationId[]> = {
  mage: ['pyroclast', 'frostweaver', 'arcanist'],
  knight: ['sentinel', 'breaker', 'crimsonstep'],
  archer: ['amberEye', 'veilpiercer', 'duskScout'],
  necromancer: ['bonewarden', 'soulreaper', 'gravebinder'],
}
export const isSpecialization = (id: string): id is SpecializationId => Object.hasOwn(specializations, id)
const modifiers = Object.fromEntries(Object.entries(specializations).map(([id, data]) =>
  [id, { ...neutral, ...data.modifiers }])) as Record<SpecializationId, Readonly<Modifiers>>
export function specializationModifiers(id?: SpecializationId | null, talents?: Partial<Modifiers>): Readonly<Modifiers> {
  const base=id ? modifiers[id] : neutral
  if(!talents) return base
  return {...base,damage:base.damage*(talents.damage??1),cadence:base.cadence*(talents.cadence??1),range:base.range*(talents.range??1),
    movement:base.movement*(talents.movement??1),health:base.health+(talents.health??0),armor:base.armor+(talents.armor??0),
    crit:base.crit+(talents.crit??0),pierce:base.pierce+(talents.pierce??0),dodgeCooldown:base.dodgeCooldown+(talents.dodgeCooldown??0),
    specialDamage:base.specialDamage*(talents.specialDamage??1),specialRange:base.specialRange*(talents.specialRange??1)}
}
