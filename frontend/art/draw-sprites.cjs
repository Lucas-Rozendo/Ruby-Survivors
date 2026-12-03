// Original pixel art for Ruby Survivors. Run with Node from any directory.
const fs = require('node:fs')
const path = require('node:path')
const { deflateSync } = require('node:zlib')

const cell = 96
const columns = 12
const rows = 10
const width = cell * columns
const height = cell * rows
const stride = width * 4 + 1
const pixels = Buffer.alloc(stride * height)
let ox = 0, oy = 0
const colorCache = new Map()
const ink = '#131019'

function pixel(x, y, color) {
  if (x < 0 || y < 0 || x >= cell || y >= cell) return
  let rgba = colorCache.get(color)
  if (!rgba) {
    rgba = [...Buffer.from(color.slice(1), 'hex'), 255]
    colorCache.set(color, rgba)
  }
  const at = (oy + y) * stride + 1 + (ox + x) * 4
  for (let i = 0; i < 4; i++) pixels[at + i] = rgba[i]
}

function poly(color, ...points) {
  const low = Math.max(0, Math.min(...points.map(p => p[1])))
  const high = Math.min(cell - 1, Math.max(...points.map(p => p[1])))
  for (let y = low; y <= high; y++) {
    const edges = []
    for (let i = 0; i < points.length; i++) {
      const [a, b] = [points[i], points[(i + 1) % points.length]]
      if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
        edges.push(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]))
      }
    }
    edges.sort((a, b) => a - b)
    for (let i = 0; i < edges.length; i += 2) {
      for (let x = Math.ceil(edges[i]); x < edges[i + 1]; x++) pixel(x, y, color)
    }
  }
}

function line(x, y, u, v, color, weight = 1) {
  const length = Math.max(Math.abs(u - x), Math.abs(v - y), 1)
  for (let i = 0; i <= length; i++) {
    const px = Math.round(x + (u - x) * i / length)
    const py = Math.round(y + (v - y) * i / length)
    for (let j = 0; j < weight; j++) pixel(px, py + j, color)
  }
}

const iron = ['#252430', '#353745', '#525963', '#74808a']
const obsidian = ['#1f1b27', '#302a38', '#4b4653', '#6d6571']
const oldBone = ['#534b42', '#877d68', '#b5a689', '#e4d0a3']
const cloth = ['#3c1929', '#622636', '#913b4b', '#b2505a']

function plate(x, y, w, h, palette, key) {
  const [dark, mid, light, edge] = palette
  const points = [[2, 3], [w * .32 | 0, 0], [w - 4, 1], [w, 5],
    [w - 1, h - 5], [w - 5, h], [4, h - 1], [0, 6]]
  const face = (c, ...p) => poly(c, ...p.map(([a, b]) => [x + a, y + b]))
  face(ink, ...points)
  face(dark, [2, 6], [w / 3 | 0, 2], [w - 4, 3], [w - 2, 6], [w - 3, h - 5], [w - 6, h - 2], [4, h - 2])
  face(mid, [2, 6], [w / 3 | 0, 2], [w - 4, 3], [w - 3, h / 2 | 0], [w * .56 | 0, h - 4], [4, h - 4])
  face(light, [2, 6], [w / 3 | 0, 2], [w - 4, 3], [w * .67 | 0, 6], [w * .42 | 0, h / 2 | 0], [4, h / 2 | 0])
  line(x + 3, y + 5, x + (w / 3 | 0), y + 2, edge)
  for (let k = 0; k < w * h / 42; k++) {
    const dx = 4 + (k * 23 + key * 19) % (w - 8)
    const dy = 5 + (k * 31 + key * 7) % Math.max(1, h - 9)
    pixel(x + dx, y + dy, k % 3 ? light : dark)
    pixel(x + dx + 1, y + dy + 1, dark)
  }
}

function gem(x, y, w, h, hot = false) {
  const half = w >> 1
  poly(ink, [x - half - 1, y + 4], [x + 2, y - 1], [x + half + 1, y + 3], [x + half, y + h - 3], [x, y + h + 1], [x - half, y + h - 2])
  poly('#6b1d39', [x - half, y + 4], [x + 2, y], [x + half, y + 4], [x + half - 1, y + h - 3], [x, y + h], [x - half + 1, y + h - 2])
  poly(hot ? '#f15d64' : '#ad3554', [x - half, y + 4], [x + 2, y], [x + 1, y + h - 1], [x - half + 1, y + h - 2])
  poly(hot ? '#ffc7a1' : '#f07a83', [x - half + 1, y + 4], [x + 2, y + 1], [x, y + 7], [x - half + 2, y + 9])
  line(x + 2, y + 2, x + 1, y + h - 4, hot ? '#ffe4b0' : '#e6506d')
}

