import { useEffect, useRef } from 'react'
import mageUrl from '../assets/ruby-mage.png'
import { drawKnightSword, knightSprites } from '../game/knightSprites'
import type { ClassId } from '../game/classes'

export function ClassPortrait({ classId }: { classId: ClassId }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    ctx.imageSmoothingEnabled = false
    if (classId === 'knight') {
      ctx.drawImage(knightSprites()[0], 4, 0, 48, 48)
      ctx.save()
      ctx.translate(38, 30)
      ctx.rotate(-Math.PI / 3)
      drawKnightSword(ctx)
      ctx.restore()
      return
    }
    const image = new Image()
    image.onload = () => ctx.drawImage(image, 0, 0, 48, 48, 8, 0, 48, 48)
    image.src = mageUrl
    return () => { image.onload = null }
  }, [classId])
  return <canvas ref={canvas} width={64} height={52} aria-hidden="true" />
}
