import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { createServer } from 'vite'

const png = readFileSync('src/assets/hero-actors.png')
const w = png.readUInt32BE(16), h = png.readUInt32BE(20)
assert.deepEqual([w,h,png[24],png[25]], [2304,1152,8,6])
const chunks = []
for (let offset = 8; offset < png.length;) {
  const size = png.readUInt32BE(offset), kind = png.toString('ascii',offset+4,offset+8)
  if (kind === 'IDAT') chunks.push(png.subarray(offset+8,offset+8+size))
  offset += size+12
}
const raw = inflateSync(Buffer.concat(chunks)), stride=w*4+1
assert.equal(raw.length,h*stride)
for(let y=0;y<h;y++)assert.equal(raw[y*stride],0)
for(let row=0;row<12;row++){
  const frames=new Set()
  for(let frame=0;frame<24;frame++){
    let minX=96,minY=96,maxX=-1,maxY=-1,opaque=0
    const hash=createHash('sha256')
    for(let y=0;y<96;y++){
      const at=(row*96+y)*stride+1+frame*96*4
      hash.update(raw.subarray(at,at+96*4))
      for(let x=0;x<96;x++){
        const alpha=raw[at+x*4+3]
        assert(alpha===0||alpha===255)
        if(alpha){opaque++;minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y)}
      }
    }
    assert(opaque>200,'Empty sprite')
    assert(minX>=2&&maxX<=93&&minY>=2&&maxY<=84,'Sprite clipped or floating')
    if(frame<14||frame>=18)assert(maxY>=81,'Foot left the common ground anchor')
    if(frame>=18)assert(maxY-minY>=60,'Moving attack must remain upright')
    frames.add(hash.digest('hex'))
  }
  assert.equal(frames.size,24,'Duplicate animation pose')
}
console.log('OK: 288 RGBA cells, binary alpha, grounded feet, transparent margins and unique poses')
const vite=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}})
try{
  const {heroDirection,heroPose,drawHero,heroDeathSeconds}=await vite.ssrLoadModule('/src/game/heroArt.ts')
  const dirs=['east','south','west','north']
  for(let i=0;i<4;i++){assert.equal(heroDirection(i*Math.PI/2),dirs[i]);assert.equal(heroDirection(i*Math.PI/2-2*Math.PI),dirs[i])}
  assert.deepEqual([0,.1,.2,.3,.4].map(t=>heroPose('east','walk',t).frame),[2,3,4,5,2])
  assert.deepEqual(['prepare','impact','recover'].map(a=>heroPose('east',a,0).frame),[6,7,8])
  assert.deepEqual(['prepare','impact','recover'].flatMap(a=>[0,.1].map(t=>heroPose('east',a,t,true).frame)),[18,19,20,21,22,23])
  assert.deepEqual([0,.5,1].map(t=>heroPose('east','dodge',t).frame),[9,10,11])
  assert.deepEqual([0,.1].map(t=>heroPose('west','hurt',t).frame),[12,13])
  assert.deepEqual([0,.13,.25,.37,heroDeathSeconds].map(t=>heroPose('north','death',t).frame),[14,15,16,17,17])
  const calls=[],ctx={save:()=>calls.push('save'),restore:()=>calls.push('restore'),scale:(...a)=>calls.push(a),drawImage:(...a)=>calls.push(a)}
  const img={}
  for(const [index,id] of ['mage','knight','archer','necromancer'].entries()){
    for(const dir of dirs){
      calls.length=0;drawHero(ctx,img,id,{direction:dir,frame:7})
      const row=index*3+(dir==='south'?0:dir==='north'?2:1)
      assert.deepEqual(calls.at(-2),[img,7*96,row*96,96,96,-27,-48,55,55])
      assert.equal(calls.length,dir==='west'?4:3)
      if(dir==='west')assert.deepEqual(calls[1],[-1,1])
    }
  }
  console.log('OK: directional row selection, mirrored west, frame timing and 55-unit draw origin')
}finally{await vite.close()}
