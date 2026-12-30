import type { Enemy } from './survival'
import type { ExecutionerCast } from './executioner'
import { executionerOpen, executionerRules } from './executioner'

const cell=96,columns=6,count=18
type Paint=(c:string,x:number,y:number,w:number,h:number)=>void
const paint=(ctx:CanvasRenderingContext2D):Paint=>(c,x,y,w,h)=>{if(w>0&&h>0){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}}
const black='#14131f',shadow='#292337',cloth='#433448',fold='#655167',steel='#727b87',silver='#b0b6b4',bone='#d4c8ac',ruby='#b44258',amber='#d8ad75',soul='#b6e0cf'
function poly(r:Paint,c:string,pts:number[][]){
  for(let y=Math.floor(Math.min(...pts.map(q=>q[1])));y<Math.ceil(Math.max(...pts.map(q=>q[1])));y++){
    const hits:number[]=[];for(let i=0;i<pts.length;i++){const [ax,ay]=pts[i],[bx,by]=pts[(i+1)%pts.length];if((ay<=y+.5&&by>y+.5)||(by<=y+.5&&ay>y+.5))hits.push(ax+(bx-ax)*(y+.5-ay)/(by-ay))}
    hits.sort((a,b)=>a-b);for(let i=0;i+1<hits.length;i+=2){const a=Math.ceil(hits[i]),b=Math.ceil(hits[i+1]);r(c,a,y,b-a,1)}
  }
}
function line(r:Paint,c:string,x1:number,y1:number,x2:number,y2:number,w=2){const n=Math.max(1,Math.ceil(Math.hypot(x2-x1,y2-y1)));for(let i=0;i<=n;i++)r(c,x1+(x2-x1)*i/n-w/2,y1+(y2-y1)*i/n-w/2,w,w)}
function lantern(r:Paint,x:number,y:number,lit:boolean){
  r(black,x-4,y-10,8,6);r(amber,x-2,y-8,4,3);poly(r,black,[[x-8,y-4],[x+8,y-4],[x+10,y+3],[x+6,y+15],[x-6,y+15],[x-10,y+3]])
  poly(r,'#795c55',[[x-7,y],[x+7,y],[x+7,y+10],[x+4,y+13],[x-4,y+13],[x-7,y+10]])
  r(lit?'#b7e3cd':'#507b75',x-4,y+2,8,8);r(lit?'#efffe2':'#80ada3',x-2,y+3,3,6);r('#59414a',x-1,y+1,2,11);r(amber,x-7,y,14,2);r(amber,x-5,y+12,10,2)
}
function scythe(r:Paint,x:number,y:number,angle:number){
  const u=(a:number,b:number):[number,number]=>[x+.74*(a*Math.cos(angle)-b*Math.sin(angle)),y+.74*(a*Math.sin(angle)+b*Math.cos(angle))]
  const a=u(0,-37),b=u(0,28);line(r,black,a[0],a[1],b[0],b[1],5);line(r,'#805d52',a[0],a[1],b[0],b[1],3)
  poly(r,black,[u(-3,-36),u(12,-44),u(26,-41),u(38,-32),u(43,-18),u(32,-23),u(19,-25),u(8,-22),u(0,-29)])
  poly(r,steel,[u(-1,-35),u(12,-41),u(25,-38),u(36,-30),u(40,-22),u(31,-27),u(19,-28),u(7,-25)])
  poly(r,silver,[u(2,-35),u(12,-40),u(25,-37),u(36,-29),u(40,-22),u(30,-28),u(21,-33),u(10,-35)])
  line(r,ruby,...u(3,-34),...u(20,-34),2)
}
export function paintExecutionerFrame(ctx:CanvasRenderingContext2D,frame:number){
  const r=paint(ctx)
  if(frame>=14){const k=frame-14
    if(k<3){poly(r,shadow,[[24+k*4,43+k*10],[49,34+k*10],[71-k*3,47+k*8],[78,79],[22,82]]);poly(r,cloth,[[35,48+k*9],[49,41+k*9],[58,52+k*8],[63,75],[31,77]])}
    for(let i=0;i<6;i++){const x=22+i*10+(i%2?1:-1)*k*2,y=77-(i%3)*4;r('#3b3248',x,y,7,4);if(i%2===0)r(bone,x+2,y+1,3,2)}
    lantern(r,64+k*3,69,k<1);if(k===0)r(soul,45,51,3,4);return
  }
  const step=frame===1||frame===4?2:frame===2||frame===3?-2:0,open=frame===11||frame===12,hurt=frame===13
  const wind=frame===5||frame===7||frame===9,strike=frame===6||frame===8||frame===10
  const y=14+(open?5:wind?-2:0),x=44+(hurt?-2:0)
  // Long shroud with broken asymmetric hem, heavy plate shoulders and articulated skeletal mask.
  poly(r,black,[[x-16,y+17],[x+15,y+15],[x+24,57],[x+29,81],[x+13,78-step],[x+5,85],[x-6,78+step],[x-22,84],[x-27,69],[x-19,45]])
  poly(r,cloth,[[x-13,y+20],[x+13,y+20],[x+21,56],[x+24,77],[x+11,74-step],[x+4,81],[x-6,75+step],[x-20,80],[x-23,69]])
  poly(r,fold,[[x-8,y+21],[x-1,y+23],[x-8,55],[x-15,72],[x-19,77],[x-14,54]])
  poly(r,shadow,[[x+2,y+22],[x+12,y+22],[x+18,57],[x+8,79],[x+4,56]])
  r(black,x-11,77+step,13,8);r(black,x+5,77-step,13,8);r(steel,x-9,79+step,8,3);r(steel,x+6,79-step,9,3)
  poly(r,black,[[x-15,y+10],[x-25,y+19],[x-21,y+32],[x-9,y+28],[x+12,y+28],[x+23,y+21],[x+19,y+12]])
  poly(r,steel,[[x-17,y+13],[x-23,y+20],[x-18,y+27],[x-8,y+25],[x+13,y+25],[x+21,y+21],[x+18,y+14]])
  r(silver,x-20,y+18,7,2);r('#484653',x-18,y+25,11,4);r(amber,x+12,y+17,8,2);r(ruby,x+16,y+19,3,3)
  // Recessed skull, tall pointed cowl and jagged collar.
  poly(r,black,[[x,y-8],[x+11,y-1],[x+17,y+12],[x+12,y+24],[x+3,y+28],[x-12,y+22],[x-16,y+10],[x-10,y-1]])
  poly(r,shadow,[[x,y-5],[x+9,y+1],[x+14,y+12],[x+10,y+21],[x-11,y+21],[x-13,y+10],[x-8,y+1]])
  poly(r,fold,[[x,y-5],[x-7,y+2],[x-11,y+11],[x-9,y+18],[x-6,y+7]])
  poly(r,bone,[[x-7,y+7],[x+7,y+7],[x+10,y+13],[x+6,y+17],[x+4,y+22],[x-4,y+22],[x-6,y+17],[x-10,y+13]])
  r(black,x-7,y+11,5,4);r(black,x+2,y+11,5,4);r(open?soul:ruby,x-5,y+12,2,2);r(open?soul:ruby,x+4,y+12,2,2);r(black,x-1,y+17,2,3);r('#877986',x-3,y+21,6,1)
  const handY=frame===9?y+12:frame===10?y+21:y+34
  poly(r,shadow,[[x-22,y+22],[x-15,y+25],[x-15,handY],[x-22,handY+7],[x-27,y+30]])
  r(bone,x-24,handY+1,7,5);lantern(r,x-24,handY+10,frame===9||frame===10||frame===11)
  // Sternum seal and broken chain belt. The open stance spreads the plate seams.
  poly(r,black,[[x-11,y+26],[x+11,y+26],[x+10,y+40],[x,y+46],[x-10,y+40]])
  poly(r,open?'#7f6a71':'#504c59',[[x-9,y+27],[x+9,y+27],[x+8,y+38],[x,y+43],[x-8,y+38]])
  poly(r,open?soul:ruby,[[x,y+28],[x+4,y+34],[x,y+40],[x-4,y+34]])
  r(open?'#e0f5df':amber,x-1,y+31,2,5);for(let i=0;i<5;i++){r('#302939',x-13+i*5,y+46+(i%2),5,3);r(steel,x-12+i*5,y+46+(i%2),3,1)}
  const weaponX=frame===6?56:frame===8?56:57,weaponY=frame===6?49:frame===8?52:45
  const angle=frame===5?-.75:frame===6?1.25:frame===7?-.3:frame===8?1.45:frame===9?.25:frame===10?.6:open?.45:-.12
  scythe(r,weaponX,weaponY,angle);r(bone,weaponX-4,weaponY-3,8,6);r('#857679',weaponX-4,weaponY+2,8,2)
  if(hurt){r('#f0c8ab',x-8,y+10,5,2);r(ruby,x+10,y+28,4,3)}
  if(strike){r('#deab83',x+16,y+25,3,2);r(soul,x-28,handY+9,3,2)}
}
let atlas:HTMLCanvasElement|undefined
export function executionerAtlas(){
  if(atlas)return atlas
  const c=document.createElement('canvas');c.width=columns*cell;c.height=count/columns*cell;const ctx=c.getContext('2d')!;ctx.imageSmoothingEnabled=false
  for(let i=0;i<count;i++){ctx.save();ctx.translate(i%columns*cell,Math.floor(i/columns)*cell);ctx.beginPath();ctx.rect(0,0,cell,cell);ctx.clip();paintExecutionerFrame(ctx,i);ctx.restore()}
  atlas=c;return c
}
export function drawExecutionerFrame(ctx:CanvasRenderingContext2D,frame:number,size=106){ctx.drawImage(executionerAtlas(),frame%columns*cell,Math.floor(frame/columns)*cell,cell,cell,Math.round(-size/2),Math.round(-size*83/cell),size,size)}
export function drawExecutioner(ctx:CanvasRenderingContext2D,e:Readonly<Enemy>,now:number,walk:number,size:number){
  const g=e.executioner;if(!g)return false
  const cast=g.cast,impact=g.impact,open=executionerOpen(e,now),hit=now-g.hurtAt<.15
  let frame=walk
  if(impact&&now-impact.at<.18)frame=impact.cast.kind==='sweep'?6:impact.cast.kind==='chain'?8:10
  else if(open)frame=11+Math.floor(now*7)%2
  else if(cast&&!cast.released)frame=cast.kind==='sweep'?5:cast.kind==='chain'?7:9
  else if(hit)frame=13
  drawExecutionerFrame(ctx,frame,size);if(hit){ctx.fillStyle='#f2d7b5';ctx.fillRect(-5,-size*.54,3,3)}
  return true
}
export function drawExecutionerPattern(ctx:CanvasRenderingContext2D,c:Readonly<ExecutionerCast>,now:number,cx:number,cy:number,impact=false){
  const x=c.origin.x-cx,y=c.origin.y-cy,rules=executionerRules,progress=Math.max(0,Math.min(1,(now-c.startedAt)/(c.strikeAt-c.startedAt)))
  ctx.save();ctx.fillStyle=impact?'#c36a9c88':'#b98b4c30';ctx.strokeStyle=impact?'#eab6cf':'#ffd08a';ctx.lineWidth=2
  if(!impact)ctx.setLineDash([6,4])
  if(c.kind==='sweep'){
    const a=c.angle-rules.sweep.arc,b=c.angle+rules.sweep.arc,r=rules.sweep.radius
    ctx.beginPath();ctx.moveTo(x,y);ctx.arc(x,y,r,a,b);ctx.closePath();ctx.fill();ctx.stroke()
    ctx.beginPath();ctx.arc(x,y,r-6,a,a+(b-a)*progress);ctx.setLineDash([]);ctx.stroke()
  }else if(c.kind==='chain'){
    const tx=x+Math.cos(c.angle)*c.length,ty=y+Math.sin(c.angle)*c.length
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(tx,ty);ctx.lineCap='round';ctx.lineWidth=rules.chain.width*2;ctx.strokeStyle=impact?'#cda4bb99':'#d69a4438';ctx.setLineDash([]);ctx.stroke()
    ctx.lineWidth=3;ctx.strokeStyle=impact?'#f2d4ea':'#ffd08a';ctx.setLineDash([8,5]);ctx.stroke()
    for(let i=22;i<c.length;i+=22){const px=x+Math.cos(c.angle)*i,py=y+Math.sin(c.angle)*i;ctx.strokeRect(px-3,py-3,6,6)}
  }else{
    const inner=rules.toll.inner,outer=rules.toll.outer
    ctx.beginPath();ctx.arc(x,y,outer,0,Math.PI*2);ctx.arc(x,y,inner,0,Math.PI*2,true);ctx.fill('evenodd');ctx.stroke()
    ctx.strokeStyle=impact?'#f0becd':'#f6d899';ctx.setLineDash([]);ctx.beginPath();ctx.arc(x,y,outer-6,-Math.PI/2,-Math.PI/2+2*Math.PI*progress);ctx.stroke()
    for(let i=0;i<12;i++){const a=i*Math.PI/6;ctx.fillStyle=impact?'#f1c7e3':'#d6b483';ctx.fillRect(Math.round(x+Math.cos(a)*(outer-16)),Math.round(y+Math.sin(a)*(outer-16)),3,5)}
  }
  ctx.restore()
}
