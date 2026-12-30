import { clamp } from './movement'
import type { Vector } from './movement'
import type { MapDefinition } from './maps'

const epsilon = 1e-5
// Solid tiles are compiled into rectangles. Expand by the actor radius to model
// a conservative square footprint; sweep the entire segment, not only its endpoint.
export function wallFraction(map: MapDefinition, from: Vector, to: Vector, radius = 0) {
  let hit = 1
  const dx = to.x-from.x, dy = to.y-from.y
  for (const r of map.obstacles) {
    const left=r.x-radius, right=r.x+r.width+radius, top=r.y-radius, bottom=r.y+r.height+radius
    if (Math.max(from.x,to.x)<=left || Math.min(from.x,to.x)>=right ||
      Math.max(from.y,to.y)<=top || Math.min(from.y,to.y)>=bottom) continue
    const ax=dx ? (left-from.x)/dx : -Infinity, bx=dx ? (right-from.x)/dx : Infinity
    const ay=dy ? (top-from.y)/dy : -Infinity, by=dy ? (bottom-from.y)/dy : Infinity
    const entry=Math.max(0,Math.min(ax,bx),Math.min(ay,by))
    const exit=Math.min(1,Math.max(ax,bx),Math.max(ay,by))
    if (entry<exit) hit=Math.min(hit,entry)
  }
  return hit
}

export function freeAt(map: MapDefinition, p: Vector, radius: number) {
  const { min,max }=map.bounds
  return p.x>=min.x && p.x<=max.x && p.y>=min.y && p.y<=max.y &&
    !map.obstacles.some(r=>p.x>r.x-radius && p.x<r.x+r.width+radius &&
      p.y>r.y-radius && p.y<r.y+r.height+radius)
}
export function moveBody(map: MapDefinition, from: Vector, wanted: Vector, radius: number): Vector {
  const { min,max }=map.bounds
  const x=clamp(wanted.x,min.x,max.x), y=clamp(wanted.y,min.y,max.y)
  if (!map.obstacles.length) return {x,y}
  const fx=wallFraction(map,from,{x,y:from.y},radius)
  const nextX=from.x+(x-from.x)*(fx<1?Math.max(0,fx-epsilon):1)
  const fy=wallFraction(map,{x:nextX,y:from.y},{x:nextX,y},radius)
  return {x:nextX,y:from.y+(y-from.y)*(fy<1?Math.max(0,fy-epsilon):1)}
}

type Field = { free: Uint8Array; distances: Int32Array; queue: Int32Array; root: number }
export type Navigation = Map<number,Field>
export function createNavigation(): Navigation { return new Map() }
const cell = (map: MapDefinition,p: Vector) =>
  clamp(Math.floor(p.y/map.tileSize),0,map.rows-1)*map.columns+clamp(Math.floor(p.x/map.tileSize),0,map.columns-1)
const center = (map: MapDefinition,index: number): Vector =>
  ({x:(index%map.columns+.5)*map.tileSize,y:(Math.floor(index/map.columns)+.5)*map.tileSize})
function neighbours(map: MapDefinition,index:number) {
  const x=index%map.columns, y=Math.floor(index/map.columns)
  return [x>0?index-1:-1,x+1<map.columns?index+1:-1,y>0?index-map.columns:-1,y+1<map.rows?index+map.columns:-1]
}
function fieldFor(map: MapDefinition,nav: Navigation,radius:number,target: Vector) {
  let field=nav.get(radius)
  if (!field) {
    const size=map.columns*map.rows
    field={free:Uint8Array.from({length:size},(_,i)=>Number(freeAt(map,center(map,i),radius))),
      distances:new Int32Array(size),queue:new Int32Array(size),root:-1}
    nav.set(radius,field)
  }
  let root=cell(map,target)
  if (!field.free[root]) {
    let best=Infinity
    for(let i=0;i<field.free.length;i++) if(field.free[i]) {
      const p=center(map,i),distance=(p.x-target.x)**2+(p.y-target.y)**2
      if(distance<best){best=distance;root=i}
    }
  }
  if(field.root===root)return field
  field.root=root;field.distances.fill(-1)
  if(!field.free[root])return field
  let tail=1;field.queue[0]=root;field.distances[root]=0
  for(let head=0;head<tail;head++){
    const i=field.queue[head]
    for(const j of neighbours(map,i)) if(j>=0&&field.free[j]&&field.distances[j]<0){
      field.distances[j]=field.distances[i]+1;field.queue[tail++]=j
    }
  }
  return field
}
// One reverse flow field per footprint size; shared by the whole horde and
// recomputed only when the target navigable tile changes.
export function routeTarget(map:MapDefinition,nav:Navigation,from:Vector,target:Vector,radius:number):Vector {
  if (!map.obstacles.length || wallFraction(map,from,target,radius)===1) return target
  const field=fieldFor(map,nav,radius,target), i=cell(map,from)
  const distance=field.distances[i]
  // A large actor can occupy the free edge of a cell whose center is blocked.
  // Locate a visible navigable neighbor before following the field.
  let best=-1,score=Infinity
  for(const j of [i,...neighbours(map,i)]) {
    if(j<0||field.distances[j]<0|| (distance>=0&&field.distances[j]>=distance&&j!==i))continue
    const p=center(map,j)
    if(wallFraction(map,from,p,radius)<1)continue
    const value=field.distances[j]
    if(value<score){score=value;best=j}
  }
  return best<0?target:center(map,best)
}
