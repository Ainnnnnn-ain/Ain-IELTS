import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {initial,restore,schedule} from '../study.js'
import {retryPositions} from '../trail.js'
import {stageQuestion,checkStageAnswer} from '../stageQuestions.js'
import {words} from '../words.js'

const old=['enroll','fiber','skeptical','favorable','facility']
const current=['enrol','fibre','sceptical','favourable','facilities']
const day='2026-12-20'
const card=schedule({},3,new Date(day+'T12:00:00'))

test('fold retired cards without losing history, requeues, due dates or personal words',()=>{
  const s=initial()
  s.xp=670
  s.history=old.map((word,at)=>({word,at,day,due:day,rating:3,mode:'read'}))
  s.cards=Object.fromEntries(old.map(k=>[k,card]))
  s.cards.fibre=schedule({},1,new Date('2026-12-19T12:00:00'))
  s.errors={fiber:1,fibre:3}
  s.retests={fiber:10,fibre:20}
  s.bookmarks=s.wrongDays[day]=[...old,'fibre']
  s.daily[day]={list:s.bookmarks,newWords:old,done:true}
  s.spread={days:2,start:day,words:s.bookmarks}
  s.runs.main={ids:[...old,'fiber'],i:2,at:30,title:'Review',unit:1,was:0,
    reviews:s.bookmarks,fuzzy:['facility'],flip:true,xp:10,ms:0}
  s.lastRun='main'
  const original=structuredClone(s)
  const r=restore(s)
  assert.deepEqual(s,original)
  assert.deepEqual(restore(r),r)
  assert.deepEqual(r.cards.fibre,{...card,mastered:true})
  assert.deepEqual(r.errors,{fibre:4})
  assert.deepEqual(r.retests,{fibre:10})
  assert.equal(r.xp,670)
  assert.deepEqual(r.history,s.history.map((e,i)=>({...e,word:current[i]})))
  for(const list of [r.bookmarks,r.wrongDays[day],r.daily[day].list,r.daily[day].newWords,
    r.spread.words,r.runs.main.reviews])assert.deepEqual(list,current)
  assert.equal(r.daily[day].done,true)
  assert.deepEqual(r.runs.main,{...s.runs.main,ids:[...current,'fibre'],reviews:current,fuzzy:['facilities']})
  s.books=[{name:'Personal',words:[{word:'Fiber',zh:'自定义义项'}]}]
  const custom=restore(s)
  assert.deepEqual(custom.cards.fiber,card)
  assert.equal(custom.runs.main.ids[1],'fiber')
  assert.deepEqual(custom.errors,s.errors)
  assert.deepEqual(custom.history[1],s.history[1])
  s.books=[]
  s.errors.fibre=Number.MAX_SAFE_INTEGER
  assert.throws(()=>restore(s))
})

test('challenge saves merge spelling pairs only after validation, retaining the active retry',()=>{
  const s=initial()
  const ids=['enroll','fiber','fibre','habitat']
  s.trail.results['1-1']={attempts:2,percent:50,stars:0,passed:false,misses:ids}
  const run=s.trail.run={chapter:1,level:1,kind:'challenge',ids,positions:[1,2,4,8],i:2,total:15,
    misses:['enroll','fiber'],typed:'fi',answer:null,deadline:123}
  const r=restore(s), t=r.trail
  assert.deepEqual(t.results['1-1'].misses,['enrol','fibre','habitat'])
  assert.deepEqual(t.run,{...run,i:1,ids:['enrol','fibre','habitat'],positions:[1,4,8],misses:['enrol']})
  assert.deepEqual(retryPositions(t.run),[1])
  assert.deepEqual(restore(r),r)
  delete run.positions
  run.total=ids.length
  assert.equal(restore(s).trail.run.total,3)
  for(const invalid of ['fiber','absent-word','constructor',['fibre'],null]){
    run.ids[2]=invalid
    assert.throws(()=>restore(s))
  }
  run.ids[2]='fibre'
  run.misses=['fibre']
  assert.throws(()=>restore(s))
})

test('dictation accepts spelling variants, not a change in grammatical number',()=>{
  current.forEach((k,i)=>{
    const q=stageQuestion(4,words.find(w=>w.word===k),0,words)
    assert.equal(checkStageAnswer(q,old[i]).correct,k!=='facilities')
  })
})

test('both offline indexes cover the current deck, old spellings and 80 original examples',()=>{
  const source=readFileSync(new URL('../audio.js',import.meta.url),'utf8')
  const extra=JSON.parse(source.match(/const extraVoiceWords = (\[[^\]]+\])/)[1]).join('|').split('|')
  const clips=[...words.slice(0,80).flatMap(w=>[w.word,w.example]),...extra].map(k=>k.toLowerCase())
  const known=new Set(clips)
  assert.equal(known.size,clips.length)
  for(const w of [...words.map(w=>w.word),...old])assert.ok(known.has(w.toLowerCase()),w)
  for(const accent of ['GB','US']){
    const bytes=readFileSync(new URL('../voice-'+accent.toLowerCase()+'.mp3',import.meta.url))
    const offsets=JSON.parse(source.match(new RegExp(accent+': (\\[[0-9,\\s]+\\])'))[1])
    assert.equal(offsets.length,clips.length+1)
    assert.equal(offsets[0],0)
    assert.equal(offsets.at(-1),bytes.length)
    clips.forEach((k,i)=>{
      const a=offsets[i],b=offsets[i+1]
      assert.ok(b>a+4&&bytes[a]===255&&(bytes[a+1]&224)===224,k)
    })
  }
})