const golemPoses = [
  { base: 7, left: [-2, 10], right: [-11, 8] }, // Plant both fists for the eruption.
  { base: 5, left: [2, -9], right: [-1, -8] },
  { base: 8, left: [-2, 8], right: [8, -22] },
  { base: 7, left: [2, -5], right: [3, 14] }, // Dig, lift and release with the leading arm.
  { base: 5, left: [3, 26], right: [0, -3] },
  { base: 8, left: [1, 8], right: [12, -19] },
]

function golem(frame, mini, pose) {
  const [shift, rise] = [[0, 0], [-2, -1], [-4, 1], [1, -2], [4, 0], [0, -4],
    [-1, -10], [2, 8], [0, 1], [0, 12], [0, 20], [0, 26]][frame]
  const fallen = frame >= 9
  const raised = frame === 5 || frame === 6
  const palette = mini ? ['#30202c', '#483243', '#6f5062', '#907080'] : obsidian
  if (frame === 11) {
    for (const [x, y, s] of [[12, 72, 18], [24, 74, 19], [42, 65, 24], [60, 74, 18], [74, 69, 14]]) {
      plate(x, y, s, 13, palette, x)
    }
    gem(54, 68, 8, 12)
    return
  }
  for (const sign of [-1, 1]) {
    const x = 43 + sign * 12 + shift * sign
    const y = 60 + (fallen ? 5 : shift * sign)
    plate(x - 9, y - 5, 20, 21, palette, sign + 4)
    plate(x - 10, y + 8, 20, 15, palette, sign + 7)
    plate(x - 12, y + 18, 25, 9, palette, 9)
  }
  const y = 24 + rise
  const x = 47 + Math.sign(shift) * 2
  plate(x - 21, y + 25, 43, 17, palette, 10)
  plate(x - 27, y + 3, 55, 34, palette, 3)
  plate(x - 18, y + 9, 17, 19, palette, 2)
  plate(x + 4, y + 8, 18, 20, palette, 5)
  for (const sign of [-1, 1]) {
    const arm = x + sign * (raised ? 30 : fallen ? 36 : 31)
    const top = y + (raised ? -5 : 1) + shift * sign
    plate(arm - 12, top, 25, 20, palette, 5 + sign)
    gem(arm - sign * 3, top - 10, 12, 20, raised)
    gem(arm + sign * 5, top - 5, 7, 12)
    const [reach, lift] = (sign < 0 ? pose?.left : pose?.right) ?? [0, 0]
    const fistX = arm + sign * (raised ? 2 : frame === 7 ? 6 : 3) + reach
    const fistY = top + (raised ? -11 : fallen ? 13 : 28) + lift
    plate(arm - 9, top + 11, 18, 19, palette, sign + 8)
    if (pose) line(arm, top + 13, fistX, fistY + 9, palette[1], 10)
    plate(fistX - 11, fistY, 24, 21, palette, 6)
    for (let j = 0; j < 3; j++) line(fistX - 5 + j * 5, fistY + 15, fistX - 5 + j * 5, fistY + 19, ink)
    gem(fistX + sign * 4, fistY - 3, 8, 13, raised)
    line(x + sign * 5, y + 26, x + sign * 13, y + 21, '#d44757')
    line(x + sign * 13, y + 21, x + sign * 19, y + 22, '#813145')
  }
  gem(x + 1, y + 17, 16, 18, raised || frame === 7)
  plate(x - 11, y - 12, 25, 24, palette, 2)
  plate(x - 6, y + 3, 16, 10, palette, 4)
  line(x - 8, y + 1, x + 11, y + 1, ink, 5)
  line(x - 5, y + 2, x - 1, y + 3, '#ff8d83', 2)
  line(x + 4, y + 3, x + 8, y + 2, '#ff8d83', 2)
  line(x + 2, y - 11, x + 6, y - 4, '#9b3947')
}

