import { useEffect, useRef, useState } from 'react'
import mageUrl from '../assets/ruby-mage.png'
import { loadSprite, startArena } from '../game/arenaEngine'
import { bindKeyboard } from '../game/movement'
import { upgrades } from '../game/combat'
import type { MatchStatus } from '../game/combat'
import { UpgradeIcon } from './UpgradeIcon'

import type { Session } from '../services/matches'

type Props = {
  session: Session
  player: string
  onStatus: (status: MatchStatus) => void
  offers: MatchStatus['offers']
  level: number
  choiceSeconds: number
}

export function GameArena({ session, player, onStatus, offers, level, choiceSeconds }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const arenaRef = useRef<ReturnType<typeof startArena> | null>(null)
  const [failed, setFailed] = useState(false)
  const choosing = offers.length > 0

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let active = true
    const keyboard = bindKeyboard(canvas)
    canvas.focus({ preventScroll: true })
    loadSprite(mageUrl).then((mage) => {
      if (active) arenaRef.current = startArena(canvas, mage, keyboard.read, onStatus, session.seed, session.replay)
    }).catch(() => {
      if (active) setFailed(true)
    })
    return () => {
      active = false
      arenaRef.current?.dispose()
      arenaRef.current = null
      keyboard.dispose()
    }
  }, [onStatus, session])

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
      <div className="arena">
        <canvas ref={canvasRef} tabIndex={0} aria-label="Arena do Ruby Mage" aria-describedby="arena-controls" />
        <span className="tag">{player.trim()}</span>
      </div>
      <p id="arena-controls" className="arena-controls">
        {failed ? 'Não foi possível carregar a arena.' : 'Mova o Ruby Mage com WASD ou as setas.'}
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
