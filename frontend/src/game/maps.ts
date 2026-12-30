import rules from './rules.json'
import type { EnemyKind } from './survival'
import type { Vector } from './movement'

export type MapId = 'classic' | 'ruinedCloister'
export type Tile = { color: string; accent: string; solid: boolean }
export type Rect = { x: number; y: number; width: number; height: number }
export type Region = Rect & { id: string; name: string; neighbors: string[]; tile: string }
export type PointOfInterest = Vector & { id: string; name: string; kind: 'altar' | 'statue' | 'gate' }
export type Wave = Omit<(typeof rules.waves)[number], 'pool'> & { pool: EnemyKind[] }
type SpawnStats = { health?: number; speed?: number; damage?: number }
type Camera = { viewWidth: number; viewHeight: number; spawnViewHeight: number; minX: number; minY: number; maxX: number; maxY: number }
type MapSource = {
  id: MapId; name: string; description: string; width: number; height: number; tileSize: number
  bounds: { min: Vector; max: Vector }; start: Vector; camera: Camera
  tileset: Record<string, Tile>; regions: Region[]; obstacles: (Rect & { id: string; tile: string })[]
  pointsOfInterest: PointOfInterest[]; waves: Wave[]; bosses: { at: number; kind: EnemyKind }[]
  enemies: Partial<Record<EnemyKind, SpawnStats>>
}
export type MapDefinition = Readonly<MapSource & { columns: number; rows: number; tiles: readonly string[] }>
const a = rules.arena
const tileSize = 32
const camera = (width: number, height: number): Camera => ({
  viewWidth: a.viewWidth, viewHeight: a.viewHeight, spawnViewHeight: a.spawnViewHeight,
  minX: 0, minY: 0, maxX: width, maxY: height,
})
const tileset = {
  stone: { color: '#293034', accent: '#414744', solid: false },
  ash: { color: '#30282d', accent: '#49383d', solid: false },
  moss: { color: '#26312e', accent: '#3c4940', solid: false },
  wall: { color: '#15191f', accent: '#666968', solid: true },
  rubble: { color: '#25232a', accent: '#6f5d53', solid: true },
} satisfies Record<string, Tile>
const waves = rules.waves as Wave[]
const bosses = rules.bosses as MapSource['bosses']
const classic: MapSource = {
  id: 'classic', name: 'Cripta Rubra — Clássico', description: 'Arena original, aberta e sem obstáculos sólidos.',
  width: a.width, height: a.height, tileSize,
  bounds: { min: { x: a.minX, y: a.minY }, max: { x: a.maxX, y: a.maxY } },
  start: { x: a.startX, y: a.startY }, camera: camera(a.width, a.height),
  tileset, regions: [{ id: 'crypt', name: 'Cripta Rubra', x: 0, y: 0, width: a.width, height: a.height, neighbors: [], tile: 'stone' }],
  obstacles: [], pointsOfInterest: [], waves, bosses, enemies: {},
}

const width = 1792, height = 896
const rect = (x: number, y: number, w: number, h: number): Rect =>
  ({ x: x*tileSize, y: y*tileSize, width: w*tileSize, height: h*tileSize })
const barrier = (id: string, x: number, y: number, w: number, h: number, tile = 'wall') =>
  ({ id, ...rect(x,y,w,h), tile })
const ruinedCloister: MapSource = {
  id: 'ruinedCloister', name: 'Claustro das Cinzas', description: 'Mapa de demonstração: três alas conectadas por passagens e pilares sólidos.',
  width, height, tileSize, bounds: { min: { x: 32, y: 32 }, max: { x: width-32, y: height-32 } },
  start: { x: 880, y: 448 }, camera: camera(width,height), tileset,
  regions: [
    { id: 'west', name: 'Pátio das Cinzas', ...rect(0,0,18,28), neighbors: ['crossing'], tile: 'ash' },
    { id: 'crossing', name: 'Galeria do Limiar', ...rect(18,0,20,28), neighbors: ['west','east'], tile: 'stone' },
    { id: 'east', name: 'Jardim Sepulcral', ...rect(38,0,18,28), neighbors: ['crossing'], tile: 'moss' },
  ],
  obstacles: [
    ...[18,38].flatMap(x => [[0,7],[12,4],[21,7]].map(([y,h]) => barrier('wall-'+x+'-'+y,x,y,1,h))),
    barrier('west-pillar', 7, 12, 2, 2, 'rubble'),
    barrier('north-pillar', 26, 6, 2, 2, 'rubble'),
    barrier('south-pillar', 29, 20, 2, 2, 'rubble'),
    barrier('east-pillar', 47, 13, 2, 2, 'rubble'),
  ],
  pointsOfInterest: [
    { id: 'altar', name: 'Altar de Cinzas', kind: 'altar', x: 288, y: 256 },
    { id: 'statue', name: 'Estátua do Limiar', kind: 'statue', x: 896, y: 448-96 },
    { id: 'gate', name: 'Portal Sepulcral', kind: 'gate', x: 1504, y: 640 },
  ],
  waves: waves.map((wave,i) => i === 0 ? { ...wave, pool: ['slime','slime','bat'] } : wave),
  bosses, enemies: {},
}

