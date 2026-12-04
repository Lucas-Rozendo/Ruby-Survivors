import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { GameArena } from '../components/GameArena'
import type { Session } from '../services/matches'
import { survivalConfig } from '../game/survival'
import type { MatchStatus } from '../game/combat'
import { xpForLevel } from '../game/combat'
import type { GameAudio } from '../game/audio'
import { classes, specialCost } from '../game/classes'
import { UpgradeIcon } from '../components/UpgradeIcon'
import { startingWeapon, weapons } from '../game/weapons'
import { formatTime } from './PreviewPages'

export function MatchPage({ session, player, finish, home, audio, audioControls }: {
  session: Session; player: string; finish: (status: MatchStatus) => void; home: () => void
  audio: GameAudio; audioControls: ReactNode
}) {
  const [status, setStatus] = useState<MatchStatus>({
    health: classes[session.classId].health, maxHealth: classes[session.classId].health, seconds: 0,
    ended: false, level: 1, xp: 0, xpNeeded: xpForLevel(1), kills: 0, offers: [],
    bossesDefeated: 0, boss: null, choiceSeconds: survivalConfig.choiceSeconds,
    classId: session.classId, specialCharge: 0, weapon: startingWeapon(session.classId),
    weaponRanks: { power: 0, cast: 0, range: 0, arc: 0, double: 0, pierce: 0 },
  })
  const screen = useRef<HTMLElement>(null)
  const [fullscreen, setFullscreen] = useState(false)
  const [fullscreenError, setFullscreenError] = useState('')
  useEffect(() => {
    const update = () => setFullscreen(document.fullscreenElement === screen.current)
    document.addEventListener('fullscreenchange', update)
    return () => document.removeEventListener('fullscreenchange', update)
  }, [])

  async function toggleFullscreen() {
    const arena = screen.current
    if (!arena) return
    setFullscreenError('')
    try {
      if (document.fullscreenElement === arena) await document.exitFullscreen()
      else await arena.requestFullscreen()
    } catch {
      setFullscreenError('O navegador não permitiu mudar para tela cheia.')
    }
  }

  const update = useCallback((next: MatchStatus) => {
    if (next.ended) finish(next)
    else setStatus(next)
  }, [finish])

  return (
    <section ref={screen} className="screen match-screen" aria-labelledby="match-title"
      onPointerUpCapture={() => audio.unlock()} onKeyDownCapture={event => { if (!event.repeat) audio.unlock() }}>
      <div className="screen-top">
        <h1 id="match-title">Arena</h1><span className="equipped-weapon">{weapons[status.weapon.id].name}</span>{audioControls}
        {document.fullscreenEnabled && <button type="button" className="fullscreen-toggle"
          aria-label="Tela cheia" title={fullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
          aria-pressed={fullscreen} onClick={toggleFullscreen}><span aria-hidden="true">⛶</span></button>}
        <button type="button" onClick={home}>Menu</button>
        {fullscreenError && <span className="fullscreen-feedback" role="status">{fullscreenError}</span>}
      </div>
      <div className="hud" aria-label="Indicadores da partida">
        <div><label htmlFor="life">Vida <strong>{status.health}/{status.maxHealth}</strong></label>
          <meter id="life" min={0} max={status.maxHealth} value={status.health} /></div>
        <dl className="match-time"><dt>Tempo</dt><dd>{formatTime(status.seconds)}</dd></dl>
        <div><label htmlFor="xp">XP <strong>{status.xp}/{status.xpNeeded}</strong></label>
          <meter id="xp" min={0} max={status.xpNeeded} value={status.xp} /></div>
        <dl className="match-time"><dt>Nível · Abates</dt><dd>{status.level} · {status.kills}</dd></dl>
        <div className={status.specialCharge === specialCost ? 'special-meter special-meter--ready' : 'special-meter'}>
          <label htmlFor="special-charge"><span className="special-label">
            <UpgradeIcon id={session.classId === 'knight' ? 'arc' : 'energy'} />{classes[session.classId].special}</span>
            <strong>{status.specialCharge === specialCost ? 'Pronto' : `${Math.floor(status.specialCharge)}/${specialCost}`}</strong></label>
          <meter id="special-charge" min={0} max={specialCost} value={status.specialCharge} />
        </div>
      </div>
      <GameArena session={session} player={player} onStatus={update} offers={status.offers} level={status.level}
        weapon={status.weapon} weaponRanks={status.weaponRanks}
        choiceSeconds={status.choiceSeconds} audio={audio} boss={status.boss} specialReady={status.specialCharge === specialCost} />
    </section>
  )
}
