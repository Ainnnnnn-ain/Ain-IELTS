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

test('all 22 scenes offer one reversible sense per group with three distinct same-POS distractors', () => {
  const pos = new Map(SYNONYM_CLUSTERS.flatMap(c => c.items.map(item => [item.w, item.pos])))
  for (const term of ['weekly', 'monthly', 'daily']) pos.set(term, 'adv.')
  for (const term of ['compete', 'stabilise']) pos.set(term, 'v.')
  const all = new Set(), meanings = new Set()
  for (const scene of ZHENJING_SCENES) {
    const writing = buildSynonymDrills('upgrade', words, scene.id)
    const reading = buildSynonymDrills('reading', words, scene.id)
    assert.ok(writing.length > 0)
    assert.ok(reading.length > writing.length)
    for (const q of [...writing, ...reading]) {
      assert.equal(q.scene.id, scene.id, q.id)
      assert.equal(q.options.length, 4, q.id)
      assert.equal(new Set(q.options.map(x => x.trim().toLowerCase())).size, 4, q.id)
      assert.ok(q.options.includes(q.answer), q.id)
      const before = [q.clusterTitle, q.prompt, q.context, q.hint].join(' ').toLowerCase()
      assert.doesNotMatch(before, /common basic expression|undefined|null/)
      for (const option of q.options) {
        assert.ok(option.trim() && !before.includes(option.toLowerCase()), q.id + ' leaks ' + option)
      }
      if (q.id.startsWith('dk-')) {
        assert.equal(q.wordObj.example, q.context)
        assert.deepEqual(q.options.filter(x => q.wordObj.syn.includes(x)), [q.answer], q.id)
      }
    }
    for (const q of writing) {
      const id = q.id.slice(3)
      assert.ok(!all.has(id))
      all.add(id)
      const source = SYNONYM_CLUSTERS.find(c => c.id === id)
      const target = source.items.find(i => i.w === q.answer)
      assert.equal(source.scene, scene.id)
      assert.equal(q.context.split('___').length, 2)
      const reverse = reading.find(other => other.id === 'rd-' + id)
      assert.equal(reverse.context, q.context.replace('___', q.answer))
      assert.ok(q.prompt.includes(reverse.answer))
      assert.ok(q.explanation.includes(reverse.context))
      assert.equal(q.wordObj, reverse.wordObj)
      assert.equal(q.wordObj, words.find(w => w.word === q.answer && w.pos === target.pos) || null)
      assert.ok(!meanings.has(reverse.answer), id)
      meanings.add(reverse.answer)
      for (const option of q.options) {
        assert.equal(pos.get(option), target.pos, id + ' ' + option)
        if (option !== q.answer) {
          assert.ok(!q.wordObj?.syn.includes(option), id)
          assert.ok(!words.find(w => w.word === option)?.syn.includes(q.answer), id)
        }
      }
    }
  }
  assert.equal(all.size, SYNONYM_CLUSTERS.length)
})

test('thematic neighbours, mismatched senses and imported homographs do not stand in for the answer', () => {
  const reading = buildSynonymDrills('reading')
  assert.match(reading.find(q => q.id === 'rd-c04-1').answer, /path around/)
  assert.match(reading.find(q => q.id === 'rd-c01-4').answer, /short supply/)
  const target = (name, deck) => buildSynonymDrills('upgrade', deck).find(q => q.answer === name).wordObj
  assert.equal(target('dispute', words), null)
  assert.equal(target('jeopardise', words), null)
  const card = target('orbit', words)
  assert.equal(card.word, 'orbit')
  const changed = words.map(w => w === card ? {...w, zh: '自定义释义'} : w)
  assert.equal(target('orbit', changed), null)
  assert.equal(target('orbit', words), card)
})
