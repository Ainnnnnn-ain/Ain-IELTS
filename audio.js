import { words } from './words.js'

// Each file has two independent MP3 segments per card (word, then example).
// Byte boundaries avoid seeking errors and decoding an entire book into PCM.
const voiceFiles = { GB: 'voice-gb.mp3', US: 'voice-us.mp3' }
const voiceEdges = {"GB": [0, 5172, 28055, 33227, 56737, 61439, 79463, 83381, 105951, 111123, 135887, 140432, 163315, 167703, 184944, 189332, 215350, 222246, 250301, 254846, 281491, 287133, 312524, 318480, 338855, 345281, 368948, 373336, 398727, 403115, 423960, 429445, 448096, 452641, 476621, 482577, 511416, 515648, 537434, 542136, 566900, 572699, 594642, 599187, 619876, 624891, 646207, 651692, 673478, 677553, 700436, 705138, 728805, 734447, 759838, 763913, 789147, 795103, 820807, 826292, 847137, 852936, 879424, 883656, 908420, 914062, 942901, 945879, 966724, 971583, 996974, 1002930, 1036628, 1040389, 1064683, 1069228, 1091641, 1098380, 1120793, 1127219, 1155431, 1159349, 1179724, 1185053, 1210444, 1216400, 1239596, 1243984, 1262792, 1267180, 1288182, 1293197, 1318431, 1323290, 1342411, 1346172, 1366547, 1372189, 1395385, 1400870, 1429082, 1434254, 1457450, 1462622, 1486759, 1491931, 1514030, 1519672, 1542868, 1548510, 1571236, 1576878, 1599918, 1604777, 1626406, 1632832, 1660574, 1665903, 1684241, 1688629, 1710885, 1714490, 1740978, 1746307, 1775303, 1779535, 1799440, 1804769, 1828592, 1835802, 1868089, 1873731, 1896927, 1902726, 1927020, 1932976, 1958680, 1963852, 1990653, 1995355, 2021843, 2027015, 2056481, 2061653, 2090492, 2096291, 2119174, 2124189, 2151147, 2157259, 2187352, 2192211, 2215721, 2221677, 2248635, 2256315, 2287662, 2292991, 2318225, 2323240, 2348631], "US": [0, 5172, 28055, 33540, 56893, 61438, 79932, 84164, 107360, 112689, 137296, 141841, 164724, 169112, 186980, 191682, 217700, 224283, 252025, 257040, 283841, 289483, 314874, 320516, 341205, 347631, 371141, 375686, 401077, 405465, 426467, 431639, 450447, 454679, 478502, 484301, 513610, 517842, 540255, 545114, 569721, 575206, 596992, 601851, 622853, 627868, 649497, 654982, 676454, 680999, 704039, 708898, 732721, 738206, 763910, 768142, 794160, 800272, 825820, 831305, 852621, 858577, 885535, 889923, 915000, 920642, 950265, 953399, 974244, 979416, 1005434, 1011233, 1044147, 1048222, 1072516, 1077218, 1100101, 1106997, 1129723, 1136306, 1164831, 1168906, 1189438, 1194453, 1219844, 1225643, 1249466, 1253854, 1272975, 1277677, 1299149, 1304321, 1329869, 1334884, 1354005, 1358237, 1379239, 1384881, 1407921, 1413563, 1442245, 1447574, 1472024, 1477196, 1501176, 1506505, 1527977, 1533306, 1556659, 1562301, 1585654, 1591610, 1615277, 1620136, 1641608, 1648347, 1676716, 1682045, 1701480, 1705868, 1728124, 1732042, 1758843, 1764328, 1793324, 1797556, 1817775, 1822790, 1846927, 1854450, 1887991, 1893633, 1916829, 1922628, 1947705, 1953661, 1978895, 1984224, 2011182, 2015884, 2042372, 2047857, 2077950, 2082965, 2112588, 2118387, 2140643, 2145502, 2172460, 2178259, 2207411, 2211956, 2235466, 2241578, 2268223, 2275903, 2307563, 2312892, 2337969, 2342984, 2368375]}
const voiceIndex = new Map(words.flatMap(({word, example}, i) =>
  [[word.toLowerCase(), i * 2], [example.toLowerCase(), i * 2 + 1]]))
const voiceCache = new Map()
let voiceContext, voiceRequest

async function clipBytes(accent, n) {
  const url = voiceFiles[accent]
  const a = voiceEdges[accent][n], b = voiceEdges[accent][n+1]
  if (url.startsWith('data:')) {
    // Decode only the requested region of an embedded offline edition.
    const base = url.indexOf(',') + 1
    const raw = atob(url.slice(base + Math.floor(a/3)*4, base + Math.ceil(b/3)*4))
    return Uint8Array.from(raw.slice(a%3, a%3 + b-a), c => c.charCodeAt(0)).buffer
  }
  if (!voiceCache.has(accent)) {
    const load = fetch(url).then(async response => {
      if (!response.ok) throw Error('语音包加载失败')
      const bytes = await response.arrayBuffer()
      if (bytes.byteLength !== voiceEdges[accent][160]) throw Error('语音包不完整，请刷新后再试')
      return bytes
    }).catch(error => { voiceCache.delete(accent); throw error })
    voiceCache.set(accent, load)
  }
  return (await voiceCache.get(accent)).slice(a, b)
}

