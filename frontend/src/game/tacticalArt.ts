import type { Enemy } from './survival'
import type { TacticalRole } from './enemyTactics'
import { protectedDamageScale, tacticRules } from './enemyTactics'
import rules from './rules.json'

export const tacticalRoles=['pursuer','flanker','ward','ranged','charger','summoner','controller','thrall'] as const
const cell=48,frames=8
type Paint=(c:string,x:number,y:number,w:number,h:number)=>void
const paint=(ctx:CanvasRenderingContext2D):Paint=>(c,x,y,w,h)=>{if(w>0&&h>0){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}}
// Rasterize silhouette edges as hard pixel rows rather than antialiased paths.
function poly(r:Paint,c:string,points:number[][]){
  const lo=Math.min(...points.map(p=>p[1])),hi=Math.max(...points.map(p=>p[1]))
  for(let y=lo;y<hi;y++){const crossings:number[]=[]
    for(let i=0;i<points.length;i++){const [ax,ay]=points[i],[bx,by]=points[(i+1)%points.length];if((ay<=y+.5&&by>y+.5)||(by<=y+.5&&ay>y+.5))crossings.push(ax+(bx-ax)*(y+.5-ay)/(by-ay))}
    crossings.sort((a,b)=>a-b);for(let i=0;i+1<crossings.length;i+=2){const x=Math.ceil(crossings[i]),end=Math.ceil(crossings[i+1]);r(c,x,y,end-x,1)}
  }
}
const dark='#171624',steel='#4d5266',light='#8c97a6',ivory='#e6d5b9',bronze='#a77957',ruby='#c84b62',shine='#ffac96'
function gem(r:Paint,x:number,y:number,c=ruby,hi=shine){poly(r,dark,[[x,y-6],[x+5,y],[x,y+7],[x-5,y]]);poly(r,c,[[x,y-4],[x+3,y],[x,y+5],[x-3,y]]);r(hi,x-1,y-3,2,4)}
function feet(r:Paint,step:number,color=steel){r(dark,15,36+step,9,7);r(dark,26,36-step,9,7);r(color,17,37+step,5,4);r(color,27,37-step,6,4);r(light,17,37+step,3,1)}
function robe(r:Paint,y:number,step:number,c:string,highlight:string){
  poly(r,dark,[[17,y+8],[30,y+8],[40,39],[29,43-step],[24,39],[18,43+step],[8,39]])
  poly(r,c,[[18,y+10],[29,y+10],[36,38],[29,40-step],[24,36],[18,40+step],[12,38]])
  poly(r,highlight,[[19,y+11],[23,y+11],[20,31],[14,36]])
  r('#332437',23,y+14,3,17)
}
function hood(r:Paint,x:number,y:number,c:string,h:string){
  poly(r,dark,[[x,y-3],[x+8,y+5],[x+9,y+14],[x+4,y+17],[x-7,y+15],[x-9,y+8]])
  poly(r,c,[[x,y],[x+6,y+6],[x+6,y+13],[x-6,y+13],[x-6,y+7]])
  poly(r,h,[[x,y],[x-5,y+7],[x-5,y+12],[x-2,y+6]])
  r(dark,x-3,y+8,8,6);r(ivory,x-2,y+9,2,2);r(ivory,x+3,y+9,2,2)
}
function staff(r:Paint,x:number,y:number,c:string,hi:string,attack:boolean){
  r(dark,x-2,y+5,5,32-y);r(bronze,x,y+5,1,32-y);r(dark,x-5,y-3,11,10)
  gem(r,x,y+1,c,hi);if(attack){r(hi,x-7,y-3,2,2);r(hi,x+6,y+4,2,2)}
}

