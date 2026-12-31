const turn = 2 * Math.PI
const rays = Array.from({ length: 16 }, (_, i) => [Math.cos(turn * i / 16), Math.sin(turn * i / 16)])

export function drawStormShard(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, life: number, accent?: string) {
  ctx.save()
  ctx.translate(Math.round(x), Math.round(y))
  ctx.rotate(angle)
  const wake = Math.min(29, 12 + life * 17)
  ctx.fillStyle = accent ? accent + '56' : '#9b154856'
  ctx.beginPath()
  ctx.moveTo(-wake, 0)
  ctx.lineTo(-7, -6)
  ctx.lineTo(4, -3)
  ctx.lineTo(8, 0)
  ctx.lineTo(2, 4)
  ctx.lineTo(-9, 5)
  ctx.fill()
  ctx.fillStyle = accent ?? '#ef517d'
  ctx.beginPath()
  ctx.moveTo(-wake * .69, 1)
  ctx.lineTo(-2, -4)
  ctx.lineTo(8, 0)
  ctx.lineTo(-3, 4)
  ctx.fill()
  ctx.fillStyle = '#ffdda0'
  ctx.fillRect(-8, -1, 13, 2)
  ctx.fillStyle = '#fff3d7'
  ctx.fillRect(1, -2, 4, 3)
  ctx.fillStyle = accent ?? '#df6387'
  ctx.fillRect(-15, -3, 3, 1)
  ctx.fillRect(-22, 4, 2, 1)
  ctx.restore()
}

export function drawStormSeal(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, age: number, accent?: string) {
  const radius = size * (.26 + .74 * age)
  ctx.strokeStyle = accent ? accent + 'a9' : '#e44e78a9'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, turn)
  ctx.stroke()
  ctx.strokeStyle = '#ffd69b'
  ctx.lineWidth = 1.2
  for (let i = 0; i < 4; i++) {
    const angle = i * Math.PI / 2 + age * .55
    ctx.beginPath()
    ctx.arc(x, y, radius * .79, angle, angle + 1.05)
    ctx.stroke()
  }
  ctx.fillStyle = accent ?? '#ffa4a7'
  for (const [dx, dy] of rays) ctx.fillRect(x + dx * radius, y + dy * radius, 3, 2)
}

export function drawWhirlwind(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number,
  angle: number, pulse: number, age: number, accent?: string, fillScale = 1) {
  const alpha=ctx.globalAlpha
  const phase = angle + pulse * 1.65 + age * 1.28
  for (let wing = 0; wing < 2; wing++) {
    const start = phase + wing * Math.PI
    const finish = start + 2.32
    ctx.fillStyle = accent ? accent + (wing ? '6b' : '8a') : wing ? '#a525476b' : '#df40598a'
    ctx.beginPath()
    ctx.arc(x, y, radius, start, finish)
    ctx.bezierCurveTo(x + Math.cos(finish) * radius * .63, y + Math.sin(finish) * radius * .63,
      x + Math.cos(start + 1.28) * radius * .65, y + Math.sin(start + 1.28) * radius * .65,
      x + Math.cos(start) * radius, y + Math.sin(start) * radius)
    ctx.globalAlpha=alpha*fillScale;ctx.fill();ctx.globalAlpha=alpha
    const brightEnd = finish - .18
    const brightStart = start + .24
    ctx.fillStyle = wing ? '#ee8962c7' : '#fff1d7ed'
    ctx.beginPath()
    ctx.arc(x, y, radius * .978, brightStart, brightEnd)
    ctx.quadraticCurveTo(x + Math.cos(brightEnd - .72) * radius * .76, y + Math.sin(brightEnd - .72) * radius * .76,
      x + Math.cos(brightStart) * radius * .978, y + Math.sin(brightStart) * radius * .978)
    ctx.globalAlpha=alpha*Math.max(.6,fillScale);ctx.fill();ctx.globalAlpha=alpha
  }
  ctx.fillStyle = accent ?? '#ff9780'
  for (let i = 0; i < rays.length; i += 2) {
    const [dx, dy] = rays[i]
    const r = radius * (.68 + .31 * age) - i % 3 * 4
    ctx.fillRect(x + dx * r, y + dy * r, 3, 1)
  }
}
