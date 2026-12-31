import { paving, propShadow, sceneryLight } from './sceneryArt'
import type { MapDefinition } from './maps'
import { ritualBeam, ritualPhase, ritualPoint, ritualRules, rituals } from './catacombExploration'

type Paint=(color:string,x:number,y:number,w:number,h:number)=>void
const hash=(x:number,y:number)=>(Math.imul(x+17,73856093)^Math.imul(y+91,19349663))>>>0
const painter=(ctx:CanvasRenderingContext2D):Paint=>(c,x,y,w,h)=>{if(w<=0||h<=0)return;ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)))}
function oval(r:Paint,c:string,x:number,y:number,rx:number,ry:number){
  for(let j=-Math.floor(ry);j<=ry;j++){const span=Math.floor(rx*Math.sqrt(Math.max(0,1-j*j/(ry*ry))));r(c,x-span,y+j,span*2+1,1)}
}
function diamond(r:Paint,x:number,y:number,w:number,h:number,c:string){
  for(let j=-h;j<=h;j++){const span=Math.floor(w*(1-Math.abs(j)/h));r(c,x-span,y+j,span*2+1,1)}
}
function candle(r:Paint,x:number,y:number){
  oval(r,'#503436',x,y+1,6,4);r('#45313a',x-2,y-2,4,6);r('#bba17b',x-1,y-4,2,5);r('#d78b4e',x-1,y-7,3,4);r('#ffe0a3',x,y-7,1,2)
}
function bones(r:Paint,x:number,y:number,n:number){
  oval(r,'#282530',x,y,7,4);r('#72666a',x-5,y-1,9,2);r('#8d7e73',x-6,y-2,2,3);r('#8d7e73',x+4,y-2,2,3)
  if(n%2===0){oval(r,'#998778',x+1,y-3,3,3);r('#493b43',x,y-3,1,1);r('#493b43',x+2,y-3,1,1);r('#7b6c68',x,y,3,1)}
}

export function paintCatacombProp(ctx:CanvasRenderingContext2D,kind:string,x:number,y:number,w:number,h:number,variant=0){
  const r=painter(ctx);ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip()
  r('#211e27',x,y,w,h)
  if(kind==='masonry'){
    for(let yy=0;yy<h;yy+=8)for(let xx=-(yy%16===0?0:6);xx<w;xx+=12){
      const n=hash(variant+xx,yy),c=['#46404b','#514650','#3c3944','#5b4d56'][n%4]
      r(c,x+xx+1,y+yy+1,11,6);r('#78636d',x+xx+2,y+yy+1,9,1);r('#302a35',x+xx+1,y+yy+6,11,1)
      if(n%3===0)r('#332b36',x+xx+7,y+yy+2,1,3)
    }
    r('#71616c',x,y,w,2);r('#27222b',x,y+h-3,w,3)
  }else if(kind==='column'){
    const cx=x+w/2,cy=y+h/2
    oval(r,'#16151e',cx,cy+3,w/2-1,h/2-3);oval(r,'#51454f',cx,cy,w/2-3,h/2-5)
    r('#302c37',cx-w*.31,y+5,w*.62,h-12);r('#6d5d69',cx-w*.31,y+5,w*.23,h-13)
    r('#453f4b',cx+w*.13,y+6,w*.12,h-13);oval(r,'#75636f',cx,y+6,w*.36,5);oval(r,'#46404b',cx,y+6,w*.26,3)
    r('#987c72',cx-w*.25,y+h-10,w*.5,2);r('#292630',cx-w*.25,y+h-7,w*.5,2)
  }else{
    oval(r,'#17151f',x+w/2,y+h/2,w/2-1,h/2-1)
    r('#69515a',x+4,y+2,w-8,h-7);r('#392c37',x+6,y+5,w-12,h-12)
    r('#a18776',x+5,y+4,w-10,1);r('#231e2a',x+5,y+h-7,w-10,3)
    r('#51404b',x+9,y+8,w-18,h-17);r('#846b66',x+9,y+8,2,h-17)
    const cx=x+w/2,cy=y+h/2-2;diamond(r,cx,cy,5,9,'#a67e68');diamond(r,cx,cy,3,6,'#633143')
    r('#ac8b72',cx-6,y+10,12,2);r('#ac8b72',cx-6,y+h-13,12,2)
    r('#342c36',x+10,y+13,2,5);r('#342c36',x+w-12,y+h-22,2,6)
  }
  ctx.restore()
}

