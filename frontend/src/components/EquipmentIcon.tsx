import { useEffect, useRef } from 'react'
import type { EquipmentId } from '../game/equipment'

import { drawEquipmentIcon } from '../game/equipmentArt'

export function EquipmentIcon({ id }: { id: EquipmentId }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, 16, 16)
    drawEquipmentIcon(ctx, id)
  }, [id])
  return <canvas ref={canvas} width={16} height={16} className="equipment-icon" aria-hidden="true" />
}
