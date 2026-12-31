import { clipRoughFootprint, propShadow, sceneryHash, sceneryLight } from './sceneryArt'
import { mineBridges } from './maps'
import type { MapDefinition } from './maps'
import { minePhase, minePoint, mineRules } from './mineExploration'
import type { MineState } from './mineExploration'
import rules from './rules.json'

type Paint=(c:string,x:number,y:number,w:number,h:number)=>void
const hash=(x:number,y:number)=>(Math.imul(x+77,73856093)^Math.imul(y+23,19349663))>>>0
const painter=(ctx:CanvasRenderingContext2D):Paint=>(c,x,y,w,h)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)))}
function oval(r:Paint,c:string,x:number,y:number,rx:number,ry:number){
  for(let j=-Math.floor(ry);j<=ry;j++){const span=Math.floor(rx*Math.sqrt(Math.max(0,1-j*j/(ry*ry))));r(c,x-span,y+j,span*2+1,1)}
}
function shard(r:Paint,x:number,y:number,size:number,color='#b33d50',light='#ef8790'){
  const w=Math.max(2,Math.floor(size/3))
  for(let j=0;j<size;j++){
    const span=Math.max(1,Math.floor(w*Math.min(1,(j+1)/Math.max(1,size*.42),(size-j)/Math.max(1,size*.25))))
    r('#321c32',x-span-1,y-size+j,span*2+3,1);r(color,x-span,y-size+j,span*2+1,1)
    r(light,x-span,y-size+j,1,1);r('#752f49',x+1,y-size+j,span,1)
  }
}
function rock(r:Paint,x:number,y:number,rx:number,ry:number,v:number){
  oval(r,'#171721',x+1,y+2,rx+1,ry+1);oval(r,'#34313e',x,y,rx,ry)
  for(let row=-ry;row<=ry;row++){
    const span=Math.floor(rx*Math.sqrt(Math.max(0,1-row*row/(ry*ry))))
    if(row<0)r(row%3===0?'#565264':'#464352',x-span,y+row,Math.max(1,span+Math.floor(span/2)),1)
    if(row>1&&row%3===0)r('#252532',x-span+2,y+row,Math.max(1,span*2-4),1)
  }
  r('#767080',x-rx+3,y-2,Math.max(1,rx-3),1);r('#282431',x-1,y-ry+1,2,Math.max(1,ry-1))
  if(v%2===0){r('#59333f',x+2,y-3,3,2);r('#8b4856',x+2,y-4,2,1)}
}

export function paintMineProp(ctx:CanvasRenderingContext2D,kind:string,x:number,y:number,w:number,h:number,variant=0){
  ctx.save();clipRoughFootprint(ctx,x,y,w,h,variant);const r=painter(ctx)
  r('#262530',x,y,w,h)
  for(let yy=5;yy<h;yy+=10)for(let xx=5;xx<w;xx+=12){
    const n=hash(variant+xx,yy);rock(r,x+xx+n%4-2,y+yy+(n>>>6)%3,5+n%5,3+n%3,n)
  }
  if(kind==='oreWall')for(let i=0;i<Math.max(3,Math.floor(w/9));i++){
    const n=hash(variant,i),px=x+5+n%Math.max(1,w-10),py=y+7+(n>>>8)%Math.max(1,h-8)
    shard(r,px,py,7+n%9,'#9a4557','#c98291');if(i%3===0)shard(r,px+4,py+2,5,'#9b5367','#d8a0a2')
  }
  ctx.restore()
}

export function paintMineBridge(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,variant=0){
  const r=painter(ctx)
  r('#181520',x,y,w,h);r('#322733',x,y+3,w,h-5)
  for(let xx=0;xx<w;xx+=5){
    const n=hash(variant,xx),pw=Math.min(4,w-xx),top=2+n%2,bottom=h-3-(n>>>5)%2
    r(['#634737','#73503d','#614239','#815a43'][n%4],x+xx,y+top,pw,bottom-top)
    r('#a17b59',x+xx,y+top,1,bottom-top-1)
    r('#493139',x+xx+1,y+top+5+(n>>>8)%Math.max(1,h-15),Math.max(1,pw-2),Math.max(2,h/5))
    if(xx%15===0){r('#22212b',x+xx+1,y+5,1,2);r('#22212b',x+xx+1,y+h-7,1,2)}
  }
  for(const yy of [y+2,y+h-3]){
    r('#31252b',x,yy-1,w,3);r('#a0825b',x,yy,w,1)
    for(let xx=2;xx<w;xx+=16){r('#221c24',x+xx-2,yy-3,5,6);r('#9c7957',x+xx-1,yy-3,3,3);r('#ceac78',x+xx-1,yy-3,2,1)}
  }
}
function lamp(r:Paint,x:number,y:number){
  oval(r,'#4a3437',x,y+1,7,4);r('#342833',x-3,y-5,6,7);r('#b9824b',x-2,y-4,4,4);r('#ffd489',x-1,y-5,2,4);r('#42333d',x-3,y-6,6,1)
}

