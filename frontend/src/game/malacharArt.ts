import type { Enemy } from './survival'
import type { MalacharCast } from './malachar'
import { malacharOpen, malacharRules } from './malachar'

const cell=96,cols=5,count=20,ink='#18131e',shadow='#2c2030',wine='#57253c',cloth='#81374a',fold='#ab5660',bronze='#99704d',gold='#cfab76',bone='#d5c8ae',red='#d7475e',glow='#ffd5a2'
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
function gem(p:Painter,x:number,y:number,r:number,lit=false){p.poly(ink,[[x,y-r-1],[x+r+1,y],[x,y+r+1],[x-r-1,y]]);p.poly(lit?glow:red,[[x,y-r],[x+r,y],[x,y+r],[x-r,y]]);p.poly(lit?'#fff1cd':'#a92e49',[[x,y-r],[x+r,y],[x,y+r]]);p.rect(bone,x-1,y-2,2,2)}
function halo(p:Painter,x:number,y:number,broken:boolean,lit:boolean){
  for(let i=0;i<12;i++){if(broken&&(i===1||i===2||i===7))continue;const a=i*Math.PI/6,b=(i+1)*Math.PI/6,pt=(v:number,r:number)=>[x+Math.cos(v)*r,y+Math.sin(v)*r];p.line(ink,pt(a,22),pt(b,22),4);p.line(lit?gold:bronze,pt(a,22),pt(b,22),2);if(i%2===0){p.line(ink,pt(a,24),pt(a,28),4);p.line(gold,pt(a,24),pt(a,27),2)}}
}
function staff(p:Painter,x:number,y:number,angle:number,lit:boolean){const pt=(a:number,b:number)=>[x+.82*(a*Math.cos(angle)-b*Math.sin(angle)),y+.82*(a*Math.sin(angle)+b*Math.cos(angle))];p.line(ink,pt(0,-34),pt(0,29),5);p.line(bronze,pt(0,-34),pt(0,29),3);p.line(gold,pt(-1,-32),pt(-1,26),1)
  p.poly(ink,[pt(-9,-27),pt(-12,-36),pt(0,-48),pt(12,-36),pt(9,-27),pt(0,-21)])
  p.poly(bronze,[pt(-7,-28),pt(-10,-36),pt(0,-45),pt(10,-36),pt(7,-28),pt(0,-24)])
  p.poly(ink,[pt(0,-40),pt(6,-35),pt(0,-29),pt(-6,-35)]);p.poly(lit?glow:red,[pt(0,-39),pt(4,-35),pt(0,-30),pt(-4,-35)]);p.line(gold,pt(-8,-36),pt(0,-44),2);p.line(gold,pt(0,-44),pt(8,-36),2)
}
function book(p:Painter,x:number,y:number,open:boolean){p.poly(ink,[[x-13,y-8],[x-2,y-6],[x+10,y-9],[x+13,y+8],[x,y+11],[x-13,y+7]]);p.poly(wine,[[x-11,y-6],[x-1,y-4],[x+9,y-7],[x+11,y+6],[x,y+9],[x-11,y+5]]);p.poly(open?bone:bronze,[[x-10,y-5],[x-1,y-3],[x-1,y+6],[x-10,y+4]]);p.poly(open?'#b6a58e':gold,[[x+1,y-3],[x+9,y-6],[x+10,y+4],[x+1,y+7]]);for(let i=0;i<3;i++){p.rect(wine,x-8,y-2+i*2,5,1);p.rect(wine,x+3,y-2+i*2,5,1)}}
export function paintMalacharFrame(ctx:CanvasRenderingContext2D,frame:number){const p=painter(ctx),{rect,poly,line}=p
  if(frame>=16){const k=frame-16;if(k<3){poly(ink,[[28,58+k*6],[46,45+k*12],[65,59+k*5],[81,81],[15,82]]);poly(wine,[[32,61+k*6],[45,50+k*11],[58,62+k*5],[72,78],[22,79]]);line(gold,[31,70+k*3],[59,76],2)}for(let i=0;i<5;i++){const x=23+i*12,y=77-(i%3)*2;rect(bronze,x,y,5,3);rect(shadow,x-3,y+3,8,2)}if(k<2)gem(p,46,65+k*5,4-k,k===0);book(p,69,78,false);return}
  const step=[0,2,0,-2,0][frame]??0,open=frame===12||frame===13,ward=frame===11,hurt=frame===14||frame===15,prepare=[5,7,9].includes(frame),active=[6,8,10].includes(frame)
  const x=44+(hurt?-2:0),y=31+(open?3:prepare?-2:0)
  // Broken bronze aureole, forked ceremonial mitre and narrow faceless mask.
  halo(p,x,y+1,open||hurt,prepare||ward||active)
  const hem=84,wing=prepare?4:0
  poly(ink,[[x-15,y+7],[x+16,y+7],[x+27,52],[x+32-wing,hem-3],[x+15,hem],[x+4,hem-3-step],[x-7,hem],[x-25,hem-2],[x-30+wing,69],[x-24,48]])
  poly(wine,[[x-13,y+10],[x+13,y+10],[x+24,52],[x+28-wing,hem-6],[x+14,hem-4],[x+3,hem-6-step],[x-8,hem-3],[x-23,hem-5],[x-26+wing,69]])
  poly(cloth,[[x-15,y+13],[x-6,y+15],[x-7,50],[x-17,77],[x-22,79],[x-20,64]])
  poly(shadow,[[x+5,y+16],[x+14,y+15],[x+23,56],[x+14,79],[x+5,75],[x+10,53]])
  rect(ink,x-12,79+step,11,6);rect(ink,x+4,79-step,11,6);rect(bronze,x-11,80+step,8,2);rect(bronze,x+6,80-step,7,2)
  // Tall split stole and engraved shoulder plates, with visible gap when the vow breaks.
  const gap=open?6:0
  poly(ink,[[x-18,y+7],[x-29,y+16],[x-25,y+28],[x-9-gap,y+25],[x+8+gap,y+25],[x+28,y+24],[x+27,y+14],[x+16,y+8]])
  poly(bronze,[[x-19,y+9],[x-27,y+16],[x-23,y+24],[x-9-gap,y+21],[x+8+gap,y+21],[x+25,y+22],[x+25,y+15],[x+17,y+10]])
  poly(gold,[[x-25,y+16],[x-18,y+11],[x-10-gap,y+15],[x-13-gap,y+18],[x-23,y+19]])
  poly(gold,[[x+11+gap,y+15],[x+18,y+11],[x+24,y+15],[x+23,y+18],[x+14+gap,y+18]])
  poly(shadow,[[x-11-gap,y+20],[x-4-gap,y+20],[x-5-gap,73],[x-14-gap,78],[x-17-gap,74],[x-10-gap,50]])
  poly(cloth,[[x-9-gap,y+22],[x-5-gap,y+22],[x-7-gap,71],[x-14-gap,75],[x-10-gap,49]])
  poly(bronze,[[x+4+gap,y+20],[x+10+gap,y+20],[x+11+gap,51],[x+17+gap,73],[x+10+gap,78],[x+4+gap,72]])
  line(gold,[x+6+gap,y+23],[x+9+gap,69],1);for(let i=0;i<3;i++)rect(gold,x-13-gap+i,61+i*4,3,2)
  gem(p,x,y+27,open?7:5,open||ward);rect(open?glow:gold,x-4,55,8,2);line(bronze,[x-16,75],[x-25,79],2);line(bronze,[x+16,75],[x+26,78],2)
  poly(ink,[[x-12,y+6],[x-13,y-16],[x-7,y-25],[x,y-15],[x+7,y-25],[x+13,y-16],[x+12,y+8],[x,y+15]])
  poly(wine,[[x-10,y+5],[x-11,y-15],[x-7,y-22],[x,y-12],[x+7,y-22],[x+11,y-15],[x+10,y+7],[x,y+11]])
  line(gold,[x-7,y-20],[x-8,y-3],2);line(gold,[x+7,y-20],[x+8,y-3],2);gem(p,x,y-8,4,prepare||active)
  poly(ink,[[x-9,y],[x+9,y],[x+10,y+7],[x+5,y+16],[x-5,y+16],[x-10,y+7]])
  poly(bone,[[x-7,y+1],[x+7,y+1],[x+8,y+6],[x+4,y+13],[x-4,y+13],[x-8,y+6]])
  rect(ink,x-6,y+4,5,3);rect(ink,x+1,y+4,5,3);rect(red,x-5,y+5,3,1);rect(red,x+2,y+5,3,1);rect(shadow,x-1,y+9,2,2)
  const handY=frame===9?39:frame===10?49:59,staffY=frame===7?48:frame===8?51:frame===5?47:57,staffX=frame===6?58:frame===8?64:73,angle=frame===6?.78:frame===8?.58:prepare?-.24:open?.32:0
  poly(shadow,[[x-23,y+17],[x-17,y+20],[19,handY],[10,handY-3],[14,y+29]])
  rect(bone,13,handY-4,7,5);book(p,15,handY,frame===9||frame===10||prepare||active)
  poly(cloth,[[x+19,y+17],[x+27,y+22],[staffX,staffY],[staffX-7,staffY+4],[55,y+27]])
  staff(p,staffX,staffY,angle,prepare||active||ward);rect(bone,staffX-4,staffY-3,7,6)
  if(hurt){rect(glow,x-6,y+2,4,2);rect(red,x+12,48,3,3)}
}
let atlas:HTMLCanvasElement|undefined
export function malacharAtlas(){if(atlas)return atlas;const c=document.createElement('canvas');c.width=cols*cell;c.height=count/cols*cell;const ctx=c.getContext('2d')!;ctx.imageSmoothingEnabled=false;for(let i=0;i<count;i++){ctx.save();ctx.translate(i%cols*cell,Math.floor(i/cols)*cell);ctx.beginPath();ctx.rect(0,0,cell,cell);ctx.clip();paintMalacharFrame(ctx,i);ctx.restore()}return atlas=c}
export function drawMalacharFrame(ctx:CanvasRenderingContext2D,frame:number,size=114){ctx.drawImage(malacharAtlas(),frame%cols*cell,Math.floor(frame/cols)*cell,cell,cell,Math.round(-size/2),Math.round(-size*83/cell),size,size)}
export function drawMalachar(ctx:CanvasRenderingContext2D,e:Readonly<Enemy>,now:number,walk:number,size:number){const g=e.malachar;if(!g)return false;const c=g.cast;let frame=walk
  if(malacharOpen(e,now))frame=12+Math.floor(now*7)%2
  else if(c&&now<c.end)frame=(c.kind==='edict'?5:c.kind==='eclipse'?7:9)+Number(now>=c.strike)
  else if(now-g.hurtAt<.15)frame=g.warded?15:14
  else if(g.warded)frame=11
  drawMalacharFrame(ctx,frame,size);if(now-g.hurtAt<.15){ctx.fillStyle='#ffe2bf';ctx.fillRect(-6,-size*.51,3,3)}return true}
