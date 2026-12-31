import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { GameArena } from '../components/GameArena'
import type { GameSetup, Session } from '../game/session'
import { createMatch } from '../game/match'
import type { MatchStatus } from '../game/matchStatus'
import { matchStatus } from '../game/matchStatus'
import type { GameAudio } from '../game/audio'
import { classes, specialCost } from '../game/classes'
import { UpgradeIcon } from '../components/UpgradeIcon'
import { weapons } from '../game/weapons'
import { formatTime } from '../formatTime'
import { ActiveBuffs } from '../components/ActiveBuffs'
import { PauseInventory } from '../components/PauseInventory'
import { getMap } from '../game/maps'
import { specializations } from '../game/specializations'

export function MatchPage({ game, mode, player, finish, home, audio, audioControls }: {
  game: GameSetup; mode: Session['mode']; player: string; finish: (status: MatchStatus) => void; home: () => void
  audio: GameAudio; audioControls: ReactNode
}) {
  const [status, setStatus] = useState<MatchStatus>(() => {
    const { combat, survival } = createMatch(game.seed, game.classId, game.equipment, mode === 'adventure', mode === 'adventure', game.mapId, false,false,false,mode === 'adventure',game.activeLoadout,Boolean(game.activeLoadout),game.talents,game.weaponPlan,game.replay.refinementVersion===1)
    return matchStatus(combat, survival)
  })
  const screen = useRef<HTMLElement>(null)
  const pauseDialog = useRef<HTMLDialogElement>(null)
  const [pauseMenu, setPauseMenu] = useState<'inventory' | 'exit' | null>(null)
  const choosing = status.offers.length > 0
  const specialReady=status.specialCharge===specialCost&&(status.specialCooldown??0)===0

  useEffect(() => {
    function escape(event: globalThis.KeyboardEvent) {
      if (event.key !== 'Escape' || event.repeat || pauseMenu || choosing || event.defaultPrevented) return
      event.preventDefault()
      setPauseMenu('inventory')
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [pauseMenu, choosing])

  useLayoutEffect(() => {
    const dialog = pauseDialog.current
    if (!dialog) return
    if (pauseMenu) {
      if (!dialog.open) dialog.showModal()
      dialog.querySelector<HTMLButtonElement>('[data-default]')?.focus()
    } else if (dialog.open) dialog.close()
  }, [pauseMenu])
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
        <h1 id="match-title">{mode === 'adventure' ? 'Aventura offline' : 'Arena competitiva'}{mode === 'adventure' && <small className="match-map">{getMap(game.mapId).name}</small>}</h1><span className="equipped-weapon">{weapons[status.weapon.id].name}</span>{audioControls}
        {document.fullscreenEnabled && <button type="button" className="fullscreen-toggle"
          aria-label="Tela cheia" title={fullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
          aria-pressed={fullscreen} onClick={toggleFullscreen}><span aria-hidden="true">⛶</span></button>}
        <button type="button" className="pause-trigger" disabled={choosing} onClick={() => setPauseMenu('inventory')}>Pausar</button>
        {fullscreenError && <span className="fullscreen-feedback" role="status">{fullscreenError}</span>}
      </div>
      <div className={game.activeLoadout ? "hud hud--active" : "hud"} aria-label="Indicadores da partida">
        <div className="hud-resource hud-life"><label htmlFor="life"><span className="resource-label"><UpgradeIcon id="vitality" />Vida</span> <strong>{status.health}/{status.maxHealth}</strong></label>
          <meter id="life" min={0} max={status.maxHealth} value={status.health} /></div>
        <dl className="match-time hud-clock"><dt>Tempo</dt><dd>{formatTime(status.seconds)}</dd></dl>
        <div className="hud-resource hud-xp"><label htmlFor="xp"><span className="resource-label"><UpgradeIcon id="orbit" />{status.hybrid?'Ímpeto':'XP'}</span> <strong>{status.hybrid?.offers===5?'Máximo':`${status.xp}/${status.xpNeeded}`}</strong></label>
          <meter id="xp" min={0} max={status.xpNeeded} value={status.hybrid?.offers===5?status.xpNeeded:Math.min(status.xp,status.xpNeeded)} />
          {status.hybrid&&<small className="hud-impetus"><span>{status.hybrid.offers}/5<span className="hud-long"> melhorias</span></span>{status.hybrid.offers<5&&status.hybrid.secondsToNext>0&&<span> · {status.hybrid.secondsToNext}s</span>}</small>}</div>
        <dl className="match-time hud-count"><dt>{status.hybrid?'Expedição':'Nível'} · Abates</dt><dd>{status.level} · {status.kills}</dd></dl>
        <div className={specialReady ? 'hud-resource special-meter special-meter--ready' : 'hud-resource special-meter'}>
          <label htmlFor="special-charge"><span className="special-label">
            <UpgradeIcon id="energy" /><span className="hud-long">{status.specialization ? specializations[status.specialization].special : classes[game.classId].special}</span><span className="hud-short">Energia</span></span>
            <strong>{specialReady?'Pronto':status.specialCharge===specialCost&&status.specialCooldown?`${status.specialCooldown.toFixed(1)}s`:`${Math.floor(status.specialCharge)}/${specialCost}`}</strong></label>
          <meter id="special-charge" min={0} max={specialCost} value={status.specialCharge} />
        </div>
        <ActiveBuffs buffs={status.buffs} />
        <div className="dodge-status">
          <span>Esquiva</span><strong>{status.dodgeCooldown === 0 ? 'Pronta · Shift' : `${status.dodgeCooldown.toFixed(1)} s`}</strong>
        </div>
        {status.summonCount !== undefined && <div className="dodge-status summon-status"><span>Invocações</span><strong>{status.summonCount}/{status.summonLimit}</strong></div>}
        {mode === 'adventure' && <div className="dodge-status loot-status"><span>Espólios</span><strong>{status.lootCount ?? 0}<span className="hud-long"> coletado(s)</span></strong></div>}
        {status.explorationHint && <p className="map-description exploration-hint" role="status">{status.explorationHint}</p>}
      </div>
      <GameArena game={game} adventureLoot={mode === 'adventure'} player={player} onStatus={update} offers={status.offers} level={status.level}
        manualPause={pauseMenu !== null}
        weapon={status.weapon} upgradeRanks={status.upgradeRanks} specialization={status.specialization}
        choiceSeconds={status.choiceSeconds} audio={audio} boss={status.boss} specialReady={specialReady}
        dodgeCooldown={status.dodgeCooldown} activeSlots={status.activeSlots} primaryCooldown={status.primaryCooldown} specialCooldown={status.specialCooldown} />
      <dialog ref={pauseDialog} className="pause-dialog" aria-labelledby="pause-title"
        onCancel={event => { event.preventDefault(); setPauseMenu(pauseMenu === 'exit' ? 'inventory' : null) }}>
        {pauseMenu === 'exit' ? <>
          <h2 id="pause-title">Voltar ao menu?</h2>
          <p>O progresso desta partida será perdido.{mode === 'adventure' && ' Os equipamentos coletados também serão perdidos se abandonar a aventura.'}</p>
          <div className="actions">
            <button type="button" data-default onClick={() => setPauseMenu('inventory')}>Cancelar</button>
            <button type="button" className="primary" onClick={home}>Sair da partida</button>
          </div>
        </> : pauseMenu === 'inventory' ? <>
          <h2 id="pause-title">Jogo pausado</h2>
          {mode === 'competitive' && <p className="arena-controls">O prazo da sessão continua correndo enquanto o jogo está pausado.</p>}
          <div className="actions">
            <button type="button" data-default className="primary" onClick={() => setPauseMenu(null)}>Continuar partida</button>
            <button type="button" onClick={() => setPauseMenu('exit')}>Voltar ao menu</button>
          </div>
          <PauseInventory status={status} />
        </> : null}
      </dialog>
    </section>
  )
}
