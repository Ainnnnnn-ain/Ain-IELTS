import {createServer} from 'node:http'
import {extname} from 'node:path'
import {readAsset} from './build.mjs'

const types = {
  '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.js':'text/javascript; charset=utf-8', '.webmanifest':'application/manifest+json',
  '.svg':'image/svg+xml', '.png':'image/png', '.mp3':'audio/mpeg',
  '.txt':'text/plain; charset=utf-8', '.csv':'text/csv; charset=utf-8', '.json':'application/json'
}

const server = createServer(async (req,res) => {
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('Cache-Control','no-cache')
  res.setHeader('Cross-Origin-Resource-Policy','same-origin')
  const fail = status => { res.writeHead(status); res.end() }
  if (!['GET','HEAD'].includes(req.method)) {
    res.setHeader('Allow','GET, HEAD')
    return fail(405)
  }
  try {
    const path = decodeURIComponent(req.url.split('?')[0]).replace(/^\//,'') || 'index.html'
    let bytes = await readAsset(path)
    if (!bytes) return fail(404)
    res.setHeader('Content-Type', types[extname(path).toLowerCase()] || 'application/octet-stream')
    if (path.startsWith('materials/') && path !== 'materials/index.json' && !/^materials\/(band_descriptors|synonyms_corpus|collocations_templates)\.json$/.test(path)) {
      const name = encodeURIComponent(path.slice(10)).replace(/['()*]/g, c => '%'+c.charCodeAt(0).toString(16))
      res.setHeader('Content-Disposition', "attachment; filename*=UTF-8''"+name)
    }
    const size = bytes.length
    res.setHeader('Accept-Ranges','bytes')
    let status = 200
    if (req.headers.range) {
      const match = /^bytes=(\d*)-(\d*)$/i.exec(req.headers.range)
      const start = match?.[1] ? Number(match[1]) : Math.max(0, size-Number(match?.[2]))
      const end = match?.[1] && match[2] ? Math.min(size-1,Number(match[2])) : size-1
      if (!match || start>end || !size) {
        res.setHeader('Content-Range','bytes */'+size)
        return fail(416)
      }
      res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size)
      status=206
      bytes=bytes.subarray(start,end+1)
    }
    res.setHeader('Content-Length',bytes.length)
    res.writeHead(status)
    res.end(req.method==='HEAD' ? undefined : bytes)
  } catch (error) {
    fail(error instanceof URIError ? 400 : 404)
  }
})
server.listen(Number(process.env.PORT || 4173),'127.0.0.1',()=>{
  console.log('Ain IELTS http://127.0.0.1:'+server.address().port)
})
