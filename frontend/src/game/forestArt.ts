import { clipRoughFootprint, sceneryHash, sceneryLight } from './sceneryArt'
import type { MapDefinition } from './maps'
import { forestPhase, forestPoint, forestRules, forestZones } from './forestExploration'

type Painter = (color:string,x:number,y:number,w:number,h:number)=>void
const hash=(x:number,y:number)=>(Math.imul(x+97,374761393)^Math.imul(y+31,668265263))>>>0
const box=(ctx:CanvasRenderingContext2D):Painter=>(c,x,y,w,h)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)))}
const rng=(x:number,y:number)=>(hash(x,y)%1024)/1024
function noise(x:number,y:number,scale:number){
  const a=x/scale,b=y/scale,i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,t=u*u*(3-2*u),s=v*v*(3-2*v)
  return (rng(i,j)*(1-t)+rng(i+1,j)*t)*(1-s)+(rng(i,j+1)*(1-t)+rng(i+1,j+1)*t)*s
}
function oval(r:Painter,c:string,x:number,y:number,rx:number,ry:number){
  for(let j=-Math.floor(ry);j<=ry;j++){const span=Math.floor(rx*Math.sqrt(Math.max(0,1-j*j/(ry*ry))));r(c,x-span,y+j,span*2+1,1)}
}
function branch(r:Painter,c:string,points:readonly number[][],width:number){
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i-1],[xx,yy]=points[i],steps=Math.max(1,Math.ceil(Math.hypot(xx-x,yy-y)/2))
    for(let k=0;k<=steps;k++){const t=k/steps;oval(r,c,Math.round(x+(xx-x)*t),Math.round(y+(yy-y)*t),Math.max(1,width),Math.max(1,width*.65))}
  }
}
function fungus(r:Painter,x:number,y:number,variant:number){
  const color=variant%2?'#b97e51':'#856098',light=variant%2?'#ecc17d':'#b795cf'
  r('#201924',x-3,y+1,7,2);r('#88716b',x,y-1,1,3);r('#3e2b40',x-3,y-4,7,3)
  r(color,x-2,y-5,5,3);r(light,x-1,y-5,2,1);r(color,x-4,y-2,9,1)
}
function leafMass(r:Painter,x:number,y:number,rx:number,ry:number,v:number,palette:readonly string[]){
  oval(r,palette[0],x+1,y+2,rx+1,ry+1);oval(r,palette[1],x,y,rx,ry)
  for(let j=0;j<24;j++){
    const q=hash(v,j),angle=(q%628)/100,radius=.2+((q>>>10)%70)/100
    const px=x+Math.cos(angle)*rx*radius,py=y+Math.sin(angle)*ry*radius
    const w=1+q%4,h=1+(q>>>7)%3
    oval(r,palette[j%3===0?3:2],Math.round(px),Math.round(py),w,h)
  }
}
export function paintForestProp(ctx:CanvasRenderingContext2D,kind:string,x:number,y:number,w:number,h:number,v=0){
  // Irregular stepped foliage remains inside the registered blocking footprint.
  ctx.save();clipRoughFootprint(ctx,x,y,w,h,v)
  const r=box(ctx),cx=x+w/2,cy=y+h/2
  r('#24222f',x,y,w,h)
  for(let j=0;j<h;j+=4){const inset=hash(v,j)%4;r('#302a38',x+inset,y+j,Math.max(1,w-inset*2),2)}
  for(let j=0;j<Math.ceil(w*h/75);j++){
    const q=hash(v,j),px=x+3+q%Math.max(1,w-6),py=y+3+(q>>>10)%Math.max(1,h-6)
    oval(r,j%3?'#342b3c':'#453445',px,py,3+q%5,2+q%3)
    if(j%3===0){r('#67435d',px-1,py-1,3,1);r('#67435d',px,py-2,1,3)}
  }
  if(kind==='canopy'){
    const bark=[ [cx,cy+4],[cx-3,cy+13],[cx-11,y+h-3],[x+5,y+h-1] ]
    branch(r,'#15131e',bark,6);branch(r,'#614142',bark,4);branch(r,'#8a5b51',bark,1)
    branch(r,'#523940',[[cx,cy+4],[cx+8,cy+16],[x+w-3,y+h-4]],4)
    const palette=v%3===0?['#201726','#443047','#65405f','#986078']:v%3===1?['#202021','#403b30','#68533a','#92764b']:['#172529','#2c443d','#435b49','#697959']
    const limbs=[[-.25,-.17],[.23,-.18],[-.29,.1],[.29,.11],[0,-.31],[0,.02]]
    limbs.forEach(([a,b],i)=>leafMass(r,cx+w*a,cy+h*b,Math.max(6,w*.25),Math.max(5,h*.27),v+i*13,palette))
    // Three exposed ribs of ancient wood with ruby sap fissures.
    branch(r,'#362630',[[cx-2,cy+6],[cx+2,cy+17],[cx-7,y+h-4]],4)
    branch(r,'#80534d',[[cx-3,cy+7],[cx,cy+16],[cx-7,y+h-4]],1)
    r('#c26359',cx,cy+12,2,3)
  }else if(kind==='rootwood'){
    const horizontal=w>=h
    const flip=v%2?1:-1
    const p=horizontal?[[x+3,cy+4*flip],[x+w*.28,cy-6*flip],[x+w*.55,cy+3*flip],[x+w*.78,cy-5*flip],[x+w-3,cy+2*flip]]:[[cx+4*flip,y+3],[cx-6*flip,y+h*.28],[cx+3*flip,y+h*.55],[cx-5*flip,y+h*.78],[cx+2*flip,y+h-3]]
    branch(r,'#100e19',p,8);branch(r,'#3f2936',p,6);branch(r,'#644249',p,4);branch(r,'#97635b',p.map(([a,b])=>[a-1,b-2]),1)
    for(let i=1;i<p.length-1;i++){
      const [px,py]=p[i],end=horizontal?[px+5, i%2?y+3:y+h-3]:[i%2?x+3:x+w-3,py+5]
      branch(r,'#352633',[[px,py],[(px+end[0])/2+3,(py+end[1])/2],end],3)
      r('#ad5b58',px,py,2,2);r('#e89268',px,py-1,1,1)
    }
  }else{
    for(let j=0;j<10;j++){
      const q=hash(v,j),px=x+5+q%Math.max(1,w-10),py=y+4+(q>>>8)%Math.max(1,h-8)
      leafMass(r,px,py,5+q%4,4+q%3,q,['#1b1926','#423047','#67445f','#8d5c77'])
    }
    branch(r,'#a26a63',[[x+3,y+h-4],[cx,cy],[x+w-4,y+3]],1)
  }
  fungus(r,x+5,y+h-5,v);fungus(r,x+w-6,y+h-6,v+1)
  ctx.restore()
}

