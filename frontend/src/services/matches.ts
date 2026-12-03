import rules from '../game/rules.json'
import type { MatchStatus } from '../game/combat'
import type { Replay } from '../game/match'
import { isClassId } from '../game/classes'
import type { ClassId } from '../game/classes'

export type Session = { id: string; seed: number; classId: ClassId; replay: Replay }

function playerToken() {
  const stored = localStorage.getItem('ruby-survivors-player-token')
  if (stored) return stored
  const token = Array.from(crypto.getRandomValues(new Uint8Array(16)),
    byte => byte.toString(16).padStart(2, '0')).join('')
  localStorage.setItem('ruby-survivors-player-token', token)
  return token
}

async function post(path: string, data: unknown) {
  const response = await fetch('/api/partidas' + path, { method: 'POST',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
  const payload = await response.json()
  // Recover the original receipt if its response was lost.
  if (response.status === 409 && Number.isInteger(payload.result?.score)) return payload.result
  if (!response.ok) throw Error(payload.error || 'Falha ao acessar a API.')
  return payload
}

function comparableRules(config: unknown) {
  return JSON.stringify(config, (key, value: unknown) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return value
    // Upgrade draws rely on the insertion order of these two tables.
    const entries = Object.entries(value)
    return Object.fromEntries(key === 'upgrades' || key === 'reserves'
      ? entries : entries.sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0))
  })
}

const localRules = comparableRules(rules)

export async function openMatch(player: string, classId: ClassId): Promise<Session> {
  const session = await post('', { player, token: playerToken(), classId })
  if (comparableRules(session.config) !== localRules) throw Error('Recarregue para atualizar as regras.')
  if (!isClassId(session.classId) || session.classId !== classId) throw Error('Classe da partida inválida.')
  return { id: session.id, seed: session.seed, classId: session.classId, replay: { ticks: 0, commands: [], choices: [] } }
}

export async function finalize(session: Session, status: MatchStatus): Promise<number> {
  const { health, seconds, kills, level, bossesDefeated: bosses } = status
  const answer = await post('/' + session.id + '/finalizar', {
    ...session.replay, result: { classId: session.classId, health, seconds, kills, level, bosses }
  })
  return answer.score
}