function humanoid(frame, type) {
  const stride = [0, -5, -2, 5, 2, 0, 2, 1, 0, 0, 0, 0][frame]
  const bob = [0, -1, 2, -1, 2, 2, -2, 4, -1, 11, 22, 29][frame]
  const x = 48 + (frame === 6 ? 5 : 0)
  const y = 23 + bob
  const skeleton = type === 'guardian' || type === 'elite'
  const knight = type === 'knight'
  const mage = type === 'mage'
  const cult = type === 'cultist'
  const palette = skeleton ? oldBone : iron
  const red = type === 'elite' ? '#803b31' : cloth[1]
  if (frame === 11) {
    plate(28, 69, 31, 11, skeleton ? oldBone : cloth, 4)
    plate(53, 62, 16, 16, palette, 5)
    return
  }
  if (!skeleton || type === 'elite') {
    poly(ink, [x - 17, y + 14], [x + 13, y + 13], [x + 16, 73], [x + 10, 69],
      [x + 2, 78], [x - 8, 73], [x - 22 + stride, 82], [x - 26 + stride, 72])
    poly(red, [x - 16, y + 16], [x + 10, y + 15], [x + 12, 69], [x - 2, 74], [x - 21 + stride, 79], [x - 23 + stride, 71])
    poly(cloth[2], [x - 14, y + 16], [x - 5, y + 18], [x - 11, 61], [x - 19 + stride, 76], [x - 20 + stride, 70])
    line(x - 12, y + 26, x - 17 + stride, 70, cloth[3])
  }
  for (const sign of [-1, 1]) {
    const foot = x + sign * 7 + stride * sign
    const hip = x + sign * 6
    const heel = 77 + (sign * stride > 0 ? -3 : 0)
    line(hip, y + 35, foot, heel, ink, 8)
    if (skeleton) {
      line(hip, y + 36, foot, heel, '#b8a98c', 3)
      line(hip + 2, y + 36, foot + 2, heel, '#685d50', 2)
    } else plate(foot - 4, heel - 12, 10, 15, palette, 4)
    poly(ink, [foot - 4, heel], [foot + 3, heel - 2], [foot + 7, heel + 2], [foot + 7, heel + 6], [foot - 5, heel + 6])
    line(foot - 3, heel + 2, foot + 5, heel + 2, skeleton ? '#a9997b' : '#626974', 2)
  }
  plate(x - 13, y + 14, 27, 25, skeleton ? iron : palette, 3)
  plate(x - 21, y + 14, 14, 15, knight || skeleton ? palette : cloth, 2)
  const handX = x + (frame === 6 ? 25 : frame === 5 ? 12 : 17)
  const handY = y + (frame === 6 ? 20 : frame === 5 ? 9 : 32) - stride / 2 | 0
  line(x + 10, y + 19, handX, handY, ink, 9)
  line(x + 11, y + 19, handX, handY, knight ? '#626e79' : skeleton ? '#b9a98e' : cloth[2], 5)
  plate(handX - 4, handY - 2, 9, 8, palette, 4)
  if (skeleton) {
    for (let rib = 0; rib < 4; rib++) {
      const ry = y + 19 + rib * 4
      line(x - 9 + rib, ry, x, ry + 3, '#cfbea0', 2)
      line(x, ry + 3, x + 9 - rib, ry, '#aa997d', 2)
    }
    plate(x - 9, y - 3, 18, 20, oldBone, 5)
    line(x - 6, y + 5, x - 2, y + 5, ink, 4)
    line(x + 2, y + 5, x + 5, y + 5, ink, 4)
    line(x - 4, y + 12, x + 5, y + 12, '#4a3f39', 2)
    plate(x - 23, y + 25, 16, 22, type === 'elite' ? cloth : iron, 4)
    line(x - 18, y + 30, x - 13, y + 41, '#b1a284', 2)
    line(handX, handY + 2, handX + 7, handY - 17, '#b5b2ab', 3)
  } else if (knight) {
    poly(cloth[2], [x - 3, y - 7], [x + 4, y - 13], [x + 13, y - 12], [x + 16, y - 8], [x + 22 + stride, y - 5], [x + 14, y - 2])
    plate(x - 9, y - 7, 20, 25, iron, 8)
    line(x - 6, y + 3, x + 9, y + 5, ink, 4)
    line(x - 2, y + 5, x + 7, y + 6, '#c6955d')
    for (let vent = 0; vent < 3; vent++) line(x + vent * 3, y + 9, x + vent * 3, y + 12, '#252430')
  } else {
    poly(ink, [x - 14, y + 8], [x - 11, y - 4], [x - 4, y - 11], [x + 6, y - 10], [x + 11, y - 4], [x + 13, y + 10], [x + 6, y + 17], [x - 8, y + 17])
    poly(cult ? '#843d3b' : '#9c3859', [x - 12, y + 7], [x - 9, y - 4], [x - 3, y - 9], [x + 6, y - 8], [x + 10, y - 3], [x + 1, y - 1], [x - 4, y + 13], [x - 8, y + 14])
    poly(mage ? '#a6806f' : '#271f27', [x, y + 2], [x + 7, y], [x + 8, y + 8], [x + 3, y + 12], [x - 2, y + 9])
    line(x + 2, y + 4, x + 7, y + 3, mage ? '#ffe1c0' : '#edad67')
    line(x - 8, y + 16, x + 8, y + 20, '#b0576b', 2)
    if (mage) gem(x + 1, y + 21, 8, 11, frame === 6)
    if (cult) {
      poly('#392737', [handX - 7, handY - 5], [handX + 2, handY - 9], [handX + 12, handY - 7], [handX + 8, handY + 3], [handX, handY + 5])
      line(handX - 5, handY - 5, handX + 7, handY - 7, '#debc85', 3)
    }
  }
  line(x - 10, y + 36, x + 8, y + 36, '#8e6e49', 2)
  pixel(x, y + 37, '#ecc78e')
}