export function paintMine(ctx:CanvasRenderingContext2D,map:MapDefinition){
  const r=painter(ctx),size=map.tileSize/2
  const abyss=(x:number,y:number)=>x>=0&&x<map.columns&&y>=0&&y<map.rows&&map.tiles[y*map.columns+x]==='abyss'
  const solid=(x:number,y:number)=>x>=0&&x<map.columns&&y>=0&&y<map.rows&&map.tileset[map.tiles[y*map.columns+x]].solid
  for(let row=0;row<map.rows;row++)for(let col=0;col<map.columns;col++){
    const x=col*size,y=row*size,n=hash(col,row)
    if(abyss(col,row)){
      r('#100e19',x,y,size,size)
      if(n%8===0){r('#1c1825',x+4,y+5,8,2);r('#1b1622',x+7,y+7,6,2)}
      // Strata follow the entire boundary in world coordinates, inside the non-walkable void.
      for(const side of [-1,1])if(!abyss(col+side,row)){
        const edge=side<0?x:x+size-1
        for(let j=0;j<size;j++){
          const depth=5+Math.floor(2*Math.sin((y+j)/12)+2*Math.sin((y+j)/31))
          const a=side<0?edge:edge-depth+1
          r('#211e2d',side<0?a:a-2,y+j,depth+2,1)
          r('#3e3a49',a,y+j,depth,1)
          r('#625a6a',edge,y+j,1,1)
          r('#4f4759',side<0?edge+1:edge-2,y+j,2,1)
          if((y+j)%6===0)r('#2d2938',a,y+j,Math.max(1,depth-2),1)
        }
      }
      for(const side of [-1,1])if(!abyss(col,row+side)){
        const edge=side<0?y:y+size-1
        for(let j=0;j<size;j++){
          const depth=6+Math.floor(2*Math.sin((x+j)/15)+2*Math.sin((x+j)/37)),a=side<0?edge:edge-depth+1
          r('#211e2b',x+j,side<0?a:a-2,1,depth+2)
          r(side<0?'#302c3a':'#413b4b',x+j,a,1,depth)
          r(side<0?'#6a6071':'#514958',x+j,edge,1,1)
          r('#4a4253',x+j,side<0?edge+1:edge-2,1,2)
          if((x+j)%7===0)r('#241f2e',x+j,a+2,1,Math.max(1,depth-3))
        }
      }
      continue
    }
    const floor=['#30303c','#32333e','#34343f','#363540','#383742'],coarse=Math.sin(col/5+row/9)+Math.sin(row/4-col/11)
    r(floor[Math.max(0,Math.min(4,Math.floor(coarse*.65+2+sceneryHash(col,row)%3*.35)))],x,y,size,size)
    for(let k=0;k<4;k++){const q=hash(n,k),px=x+q%13,py=y+(q>>>8)%13;r(k%2?'#45424e':'#292932',px,py,2+q%2,1)}
    if(n%11===0){r('#292832',x+2,y+6,7,1);r('#292832',x+8,y+6,1,4);r('#4d4654',x+3,y+7,4,1)}
    for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]])if(abyss(col+dx,row+dy)){
      for(let j=0;j<size;j+=3){const q=hash(x+j,y+dy),d=2+q%3;r('#45404c',x+(dx<0?0:dx>0?size-d:j),y+(dy<0?0:dy>0?size-d:j),dx?d:2,dy?d:2)}
    }
    if(n%17===0&&!solid(col,row)){r('#68414a',x+8,y+9,3,1);r('#9b5960',x+10,y+8,1,1)}
  }
  // Decorative abandoned rail beds, confined to the islands.
  for(const [x,y,w] of [[38,212,235],[448,274,155],[769,311,205],[37,420,225],[460,464,142],[765,465,198]]){
    for(let xx=0;xx<w;xx+=9){if(solid(Math.floor((x+xx)/size),Math.floor(y/size)))continue
      r('#503b37',x+xx,y-4,4,12);r('#76717b',x+xx,y-2,9,1);r('#76717b',x+xx,y+5,9,1)
    }
  }
  for(const ob of map.obstacles)if(ob.tile!=='abyss')propShadow(r,ob.x/2,ob.y/2,ob.width/2,ob.height/2)
  for(const ob of map.obstacles)if(ob.tile!=='abyss')paintMineProp(ctx,ob.tile,ob.x/2,ob.y/2,ob.width/2,ob.height/2,hash(ob.x,ob.y))
  for(const b of mineBridges){const x=b.x/2,y=b.y/2,w=b.width/2,h=b.height/2;propShadow(r,x,y,w,h);paintMineBridge(ctx,x,y,w,h,hash(x,y));lamp(r,x-8,y+8);lamp(r,x+w+7,y+h-8);sceneryLight(ctx,x-9,y+3);sceneryLight(ctx,x+w+6,y+h-13)}
  for(const [x,y] of [[148,115],[192,139],[509,269],[545,270],[899,146],[930,169],[532,487]]){lamp(r,x,y);sceneryLight(ctx,x-1,y-5)}
}

