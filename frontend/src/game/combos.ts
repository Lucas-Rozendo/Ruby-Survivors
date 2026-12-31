import type { ClassId } from './classes'
import type { ActiveId, ActiveLoadout } from './activeSkills'
import type { WeaponId } from './weapons'
import type { Enemy } from './survival'
import { isBoss } from './survival'

export const comboNames: Record<ClassId, string> = {
  mage: 'Ruptura glacial', knight: 'Fratura de ferro', archer: 'Caçada rubra', necromancer: 'Réquiem do ossuário',
}
export const comboInstructions: Record<ClassId, string> = {
  mage: 'Estilhaço → ataque principal → Selo ou Lança',
  knight: 'Esquiva na direção do alvo → Estocada → Corte de Ferro ou machado',
  archer: 'Ataque principal → Flecha Invernal ou Estilhaço → ataque principal ou Leque',
  necromancer: 'Fenda → ataque que invoca ou acerto de sentinela → Onda ou Selo',
}
// Show only routes available to the equipped kit and permanent weapon.
export function comboGuide(hero:ClassId,kit:ActiveLoadout,weapon:WeaponId){
  const has=(id:ActiveId)=>kit.includes(id)
  if(hero==='mage'){
    if(!has('runicShard'))return 'Equipe Estilhaço Rúnico para iniciar este combo'
    return `Estilhaço → ataque principal → ${has('ashSeal')?'Selo de Cinzas':'Lança Rubra'}`
  }
  if(hero==='knight'){
    if(!has('rubyThrust'))return 'Equipe Estocada Rubra para iniciar este combo'
    if(!has('ironSweep')&&weapon!=='axe')return 'Equipe Corte de Ferro ou use o machado para finalizar'
    return `Esquiva na direção do alvo → Estocada → ${has('ironSweep')?'Corte de Ferro':'golpe de machado'}`
  }
  if(hero==='archer')return `Ataque principal → ${has('frostArrow')?'Flecha Invernal':'Estilhaço Rúnico'} → ataque principal${has('emberVolley')?' ou Leque de Brasas':''}`
  if(!has('veilPierce'))return 'Equipe Fenda do Véu para iniciar este combo'
  return `Fenda → invocação ou acerto de sentinela → ${has('ossuaryWave')?'Onda do Ossuário':'Selo de Cinzas'}`
}

export type ComboTarget = { stage: 1 | 2; until: number; stepAt: number }
export type ComboCue = ActiveId | 'light' | 'heavy' | 'summon'
export function createCombos() {
  return { completed: 0, lastDodgeAt: -Infinity, lastFinishAt: -Infinity, chargeX: 0, chargeY: 0 }
}
type Combos = ReturnType<typeof createCombos>
const windowSeconds = 2.5
const vulnerabilitySeconds = 2

// Progress is confirmed on the same target, not on button presses. No RNG or extra damage pass.
export function comboHit(state: Combos, hero: ClassId, enemy: Enemy, now: number, cue: ComboCue | undefined,
  marked: boolean, summoned: boolean, castAt = now) {
  const old = enemy.combo && enemy.combo.until > now ? enemy.combo : undefined
  const resistant = isBoss(enemy.kind) || enemy.kind === 'elite'
  const vulnerable = (enemy.comboVulnerableUntil ?? 0) > now
  let scale = vulnerable ? (resistant ? 1.10 : 1.20) : 1
  let stage: 1 | 2 | undefined, finish = false
  const primary = cue === 'light' || cue === 'heavy'
  const fresh = !old || castAt >= old.stepAt
  if (hero === 'mage') {
    if (cue === 'runicShard' && !old) {
      stage = 1
      if (!resistant) enemy.comboFrozenUntil = now + .65
    } else if (old?.stage === 1 && primary && fresh && marked) stage = 2
    else if (old?.stage === 2 && (cue === 'ashSeal' || cue === 'rubyLance') && marked) finish = true
  } else if (hero === 'knight') {
    // The directional dodge is the existing charge-in; the thrust must land shortly after it.
    if (cue === 'rubyThrust' && !old && now - state.lastDodgeAt <= 1.1) stage = 2
    else if (old?.stage === 2 && (cue === 'ironSweep' || cue === 'heavy') && fresh) finish = true
  } else if (hero === 'archer') {
    if (primary && marked && !old) stage = 1
    else if (old?.stage === 1 && marked && (cue === 'frostArrow' || cue === 'runicShard')) stage = 2
    else if (old?.stage === 2 && ((primary && fresh) || cue === 'emberVolley')) finish = true
  } else {
    if (cue === 'veilPierce' && !old) stage = 1
    else if (old?.stage === 1 && ((primary && summoned && fresh) || cue === 'summon')) stage = 2
    else if (old?.stage === 2 && (cue === 'ossuaryWave' || cue === 'ashSeal')) finish = true
  }
  if (stage) {
    enemy.combo = { stage, until: now + windowSeconds, stepAt: now }
    if (stage === 2) enemy.comboVulnerableUntil = now + vulnerabilitySeconds
  }
  if (finish) {
    delete enemy.combo
    // The finisher consumes the window; its bonus never stacks with the defense break.
    delete enemy.comboVulnerableUntil
    scale = resistant ? 1.18 : 1.40
    state.completed++
    state.lastFinishAt = now
  }
  return { scale, stage, finish }
}
