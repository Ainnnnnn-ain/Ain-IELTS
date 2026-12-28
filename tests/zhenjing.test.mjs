import test from 'node:test'
import assert from 'node:assert/strict'
import {words} from '../words.js'
import {
  ZHENJING_SCENES,
  SYNONYM_CLUSTERS,
  sceneForWord,
  sceneSummary,
  richSynonymsFor,
  wordPreviewData,
  buildSynonymDrills
} from '../zhenjing.js'

test('Liu Hongbo 22 IELTS scenes partition all 3,080 words with zero empty chapters', () => {
  assert.equal(ZHENJING_SCENES.length, 22)
  const summary = sceneSummary(words)
  assert.equal(summary.length, 22)
  let total = 0
  for (const sc of summary) {
    assert.ok(sc.count > 0, `${sc.code} ${sc.title} should not be empty`)
    total += sc.count
  }
  assert.equal(total, words.length)
  assert.equal(sceneForWord({word: 'galaxy', zh: 'n. 星系', topic: '科技与传媒'}, words).title, '太空探索')
  assert.equal(sceneForWord({word: 'shrub', zh: 'n. 灌木', topic: '自然与农业'}, words).title, '植物研究')
  assert.equal(sceneForWord({word: 'fabric', zh: 'n. 织物', topic: '工业与材料'}, words).title, '时尚潮流')
})

test('curated synonym clusters have zero duplicate items across clusters and enrich flashcards cleanly', () => {
  assert.ok(SYNONYM_CLUSTERS.length >= 45)
  const scenesCovered = new Set(SYNONYM_CLUSTERS.map(c => c.scene))
  assert.equal(scenesCovered.size, 22)
  const allClusterWords = SYNONYM_CLUSTERS.flatMap(c => c.items.map(it => it.w.toLowerCase()))
  assert.equal(new Set(allClusterWords).size, allClusterWords.length, 'no duplicate words across curated clusters')
  let multiCount = 0
  for (const w of words) {
    const rich = richSynonymsFor(w, words)
    assert.ok(rich.length >= w.syn.length, w.word)
    if (rich.length >= 2) multiCount++
    const seen = new Set()
    for (const item of rich) {
      assert.notEqual(item.key, w.word.toLowerCase(), `${w.word} self-synonym`)
      assert.ok(!seen.has(item.key), `${w.word} duplicate ${item.key}`)
      seen.add(item.key)
      assert.ok(item.zh && item.role)
    }
    // Preserve exact original syn indices for existing bookmarking & jump links
    w.syn.forEach((raw, idx) => {
      assert.equal(rich[idx].term, raw.trim())
      assert.equal(rich[idx].synIndex, idx)
    })
  }
  assert.ok(multiCount >= 900, `expected >=900 multi-synonym cards, got ${multiCount}`)
  const preview = wordPreviewData('mitigate', words)
  assert.ok(preview && preview.zh && preview.syns.length > 0)
})

test('all 3,080 words have zero UK/US duplicate cards, zero repeated examples, cn, or hooks', () => {
  const byLower = new Set(words.map(w => w.word.trim().toLowerCase()))
  assert.equal(byLower.size, 3080)
  for (const [uk, us] of [['enrol','enroll'],['fibre','fiber'],['sceptical','skeptical'],['favourable','favorable'],['facilities','facility']]) {
    assert.ok(byLower.has(uk), `canonical ${uk} present`)
    assert.ok(!byLower.has(us), `duplicate ${us} removed`)
  }
  assert.equal(new Set(words.map(w => w.example)).size, 3080, 'unique examples')
  assert.equal(new Set(words.map(w => w.cn)).size, 3080, 'unique cn translations')
  assert.equal(new Set(words.map(w => w.hook)).size, 3080, 'unique memory hooks')
})

test('synonym drills build valid 4-option reading replacement and writing upgrade questions', () => {
  for (const mode of ['reading', 'upgrade']) {
    const list = buildSynonymDrills(mode, words, 0)
    assert.ok(list.length >= 25, `${mode} drill count ${list.length}`)
    for (const q of list) {
      assert.equal(q.options.length, 4, q.id)
      assert.ok(q.options.includes(q.answer), q.id)
      assert.equal(new Set(q.options.map(x => x.toLowerCase())).size, 4, q.id)
    }
  }
})