type VisualMine={readonly cores:readonly boolean[];readonly stabilized:boolean;readonly crystals:readonly Readonly<MineState['crystals'][number]>[]}
export function drawMineEvents(ctx:CanvasRenderingContext2D,map:MapDefinition,s:VisualMine,elapsed:number,cameraX:number,cameraY:number){
  const r=painter(ctx),tick=Math.round(elapsed*rules.hz)
  const visible=(x:number,y:number,rad:number)=>x>=-rad&&y>=-rad&&x<=ctx.canvas.width+rad&&y<=ctx.canvas.height+rad
  mineBridges.forEach((b,i)=>{
    const p=minePoint(map,b.id),x=p.x-cameraX,y=p.y-cameraY,phase=minePhase(s,i),radius=mineRules.blastRadius
    if(!visible(x,y,radius+24))return
    const warning=phase==='warning',burst=phase==='burst',active=warning||burst
    if(active){
      ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fillStyle=burst?'#97203f65':'#cf803b28';ctx.fill();ctx.strokeStyle=burst?'#ff526a':'#ffd489';ctx.lineWidth=2;ctx.stroke()
      for(let j=0;j<12;j++){const a=j*Math.PI/6,dx=Math.cos(a),dy=Math.sin(a);ctx.beginPath();ctx.moveTo(x+dx*radius-dy*4,y+dy*radius+dx*4);ctx.lineTo(x+dx*radius+dy*4,y+dy*radius-dx*4);ctx.lineTo(x+dx*(radius-15),y+dy*(radius-15));ctx.fillStyle=burst?'#ff9980':'#ffd489';ctx.fill()}
      if(burst){ctx.beginPath();ctx.arc(x,y,radius*.7,0,Math.PI*2);ctx.strokeStyle='#ff9980';ctx.stroke()}
    }else{
      ctx.beginPath();ctx.arc(x,y,mineRules.triggerRadius,0,Math.PI*2);ctx.strokeStyle=phase==='stable'?'#5c899090':phase==='cooldown'?'#6b758490':'#b4795f80';ctx.lineWidth=1;ctx.stroke()
    }
    oval(r,'#231c2a',x,y+5,14,6)
    const color=phase==='stable'?'#559393':phase==='cooldown'?'#68506a':warning?'#e8a359':'#cb3f58'
    shard(r,x-7,y+3,16,color);shard(r,x+3,y+5,22,color,active?'#ffe2bb':'#ef8790');shard(r,x+9,y+6,10,color)
    if(warning){const remain=Math.max(0,s.crystals[i].until-tick);r('#17131e',x-23,y+12,46,5);r('#ffd489',x-22,y+13,44*remain/mineRules.warningTicks,3)}
  })
  for(const [i,id] of ['western-core','eastern-core'].entries()){
    const p=minePoint(map,id),x=p.x-cameraX,y=p.y-cameraY;if(!visible(x,y,35))continue
    oval(r,'#1b1823',x,y+6,24,13);oval(r,'#4d4857',x,y+1,21,9);r('#716274',x-12,y-8,24,10)
    r('#342b39',x-10,y-6,20,6);if(!s.cores[i]){shard(r,x-4,y-2,25,'#b73e55','#ffc2a0');shard(r,x+7,y+1,15,'#ac4e6d','#e4a3b6')}
    else r('#68798f',x-5,y-5,10,2)
    lamp(r,x-22,y+5);lamp(r,x+22,y+5)
  }
  const p=minePoint(map,'mine-forge'),x=p.x-cameraX,y=p.y-cameraY
  if(visible(x,y,60)){
    oval(r,'#1b1725',x,y+8,39,21);oval(r,'#555062',x,y,34,14);r('#282530',x-26,y-13,52,25);r('#73697a',x-25,y-16,50,5)
    r('#3a313d',x-20,y-27,12,29);r('#3a313d',x+8,y-27,12,29);r('#827386',x-20,y-27,3,24);r('#827386',x+8,y-27,3,24)
    r(s.stabilized?'#86d5e6':s.cores.every(Boolean)?'#ffd489':'#97203f',x-5,y-15,10,19)
    for(const sign of [-1,1]){r('#734231',x+sign*22-3,y-8,7,11);lamp(r,x+sign*27,y+5)}
  }
}
