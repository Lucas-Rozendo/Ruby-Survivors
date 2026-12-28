import { loadActors } from '../frontend/src/game/actorArt'
import { paintArena } from '../frontend/src/game/paintArena'
import { summary } from './scenes.mjs'

const W = 738, H = 303, frames = 120, warm = 30
const next = () => new Promise(resolve => requestAnimationFrame(resolve))
const heap = () => performance.memory ? performance.memory.usedJSHeapSize / 1048576 : null
const label = document.querySelector('pre')
function image(w, h, paint) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  paint(c.getContext('2d'))
  return c
}
async function run() {
  const P = window.PIXI
  if (P?.VERSION !== '7.4.2') throw Error('Missing PixiJS 7.4.2')
  const actors = await loadActors()
  const terrain = image(768, 368, paintArena)
  const shadow = image(32, 12, c => {
    c.fillStyle = '#0009'
    c.beginPath()
    c.ellipse(16, 6, 16, 6, 0, 0, Math.PI * 2)
    c.fill()
  })
  const light = image(128, 128, c => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#ff305788')
    g.addColorStop(1, '#ff305700')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  const spark = image(3, 3, c => { c.fillStyle = '#ffd677'; c.fillRect(0, 0, 3, 3) })
  const atlas = [terrain, shadow, light, spark]
  for (let row = 0; row < 5; row++) for (let frame = 0; frame < 4; frame++)
    atlas.push(image(96, 96, c => c.drawImage(actors, frame * 96, row * 96, 96, 96, 0, 0, 96, 96)))
  const canvas = document.querySelector('canvas')
  canvas.width = W
  canvas.height = H
  const web = canvas.cloneNode()
  canvas.after(web)
  const ctx = canvas.getContext('2d', { alpha: false })
  ctx.imageSmoothingEnabled = false
  const renderer = new P.Renderer({ view: web, width: W, height: H, resolution: 1, antialias: false })
  const gl = renderer.gl
  const debug = gl.getExtension('WEBGL_debug_renderer_info')
  const stage = new P.Container()
  const textures = atlas.map(a => P.Texture.from(a))
  for (const t of textures) t.baseTexture.scaleMode = P.SCALE_MODES.NEAREST
  const result = { userAgent: navigator.userAgent, canvas: [W,H], frames, warm, pixi: P.VERSION,
    gpu: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null, results: {} }
  for (const [n, particles, lights] of [[100,0,0],[300,0,0],[500,0,0],[500,1500,0],[500,1500,8]]) {
    const key = [n,particles,lights].join('/')
    const list = Array.from({length: 1 + 2*n + particles + lights}, () => [0,0,0,0,0])
    function pose(t) {
      let k = 0
      function put(id,x,y,w,h) {
        const a = list[k++]
        a[0]=id; a[1]=Math.round(x); a[2]=Math.round(y); a[3]=w; a[4]=h
      }
      put(0,-15,-30,768,368)
      for (let i=0;i<n;i++) {
        const x = 25 + i*137%688 + 5*Math.sin(t*.05+i)
        const y = 40 + i*71%250 + 4*Math.cos(t*.04+i)
        put(1,x-16,y-5,32,12)
        put(4 + i%5*4 + ((t>>3)+i)%4,x-20,y-35,40,40)
      }
      for (let i=0;i<particles;i++) put(3,(i*127+t*2)%735,(i*97+t)%300,3,3)
      for (let i=0;i<lights;i++) put(2,35+i*78,90+60*Math.sin(t*.04+i),128,128)
    }
    while (stage.children.length < list.length) stage.addChild(new P.Sprite())
    function draw(pixi) {
      if (!pixi) {
        for (const [id,x,y,w,h] of list) ctx.drawImage(atlas[id],x,y,w,h)
        return
      }
      for (let i=0;i<list.length;i++) {
        const [id,x,y,w,h] = list[i], s = stage.children[i]
        s.texture = textures[id]
        s.position.set(x,y)
        s.scale.set(w/atlas[id].width,h/atlas[id].height)
      }
      renderer.render(stage)
    }
    const runs = result.results[key] = []
    for (const pixi of [false,true,true,false]) {
      const mode = pixi ? 'PixiJS' : 'Canvas'
      label.textContent = mode + ' ' + key + ' · ' + (runs.length + 1) + '/4'
      web.hidden = !pixi
      canvas.hidden = pixi
      const times = [], intervals = [], memory = []
      for (let t=0;t<warm;t++) { await next(); pose(t); draw(pixi) }
      let last = await next()
      for (let t=0;t<frames;t++) {
        if (document.hidden || gl.isContextLost()) throw Error('Hidden tab or lost context')
        pose(t)
        const start = performance.now()
        draw(pixi)
        times.push(performance.now()-start)
        if (t%30===0) memory.push(heap())
        const now = await next()
        intervals.push(now-last)
        last = now
      }
      runs.push({mode, fps: 1000 / summary(intervals).mean, drawMs: summary(times),
        intervalMs: summary(intervals), heapMiB: memory})
      await fetch('./scene',{method:'POST',body:label.textContent+' '+runs.at(-1).fps})
    }
  }
  return result
}
run().catch(e => ({error:String(e),stack:e.stack})).then(data => {
  label.textContent = data.error || 'Medição concluída'
  return fetch('./result',{method:'POST',body:JSON.stringify(data)})
})
