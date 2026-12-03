export const width = 384
export const height = 184

export function paintArena(ctx: CanvasRenderingContext2D, cover = false) {
  const { width: w, height: h } = ctx.canvas
  let seed = 63717
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  function shape(color: string, x: number, y: number, ...vertices: number[]) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(x + vertices[0], y + vertices[1])
    for (let i = 2; i < vertices.length; i += 2) ctx.lineTo(x + vertices[i], y + vertices[i + 1])
    ctx.fill()
  }
  function pixel(color: string, x: number, y: number, size = 1) {
    ctx.fillStyle = color
    ctx.fillRect(x, y, size, 1)
  }
  function shadow(x: number, y: number, rx: number, ry: number) {
    ctx.fillStyle = '#101117aa'
    ctx.beginPath()
    ctx.ellipse(x + 3, y + 1, rx, ry, 0.1, 0, Math.PI * 2)
    ctx.fill()
  }
  function lamp(x: number, y: number, radius: number, color: string) {
    const light = ctx.createRadialGradient(x, y, 1, x, y, radius)
    light.addColorStop(0, color)
    light.addColorStop(1, color.slice(0, 7) + '00')
    ctx.fillStyle = light
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  }

  const earth = ['#202724', '#252b26', '#293029', '#2d3229']
  const stones = ['#2c3035', '#303638', '#343a3d', '#373b3b', '#2b3032']
  const moss = ['#33392d', '#3d4431', '#49513a', '#2d3530']
  ctx.fillStyle = earth[1]
  ctx.fillRect(0, 0, w, h)
  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 3) {
      const region = Math.sin(x * 0.030 + y * 0.020) + Math.sin(y * 0.07 - x * 0.025)
      const tone = Math.max(0, Math.min(3, Math.floor(region * 0.7 + random() * 1.9 + 0.8)))
      if (tone !== 1) pixel(earth[tone], x, y + (x % 2), 3)
    }
  }
  for (let j = -1; j <= h / 6 + 1; j++) {
    for (let i = -1; i <= w / 20 + 1; i++) {
      const x = i * 20 + (j & 1) * 10
      const y = j * 6
      const mainRoad = Math.abs(y - h * .47 - (x - w * .5) * .34)
      const oldRoad = Math.abs(y - h * .58 + (x - w * .52) * .41)
      const court = Math.hypot((x - w * .47) / 1.6, y - h * .49)
      const wear = random() * 25
      if (mainRoad > 36 + wear && oldRoad > 20 + wear && court > 52 + wear) continue
      if (random() < (court < 53 ? .03 : .085)) continue
      const chip = Math.round(random() * 3)
      const skew = chip % 2 ? 1 : -1
      shape('#14181d', x, y, 0, -6, 10, -1, 10, 2, 0, 8, -10, 2, -10, 0)
      shape(stones[Math.floor(random() * stones.length)], x, y,
        skew, -6, 5 + chip, -3, 9 - chip, 0, 3, 4, -skew, 6, -7 + skew, 2, -9, 0)
      pixel('#414643', x - 2 + skew, y - 3, 3 + chip)
      pixel('#242b2c', x + 1, y + 2, 4 - chip)
      if (random() < .27) {
        shape('#202625', x, y, -4, -3, -1, -1, -2, 1, 2, 4, -3, 1, -2, -1)
        pixel(moss[1], x + 1, y + 3, 3)
      }
    }
  }
  for (let i = 0; i < w * h / 160; i++) {
    const x = Math.floor(random() * w), y = Math.floor(random() * h)
    const variant = Math.floor(random() * moss.length)
    if (variant < 2) {
      shape(moss[variant], x, y, -3, 1, -3, -2, 0, 0, 1, -5, 3, -2, 4, 0, 2, 2)
      pixel(moss[2], x + 1, y - 3)
    } else {
      shape('#191d22', x, y, -4, 1, -2, -2, 2, -3, 5, 0, 3, 2, -2, 2)
      shape(stones[variant], x, y, -3, 0, -2, -2, 2, -3, 4, 0, 0, 1)
    }
  }

  // Broken monuments and crystallized masonry are baked into the ground.
  const sites = [[.14, .34], [.34, .72], [.37, .24], [.54, .42], [.67, .2],
    [.72, .78], [.86, .48], [.91, .24], [.16, .83]]
  sites.forEach(([u, v], i) => {
    const x = Math.round(w * u), y = Math.round(h * v)
    shadow(x, y, 26, 9)
    shape('#20262b', x, y, -19, 0, 0, -9, 16, -3, 14, 4, -2, 9, -18, 4)
    shape('#454b47', x, y, -18, -2, 0, -11, 16, -5, -1, 5)
    if (i % 3 === 0) {
      shape('#25282f', x, y, -10, 0, -11, -26, -8, -29, 1, -23, 8, -26, 9, -6, 4, 1)
      shape('#444951', x, y, -9, -26, -3, -30, 1, -27, 1, -6, -8, -1)
      shape('#65655e', x, y, -10, -27, -4, -32, 1, -30, 4, -27, 0, -23)
      for (let j = 0; j < 5; j++) pixel(j % 2 ? '#555b56' : '#333b39', x - 8 + j % 3, y - 23 + j * 4, 5)
    }
    if (i % 3 === 1 || i === 3) {
      for (let j = 0; j < 4; j++) {
        const px = x - 9 + j * 6
        const size = [13, 23, 17, 8][j]
        shape('#51293a', px, y, -5, -1, -2, -size + 3, 2, -size, 5, -size + 5, 4, 1)
        shape('#854356', px, y, -4, -1, -2, -size + 3, 2, -size, 1, -2)
        shape('#a55361', px, y, -2, -size + 3, 2, -size, 1, -size + 8, -3, -size + 12)
        shape('#382535', px, y, 1, -size + 5, 3, -size + 7, 2, -size + 9, 3, -5, 1, -size + 9)
        pixel('#bd6468', px, y - size + 4, 2)
      }
      lamp(x, y - 6, 29, '#b348552c')
    }
    if (i % 3 === 2) {
      shape('#30302c', x, y, -3, 2, -1, -17, -4, -36, -1, -51, 1, -34, 3, -22, 3, 0)
      for (let j = 0; j < 6; j++) {
        const oy = -20 - j * 5, span = 17 - j * 2
        shape('#232e2d', x, y, -span, oy + 6, -4, oy - 2, 0, oy - 11, 3, oy - 2,
          span, oy + 5, 6, oy + 4, 0, oy + 1, -6, oy + 4)
        shape('#36403b', x, y, -span, oy + 6, -4, oy - 2, 0, oy - 11, -3, oy, -8, oy + 3)
      }
    }
  })
  const altarX = Math.round(w * .34), altarY = Math.round(h * .48)
  shadow(altarX, altarY, 42, 13)
  for (let n = 0; n < 30; n++) {
    if (n === 6 || n === 7 || n === 15 || n === 26 || n === 27) continue
    const angle = n * Math.PI / 15
    const x = Math.round(altarX + Math.cos(angle) * 41)
    const y = Math.round(altarY + Math.sin(angle) * 17)
    shape('#1b2025', x, y, -6, 0, 0, -3, 6, 0, 5, 3, 0, 5, -6, 2)
    shape(n % 3 ? '#4e514d' : '#3b4640', x, y, -6, 0, 0, -4, 6, 0, 0, 3)
    pixel('#696657', x - 2, y - 2, 3)
  }
  shape('#1e2527', altarX, altarY, -12, -1, 0, -8, 14, -3, 13, 4, 0, 9, -11, 4)
  shape('#54574d', altarX, altarY, -11, -2, -10, -10, 1, -15, 12, -12, 12, -5, 1, 1)
  shape('#787367', altarX, altarY, -10, -10, 1, -16, 12, -12, 1, -7)
  pixel('#896a50', altarX - 2, altarY - 12, 6)
  lamp(w * .52, h * .48, Math.min(w, h) * .5, '#a898601a')
  const vignette = ctx.createRadialGradient(w * .5, h * .5, h * .14, w * .5, h * .5, w * .56)
  vignette.addColorStop(0, '#090b1400')
  vignette.addColorStop(1, cover ? '#090b14df' : '#090b1488')
  ctx.fillStyle = vignette
  ctx.fillRect(0, 0, w, h)
}
