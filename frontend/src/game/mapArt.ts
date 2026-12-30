import type { MapDefinition } from './maps'

// Terrain is painted once per map at half world resolution. Coordinates and
// silhouettes are derived from the very same grid used by collisions.
export function paintTileMap(ctx: CanvasRenderingContext2D, map: MapDefinition) {
  const size = map.tileSize / 2
  const { columns, rows, tiles, tileset } = map
  const solidAt = (x: number, y: number) => x >= 0 && y >= 0 && x < columns && y < rows
    && tileset[tiles[y * columns + x]].solid
  // Stable tile variants, independent of the seed and simulation RNG.
  const variant = (x: number, y: number) => (Math.imul(x + 1, 73856093) ^ Math.imul(y + 1, 19349663)) >>> 0
  const rect = (color: string, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
  }

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const tile = tileset[tiles[row * columns + col]]
      const x = col * size, y = row * size
      const hash = variant(col, row)
      const half = Math.floor(size / 2)
      rect(tile.color, x, y, size, size)
      if (tile.solid) {
        // High-contrast edge and a dark masonry face are exclusive to blockers.
        rect('#17141e', x, y + half, size, size - half)
        rect(tile.color, x + 1, y + half, size - 2, Math.max(1, size - half - 3))
        rect('#181722', x + half, y + half, 1, size - half)
        rect(tile.accent, x + 1, y + 1, size - 2, 1)
        rect(tile.accent, x + 1, y + half - 1, size - 2, 1)
        rect('#17141e', x + hash % Math.max(2, half), y + 2, 1, Math.max(1, half - 3))
        if (!solidAt(col, row - 1)) rect(tile.accent, x, y, size, 2)
        if (!solidAt(col - 1, row)) rect('#9a877a', x, y, 1, size)
        if (!solidAt(col + 1, row)) rect('#100e16', x + size - 2, y, 2, size)
        if (!solidAt(col, row + 1)) rect('#100e16', x, y + size - 2, size, 2)
      } else {
        // Walkable worn paving: very shallow joints and sparing highlights.
        rect('#1d1c25', x, y + size - 1, size, 1)
        rect('#1d1c25', x + ((row & 1) ? size - 1 : 0), y, 1, size)
        if (hash % 3 === 0) {
          rect(tile.accent, x + 3, y + 3 + hash % 4, Math.max(1, half - 2), 1)
          rect('#22212b', x + half - 1, y + half + 2, 3, 1)
        }
        if (hash % 11 === 0) {
          rect('#382b36', x + 3, y + half + 2, 2, 2)
          rect('#59404b', x + 4, y + half + 1, 1, 1)
        }
      }
    }
  }

  // Engraved floor seals are landmarks, not additional blocking geometry.
  // Their small shapes stay within the tile footprint and avoid fake walls.
  for (const point of map.pointsOfInterest) {
    const x = Math.round(point.x / 2), y = Math.round(point.y / 2)
    const color = point.kind === 'altar' ? '#aa595a' : point.kind === 'gate' ? '#a58b62' : '#687d86'
    const ring = Math.max(5, Math.floor(size / 2) - 1)
    // Stepped octagon, mirrored corners and four inward notches.
    rect(color, x - ring + 2, y - ring, ring * 2 - 3, 1)
    rect(color, x - ring + 2, y + ring, ring * 2 - 3, 1)
    rect(color, x - ring, y - ring + 2, 1, ring * 2 - 3)
    rect(color, x + ring, y - ring + 2, 1, ring * 2 - 3)
    for (const sign of [-1, 1]) {
      rect(color, x + sign * (ring - 1), y - ring + 1, 1, 1)
      rect(color, x + sign * (ring - 1), y + ring - 1, 1, 1)
    }
    if (point.kind === 'altar') {
      rect('#71383f', x - 1, y - 3, 3, 7)
      rect('#c07670', x - 2, y - 1, 5, 3)
      rect('#e0b0a0', x, y, 1, 1)
    } else if (point.kind === 'gate') {
      rect(color, x - 3, y - 3, 1, 7)
      rect(color, x + 3, y - 3, 1, 7)
      rect('#bda47e', x - 2, y - 4, 5, 1)
      rect(color, x - 2, y + 2, 5, 1)
    } else {
      rect(color, x - 1, y - 4, 3, 2)
      rect('#9faeb1', x, y - 2, 1, 5)
      rect(color, x - 3, y - 1, 7, 1)
      rect(color, x - 2, y + 3, 5, 1)
    }
  }
}