const trails=[[[136,432],[240,440],[350,414],[520,472]],[[520,472],[548,362],[536,280],[530,190],[520,120]],[[136,432],[180,325],[210,220],[340,170],[520,120]],[[520,472],[680,456],[848,360]],[[536,280],[650,230],[750,255],[848,360]],[[848,360],[935,280],[920,158],[862,90]]] as const
function trailDistance(x:number,y:number){
  let best=Infinity
  for(const path of trails)for(let i=1;i<path.length;i++){
    const [ax,ay]=path[i-1],[bx,by]=path[i],dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)))
    best=Math.min(best,(x-ax-dx*t)**2+(y-ay-dy*t)**2)
  }
  return Math.sqrt(best)
}
function fern(r:Painter,x:number,y:number,v:number){
  r('#252832',x-4,y+1,10,2);r('#515348',x,y-6,1,8)
  for(let i=0;i<4;i++){
    const c=i%2?'#555e4d':'#6c6756',span=4-i
    r(c,x-span,y-1-i*2,span,1);r(c,x+1,y-2-i*2,span,1)
  }
  if(v%3===0)r('#a16d70',x,y-7,2,1)
}
export function paintForest(ctx:CanvasRenderingContext2D,map:MapDefinition){
  const r=box(ctx),w=map.width/2,h=map.height/2
  const ground=['#282833','#2c2b36','#33313d','#393641','#3e3944'],path=['#37333d','#3d3841','#433d45','#49424a'],shoulder=['#30303a','#35323d','#3b3540','#403b45']
  for(let y=0;y<h;y+=4)for(let x=0;x<w;x+=4){
    const n=noise(x,y,60)*.72+noise(x,y,14)*.28,d=trailDistance(x,y),edge=19+noise(x,y,45)*23
    const onPath=d<edge,colors=d<edge-5?path:d<edge+8?shoulder:ground,index=Math.min(colors.length-1,Math.floor(n*colors.length))
    r(colors[index],x,y,4,4)
    const q=sceneryHash(x,y)
    if(q%31===0)r(onPath?'#615052':'#554654',x+1,y+2,2,1)
    if(!onPath&&q%53===0)r('#5e5263',x+2,y,1,2)
    if(Math.abs(d-edge)<8&&q%4===0){r('#49424c',x+1,y+1,2,2);r('#2a2935',x+2,y+3,2,1)}
  }
  // Fallen leaves, stone chips and luminous fungi cluster along the trail edges, not in a grid.
  for(let i=0;i<520;i++){
    const q=hash(i,17),x=8+q%(w-16),y=8+(q>>>12)%(h-16),d=trailDistance(x,y)
    if(d<14)continue
    if(i%7===0&&d>26){fungus(r,x,y,i);fungus(r,x+5,y+3,i+1)}
    else if(i%5===0){oval(r,'#272634',x,y,4,2);r('#655967',x-2,y-1,4,1);r('#867581',x-1,y-2,2,1)}
    else if(i%3===0&&d>36){fern(r,x,y,i);fern(r,x+7,y+3,i+1)}
    else for(let j=0;j<3;j++){const a=hash(i,j);r(i%2?'#6c473c':'#66435b',x+a%9-4,y+(a>>>8)%7-3,2,1)}
  }
  for(const ob of map.obstacles){
    const x=ob.x/2,y=ob.y/2,w=ob.width/2,h=ob.height/2
    // Layered roots and soft-value pixel shadows, following the contour rather than a rectangle.
    for(let i=3;i<w;i+=5){const n=sceneryHash(x+i,y);oval(r,'#242431',x+i+2,y+h-1,4+n%3,2+n%3);if(n%4===0)fern(r,x+i,y+h+3,n)}
    for(let j=6;j<h;j+=7)oval(r,'#252431',x+w-1,y+j+3,3,4)
  }
  for(const ob of map.obstacles)paintForestProp(ctx,ob.tile,ob.x/2,ob.y/2,ob.width/2,ob.height/2,hash(ob.x,ob.y))
  // Votive lights on open approaches indicate traversable routes.
  for(const [x,y] of [[520,452],[500,316],[560,220],[490,149],[170,411],[228,205],[335,183],[810,361],[870,389],[914,277]]){
    oval(r,'#5a3d3d',x,y,8,4);r('#3b2b32',x-2,y-6,4,8);r('#a86945',x-2,y-7,5,4);r('#d2a36b',x,y-8,2,4);sceneryLight(ctx,x,y-8)
  }
}

