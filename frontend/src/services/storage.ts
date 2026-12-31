import { defaultGraphics, isGraphicsLevel } from '../game/graphicsArt'
import type { GraphicsLevel } from '../game/graphicsArt'
import { isCompetitiveClassId } from '../game/classes'
import { classicGameMap, compatible, competitive } from '../game/session'
import type { CompetitiveSession } from '../game/session'
import type { MatchStatus } from '../game/matchStatus'
import { readPlayerSave, updatePlayerSave } from './playerSave'
import type { AudioSettings } from './playerSave'

type PendingResult = { session: CompetitiveSession; status: MatchStatus; player: string }
const pendingKey = 'ruby-survivors-pending-result'

export function readPendingResult(): PendingResult | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(pendingKey) ?? 'null')
    const session = saved?.session
    if (!session?.id || !compatible(session) || !classicGameMap(session) || !classicGameMap(session.game ?? session) || !saved.status || typeof saved.player !== 'string') return null
    // Pre-11.3 receipts stored the game fields directly on the session.
    const { seed, classId, replay } = session.game ?? session
    if (!isCompetitiveClassId(classId) || saved.status.classId !== classId || !replay) return null
    return { ...saved, session: { ...competitive, id: session.id, game: { seed, classId, replay } } }
  } catch { return null }
}

export function savePendingResult(value: PendingResult | null) {
  try {
    if (value && (!classicGameMap(value.session.game) || !isCompetitiveClassId(value.session.game.classId)
      || value.status.classId !== value.session.game.classId)) return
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

export function readAudioSettings(): AudioSettings {
  return readPlayerSave().data.settings.audio
}

export function saveAudioSettings(settings: AudioSettings) {
  return updatePlayerSave(data => { data.settings.audio = settings })
}

// A device-specific preference, separate from progression and replay receipts.
const graphicsKey = 'ruby-survivors.graphics'
export function readGraphicsSettings(): GraphicsLevel {
  try { const value=localStorage.getItem(graphicsKey);return isGraphicsLevel(value)?value:defaultGraphics } catch { return defaultGraphics }
}
export function saveGraphicsSettings(level:GraphicsLevel) {
  if(!isGraphicsLevel(level))return
  try { localStorage.setItem(graphicsKey,level) } catch { /* Keep the current session preference. */ }
}
