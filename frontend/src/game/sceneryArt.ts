import type { MapDefinition } from './maps'

export type PixelPaint = (color:string,x:number,y:number,w:number,h:number)=>void
export const sceneryHash=(x:number,y:number)=>{
  const n=Math.imul(x+71,73856093)^Math.imul(y+37,19349663)
  return (Math.imul(n^(n>>>16),0x45d9f3b)>>>0)
}
export const pixels=(ctx:CanvasRenderingContext2D):PixelPaint=>(c,x,y,w,h)=>{
  if(w<=0||h<=0)return
  ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)))
}

// Continuous half-resolution 16x8 flagstones; clipping keeps the pattern aligned across tile boundaries.
export function paving(r:PixelPaint,x:number,y:number,w:number,h:number,tones:readonly string[],joint:string,lip:string){
  r(joint,x,y,w,h)
  for(let row=Math.floor(y/8);row*8<y+h;row++){
    const shift=(row&1)*8, top=row*8
    for(let col=Math.floor((x-shift)/16);col*16+shift<x+w;col++){
      const left=col*16+shift,n=sceneryHash(col,row), color=tones[n%tones.length]
      const fragment=(c:string,a:number,b:number,ww:number,hh:number)=>{
        const xx=Math.max(a,x),yy=Math.max(b,y),right=Math.min(a+ww,x+w),bottom=Math.min(b+hh,y+h)
        if(right>xx&&bottom>yy)r(c,xx,yy,right-xx,bottom-yy)
      }
      fragment(color,left,top,15,7)
      fragment(lip,left+1,top,13,1)
      if(n%5===0){fragment(joint,left+5,top+3,1,3);fragment(joint,left+6,top+5,4,1)}
      if(n%7===0)fragment(joint,left+12,top+1,3,2)
    }
  }
}

// Two stepped, short shadows: broad cast shadow to the lower right and dark contact.
export function propShadow(r:PixelPaint,x:number,y:number,w:number,h:number){
  const d=Math.min(8,Math.max(3,Math.floor(h/6)))
  r('#10121e35',x+3,y+h-d,w+5,d*2)
  r('#10121e55',x+1,y+h-3,w+3,5)
  r('#10121e30',x+w-2,y+5,6,Math.max(3,h-3))
}

// Irregular contour inside a registered rectangular blocker, leaving only tiny corner notches.
export function clipRoughFootprint(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,seed:number){
  ctx.beginPath()
  for(let j=0;j<h;j+=2){
    const bevel=Math.max(0,Math.min(9,h/4)-Math.min(j,h-1-j))
    const a=Math.min(w/4,bevel+sceneryHash(Math.floor(j/4),seed)%5),b=Math.min(w/4,bevel+sceneryHash(Math.floor(j/4),seed+5)%5)
    ctx.rect(x+Math.round(a),y+j,w-Math.round(a)-Math.round(b),Math.min(2,h-j))
  }
  ctx.clip()
}

type Light={x:number;y:number;phase:number}
const lights=new WeakMap<HTMLCanvasElement,Light[]>()
export function sceneryLight(ctx:CanvasRenderingContext2D,x:number,y:number){
  let list=lights.get(ctx.canvas)
  if(!list){list=[];lights.set(ctx.canvas,list)}
  list.push({x:Math.round(x)*2,y:Math.round(y)*2,phase:sceneryHash(Math.round(x),Math.round(y))%11})
}
export function sceneryLights(terrain:HTMLCanvasElement):readonly Readonly<Light>[] { return lights.get(terrain)??[] }
export function drawSceneryLights(ctx:CanvasRenderingContext2D,terrain:HTMLCanvasElement,elapsed:number,cameraX:number,cameraY:number){
  const list=lights.get(terrain)
  if(!list)return
  const r=pixels(ctx),frame=Math.floor(elapsed*7)
  for(const l of list){
    const x=Math.round(l.x-cameraX),y=Math.round(l.y-cameraY)
    if(x< -6||y< -6||x>ctx.canvas.width+6||y>ctx.canvas.height+6)continue
    const phase=(frame+l.phase)%4
    r('#ae7952',x,y,2,4)
    r(phase===1?'#dfbc80':'#c99a64',x+(phase===2?2:0),y-2-(phase===3?2:0),2,4)
  }
}

function fragments(r:PixelPaint,x:number,y:number,n:number){
  r('#252633',x-5,y+2,14,2);r('#3c3d50',x-4,y,7,3)
  r('#53566a',x-4,y,5,1);r('#292b3c',x+4,y-3,6,4);r('#4b4c60',x+4,y-3,4,1)
  if(n%2===0){r('#39433f',x-2,y+3,7,2);r('#4b514a',x+1,y+2,3,1)}
}

