import type { Enemy } from './survival'
import type { TharokCast } from './tharok'
import { tharokOpen, tharokRules } from './tharok'

const cell=96,columns=6,ink='#171521',dark='#352735',bark='#594036',wood='#89604a',lit='#af8261',moss='#607654',leaf='#394e42',ruby='#b63d55',glow='#ff8b79'
type P=number[]
type Painter={rect:(c:string,x:number,y:number,w:number,h:number)=>void;poly:(c:string,pts:P[])=>void;line:(c:string,a:P,b:P,w:number)=>void}
function painter(ctx:CanvasRenderingContext2D):Painter{
  const rect=(c:string,x:number,y:number,w:number,h:number)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
  const poly=(c:string,pts:P[])=>{for(let y=Math.floor(Math.min(...pts.map(p=>p[1])));y<Math.ceil(Math.max(...pts.map(p=>p[1])));y++){
    const hits:number[]=[];for(let i=0;i<pts.length;i++){const [ax,ay]=pts[i],[bx,by]=pts[(i+1)%pts.length];if((ay<=y+.5&&by>y+.5)||(by<=y+.5&&ay>y+.5))hits.push(ax+(bx-ax)*(y+.5-ay)/(by-ay))}
    hits.sort((a,b)=>a-b);for(let i=0;i+1<hits.length;i+=2){const x=Math.ceil(hits[i]),w=Math.ceil(hits[i+1])-x;if(w>0)rect(c,x,y,w,1)}
  }}
  const line=(c:string,a:P,b:P,w:number)=>{const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])));for(let i=0;i<=n;i++)rect(c,a[0]+(b[0]-a[0])*i/n-w/2,a[1]+(b[1]-a[1])*i/n-w/2,w,w)}
  return {rect,poly,line}
}
function limb(p:Painter,pts:P[],width:number){for(let i=1;i<pts.length;i++){const w=Math.max(2,width-(i-1)*3);p.line(ink,pts[i-1],pts[i],w+3);p.line(bark,pts[i-1],pts[i],w);p.line(wood,[pts[i-1][0]-1,pts[i-1][1]-2],[pts[i][0]-1,pts[i][1]-2],Math.max(1,w-4))}}
function flower(p:Painter,x:number,y:number){p.poly(ink,[[x-5,y+2],[x-4,y-3],[x,y-5],[x+4,y-2],[x+5,y+2]]);p.poly('#80546e',[[x-4,y],[x-2,y-3],[x+2,y-3],[x+4,y]]);p.rect('#c38c9a',x-2,y-2,2,1);p.rect(lit,x-1,y+1,2,3)}
export function paintTharokFrame(ctx:CanvasRenderingContext2D,frame:number){
  const p=painter(ctx),{poly,rect,line}=p
  if(frame>=14){const k=frame-14;for(let i=0;i<5;i++){const x=20+i*13,y=80-(i%3)*3;limb(p,[[x,y],[x+5+k*2,y-8+k*2],[x+11,y-3]],7-k)}
    if(k<3){poly(dark,[[34,65+k*5],[47,49+k*10],[60,62+k*6],[72,78],[24,79]]);poly(bark,[[37,66+k*4],[48,54+k*10],[56,65+k*4],[59,75],[36,77]]);rect(k===0?glow:ruby,47,67+k*3,5,4)}
    flower(p,25,74);return}
  const step=[0,3,1,-3,-1][frame]??0,open=frame===11||frame===12,hurt=frame===13,raise=frame===5||frame===9,hit=frame===6||frame===10,swipe=frame===8
  const x=48+(hurt?-2:0),y=29+(open?4:raise?-3:0),spread=open?4:0
  // Branch crown: antlers and broken limbs, not a humanoid helmet.
  limb(p,[[x-11,y],[x-19,y-16],[x-18,7],[x-28,5]],8);limb(p,[[x-19,15],[x-30,9],[x-33,7]],5)
  limb(p,[[x+10,y],[x+18,y-15],[x+27,8],[x+28,5]],9);limb(p,[[x+20,13],[x+29,17],[x+35,13]],5)
  // Rooted legs, asymmetrical feet, knotted torso and long forked arms.
  limb(p,[[x-12,56],[x-20,68+step],[x-26,80+step],[x-36,80+step]],13);limb(p,[[x+11,56],[x+20,70-step],[x+26,83-step],[x+35,81-step]],12)
  limb(p,[[x-1,59],[x-5,75],[x-12,84]],8)
  const left=raise?[[x-14,y+6],[19,25],[8,15],[6,8]]:hit?[[x-14,y+6],[17,53],[7,72],[6,79]]:[[x-14,y+6],[17,44],[9,57],[7,65]]
  const right=swipe?[[x+15,y+8],[73,45],[85,48],[90,43]]:frame===7?[[x+15,y+8],[72,20],[85,8],[90,13]]:raise?[[x+15,y+8],[74,29],[82,17],[85,10]]:[[x+15,y+8],[76,48],[84,60],[89,67]]
  limb(p,left,13);limb(p,right,14);const end=right[right.length-1];limb(p,[right[2],[end[0]-1,end[1]+9]],5);limb(p,[left[2],[left[3][0]+8,left[3][1]+4]],5)
  poly(ink,[[x-15,y-4],[x+11,y-5],[x+23,y+12],[x+18,63],[x+7,73],[x-10,71],[x-24,60],[x-23,y+12]])
  poly(bark,[[x-14,y],[x+10,y],[x+20,y+14],[x+15,60],[x+6,68],[x-9,67],[x-20,58],[x-20,y+14]])
  poly(wood,[[x-15,y+2],[x-5,y+6],[x-8,48],[x-15,62],[x-19,55],[x-19,y+16]])
  poly(dark,[[x+3,y+7],[x+18,y+13],[x+14,57],[x+4,67],[x+7,49]])
  // Exposed central gemstone between separated bark plates.
  poly(ink,[[x-9-spread,y+19],[x+8+spread,y+18],[x+11+spread,51],[x,64],[x-11-spread,52]])
  poly(open?'#d85262':'#78394a',[[x,y+20],[x+7+spread,48],[x,61],[x-7-spread,49]])
  poly(open?'#ffd3a4':ruby,[[x,y+22],[x+4+spread/2,48],[x,57],[x-4-spread/2,48]])
  rect(open?glow:'#d6746e',x-1,46+(frame===12?2:0),2,6)
  // Mask-like knot with hollows rather than a human face; angular bark texture.
  poly(ink,[[x-14,y-3],[x-7,y-11],[x+7,y-10],[x+14,y-1],[x+11,y+15],[x,y+21],[x-11,y+13]])
  poly(wood,[[x-11,y-2],[x-6,y-8],[x+5,y-7],[x+10,y],[x+8,y+12],[x,y+17],[x-9,y+11]])
  poly(bark,[[x-5,y-6],[x+4,y-6],[x+2,y+3],[x+6,y+11],[x,y+15],[x-4,y+10]])
  poly(ink,[[x-10,y+2],[x-2,y+4],[x-4,y+8],[x-9,y+7]]);poly(ink,[[x+2,y+4],[x+10,y+1],[x+8,y+7],[x+3,y+8]])
  rect(glow,x-8,y+5,4,2);rect(glow,x+4,y+5,4,2);line(ink,[x-5,y+13],[x+5,y+12],2)
  for(const [a,b,c,d] of [[x-13,y+15,x-17,57],[x+14,y+20,x+9,58],[x-5,62,x-8,67],[24,43,19,50],[70,39,77,51]])line(lit,[a,b],[c,d],1)
  // Moss, fungi and small crimson sap fissures make the silhouette regional.
  poly(leaf,[[25,y+5],[34,y+1],[38,y+7],[34,y+13],[25,y+12],[21,y+9]])
  rect(moss,26,y+5,8,3);rect(moss,24,y+9,3,2);poly(leaf,[[60,y+2],[69,y+2],[73,y+7],[68,y+12],[60,y+9]])
  rect(moss,62,y+4,7,3);flower(p,27,y+2);flower(p,68,y+2);flower(p,68,64)
  line(ruby,[x-19,y+16],[x-12,y+23],2);line(ruby,[x+17,y+22],[x+13,y+28],2);rect(lit,x-5,y-6,2,2)
  if(hurt){rect('#ffe1b8',x-10,y,4,2);rect(glow,x+14,51,3,5)}
}
let atlas:HTMLCanvasElement|undefined
export function tharokAtlas(){if(atlas)return atlas;const c=document.createElement('canvas');c.width=576;c.height=288;const ctx=c.getContext('2d')!;ctx.imageSmoothingEnabled=false;for(let i=0;i<18;i++){ctx.save();ctx.translate(i%columns*cell,Math.floor(i/columns)*cell);ctx.beginPath();ctx.rect(0,0,cell,cell);ctx.clip();paintTharokFrame(ctx,i);ctx.restore()}return atlas=c}
export function drawTharokFrame(ctx:CanvasRenderingContext2D,frame:number,size=112){ctx.drawImage(tharokAtlas(),frame%6*cell,Math.floor(frame/6)*cell,cell,cell,Math.round(-size/2),Math.round(-size*83/cell),size,size)}
export function drawTharok(ctx:CanvasRenderingContext2D,e:Readonly<Enemy>,now:number,walk:number,size:number){const g=e.tharok;if(!g)return false;const cast=g.cast;let frame=walk
  if(tharokOpen(e,now))frame=11+Math.floor(now*7)%2
  else if(cast&&now<cast.end)frame=(cast.kind==='roots'?5:cast.kind==='branch'?7:9)+Number(now>=cast.strike)
  else if(now-g.hurtAt<.15)frame=13
  drawTharokFrame(ctx,frame,size);if(now-g.hurtAt<.15){ctx.fillStyle='#fff0d0';ctx.fillRect(-8,-size*.5,3,3)}return true}
