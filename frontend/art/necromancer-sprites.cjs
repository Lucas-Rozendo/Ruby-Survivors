// Original 96px sprites: occultist with a fractured ivory collar and an allied
// marrow sentinel. The runtime staff is separate from the character sheet.
module.exports = function necromancerSprites({ poly, line, pixel }) {
  const ink = '#0e0d19', dark = '#1c192d', shade = '#332741'
  const slate = '#25283c', steel = '#393f55', edge = '#555e73'
  const purple = '#81549f', lilac = '#c397ed', plum = '#4c325c'
  const ash = '#625e59', bone = '#a7b6a0', ivory = '#f5e8c9'
  const leaf = '#539b74', wisp = '#a9e7b5', bronze = '#734231'
  const step = [
    [0,0,-9,83,9,83,0,-19,51], [-2,0,-14,83,12,78,-3,-17,53],
    [0,-1,-7,83,8,80,-4,-20,50], [2,0,-12,78,14,83,3,-21,50],
    [0,-1,-9,80,6,83,4,-17,53], [-2,2,-12,83,10,83,-4,-21,40],
    [2,-2,-13,83,13,81,-6,-27,32], [1,2,-10,79,12,83,4,-23,60],
    [0,1,-9,83,9,83,1,-19,51], [-3,11,-13,83,9,83,-5,-23,65],
    [-6,21,-14,83,11,83,-7,-23,73],
  ]
  function rect(c, x, y, w, h) {
    poly(c,[x,y],[x+w,y],[x+w,y+h],[x,y+h])
  }
  function shard(x,y,hot) {
    poly(ink,[x,y-5],[x+4,y-2],[x+3,y+3],[x,y+6],[x-4,y+1])
    poly(purple,[x,y-4],[x+3,y-2],[x+2,y+2],[x,y+4],[x-3,y+1])
    poly(hot ? ivory : wisp,[x,y-3],[x+2,y-1],[x-1,y+2],[x-2,y])
  }
  function necromancer(f) {
    if (f === 11) {
      poly(ink,[15,79],[24,70],[41,67],[57,72],[78,75],[84,81],[74,84],[22,84])
      poly(slate,[19,79],[27,71],[40,69],[58,75],[79,77],[77,81],[25,82])
      line(24,80,47,73,purple,2); line(44,74,73,80,plum,2)
      shard(42,76,false); line(27,74,32,68,ash,3)
      return
    }
    const [dx,dy,footL,soleL,footR,soleR,drag,lx,ly] = step[f]
    const x = 48 + dx, y = 12 + dy
    const lit = f === 6
    const p = (c,...points) => poly(c,...points.map(([u,v])=>[x+u,y+v]))
    const seg = (u,v,a,b,c,w=1)=>line(x+u,y+v,x+a,y+b,c,w)
    // Feet beneath the split shroud; the near foot stays anchored.
    for (const [fX, sole] of [[footL, soleL],[footR,soleR]]) {
      const foot = 48 + fX
      poly(ink,[foot-5,sole-13],[foot+3,sole-13],[foot+6,sole-5],[foot+9,sole-3],[foot+9,sole+1],[foot-6,sole+1])
      poly(slate,[foot-3,sole-12],[foot+2,sole-11],[foot+4,sole-4],[foot+7,sole-3],[foot+7,sole-1],[foot-4,sole-1])
      line(foot-3,sole-3,foot+4,sole-3,edge)
    }
    const hem = 81-y
    // Broad angular, split shroud with two trailing folds.
    p(ink,[-15,27],[13,26],[14,42],[21+drag,hem-3],[16+drag,hem+1],[7,hem],[1,hem-10],
      [-6,hem],[-23+drag,hem-1],[-29+drag,hem-4],[-19,45])
    p(dark,[-13,29],[12,29],[11,43],[19+drag,hem-3],[15+drag,hem-1],[8,hem-2],[1,hem-13],
      [-7,hem-2],[-22+drag,hem-3],[-26+drag,hem-4],[-17,45])
    p(slate,[-11,30],[-1,37],[-5,50],[-5,hem-14],[-12,hem-3],[-23+drag,hem-4],[-15,48])
    p(shade,[4,32],[11,34],[9,52],[15+drag,hem-3],[8,hem-3],[2,hem-14])
    seg(-15,45,-24+drag,hem-4,plum,2); seg(-24+drag,hem-2,-9,hem-2,purple)
    seg(7,hem-2,15+drag,hem,purple); seg(17+drag,hem-3,10,45,plum,2)
    // Open sleeve, summoning hand swings from hip to above the shoulder.
    const hx=48+lx-x, hy=ly-y
    p(ink,[-16,24],[-22,26],[hx-5,hy-2],[hx-5,hy+7],[hx+6,hy+8],[-8,39],[-12,26])
    p(shade,[-16,27],[-20,28],[hx-3,hy-1],[hx-4,hy+5],[hx+5,hy+6],[-9,37])
    seg(-20,29,hx-3,hy+5,purple,2)
    p(ink,[hx-5,hy-5],[hx-2,hy-8],[hx+4,hy-6],[hx+6,hy+1],[hx+1,hy+5],[hx-5,hy+4])
    p(ash,[hx-3,hy-4],[hx-1,hy-6],[hx+3,hy-4],[hx+4,hy+1],[hx,hy+3],[hx-3,hy+2])
    seg(hx-3,hy-4,hx+2,hy-4,ivory); seg(hx+1,hy-3,hx+3,hy, bone)
    if(f === 5 || lit) {
      seg(hx-3,hy-6,hx-5,hy-10,bone); seg(hx,hy-7,hx+1,hy-12,ivory)
      seg(hx+3,hy-5,hx+7,hy-8,bone)
      shard(x+hx-7,y+hy-12,lit)
      if(lit) { shard(x+hx+9,y+hy-14,true); pixel(x+hx-11,y+hy-4,wisp) }
    }
    // Bone breastplate, cracked mantle and clasp form a distinct silhouette.
    p(ink,[-14,22],[-6,17],[11,20],[17,27],[13,41],[6,47],[-9,47],[-16,38])
    p(slate,[-12,24],[-5,20],[9,22],[15,27],[11,41],[5,44],[-8,44],[-14,37])
    p(shade,[-8,30],[-1,27],[6,30],[6,42],[-2,44],[-7,40])
    for(let rib=0;rib<3;rib++){
      seg(-9,31+rib*4,-3,34+rib*4,bone,2); seg(3,34+rib*4,10,31+rib*4,ash,2)
      seg(-9,31+rib*4,-6,32+rib*4,ivory)
    }
    // Ragged ivory collar, one tall and one short crest; no weapon in the atlas.
    p(ink,[-22,13],[-14,16],[-7,23],[1,27],[-7,31],[-16,26],[-24,22])
    p(ash,[-21,15],[-15,18],[-7,24],[-2,27],[-8,29],[-15,24],[-22,21])
    seg(-21,15,-15,19,ivory,2); seg(-15,21,-9,25,bone,2)
    p(ink,[9,23],[17,10],[21,11],[20,19],[26,16],[27,20],[20,29],[9,32])
    p(ash,[11,24],[18,12],[19,13],[18,20],[25,18],[24,21],[20,27],[11,29])
    seg(18,12,14,22,ivory,2); seg(24,19,20,24,bone,2)
    p(ink,[-10,43],[10,42],[13,47],[-12,49]); p(bronze,[-10,44],[10,43],[11,46],[-11,47])
    shard(x,y+45,lit)
    // Cowled silhouette: crooked taper, deep void, dim green eye pair.
    p(ink,[-14,16],[-13,7],[-8,1],[1,-4],[9,-3],[14,3],[17,11],[15,22],[7,28],[-3,27],[-14,22])
    p(shade,[-12,16],[-11,8],[-7,2],[1,-2],[8,-2],[12,3],[15,11],[13,22],[7,26],[-3,25],[-12,21])
    p(slate,[-11,8],[-7,2],[1,-2],[8,-2],[9,0],[2,0],[-5,7],[-9,14],[-11,20])
    p(plum,[-11,17],[-5,7],[3,4],[10,6],[15,13],[12,21],[6,25],[-4,23])
    p(dark,[-9,16],[-4,9],[3,6],[9,8],[12,13],[10,20],[6,22],[-3,21])
    seg(-9,15,-5,9,purple,2); seg(-5,9,3,5,purple,2); seg(3,5,9,7,purple,2)
    seg(-3,15,0,15,wisp,2); seg(6,15,8,15, lit?ivory:leaf,2)
    // Lead arm and hand stay near the separate staff origin.
    const rx=64-x, ry=(f>=9?72:f===6?53:55)-y
    p(ink,[14,25],[20,27],[rx+5,ry-4],[rx+7,ry+4],[rx-3,ry+7],[8,39])
    p(slate,[15,27],[18,28],[rx+4,ry-3],[rx+5,ry+2],[rx-2,ry+5],[10,37])
    seg(16,30,rx+3,ry-3,purple,2); p(ink,[rx-4,ry-3],[rx+4,ry-3],[rx+5,ry+4],[rx-4,ry+5])
    p(bone,[rx-3,ry-2],[rx+3,ry-2],[rx+3,ry+3],[rx-2,ry+3])
    seg(rx-2,ry-1,rx+3,ry-1,ivory); seg(rx-2,ry+1,rx+3,ry+1,ash)
  }

  // Allied marrow sentinel. A lantern in its ribs and broken crescent pauldron
  // distinguish it from the existing hostile guardians even at 40px.
  function summon(f) {
    if(f===10) {
      poly(ink,[19,79],[25,66],[40,62],[52,66],[66,72],[75,80],[66,84],[21,84])
      line(24,79,46,72,bone,4); line(41,71,69,80,ash,5); line(43,70,52,73,ivory,2)
      poly(ash,[27,66],[32,62],[42,64],[45,71],[40,77],[29,75])
      line(29,67,41,66,bone,4); line(32,70,35,70,ink,3); pixel(34,70,leaf)
      shard(53,74,false)
      return
    }
    if(f===11) {
      for(const [x,y] of [[23,80],[40,76],[53,81],[66,78]]) {
        poly(ink,[x-5,y-2],[x+4,y-3],[x+6,y],[x+2,y+3],[x-5,y+2])
        line(x-3,y,x+3,y-1,bone,2)
      }
      shard(48,79,false)
      return
    }
    const walk = f>=1 && f<=4, phase = [0,-5,-2,5,2,0,0,0,0,-3,6][f]
    const rise = f>=9 ? 15*(f-8) : f===2||f===4? -2:f===8?1:0
    const x = 48 + (walk?Math.sign(phase):0), y = 23+rise
    const p=(c,...pts)=>poly(c,...pts.map(([u,v])=>[x+u,y+v]))
    const l=(u,v,a,b,c,w=1)=>line(x+u,y+v,x+a,y+b,c,w)
    for (const s of [-1,1]) {
      const foot=48+s*8+phase*s, sole=walk && s*phase>0?78:83
      poly(ink,[x+s*6-4,Math.min(y+37,sole-15)],[x+s*6+4,Math.min(y+37,sole-15)],
        [foot+4,sole-5],[foot+8,sole-3],[foot+8,sole+1],[foot-5,sole+1],[foot-5,sole-8])
      line(x+s*6,Math.min(y+38,sole-14),foot,sole-4,bone,3)
      line(foot-4,sole-3,foot+5,sole-3,bone,3)
      line(foot-3,sole-4,foot+4,sole-4,ivory)
    }
    const pelvis=Math.min(37,77-y)
    p(ink,[-11,27],[11,27],[9,pelvis+4],[-9,pelvis+4])
    p(ash,[-9,29],[9,29],[6,pelvis+2],[-6,pelvis+2])
    l(-8,pelvis,8,pelvis,ivory,2)
    p(ink,[-10,19],[-15,22],[-12,34],[0,39],[12,34],[15,22],[10,19])
    p(dark,[-9,21],[-13,23],[-10,33],[0,36],[10,33],[13,23],[9,21])
    l(0,20,0,34,leaf,4)
    for(let i=0;i<3;i++){
      l(-11+i,23+i*4,-3,26+i*4,bone,2); l(3,26+i*4,11-i,23+i*4,bone,2)
      l(-10+i,23+i*4,-7,24+i*4,ivory)
    }
    shard(x,y+26,f===6)
    // Helmetless skull, green eye sockets and bevelled cheek bones.
    p(ink,[-11,9],[-10,2],[-5,-2],[5,-4],[12,1],[13,10],[9,16],[7,20],[-7,20],[-10,16])
    p(ash,[-9,9],[-8,3],[-4,0],[5,-2],[10,2],[11,10],[7,15],[6,18],[-6,18],[-8,15])
    p(bone,[-8,3],[-4,0],[4,-2],[9,3],[10,8],[6,11],[-6,12],[-9,7])
    l(-7,4,-2,1,ivory,3); l(2,0,6,1,ivory)
    p(ink,[-8,8],[-3,7],[-1,11],[-5,13],[-8,11])
    p(ink,[3,7],[9,6],[9,11],[5,12],[3,10])
    l(-6,9,-3,9,wisp,2); l(5,8,8,8,wisp,2)
    p(ink,[-1,12],[1,11],[3,15],[-2,15]); l(-5,16,5,16,ivory,2)
    pixel(x-2,y+17,ash); pixel(x+2,y+17,ash)
    // Distinct shoulder crest, sword and reaching arm. Attack frames 5-7.
    const slash = f===5?[-12,10]:f===6?[28,15]:f===7?[20,30]:[19,35]
    const ax=slash[0], ay=Math.min(slash[1],79-y)
    l(12,23,ax,ay,ink,7); l(12,23,ax,ay,bone,4); l(13,22,ax,ay-1,ivory)
    p(ink,[9,19],[13,12],[21,14],[22,22],[17,27],[9,25])
    p(steel,[11,20],[14,14],[20,15],[20,21],[17,25],[11,24])
    l(14,14,20,15,edge,2); l(13,17,11,20,purple,2)
    const swordX=f===5?ax-11:f===6?ax+11:ax+3
    const swordY=f===5?ay-10:f===6?ay-5:ay-18
    l(ax,ay,swordX,swordY,ink,7); l(ax,ay,swordX,swordY,bone,4); l(ax,ay-1,swordX,swordY,ivory)
    l(ax-3,ay-1,ax+4,ay+1,bronze,3)
    const leftY=Math.min(walk?33+phase:34,78-y)
    l(-12,23,-20,leftY,ink,7); l(-12,23,-20,leftY,bone,3); l(-20,leftY,-23,leftY+3,ivory,3)
    p(ink,[-18,17],[-11,14],[-7,19],[-11,26],[-20,26])
    p(plum,[-16,18],[-11,16],[-9,19],[-12,24],[-18,24]); l(-16,18,-11,16,lilac)
  }
  return { necromancer, summon }
}
