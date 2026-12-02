export const width = 384
export const height = 184
const sprite = [
  '....rr....', '...rRRr...', '..rRRRrr..', '..rRkvkr..',
  '...rkkk...', '..rrrRRr..', '.rrvrRRrd.', '.r.vrrv.dj',
  '...vrvv..d', '..rvvvvr.d', '..rrvvrr.d', '.rrvvvvrrd',
  '...k..k...',
]
const colors: Record<string, string> = {
  r: '#78263c', R: '#ce4960', k: '#100e19', v: '#382237', d: '#8b6a52', j: '#ffce83',
}

export function paintArena(ctx: CanvasRenderingContext2D, cover = false) {
    const rect = (x: number, y: number, w: number, h: number, color: string) => {
      ctx.fillStyle = color
      ctx.fillRect(x, y, w, h)
    }
    const ellipse = (x: number, y: number, rx: number, ry: number, color: string | CanvasGradient) => {
      ctx.beginPath()
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
      ctx.fillStyle = color
      ctx.fill()
    }
    const { width: floorWidth, height: floorHeight } = ctx.canvas
    const tones = ['#232334', '#2b2939', '#252939', '#303041', '#202333']
    rect(0, 0, floorWidth, floorHeight, '#0c101b')
    for (let row = 0; row < Math.ceil(floorHeight / 14); row++) {
      for (let col = -1; col < Math.ceil(floorWidth / 21); col++) {
        const x = col * 21 + (row % 2) * 10
        const y = row * 14
        rect(x, y, 20, 13, tones[((col + 1) * 13 + row * 7) % tones.length])
        rect(x + 1, y + 1, 18, 1, '#383544')
        if ((col + row) % 3 === 0) rect(x + 4, y + 8, 7, 1, '#191b2a')
      }
    }
    ctx.save()
    ctx.translate((floorWidth - width) / 2 - (cover ? 0 : 38), (floorHeight - height) / 2 - (cover ? 0 : 9))
    ellipse(230, 101, 111, 70, '#453245')
    ellipse(230, 101, 104, 64, '#221725')
    ellipse(230, 101, 100, 61, '#56192d')
    ellipse(230, 101, 97, 58, '#341522')
    const glow = ctx.createRadialGradient(230, 96, 5, 230, 96, 96)
    glow.addColorStop(0, '#a5274a99')
    glow.addColorStop(1, '#69203a00')
    ellipse(230, 101, 96, 57, glow)
    for (let i = 0; i < 72; i++) {
      const angle = (i / 72) * Math.PI * 2
      const x = 230 + Math.cos(angle) * 107
      const y = 101 + Math.sin(angle) * 67
      rect(Math.round(x), Math.round(y), 2, 2, i % 6 ? '#775062' : '#d1a276')
    }
    for (const [x, y] of [[105, 36], [154, 24], [306, 25], [351, 53], [135, 147], [330, 151]]) {
      ellipse(x, y + 3, 20, 12, '#c6633a20')
      rect(x - 4, y + 3, 9, 8, '#181a27')
      rect(x - 3, y + 2, 7, 2, '#aa7358')
      rect(x - 2, y - 3, 5, 5, '#b04b40')
      rect(x, y - 5, 2, 6, '#f5bd76')
    }
    if (cover) for (const [x, y] of [[171, 86], [281, 63], [306, 112], [188, 127], [272, 130]]) {
      ellipse(x, y + 5, 8, 3, '#110f1b')
      rect(x - 4, y - 3, 8, 8, '#3e344b')
      rect(x - 2, y - 6, 4, 3, '#744d68')
      rect(x - 3, y - 2, 2, 1, '#eca181')
      rect(x + 1, y - 2, 2, 1, '#eca181')
    }
    for (let i = 0; i < 29; i++) {
      const x = 142 + (i * 67) % 176
      const y = 53 + (i * 37) % 88
      rect(x, y, 1, 1, i % 4 ? '#9b4460' : '#e5a77a')
    }
    if (cover) {
      ellipse(230, 109, 13, 5, '#170f1c')
      sprite.forEach((row, y) => [...row].forEach((pixel, x) => {
        if (colors[pixel]) rect(220 + x * 2, 83 + y * 2, 2, 2, colors[pixel])
      }))
    }
    ctx.restore()
    if (!cover) {
      ctx.strokeStyle = '#624353'
      ctx.strokeRect(9.5, 7.5, floorWidth - 19, floorHeight - 15)
      ctx.strokeStyle = '#0a0c17'
      ctx.lineWidth = 5
      ctx.strokeRect(5, 3, floorWidth - 10, floorHeight - 6)
    }
    const cx = cover ? 220 : floorWidth / 2
    const cy = cover ? 89 : floorHeight / 2
    const vignette = ctx.createRadialGradient(cx, cy, 64, cx, cy, floorWidth * 222 / width)
    vignette.addColorStop(0, '#080a1300')
    vignette.addColorStop(1, '#080a13ec')
    ctx.fillStyle = vignette
    ctx.fillRect(0, 0, floorWidth, floorHeight)
}