function slime(frame) {
  const height = [23, 28, 33, 26, 18, 24, 33, 21, 24, 17, 11, 6][frame]
  const y = 81 - height
  const w = Math.floor(27 - height / 5)
  poly(ink, [48 - w - 2, 79], [49 - w, y + 13], [43 - w / 2 | 0, y + 3], [48, y], [57, y + 3], [48 + w, y + 13], [49 + w, 78], [55, 84], [34, 84])
  poly('#702441', [49 - w, 78], [51 - w, y + 14], [43 - w / 2 | 0, y + 4], [48, y + 2], [57, y + 5], [47 + w, y + 14], [47 + w, 77], [54, 82], [35, 82])
  poly('#a93957', [52 - w, y + 19], [45 - w / 2 | 0, y + 6], [48, y + 3], [57, y + 7], [42 + w, y + 16], [52, y + 19], [43, y + 15])
  for (const [dx, dy, s] of [[-10, 8, 5], [-6, 5, 7], [7, 11, 4], [12, 16, 2], [-13, 17, 2]]) {
    if (dy + 5 < height) line(48 + dx, y + dy, 48 + dx + s, y + dy - 1, '#e27b81', 2)
  }
  if (height > 17) {
    line(40, 72, 44, 72, '#ffd0a6', 3)
    line(51, 72, 54, 71, '#ffd0a6', 3)
  }
}

function bat(frame) {
  const lift = [4, -12, -23, -4, 12, 2, -18, 6, 5, 9, 15, 18][frame]
  const y = frame >= 9 ? 48 + 5 * (frame - 9) : 51 + (lift >> 3)
  for (const sign of [-1, 1]) {
    const tip = frame >= 9 ? 24 : 37
    const wing = (color, ...p) => poly(color, ...p.map(([dx, dy]) => [48 + sign * dx, y + dy]))
    wing(ink, [6, 0], [14, lift / 2 - 8 | 0], [tip, lift - 6], [tip - 7, lift + 11], [24, lift + 8], [15, 13], [11, 8])
    wing('#372c53', [7, 1], [15, lift / 2 - 6 | 0], [tip - 3, lift - 4], [tip - 10, lift + 8], [23, lift + 6], [15, 10])
    wing('#54416a', [8, 2], [16, lift / 2 - 4 | 0], [tip - 3, lift - 4], [23, lift + 3], [15, 10])
    line(48 + sign * 8, y + 2, 48 + sign * (tip - 3), y + lift - 4, '#987087')
    line(48 + sign * 12, y + 4, 48 + sign * 23, y + lift + 6, '#ae637d')
  }
  plate(39, y - 3, 18, 23, ['#292137', '#463054', '#735071', '#a57991'], 3)
  poly('#754365', [38, y], [38, y - 12], [46, y - 4], [53, y - 5], [59, y - 12], [57, y + 1])
  line(43, y + 6, 46, y + 6, '#ffd599', 2)
  line(51, y + 6, 54, y + 6, '#ffd599', 2)
  line(45, y + 12, 51, y + 12, ink, 2)
}

const painters = [slime, bat, f => humanoid(f, 'guardian'), f => humanoid(f, 'cultist'),
  f => humanoid(f, 'elite'), f => golem(f, true), f => golem(f, false), f => humanoid(f, 'mage'),
  f => humanoid(f, 'knight'), f => {
    const pose = golemPoses[f]
    if (pose) golem(pose.base, false, pose)
  }]
for (let row = 0; row < rows; row++) {
  oy = row * cell
  for (let f = 0; f < columns; f++) {
    ox = f * cell
    painters[row](f)
  }
}

function chunk(type, bytes) {
  const data = Buffer.concat([Buffer.from(type), bytes])
  const count = Buffer.alloc(4)
  const crc = Buffer.alloc(4)
  count.writeUInt32BE(bytes.length)
  let check = 0xffffffff
  for (const byte of data) {
    check ^= byte
    for (let bit = 0; bit < 8; bit++) check = (check >>> 1) ^ (check & 1 ? 0xedb88320 : 0)
  }
  crc.writeUInt32BE((check ^ 0xffffffff) >>> 0)
  return Buffer.concat([count, data, crc])
}
const header = Buffer.alloc(13)
header.writeUInt32BE(width)
header.writeUInt32BE(height, 4)
header[8] = 8
header[9] = 6
const png = Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', header),
  chunk('IDAT', deflateSync(pixels, { level: 9 })), chunk('IEND', Buffer.alloc(0))])
fs.writeFileSync(path.join(__dirname, '../src/assets/crypt-actors.png'), png)
