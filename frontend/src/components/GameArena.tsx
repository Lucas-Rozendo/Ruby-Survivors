import { useEffect, useRef, useState } from 'react'
import mageUrl from '../assets/ruby-mage.png'
import { loadSprite, startArena } from '../game/arenaEngine'
import { bindKeyboard } from '../game/movement'
import type { SurvivalStatus } from '../game/survival'

export function GameArena({ player, onStatus }: { player: string; onStatus: (status: SurvivalStatus) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let active = true
    let stop: (() => void) | undefined
    const keyboard = bindKeyboard(canvas)
    canvas.focus({ preventScroll: true })
    loadSprite(mageUrl).then((mage) => {
      if (active) stop = startArena(canvas, mage, keyboard.read, onStatus)
    }).catch(() => {
      if (active) setFailed(true)
    })
    return () => {
      active = false
      stop?.()
      keyboard.dispose()
    }
  }, [onStatus])

  return (
    <>
      <div className="arena">
        <canvas ref={canvasRef} tabIndex={0} aria-label="Arena do Ruby Mage" aria-describedby="arena-controls" />
        <span className="tag">{player.trim()}</span>
      </div>
      <p id="arena-controls" className="arena-controls">
        {failed ? 'N�o foi poss�vel carregar a arena.' : 'Mova o Ruby Mage com WASD ou as setas.'}
      </p>
    </>
  )
}