export function drawMalacharPattern(ctx:CanvasRenderingContext2D,c:Readonly<MalacharCast>,now:number,cx:number,cy:number){if(now>=c.end)return;ctx.save();const active=now>=c.strike,progress=Math.max(0,Math.min(1,(now-c.started)/(c.strike-c.started))),x=c.origin.x-cx,y=c.origin.y-cy
  if(c.kind==='summon'){
    const radius=32;ctx.setLineDash(active?[]:[5,4]);ctx.strokeStyle=active?'#d5c1de':'#ffd18a';ctx.fillStyle=active?'#8f477a75':'#b78b4b25';ctx.lineWidth=2
    for(const q of c.spots){const px=q.x-cx,py=q.y-cy;ctx.beginPath();ctx.arc(px,py,15,0,2*Math.PI);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(px-8,py);ctx.lineTo(px,py-8);ctx.lineTo(px+8,py);ctx.lineTo(px,py+8);ctx.closePath();ctx.stroke()}
    ctx.beginPath();ctx.arc(x,y,radius,0,2*Math.PI);ctx.stroke();ctx.setLineDash([]);ctx.strokeStyle='#f8bf81';ctx.beginPath();ctx.arc(x,y,radius-5,-Math.PI/2,-Math.PI/2+2*Math.PI*progress);ctx.stroke()
    // A distinct damage-to-interrupt meter, not a second HP bar.
    const interrupted=Math.min(1,c.damage/malacharRules.summon.interrupt);ctx.fillStyle='#1b1424';ctx.fillRect(x-22,y-102,44,5);ctx.fillStyle='#ffe2ab';ctx.fillRect(x-21,y-101,42*interrupted,3)
  }else{
    const width=malacharRules[c.kind].width;for(const ray of c.rays){const ax=ray.origin.x-cx,ay=ray.origin.y-cy,bx=ray.end.x-cx,by=ray.end.y-cy,dx=bx-ax,dy=by-ay,d=Math.hypot(dx,dy)||1,nx=-dy/d*width,ny=dx/d*width
      ctx.lineCap='round';ctx.setLineDash([]);ctx.lineWidth=width*2;ctx.strokeStyle=active?'#b83c637f':'#b9974e31';ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke()
      ctx.lineWidth=2;ctx.strokeStyle=active?'#ffb8a9':'#ffcf89';ctx.setLineDash(active?[]:[5,4]);for(const sign of [-1,1]){ctx.beginPath();ctx.moveTo(ax+nx*sign,ay+ny*sign);ctx.lineTo(bx+nx*sign,by+ny*sign);ctx.stroke()}
      ctx.setLineDash([]);ctx.strokeStyle=active?'#ffe4bd':'#d6ab65';ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(ax+dx*progress,ay+dy*progress);ctx.stroke();const p=painter(ctx);for(let i=24;i<d;i+=34){const px=ax+dx/d*i,py=ay+dy/d*i;p.poly(active?glow:bronze,[[px-4,py],[px,py-4],[px+4,py],[px,py+4]])}
    }
    ctx.strokeStyle=active?'#ffb8a9':'#ffd08a';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,c.kind==='eclipse'?17:11,0,Math.PI*2);ctx.stroke()
  }ctx.restore()}
export function drawMalacharWard(ctx:CanvasRenderingContext2D,x:number,y:number,now:number,acolyte=false){ctx.save();const radius=acolyte?15:34;ctx.strokeStyle=acolyte?'#f2c2a0':'#d7acdb';ctx.fillStyle=acolyte?'#b4697828':'#ab63b22c';ctx.lineWidth=2;ctx.setLineDash([4,4]);ctx.beginPath();ctx.arc(x,y,radius,0,2*Math.PI);ctx.fill();ctx.stroke();ctx.setLineDash([]);for(let i=0;i<4;i++){const a=i*Math.PI/2+now*.7;const px=x+Math.cos(a)*radius,py=y+Math.sin(a)*radius;ctx.fillStyle='#f1d3cf';ctx.fillRect(Math.round(px)-1,Math.round(py)-2,3,4)}ctx.restore()}
