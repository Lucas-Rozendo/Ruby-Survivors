// Local-only runner. No browser automation package or changes to the production build.
import { createRequire } from 'node:module'
import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'
import { spawn } from 'node:child_process'
import { mkdtempSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { repeats } from './scenes.mjs'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

const compare = process.argv.includes('--compare')
const interactive = process.argv.includes('--interactive')
const pixi = compare ? readFileSync(process.env.PIXI_JS || 'work/pixi.min.js') : null
if (pixi) assert.equal(createHash('sha1').update('blob ' + pixi.length + '\0').update(pixi).digest('hex'),
  '72ec093d4f9b1fbc8034e9123ae998171dfef38f', 'Expected cdnjs pixi.js 7.4.2')

const fromFrontend = createRequire(new URL('../frontend/package.json', import.meta.url))
const { build } = fromFrontend('vite')
const browser = process.env.BROWSER_BIN || [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/chromium', '/usr/bin/google-chrome',
].find(f => existsSync(f))
if (!browser && !interactive) throw Error('Set BROWSER_BIN to a Chromium executable')

const output = await build({
  configFile: false, publicDir: false, logLevel: 'error',
  plugins: [{
    name: 'baseline-manual-frames', enforce: 'pre',
    transform(source, id) {
      if (!id.endsWith('/game/arenaEngine.ts')) return
      // Expose the actual update and draw closures before the normal scheduler starts.
      const marker = 'const observer = new ResizeObserver(resize)'
      assert.equal(source.split(marker).length, 2)
      return source.replace(marker, 'return { match, update, render }')
    },
  }],
  build: { write: false, assetsInlineLimit: 1000000,
    rollupOptions: { input: fileURLToPath(new URL(compare ? './render.mjs' : './canvas.mjs', import.meta.url)) } },
})
assert.equal(output.output.length, 1)
async function onePass() {
  const route = '/' + randomUUID() + '/'
  let resolve, reject
  const done = new Promise((yes, no) => { resolve = yes; reject = no })
  const server = createServer((req, res) => {
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin')
    res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp')
    res.setHeader('Cache-Control', 'no-store')
    if (req.url === route) {
      console.error('Client connected')
      res.setHeader('Content-Type', 'text/html')
      res.end('<!doctype html><title>Ruby Survivors benchmark</title><body style="margin:0;background:#171724;color:white"><canvas style="width:1107px;height:454.5px;image-rendering:pixelated"></canvas><pre></pre>' +
        (compare ? '<script src="./pixi.js"></script>' : '') + '<script type="module" src="./app.js"></script>')
    } else if (compare && req.url === route + 'pixi.js') {
      res.setHeader('Content-Type','text/javascript')
      res.end(pixi)
    } else if (req.url === route + 'app.js') {
      res.setHeader('Content-Type', 'text/javascript')
      res.end(output.output[0].code)
    } else if (req.url === route + 'scene' && req.method === 'POST') {
      req.on('data', chunk => console.error(chunk.toString().slice(0, 100)))
      res.end()
    } else if (req.url === route + 'result' && req.method === 'POST') {
      let raw = ''
      req.on('data', chunk => { raw += chunk; if (raw.length > 1000000) req.destroy() })
      req.on('end', () => {
        res.end('OK')
        try { resolve(JSON.parse(raw)) } catch (e) { reject(e) }
      })
    } else { res.writeHead(404); res.end() }
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  if (interactive) {
    console.error('http://127.0.0.1:' + server.address().port + route)
    const timer = setTimeout(() => reject(Error('Interactive run timed out')), 480000)
    try {
      const data = await done
      if (data.error) throw Error(JSON.stringify(data))
      return data
    } finally { clearTimeout(timer); server.close() }
  }
  const profile = mkdtempSync(join(tmpdir(), 'ruby-fps-'))
  const flags = ['--headless=new', '--no-first-run', '--no-default-browser-check',
    '--disable-background-networking', '--window-size=1366,820', '--enable-precise-memory-info']
  const child = spawn(browser, [...flags, '--user-data-dir=' + profile,
    'http://127.0.0.1:' + server.address().port + route], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] })
  let diagnostics = ''
  child.stderr.on('data', data => { diagnostics = (diagnostics + data).slice(-1300) })
  child.on('error', reject)
  child.on('exit', code => reject(Error('Browser exit ' + code + ': ' + diagnostics)))
  const deadline = setTimeout(() => reject(Error('Browser timeout: ' + diagnostics)), 210000)
  try {
    const result = await done
    if (result.error) throw Error(JSON.stringify(result))
    assert.deepEqual(result.canvas, [738, 303])
    return { flags, ...result }
  } finally {
    clearTimeout(deadline)
    server.close()
    server.closeAllConnections()
    if (child.exitCode === null) child.kill()
  }
}

let combined
for (let i = 0; i < (interactive || compare ? 1 : repeats); i++) {
  const data = await onePass()
  if (!combined) combined = data
  else {
    assert.equal(combined.userAgent, data.userAgent)
    for (const [name, runs] of Object.entries(data.results)) {
      assert.deepEqual(combined.results[name][0].end, runs[0].end)
      combined.results[name].push(...runs)
    }
  }
}
console.log(JSON.stringify(combined, null, 2))