export function paintClassicArena(ctx:CanvasRenderingContext2D,map:MapDefinition){
  const r=pixels(ctx),w=map.width/2,h=map.height/2
  paving(r,0,0,w,h,['#30313e','#333442','#353644','#383846','#323440'],'#282a37','#404252')
  // Irregular areas of ash and eroded slate break up repeating tile courses.
  for(let y=0;y<h;y+=8)for(let x=0;x<w;x+=8){
    const basin=Math.sin(x/45+y/70)+Math.sin(y/25-x/67),n=sceneryHash(x,y)
    if(basin<-1.15&&n%5!==0)paving(r,x,y,8,8,['#2d303d','#2f313e','#32323e'],'#292b37','#383b49')
    if(basin>1.5&&n%3===0){r('#393846',x+1,y+2,5,2);r('#44404c',x+3,y+2,2,1)}
  }
  // Worn flagstone patches and cracks; relief is shallow throughout the walkable arena.
  for(let y=8;y<h-8;y+=8)for(let x=8;x<w-8;x+=8){
    const n=sceneryHash(x,y),edge=Math.min(x,w-x,y,h-y)
    if(n%17===0)r('#292c3a',x,y+2,4,1)
    if(edge<44&&n%5===0)fragments(r,x,y,n)
    else if(n%23===0)r('#3c3c49',x,y,3,1)
  }
  // Old court inlay, laid flush into the paving: broken ruby sigil and stepped arcs.
  const cx=w/2,cy=h/2,rx=92,ry=46
  for(let j=-ry;j<=ry;j++){
    const span=Math.round(rx*Math.sqrt(1-j*j/(ry*ry)))
    if(j%9<7||j<0){r('#4c4550',cx-span,cy+j,2,1);r('#4c4550',cx+span-1,cy+j,2,1)}
    const a=Math.max(0,Math.floor((rx-8)*(1-Math.abs(j)/ry)))
    if(Math.abs(j)<ry-8){r('#55404d',cx-a,cy+j,2,1);r('#55404d',cx+a-1,cy+j,2,1)}
  }
  // Broken inlay in the center: quiet rather than luminous like a damage telegraph.
  for(let j=-26;j<=26;j++){const span=Math.floor(44*(1-Math.abs(j)/26));if(j%9!==0)r(j<0?'#3d3444':'#37303e',cx-span,cy+j,span*2+1,1)}
  const broken=[[-2,-25,4,18],[-4,-4,4,7],[1,4,3,20]]
  for(const [x,y,ww,hh] of broken)r('#362e40',cx+x,cy+y,ww,hh)
  // Small votive holders on sunken plinths, with worn relief and rubble around them.
  // Walkable ground decoration only, not free-standing walls.
  for(const [u,v] of [[.23,.36],[.29,.66],[.69,.34],[.77,.65],[.11,.54],[.88,.42]]){
    const x=Math.round(w*u),y=Math.round(h*v),n=sceneryHash(x,y)
    r('#282936',x-14,y-4,30,10);r('#424353',x-12,y-5,24,9);r('#535365',x-12,y-5,24,1);r('#303142',x-10,y-2,20,4)
    fragments(r,x-15,y+6,n);fragments(r,x+14,y+5,n+1)
    r('#4c3c41',x-5,y-2,10,4);r('#72594b',x-2,y-4,4,6);r('#c99a64',x,y-7,2,4);sceneryLight(ctx,x,y-7)
  }
  // Architecture is reserved for the perimeter outside the movement bounds.
  r('#1a1b29',0,0,w,17)
  r('#424353',0,0,w,2);r('#272937',0,14,w,3)
  for(let x=16;x<w-16;x+=48){
    const n=sceneryHash(x,0)
    r('#2b2b3b',x-18,2,36,12);r('#55576b',x-18,2,3,12)
    for(let j=0;j<10;j++){const half=4+Math.floor(j*.9);r('#161824',x-half,4+j,half*2+1,1);r('#656579',x-half-1,4+j,1,1);r('#38394a',x+half+1,4+j,1,1)}
    r('#56596b',x-20,2,3,14);r('#222331',x+19,3,2,13)
    if(n%3!==0){
      r('#463740',x-17,15,9,3);r('#8c6c53',x-14,10,3,5);r('#c99a64',x-13,9,1,4)
      sceneryLight(ctx,x-14,9)
    }
  }
  for(let i=0;i<h;i+=12){r('#242735',0,i,10,12);r('#454757',1,i,2,10);r('#212431',w-10,i,10,12)}
  r('#272936',0,h-10,w,10);r('#414253',0,h-10,w,2)
  for(let x=24;x<w-24;x+=44)fragments(r,x,h-18,sceneryHash(x,h))
}