type VisualForest={readonly purified:readonly boolean[];readonly channel:readonly number[];readonly springUsed:boolean}
export function drawForestEvents(ctx:CanvasRenderingContext2D,map:MapDefinition,state:VisualForest,elapsed:number,cameraX:number,cameraY:number){
  const r=box(ctx)
  for(let i=0;i<forestZones.length;i++){
    const z=forestZones[i],p=forestPoint(map,z.id),x=p.x-cameraX,y=p.y-cameraY,rad=z.radius,phase=forestPhase(elapsed,z,state.purified[i]).phase
    if(x< -rad||y< -rad||x>ctx.canvas.width+rad||y>ctx.canvas.height+rad)continue
    const active=phase==='strike',warning=phase==='warning',cleared=phase==='purified',color=active?'#e83a53':warning?'#ffd489':cleared?'#8cae8c':'#865978'
    ctx.beginPath();ctx.arc(x,y,rad,0,Math.PI*2);ctx.fillStyle=active?'#97203f40':warning?'#cf803b22':cleared?'#4563471b':'#48324a20';ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=warning||active?2:1;ctx.stroke()
    for(let j=0;j<16;j++){
      const a=j*Math.PI/8,px=x+Math.cos(a)*rad,py=y+Math.sin(a)*rad
      if(active||warning){
        ctx.beginPath();ctx.moveTo(px-3*Math.sin(a),py+3*Math.cos(a));ctx.lineTo(px+3*Math.sin(a),py-3*Math.cos(a));ctx.lineTo(x+Math.cos(a)*(rad-13),y+Math.sin(a)*(rad-13));ctx.fillStyle=color;ctx.fill()
      }else r(color,px-1,py-1,3,3)
      if(active){const q=hash(j,Math.floor(p.x)),d=24+q%(rad-34),sx=x+Math.cos(a)*d,sy=y+Math.sin(a)*d;r('#401c32',sx-3,sy-2,7,5);r('#cf3e55',sx-1,sy-11,3,11);r('#ff9980',sx,sy-12,1,4)}
    }
    if(i<2){
      oval(r,'#211923',x,y+5,15,7);r('#493442',x-9,y-17,18,23);r('#835765',x-7,y-18,4,21)
      r(color,x-4,y-23,8,14);r('#332741',x,y-23,1,14);r('#e7ceb0',x-2,y-22,2,3)
      if(state.channel[i]>0&&!cleared){r('#0e0d19',x-22,y+12,44,5);r('#ffd489',x-21,y+13,42*state.channel[i]/forestRules.cleanseTicks,3)}
    }else{branch(r,'#41283b',[[x-12,y+6],[x-5,y-9],[x+6,y-5],[x+15,y+5]],4);r(color,x-2,y-9,5,3)}
  }
  const spring=forestPoint(map,'dew-spring'),x=spring.x-cameraX,y=spring.y-cameraY
  if(x>=-40&&y>=-40&&x<=ctx.canvas.width+40&&y<=ctx.canvas.height+40){
    oval(r,'#201b2d',x,y+5,23,14);oval(r,'#555e73',x,y,22,12);oval(r,'#283c4b',x,y,18,9)
    oval(r,state.springUsed?'#393f55':'#568999',x,y-1,14,6);if(!state.springUsed){r('#a7d8dc',x-7,y-3,10,2);r('#e0efe5',x+3,y-5,2,4)}
  }
}
