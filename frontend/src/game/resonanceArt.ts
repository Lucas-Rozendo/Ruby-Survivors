import rules from './rules.json'
import type { Element } from './resonance'

export function drawMark(ctx: CanvasRenderingContext2D, x: number, y: number, remaining: number) {
  if (remaining <= 0) return
  ctx.save()
  ctx.translate(Math.round(x), Math.round(y))
  ctx.globalAlpha = remaining < 30 ? .45 + .55 * Math.abs(Math.sin(remaining * .25)) : 1
  ctx.fillStyle = '#260e24'
  ctx.fillRect(-5, -2, 11, 5)
  ctx.fillRect(-3, -5, 7, 11)
  for (let i = -4; i <= 4; i++) {
    const w = 4 - Math.abs(i)
    ctx.fillStyle = i < 0 ? '#ff5475' : '#c51349'
    ctx.fillRect(-w, i, 2 * w + 1, 1)
  }
  ctx.fillStyle = '#fff1c4'
  ctx.fillRect(-1, -2, 2, 3)
  ctx.restore()
}

export function drawReaction(ctx: CanvasRenderingContext2D, kind: Element, x: number, y: number, radius: number, t: number, fillScale = 1) {
  ctx.save()
  ctx.translate(Math.round(x), Math.round(y))
  const r = radius * (1 - (1 - t) ** 4)
  const ice = kind === 'ice', fire = kind === 'fire'
  const color = ice ? '#75e6ff' : fire ? '#ff853b' : '#e6acff'
  if (!ice) {
    ctx.strokeStyle = color
    ctx.lineWidth = fire ? 3 : 2
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    if (fire) { const alpha=ctx.globalAlpha;ctx.globalAlpha=alpha*fillScale;ctx.fillStyle = '#ec45182f'; ctx.fill();ctx.globalAlpha=alpha }
    ctx.stroke()
    ctx.strokeStyle = '#fff2cf'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.arc(0, 0, r * .8, 0, 2 * Math.PI)
    ctx.stroke()
  }
  const n = ice ? rules.resonance.ice.shards : fire ? 12 : 16
  for (let i = 0; i < n; i++) {
    ctx.rotate(2 * Math.PI / n)
    const tip = ice ? r : r * (i % 2 ? .92 : 1.05)
    ctx.fillStyle = color
    if (ice) {
      ctx.beginPath()
      ctx.moveTo(tip, 0)
      ctx.lineTo(tip - 12, -4)
      ctx.lineTo(tip - 26, 0)
      ctx.lineTo(tip - 12, 4)
      ctx.fill()
      ctx.fillStyle = '#eaffff'
      ctx.fillRect(tip - 19, -1, 16, 2)
    } else {
      ctx.fillRect(tip - 4, -2, fire ? 10 : 5, 4)
      ctx.fillStyle = '#fff2ce'
      ctx.fillRect(tip, -1, 3, 2)
    }
  }
  ctx.restore()
}
