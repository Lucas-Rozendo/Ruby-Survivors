import { isClassId } from '../game/classes'
import { compatible, competitive } from '../game/session'
import type { CompetitiveSession } from '../game/session'
import type { MatchStatus } from '../game/matchStatus'

type PendingResult = { session: CompetitiveSession; status: MatchStatus; player: string }
const pendingKey = 'ruby-survivors-pending-result'

export function readPendingResult(): PendingResult | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(pendingKey) ?? 'null')
    const session = saved?.session
    if (!session?.id || !compatible(session) || !saved.status || typeof saved.player !== 'string') return null
    // Pre-11.3 receipts stored the game fields directly on the session.
    const { seed, classId, replay } = session.game ?? session
    if (!isClassId(classId) || saved.status.classId !== classId || !replay) return null
    return { ...saved, session: { ...competitive, id: session.id, game: { seed, classId, replay } } }
  } catch { return null }
}

export function savePendingResult(value: PendingResult | null) {
  try {
    if (value) sessionStorage.setItem(pendingKey, JSON.stringify(value))
    else sessionStorage.removeItem(pendingKey)
  } catch { /* The current screen can still retry if storage is unavailable. */ }
}

export function playerToken() {
  const stored = localStorage.getItem('ruby-survivors-player-token')
  if (stored) return stored
  const token = Array.from(crypto.getRandomValues(new Uint8Array(16)),
    byte => byte.toString(16).padStart(2, '0')).join('')
  localStorage.setItem('ruby-survivors-player-token', token)
  return token
}

const storageKey = 'ruby-survivors.audio'

export function readAudioSettings(): { volume: number; muted: boolean } {
  try {
    const settings = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    if (settings && Number.isFinite(settings.volume) && typeof settings.muted === 'boolean')
      return { volume: Math.max(0, Math.min(100, settings.volume)), muted: settings.muted }
  } catch {
    // Storage may be unavailable in private or embedded sessions.
  }
  return { volume: 50, muted: false }
}

export function saveAudioSettings(settings: ReturnType<typeof readAudioSettings>) {
  try { localStorage.setItem(storageKey, JSON.stringify(settings)) } catch { /* Keep the in-memory setting. */ }
}
