import rules from '../game/rules.json'
import type { MatchStatus } from '../game/combat'
import type { Replay } from '../game/match'

export type Session = { id: string; seed: number; replay: Replay }

function playerToken() {
  const stored = localStorage.getItem('ruby-survivors-player-token')
  if (stored) return stored
  const token = crypto.randomUUID().replaceAll('-', '')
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

export async function openMatch(player: string): Promise<Session> {
  const session = await post('', { player, token: playerToken() })
  if (JSON.stringify(session.config) !== JSON.stringify(rules)) throw Error('Recarregue para atualizar as regras.')
  return { id: session.id, seed: session.seed, replay: { ticks: 0, commands: [], choices: [] } }
}

export async function finalize(session: Session, status: MatchStatus): Promise<number> {
  const { health, seconds, kills, level, bossesDefeated: bosses } = status
  const answer = await post('/' + session.id + '/finalizar', {
    ...session.replay, result: { health, seconds, kills, level, bosses }
  })
  return answer.score
}
