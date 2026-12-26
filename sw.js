// Production builds stamp the shell with a digest of the published assets.
const revision = 'source'
const scope = self.registration.scope
const prefix = 'ain-ielts:'+scope+':'
const name = prefix+revision
const core = [
  'index.html', 'app.js', 'study.js', 'continuity.js', 'insights.js', 'insights.css', 'focus.css', 'plan.js', 'plan.css', 'words.js', 'art.js', 'audio.js', 'coach.js',
  'style.css', 'coach.css', 'valley.svg', 'icon.svg', 'icon-192.png', 'icon-512.png',
  'voice-gb.mp3', 'voice-us.mp3', 'manifest.webmanifest', 'materials/index.json'
]

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(name)
    await cache.addAll(core.map(path => new Request(scope+path,{cache:'reload', redirect:'error'})))
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== name) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})

async function rangeResponse(full, range) {
  const data = await full.arrayBuffer()
  const size = data.byteLength
  const m = /^bytes=(\d*)-(\d*)$/i.exec(range)
  const start = m?.[1] ? Number(m[1]) : Math.max(0,size-Number(m?.[2]))
  const end = m?.[1] && m[2] ? Math.min(size-1,Number(m[2])) : size-1
  if (!m || start>end || !size) return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}})
  return new Response(data.slice(start,end+1),{status:206,headers:{
    'Content-Type':full.headers.get('Content-Type') || 'application/octet-stream',
    'Content-Length':String(end-start+1), 'Content-Range':'bytes '+start+'-'+end+'/'+size,
    'Accept-Ranges':'bytes'
  }})
}

async function networkFirst(request, key) {
  const cache = await caches.open(name)
  try {
    const response = await fetch(request, {cache:'no-cache'})
    if (response.status === 200 && !response.redirected && response.type === 'basic') {
      // Preserve the original response even if quota is exhausted.
      try { await cache.put(key,response.clone()) } catch { /* Keep the last offline copy. */ }
    }
    if (response.status < 500) return response
  } catch { /* Use the last complete same-origin response below. */ }
  const cached = await cache.match(key)
  if (!cached) return new Response('Offline',{status:503})
  const range = request.headers.get('range')
  return range ? rangeResponse(cached,range) : cached
}

self.addEventListener('fetch', event => {
  const req = event.request
  if (req.method !== 'GET' || req.headers.has('authorization') || !req.url.startsWith(scope)) return
  const url = new URL(req.url)
  const path = url.pathname.slice(new URL(scope).pathname.length) || 'index.html'
  if (!core.includes(path)) return
  event.respondWith(networkFirst(req,scope+path))
})
