import test from 'node:test'
import assert from 'node:assert/strict'
import {restore,initial} from '../study.js'
import {freshTrail,retryPositions,challengeResult} from '../trail.js'
import {stageChapters,stageDeck,stageScore} from '../stages.js'
import {stageQuestion} from '../stageQuestions.js'
import {words} from '../words.js'

test('older progress remains intact and an unfinished challenge can be restored only with valid IDs',()=>{
  const s=initial()
  delete s.trail
  assert.deepEqual(restore(s).trail,freshTrail())
  s.trail=freshTrail()
  s.trail.run={chapter:1,level:1,kind:'challenge',ids:['habitat','sustain'],i:1,total:2,
    misses:['habitat'],typed:'su',answer:null,deadline:0}
  assert.deepEqual(restore(s).trail,s.trail)
  s.trail.run.ids[0]='__proto__'
  assert.throws(()=>restore(s))
})

test('retry and restore retain the original question seed in all four stages',()=>{
  for(const chapter of stageChapters(words).filter(c=>c.number%5===1)){
    const s=initial(), key=chapter.number+'-1'
    const deck=stageDeck(chapter,1,s,15)
    const ids=deck.map(w=>w.word.toLowerCase())
    const missed=[1,4,7,11,13]
    const original={chapter:chapter.number,level:1,kind:'challenge',ids,total:15,
      misses:missed.map(i=>ids[i]),typed:'',deadline:0,answer:null,i:0}
    const prior=challengeResult(original,null,stageScore(10,15))
    s.trail.results[key]=prior
    s.trail.run={...original,ids:original.misses,positions:retryPositions(original),misses:[],typed:'ab'}
    const saved=restore(JSON.parse(JSON.stringify(s)))
    const r=saved.trail.run
    assert.deepEqual(r.positions,missed)
    assert.equal(r.typed,'ab')
    for(const [i,k] of r.ids.entries()){
      const w=deck.find(v=>v.word.toLowerCase()===k)
      assert.deepEqual(stageQuestion(chapter.stage,w,r.positions[i],words),
                       stageQuestion(chapter.stage,w,ids.indexOf(k),words))
    }
    r.misses=[r.ids[2]]
    assert.deepEqual(retryPositions(r),[7])
    const result=challengeResult(r,prior,stageScore(14,15))
    assert.equal(result.attempts,1)
    assert.equal(result.passed,true)
    assert.equal(result.stars,2)
    saved.trail.results[key]=result
    assert.equal(stageDeck(chapter,1,saved,15)[0],chapter.levels[0][15])
    assert.equal(challengeResult(original,result,stageScore(10,15)).attempts,2)
  }
})

test('full-length retries, legacy partial saves and optional practice survive backup validation',()=>{
  const s=initial()
  const r=s.trail.run={chapter:1,level:1,kind:'challenge',ids:['habitat','sustain'],i:0,total:2,
    misses:[],typed:'',answer:null,deadline:0,positions:[0,1]}
  const prior={passed:false,stars:0,percent:0,attempts:1,misses:r.ids}
  assert.equal(challengeResult(restore(s).trail.run,prior,stageScore(2,2)).attempts,1)
  for(const invalid of [[0],[1,1],[-1,0],[0,2],[1,0],[0,0.5],null]){
    r.positions=invalid
    assert.throws(()=>restore(s))
  }
  delete r.positions
  r.total=15
  const old=restore(s).trail.run
  assert.deepEqual(old,r)
  assert.equal(challengeResult(old,prior,stageScore(15,15)).attempts,1)
  r.kind='supplement'
  r.positions=[1,10]
  assert.deepEqual(restore(s).trail.run,r)
})
