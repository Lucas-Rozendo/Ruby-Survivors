import { drawKnightSword } from './knightSprites'
import { weaponTip } from './weapons'
import type { WeaponId } from './weapons'

function fill(ctx: CanvasRenderingContext2D, color: string, ...points: number[]) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1])
  ctx.fill()
}

export function drawWeapon(ctx: CanvasRenderingContext2D, id: WeaponId, charged = false) {
  if (id === 'sword') { drawKnightSword(ctx); return }
  if (id === 'shadowStaff') {
    ctx.fillStyle = '#1a1721'; ctx.fillRect(-13,-3,35,6)
    ctx.fillStyle = '#625966'; ctx.fillRect(-12,-1,33,3)
    ctx.fillStyle = '#afb79a'; ctx.fillRect(-11,-1,30,1)
    ctx.fillStyle = '#47334f'; ctx.fillRect(-7,-2,8,5)
    fill(ctx,'#262332', 14,-5, 17,-9, 23,-9, 27,-4, 27,4, 23,9, 17,9, 14,5)
    fill(ctx,'#9bb487', 17,-5, 22,-6, 25,-3, 25,3, 22,6, 17,5)
    ctx.fillStyle = charged ? '#e5ffd1' : '#c7e6aa'; ctx.fillRect(19,-5,5,9)
    ctx.fillStyle = '#33473b'; ctx.fillRect(22,-3,2,2); ctx.fillRect(22,1,2,2)
    ctx.fillStyle = '#a58abe'; ctx.fillRect(15,-8,2,3); ctx.fillRect(15,5,2,3)
    return
  }
  if (id === 'bow') {
    // Recurved ash limbs, copper tips and a taut string.
    fill(ctx, '#16171d', -8,-22, -3,-20, 1,-14, 4,-6, 4,6, 1,14, -3,20, -8,22,
      -5,15, -2,9, 0,0, -2,-9, -5,-15)
    fill(ctx, '#62483a', -7,-20, -3,-18, 0,-13, 3,-5, 3,5, 0,13, -3,18, -7,20,
      -4,14, -1,8, 1,0, -1,-8, -4,-14)
    fill(ctx, '#ae9a69', -6,-20, -2,-17, 1,-10, 2,-5, 1,-1, -1,-9, -4,-15)
    fill(ctx, '#9e8056', -6,20, -2,17, 1,10, 2,5, 1,1, -1,9, -4,15)
    ctx.fillStyle = '#e7c78d'
    ctx.fillRect(-7,-21,3,3); ctx.fillRect(-7,18,3,3)
    ctx.fillStyle = '#343b36'; ctx.fillRect(0,-5,4,10)
    ctx.fillStyle = '#a0a98a'; ctx.fillRect(0,-4,1,8)
    ctx.strokeStyle = '#d7ccaa'; ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(-6,-19); ctx.lineTo(charged ? -16 : -6,0); ctx.lineTo(-6,19); ctx.stroke()
    if (charged) {
      ctx.fillStyle = '#bb9f6f'; ctx.fillRect(-16,-1,26,2)
      fill(ctx, '#c9ddd0', 8,-3, 12,0, 8,3)
      ctx.fillStyle = '#91ad98'; ctx.fillRect(-17,-3,4,2); ctx.fillRect(-17,1,4,2)
    }
    return
  }
  const spear = id === 'spear'
  const axe = id === 'axe'
  const staff = id === 'staff'
  const ray = id === 'ray'
  const start = spear ? -18 : axe ? -13 : -7
  const end = spear ? 24 : axe ? 20 : 18
  ctx.fillStyle = '#231822'
  ctx.fillRect(start - 1, -2, end - start + 2, 5)
  ctx.fillStyle = '#775146'
  ctx.fillRect(start, -1, end - start, 3)
  ctx.fillStyle = '#bd9470'
  ctx.fillRect(start, -1, end - start, 1)
  ctx.fillStyle = '#aa7855'
  ctx.fillRect(start, -3, 3, 7)
  ctx.fillRect(5, -3, 3, 7)
  for (let x = start + 4; x < 1; x += 3) {
    ctx.fillStyle = '#4b2937'
    ctx.fillRect(x, -1, 1, 3)
  }
  if (spear) {
    fill(ctx, '#191722', 15,-4, 23,-6, 39,0, 24,6, 16,4, 21,1)
    fill(ctx, '#697180', 20,-3, 24,-5, 36,0, 24,4, 19,3, 24,0)
    fill(ctx, '#d4c1a9', 23,-4, 35,0, 24,-1, 20,1)
    fill(ctx, '#973a54', 24,-2, 32,0, 24,3)
    fill(ctx, '#ed8489', 25,-2, 36,0, 27,1)
    ctx.fillStyle = '#b28760'
    ctx.fillRect(14, -3, 3, 7)
  } else if (axe) {
    fill(ctx, '#17141e', 11,-18, 22,-16, 30,-8, 31,0, 29,8, 22,15, 12,16, 16,7, 18,-1, 16,-9)
    fill(ctx, '#656775', 13,-16, 22,-14, 28,-7, 29,0, 27,7, 21,13, 14,14, 19,5, 20,-2, 18,-9)
    fill(ctx, '#c5b6aa', 15,-16, 22,-14, 28,-7, 29,0, 27,7, 21,13, 17,14, 25,6, 26,0, 24,-7)
    fill(ctx, '#822b47', 17,-12, 22,-10, 25,-5, 25,5, 21,10, 19,11, 22,3, 22,-4)
    ctx.fillStyle = '#d18c6c'
    ctx.fillRect(17,-5,3,11)
    ctx.fillRect(13,-2,5,4)
    ctx.fillStyle = '#efd0a6'
    ctx.fillRect(26, -8, 2, 3)
    ctx.fillRect(28, -3, 2, 5)
    ctx.fillStyle = '#ed8b81'
    ctx.fillRect(20,-6,2,2)
    ctx.fillRect(23,3,2,2)
  } else {
    const size = staff ? 4 : ray ? 6 : 8
    const center = staff ? 18 : 21
    fill(ctx, '#b28b5d', 11,0, 14,-size, center,-size-2, center+1,-size+1, 16,-size+3,
      14,0, 16,size-3, center+1,size-1, center,size+2, 14,size)
    fill(ctx, '#3c1a32', center-size,-1, center-1,-size, center+size,-3, center+size,3, center-1,size)
    fill(ctx, ray ? '#c04b89' : '#b83b5e', center-size+2,0, center-1,-size+1, center+size-1,-2, center+size-1,2, center-1,size-1)
    fill(ctx, charged ? '#fff0c6' : '#ffae9c', center-4,0, center-1,-size+2, center+size-2,-1, center,2)
    if (!staff) {
      const tip = weaponTip[id]
      fill(ctx, '#281823', center + 2,-size - 3, tip - 2,-4, tip,0, tip - 2,4, center + 2,size + 3,
        center + 6,3, center + 6,-3)
      fill(ctx, ray ? '#b47298' : '#db985e', center + 3,-size - 2, tip,0, center + 3,size + 2,
        tip - 3,0)
      ctx.fillStyle = charged ? '#fff0c6' : '#ea807e'
      ctx.fillRect(tip - 2, -1, 3, 2)
      ctx.fillStyle = '#d68d83'
      ctx.fillRect(center + size + 3, -3, 2, 2)
      ctx.fillRect(center + size + 1, 4, 2, 1)
    }
  }
}