function freezeDeep<T>(value:T):T {
  if(value && typeof value==='object') {
    for(const child of Object.values(value)) freezeDeep(child)
    Object.freeze(value)
  }
  return value
}
function compile(source: MapSource): MapDefinition {
  const { width, height, tileSize, tileset, regions, obstacles, pointsOfInterest, waves, bosses } = source
  const columns = width/tileSize, rows = height/tileSize
  if (tileSize<16 || tileSize%2 || !Number.isInteger(columns) || !Number.isInteger(rows) || columns < 1 || rows < 1) throw Error('Invalid map dimensions')
  const tiles = Array<string>(columns*rows).fill('')
  function paint(r: Rect, tile: string, solid: boolean) {
    if (!Object.hasOwn(tileset,tile) || tileset[tile].solid !== solid
      || [r.x,r.y,r.width,r.height].some(v=>!Number.isInteger(v/tileSize))
      || r.x<0 || r.y<0 || r.width<=0 || r.height<=0 || r.x+r.width>width || r.y+r.height>height) throw Error('Invalid map rectangle')
    for (let y=r.y/tileSize;y<(r.y+r.height)/tileSize;y++) for (let x=r.x/tileSize;x<(r.x+r.width)/tileSize;x++) {
      const index=y*columns+x
      if (solid ? tileset[tiles[index]]?.solid : tiles[index]) throw Error('Overlapping map rectangles')
      tiles[index]=tile
    }
  }
  const ids = new Set(regions.map(r=>r.id))
  if (!regions.length || ids.size!==regions.length) throw Error('Invalid regions')
  for (const region of regions) {
    if (region.neighbors.some(id=>id===region.id || !regions.some(r=>r.id===id&&r.neighbors.includes(region.id)))) throw Error('Invalid region links')
    paint(region,region.tile,false)
  }
  if (tiles.some(tile=>!tile)) throw Error('Uncovered map tiles')
  for (const obstacle of obstacles) paint(obstacle,obstacle.tile,true)
  // A declared region link needs an actual open tile crossing on a shared edge.
  const seen=new Set<string>([regions[0].id]), queue=[regions[0]]
  const walkable=(x:number,y:number)=>!tileset[tiles[y*columns+x]].solid
  for(let i=0;i<queue.length;i++) for(const id of queue[i].neighbors){
    const a=queue[i],b=regions.find(r=>r.id===id)!
    let open=false
    if(a.x+a.width===b.x||b.x+b.width===a.x){
      const x=Math.max(a.x,b.x)/tileSize
      for(let y=Math.max(a.y,b.y)/tileSize;y<Math.min(a.y+a.height,b.y+b.height)/tileSize;y++)
        if(walkable(x-1,y)&&walkable(x,y))open=true
    }
    if(a.y+a.height===b.y||b.y+b.height===a.y){
      const y=Math.max(a.y,b.y)/tileSize
      for(let x=Math.max(a.x,b.x)/tileSize;x<Math.min(a.x+a.width,b.x+b.width)/tileSize;x++)
        if(walkable(x,y-1)&&walkable(x,y))open=true
    }
    if(!open)throw Error('Region link has no open passage')
    if(!seen.has(id)){seen.add(id);queue.push(b)}
  }
  if(seen.size!==regions.length)throw Error('Disconnected map regions')
  const c=source.camera, {min,max}=source.bounds
  if(min.x<0||min.y<0||max.x>width||max.y>height||min.x>=max.x||min.y>=max.y ||
    c.minX<0||c.minY<0||c.maxX>width||c.maxY>height||c.viewWidth<=0||c.viewHeight<=0||c.spawnViewHeight<=0||
    c.viewWidth>c.maxX-c.minX||Math.max(c.viewHeight,c.spawnViewHeight)>c.maxY-c.minY)throw Error('Invalid map bounds')
  const free = (p: Vector) => p.x>=source.bounds.min.x && p.x<=source.bounds.max.x &&
    p.y>=source.bounds.min.y && p.y<=source.bounds.max.y && !tileset[tiles[Math.floor(p.y/tileSize)*columns+Math.floor(p.x/tileSize)]]?.solid
  if (!free(source.start) || pointsOfInterest.some(p=>!free(p)) || new Set(pointsOfInterest.map(p=>p.id)).size!==pointsOfInterest.length) throw Error('Blocked map landmark')
  if (!waves.length || waves[0].at!==0 || waves.some((w,i)=>!w.pool.length || w.pool.some(e=>!Object.hasOwn(rules.enemies,e)) ||
    w.interval<=0 || w.count<1 || w.cap<1 || w.cap>rules.survival.enemyLimit || (i>0&&w.at<=waves[i-1].at))) throw Error('Invalid map waves')
  if (bosses.some((b,i)=>!['miniboss','golem'].includes(b.kind) || (i>0&&b.at<=bosses[i-1].at))) throw Error('Invalid map bosses')
  for(const [kind,stats] of Object.entries(source.enemies))
    if(!Object.hasOwn(rules.enemies,kind)||Object.values(stats).some(v=>!Number.isFinite(v)||v<=0))throw Error('Invalid enemy modifiers')
  return freezeDeep(JSON.parse(JSON.stringify({ ...source, columns, rows, tiles })) as MapDefinition)
}
const maps = { classic: compile(classic), ruinedCloister: compile(ruinedCloister) }
export const mapIds = Object.keys(maps) as MapId[]
export const isMapId = (value: unknown): value is MapId => typeof value === 'string' && Object.hasOwn(maps,value)
export function getMap(id: MapId = 'classic'): MapDefinition {
  if (!isMapId(id)) throw Error('Invalid map')
  return maps[id]
}
export const regionAt = (map: MapDefinition, p: Vector) =>
  map.regions.find(r=>p.x>=r.x && p.x<r.x+r.width && p.y>=r.y && p.y<r.y+r.height)
