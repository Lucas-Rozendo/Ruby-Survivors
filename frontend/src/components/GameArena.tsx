import { useEffect, useRef, useState } from 'react'
import mageUrl from '../assets/ruby-mage.png'
import { loadSprite, startArena } from '../game/arenaEngine'
import { bindKeyboard } from '../game/movement'
import { bindJoystick } from '../game/joystick'
import { bindAttack } from '../game/attackInput'
import type { GameAudio } from '../game/audio'
import { upgrades } from '../game/combat'
import type { MatchStatus } from '../game/combat'
import { UpgradeIcon } from './UpgradeIcon'
import { classes } from '../game/classes'

import type { Session } from '../services/matches'

type Props = {
  session: Session
  player: string
  onStatus: (status: MatchStatus) => void
  offers: MatchStatus['offers']
  level: number
  choiceSeconds: number
  audio: GameAudio
  boss: MatchStatus['boss']
  specialReady: boolean
}

export function GameArena({ session, player, onStatus, offers, level, choiceSeconds, audio, boss, specialReady }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const padRef = useRef<HTMLDivElement>(null)
  const thumbRef = useRef<HTMLSpanElement>(null)
  const aimPadRef = useRef<HTMLDivElement>(null)
  const aimThumbRef = useRef<HTMLSpanElement>(null)
  const attackRef = useRef<HTMLButtonElement>(null)
  const specialRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const surfaceRef = useRef<HTMLDivElement>(null)
  const arenaRef = useRef<ReturnType<typeof startArena> | null>(null)
  const [failed, setFailed] = useState(false)
  const [paused, setPaused] = useState(false)
  const choosing = offers.length > 0

  useEffect(() => {
    const canvas = canvasRef.current
    const pad = padRef.current
    const thumb = thumbRef.current
    const aimPad = aimPadRef.current
    const aimThumb = aimThumbRef.current
    const attackButton = attackRef.current
    const specialButton = specialRef.current
    if (!canvas || !pad || !thumb || !aimPad || !aimThumb || !attackButton || !specialButton) return
    let active = true
    const enabled = () => !document.hidden && document.hasFocus() && !dialogRef.current?.open
    const keyboard = bindKeyboard(enabled)
    const joystick = bindJoystick(pad, thumb)
    const attack = bindAttack(canvas, aimPad, aimThumb, attackButton, specialButton, enabled)
    const clearInput = () => { keyboard.clear(); joystick.clear(); attack.clear() }
    const gestures = new AbortController()
    const options = { passive: false, signal: gestures.signal }
    const preventGesture = (event: Event) => event.preventDefault()
    const screen = surfaceRef.current?.closest('.match-screen')
    screen?.addEventListener('gesturestart', preventGesture, options)
    screen?.addEventListener('gesturechange', preventGesture, options)
    screen?.addEventListener('wheel', event => {
      if ((event as WheelEvent).ctrlKey) event.preventDefault()
    }, options)
    canvas.focus({ preventScroll: true })
    const sprite = session.classId === 'mage' ? loadSprite(mageUrl) : Promise.resolve(null)
    sprite.then((mage) => {
      if (!active) return
      arenaRef.current = startArena(canvas, mage, () => joystick.read() ?? keyboard.read(), attack.read, status => {
        if (status.offers.length) clearInput()
        onStatus(status)
      }, session.seed, session.classId, session.replay, audio, value => {
        if (value) clearInput()
        setPaused(value)
      })
    }).catch(() => {
      if (active) setFailed(true)
    })
    return () => {
      active = false
      arenaRef.current?.dispose()
      arenaRef.current = null
      keyboard.dispose()
      joystick.dispose()
      attack.dispose()
      gestures.abort()
    }
  }, [audio, onStatus, session])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (choosing) dialog.showModal()
    else if (dialog.open) {
      dialog.close()
      canvasRef.current?.focus({ preventScroll: true })
    }
  }, [choosing])

  return (
    <>
      <div ref={surfaceRef} className="arena" onContextMenu={event => event.preventDefault()}>
        <canvas ref={canvasRef} tabIndex={0} aria-label={`Arena de ${classes[session.classId].name}`} aria-describedby="arena-controls" />
        {boss && <div className="boss-hud">
          <label htmlFor="boss-life">{boss.name} · {boss.health}/{boss.maxHealth}</label>
          <meter id="boss-life" min={0} max={boss.maxHealth} value={boss.health} />
        </div>}
        <span className="tag">{player.trim()}</span>
        <div ref={padRef} className="joystick" aria-hidden="true" hidden={choosing || failed}>
          <span ref={thumbRef} />
        </div>
        <div ref={aimPadRef} className="joystick aim-joystick" aria-hidden="true" hidden={choosing || failed}>
          <span ref={aimThumbRef} />
        </div>
        <div className="attack-actions" hidden={choosing || failed}>
          <button ref={attackRef} type="button" aria-label="Atacar na última direção de mira">Atacar</button>
          <button ref={specialRef} type="button" disabled={!specialReady} className="special-action"
            aria-label={classes[session.classId].special}>Especial</button>
        </div>
      </div>
      <p id="arena-controls" className="arena-controls" role={failed ? 'alert' : undefined}>
        {failed ? 'Não foi possível carregar a arena.' : paused ? 'Partida pausada. Volte à janela para continuar.' : <>
          <span className="keyboard-hint">WASD ou setas para mover. Clique para atacar. Espaço para usar o especial.</span>
          <span className="touch-hint">Esquerda: mover. Direita: mirar e atacar.</span>
        </>}
      </p>
      <dialog ref={dialogRef} className="upgrade-modal" aria-labelledby="upgrade-title"
        aria-describedby="upgrade-help" onCancel={event => event.preventDefault()}>
        <span className="eyebrow">Nível {level}</span>
        <h2 id="upgrade-title">LEVEL UP!</h2>
        <p id="upgrade-help">Partida pausada. Escolha uma melhoria para continuar.</p>
        <p>Escolha automática em <strong>{choiceSeconds}s</strong>.</p>
        <div className="upgrade-grid">
          {offers.map(({ id, rank }) => {
            const upgrade = upgrades[id]
            return (
              <button key={id} type="button" style={{ borderColor: upgrade.color }}
                onClick={() => arenaRef.current?.choose(id)}>
                <div className="upgrade-icon" style={{ color: upgrade.color }}><UpgradeIcon id={id} /></div>
                <strong>{upgrade.name}</strong>
                <small>{upgrade.description}</small>
                <small className="upgrade-rank">{rank + 1}/{upgrade.max}</small>
              </button>
            )
          })}
        </div>
      </dialog>
    </>
  )
}
