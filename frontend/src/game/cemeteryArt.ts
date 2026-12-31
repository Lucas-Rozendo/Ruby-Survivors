import { paving, propShadow, sceneryLight } from './sceneryArt'
import type { MapDefinition } from './maps'
import type { Exploration } from './cemeteryExploration'
import { vigilTicks } from './cemeteryExploration'

type Painter = (color: string, x: number, y: number, w: number, h: number) => void
const hash = (x: number, y: number) => (Math.imul(x+17, 73856093)^Math.imul(y+31,19349663))>>>0
const painter = (ctx: CanvasRenderingContext2D): Painter => (color,x,y,w,h) => {
  ctx.fillStyle=color; ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
}

// Reusable 16x16 ground tiles. Variants use a fixed seed and integral pixels.
export const cemeteryGroundTiles = ['grass','earth','flagstone','edge'] as const
export function paintCemeteryTile(r: Painter, kind: typeof cemeteryGroundTiles[number], x: number, y: number, variant: number) {
  const stone = kind === 'flagstone' || kind === 'edge'
  const grasses=['#262e2c','#28302e','#29312d','#2a322e','#292e30','#2b322e','#272e2d','#29302d']
  r(stone?'#25283c':kind==='earth'?'#30282e':grasses[variant%8],x,y,16,16)
  if (stone) {
    paving(r,x,y,16,16,['#363b4c','#383c4b','#3b4050','#35394a'],'#2d303f','#454b5b')
    if(kind==='edge') {
      for(let j=0;j<4;j++){const edge=2+hash(variant,j)%5;r(grasses[variant%8],x,y+j*4,edge,4);r('#3c473d',x+edge,y+j*4+2,2,1)}
    }
  } else {
    for(let i=0;i<5;i++) {
      const h=hash(variant+i,i*7), px=x+h%14,py=y+(h>>>8)%14
      r(kind==='earth'?'#42343a':'#354139',px,py,2+(h%2),1)
      if(i%3===0)r(kind==='earth'?'#221e29':'#465449',px,Math.max(y,py-1),1,2)
    }
    if(variant%7===0){r('#50404d',x+7,y+9,2,1);r('#81546a',x+8,y+8,1,1)}
  }
}