export function paintCatacombs(ctx:CanvasRenderingContext2D,map:MapDefinition){
  const r=painter(ctx),size=map.tileSize/2
  for(let y=0;y<map.rows;y++)for(let x=0;x<map.columns;x++){
    const px=x*size,py=y*size,n=hash(x,y),central=x>=22&&x<42
    const colors=central?['#38333f','#393440','#3c3742','#35323e']:['#30323e','#343440','#373743','#33333f']
    paving(r,px,py,size,size,colors,'#2a2935','#444150')
    for(let k=0;k<4;k++){const q=hash(n,k);r(k%2?'#51434c':'#292831',px+2+q%11,py+2+(q>>>8)%11,1+q%2,1)}
    if(n%9===0){r('#25232c',px+4,py+7,6,1);r('#25232c',px+9,py+7,1,5)}
  }
  // Worn processional runner, with repeating woven borders and geometric heraldry.
  const cx=map.start.x/2
  r('#2c2732',cx-32,80,64,460);r('#382e3c',cx-28,83,56,454)
  for(let y=83;y<537;y+=3){const d=hash(y,9)%5;r('#302d38',cx-31,y,d+1,2);r('#302d38',cx+30-d,y,d+1,2)}
  for(const dx of [-27,25]){r('#63534d',cx+dx,83,2,454);r('#4a4050',cx+dx+(dx<0?3:-3),83,1,454)}
  for(let y=100;y<530;y+=40){diamond(r,cx,y,17,13,'#4a394a');diamond(r,cx,y,11,8,'#63514e');diamond(r,cx,y,7,5,'#382e3c')}
  for(let y=85;y<537;y+=7){const n=hash(y,11);r('#302b39',cx-22+n%40,y,2+n%4,1)}
  // Ritual chambers: inlaid ochre square and four clearly open corners.
  rituals.forEach(z=>{
    const p=ritualPoint(map,z.id),x=p.x/2,y=p.y/2,a=ritualRules.reach/2
    r('#2a2430',x-a-4,y-a-4,(a+4)*2,(a+4)*2)
    for(let dy=-a;dy<a;dy+=12)for(let dx=-a;dx<a;dx+=12){const n=hash(dx,dy);r((dx+dy)%24===0?'#41323e':'#392f3b',x+dx+1,y+dy+1,11,11);if(n%5===0)r('#68515a',x+dx+2,y+dy+2,4,1)}
    for(const d of [-1,1]){r('#8b6458',x-a,y+d*a,2*a,1);r('#8b6458',x+d*a,y-a,1,2*a);for(const e of [-1,1]){diamond(r,x+d*(a-11),y+e*(a-11),7,5,'#79564f');candle(r,x+d*(a+9),y+e*(a+8));sceneryLight(ctx,x+d*(a+9),y+e*(a+8)-7)}}
    oval(r,'#62424e',x,y,31,22);oval(r,'#322a37',x,y,28,19);diamond(r,x,y,19,15,'#78554e');diamond(r,x,y,15,11,'#392d3a')
  })
  for(const ob of map.obstacles)propShadow(r,ob.x/2,ob.y/2,ob.width/2,ob.height/2)
  for(const ob of map.obstacles)paintCatacombProp(ctx,ob.tile,ob.x/2,ob.y/2,ob.width/2,ob.height/2,hash(ob.x,ob.y))
  for(const ob of map.obstacles){
    if(ob.tile==='column'){for(const d of [-12,12]){const x=ob.x/2+ob.width/4+d,y=ob.y/2+ob.height/2+6;candle(r,x,y);sceneryLight(ctx,x,y-7)}}
    if(ob.tile==='sarcophagus'){
      const x=ob.x/2+ob.width/4,y=ob.y/2+ob.height/2+7,n=hash(ob.x,ob.y)
      bones(r,x-9,y,n);if(n%3!==0)bones(r,x+8,y+4,n+1);candle(r,x+13,ob.y/2+5);sceneryLight(ctx,x+13,ob.y/2-2)
    }
    if(ob.id.startsWith('partition-')&&ob.height>=128){
      const x=ob.x/2+8,y=ob.y/2+ob.height/4
      r('#a28165',x-7,y-12,14,2);r('#6e2b42',x-5,y-10,10,18);r('#4a2438',x+3,y-10,2,18)
      diamond(r,x,y+1,3,5,'#bd8e6a');r('#6e2b42',x-3,y+8,6,2);r('#392632',x-1,y+10,2,2)
    }
  }
  for(const [x,y] of [[cx-42,117],[cx+42,117],[cx-42,136],[cx+42,136],[cx-40,480],[cx+40,480]]){candle(r,x,y);sceneryLight(ctx,x,y-7)}
}