export function drawArrow(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, accent = '#9bcbaa', empowered = false) {
  ctx.save()
  ctx.translate(Math.round(x), Math.round(y))
  ctx.rotate(angle)
  if (empowered) {
    ctx.fillStyle = accent + '55'; ctx.fillRect(-25,-3,24,6)
  }
  ctx.fillStyle = '#221d24'; ctx.fillRect(-17,-1,18,3)
  ctx.fillStyle = '#b2a17e'; ctx.fillRect(-15,-1,15,1)
  fill(ctx, accent, -18,-4, -12,-2, -10,0, -12,2, -18,4, -15,0)
  fill(ctx, '#182323', -1,-4, 6,0, -1,4, 1,0)
  fill(ctx, '#d5e5cc', 0,-2, 5,0, 0,2)
  ctx.restore()
}

export function drawEnergyLine(ctx: CanvasRenderingContext2D, x: number, y: number,
  angle: number, length: number, width: number, pulse: number, beam: boolean) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  const core = width * (.26 + pulse * .15)
  fill(ctx, beam ? '#b32a666b' : '#cf526f86', 0,0, length*.18,-width, length*.91,-width*.8, length,0,
    length*.9,width*.8, length*.14,width)
  fill(ctx, beam ? '#f563aa' : '#ffab84', 0,-1.5, length*.16,-core, length*.93,-core, length,0,
    length*.9,core, length*.13,core, 0,1.5)
  fill(ctx, '#ffe8c5', 0,-.7, length*.23,-1.4, length*.97,-.5, length,0, length*.82,1, length*.17,1.3, 0,.7)
  ctx.fillStyle = beam ? '#ffc2df' : '#ffc898'
  for (let i = 0; i < 5; i++) {
    const along = ((i / 5 + pulse * .4) % 1) * length
    ctx.fillRect(along, (i % 2 ? -1 : 1) * width * 1.05, i % 2 ? 3 : 2, 1)
  }
  ctx.restore()
}
