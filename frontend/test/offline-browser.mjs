// Run after npm run build. Starts only a static server, then shuts it down.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setTimeout as sleep } from 'node:timers/promises'

const root = fileURLToPath(new URL('../dist/', import.meta.url))
const bin = process.env.BROWSER_BIN || [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/chromium',
].find(existsSync)
assert(bin, 'Set BROWSER_BIN to Chromium or Edge')
const profile = mkdtempSync(join(tmpdir(), 'ruby-offline-'))
const server = createServer((req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname
  const file = path === '/' ? 'index.html' : path.slice(1)
  if (!/^(index\.html|offline-worker\.js|assets\/[\w.-]+\.(js|css|png))$/.test(file)
    || !existsSync(join(root, file))) { res.writeHead(404); res.end(); return }
  const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png' }
  res.setHeader('Content-Type', mime[file.split('.').at(-1)])
  res.setHeader('Cache-Control', 'no-store')
  res.end(readFileSync(join(root, file)))
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const origin = 'http://127.0.0.1:' + server.address().port
const child = spawn(bin, ['--headless=new', '--no-first-run', '--no-default-browser-check',
  '--disable-background-networking', '--window-size=1366,820', '--remote-debugging-port=0',
  '--user-data-dir=' + profile, 'about:blank'], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] })
