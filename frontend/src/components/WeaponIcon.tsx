import { useEffect, useRef } from 'react'
import { drawWeapon } from '../game/weaponArt'
import type { WeaponConversion, WeaponId } from '../game/weapons'

const formatBonus = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })

export function formatWeaponConversion({ stat, bonus }: WeaponConversion, rank: number) {
  const value = bonus * rank
  if (stat === 'range') return '+' + formatBonus.format(value * 100) + '% de alcance base'
  if (stat === 'width') return '+' + formatBonus.format(value) + ' px de alcance lateral'
  return '+' + formatBonus.format(value) + ' px no raio base da explosão'
}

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
