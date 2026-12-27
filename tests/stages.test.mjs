import {test} from 'node:test'
import assert from 'node:assert/strict'
import {words} from '../words.js'
import {stageChapters,stageDeck,stageScore,stageOpen,stageUnseen} from '../stages.js'

const chapters=stageChapters(words)
const ids=deck=>deck.map(w=>w.word.toLowerCase())
const round=(chapter,level,attempts,quantity)=>({
  trail:{mode:'challenge',quantity,results:{[chapter.number+'-'+level]:{attempts,misses:[]}}}
})

test('four stages, twenty chapters, eighty regular levels partition all 3,080 entries',()=>{
  assert.equal(chapters.length,20)
  const allLevels=[]
  for(const [i,chapter] of chapters.entries()){
    assert.equal(chapter.number,i+1)
    assert.equal(chapter.stage,Math.floor(i/5)+1)
    assert.ok(chapter.title.length>0)
    assert.equal(chapter.words.length,154)
    assert.deepEqual(chapter.levels.map(level=>level.length),[39,39,38,38])
    assert.deepEqual(ids(chapter.levels.flat()).sort(),ids(chapter.words).sort())
    allLevels.push(...chapter.levels.flat())
  }
  assert.equal(allLevels.length,3080)
  assert.equal(new Set(ids(allLevels)).size,3080)
  const source=new Set(words)
  assert.ok(allLevels.every(word=>source.has(word)))
  assert.equal(new Set(chapters.map(c=>c.title)).size,20)
})

test('difficulty paths are stable, topic-led and independent of the classic 120-level field',()=>{
  const source=words.map(w=>Object.freeze({...w,stage:0}))
  const other=stageChapters(Object.freeze(source))
  assert.deepEqual(other.map(c=>ids(c.words)),chapters.map(c=>ids(c.words)))
  for(const [n,key] of [[1,'accommodation'],[2,'lecture'],[3,'station'],[8,'habitat'],
    [12,'curriculum'],[15,'fluctuate'],[17,'hypothesis'],[19,'legislation'],[20,'distinction']]){
    assert.ok(ids(chapters[n-1].words.slice(0,12)).includes(key),key)
  }
})

test('every quantity rotates through all assigned words without duplicate or foreign questions',()=>{
  for(const chapter of chapters) for(const [i,level] of chapter.levels.entries()){
    for(const size of [15,25,40]){
      const seen=new Set()
      for(let j=0;j<Math.ceil(level.length/size);j++){
        const state=round(chapter,i+1,j,size)
        const deck=stageDeck(chapter,i+1,state)
        assert.equal(deck.length,size)
        assert.equal(new Set(ids(deck)).size,size)
        assert.ok(deck.every(w=>chapter.words.includes(w)))
        for(const w of deck) seen.add(w)
      }
      assert.ok(level.every(w=>seen.has(w)))
    }
  }
})

test('free review rotates from local answers without granting challenge attempts or access',()=>{
  const chapter=chapters[0]
  const s={trail:{mode:'free',results:{}},history:[]}
  const seen=new Set()
  for(let i=0;i<3;i++){
    const deck=stageDeck(chapter,1,s,15)
    for(const word of ids(deck)){
      s.history.push({word})
      seen.add(word)
    }
  }
  assert.equal(seen.size,chapter.levels[0].length)
  assert.deepEqual(s.trail.results,{})
  s.trail.mode='challenge'
  assert.equal(stageOpen(s.trail,1,2),false)
  assert.deepEqual(stageDeck(chapter,1,s,15),chapter.levels[0].slice(0,15))
})

test('Boss combines all chapter misses and fuzzy cards with rotating core words',()=>{
  const chapter=chapters[7], all=ids(chapter.words), other=ids(chapters[8].words)[0]
  const s=round(chapter,5,1,15)
  for(let i=1;i<=5;i++) s.trail.results['8-'+i]={misses:[all[20+i],other],attempts:1}
  s.trail.results['9-1']={misses:[all[92]]}
  s.errors={[all[27]]:3,[other]:2}
  s.cards={[all[28]]:{rating:2},[all[29]]:{rating:3},[other]:{rating:2}}
  const before=JSON.stringify(s)
  const boss=ids(stageDeck(chapter,5,s,15))
  assert.equal(JSON.stringify(s),before)
  assert.equal(new Set(boss).size,15)
  assert.ok([...all.slice(21,26),...all.slice(27,30)].every(key=>boss.includes(key)))
  assert.ok(!boss.includes(other) && !boss.includes(all[92]))
  assert.ok(boss.some(k=>all.slice(0,12).includes(k)))
  s.trail.results['8-5'].attempts++
  assert.notDeepEqual(ids(stageDeck(chapter,5,s)),boss)
})

