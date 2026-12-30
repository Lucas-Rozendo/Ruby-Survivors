import type { Enemy } from './survival'
import type { VarkhCast } from './varkh'
import { varkhOpen, varkhRules } from './varkh'

const cell=96,cols=5,count=20,ink='#13121d',shade='#252636',stone='#3d4050',slate='#606271',edge='#8f8c98',wine='#632c46',ruby='#ab3450',red='#e0596b',glint='#ffd2b1'
type Pt=number[]
type Painter={rect:(c:string,x:number,y:number,w:number,h:number)=>void;poly:(c:string,pts:Pt[])=>void;line:(c:string,a:Pt,b:Pt,w:number)=>void}
function painter(ctx:CanvasRenderingContext2D):Painter{
  const rect=(c:string,x:number,y:number,w:number,h:number)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
  const poly=(c:string,pts:Pt[])=>{for(let y=Math.floor(Math.min(...pts.map(p=>p[1])));y<Math.ceil(Math.max(...pts.map(p=>p[1])));y++){
    const hits:number[]=[];for(let i=0;i<pts.length;i++){const [ax,ay]=pts[i],[bx,by]=pts[(i+1)%pts.length];if((ay<=y+.5&&by>y+.5)||(by<=y+.5&&ay>y+.5))hits.push(ax+(bx-ax)*(y+.5-ay)/(by-ay))}
    hits.sort((a,b)=>a-b);for(let i=0;i+1<hits.length;i+=2){const x=Math.ceil(hits[i]),w=Math.ceil(hits[i+1])-x;if(w>0)rect(c,x,y,w,1)}
  }}
  const line=(c:string,a:Pt,b:Pt,w:number)=>{const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])));for(let i=0;i<=n;i++)rect(c,a[0]+(b[0]-a[0])*i/n-w/2,a[1]+(b[1]-a[1])*i/n-w/2,w,w)}
  return {rect,poly,line}
}
function crystal(p:Painter,x:number,y:number,h:number,w:number,lean=0,bright=false){
  const tip=x+lean,base=y+h;p.poly(ink,[[x-w-1,base],[x-w-1,y+h*.4],[tip,y-1],[x+w+1,y+h*.55],[x+w+1,base]])
  p.poly(wine,[[x-w,base],[x-w,y+h*.4],[tip,y],[x+w,y+h*.55],[x+w,base]])
  p.poly(bright?red:ruby,[[tip,y],[x-w,y+h*.4],[x-1,base],[x+1,y+h*.32]])
  p.poly(bright?glint:red,[[tip,y+1],[x-1,y+h*.31],[x-1,y+h*.63],[x-w+2,y+h*.41]])
}
function scale(p:Painter,x:number,y:number,rx:number,ry:number,light=false){
  const a=(u:number,v:number)=>[x+u*rx,y+v*ry]
  p.poly(ink,[a(-1,-.25),a(-.65,-.85),a(.14,-1),a(.85,-.56),a(1,.25),a(.6,.82),a(-.32,1),a(-.9,.55)])
  p.poly(shade,[a(-.86,-.23),a(-.54,-.75),a(.13,-.87),a(.73,-.48),a(.86,.2),a(.48,.72),a(-.3,.86),a(-.78,.42)])
  p.poly(stone,[a(-.82,-.22),a(-.54,-.7),a(.13,-.85),a(.65,-.43),a(.25,.16),a(-.38,.31)])
  p.poly(light?edge:slate,[a(-.57,-.66),a(.13,-.8),a(.54,-.49),a(-.15,-.44),a(-.49,-.09),a(-.69,-.27)])
  p.line(wine,a(-.65,.42),a(-.31,.56),2);p.rect('#97909b',x-rx*.45,y-ry*.52,2,1)
}
export function paintVarkhFrame(ctx:CanvasRenderingContext2D,frame:number){
  const p=painter(ctx),{rect,poly,line}=p
  if(frame===6||frame===9){const q=frame===6?0:2
    for(let i=0;i<6;i++){const x=27+i*9,y=80-(i%2)*5-q;scale(p,x,y,8,4);if(i%2===0)crystal(p,x,y-8,7,2,1,true)}
    line(wine,[22,82],[75,82],2);rect(red,43,80,13,2);return}
  if(frame>=16){const k=frame-16;for(let i=0;i<7;i++){const x=20+i*9,y=82-(i%3)*3;scale(p,x,y,Math.max(3,9-k*2),Math.max(2,5-k));if(i%2===0)crystal(p,x,y-8+k,7-k,2,1,k===0)}
    if(k<2){scale(p,53,65+k*7,18-k*5,15-k*5);crystal(p,60,52+k*8,13-k*5,5,0,k===0)}return}
  const step=[0,2,4,2,-2][frame]??0,open=frame===13||frame===14,hurt=frame===15,wind=frame===5||frame===8||frame===11,attack=frame===7||frame===10||frame===12
  // Thick coil with distinct tapered tail, alternating interlocked obsidian plates and ruby ridges.
  const coil=[[22,76,7,5],[15,68-step,10,8],[18,56-step,13,10],[30,48-step,14,12],[45,48-step,16,13],[63,54,17,13],[74,66,15,12],[66,77,16,10],[49,79,17,9],[33,75+step*.5,15,10],[28,64,13,9]]
  for(let i=0;i<coil.length;i++){const [x,y,rx,ry]=coil[i];scale(p,x,y,rx,ry,i%3===1);if(i>1&&i<8){const height=8+(i%3)*3;crystal(p,x+1,y-ry-height+4,height,3,i%2?2:-2,frame===11||frame===12)}}
  // Upright serpentine neck curves from the coiled body to an angular armored skull.
  const hx=wind?57:attack?69:64,hy=wind?28:attack?43:32
  scale(p,43,63,14,13);scale(p,47,50,15,14);scale(p,hx-10,hy+16,16,16,true)
  if(open){poly(ink,[[43,46],[57,42],[67,47],[65,64],[54,72],[43,63]]);poly(wine,[[47,47],[58,45],[63,50],[61,62],[54,68],[47,61]]);crystal(p,54,45,19,5,0,true)
    scale(p,39,53,8,13);scale(p,66,58,8,12);rect(glint,52,51+(frame===14?2:0),3,6)}
  else{scale(p,hx-6,hy+12,15,14);line(ruby,[hx-13,hy+19],[hx-4,hy+23],2)}
  // Skull, sloping snout, crystal crown, jaw and long mineral fangs.
  const x=hx+(hurt?-2:0),y=hy
  crystal(p,x-12,y-21,21,5,-4,wind);crystal(p,x-2,y-25,24,6,1,wind);crystal(p,x+8,y-17,18,5,5,wind)
  poly(ink,[[x-19,y-6],[x-10,y-13],[x+3,y-13],[x+15,y-6],[x+23,y+2],[x+19,y+10],[x+10,y+16],[x-7,y+17],[x-19,y+9]])
  poly(stone,[[x-17,y-5],[x-9,y-11],[x+3,y-11],[x+14,y-5],[x+21,y+2],[x+17,y+8],[x+8,y+13],[x-5,y+14],[x-16,y+8]])
  poly(slate,[[x-16,y-5],[x-9,y-10],[x+1,y-10],[x+10,y-5],[x+1,y-2],[x-9,y]])
  poly(edge,[[x-8,y-8],[x+1,y-9],[x+7,y-5],[x-1,y-5]]);poly(shade,[[x+3,y-1],[x+15,y-4],[x+20,y+2],[x+16,y+7],[x+6,y+10],[x-2,y+6]])
  poly(ink,[[x-4,y-2],[x+8,y-3],[x+13,y],[x+7,y+4],[x-1,y+3]])
  poly(wind?glint:red,[[x,y],[x+9,y-1],[x+6,y+2],[x+1,y+2]])
  const jaw=attack?8:0;poly(ink,[[x-6,y+9],[x+8,y+9],[x+19,y+5],[x+17,y+12+jaw],[x+7,y+16+jaw],[x-7,y+15]])
  poly(wine,[[x-4,y+10],[x+8,y+11],[x+17,y+8],[x+14,y+11+jaw],[x+7,y+14+jaw],[x-5,y+13]])
  for(const n of [0,1,2])poly('#d0c4bf',[[x+3+n*5,y+9],[x+6+n*5,y+8],[x+5+n*5,y+13+jaw*.3]])
  rect(red,x+14,y+5,3,1);rect(glint,x+4,y,2,1)
  if(hurt){rect('#fce2c8',x-10,y-5,5,2);rect(red,x-13,y+6,3,4)}
  if(frame===12){for(let i=0;i<3;i++)crystal(p,76+i*6,14+i*4,7,2,2,true)}
}
let atlas:HTMLCanvasElement|undefined
export function varkhAtlas(){if(atlas)return atlas;const c=document.createElement('canvas');c.width=cols*cell;c.height=count/cols*cell;const ctx=c.getContext('2d')!;ctx.imageSmoothingEnabled=false;for(let i=0;i<count;i++){ctx.save();ctx.translate(i%cols*cell,Math.floor(i/cols)*cell);ctx.beginPath();ctx.rect(0,0,cell,cell);ctx.clip();paintVarkhFrame(ctx,i);ctx.restore()}return atlas=c}
export function drawVarkhFrame(ctx:CanvasRenderingContext2D,frame:number,size=116){ctx.drawImage(varkhAtlas(),frame%cols*cell,Math.floor(frame/cols)*cell,cell,cell,Math.round(-size/2),Math.round(-size*83/cell),size,size)}
export function drawVarkh(ctx:CanvasRenderingContext2D,e:Readonly<Enemy>,now:number,walk:number,size:number){const g=e.varkh;if(!g)return false;const c=g.cast;let frame=walk
  if(varkhOpen(e,now))frame=13+Math.floor(now*7)%2
  else if(c&&now<c.end)frame=c.kind==='tunnel'?(now<c.strike?5:now<c.arrive?6:7):c.kind==='ambush'?(now<c.strike?8:now<c.arrive?9:10):now<c.strike?11:12
  else if(now-g.hurtAt<.15)frame=15
  drawVarkhFrame(ctx,frame,size);if(now-g.hurtAt<.15){ctx.fillStyle='#ffd4bd';ctx.fillRect(-4,-size*.47,3,3)}return true}