export function drawTharokPattern(ctx:CanvasRenderingContext2D,c:Readonly<TharokCast>,now:number,cx:number,cy:number){
  if(now>=c.end)return
  ctx.save();const x=c.origin.x-cx,y=c.origin.y-cy
  const style=(active:boolean)=>{ctx.strokeStyle=active?'#fc958d':'#f4ca83';ctx.fillStyle=active?'#a7335d78':'#b38b492f';ctx.lineWidth=2;ctx.setLineDash(active?[]:[5,4])}
  if(c.kind==='branch'){const active=now>=c.strike,a=c.angle-tharokRules.branch.arc,b=c.angle+tharokRules.branch.arc;style(active);ctx.beginPath();ctx.moveTo(x,y);ctx.arc(x,y,tharokRules.branch.radius,a,b);ctx.closePath();ctx.fill();ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.arc(x,y,tharokRules.branch.radius-7,a,a+(b-a)*Math.min(1,(now-c.started)/(c.strike-c.started)));ctx.stroke()}
  else{const radius=tharokRules[c.kind].radius;for(const spot of c.spots){if(now>=spot.until)continue;const px=spot.x-cx,py=spot.y-cy,active=now>=spot.at;style(active);ctx.beginPath();ctx.arc(px,py,radius,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.setLineDash([])
      const progress=Math.min(1,Math.max(0,(now-c.started)/(spot.at-c.started)));ctx.beginPath();ctx.arc(px,py,radius-5,-Math.PI/2,-Math.PI/2+Math.PI*2*progress);ctx.stroke()
      const p=painter(ctx);for(let i=0;i<6;i++){const a=i*Math.PI/3+0.4,rx=px+Math.cos(a)*(radius-9),ry=py+Math.sin(a)*(radius-9);if(active){p.poly(ink,[[rx-5,ry+3],[rx-3,ry-9],[rx+3,ry-18],[rx+5,ry+3]]);p.poly(c.kind==='roots'?wood:ruby,[[rx-3,ry+2],[rx-1,ry-9],[rx+3,ry-15],[rx+3,ry+2]])}else p.rect('#ddb27d',rx,ry,3,2)}
    }}ctx.restore()
}
