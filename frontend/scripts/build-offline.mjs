// Build-time precache for the production frontend. No API responses are cached.
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../dist/', import.meta.url))
const index = readFileSync(join(root, 'index.html'), 'utf8')
const paths = readdirSync(join(root, 'assets'), { recursive: true, withFileTypes: true })
  .filter(entry => entry.isFile())
  .map(entry => relative(root, join(entry.parentPath, entry.name)).split(sep).join('/')).sort()

const worker = `const assetPaths = new Set(FILES)

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE)
    await cache.addAll(FILES.map(path => new Request(path, { cache: 'reload' })))
    // Use the HTML from this exact build, even if another deploy is underway.
    await cache.put('/index.html', new Response(INDEX, {
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    }))
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(PREFIX) && name !== CACHE) await caches.delete(name)
    }
    await self.clients.claim()
  })())
})

// Keep HTML and lazy chunks on the same version until the old tabs close.
// API routes always use the network, even when the server is unavailable.
self.addEventListener('fetch', event => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  if (url.pathname.startsWith('/api/')) return

  const path = request.mode === 'navigate' && (url.pathname === '/' || url.pathname === '/index.html')
    ? '/index.html' : assetPaths.has(url.pathname) ? url.pathname : null
  if (path) {
    event.respondWith((async () => {
      const cached = await (await caches.open(CACHE)).match(path)
      if (cached) return cached
      if (path === '/index.html') return new Response(INDEX, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
      return fetch(request)
    })())
  }
})
`

const prefix = 'ruby-survivors-offline-'
const hash = createHash('sha256').update(worker).update(index)
for (const path of paths) hash.update(path).update(readFileSync(join(root, path)))
const cache = prefix + hash.digest('hex').slice(0, 16)
writeFileSync(join(root, 'offline-worker.js'),
  'const PREFIX = ' + JSON.stringify(prefix) + '\n' +
  'const CACHE = ' + JSON.stringify(cache) + '\n' +
  'const INDEX = ' + JSON.stringify(index) + '\n' +
  'const FILES = ' + JSON.stringify(paths.map(path => '/' + path)) + '\n' + worker)
console.log('Offline: ' + (paths.length + 1) + ' files, cache ' + cache)