export function drawVarkhPattern(ctx:CanvasRenderingContext2D,c:Readonly<VarkhCast>,now:number,cx:number,cy:number){
  if(now>=c.end)return;ctx.save();const ox=c.origin.x-cx,oy=c.origin.y-cy,tx=c.target.x-cx,ty=c.target.y-cy
  const palette=(active:boolean)=>{ctx.strokeStyle=active?'#ffa0a2':'#ffd18a';ctx.fillStyle=active?'#b33e626d':'#b88b4e30';ctx.lineWidth=2;ctx.setLineDash(active?[]:[6,4])}
  const circle=(x:number,y:number,r:number,at:number,active:boolean)=>{palette(active);ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.arc(x,y,r-5,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.max(0,Math.min(1,(now-c.started)/(at-c.started))));ctx.stroke()}
  if(c.kind==='tunnel'){
    const r=varkhRules.tunnel.width,dx=tx-ox,dy=ty-oy,d=Math.hypot(dx,dy)||1,nx=-dy/d*r,ny=dx/d*r
    ctx.strokeStyle='#bb88423c';ctx.lineCap='round';ctx.lineWidth=r*2;ctx.beginPath();ctx.moveTo(ox,oy);ctx.lineTo(tx,ty);ctx.stroke();palette(false)
    for(const sign of [-1,1]){ctx.beginPath();ctx.moveTo(ox+nx*sign,oy+ny*sign);ctx.lineTo(tx+nx*sign,ty+ny*sign);ctx.stroke()}
    circle(tx,ty,r,c.strike,false);const t=Math.max(0,Math.min(1,(now-c.strike)/(c.arrive-c.strike)));if(now>=c.strike)circle(ox+dx*t,oy+dy*t,r,c.strike,true)
    else for(let i=.2;i<1;i+=.25){const x=ox+dx*i,y=oy+dy*i;ctx.beginPath();ctx.moveTo(x-dx/d*6+nx*.25,y-dy/d*6+ny*.25);ctx.lineTo(x+dx/d*6,y+dy/d*6);ctx.lineTo(x-dx/d*6-nx*.25,y-dy/d*6-ny*.25);ctx.stroke()}
  }else if(c.kind==='ambush'){ctx.strokeStyle='#d1a57470';ctx.lineWidth=2;ctx.setLineDash([3,7]);ctx.beginPath();ctx.moveTo(ox,oy);ctx.lineTo(tx,ty);ctx.stroke();circle(tx,ty,varkhRules.ambush.radius,c.arrive,now>=c.arrive)}
  else for(const q of c.spots){if(now>=q.until)continue;const x=q.x-cx,y=q.y-cy,active=now>=q.at;circle(x,y,varkhRules.shards.radius,q.at,active);const p=painter(ctx);for(let i=0;i<5;i++){const a=i*Math.PI*2/5,px=x+Math.cos(a)*18,py=y+Math.sin(a)*18;crystal(p,px,py-(active?15:7),active?15:7,active?4:2,i%2?2:-2,active)}}
  ctx.restore()
}
