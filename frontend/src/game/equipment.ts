import type { ClassId } from './classes'
import rules from './rules.json'

export const equipmentSlots = ['weapon', 'armor', 'boots', 'ring1', 'ring2', 'amulet', 'relic'] as const
export type EquipmentSlot = typeof equipmentSlots[number]
export const slotNames: Record<EquipmentSlot, string> = {
  weapon: 'Arma', armor: 'Armadura', boots: 'Botas', ring1: 'Anel I', ring2: 'Anel II',
  amulet: 'Amuleto', relic: 'Relíquia permanente',
}
export const rarities = { common: 'Comum', uncommon: 'Incomum', rare: 'Rara', epic: 'Épica', legendary: 'Lendária' } as const
export type ItemSlot = Exclude<EquipmentSlot, 'ring1' | 'ring2'> | 'ring'
export type Rarity = keyof typeof rarities
export type Attributes = {
  damage: number; health: number; armor: number; speed: number; crit: number; cadence: number
}
export const echoDodge = { radius: 80, targets: 3, extraCooldownTicks: 30 } as const
type Item = {
  name: string; slot: ItemSlot; rarity: keyof typeof rarities; classId?: ClassId
  attributes: Partial<Attributes>; effect?: 'echoDodge'
}
// Fixed catalog. IDs are stable across save versions.
export const equipmentCatalog = {
  'cinder-rod': { name: 'Cajado do Veio Morto', slot: 'weapon', rarity: 'common', classId: 'mage', attributes: { damage: .08 } },
  'oath-blade': { name: 'Lâmina do Juramento Partido', slot: 'weapon', rarity: 'uncommon', classId: 'knight', attributes: { damage: .10 } },
  'slate-mail': { name: 'Couraça de Ardósia', slot: 'armor', rarity: 'uncommon', attributes: { health: 10, armor: .04 } },
  'nightstep': { name: 'Botas do Passo Velado', slot: 'boots', rarity: 'rare', attributes: { speed: .08 } },
  'ember-band': { name: 'Aro da Brasa', slot: 'ring', rarity: 'common', attributes: { damage: .06 } },
  'pale-eye': { name: 'Anel do Olho Pálido', slot: 'ring', rarity: 'rare', attributes: { crit: .04 } },
  'hollow-bell': { name: 'Sino do Limiar', slot: 'amulet', rarity: 'epic', attributes: { cadence: .12, speed: -.04 } },
  'crimson-anchor': { name: 'Âncora da Fenda Rubra', slot: 'relic', rarity: 'legendary', attributes: {}, effect: 'echoDodge' },
  'violet-spire': { name: 'Cetro da Vigília', slot: 'weapon', rarity: 'rare', classId: 'mage', attributes: { damage: .12, cadence: .06 } },
  'crypt-edge': { name: 'Fio do Túmulo', slot: 'weapon', rarity: 'rare', classId: 'knight', attributes: { damage: .16 } },
  'husk-coat': { name: 'Manto da Casca Oca', slot: 'armor', rarity: 'common', attributes: { health: 16 } },
  'ash-treads': { name: 'Botas da Cinza Fria', slot: 'boots', rarity: 'uncommon', attributes: { speed: .05, armor: .02 } },
  'garnet-loop': { name: 'Anel do Granizo Rubro', slot: 'ring', rarity: 'epic', attributes: { crit: .06, damage: .04 } },
  'iron-pendant': { name: 'Pingente da Última Hora', slot: 'amulet', rarity: 'rare', attributes: { health: 8, cadence: .08 } },
  'veil-bow': { name: 'Arco da Folha Oca', slot: 'weapon', rarity: 'rare', classId: 'archer', attributes: { crit: .06, damage: .1 } },
  'ossuary-crook': { name: 'Vara do Limiar Cinzento', slot: 'weapon', rarity: 'rare', classId: 'necromancer', attributes: { damage: .12, cadence: .05 } },
  'heartseed': { name: 'Semente do Âmago', slot: 'relic', rarity: 'legendary', attributes: { speed: .08, armor: .05, cadence: -.04 } },
  'abyssal-fang': { name: 'Presa Abissal', slot: 'relic', rarity: 'legendary', attributes: { damage: .12, crit: .04, speed: -.06 } },
  'crimson-seal': { name: 'Selo da Liturgia Rubra', slot: 'relic', rarity: 'legendary', attributes: { cadence: .14, health: 12, armor: -.03 } },
} satisfies Record<string, Item>
export type EquipmentId = keyof typeof equipmentCatalog
export const equipmentIds = Object.keys(equipmentCatalog) as EquipmentId[]
// Preserve the 15.1 grant for old/new saves. The new pieces are loot-only.
export const starterIds = ['cinder-rod', 'oath-blade', 'slate-mail', 'nightstep', 'ember-band',
  'pale-eye', 'hollow-bell', 'crimson-anchor'] as const satisfies readonly EquipmentId[]