function grave(r:Painter,x:number,y:number,v:number) {
  r('#171923',x+1,y+7,15,8);r('#303341',x+1,y+6,12,7);r('#51566a',x+2,y+6,11,2)
  r('#25283c',x+4,y+1,8,10);r('#393f55',x+3,y+3,9,7);r('#555e73',x+5,y,5,2)
  r('#68798f',x+4,y+2,1,6);r('#68798f',x+6,y+3,3,1)
  r('#211d2c',x+7,y+5,1,4);r('#211d2c',x+6,y+6,3,1)
  if(v%2===0){r('#415047',x+1,y+10,3,2);r('#9c6a50',x+13,y+9,1,3)}
  if(v%3===0){r('#68798f',x+7,y,2,4);r('#555e73',x+5,y+2,6,2)}
  if(v%3===1){r('#332741',x+1,y+11,12,3);r('#555e73',x+2,y+10,11,1);r('#734231',x+11,y+11,1,2)}
}
function yew(r:Painter,x:number,y:number,w:number,h:number,v:number) {
  const cx=x+w/2
  r('#181b23',x+3,y+h-9,w-3,8);r('#493b40',cx-2,y+h-13,5,12);r('#6b5350',cx-2,y+h-12,1,10)
  for(let j=0;j<4;j++){
    const top=y+j*5, half=7+j*2, shift=j%2===0?-1:1
    for(let i=0;i<11;i++){
      const span=Math.min(half,3+Math.floor(i*half/10)), left=cx-span+shift
      r('#171e24',left,top+i,span*2+2,1)
      r(j%2?'#293b35':'#34453b',left+1,top+i,Math.max(1,span*2-2),1)
      r('#27312e',cx+1,top+i,Math.max(1,span-2),1)
      if(i%3===0)r('#53604b',left+1,top+i,Math.max(1,span-1),1)
    }
  }
  for(let i=0;i<15;i++){const a=hash(v,i);r(i%4===0?'#637052':'#465447',cx-7+a%12,y+5+(a>>>9)%16,2,1)}
}
function masonry(r:Painter,x:number,y:number,w:number,h:number) {
  r('#17141e',x,y,w,h)
  r('#393f55',x+1,y+1,w-2,h-4)
  for(let j=0;j<h-4;j+=8){
    r('#242638',x+1,y+j+7,w-2,1)
    for(let i=3+(j%16?5:0);i<w-2;i+=11)r('#25283c',x+i,y+j+1,1,6)
  }
  r('#68798f',x+1,y+1,w-2,2);r('#555e73',x+1,y+3,2,h-6)
  for(let j=4;j<h-3;j+=13){r('#435046',x+1,y+j,4,3);r('#53604b',x+2,y+j,2,1);r('#282d38',x+w-4,y+j+2,2,4)}
}
function crypt(r:Painter,x:number,y:number,w:number,h:number) {
  r('#1a1b25',x+5,y+h-15,w-4,14)
  const roofH=Math.floor(h*.53), front=y+roofH
  masonry(r,x+3,front,w-6,h-roofH-6)
  // Slate roof with a stepped gable, ridgeline and staggered shingle courses.
  for(let i=0;i<roofH;i++){
    const inset=Math.floor((roofH-i-1)*w/(roofH*3))
    r('#1c192d',x+inset, y+i, w-2*inset,1)
    r(i%7===0?'#555e73':'#332f47',x+inset+2,y+i,w-2*inset-4,1)
    r(i%7===0?'#3b3b50':'#28273c',x+Math.floor(w/2),y+i,Math.max(1,Math.floor(w/2)-inset-2),1)
    r('#68798f',x+inset+1,y+i,1,1)
  }
  for(let i=4;i<roofH-3;i+=7){
    const inset=Math.floor((roofH-i-1)*w/(roofH*3))
    for(let j=inset+7+(i%2)*4;j<w-inset-5;j+=11){
      r('#25283c',x+j,y+i,1,4);r('#414358',x+j+1,y+i,5,1)
      if(hash(x+j,y+i)%4===0)r('#555e73',x+j+2,y+i+1,3,1)
    }
  }
  r('#555e73',x+1,front-1,w-2,3)
  for(const dx of [8,w-13]){r('#25283c',x+dx,front+2,6,h-roofH-9);r('#68798f',x+dx,front+2,2,h-roofH-9);r('#555e73',x+dx-1,front+2,8,2)}
  const cx=x+Math.floor(w/2), doorH=h-roofH-10
  for(const sign of [-1,1]){
    const wx=cx+sign*Math.floor(w*.25);r('#555e73',wx-4,front+7,8,11);r('#17141e',wx-2,front+9,4,7);r('#734231',wx-1,front+12,2,3)
    r('#39483d',wx+sign*4,front+12,3,5);r('#53604b',wx+sign*5,front+13,2,2)
  }
  r('#68798f',cx-10,front+3,20,doorH+4)
  r('#17141e',cx-7,front+7,14,doorH)
  r('#17141e',cx-4,front+4,8,5);r('#511931',cx-1,front+9,2,Math.max(1,doorH-5))
  for(let i=0;i<3;i++)r(i%2?'#555e73':'#393f55',cx-14-i*3,y+h-7+i*2,28+i*6,2)
  r('#97203f',cx-3,y+4,7,3);r('#E83A53',cx-1,y+2,3,7);r('#332741',cx,y+2,1,7)
  if(w>=80){r('#68798f',cx-5,y+roofH-12,11,8);r('#1c192d',cx-3,y+roofH-11,7,6);r('#81549f',cx-1,y+roofH-10,3,4)}
}
function candle(r:Painter,x:number,y:number) {
  r('#463339',x-3,y+1,7,3);r('#734231',x-2,y,5,2);r('#CF803B',x,y-4,2,5);r('#FFD489',x,y-5,1,3)
}