test('Boss may exceed the setting but never duplicates cards, including a fully missed chapter',()=>{
  const chapter=chapters[0], all=ids(chapter.words)
  const s=round(chapter,5,0,15)
  const many=all.slice(30,70)
  s.trail.results['1-1']={misses:many}
  const boss=ids(stageDeck(chapter,5,s))
  assert.ok(boss.length>many.length && many.every(word=>boss.includes(word)))
  assert.ok(boss.some(key=>all.slice(0,12).includes(key)))
  assert.equal(new Set(boss).size,boss.length)
  s.trail.results['1-2']={misses:all}
  assert.deepEqual(new Set(ids(stageDeck(chapter,5,s))),new Set(all))
  for(const size of [15,25,40]){
    const first=stageDeck(chapter,5,round(chapter,5,0,size))
    const second=stageDeck(chapter,5,round(chapter,5,1,size))
    assert.equal(first.length,size)
    assert.equal(new Set(ids(first)).size,size)
    assert.ok(first.some(w=>!second.includes(w)))
  }
})

test('70, 85 and 95 percent thresholds are exact, including a stricter Boss pass',()=>{
  for(const [n,total,percent,stars] of [
    [0,0,0,0],[1,0,0,0],[-1,10,0,0],[11,10,0,0],[10,15,66,0],[14,20,70,1],
    [21,25,84,1],[17,20,85,2],[37,40,92,2],[19,20,95,3],[40,40,100,3],
    [69,99,69,0],[84,99,84,1],[94,99,94,2]
  ]){
    assert.deepEqual(stageScore(n,total),{percent,stars,passed:stars>=1})
    assert.deepEqual(stageScore(n,total,true),{percent,stars,passed:stars>=2})
  }
})

test('each successful challenge opens exactly the next gate, including every chapter Boss',()=>{
  const trail={mode:'challenge',results:{}}
  for(let n=0;n<100;n++){
    const chapter=Math.floor(n/5)+1,level=n%5+1,key=chapter+'-'+level
    assert.equal(stageOpen(trail,chapter,level),true)
    if(n<99){
      const next=()=>stageOpen(trail,Math.floor((n+1)/5)+1,(n+1)%5+1)
      assert.equal(next(),false)
      trail.results[key]=stageScore(level===5?84:69,100,level===5)
      assert.equal(next(),false)
    }
    trail.results[key]=stageScore(100,100,level===5)
  }
  delete trail.results['3-5']
  assert.equal(stageOpen(trail,20,5),false)
})

test('placement bypasses Stage 1 only, and free mode never bypasses index validation',()=>{
  const trail={mode:'challenge',skipped:true,results:{}}
  assert.equal(stageOpen(trail,6,1),true)
  assert.equal(stageOpen(trail,6,2),false)
  assert.equal(stageOpen(trail,7,1),false)
  trail.results['6-1']={passed:true}
  assert.equal(stageOpen(trail,6,2),true)
  trail.mode='free'
  assert.equal(stageOpen(trail,20,5),true)
  for(const [chapter,level] of [[0,1],[21,5],[1,0],[1,6],[5.2,3],[1,NaN]]){
    assert.equal(stageOpen(trail,chapter,level),false)
  }
})

test('Boss fills unused slots with unseen words, and optional batches can finish every chapter',()=>{
  for(const chapter of chapters) for(const size of [15,25,40]){
    const s=round(chapter,5,0,size)
    s.cards={}
    for(let level=1;level<=4;level++){
      for(const word of ids(stageDeck(chapter,level,s,size))) s.cards[word]={rating:1}
    }
    const left=stageUnseen(chapter,s)
    assert.equal(left.length,Math.max(0,chapter.words.length-size*4))
    const fuzzy=chapter.words[0].word
    s.cards[fuzzy].rating=2
    const boss=stageDeck(chapter,5,s,size)
    assert.ok(ids(boss).includes(fuzzy))
    assert.ok(boss.some(w=>w.word!==fuzzy&&chapter.words.slice(0,12).includes(w)))
    assert.equal(boss.filter(w=>left.includes(w)).length,
      Math.min(left.length,size-1-Math.ceil(size/4)))
    for(const word of ids(boss)) s.cards[word]={rating:1}
    let remaining=stageUnseen(chapter,s)
    while(remaining.length){
      const batch=remaining.slice(0,size)
      for(const word of ids(batch)){
        assert.equal(s.cards[word],undefined)
        s.cards[word]={rating:1}
      }
      const next=stageUnseen(chapter,s)
      assert.equal(next.length,remaining.length-batch.length)
      remaining=next
    }
    assert.equal(Object.keys(s.cards).length,chapter.words.length)
  }
})

test('previous exposure is counted even for history-only or unresolved cards',()=>{
  const chapter=chapters[0], [a,b,c]=ids(chapter.words)
  const s={history:[{word:a}],errors:{[b]:1},cards:{[c]:{rating:3}}}
  assert.deepEqual(stageUnseen(chapter,s),chapter.words.slice(3))
})
