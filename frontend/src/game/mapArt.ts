import { paving, propShadow, sceneryLight } from './sceneryArt'
import type { MapDefinition } from './maps'

// Terrain is painted once per map at half world resolution. Coordinates and
// silhouettes are derived from the very same grid used by collisions.
export function paintTileMap(ctx: CanvasRenderingContext2D, map: MapDefinition) {
  const size = map.tileSize / 2
  const { columns, rows, tiles, tileset } = map
  const tileAt=(x:number,y:number)=>tiles[y*columns+x]
  const variant = (x: number, y: number) => (Math.imul(x + 1, 73856093) ^ Math.imul(y + 1, 19349663)) >>> 0
  const rect = (color: string, x: number, y: number, w: number, h: number) => {
    if(w<=0||h<=0)return
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
  }
  const palettes:Record<string,string[]>={ash:['#35303b','#39343e','#3e3840'],stone:['#323440','#363846','#393b48'],moss:['#30383a','#343b3e','#363e40']}
  for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
    const id=tileAt(col,row),tile=tileset[id],x=col*size,y=row*size,n=variant(col,row)
    const tones=palettes[id]??palettes.stone
    paving(rect,x,y,size,size,tones,'#292b35','#444653')
    if(tile.solid)continue
    for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){
      if(col+dx<0||col+dx>=columns||row+dy<0||row+dy>=rows)continue
      const other=tileAt(col+dx,row+dy)
      if(other===id||!palettes[other])continue
      for(let j=0;j<size;j+=3){const depth=2+variant(col*size+j,row)%4
        rect(palettes[other][n%3],x+(dx<0?0:dx>0?size-depth:j),y+(dy<0?0:dy>0?size-depth:j),dx?depth:2,dy?depth:2)}
    }
    if(n%13===0){rect('#272a35',x+4,y+11,9,2);rect(id==='moss'?'#485249':'#49424b',x+5,y+9,5,2);rect('#574c55',x+6,y+9,2,1)}
  }
  for(const ob of map.obstacles)propShadow(rect,ob.x/2,ob.y/2,ob.width/2,ob.height/2)
  for(const ob of map.obstacles){
    const x=ob.x/2,y=ob.y/2,w=ob.width/2,h=ob.height/2,n=variant(x,y)
    rect('#202230',x,y,w,h)
    paving(rect,x+1,y+1,w-2,h-5,['#464555','#4d4b5d','#424252'],'#333342','#5f6073')
    rect('#747586',x+1,y+1,w-2,1);rect('#57586b',x+1,y+2,2,h-6)
    rect('#292938',x+2,y+h-5,w-4,4);rect('#1b1c29',x+w-2,y+1,2,h-1)
    if(ob.tile==='rubble'){
      rect('#292938',x+4,y+3,w-8,h-8);rect('#5b5b6e',x+5,y+4,w-10,3);rect('#434454',x+6,y+7,w-12,h-15)
      rect('#292939',x+w/2,y+9,2,h-17);rect('#69697a',x+7,y+7,2,h-16)
    }else{
      for(let j=8;j<h-5;j+=16){rect('#343747',x+4,y+j,8,4);rect('#6a6572',x+3,y+j,1,4)}
    }
    if(n%3!==0&&h>=22){const lx=x+w/2-1,ly=y+h-8
      rect('#4a3639',lx-3,ly+3,8,2);rect('#8c6c53',lx,ly,3,4);rect('#c99a64',lx,ly-2,2,3);sceneryLight(ctx,lx,ly-2)}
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
