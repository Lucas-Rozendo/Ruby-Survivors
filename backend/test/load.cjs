// Run after the frontend build: node backend/test/load.cjs
const { spawn, execFile } = require('node:child_process')
const { promisify } = require('node:util')
const { createServer } = require('node:net')
const assert = require('node:assert/strict')
const { setTimeout: sleep } = require('node:timers/promises')
const safeHost = '127.0.0.1'
const sample = require('./fixtures-v15.json').find(row => row.result.seconds === 480)
const exec = promisify(execFile)
const percentile = (items, p) => items.length
  ? +items.slice().sort((a, b) => a - b)[Math.ceil(items.length * p) - 1].toFixed(1) : null

async function measure(count) {
  const socket = createServer().listen(0, safeHost)
  await new Promise(resolve => socket.once('listening', resolve))
  const port = socket.address().port
  await new Promise(resolve => socket.close(resolve))
  const origin = `http://${safeHost}:${port}`
  const puma = spawn('ruby', ['-S', 'bundle', 'exec', 'puma', '-t', '1:5', '-b', 'tcp://' + safeHost + ':' + port, 'test/load.ru'],
    { cwd: require('node:path').join(__dirname, '..'),
      env: { ...process.env, RACK_ENV: 'production', RUBY_SURVIVORS_LOCAL_LOAD: '1' },
      windowsHide: true, stdio: 'ignore' })
  const request = async (path, options) => {
    const safeRetry = !options?.method || path === '/__load/advance'
    for (let attempt = 0; ; attempt++) {
      try {
        return await fetch(origin + path, { signal: AbortSignal.timeout(45000), ...options,
          headers: { connection: 'close', ...options?.headers } })
      } catch (error) {
        if (!safeRetry || attempt >= 2) throw new Error(path + ': ' + error.message, { cause: error })
        await sleep(100)
      }
    }
  }
  const post = (path, data) => request(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) })
  const metrics = async () => (await request('/__load/metrics')).json()
  let ramPeak = 0, workerRamPeak = 0, observedCpu = 0, workerCpu = 0, sampler
  try {
    let ready = false
    for (let attempt = 0; attempt < 120 && !ready; attempt++) {
      try { ready = (await request('/api/health')).ok } catch { await sleep(100) }
    }
    assert(ready, 'Puma did not start')
    const initial = await metrics()
    let sampling = false
    const sampleProcesses = async () => {
      if (sampling) return
      sampling = true
      try {
        const stats = await metrics()
        const ids = [initial.pid, stats.worker_pid].filter(Boolean)
        let rows
        if (process.platform === 'win32') {
          const { stdout } = await exec('powershell.exe', ['-NoProfile', '-Command',
            `Get-Process -Id ${ids.join(',')} -ErrorAction SilentlyContinue | ForEach-Object { "$($_.Id) $($_.WorkingSet64) $([int64]$_.TotalProcessorTime.TotalMilliseconds)" }`],
             { windowsHide: true })
          rows = stdout.trim().split(/\r?\n/).map(line => line.trim().split(/\s+/).map(Number))
        } else {
          const { stdout } = await exec('ps', ['-o', 'pid=,rss=', '-p', ids.join(',')])
          rows = stdout.trim().split(/\r?\n/).map(line => {
            const [pid, kb] = line.trim().split(/\s+/).map(Number)
            return [pid, kb * 1024, 0]
          })
        }
        for (const [pid, bytes, ms] of rows) {
          if (pid === initial.pid) { ramPeak = Math.max(ramPeak, bytes); observedCpu = Math.max(observedCpu, ms) }
          if (pid === stats.worker_pid) { workerRamPeak = Math.max(workerRamPeak, bytes); workerCpu = Math.max(workerCpu, ms) }
        }
      } catch { /* OS sampler is best effort. */ } finally { sampling = false }
    }
    await sampleProcesses()
    sampler = setInterval(() => void sampleProcesses(), 600)
    const hit = async () => {
      const now = performance.now()
      const menu = await request('/', { headers: { 'accept-encoding': 'gzip' } })
      assert(menu.ok)
      const html = await menu.text()
      assert.match(html, /id="root"/)
      await Promise.all([...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map(async match => {
        const asset = await request(match[1], { headers: { 'accept-encoding': 'gzip' } })
        assert(asset.ok)
        await asset.arrayBuffer()
      }))
      return performance.now() - now
    }
    const menus = await Promise.all(Array.from({ length: count }, hit))
    const started = performance.now()
    const sessions = await Promise.all(Array.from({ length: count }, async (_, i) => {
      const response = await post('/api/partidas', { player: 'Carga ' + i, classId: sample.result.classId,
        token: 'load_player_' + String(i).padStart(5, '0') })
      assert.equal(response.status, 201)
      const session = await response.json()
      assert.equal(session.seed, sample.seed)
      return session
    }))
    const openBatch = performance.now() - started
    await request('/__load/advance', { method: 'POST' })
    const batch = performance.now()
    const results = await Promise.all(sessions.map(async ({ id }, i) => {
      const start = performance.now()
      const path = '/api/partidas/' + id
      let response = await post(path + '/finalizar', sample)
      const accepted = performance.now() - start
      if (i === 0 && response.status === 202) {
        const duplicate = await post(path + '/finalizar', sample)
        assert([202, 409].includes(duplicate.status), 'duplicate submission should reuse the same job')
        await duplicate.arrayBuffer()
      }
      const deadline = start + 120000
      let lastAhead = count
      while (response.status === 202 && performance.now() < deadline) {
        const wait = +(response.headers.get('retry-after') || 1)
        const { ahead } = await response.json()
        assert(Number.isInteger(ahead) && ahead >= 0 && ahead <= lastAhead, 'invalid queue position')
        lastAhead = ahead
        await sleep(wait * 1000)
        response = await request(path + '/resultado')
      }
      const body = await response.json()
      if (response.ok && response.status !== 202) assert.equal(body.score, sample.score)
      return { status: response.status, accepted, ms: performance.now() - start }
    }))
    await sampleProcesses()
    const stats = await metrics()
    const success = results.filter(item => item.status === 200)
    const tally = Object.create(null)
    for (const item of results) tally[item.status] = (tally[item.status] ?? 0) + 1
    assert.equal((await (await request('/api/ranking')).json()).results.length, success.length)
    const timing = (name, p) => percentile(stats.timings.filter(item => item[0] === name).map(item => item[1]), p)
    console.log(JSON.stringify({ players: count, status: tally, menu_p95_ms: percentile(menus, .95),
      open_batch_ms: +openBatch.toFixed(1), dispatch_p95_ms: percentile(results.map(x => x.accepted), .95),
      receipt_p95_ms: percentile(success.map(x => x.ms), .95), finish_batch_ms: +(performance.now() - batch).toFixed(1),
      validate_p50_ms: timing('validate_replay', .5) ?? timing('finish', .5), trace_p50_ms: timing('trace', .5),
      ruby_cpu_s: +(Math.max(stats.cpu_seconds, observedCpu / 1000) - initial.cpu_seconds).toFixed(3),
      ruby_ram_peak_mb: +(ramPeak / 2**20).toFixed(1),
      worker_cpu_s: +(workerCpu / 1000).toFixed(3), worker_ram_peak_mb: +(workerRamPeak / 2**20).toFixed(1) }))
    if (!process.argv.includes('--baseline')) assert.equal(success.length, count, 'all replays should be accepted')
  } finally {
    clearInterval(sampler)
    puma.kill()
  }
}

;(async () => {
  const arg = process.argv.find(value => value.startsWith('--players='))
  const counts = arg ? [Number(arg.slice('--players='.length))] : [10, 30, 50]
  assert(counts.every(count => [10, 30, 50].includes(count)), 'use --players=10, 30 ou 50')
  for (const count of counts) await measure(count)
})().catch(error => { console.error(error); process.exitCode = 1 })
