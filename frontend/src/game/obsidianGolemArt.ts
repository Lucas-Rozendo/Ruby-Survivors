import type { Enemy } from './survival'
import type { GolemWave } from './golemEncounter'
import { coreOpen, waveRadius, encounterRules } from './golemEncounter'

const cell=96,columns=6,count=22
type Paint=(c:string,x:number,y:number,w:number,h:number)=>void
const p=(ctx:CanvasRenderingContext2D):Paint=>(c,x,y,w,h)=>{if(w>0&&h>0){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}}
const outline='#0e0d19',deep='#25283c',mid='#393f55',stone='#555e73',light='#68798f',ruby='#97203f',bright='#e83a53',hot='#ff9980'
function poly(r:Paint,c:string,pts:number[][]){
  for(let y=Math.floor(Math.min(...pts.map(q=>q[1])));y<Math.ceil(Math.max(...pts.map(q=>q[1])));y++){
    const hits:number[]=[];for(let i=0;i<pts.length;i++){const [ax,ay]=pts[i],[bx,by]=pts[(i+1)%pts.length];if((ay<=y+.5&&by>y+.5)||(by<=y+.5&&ay>y+.5))hits.push(ax+(bx-ax)*(y+.5-ay)/(by-ay))}
    hits.sort((a,b)=>a-b);for(let i=0;i+1<hits.length;i+=2){const a=Math.ceil(hits[i]),b=Math.ceil(hits[i+1]);r(c,a,y,b-a,1)}
  }
}
function rock(r:Paint,x:number,y:number,w:number,h:number,variant=0){
  const q=(a:number,b:number)=>[x+a*w,y+b*h]
  poly(r,outline,[q(.12,.04),q(.74,0),q(1,.23),q(.96,.77),q(.75,1),q(.19,.95),q(0,.66),q(.03,.25)])
  poly(r,mid,[q(.14,.1),q(.71,.06),q(.95,.25),q(.89,.75),q(.73,.94),q(.2,.89),q(.06,.62),q(.08,.27)])
  poly(r,stone,[q(.14,.1),q(.71,.06),q(.95,.25),q(.54,.39),q(.27,.33),q(.08,.27)])
  poly(r,deep,[q(.54,.39),q(.95,.25),q(.89,.75),q(.73,.94),q(.57,.72)])
  poly(r,light,[q(.14,.1),q(.71,.06),q(.49,.17),q(.24,.2),q(.08,.27)])
  poly(r,'#30313c',[q(.06,.62),q(.27,.33),q(.54,.39),q(.41,.66),q(.2,.89)])
  if(variant%2===0){r('#211e2a',x+Math.round(w*.38),y+Math.round(h*.46),2,4);r('#24212c',x+Math.round(w*.36),y+Math.round(h*.54),5,1);r('#773140',x+Math.round(w*.41),y+Math.round(h*.49),2,3)}
}
function shard(r:Paint,x:number,y:number,w:number,h:number,lean:number){
  poly(r,outline,[[x-w,y],[x-w,y-h*.57],[x+lean,y-h],[x+w,y-h*.62],[x+w,y-1],[x+2,y+3]])
  poly(r,'#70233c',[[x-w+1,y-1],[x-w+1,y-h*.57],[x+lean,y-h+2],[x+w-1,y-h*.6],[x+w-1,y-2],[x+2,y+1]])
  poly(r,ruby,[[x+lean,y-h+2],[x+w-1,y-h*.6],[x+w-1,y-2],[x+2,y+1],[x+1,y-h*.43]])
  poly(r,bright,[[x-w+1,y-h*.57],[x+lean,y-h+2],[x+1,y-h*.43],[x-w+2,y-2]])
  r(hot,x+lean,y-h+3,1,Math.max(2,Math.round(h*.24)))
}
function fissure(r:Paint,x:number,y:number){r('#742a3d',x,y,3,2);r(ruby,x+2,y+1,5,2);r(bright,x+6,y+2,2,2);r(ruby,x+7,y+3,4,2)}
function arm(r:Paint,x:number,y:number,side:number,raised:number,variant:number){
  const elbowX=x+side*4,elbowY=y+13-raised,fistX=x+side*5,fistY=Math.min(63,y+34-raised*1.7)
  rock(r,elbowX-9,elbowY-4,18,24,variant);fissure(r,elbowX-5,elbowY+7)
  rock(r,fistX-14,fistY-7,28,24,variant+1);rock(r,fistX-13,fistY+7,13,12,1);rock(r,fistX,fistY+7,13,12,0)
  shard(r,fistX+side*8,fistY+2,4,15,side*3);shard(r,fistX+side*4,fistY-2,4,10,0)
}
function nucleus(r:Paint,x:number,y:number,open:boolean,flash:boolean){
  const w=open?11:7,h=open?12:9
  poly(r,outline,[[x-w-3,y-5],[x-5,y-h-3],[x+6,y-h-3],[x+w+3,y-4],[x+w+2,y+6],[x+3,y+h+3],[x-5,y+h+2],[x-w-3,y+3]])
  poly(r,open?'#632237':'#511b32',[[x-w,y-4],[x-4,y-h],[x+5,y-h],[x+w,y-4],[x+w,y+5],[x+2,y+h],[x-5,y+h-2],[x-w,y+2]])
  poly(r,open?bright:ruby,[[x,y-h+2],[x+w-3,y],[x,y+h-2],[x-w+3,y]])
  poly(r,hot,[[x,y-h+4],[x+4,y],[x,y+h-5],[x-3,y+1]])
  if(open){r('#fff6da',x-1,y-4,3,8);r('#ffb89a',x-3,y-1,7,3);if(flash){r(hot,x-13,y-2,3,2);r(hot,x+11,y+4,3,2)}}
}
export function paintObsidianFrame(ctx:CanvasRenderingContext2D,frame:number){
  const r=p(ctx)
  if(frame>=18){const k=frame-18,sink=k*6
    if(k<3){rock(r,30-k*3,49+sink,36-k*6,24-k*4,k);nucleus(r,48,59+sink,false,false)}
    for(let j=0;j<6;j++){const x=14+j*12+(j%2?-1:1)*k*2,y=75-(j%3)*5;rock(r,x,y,10+k%2*2,8,k+j);if(j%2===0)shard(r,x+5,y+4,3,9-k*2,j%3-1)}
    if(k<2){r(bright,46,37+sink,3,5);r(hot,60,46+sink,2,3);r(ruby,27,54+sink,3,3)}return
  }
  const walk=frame>=1&&frame<=4?([0,3,0,-3,0][frame]):0,open=frame===15||frame===16,hurt=frame===17
  const quake=frame===5||frame===6,slam=frame===7,eruption=frame>=9&&frame<=11,throwing=frame>=12&&frame<=14
  const crouch=slam?7:open?4:hurt?2:0,top=13+crouch,raise=quake?(frame===5?13:20):eruption?(frame===9?7:16):0
  const rightRaise=throwing?(frame===12?13:frame===13?20:4):raise,leftRaise=throwing?2:raise
  // Feet and lower chassis: staggered stride, heavy faceted stone, not a humanoid suit.
  rock(r,26+walk,59+crouch/2,19,19,1);rock(r,51-walk,57+crouch/2,19,21,0)
  rock(r,20+walk,73,26,12,0);rock(r,50-walk,73,27,12,1)
  r('#6b2a3d',33+walk,75,8,2);r(ruby,60-walk,74,8,2)
  // Unequal crystal crowns on dorsal rocks, short recessed head and split granite plates.
  rock(r,24,top+6,48,42,0);shard(r,34,top+9,7,19,-5);shard(r,44,top+11,8,22,2);shard(r,58,top+8,5,15,3)
  rock(r,13,top+5,28,27,1);rock(r,56,top+2,27,31,0)
  shard(r,20,top+11,5,16,-4);shard(r,69,top+8,6,19,4);shard(r,77,top+13,4,12,3)
  rock(r,31,top+3,32,22,0);r(outline,37,top+15,20,5);r(bright,39,top+16,6,2);r(bright,51,top+16,4,2)
  rock(r,29-(open?4:0),top+25,20,30,0);rock(r,49+(open?4:0),top+25,20,30,1)
  fissure(r,26,top+34);fissure(r,54,top+39);nucleus(r,48,top+37,open,frame===16)
  rock(r,37,top+47,22,12,1);shard(r,47,top+57,4,9,0)
  arm(r,20,top+9+(slam?3:0),-1,leftRaise+walk*.45,0);arm(r,75,top+10+(slam?3:0),1,rightRaise-walk*.45,1)
  if(throwing&&frame!==14){rock(r,67,Math.max(2,top+13-rightRaise*1.4),23,18,0);shard(r,79,Math.max(11,top+19-rightRaise*1.4),4,10,2)}
  if(hurt){r(hot,40,top+16,6,2);r(bright,24,top+25,4,2);r(hot,46,top+32,4,4);r(bright,67,top+27,3,3)}
}
let atlas:HTMLCanvasElement|undefined
export function obsidianAtlas(){
  if(atlas)return atlas
  const canvas=document.createElement('canvas');canvas.width=columns*cell;canvas.height=Math.ceil(count/columns)*cell
  const ctx=canvas.getContext('2d')!;ctx.imageSmoothingEnabled=false
  for(let i=0;i<count;i++){ctx.save();ctx.translate(i%columns*cell,Math.floor(i/columns)*cell);ctx.beginPath();ctx.rect(0,0,cell,cell);ctx.clip();paintObsidianFrame(ctx,i);ctx.restore()}
  atlas=canvas;return canvas
}
export function drawObsidianFrame(ctx:CanvasRenderingContext2D,frame:number,size=108){ctx.drawImage(obsidianAtlas(),frame%columns*cell,Math.floor(frame/columns)*cell,cell,cell,Math.round(-size/2),Math.round(-size*83/cell),size,size)}
export function drawObsidianGolem(ctx:CanvasRenderingContext2D,e:Readonly<Enemy>,time:number,walk:number,size:number){
  if(!e.golemEncounter)return false
  const g=e.golemEncounter,c=e.golemCast,open=coreOpen(e,time),hit=time-g.hurtAt<.13
  let frame=walk
  if(open)frame=15+Math.floor(time*7)%2
  else if(c){const progress=Math.min(1,(time-c.startedAt)/(c.strikeAt-c.startedAt))
    frame=c.kind==='seismic'?(c.released?7:progress<.5?5:6):c.kind==='eruption'?(c.released?11:progress<.5?9:10):(c.released?14:progress<.5?12:13)
  }else if(hit)frame=17
  drawObsidianFrame(ctx,frame,size)
  if(hit){ctx.fillStyle='#ffdbb2';ctx.fillRect(-4,-size*.46,3,3);ctx.fillRect(15,-size*.53,2,2)}
  if(g.phase>=2){ctx.fillStyle=g.phase===3?'#ff9d78':'#d36d78';ctx.fillRect(-size*.17,-size*.67,3,3);ctx.fillRect(size*.22,-size*.62,3,3)}
  return true
}
export function drawObsidianWave(ctx:CanvasRenderingContext2D,w:Readonly<GolemWave>,now:number,cx:number,cy:number){
  const x=w.x-cx,y=w.y-cy,pending=now<w.starts,r=pending?encounterRules.waveStart:waveRadius(w,now)
  ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.lineWidth=pending?2:encounterRules.waveThickness*2;ctx.strokeStyle=pending?'#ffd18b':'#e953566b';ctx.setLineDash(pending?[4,4]:[]);ctx.stroke()
  if(!pending){ctx.lineWidth=3;ctx.strokeStyle='#ffd09b';ctx.stroke();for(let i=0;i<12;i++){const a=i*Math.PI/6,px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;ctx.fillStyle='#ef9a70';ctx.fillRect(Math.round(px-2),Math.round(py-2),4,4)}}
  ctx.restore()
}