type VisualCatacomb={readonly seals:readonly boolean[];readonly blessed:boolean;readonly nearby:number;readonly hitCycle:readonly number[]}
export function drawCatacombEvents(ctx:CanvasRenderingContext2D,map:MapDefinition,s:VisualCatacomb,elapsed:number,cameraX:number,cameraY:number){
  const r=painter(ctx)
  const visible=(x:number,y:number,margin:number)=>x>=-margin&&y>=-margin&&x<=ctx.canvas.width+margin&&y<=ctx.canvas.height+margin
  rituals.forEach((z,i)=>{
    const p=ritualPoint(map,z.id),f=ritualPhase(elapsed,i),x=p.x-cameraX,y=p.y-cameraY
    if(visible(x,y,200)){
      if(f.phase!=='rest'){
        const b=ritualBeam({x,y},f.vertical),attack=f.phase==='strike',color=attack?'#ff6575':'#ffc277'
        r(attack?'#a9284c88':'#d491403b',b.x,b.y,b.width,b.height)
        ctx.save();ctx.strokeStyle=color;ctx.lineWidth=2;ctx.setLineDash(attack?[]:[7,5]);ctx.strokeRect(b.x,b.y,b.width,b.height);ctx.restore()
        const len=ritualRules.reach*2
        for(let t=8;t<len;t+=18){const px=f.vertical?x:b.x+t,py=f.vertical?b.y+t:y
          if(attack){diamond(r,px,py,f.vertical?11:4,f.vertical?4:11,'#ffb18d');r('#fff0c5',px-1,py-1,3,3)}
          else {r(color,px-(f.vertical?12:2),py-(f.vertical?2:12),f.vertical?24:4,f.vertical?4:24)}
        }
      }
      oval(r,'#201923',x,y+7,22,11);oval(r,'#7f5057',x,y+3,19,9);diamond(r,x,y-5,11,17,f.phase==='strike'?'#ec526a':f.phase==='warning'?'#cf945f':'#7d4056');diamond(r,x,y-6,5,10,'#edb198')
    }
    const seal=ritualPoint(map,z.seal),sx=seal.x-cameraX,sy=seal.y-cameraY
    if(visible(sx,sy,40)){
      oval(r,'#211a26',sx,sy+7,19,10);oval(r,'#60505d',sx,sy+2,16,7);r('#82706b',sx-9,sy-6,18,8)
      if(!s.seals[i]){
        const open=f.phase==='strike';diamond(r,sx,sy-11,9,15,open?'#e8b970':'#6e5265');diamond(r,sx,sy-11,4,8,open?'#fff0b3':'#392a3a')
        if(open){ctx.strokeStyle='#ffd98e';ctx.lineWidth=1;ctx.strokeRect(sx-18,sy-29,36,42)}
      }else r('#7e9d98',sx-6,sy-4,12,2)
    }
  })
  const p=ritualPoint(map,'crimson-reliquary'),x=p.x-cameraX,y=p.y-cameraY
  if(visible(x,y,64)){
    oval(r,'#221b27',x,y+16,44,21);oval(r,'#61505b',x,y+8,39,17);r('#3f313c',x-30,y-16,60,33);r('#9b796c',x-30,y-17,60,4)
    r('#71545e',x-23,y-34,46,31);r('#39303c',x-20,y-31,40,23);r('#b09073',x-20,y-31,40,2)
    diamond(r,x,y-19,13,14,s.blessed?'#79b5ac':s.seals.every(Boolean)?'#e8b970':'#793d53');diamond(r,x,y-19,6,8,'#e2bd9b')
    for(const d of [-1,1]){r('#a78b72',x+d*26-2,y-28,4,19);candle(r,x+d*36,y+8)}
    for(let i=0;i<2;i++)diamond(r,x+(i?13:-13),y+6,5,5,s.seals[i]?'#e9c186':'#3a2938')
  }
}
