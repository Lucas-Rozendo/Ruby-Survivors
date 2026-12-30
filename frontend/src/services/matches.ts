import rules from '../game/rules.json'
import type { MatchStatus } from '../game/matchStatus'
import { classicGameMap, compatible, competitive, gameSetup } from '../game/session'
import type { CompetitiveSession } from '../game/session'
import { isCompetitiveClassId } from '../game/classes'
import type { ClassId } from '../game/classes'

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

export async function openMatch(player: string, classId: ClassId, token: string): Promise<CompetitiveSession> {
  if (!isCompetitiveClassId(classId)) throw Error('Esta classe está disponível somente na aventura.')
  const session = await post('', { ...competitive, player, token, classId })
  if (!compatible(session) || comparableRules(session.config) !== localRules) throw Error('Recarregue para atualizar as regras.')
  if (!isCompetitiveClassId(session.classId) || session.classId !== classId) throw Error('Classe da partida inválida.')
  return { ...competitive, id: session.id, game: gameSetup(session.seed, session.classId) }
}

export async function finalize(session: CompetitiveSession, status: MatchStatus, onQueue: (ahead: number | null) => void): Promise<number> {
  if (session.mode !== 'competitive' || !session.id || !compatible(session)
    || !classicGameMap(session.game) || !isCompetitiveClassId(session.game.classId) || status.classId !== session.game.classId) throw Error('Sessão incompatível.')
  const { health, seconds, kills, level, bossesDefeated: bosses } = status
  const { mapId: _mapId, ...replay } = session.game.replay
  const path = '/' + session.id
  let answer = await post(path + '/finalizar', {
    ...replay, ...competitive, result: { classId: session.game.classId, health, seconds, kills, level, bosses }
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
