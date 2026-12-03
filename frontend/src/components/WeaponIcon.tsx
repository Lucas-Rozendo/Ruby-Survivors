import { useEffect, useRef } from 'react'
import { drawWeapon } from '../game/weaponArt'
import type { WeaponId } from '../game/weapons'

export function WeaponIcon({ id }: { id: WeaponId }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const context = canvas.current?.getContext('2d')
    if (!context) return
    context.clearRect(0, 0, 72, 60)
    context.save()
    context.translate(27, 36)
    context.rotate(-Math.PI / 5)
    drawWeapon(context, id, true)
    context.restore()
  }, [id])
  return <canvas ref={canvas} width={72} height={60} aria-hidden="true" />
}
