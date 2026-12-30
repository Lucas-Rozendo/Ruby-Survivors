import rules from './rules.json'
import type { EnemyKind } from './survival'
import type { Vector } from './movement'

export type MapId = 'classic' | 'ruinedCloister' | 'condemnedCemetery'
export type Tile = { color: string; accent: string; solid: boolean }
export type Rect = { x: number; y: number; width: number; height: number }
export type Region = Rect & { id: string; name: string; neighbors: string[]; tile: string }
export type PointOfInterest = Vector & { id: string; name: string; kind: 'altar' | 'statue' | 'gate' | 'chest' | 'secret' }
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
const cemeteryWidth = 2048, cemeteryHeight = 1152
const cemeteryTiles = {
  ...tileset,
  grave: { color: '#393f55', accent: '#68798f', solid: true },
  crypt: { color: '#332741', accent: '#555e73', solid: true },
  yew: { color: '#26352f', accent: '#52604a', solid: true },
} satisfies Record<string, Tile>
const cemetery: MapSource = {
  id: 'condemnedCemetery', name: 'Cemitério dos Condenados',
  description: 'Necrópole esquecida. Siga as velas, abra os baús e restaure o altar para revelar o ossuário secreto.',
  width: cemeteryWidth, height: cemeteryHeight, tileSize,
  bounds: { min: { x: 32, y: 32 }, max: { x: cemeteryWidth-32, y: cemeteryHeight-32 } },
  start: { x: 1040, y: 944 }, camera: camera(cemeteryWidth,cemeteryHeight), tileset: cemeteryTiles,
  regions: [
    { id: 'graves', name: 'O Campo dos Sem-Nome', ...rect(0,0,22,36), neighbors: ['avenue'], tile: 'moss' },
    { id: 'avenue', name: 'Via das Últimas Memórias', ...rect(22,0,20,36), neighbors: ['graves','ossuary'], tile: 'ash' },
    { id: 'ossuary', name: 'Ossuário do Silêncio', ...rect(42,0,22,36), neighbors: ['avenue'], tile: 'moss' },
  ],
  obstacles: [
    barrier('chapel', 28,4,8,4,'crypt'), barrier('west-crypt', 5,5,5,3,'crypt'),
    barrier('east-crypt', 48,5,6,4,'crypt'), barrier('south-crypt', 48,26,5,3,'crypt'),
    barrier('south-chapel', 24,25,4,3,'crypt'),
    ...[7,12,17].flatMap(x => [12,17,22].map(y => barrier(`grave-${x}-${y}`,x,y,1,1,'grave'))),
    ...[46,52,58].flatMap(x => [15,20].map(y => barrier(`grave-${x}-${y}`,x,y,1,1,'grave'))),
    ...[[5,14],[9,19],[14,14],[15,25],[7,28],[9,30],[17,30],[24,18],[26,20],[37,16],[39,18],[36,29],[38,31],[47,17],[50,22],[55,17],[57,23],[51,32]].map(([x,y])=>barrier(`tomb-${x}-${y}`,x,y,1,1,'grave')),
    ...[[2,10],[3,27],[16,5],[18,28],[25,12],[38,24],[44,10],[59,9],[59,26],[56,32],[27,31]].map(([x,y])=>barrier(`yew-${x}-${y}`,x,y,2,2,'yew')),
    ...[[1,2],[12,2],[3,19],[14,32],[35,2],[38,8],[44,29],[60,30],[60,1]].map(([x,y])=>barrier(`ancient-yew-${x}-${y}`,x,y,2,2,'yew')),
    barrier('west-ruin',21,0,1,7), barrier('west-broken',21,13,1,4), barrier('west-south',21,25,1,7),
    barrier('east-ruin',42,0,1,7), barrier('east-broken',42,15,1,5), barrier('east-south',42,28,1,8),
    barrier('secret-north',55,3,7,1), barrier('secret-west',55,4,1,4), barrier('secret-south',55,8,3,1),
  ],
  pointsOfInterest: [
    { id: 'grave-chest', name: 'Baú do Coveiro', kind: 'chest', x: 368, y: 816 },
    { id: 'memory-altar', name: 'Altar da Última Memória', kind: 'altar', x: 1040, y: 336 },
    { id: 'hidden-ossuary', name: 'Ossuário Esquecido', kind: 'secret', x: 1904, y: 208 },
    { id: 'mourning-altar', name: 'Altar da Brasa Fúnebre', kind: 'altar', x: 1616, y: 784 },
  ],
  waves: waves.map((wave,i) => i === 0 ? { ...wave, pool: ['slime','bat','slime'] } : wave),
  bosses, enemies: {},
}
const maps = { classic: compile(classic), ruinedCloister: compile(ruinedCloister), condemnedCemetery: compile(cemetery) }
export const mapIds = Object.keys(maps) as MapId[]
export const isMapId = (value: unknown): value is MapId => typeof value === 'string' && Object.hasOwn(maps,value)
export function getMap(id: MapId = 'classic'): MapDefinition {
  if (!isMapId(id)) throw Error('Invalid map')
  return maps[id]
}
export const regionAt = (map: MapDefinition, p: Vector) =>
  map.regions.find(r=>p.x>=r.x && p.x<r.x+r.width && p.y>=r.y && p.y<r.y+r.height)