export const rarityOrder = Object.keys(rarities) as Rarity[]
export const categoryNames: Record<ItemSlot, string> = {
  weapon: 'Armas', armor: 'Armaduras', boots: 'Botas', ring: 'Anéis', amulet: 'Amuletos', relic: 'Relíquias',
}
export const slotCategory = (slot: EquipmentSlot): ItemSlot => slot === 'ring1' || slot === 'ring2' ? 'ring' : slot
export type EquipmentLoadout = Record<EquipmentSlot, EquipmentId | null>
export type EquipmentInventory = { itemId: string; quantity: number }[]
export const emptyEquipment = (): EquipmentLoadout => ({
  weapon: null, armor: null, boots: null, ring1: null, ring2: null, amulet: null, relic: null,
})
export const equipmentItem = (id: EquipmentId): Item => equipmentCatalog[id]
export const isEquipmentId = (id: unknown): id is EquipmentId => typeof id === 'string' && Object.hasOwn(equipmentCatalog, id)
export function fitsSlot(id: EquipmentId, slot: EquipmentSlot, classId: ClassId) {
  const item = equipmentItem(id)
  return item.slot === slotCategory(slot)
    && (!item.classId || item.classId === classId)
}
export function validEquipment(value: unknown, classId: ClassId, inventory?: EquipmentInventory): value is EquipmentLoadout {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length !== equipmentSlots.length) return false
  const data = value as Record<string, unknown>
  const seen = new Set<EquipmentId>()
  for (const slot of equipmentSlots) {
    if (!Object.hasOwn(data, slot)) return false
    const id = data[slot]
    if (id === null) continue
    if (!isEquipmentId(id) || seen.has(id) || !fitsSlot(id, slot, classId)
      || (inventory && !inventory.some(i => i.itemId === id && i.quantity > 0))) return false
    seen.add(id)
  }
  return true
}
export function starterInventory(inventory: EquipmentInventory = []): EquipmentInventory {
  return [...inventory, ...starterIds.filter(id => !inventory.some(i => i.itemId === id))
    .map(itemId => ({ itemId, quantity: 1 }))]
}

const attributeLabels: Record<keyof Attributes, string> = {
  damage: 'Dano manual', health: 'PV máximos', armor: 'Redução de dano', speed: 'Movimento',
  crit: 'Chance crítica', cadence: 'Cadência manual',
}
export function compareEquipment(current: EquipmentId | null, candidate: EquipmentId | null) {
  const before = current ? equipmentItem(current).attributes : {}
  const after = candidate ? equipmentItem(candidate).attributes : {}
  return (Object.keys(attributeLabels) as (keyof Attributes)[]).flatMap(key => {
    const a = before[key] ?? 0, b = after[key] ?? 0
    if (!a && !b) return []
    const scale = key === 'health' ? 1 : 100
    const unit = key === 'health' ? ' PV' : key === 'crit' || key === 'armor' ? ' p.p.' : '%'
    return [{ key, label: attributeLabels[key], before: Math.round(a * scale), after: Math.round(b * scale),
      delta: Math.round((b - a) * scale), unit }]
  })
}

export function equipmentBonuses(loadout: Readonly<EquipmentLoadout>) {
  const attributes: Attributes = { damage: 0, health: 0, armor: 0, speed: 0, crit: 0, cadence: 0 }
  let dodgeEcho = false
  for (const slot of equipmentSlots) {
    const id = loadout[slot]
    if (!id) continue
    const item = equipmentItem(id)
    for (const key of Object.keys(attributes) as (keyof Attributes)[]) attributes[key] += item.attributes[key] ?? 0
    if (item.effect === 'echoDodge') dodgeEcho = true
  }
  return { ...attributes, dodgeEcho }
}
export type EquipmentBonuses = ReturnType<typeof equipmentBonuses>
export function equipmentSnapshot(classId: ClassId, loadout?: Readonly<EquipmentLoadout>) {
  const slots = Object.freeze(loadout && validEquipment(loadout, classId) ? { ...loadout } : emptyEquipment())
  return { slots, bonuses: Object.freeze(equipmentBonuses(slots)) }
}

export function itemDetails(id: EquipmentId) {
  const { attributes: a, effect } = equipmentItem(id)
  const pct = (n: number) => (n > 0 ? '+' : '') + Math.round(n * 100)
  const details: string[] = []
  if (a.damage) details.push(pct(a.damage) + '% de dano da arma manual')
  if (a.health) details.push('+' + a.health + ' PV máximos')
  if (a.armor) details.push(pct(a.armor) + ' p.p. de redução de dano')
  if (a.speed) details.push(pct(a.speed) + '% de velocidade de movimento')
  if (a.crit) details.push(pct(a.crit) + ' p.p. de chance crítica')
  if (a.cadence) details.push(pct(a.cadence) + '% de cadência da arma manual')
  if (effect === 'echoDodge') details.push(
    `Ao iniciar uma esquiva, marca até ${echoDodge.targets} alvos próximos (${echoDodge.radius} px) com rubi. Recarga +${(echoDodge.extraCooldownTicks / rules.hz).toLocaleString('pt-BR')} s. Não causa dano por si só.`)
  return details
}