export function createCemeteryGroundAtlas() {
  const atlas=document.createElement('canvas');atlas.width=16*8;atlas.height=16*cemeteryGroundTiles.length
  const ar=painter(atlas.getContext('2d')!)
  cemeteryGroundTiles.forEach((kind,i)=>{for(let v=0;v<8;v++)paintCemeteryTile(ar,kind,v*16,i*16,v)})
  return atlas
}

export function paintCemeteryProp(ctx:CanvasRenderingContext2D,kind:string,x:number,y:number,w:number,h:number,variant=0) {
  const r=painter(ctx)
  if(kind==='grave')grave(r,x,y,variant)
  else if(kind==='yew')yew(r,x,y,w,h,variant)
  else if(kind==='crypt')crypt(r,x,y,w,h)
  else masonry(r,x,y,w,h)
}

// Each tile is a reusable 16x16 cell, placed within the collision grid.
export function paintCemetery(ctx:CanvasRenderingContext2D,map:MapDefinition) {
  const r=painter(ctx)
  const atlas=createCemeteryGroundAtlas()
  const pathAt=(x:number,y:number)=>{
    const bend=x<19?1:x>45?-1:0
    return x>=0&&y>=0&&x<map.columns&&y<map.rows&&(
      (x>=30&&x<=34)||(y>=23+bend&&y<=25+bend)||(y>=9-bend&&y<=11-bend)||
      (x>=10+(y>19?1:0)&&x<=12+(y>19?1:0)&&y>=11&&y<=28)||
      (x>=56-(y>16?1:0)&&x<=58-(y>16?1:0)&&y>=8&&y<=25))
  }
  for(let y=0;y<map.rows;y++)for(let x=0;x<map.columns;x++){
    const v=hash(x,y),cluster=hash(Math.floor(x/4),Math.floor(y/3)),path=pathAt(x,y)
    const tile=cluster%11===0&&v%3===0?1:0
    ctx.drawImage(atlas,((cluster+v%3)%8)*16,tile*16,16,16,x*16,y*16,16,16)
    if(!path)continue
    const px=x*16,py=y*16
    paving(r,px,py,16,16,['#363b4c','#383c4b','#3b4050','#35394a'],'#2d303f','#454b5b')
    // Feather only the actual outer edge, on all four sides; intersections keep continuous paving.
    for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]])if(!pathAt(x+dx,y+dy)){
      for(let i=0;i<16;i+=2){
        const n=hash(x*16+i+dx,y*16+i+dy),d=2+n%5
        const xx=px+(dx<0?0:dx>0?16-d:i),yy=py+(dy<0?0:dy>0?16-d:i)
        r('#303633',xx,yy,dx?d:2,dy?d:2)
        const a=xx+(dx<0?d-1:dx>0?0:0),b=yy+(dy<0?d-1:dy>0?0:0)
        r(n%3?'#41483f':'#51484b',a,b,dx?1:2,dy?1:2)
      }
    }
  }
  // Small ground props only; solid silhouettes are exactly the registered blockers.
  for(let y=1;y<map.rows-1;y++)for(let x=1;x<map.columns-1;x++){
    const v=hash(x,y)
    if(map.tileset[map.tiles[y*map.columns+x]].solid)continue
    if(v%19===0){const px=x*16+6,py=y*16+9;r('#3d4940',px-2,py,6,2);r('#53604b',px,py-2,2,4);r('#785365',px-1,py-3,3,1)}
    if(v%31===0){const px=x*16+7,py=y*16+7;r('#1c2929',px-5,py+1,11,5);r('#35443b',px-4,py-1,9,4);r('#465648',px-2,py-3,6,3);r('#58604c',px-3,py,2,2);r('#754d63',px+2,py-2,2,1)}
    if((x===29||x===35)&&y%5===1){candle(r,x*16+8,y*16+10);sceneryLight(ctx,x*16+8,y*16+5)}
  }
  for(const ob of map.obstacles)propShadow(r,ob.x/2,ob.y/2,ob.width/2,ob.height/2)
  for(const ob of map.obstacles){
    const x=ob.x/2,y=ob.y/2,w=ob.width/2,h=ob.height/2
    paintCemeteryProp(ctx,ob.tile,x,y,w,h,hash(x,y))
    if(ob.tile==='grave'){
      // Low, flush burial slab and a votive candle, not a second obstacle.
      r('#292a35',x+2,y+h,12,6);r('#393f49',x+3,y+h,10,4);r('#4c5261',x+3,y+h,10,1)
      if(hash(x,y)%3===0){candle(r,x+13,y+h+4);sceneryLight(ctx,x+13,y+h-1)}
    }
  }
  // Stone fragments and votive lights frame the central altar.
  for(const altar of map.pointsOfInterest.filter(p=>p.kind==='altar')){
    const ax=altar.x/2,ay=altar.y/2
    for(let i=0;i<4;i++){const d=22+i*2;r('#393f55',ax-d,ay-12+i*7,d*2,2)}
    for(const sign of [-1,1]){candle(r,ax+sign*20,ay-8);candle(r,ax+sign*22,ay+13);sceneryLight(ctx,ax+sign*20,ay-13);sceneryLight(ctx,ax+sign*22,ay+8)}
  }
}