export function paintTacticalFrame(ctx:CanvasRenderingContext2D,role:TacticalRole,frame:number){
  const r=paint(ctx),step=frame===1||frame===4?1:frame===2||frame===3?-1:0,wind=frame===5,attack=frame===6,bob=wind?-1:0
  if(role==='pursuer'){
    const y=attack?27:25+step;poly(r,dark,[[5,41],[7,y+8],[13,y],[23,y-3],[34,y],[40,y+9],[43,41],[33,44],[13,44]])
    poly(r,'#532e46',[[9,40],[12,y+8],[19,y],[29,y],[36,y+7],[39,40],[32,42],[16,42]])
    poly(r,'#a24461',[[12,y+8],[19,y],[28,y],[33,y+5],[23,y+5],[17,y+13],[12,40]])
    r('#e48a86',18,y+2,8,2);gem(r,28,y+10);r(dark,13,39,4,2);r(dark,34,39,4,2);return
  }
  if(role==='flanker'){
    const lift=frame===1||frame===3?5:0
    for(const side of [-1,1]){
      const q=(x:number,y:number)=>[24+side*x,y]
      poly(r,dark,[q(2,30),q(11,18-lift),q(23,19-lift),q(21,34),q(14,30),q(10,39),q(5,34)])
      poly(r,'#55415f',[q(4,30),q(12,21-lift),q(20,21-lift),q(18,30),q(13,28),q(10,35)])
      poly(r,'#90617c',[q(5,30),q(12,21-lift),q(17,22-lift),q(12,25),q(10,34)])
    }
    poly(r,dark,[[16,18],[21,23],[27,23],[32,18],[32,35],[24,40],[16,35]])
    poly(r,'#62516f',[[18,23],[23,26],[29,23],[29,34],[24,37],[19,34]])
    r('#dd8ca4',20,28,3,2);r('#dd8ca4',27,28,3,2);r(ivory,23,34,2,2);return
  }
  if(role==='thrall'){
    const y=14+step;poly(r,dark,[[16,y],[28,y],[32,y+9],[29,y+16],[34,38],[25,42],[14,39],[12,y+16]])
    poly(r,'#47635f',[[18,y+1],[27,y+1],[30,y+9],[25,y+16],[29,36],[23,40],[17,36],[19,y+15]])
    r('#9eb4a0',17,y+3,12,8);r('#d3d1af',18,y+3,10,4);r(dark,19,y+7,3,2);r(dark,25,y+7,3,2);r('#91b9a5',20,y+13,7,2);r('#91b9a5',19,y+16,8,2);r('#6f8e80',17,34,3,5);r('#6f8e80',27,34,3,5);return
  }
  feet(r,step)
  if(role==='ward'||role==='charger'){
    const y=4+bob;poly(r,dark,[[16,y+12],[31,y+12],[39,y+22],[34,37],[28,40],[17,39],[10,35],[8,y+22]])
    poly(r,role==='ward'?'#596070':'#61343f',[[16,y+14],[31,y+14],[35,y+23],[31,35],[17,36],[12,y+23]])
    r(light,14,y+16,8,3);r('#353344',22,y+21,8,12);r(bronze,17,y+30,15,3)
    poly(r,dark,[[16,y+1],[23,y-1],[31,y+3],[33,y+13],[29,y+17],[17,y+16],[14,y+10]])
    poly(r,steel,[[18,y+3],[24,y+1],[30,y+5],[30,y+13],[18,y+13]])
    r(light,18,y+4,5,3);r(dark,19,y+10,11,3);r(role==='ward'?'#c5d7d6':shine,22,y+10,6,1)
    if(role==='ward'){
      const sx=wind?7:3;poly(r,dark,[[sx,19],[sx+17,17],[sx+21,22],[sx+19,35],[sx+10,43],[sx+1,36]])
      poly(r,bronze,[[sx+2,21],[sx+16,19],[sx+18,23],[sx+16,34],[sx+10,40],[sx+3,34]])
      poly(r,'#425a69',[[sx+5,23],[sx+15,22],[sx+15,33],[sx+10,36],[sx+5,33]])
      gem(r,sx+10,28,'#85aeb4','#d6f0e5');r('#e0b787',sx+3,22,2,11)
    }else{
      poly(r,dark,[[15,y+6],[7,y-2],[8,y+10],[14,y+14],[30,y+9],[40,y-2],[39,y+11],[32,y+14]])
      poly(r,'#b18468',[[14,y+8],[9,y+1],[10,y+9],[15,y+12]]);poly(r,'#b18468',[[32,y+10],[38,y+1],[37,y+9],[32,y+13]])
      poly(r,dark,[[31,20],[46,attack?17:11],[45,25],[35,36],[30,31]])
      poly(r,'#ac5360',[[33,21],[44,attack?19:15],[43,25],[35,32]])
      r('#e09987',35,21,6,2);gem(r,25,y+25)
    }
    return
  }
  const y=4+bob
  if(role==='ranged'){
    robe(r,y+4,step,'#5d344e','#966479');hood(r,23,y+2,'#73405c','#9f6277');r('#a77957',18,y+23,12,2)
    staff(r,39,wind?7:12,'#c74f83','#ffd2e4',attack);r('#bf8c7e',31,y+24,7,4)
  }else if(role==='summoner'){
    robe(r,y+4,step,'#38524f','#6e887c');hood(r,23,y+1,'#526b60','#8da18a')
    poly(r,ivory,[[17,5],[11,1],[13,13],[18,17],[29,17],[35,1],[33,13],[29,9]])
    r('#4b4747',19,12,9,3);r('#b7d8c0',20,12,2,2);r('#b7d8c0',25,12,2,2)
    r(dark,34,20,3,13);r(bronze,35,20,1,12);poly(r,dark,[[31,30],[39,30],[43,39],[38,43],[31,41],[29,36]])
    poly(r,'#9a7957',[[33,31],[38,31],[40,37],[37,40],[32,38]]);r('#a1d5bc',33,35,5,2);if(attack)r('#d8f6d9',30,28,3,2)
  }else{
    robe(r,y+4,step,'#443353','#86628e');hood(r,23,y+1,'#62456e','#a47dad')
    poly(r,dark,[[13,11],[13,2],[19,7],[24,0],[29,7],[35,2],[35,13],[24,17]])
    poly(r,bronze,[[15,10],[15,5],[20,9],[24,3],[28,9],[33,5],[33,11],[24,14]])
    gem(r,24,24,'#a25bad','#f1c4ef');staff(r,40,wind?7:12,'#a25bad','#f1c4ef',attack)
    r('#a47dad',10,28,3,6);r('#dbc1e6',11,27,2,2)
  }
}