let diagnostics = '', ws, closed = false
child.stderr.on('data', data => { diagnostics = (diagnostics + data).slice(-1500) })
const until = async (check, label, limit = 25000) => {
  const end = Date.now() + limit
  while (Date.now() < end) {
    if (child.exitCode !== null) throw Error('Browser exited: ' + diagnostics)
    try {
      if (await check()) return
    } catch (error) {
      if (!/Execution context was destroyed|Cannot find context/.test(String(error))) throw error
    }
    await sleep(150)
  }
  throw Error('Timed out: ' + label)
}
const requests = [], pending = new Map()
let id = 0
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const key = ++id
    const timeout = setTimeout(() => { pending.delete(key); reject(Error(method + ' timeout')) }, 15000)
    pending.set(key, { resolve, reject, timeout })
    ws.send(JSON.stringify({ id: key, method, params }))
  })
}
async function evaluate(expression) {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text)
  return r.result.value
}
const selector = label => 'Array.from(document.querySelectorAll("button")).find(b => b.textContent.trim() === ' + JSON.stringify(label) + ')'
const click = async label => {
  await until(() => evaluate('Boolean(' + selector(label) + ' && !(' + selector(label) + ').disabled)'), label)
  await evaluate(selector(label) + '.click()')
}
const contains = value => 'document.body?.innerText.includes(' + JSON.stringify(value) + ')'
const waitText = (value, limit) => until(() => evaluate(contains(value)), value, limit)
const apiCalls = () => requests.filter(url => url.startsWith(origin + '/api/'))
async function stopServer() {
  if (closed) return
  closed = true
  const done = new Promise(resolve => server.close(resolve))
  server.closeAllConnections()
  await done
}
try {
  const portFile = join(profile, 'DevToolsActivePort')
  await until(() => existsSync(portFile), 'DevTools')
  const port = Number(readFileSync(portFile, 'utf8').split(/\r?\n/)[0])
  const targets = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json()
  ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl)
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true })
    ws.addEventListener('error', reject, { once: true })
  })
  ws.addEventListener('message', event => {
    const data = JSON.parse(event.data)
    if (data.method === 'Network.requestWillBeSent') requests.push(data.params.request.url)
    const awaiting = pending.get(data.id)
    if (!awaiting) return
    clearTimeout(awaiting.timeout)
    pending.delete(data.id)
    if (data.error) awaiting.reject(Error(JSON.stringify(data.error)))
    else awaiting.resolve(data.result)
  })
  await send('Page.enable')
  await send('Network.enable')
  await send('Page.navigate', { url: origin + '/' })
  await send('Page.bringToFront')
  await waitText('Jogo preparado para abrir sem conexão neste navegador.')
  if (process.env.UI_ONLY) {
  const shot=async name=>{if(!process.env.UI_SCREENSHOTS)return;const {data}=await send('Page.captureScreenshot',{format:'png'});writeFileSync(join(process.env.UI_SCREENSHOTS,name+'.png'),Buffer.from(data,'base64'))}
  const bounds=()=>evaluate('({width:innerWidth,height:innerHeight,overflow:document.documentElement.scrollWidth>innerWidth,arena:Math.round(document.querySelector(".arena")?.getBoundingClientRect().height||0),bar:document.querySelector(".active-bar")?.getBoundingClientRect().bottom,footer:document.querySelector(".arena-footer")?.getBoundingClientRect().bottom})')
  const viewport=async(width,height,touch=false)=>{await send('Emulation.setTouchEmulationEnabled',{enabled:touch,maxTouchPoints:2});await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await until(()=>evaluate('innerWidth==='+width),'viewport');await sleep(250)}
  await viewport(1366,768)
  await until(()=>evaluate('Array.from(document.querySelectorAll(".class-card canvas")).every(c=>c.getContext("2d").getImageData(0,0,64,52).data.some((v,i)=>i%4===3&&v>0))'),'portraits')
  await shot('menu-desktop')
  await evaluate('document.querySelector(".class-option input[value=mage]").focus()')
  await send('Input.dispatchKeyEvent',{type:'rawKeyDown',code:'ArrowRight',key:'ArrowRight',windowsVirtualKeyCode:39})
  await send('Input.dispatchKeyEvent',{type:'keyUp',code:'ArrowRight',key:'ArrowRight',windowsVirtualKeyCode:39})
  assert(await evaluate('document.querySelector(".class-option input[value=knight]").checked'),'keyboard class')
  await evaluate('document.querySelector(".class-option input[value=mage]").click()')
  await viewport(390,844);assert(!(await bounds()).overflow);await shot('menu-mobile')
  await viewport(1366,768)
  await click('Equipamentos');await waitText('Arsenal')
  await evaluate('document.querySelector("[data-slot=weapon]").focus()')
  await send('Input.dispatchKeyEvent',{type:'rawKeyDown',code:'ArrowRight',key:'ArrowRight',windowsVirtualKeyCode:39})
  await send('Input.dispatchKeyEvent',{type:'keyUp',code:'ArrowRight',key:'ArrowRight',windowsVirtualKeyCode:39})
  assert.equal(await evaluate('document.activeElement.dataset.slot'),'armor')
  await shot('arsenal-desktop');await viewport(390,844);assert(!(await bounds()).overflow);await shot('arsenal-mobile')
  await click('Voltar ao menu');await viewport(1366,768)
  await click('Jogar aventura offline');await waitText('Aventura offline')
  await until(()=>evaluate('Boolean(document.querySelector(".arena canvas"))'),'arena');await sleep(500)
  const desktop=await bounds();console.log('desktop',desktop);assert(!desktop.overflow&&desktop.arena>450&&desktop.footer<=768);await shot('hud-desktop')
  await viewport(390,844);const mobile=await bounds();console.log('mobile',mobile);assert(!mobile.overflow&&mobile.arena>400&&mobile.footer<=844);await shot('hud-mobile')
  for (const [w,h,touch,min] of [[320,568,true,250],[390,844,true,500],[844,390,true,160],[1024,600,false,280],[1920,1080,false,750]]) {
    await viewport(w,h,touch)
    const b=await bounds()
    console.log('polish',w,h,b)
    assert(!b.overflow&&b.arena>=min&&b.bar<=h&&b.footer<=h,'viewport '+w+'x'+h)
    assert.equal(await evaluate('matchMedia("(pointer: coarse)").matches'),touch)
    await shot('hud-'+w+'x'+h)
  }
  await viewport(390,844,true)
  await evaluate('(()=>{const e=document.querySelector(".graphics-setting select");e.value=e.options[e.options.length-1].value;e.dispatchEvent(new Event("change",{bubbles:true}));})()')
  await until(()=>evaluate('document.querySelector(".graphics-setting select").selectedIndex===2'),'graphics')
  await click('Pausar');await waitText('Jogo pausado');await shot('pause-mobile')
  assert(await evaluate('document.querySelector(".pause-dialog").open'))
  await send('Input.dispatchKeyEvent',{type:'rawKeyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27})
  await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27})
  await until(()=>evaluate('!document.querySelector(".pause-dialog").open'),'escape resume')
  await viewport(1366,768);await click('Pausar');await shot('pause-desktop');await click('Voltar ao menu');await click('Sair da partida')
  assert.deepEqual(apiCalls(),[])
  console.log('UI desktop/mobile, radios, arsenal, graphics, pause, Escape and offline: OK')
    if (process.env.POLISH_FIXTURE) {
      const {build}=await import('vite')
      const bundle=await build({configFile:false,logLevel:'error',esbuild:{jsx:'automatic'},build:{
        write:false,assetsInlineLimit:10000000,cssCodeSplit:false,rollupOptions:{
          input:fileURLToPath(new URL('./polish-fixture.tsx',import.meta.url)),
          output:{format:'iife',inlineDynamicImports:true}
        }
      }})
      const script=bundle.output.find(o=>o.type==='chunk').code
      const css=bundle.output.find(o=>o.type==='asset'&&o.fileName.endsWith('.css')).source
      await send('Page.setDocumentContent',{frameId:(await send('Page.getFrameTree')).frameTree.frame.id,
        html:'<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><style>'+css+'</style></head><body><div id="root"></div></body></html>'})
      await evaluate(script)
      await until(()=>evaluate('document.querySelector(".upgrade-modal")?.open'),'upgrade fixture')
      for(const [w,h,touch] of [[1366,768,false],[320,568,true],[844,390,true]]){
        await viewport(w,h,touch)
        assert(!(await bounds()).overflow)
        assert(await evaluate('(()=>{const r=document.querySelector(".upgrade-modal").getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight})()'))
        assert(await evaluate('(()=>{const d=document.querySelector(".upgrade-modal"),r=d.getBoundingClientRect(),cards=[...d.querySelectorAll(".upgrade-grid button")];return cards.every(c=>c.getBoundingClientRect().bottom<=r.bottom)})()'),'all three offers visible '+w+'x'+h)
        await shot('upgrade-'+w+'x'+h)
      }
      await viewport(1366,768)
      await evaluate('document.querySelector(".upgrade-grid button").focus()')
      await send('Input.dispatchKeyEvent',{type:'rawKeyDown',code:'ArrowRight',key:'ArrowRight',windowsVirtualKeyCode:39})
      await send('Input.dispatchKeyEvent',{type:'keyUp',code:'ArrowRight',key:'ArrowRight',windowsVirtualKeyCode:39})
      assert(await evaluate('document.activeElement===document.querySelectorAll(".upgrade-grid button")[1]'))
      await evaluate('window.dispatchEvent(new Event("polish-result"))')
      await until(()=>evaluate('Boolean(document.querySelector(".result"))'),'result fixture')
      for(const [w,h,touch] of [[1366,768,false],[320,568,true],[844,390,true]]){
        await viewport(w,h,touch);assert(!(await bounds()).overflow);await shot('result-'+w+'x'+h)
      }
      console.log('Upgrade and result component fixtures: three viewports, keyboard focus and layout OK')
    }
  } else {
  const keys = await evaluate('(async () => (await (await caches.open((await caches.keys()).find(k => k.startsWith("ruby-survivors-offline-")))).keys()).map(r => new URL(r.url).pathname))()')
  assert(keys.includes('/index.html') && keys.some(p => p.includes('MatchPage-')))
  assert(keys.every(p => !p.startsWith('/api/')))
  assert.deepEqual(apiCalls(), [])
  await stopServer()
  await assert.rejects(fetch(origin + '/'))
  await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 })
  await send('Page.reload')
  await waitText('Jogar aventura offline')
  await until(() => evaluate('Boolean(navigator.serviceWorker.controller) && !document.hidden && document.hasFocus()'), 'offline page focus')
  assert.equal(await evaluate('document.querySelector("input[required]").value'), '')
  await click('Equipamentos')
  await waitText('Arsenal')
  assert(!(await evaluate(contains('Cetro da Vigília'))))
  assert.equal(await evaluate('document.querySelectorAll(".equipment-slots button").length'), 7)
  await click('Equipar')
  await waitText('Equipado: Cajado do Veio Morto.')
  await evaluate('document.querySelector("[data-slot=armor]").click()')
  await click('Equipar')
  await waitText('Equipado: Couraça de Ardósia.')
  await evaluate('document.querySelector("[data-slot=relic]").click()')
  await waitText('Lendária')
  await click('Equipar')
  await waitText('Equipado: Âncora da Fenda Rubra.')
  await until(() => evaluate('Array.from(document.querySelectorAll(".equipment-icon")).every(c => c.getContext("2d").getImageData(0,0,16,16).data.some((v,i) => i%4===3 && v>0))'), 'equipment icons drawn')
  if (process.env.EQUIPMENT_SCREENSHOT) {
    const { data } = await send('Page.captureScreenshot', { format: 'png' })
    writeFileSync(process.env.EQUIPMENT_SCREENSHOT, Buffer.from(data, 'base64'))
  }
  await send('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 1, mobile: false })
  await until(() => evaluate('innerWidth === 375'), 'mobile viewport')
  assert(await evaluate('document.documentElement.scrollWidth <= innerWidth'))
  await send('Emulation.clearDeviceMetricsOverride')
  await until(() => evaluate('innerWidth > 375'), 'desktop viewport')
  // Fixture representing already recovered loot; the save unit suite covers the atomic grant itself.
  await evaluate(`(() => { const key = 'ruby-survivors.player-save', s = JSON.parse(localStorage.getItem(key));
    s.inventory.push({itemId:'violet-spire', quantity:2}); localStorage.setItem(key, JSON.stringify(s)); })()`)
  await send('Page.reload')
  await click('Equipamentos')
  await waitText('3 / 7 peças equipadas')
  await waitText('Cetro da Vigília')
  await evaluate(`(() => { const select=document.querySelectorAll('.equipment-filters select')[1]; select.value='rare'; select.dispatchEvent(new Event('change',{bubbles:true})); })()`)
  await until(() => evaluate('document.querySelectorAll(".equipment-card").length === 1'), 'rarity filter')
  assert(await evaluate(contains('Quantidade: 2')))
  assert(await evaluate('Array.from(document.querySelectorAll(".equipment-compare [data-delta=\\"1\\"]")).some(x=>x.textContent.includes("+4%"))'))
  await evaluate('document.querySelector(".equipment-card button").focus()')
  assert(await evaluate('document.activeElement === document.querySelector(".equipment-card button")'))
  await send('Input.dispatchKeyEvent', { type: 'keyDown', code: 'Space', key: ' ', windowsVirtualKeyCode: 32, text: ' ' })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', code: 'Space', key: ' ', windowsVirtualKeyCode: 32 })
  await waitText('Equipado: Cetro da Vigília.')
  await evaluate('document.querySelector("[data-slot=weapon]").focus()')
  await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', code: 'ArrowRight', key: 'ArrowRight', windowsVirtualKeyCode: 39 })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', code: 'ArrowRight', key: 'ArrowRight', windowsVirtualKeyCode: 39 })
  assert.equal(await evaluate('document.activeElement.dataset.slot'), 'armor')
  await evaluate('document.querySelector("[data-slot=weapon]").click()')
  await evaluate('Array.from(document.querySelectorAll(".equipment-card button")).find(b=>b.getAttribute("aria-label").startsWith("Equipar Cajado do Veio Morto")).click()')
  await waitText('Equipado: Cajado do Veio Morto.')
  await evaluate(`(() => { const select=document.querySelector('.equipment-filters select'); select.value='all'; select.dispatchEvent(new Event('change',{bubbles:true})); })()`)
  await until(() => evaluate('document.querySelectorAll(".equipment-card").length === 9'), 'all categories')
  await evaluate('document.querySelector("[data-slot=relic]").click()')
  await click('Desequipar')
  await waitText('2 / 7 peças equipadas')
  await click('Voltar ao menu')
  await click('Jogar aventura offline')
  await waitText('Aventura offline')
  assert.equal(await evaluate('document.querySelector("#life").max'), 110)
  await until(() => evaluate('Boolean(document.querySelector("canvas"))'), 'arena')
  await click('Som')
  await until(() => evaluate('document.querySelector(".dodge-status strong")?.textContent.includes("Shift")'), 'dodge ready')
  // Keyboard remains usable after the player focuses a HUD button.
  await evaluate(selector('Sem som') + '.focus()')
  await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', code: 'ShiftLeft', key: 'Shift', modifiers: 8, windowsVirtualKeyCode: 16 })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', code: 'ShiftLeft', key: 'Shift', windowsVirtualKeyCode: 16 })
  await until(() => evaluate('/^[0-9.]+ s$/.test(document.querySelector(".dodge-status strong")?.textContent)'), 'dodge cooldown')
  await until(() => evaluate('document.querySelector(".dodge-status strong")?.textContent.includes("Shift")'), 'dodge recovered')
  await click('Pausar')
  await waitText('Jogo pausado')
  await waitText('Habilidades equipadas')
  await waitText('Espólios da aventura')
  await waitText('Equipamentos permanentes')
  await waitText('Núcleo principal não equipado.')
  assert.equal(await evaluate('document.querySelectorAll(".equipment-pause li").length'), 2)
  assert.equal(await evaluate('document.querySelectorAll(".skill-slots li").length'), 4)
  assert.equal(await evaluate('Array.from(document.querySelectorAll(".skill-slots li")).filter(x=>x.textContent.includes("Espaço vazio")).length'), 3)
  assert(!(await evaluate(contains('O prazo da sessão continua correndo'))))
  await click('Continuar partida')
  await waitText('Resultado local da aventura.', 90000)
  await waitText('Espólios da aventura')
  assert(!(await evaluate(contains('Pontuação oficial'))))
  assert(!(await evaluate(contains('Recuperar pontuação'))))
  assert.equal(await evaluate('sessionStorage.getItem("ruby-survivors-pending-result")'), null)
  const save = () => evaluate('JSON.parse(localStorage.getItem("ruby-survivors.player-save"))')
  const resultSave = await save()
  assert.equal(resultSave.version, 7)
  assert.equal(resultSave.equipment.mage.weapon, 'cinder-rod')
  assert.equal(resultSave.equipment.mage.armor, 'slate-mail')
  assert.equal(resultSave.equipment.mage.relic, null)
  assert.equal(resultSave.inventory.find(i => i.itemId === 'violet-spire').quantity, 2)
  assert.equal(resultSave.progress.matches, 1)
  assert.equal(resultSave.history.length, 1)
  assert.equal(resultSave.history[0].mode, 'adventure')
  assert.equal(resultSave.history[0].score, null)
  assert(Array.isArray(resultSave.history[0].objectives))
  assert(Number.isInteger(resultSave.history[0].elites))
  assert.equal(resultSave.settings.audio.muted, true)
  assert.deepEqual(apiCalls(), [])
  console.log('OK: inventory category/rarity filters, comparisons, keyboard equip, mobile layout, persistence and real health/paused loot in offline adventure.')
  console.log('OK: offline reload without origin, start, pause, resume and finish; zero API calls.')
  await click('Jogar novamente')
  await waitText('Aventura offline')
  await click('Pausar')
  await click('Voltar ao menu')
  await click('Sair da partida')
  await send('Page.reload')
  await waitText('Jogar aventura offline')
  assert.deepEqual(await save(), resultSave)
  await click('Jogar aventura offline')
  await waitText('Aventura offline')
  assert(await evaluate(contains('Sem som')))
  await click('Pausar')
  await click('Voltar ao menu')
  await click('Sair da partida')

  // Archer is selectable offline and gets a separate loadout. A disabled submit
  // button and the form submit guard both prevent sending an online request.
  await evaluate(`(() => { const key = 'ruby-survivors.player-save', s = JSON.parse(localStorage.getItem(key));
    s.inventory.push({itemId:'veil-bow', quantity:1}); localStorage.setItem(key, JSON.stringify(s)); })()`)
  await send('Page.reload')
  await waitText('Verdant Archer')
  await evaluate('document.querySelector(".class-option input[value=archer]").click()')
  await until(() => evaluate('document.querySelector(".class-option input[value=archer]").checked'), 'archer selected')
  assert.equal(await evaluate(selector('Jogar competitivo online') + '.disabled'), true)
  await waitText('Verdant Archer é exclusivo da Aventura.')
  await evaluate('document.querySelector("form.menu").dispatchEvent(new Event("submit", {bubbles:true,cancelable:true}))')
  assert.deepEqual(apiCalls(), [])
  await until(() => evaluate('document.querySelector(".class-option input[value=archer]").nextElementSibling.querySelector("canvas").getContext("2d").getImageData(0,0,64,52).data.some((v,i)=>i%4===3&&v>0)'), 'archer portrait drawn')
  await send('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 1, mobile: false })
  await until(() => evaluate('innerWidth === 375'), 'archer mobile viewport')
  assert(await evaluate('document.documentElement.scrollWidth <= innerWidth'))
  await send('Emulation.clearDeviceMetricsOverride')
  await click('Equipamentos')
  await waitText('0 / 7 peças equipadas')
  assert.equal(await evaluate('document.querySelectorAll(".equipment-card button:not(:disabled)").length'), 1)
  await click('Equipar')
  await waitText('1 / 7 peças equipadas')
  assert.equal(await evaluate('document.querySelector("[data-slot=weapon]").getAttribute("data-rarity") !== null'), true)
  assert.equal((await save()).equipment.archer.weapon, 'veil-bow')
  assert.equal((await save()).equipment.mage.weapon, resultSave.equipment.mage.weapon)
  await click('Voltar ao menu')
  await click('Jogar aventura offline')
  await waitText('Aventura offline')
  await waitText('Salva do Eclipse')
  assert.equal(await evaluate('document.querySelector("#life").max'), 90)
  await until(() => evaluate(`Boolean(document.querySelector('canvas[aria-label="Arena de Verdant Archer"]'))`), 'archer arena')
  await click('Pausar')
  await waitText('Jogo pausado')
  assert(await evaluate('Array.from(document.querySelectorAll(".pause-stats dt")).some(node => node.textContent.trim() === "Alvos por flecha")'),
    await evaluate('document.querySelector(".pause-dialog")?.textContent'))
  await waitText('Equipamentos permanentes')
  assert(await evaluate('Array.from(document.querySelectorAll(".pause-stats div")).some(row => row.querySelector("dt").textContent === "Alvos por flecha" && Number(row.querySelector("dd").textContent) === 2)'))
  await click('Voltar ao menu')
  await click('Sair da partida')
  assert.deepEqual(apiCalls(), [])
  console.log('OK: archer selection, offline-only guard, portrait, mobile layout, separate loot equipment, arena and piercing stats.')

  await evaluate(`(() => { const key = 'ruby-survivors.player-save', s = JSON.parse(localStorage.getItem(key));
    s.inventory.push({itemId:'ossuary-crook', quantity:1}); localStorage.setItem(key, JSON.stringify(s)); })()`)
  await evaluate('document.querySelector(".class-option input[value=necromancer]").click()')
  await until(() => evaluate('document.querySelector(".class-option input[value=necromancer]").checked'), 'necromancer selected')
  assert.equal(await evaluate(selector('Jogar competitivo online') + '.disabled'), true)
  await waitText('Umbral Necromancer é exclusivo da Aventura.')
  await evaluate('document.querySelector("form.menu").dispatchEvent(new Event("submit", {bubbles:true,cancelable:true}))')
  assert.deepEqual(apiCalls(), [])
  await until(() => evaluate('document.querySelector(".class-option input[value=necromancer]").nextElementSibling.querySelector("canvas").getContext("2d").getImageData(0,0,64,52).data.some((v,i)=>i%4===3&&v>0)'), 'necromancer portrait drawn')
  await send('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 1, mobile: false })
  await until(() => evaluate('innerWidth === 375'), 'necromancer mobile viewport')
  assert(await evaluate('document.documentElement.scrollWidth <= innerWidth'))
  await send('Emulation.clearDeviceMetricsOverride')
  await click('Equipamentos')
  await waitText('0 / 7 peças equipadas')
  assert.equal(await evaluate('document.querySelectorAll(".equipment-card button:not(:disabled)").length'), 1)
  await click('Equipar')
  await waitText('1 / 7 peças equipadas')
  assert.equal((await save()).equipment.necromancer.weapon, 'ossuary-crook')
  assert.equal((await save()).equipment.archer.weapon, 'veil-bow')
  await click('Voltar ao menu')
  await click('Jogar aventura offline')
  await waitText('Aventura offline')
  await waitText('Cortejo do Abismo')
  await until(() => evaluate('document.querySelector(".summon-status strong")?.textContent === "0/4"'), 'summons in HUD')
  await until(() => evaluate(`Boolean(document.querySelector('canvas[aria-label="Arena de Umbral Necromancer"]'))`), 'necromancer arena')
  await click('Pausar')
  await waitText('Jogo pausado')
  assert(await evaluate('Array.from(document.querySelectorAll(".pause-stats dt")).some(node => node.textContent.trim() === "Invocações ativas")'))
  await click('Voltar ao menu')
  await click('Sair da partida')
  assert.deepEqual(apiCalls(), [])
  console.log('OK: necromancer selection, portrait, mobile layout, offline-only guard, summon HUD and pause stats, independent equipment.')

  // Select the additional map, enter offline and confirm its distinct label.
  const mapName = await evaluate('document.querySelector(".map-select option[value=ruinedCloister]").textContent')
  await evaluate('(() => {const s=document.querySelector(".map-select"); s.value="ruinedCloister"; s.dispatchEvent(new Event("change",{bubbles:true}));})()')
  await until(() => evaluate('document.querySelector(".map-select").value==="ruinedCloister"'), 'adventure map selected')
  await click('Jogar aventura offline')
  await until(() => evaluate('document.querySelector(".match-map")?.textContent === ' + JSON.stringify(mapName)), 'selected map HUD')
  await until(() => evaluate('(() => {const c=document.querySelector("canvas[aria-label^=Arena]"); return !!c && c.getContext("2d").getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4!==3&&v>0)})()'), 'mapped arena rendered')
  await click('Pausar')
  await waitText('Jogo pausado')
  await click('Voltar ao menu')
  await click('Sair da partida')
  assert.equal(await evaluate('document.querySelector(".map-select").value'), 'ruinedCloister')
  assert.deepEqual(apiCalls(), [])
  console.log('OK: additional map selection, offline arena, label, pause and return preserving selection.')

  const legacy = JSON.stringify({ session: { id: 'legacy', classId: 'mage', seed: 2,
    replay: { ticks: 60, commands: [], choices: [] } },
    player: 'Competidor', status: { classId: 'mage', health: 0, seconds: 1, kills: 0, level: 1, bossesDefeated: 0 } })
  await evaluate('sessionStorage.setItem("ruby-survivors-pending-result", ' + JSON.stringify(legacy) + ')')
  await send('Page.reload')
  await waitText('Recuperar pontuação')
  await click('Menu')
  await click('Jogar aventura offline')
  await waitText('Aventura offline')
  await click('Pausar')
  await click('Voltar ao menu')
  await click('Sair da partida')
  await click('Recuperar partida competitiva')
  await waitText('Recuperar pontuação')
  assert.equal(await evaluate('sessionStorage.getItem("ruby-survivors-pending-result")'), legacy)
  assert.deepEqual(apiCalls(), [])
  await click('Menu')
  await click('Jogar competitivo online')
  await until(() => evaluate('Boolean(document.querySelector("[role=alert]"))'), 'competitive failure without API')
  assert(await evaluate(contains('Jogar aventura offline')))
  assert.deepEqual(apiCalls(), [origin + '/api/partidas'])
  assert.equal(await evaluate('sessionStorage.getItem("ruby-survivors-pending-result")'), legacy)
  console.log('OK: local retry, competitive receipt retained, online failure without automatic conversion.')
  }
} finally {
  ws?.close()
  await stopServer()
  if (child.exitCode === null) child.kill()
}
