import {constants} from 'node:fs'
import {readFile,lstat, mkdir, mkdtemp, open, readdir, rename, rm, writeFile} from 'node:fs/promises'
import {extname, join} from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'

const root = fileURLToPath(new URL('./', import.meta.url))
export const assets = [
  'index.html', 'app.js', 'study.js', 'calendar.js', 'trail.js', 'stages.js', 'stageQuestions.js', 'journey.js', 'rag.js', 'corpora.js', 'journey.css', 'reminders.js', 'continuity.js', 'insights.js', 'insights.css', 'focus.css', 'plan.js', 'plan.css', 'words.js', 'art.js', 'zhenjing.js', 'zhenjing.css', 'audio.js', 'coach.js', 'wordLab.js', 'speakingFeedback.js', 'speech.css',
  'style.css', 'coach.css', 'valley.svg', 'icon.svg', 'icon-192.png', 'icon-512.png',
  'voice-gb.mp3', 'voice-us.mp3', 'manifest.webmanifest', 'sw.js'
]
const registry=JSON.parse(await readFile(join(root,'materials/index.json'),'utf8'))
const corpora=['synonyms_corpus.json','collocations_templates.json','band_descriptors.json']
if(!corpora.every(name=>registry.some(m=>m.name===name&&m.kind==='corpus')))throw Error('缺少语料索引')
const books = new Set(['.csv', '.txt', '.json'])
const lessons = new Set(['.pdf', '.ppt', '.pptx', '.doc', '.docx', '.xls', '.xlsx', '.epub',
  '.jpg', '.jpeg', '.png', '.webp', '.mp3', '.wav', '.m4a', '.mp4', '.webm'])

function allowed(name) {
  const ext = extname(name).toLowerCase()
  return (books.has(ext) || lessons.has(ext)) &&
    name.toLowerCase() !== 'index.json' && !/^[.\s~]|[\\/:*?"<>|\x00-\x1f\x7f]/u.test(name)
}

async function materialDir() {
  const dir = join(root, 'materials')
  const info = await lstat(dir).catch(e => { if (e.code !== 'ENOENT') throw e })
  return info?.isDirectory() ? dir : null
}

export async function listMaterials() {
  const dir = await materialDir()
  if (!dir) return []
  const files = await readdir(dir, {withFileTypes:true})
  return files.filter(f => f.isFile() && allowed(f.name) && !corpora.includes(f.name))
    .map(f => ({name:f.name, book:books.has(extname(f.name).toLowerCase())}))
    .sort((a,b) => a.name.localeCompare(b.name, 'zh-CN', {numeric:true}))
}

export async function readAsset(path) {
  if (path === 'materials/index.json') return Buffer.from(JSON.stringify([...registry,...await listMaterials()], null, 2)+'\n')
  if (!assets.includes(path)) {
    if (!path.startsWith('materials/') || !allowed(path.slice(10)) || !await materialDir()) return null
  }
  const file = await open(join(root, path), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
  try {
    const stat = await file.stat()
    if (!stat.isFile() || stat.nlink !== 1) return null
    return await file.readFile()
  } finally { await file.close() }
}

export async function build() {
  const dist = join(root, 'dist')
  const staging = await mkdtemp(join(root, '.build-'))
  try {
    await mkdir(join(staging, 'materials'))
    const digest = createHash('sha256')
    const materials = await listMaterials()
    const paths = [...assets.filter(a => a !== 'sw.js'), 'materials/index.json',
      ...corpora.map(name=>'materials/'+name), ...materials.map(m => 'materials/'+m.name)]
    for (const path of paths) {
      const bytes = await readAsset(path)
      if (!bytes) throw Error('无法读取应用资源 '+path)
      digest.update(path).update(bytes)
      await writeFile(join(staging, path), bytes)
    }
    const version = digest.digest('hex').slice(0,20)
    const sw = (await readAsset('sw.js')).toString().replace("const revision = 'source'", "const revision = '"+version+"'")
    await writeFile(join(staging,'sw.js'), sw)
    const old = await lstat(dist).catch(e => { if (e.code !== 'ENOENT') throw e })
    if (old && !old.isDirectory()) throw Error('dist 必须为普通目录')
    if (old) await rm(dist, {recursive:true})
    await rename(staging, dist)
    console.log('已构建到 dist/，学习材料 '+materials.length+' 份。')
  } finally { await rm(staging, {recursive:true, force:true}) }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await build()