// Overlap aligned stretches of speech so slowing a clip does not lower its pitch.
function slowVoice(ctx, input, rate) {
  const hz = input.sampleRate, src = input.getChannelData(0)
  const out = ctx.createBuffer(1, Math.round(src.length / rate), hz)
  const dst = out.getChannelData(0)
  const hop = Math.round(hz * .025), fade = Math.round(hz * .014), search = Math.round(hz * .009)
  dst.set(src.subarray(0, hop + fade))
  for (let i = hop; i < dst.length; i += hop) {
    const ideal = Math.round(i * rate)
    let best = ideal, score = -Infinity
    const span = Math.min(fade, dst.length-i, src.length-ideal-search)
    if (span > 0) {
      for (let start = ideal-search; start <= ideal+search; start += 3) {
        let cross = 0, power = 1e-8
        for (let j = 0; j < span; j += 4) {
          const sample = src[start+j]
          cross += dst[i+j] * sample
          power += sample * sample
        }
        const match = cross / Math.sqrt(power)
        if (match > score) { score = match; best = start }
      }
    }
    const count = Math.min(hop+fade, dst.length-i, src.length-best)
    for (let j = 0; j < count; j++) {
      const t = Math.min(1,j/fade)
      dst[i+j] = dst[i+j]*(1-t) + src[best+j]*t
    }
  }
  return out
}

function selectVoice(synth, accent, allowOther) {
  const voices = synth?.getVoices?.() || []
  const lang = v => v.lang.toLowerCase().replace('_','-').replace('en-uk','en-gb')
  const matching = voices.filter(v => lang(v).startsWith('en-'+accent.toLowerCase()))
  return matching.find(v => v.localService) || matching[0] ||
    (allowOther && voices.find(v => /^en(-|$)/.test(lang(v))))
}

function playNative(req, synth, voice, text, accent, rate) {
  return new Promise(resolve => {
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'en-' + accent
    u.voice = voice
    u.rate = rate
    let started = false
    const timer = setTimeout(() => req.cancel(), 2200)
    req.cancel = () => {
      clearTimeout(timer)
      u.onstart = u.onerror = u.onend = null
      synth.cancel()
      resolve(false)
    }
    u.onstart = () => {
      started = true
      clearTimeout(timer)
      resolve(true)
    }
    u.onerror = u.onend = () => {
      clearTimeout(timer)
      if (voiceRequest === req && started) voiceRequest = null
      resolve(started)
    }
    try { synth.speak(u) } catch { req.cancel() }
  })
}

export function stopSound() {
  const prev = voiceRequest
  voiceRequest = null
  prev?.cancel?.()
}

export async function speak(text, accent = 'GB', rate = 1) {
  stopSound()
  text = String(text || '').trim()
  if (!text) throw Error('没有可朗读的内容')
  accent = accent.toUpperCase().endsWith('US') ? 'US' : 'GB'
  rate = Math.min(2, Math.max(.5, Number(rate) || 1))
  const req = voiceRequest = {}
  const index = voiceIndex.get(text.toLowerCase())
  try {
    const synth = globalThis.speechSynthesis
    let voice = selectVoice(synth, accent, index == null)
    if (!voice && index == null && synth && !synth.getVoices().length) {
      // Some browsers publish their voice list asynchronously after first use.
      await new Promise(resolve => setTimeout(resolve, 300))
      if (req !== voiceRequest) return false
      voice = selectVoice(synth, accent, true)
    }
    if (voice && globalThis.SpeechSynthesisUtterance) {
      if (await playNative(req, synth, voice, text, accent, rate)) return true
      if (req !== voiceRequest) return false
    }
    if (index == null) throw Error('此内容需要设备的英文语音，请安装英文语音包后重试')
    const AudioEngine = globalThis.AudioContext || globalThis.webkitAudioContext
    if (!AudioEngine) throw Error('当前浏览器不支持音频播放')
    if (!voiceContext || voiceContext.state === 'closed') voiceContext = new AudioEngine()
    const ctx = voiceContext
    const [clip] = await Promise.all([
      clipBytes(accent, index).then(bytes => ctx.decodeAudioData(bytes)),
      ctx.state === 'running' ? null : ctx.resume()
    ])
    if (req !== voiceRequest) return false
    const source = ctx.createBufferSource()
    source.buffer = rate < 1 ? slowVoice(ctx, clip, rate) : clip
    if (rate > 1) source.playbackRate.value = rate
    source.connect(ctx.destination)
    source.onended = () => {
      source.disconnect()
      if (req === voiceRequest) voiceRequest = null
    }
    req.cancel = () => { source.stop(); source.disconnect() }
    source.start()
    dispatchEvent(new CustomEvent('ainplay',{detail:{text,accent,rate}}))
    return true
  } catch (error) {
    if (req !== voiceRequest) return false
    voiceRequest = null
    throw error
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('keydown', e => { if (e.key === 'Escape') stopSound() })
  window.addEventListener('pagehide', stopSound)
  window.speechSynthesis?.getVoices?.()
}
