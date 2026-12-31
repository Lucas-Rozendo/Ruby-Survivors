// Original Ruby Survivors pixel art, authored as integer raster shapes.
// One cell = 96x96, ground anchor (48,83). No external art or antialiasing.
const { deflateSync } = require('node:zlib')
const { writeFileSync } = require('node:fs')
const { join } = require('node:path')
const C=96, COLS=24, ROWS=12, W=C*COLS, H=C*ROWS
const stride=W*4+1, bytes=Buffer.alloc(stride*H)
const ink='#0e0d19', slate=['#1c192d','#25283c','#393f55','#555e73']
const steel=['#25283c','#393f55','#68798f','#a7b6bc']
const ruby=['#332741','#511931','#97203f','#e83a53']
const bronze=['#332741','#734231','#cf803b','#ffd489']
const ivory=['#393f55','#68798f','#a7b6bc','#f5e8c9']
const moss=['#25283c','#354a43','#587469','#9ab8a0']
const leather=['#332741','#523b38','#825644','#cf985f']
const violet=['#1c192d','#332741','#81549f','#c397ed']
const themes=[
  {id:'mage',coat:ruby,armor:ruby,legs:slate,trim:bronze,face:'#ffd489'},
  {id:'knight',coat:ruby,armor:steel,legs:steel,trim:bronze,face:'#f5e8c9'},
  {id:'archer',coat:moss,armor:leather,legs:moss,trim:bronze,face:'#ffd489'},
  {id:'necromancer',coat:violet,armor:slate,legs:slate,trim:ivory,face:'#a8d5a9'},
]
let shapes=[]
function poly(c,...p){shapes.push([c,p])}
function rect(c,x,y,w,h){poly(c,[x,y],[x+w,y],[x+w,y+h],[x,y+h])}
function line(c,a,b,w=1){
  const dx=b[0]-a[0],dy=b[1]-a[1],n=Math.hypot(dx,dy)||1,px=-dy/n*w/2,py=dx/n*w/2
  poly(c,[a[0]+px,a[1]+py],[b[0]+px,b[1]+py],[b[0]-px,b[1]-py],[a[0]-px,a[1]-py])
}
function facet(pal,p,highlight=true){
  const cx=p.reduce((s,v)=>s+v[0],0)/p.length, cy=p.reduce((s,v)=>s+v[1],0)/p.length
  const inset=(n)=>p.map(([x,y])=>[x+(cx-x)*n,y+(cy-y)*n])
  poly(ink,...p);const q=inset(.13); poly(pal[1],...q)
  poly(pal[2],q[0],q[1],q[2],[cx,cy],[q.at(-1)[0],cy])
  poly(pal[0],q[2],...q.slice(3),[cx,cy])
  if(highlight)line(pal[3],q[0],q[1],1.4)
}
function segment(a,b,width,pal){
  const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1,px=-dy/d*width/2,py=dx/d*width/2
  const p=[[a[0]+px,a[1]+py],[a[0]-px,a[1]-py],[b[0]-px*.78,b[1]-py*.78],[b[0]+px*.78,b[1]+py*.78]]
  // Light on the upper-left edge; keep one-pixel dark contour.
  facet(pal,p, false)
  const s=px<0?1:-1
  line(pal[2],[a[0]+s*px*.65,a[1]+s*py*.65],[b[0]+s*px*.45,b[1]+s*py*.45],1.8)
}
function buckle(x,y,pal){rect(ink,x-4,y-3,8,7);rect(pal[2],x-3,y-2,6,5);rect(pal[0],x-1,y,3,2);rect(pal[3],x-3,y-2,3,1)}
function gem(x,y){poly(ink,[x,y-5],[x+5,y],[x,y+5],[x-5,y]);poly('#97203f',[x,y-4],[x+4,y],[x,y+4],[x-4,y]);poly('#ff9980',[x,y-3],[x,y+2],[x-3,y]);rect('#f5e8c9',x-1,y-2,1,2)}
function plate(x,y,w,h,pal){
  facet(pal,[[x-w/2,y-h/4],[x-w/3,y-h/2],[x+w/3,y-h/2],[x+w/2,y-h/5],[x+w*.42,y+h*.35],[x,y+h/2],[x-w*.45,y+h*.32]])
}
// Rows are south/front, east/profile, north/back. West is mirrored at runtime.
function hero(t,dir,f){
  const movingAttack=f>=18, movingPhase=movingAttack?(f-18)%2*2:0
  if(movingAttack)f=6+Math.floor((f-18)/2)
  const side=dir===1, back=dir===2, front=dir===0, armored=t.id==='knight', hood=!armored, robe=t.id==='mage'||t.id==='necromancer', nec=t.id==='necromancer'
  const walk=(f>=2&&f<=5)||movingAttack, attack=f>=6&&f<=8,dash=f>=9&&f<=11,hurt=f>=12&&f<=13,death=f>=14
  const phase=movingAttack?movingPhase:f-2, stride=walk?[9,0,-9,0][phase]:0, passing=walk&&phase%2===1
  let lean=side?(walk?2:0):0, crouch=f===1?1:passing?-2:0, skirt=walk?[3,6,-3,-6][phase]:0
  if(attack){lean=side?[-4,6,2][f-6]:0;crouch=[2,-1,3][f-6];skirt=[-3,-9,-4][f-6]}
  if(dash){lean=side?[5,13,5][f-9]:0;crouch=[10,17,7][f-9];skirt=[-9,-15,-5][f-9]}
  if(hurt){lean=side?-6:3;crouch=f===12?5:2;skirt=7}
  if(death){lean=side?-6:-3;crouch=[8,20,10,0][f-14];skirt=5}
  const x=48+lean, hy=21+crouch, shoulder=hy+12, waist=hy+32, hip=waist+4
  const bodyW=armored? (side?24:33):side?20:24
  const foot=(sign)=>{
    let fx,fy
    const airborne = sign === (phase < 2 ? -1 : 1)
    if(side){fx=48+sign*(walk?stride:7)+(passing?sign*(phase===1?4:-4):0);fy=83-(walk?(airborne?(passing?6:3):0):sign===-1?3:0)}
    else{fx=48+sign*(armored?9:7)+(dash?sign*4:0);fy=83-(walk?(airborne?(passing?7:10):0):sign===-1&&back?3:0)}
    if(attack&&side)fx+=sign*(f===7?5:2)
    if(dash&&side){fx=48+sign*(f===10?14:12);fy=83-(sign===-1?6:0)}
    if(death&&f===15){fx=48+sign*12;fy=83}
    return [fx,fy]
  }
  // Short knight mantle, split robe or lightweight asymmetric cloak. Back view
  // has a wider visible cloth surface, profile exposes separate arms and boots.
  const cape=t.coat, capeWidth=robe?23:armored?20:16
  const hem=robe?79:armored?64:68
  const drag=side?(-7+Math.min(0,skirt)):(skirt/2)
  const tail=[x+drag,Math.min(81,hem+crouch*.24)]
  poly(ink,[x-bodyW/2,shoulder-3],[x+bodyW/2,shoulder-2],[x+bodyW/2+4,waist+5],[tail[0]+capeWidth,tail[1]-3],[tail[0]+6,tail[1]],[tail[0]+1,tail[1]-7],[tail[0]-8,tail[1]+1],[tail[0]-capeWidth,tail[1]-3],[x-bodyW/2-3,waist])
  poly(cape[1],[x-bodyW/2+2,shoulder],[x+bodyW/2-2,shoulder],[x+bodyW/2+2,waist+6],[tail[0]+capeWidth-2,tail[1]-4],[tail[0]+7,tail[1]-2],[tail[0]+1,tail[1]-10],[tail[0]-8,tail[1]-1],[tail[0]-capeWidth+3,tail[1]-4])
  poly(cape[2],[x-bodyW/2+2,shoulder],[x-2,shoulder+2],[x-4,waist+4],[tail[0]-8,tail[1]-4],[tail[0]-capeWidth+3,tail[1]-4])
  poly(cape[0],[x+6,shoulder+4],[x+bodyW/2-2,shoulder+2],[x+bodyW/2+2,waist+5],[tail[0]+capeWidth-2,tail[1]-4],[tail[0]+7,tail[1]-2],[x+3,waist+11])
  line(cape[3],[x-bodyW/2+2,shoulder+3],[tail[0]-capeWidth+4,tail[1]-5],1.5)
  if(back){line(t.trim[2],[x-10,shoulder+3],[x-4,waist+8],2);line(t.trim[2],[x+10,shoulder+3],[x+4,waist+8],2)}
  const legs=(sign)=>{
    const [fx,fy]=foot(sign), hx=x+sign*(side?4:armored?8:6), knee=[(hx+fx)/2+(side?(dash?5:3):sign*2),(hip+fy)/2-2]
    const pal=sign===-1&&side?slate:t.legs
    segment([hx,hip-1],knee,armored?11:8,pal);segment(knee,[fx,fy-7],armored?9:7,pal)
    if(armored)plate(knee[0],knee[1],9,8,steel)
    const toe=side?7:3
    poly(ink,[fx-5,fy-7],[fx+4,fy-7],[fx+toe,fy-4],[fx+toe+1,fy],[fx-6,fy],[fx-6,fy-3])
    poly(pal[1],[fx-4,fy-6],[fx+3,fy-6],[fx+toe-1,fy-3],[fx+toe,fy-1],[fx-5,fy-1])
    line(pal[2],[fx-4,fy-5],[fx+2,fy-5],2)
    line(pal[3],[fx+1,fy-3],[fx+toe-1,fy-3],1)
  }
  legs(-1);legs(1)
  const shoulders=(sgn)=>[x+sgn*bodyW*.47,shoulder+3]
  const arm=(sign,far)=>{
    const a=shoulders(sign)
    const swing=walk?sign*stride*.6:0
    const ext=attack?[[-8,-5],[15,-4],[4,5]][f-6]:dash?[[-9,3],[-14,4],[0,7]][f-9]:[0,0]
    let elbow=[a[0]+sign*(side?3:6)+(side?swing:0),a[1]+9], hand=[a[0]+sign*(side?6:4)+(side?swing:0),a[1]+19]
    if(attack){elbow=[a[0]+(side?ext[0]*.55:sign*(4+f-6)),a[1]+5];hand=[a[0]+(side?ext[0]+sign*3:sign*(8+(f===7?4:0))),a[1]+13+ext[1]]}
    if(dash){elbow=[a[0]+(side?-8:sign*6),a[1]+6];hand=[elbow[0]+(side?ext[0]*.4:sign*3),elbow[1]+8]}
    if(hurt){hand=[a[0]+sign*7,a[1]+9]}
    const pal=far?slate:t.armor
    segment(a,elbow,armored?13:10,pal);segment(elbow,hand,armored?10:8,pal)
    if(armored){plate(a[0],a[1]-2,17,14,steel);plate(elbow[0],elbow[1],9,8,steel)}
    else {line(t.trim[2],[hand[0]-4,hand[1]-3],[hand[0]+3,hand[1]-3],2)}
    plate(hand[0],hand[1]+1,8,8,nec?ivory:armored?steel:leather)
  }
  arm(-1,true)
  const chest=[[x-bodyW/2,shoulder],[x-5,shoulder-5],[x+6,shoulder-5],[x+bodyW/2,shoulder],[x+bodyW*.34,waist],[x+5,hip],[x-6,hip],[x-bodyW*.34,waist]]
  facet(t.armor,chest)
  if(back){
    poly(cape[2],[x-bodyW*.42,shoulder],[x,shoulder-4],[x+bodyW*.42,shoulder],[x+bodyW*.3,waist],[x,hip],[x-bodyW*.3,waist])
    line(cape[3],[x-7,shoulder+3],[x-9,waist-2],2)
    if(armored)gem(x,shoulder+12)
  } else if(armored){
    plate(x,shoulder+9,side?18:25,19,steel)
    line(steel[3],[x-8,shoulder+5],[x+3,shoulder+4],2)
    line(steel[0],[x-8,waist-4],[x+8,waist-4],2)
    gem(x+(side?4:0),shoulder+9)
  } else if(nec){
    for(let i=0;i<3;i++){line(ivory[2],[x-9,shoulder+7+i*4],[x-2,shoulder+9+i*4],2);line(ivory[3],[x+1,shoulder+9+i*4],[x+8,shoulder+7+i*4],2)}
  } else {
    poly(t.coat[2],[x-9,shoulder],[x+2,shoulder-3],[x+8,waist-3],[x-3,waist+1])
    line(bronze[2],[x-8,shoulder+3],[x+7,waist-4],3)
    gem(x+(side?4:0),shoulder+7)
  }
  rect(ink,x-bodyW*.36,waist-1,bodyW*.72,5);rect(bronze[1],x-bodyW*.32,waist,bodyW*.64,3)
  if(!back)buckle(x+(side?3:0),waist+1,t.trim)
  if(robe||armored){
    const bottom=Math.min(80,waist+(robe?18:10))
    poly(ink,[x-8,waist+4],[x+8,waist+4],[x+10+(side?skirt*.3:0),bottom],[x+2,bottom-2],[x-4,bottom],[x-10,bottom-3])
    poly(cape[2],[x-6,waist+5],[x+5,waist+5],[x+7+(side?skirt*.3:0),bottom-2],[x+1,bottom-4],[x-5,bottom-2],[x-8,bottom-4])
    line(cape[3],[x-6,waist+6],[x-7,bottom-4],1.4);line(t.trim[2],[x-5,bottom-3],[x+5,bottom-3],1.3)
  }
  if(t.id==='archer'){
    // Angled quiver visible above shoulder; no bow baked into the sheet.
    segment([x-9,shoulder-8],[x-16,waist+5],9,leather)
    for(let i=0;i<3;i++){let qx=x-12+i*3;line(ivory[2],[qx,hy-10-i%2*3],[qx-3,shoulder+2],1.5);line(moss[3],[qx-2,hy-10-i%2*3],[qx,hy-4],3)}
  }
  if(nec){
    // Asymmetric ivory collar and protruding broken bone on the shoulder.
    poly(ink,[x-17,shoulder-10],[x-12,shoulder-7],[x-6,shoulder+2],[x-1,shoulder+4],[x-8,shoulder+8],[x-19,shoulder+1])
    poly(ivory[2],[x-16,shoulder-8],[x-11,shoulder-6],[x-6,shoulder+3],[x-3,shoulder+4],[x-8,shoulder+6],[x-17,shoulder])
    poly(ink,[x+8,shoulder+4],[x+17,shoulder-14],[x+20,shoulder-13],[x+18,shoulder-5],[x+23,shoulder-7],[x+22,shoulder],[x+13,shoulder+8])
    poly(ivory[3],[x+10,shoulder+3],[x+18,shoulder-12],[x+17,shoulder-3],[x+21,shoulder-5],[x+20,shoulder],[x+13,shoulder+6])
  }
  // Head has distinct front, side and back pixel clusters.
  const hx=x+(side?2:0), h=hy
  if(hood){
    const hpal=nec?violet:t.coat
    const tip=nec?-5:t.id==='mage'?-2:-4
    facet(hpal,[[hx-11,h-4],[hx+tip,h-13],[hx+9,h-9],[hx+14,h-2],[hx+13,h+9],[hx+6,h+15],[hx-7,h+14],[hx-14,h+5]])
    poly(hpal[3],[hx-10,h-4],[hx+tip,h-11],[hx+6,h-8],[hx-3,h-7],[hx-9,h+2])
    if(!back){
      const a=hx+(side?5:0), ww=side?7:9
      poly(hpal[0],[a-ww-2,h-2],[a,h-6],[a+ww,h-1],[a+ww,h+7],[a+2,h+12],[a-ww,h+8])
      poly(ink,[a-ww+1,h],[a+1,h-3],[a+ww-1,h],[a+ww-1,h+7],[a+2,h+10],[a-ww+1,h+6])
      if(t.id==='archer'){poly('#a7785d',[a-3,h+2],[a+ww-1,h+1],[a+ww,h+6],[a+2,h+10],[a-4,h+7]);rect('#f5e8c9',a+1,h+3,3,1)}
      else{rect(t.face,a+(side?2:-5),h+3,side?4:3,2);if(!side)rect(t.face,a+3,h+3,3,2);if(nec)rect(ivory[1],a-3,h+8,7,2)}
    } else {line(hpal[2],[hx+2,h-7],[hx+4,h+10],2);line(hpal[0],[hx-7,h+7],[hx+5,h+12],2)}
  } else {
    facet(steel,[[hx-13,h-5],[hx-8,h-10],[hx+5,h-11],[hx+12,h-6],[hx+15,h+3],[hx+11,h+12],[hx+3,h+15],[hx-10,h+12],[hx-14,h+5]])
    poly(ruby[2],[hx-4,h-11],[hx-3,h-15],[hx+9,h-14],[hx+10,h-11],[hx+3,h-11])
    if(!back){const a=hx+(side?4:0);poly(ink,[a-(side?4:10),h],[a+10,h-1],[a+10,h+5],[a+4,h+10],[a-7,h+8]);rect('#a7b6bc',a+(side?2:-7),h+1,side?6:14,2);line(steel[2],[a+4,h+6],[a+3,h+10],2)}
    else {line(steel[3],[hx-1,h-8],[hx+2,h+8],2);line(steel[0],[hx-8,h+10],[hx+9,h+10],2)}
  }
  arm(1,false)
  if(hurt&&f===12){line('#ff9980',[x-11,shoulder+3],[x-5,shoulder-1],2);rect('#f5e8c9',x+9,hy-3,2,2)}
}
function raster(col,row,c,p){
  const rgba=Buffer.from(c.slice(1),'hex')
  p=p.map(([x,y])=>[Math.round(x),Math.round(y)])
  const lo=Math.max(1,Math.min(...p.map(q=>q[1]))),hi=Math.min(94,Math.max(...p.map(q=>q[1])))
  for(let y=lo;y<=hi;y++){
    let hits=[]
    for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];if((a[1]<=y&&b[1]>y)||(b[1]<=y&&a[1]>y))hits.push(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]))}
    hits.sort((a,b)=>a-b)
    for(let i=0;i<hits.length;i+=2)for(let x=Math.max(1,Math.ceil(hits[i]));x<Math.min(95,hits[i+1]);x++){const at=(row*C+y)*stride+1+(col*C+x)*4;bytes[at]=rgba[0];bytes[at+1]=rgba[1];bytes[at+2]=rgba[2];bytes[at+3]=255}
  }
}
for(let k=0;k<themes.length;k++)for(let d=0;d<3;d++)for(let f=0;f<COLS;f++){
  shapes=[];hero(themes[k],d,f)
  // Last two death poses roll onto the side as newly rasterized polygons.
  // Anchor the lowest vertex on the floor; avoid rotating a bitmap.
  if(f===16||f===17){let a=f===16?.82:1.47;const co=Math.cos(a),si=Math.sin(a);shapes=shapes.map(([c,p])=>[c,p.map(([x,y])=>[48+(x-48)*co-(y-48)*si,(x-48)*si+(y-48)*co])]);let low=Math.max(...shapes.flatMap(([,p])=>p.map(q=>q[1])));shapes=shapes.map(([c,p])=>[c,p.map(([x,y])=>[x,y+83-low])])}
  for(const [c,p] of shapes)raster(f,k*3+d,c,p)
}
function chunk(type,body){
  const data=Buffer.concat([Buffer.from(type),body]), n=Buffer.alloc(4),crc=Buffer.alloc(4)
  n.writeUInt32BE(body.length);let x=0xffffffff
  for(const b of data){x^=b;for(let i=0;i<8;i++)x=(x>>>1)^(x&1?0xedb88320:0)}
  crc.writeUInt32BE((x^0xffffffff)>>>0);return Buffer.concat([n,data,crc])
}
const head=Buffer.alloc(13);head.writeUInt32BE(W);head.writeUInt32BE(H,4);head[8]=8;head[9]=6
writeFileSync(join(__dirname,'../../src/assets/hero-actors.png'),Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',head),chunk('IDAT',deflateSync(bytes,{level:9})),chunk('IEND',Buffer.alloc(0))]))
