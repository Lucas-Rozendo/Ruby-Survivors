import rules from '../game/rules.json'
import type { MatchStatus } from '../game/combat'
import type { Replay } from '../game/match'
import { isClassId } from '../game/classes'
import type { ClassId } from '../game/classes'

export type Session = { id: string; seed: number; classId: ClassId; replay: Replay }
type PendingResult = { session: Session; status: MatchStatus; player: string }
const pendingKey = 'ruby-survivors-pending-result'

export function readPendingResult(): PendingResult | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(pendingKey) ?? 'null')
    return saved?.session?.id && isClassId(saved.session.classId) && saved.status && typeof saved.player === 'string'
      ? saved : null
  } catch { return null }
}

export function savePendingResult(value: PendingResult | null) {
  try {
    if (value) sessionStorage.setItem(pendingKey, JSON.stringify(value))
    else sessionStorage.removeItem(pendingKey)
  } catch { /* The current screen can still retry if storage is unavailable. */ }
}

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
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), signal: AbortSignal.timeout(20000) })
  return readResponse(response)
}

async function readResponse(response: Response) {
  const payload = await response.json()
  // Recover the original receipt if its response was lost.
  if (response.status === 409 && Number.isInteger(payload.result?.score)) return payload.result
  if (!response.ok) throw Error(payload.error || 'Falha ao acessar a API.')
  if (response.status === 202) return { ...payload, retryAfter: Number(response.headers.get('Retry-After')) || 2 }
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

export async function finalize(session: Session, status: MatchStatus, onQueue: (ahead: number | null) => void): Promise<number> {
  const { health, seconds, kills, level, bossesDefeated: bosses } = status
  const path = '/' + session.id
  let answer = await post(path + '/finalizar', {
    ...session.replay, result: { classId: session.classId, health, seconds, kills, level, bosses }
  })
  const deadline = Date.now() + 120000
  while (answer.status === 'validating') {
    onQueue(Number.isInteger(answer.ahead) && answer.ahead >= 0 ? answer.ahead : null)
    if (Date.now() > deadline) throw Error('A validação está demorando. Use Recuperar pontuação.')
    const delay = Math.max(1, Math.min(5, answer.retryAfter ?? 2)) * 1000
    await new Promise(resolve => setTimeout(resolve, delay + Math.random() * 250))
    const response = await fetch('/api/partidas' + path + '/resultado', {
      signal: AbortSignal.timeout(10000), cache: 'no-store'
    })
    answer = await readResponse(response)
  }
  if (!Number.isInteger(answer.score)) throw Error('O servidor não retornou a pontuação.')
  return answer.score
}
