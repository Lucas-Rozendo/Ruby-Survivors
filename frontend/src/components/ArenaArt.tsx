import { useEffect, useRef } from 'react'
import { height, paintArena, width } from '../game/paintArena'

export function ArenaArt() {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const context = canvas.current?.getContext('2d')
    if (context) paintArena(context, true)
  }, [])

  return <canvas ref={canvas} width={width} height={height} aria-hidden="true" />
}