export function drawCemeteryEvents(ctx:CanvasRenderingContext2D,map:MapDefinition,state:Readonly<Exploration>,cameraX:number,cameraY:number) {
  const r=painter(ctx)
  for(const p of map.pointsOfInterest){
    const x=Math.round(p.x-cameraX),y=Math.round(p.y-cameraY)
    if(p.kind==='secret'&&!state.altar)continue
    if(x< -60||y< -60||x>ctx.canvas.width+60||y>ctx.canvas.height+60)continue
    if(p.kind==='altar'){
      const memory=p.id==='memory-altar', completed=memory?state.altar:state.blessing
      ctx.strokeStyle=completed?'#53604b':'#b78465';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,memory?52:36,0,Math.PI*2);ctx.stroke()
      r('#1c192d',x-15,y-13,30,20);r('#393f55',x-13,y-15,26,14);r('#68798f',x-13,y-15,26,3)
      r(completed?'#a7b6bc':memory?'#E83A53':'#FFD489',x-4,y-22,8,12);r('#332741',x,y-22,1,12)
      if(memory&&state.vigil&&!state.altar){r('#0e0d19',x-24,y+13,48,5);r('#FFD489',x-23,y+14,46*state.vigil/vigilTicks,3)}
    }else{
      const opened=p.kind==='secret'?state.secret:state.opened
      r('#0e0d19',x-16,y-11,34,20);r('#734231',x-14,y-7,28,14)
      r(opened?'#1c192d':'#9d6340',x-13,y-14,26,9);r('#CF803B',x-14,y-7,28,2)
      for(const dx of [-10,8])r('#CF803B',x+dx,y-14,3,20)
      if(!opened){r('#FFD489',x-2,y-6,5,6);r('#0e0d19',x,y-4,1,2)}
      else r('#332741',x-10,y-4,20,5)
    }
  }
  if(state.altar&&!state.secret)for(const [wx,wy] of [[1328,336],[1456,336],[1584,336],[1760,336],[1856,336],[1856,272],[1904,256]]){
    const x=wx-cameraX,y=wy-cameraY;r('#97203F',x-3,y-1,7,3);r('#E83A53',x-1,y-3,3,7);r('#332741',x,y-3,1,7)
  }
}