let atlas:HTMLCanvasElement|undefined
export function tacticalAtlas(){
  if(atlas)return atlas
  const canvas=document.createElement('canvas');canvas.width=cell*frames;canvas.height=cell*tacticalRoles.length
  const ctx=canvas.getContext('2d')!;ctx.imageSmoothingEnabled=false
  tacticalRoles.forEach((role,row)=>{for(let frame=0;frame<frames;frame++){ctx.save();ctx.translate(frame*cell,row*cell);ctx.beginPath();ctx.rect(0,0,cell,cell);ctx.clip();paintTacticalFrame(ctx,role,frame);ctx.restore()}})
  atlas=canvas;return canvas
}
export function drawTacticalActor(ctx:CanvasRenderingContext2D,e:Readonly<Enemy>,frame:number,size:number){
  const t=e.tactics;if(!t)return false
  const row=tacticalRoles.indexOf(t.role),phase=t.cast?.phase
  const index=phase==='warning'?5:phase==='dash'||phase==='zone'?6:phase==='recovery'?7:Math.min(4,frame)
  ctx.drawImage(tacticalAtlas(),index*cell,row*cell,cell,cell,Math.round(-size/2),Math.round(-size*42/cell),size,size)
  return true
}
export function drawTacticalWarning(ctx:CanvasRenderingContext2D,e:Readonly<Enemy>,cameraX:number,cameraY:number){
  const t=e.tactics;if(!t)return
  const x=e.x-cameraX,y=e.y-cameraY,c=t.cast
  if(t.role==='ward'){
    ctx.save();ctx.beginPath();ctx.arc(x,y,tacticRules.aura,0,Math.PI*2);ctx.strokeStyle='#82b6b56a';ctx.setLineDash([4,7]);ctx.stroke();ctx.restore()
  }
  if(!c||c.phase==='recovery')return
  const tx=c.target.x-cameraX,ty=c.target.y-cameraY,warning=c.phase==='warning'
  ctx.save()
  if(t.role==='charger'||t.role==='ranged'){
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(tx,ty);ctx.strokeStyle=warning?'#e9a64b35':'#ef466652';ctx.lineWidth=t.role==='charger'?2*(rules.enemies.elite.radius+rules.survival.radius):7;ctx.stroke()
    ctx.strokeStyle=warning?'#ffd18c':'#ff8d83';ctx.lineWidth=2;ctx.setLineDash([6,5]);ctx.stroke()
  }else if(t.role==='summoner'||t.role==='controller'){
    const radius=t.role==='summoner'?42:tacticRules.zoneRadius
    ctx.beginPath();ctx.arc(tx,ty,radius,0,Math.PI*2);ctx.fillStyle=warning?'#a67d3f38':'#b82b725e';ctx.fill();ctx.strokeStyle=warning?'#f3c17a':'#f47fa8';ctx.lineWidth=2;ctx.setLineDash(warning?[6,5]:[]);ctx.stroke()
    for(let i=0;i<8;i++){const a=i*Math.PI/4,px=Math.round(tx+Math.cos(a)*(radius-7)),py=Math.round(ty+Math.sin(a)*(radius-7));ctx.fillStyle=warning?'#e9c48a':'#ec90bc';ctx.fillRect(px-2,py-2,4,4)}
  }
  ctx.restore()
}
export function drawTacticalBadge(ctx:CanvasRenderingContext2D,s:Parameters<typeof protectedDamageScale>[0],e:Readonly<Enemy>,x:number,y:number,size:number){
  if(!e.tactics)return
  const r=paint(ctx)
  if(e.kind==='elite'){
    const top=y-size*.87-8; r(dark,x-15,top,30,5);r('#b97858',x-14,top+1,28*e.health/e.maxHealth,3)
    poly(r,bronze,[[x-5,top-2],[x,top-7],[x+5,top-2],[x,top+1]])
  }
  if(protectedDamageScale(s,e)<1){r('#18353d',x-5,y-5,10,5);r('#91c9c5',x-4,y-5,8,1);r('#91c9c5',x-2,y-3,4,2)}
}
