import type { ClassId } from './classes'

type ActiveRule = { name: string; description: string; cooldown: number; range: number; width: number; power: number;
  shape: 'line' | 'arc' | 'pulse'; element: 'ice' | 'fire' | 'physical'; icon: 'runicShard' | 'ashSeal' | 'arc' | 'pierce' | 'energy' | 'orbit' }
export const activeSkills = {
  runicShard: { name: 'Estilhaço Rúnico', description: 'Raio de gelo estreito que detona marcas.', cooldown: 5, range: 145, width: 8, power: 1.2, shape: 'line', element: 'ice', icon: 'runicShard' },
  ashSeal: { name: 'Selo de Cinzas', description: 'Pulso de fogo adiante da mira.', cooldown: 8, range: 72, width: 50, power: 1.45, shape: 'pulse', element: 'fire', icon: 'ashSeal' },
  rubyLance: { name: 'Lança Rubra', description: 'Feixe concentrado de impacto a longa distância.', cooldown: 6, range: 220, width: 10, power: 1.5, shape: 'line', element: 'physical', icon: 'energy' },
  ironSweep: { name: 'Corte de Ferro', description: 'Varredura física ampla à frente.', cooldown: 6, range: 90, width: 140, power: 1.6, shape: 'arc', element: 'physical', icon: 'arc' },
  rubyThrust: { name: 'Estocada Rubra', description: 'Golpe estreito de longa distância.', cooldown: 5, range: 145, width: 12, power: 1.7, shape: 'line', element: 'physical', icon: 'pierce' },
  frostArrow: { name: 'Flecha Invernal', description: 'Disparo de gelo que atravessa uma fileira.', cooldown: 5, range: 245, width: 7, power: 1.35, shape: 'line', element: 'ice', icon: 'runicShard' },
  emberVolley: { name: 'Leque de Brasas', description: 'Salva de fogo em cone diante do arqueiro.', cooldown: 7, range: 160, width: 48, power: 1.15, shape: 'arc', element: 'fire', icon: 'arc' },
  ossuaryWave: { name: 'Onda do Ossuário', description: 'Pulso físico próximo para abrir espaço.', cooldown: 6, range: 0, width: 88, power: 1.4, shape: 'pulse', element: 'physical', icon: 'orbit' },
  veilPierce: { name: 'Fenda do Véu', description: 'Estilhaço espectral de gelo que corta a horda.', cooldown: 7, range: 175, width: 15, power: 1.35, shape: 'line', element: 'ice', icon: 'pierce' },
} as const satisfies Record<string, ActiveRule>
export type ActiveId = keyof typeof activeSkills
export type ActiveLoadout = readonly [ActiveId, ActiveId]
export const activeChoices: Record<ClassId, readonly ActiveId[]> = {
  mage: ['runicShard', 'ashSeal', 'rubyLance'], knight: ['ironSweep', 'rubyThrust', 'ashSeal'],
  archer: ['frostArrow', 'emberVolley', 'runicShard'], necromancer: ['ossuaryWave', 'veilPierce', 'ashSeal'],
}
export function validActiveLoadout(classId: ClassId, value: unknown): value is ActiveLoadout {
  return Array.isArray(value) && value.length === 2 && value[0] !== value[1]
    && value.every(id => activeChoices[classId].includes(id))
}
export function defaultActives(classId: ClassId): ActiveLoadout {
  return [activeChoices[classId][0], activeChoices[classId][1]]
}
export function selectActiveSlot(kit:ActiveLoadout,slot:0|1,id:ActiveId):ActiveLoadout {
  if(kit[slot]===id)return kit
  if(kit[1-slot]===id)return [kit[1],kit[0]]
  return slot===0?[id,kit[1]]:[kit[0],id]
}
export function createActives(classId: ClassId, loadout?: ActiveLoadout) {
  if (!loadout) return undefined
  if (!validActiveLoadout(classId, loadout)) throw Error('Invalid active loadout')
  return { slots: Object.freeze([...loadout]) as ActiveLoadout, readyAt: [0, 0] as [number, number] }
}
export function activeRemaining(state: NonNullable<ReturnType<typeof createActives>>, slot: 0 | 1, elapsed: number) {
  return Math.max(0, Math.ceil((state.readyAt[slot] - elapsed - 1e-8) * 10) / 10)
}
