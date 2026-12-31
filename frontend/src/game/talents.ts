import type { ClassId } from './classes'
import { defaultActives, validActiveLoadout, activeChoices } from './activeSkills'
import type { ActiveId, ActiveLoadout } from './activeSkills'
import { specializationChoices, specializationLevel } from './specializations'
import type { SpecializationId, Modifiers } from './specializations'

type Node = { id: string; name: string; description: string; cost: number; requires?: string; bonus?: Partial<Modifiers>; unlock?: ActiveId; activePower?: {id:ActiveId;scale:number}; summonPower?:number }
type Branch = { core: SpecializationId; name: string; nodes: readonly Node[] }
function branch(core: SpecializationId, name: string, first: Omit<Node,'id'|'cost'>, second: Omit<Node,'id'|'cost'|'requires'>): Branch {
  return { core, name, nodes: [{ ...first,id:`${core}:1`,cost:1 },{ ...second,id:`${core}:2`,cost:2,requires:`${core}:1` }] }
}
export const talentBranches: Record<ClassId, readonly Branch[]> = {
  mage: [branch('pyroclast','Piromancia',{name:'Brasa viva',description:'+6% dano',bonus:{damage:1.06}},{name:'Combustão',description:'+15% dano do Selo de Cinzas',activePower:{id:'ashSeal',scale:1.15}}),
    branch('frostweaver','Criomancia',{name:'Frio protetor',description:'+8 vida',bonus:{health:8}},{name:'Cristal afiado',description:'+15% dano do Estilhaço Rúnico',activePower:{id:'runicShard',scale:1.15}}),
    branch('arcanist','Arcana',{name:'Canalização',description:'+6% cadência',bonus:{cadence:1.06}},{name:'Lança Rubra',description:'Desbloqueia Lança Rubra',unlock:'rubyLance'})],
  knight: [branch('sentinel','Defesa',{name:'Guarda firme',description:'+4 pontos percentuais de redução de dano',bonus:{armor:.04}},{name:'Vigília',description:'+14 vida',bonus:{health:14}}),
    branch('breaker','Armas pesadas',{name:'Impacto',description:'+7% dano',bonus:{damage:1.07}},{name:'Corte esmagador',description:'+15% dano do Corte de Ferro',activePower:{id:'ironSweep',scale:1.15}}),
    branch('crimsonstep','Mobilidade',{name:'Passo leve',description:'+6% movimento',bonus:{movement:1.06}},{name:'Selo de Cinzas',description:'Desbloqueia Selo de Cinzas',unlock:'ashSeal'})],
  archer: [branch('amberEye','Precisão',{name:'Mira firme',description:'+4 pontos percentuais de crítico',bonus:{crit:.04}},{name:'Disparo certeiro',description:'+8% dano',bonus:{damage:1.08}}),
    branch('veilpiercer','Perfuração',{name:'Flecha longa',description:'Flechas atravessam um alvo a mais',bonus:{pierce:1}},{name:'Estilhaço Rúnico',description:'Desbloqueia Estilhaço Rúnico',unlock:'runicShard'}),
    branch('duskScout','Mobilidade',{name:'Batedor',description:'+6% movimento',bonus:{movement:1.06}},{name:'Passo evasivo',description:'-6 ticks de recarga da esquiva',bonus:{dodgeCooldown:-6}})],
  necromancer: [branch('bonewarden','Invocações',{name:'Ossos resistentes',description:'+10 vida',bonus:{health:10}},{name:'Cortejo feroz',description:'+15% dano das sentinelas',summonPower:1.15}),
    branch('gravebinder','Maldições',{name:'Véu sombrio',description:'+8% alcance da arma',bonus:{range:1.08}},{name:'Selo de Cinzas',description:'Desbloqueia Selo de Cinzas',unlock:'ashSeal'}),
    branch('soulreaper','Energia sombria',{name:'Canal sombrio',description:'+6% dano',bonus:{damage:1.06}},{name:'Colheita',description:'+10% dano especial',bonus:{specialDamage:1.10}})],
}
export type TalentBuild = { nodes: readonly string[]; core: SpecializationId | null }
export type TalentSnapshot = TalentBuild & { level: number }
export type CharacterTalents = TalentBuild & { kit: ActiveLoadout }
export const emptyTalents = (hero: ClassId): CharacterTalents => ({nodes:[],core:null,kit:defaultActives(hero)})
export const talentNodes = (hero: ClassId) => talentBranches[hero].flatMap(b=>b.nodes)
export function spentPoints(hero: ClassId, build: TalentBuild) {
  return talentNodes(hero).filter(n=>build.nodes.includes(n.id)).reduce((sum,n)=>sum+n.cost,0)
}
export function validTalentSnapshot(hero: ClassId, value: unknown): value is TalentSnapshot {
  if (!value || typeof value !== 'object') return false
  const b=value as TalentSnapshot
  if (!Number.isInteger(b.level)||b.level<1||b.level>30||!Array.isArray(b.nodes)||b.nodes.length>6||new Set(b.nodes).size!==b.nodes.length) return false
  const nodes=talentNodes(hero)
  if (!b.nodes.every(id=>nodes.some(n=>n.id===id&&(!n.requires||b.nodes.includes(n.requires))))||spentPoints(hero,b)>b.level-1) return false
  const branches=talentBranches[hero].filter(branch=>branch.nodes.some(n=>b.nodes.includes(n.id)))
  if(branches.length>(b.level>=15?2:1)) return false
  return b.core===null||(b.level>=specializationLevel&&specializationChoices[hero].includes(b.core)&&branches.some(branch=>branch.core===b.core))
}
export function unlockedActives(hero: ClassId, build: TalentBuild) {
  return activeChoices[hero].filter(id=>defaultActives(hero).includes(id)||talentNodes(hero).some(n=>n.unlock===id&&build.nodes.includes(n.id)))
}
export function validTalentKit(hero: ClassId, build: TalentBuild, kit: unknown): kit is ActiveLoadout {
  return validActiveLoadout(hero,kit)&&kit.every(id=>unlockedActives(hero,build).includes(id))
}
export function talentBonuses(hero: ClassId, build?: TalentBuild): Partial<Modifiers> {
  const bonuses: Partial<Modifiers>={}
  if(build) for(const node of talentNodes(hero)) if(build.nodes.includes(node.id)) Object.assign(bonuses,node.bonus)
  return bonuses
}
export function talentAttacks(hero:ClassId,build?:TalentBuild) {
  const actives:Partial<Record<ActiveId,number>>={}
  let summon=1
  if(build)for(const n of talentNodes(hero))if(build.nodes.includes(n.id)){
    if(n.activePower)actives[n.activePower.id]=n.activePower.scale
    if(n.summonPower)summon*=n.summonPower
  }
  return {actives,summon}
}
