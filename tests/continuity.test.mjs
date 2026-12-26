import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,learn,restore,reviewQueue} from '../study.js'
import {allocations,heldBack,saveRun,studyKey,undoKey,previewChanges,replaceProgress,currentWriting,importWriting} from '../continuity.js'

const cards=['one','two','three','four','five','six','seven'].map(word=>({word}))
const friday=()=>new Date(2026,11,25,20)
function example(){
  const s=initial()
  for(const w of cards)learn(s,w,1,'read',friday())
  s.spread={start:'2026-12-28',days:3,words:cards.map(w=>w.word)}
  s.retests.one=Date.now()+600000
  saveRun(s,'main',{ids:['one','two'],title:'续学',unit:0,was:0,ms:600000,i:1,reviews:[],fuzzy:['one'],flip:false,xp:0})
  return s
}
test('balanced overdue slices roll forward, without touching the original schedule',()=>{
  const s=example(),before=JSON.stringify(s.cards)
  assert.deepEqual(allocations(7,3),[3,2,2])
  assert.deepEqual(allocations(2,5),[1,1,0,0,0])
  const queued=d=>reviewQueue(s.cards,cards,d).filter(w=>!heldBack(s,d).has(w.word)).length
  assert.equal(queued('2026-12-28'),3)
  assert.equal(queued('2026-12-29'),5)
  assert.equal(queued('2026-12-30'),7)
  assert.equal(JSON.stringify(s.cards),before)
  learn(s,cards[6],3,'write',new Date(2026,11,28,12))
  assert.equal(queued('2026-12-28'),4)
})
test('midnight uses local day boundaries and delayed tests clear only when due',()=>{
  const s=initial(),w=cards[0],a=new Date(2026,11,31,23,59),b=new Date(2027,0,1,0,1)
  s.retests.one=b.getTime()
  s.goal=1
  learn(s,w,1,'read',a)
  assert.equal(s.retests.one,b.getTime())
  learn(s,w,1,'listen',b)
  learn(s,w,1,'write',b)
  assert.equal(s.xp,60)
  assert.equal(s.retests.one,undefined)
  assert.deepEqual(s.history.map(x=>[x.day,x.mode,x.due]),[
    ['2026-12-31','read','2027-01-01'],['2027-01-01','listen','2027-01-03'],['2027-01-01','write','2027-01-03']])
  assert.deepEqual(s.daily['2027-01-01'].newWords,[])
})
test('normal session survives short sessions; v3 roundtrip rejects malformed queue and history',()=>{
  const s=example()
  saveRun(s,'short',{...s.runs.main,ms:123456})
  assert.deepEqual(restore(JSON.parse(JSON.stringify(s))),s)
  saveRun(s,'short',null)
  assert.equal(s.lastRun,'main')
  for(const patch of [{spread:{...s.spread,days:0}},{runs:{main:{...s.runs.main,ids:[]}}},
    {history:[{...s.history[0],mode:'fake'}]},{history:[null]},{retests:{word:-1}},{lastRun:'missing'}]){
    assert.throws(()=>restore({...s,...patch}))
  }
})
test('only v3 records have answer history; old backup metadata is never executed or copied',()=>{
  const v2={...example(),version:2,apiKey:'exclude'}
  const copy=restore(v2)
  assert.equal(copy.version,3)
  assert.deepEqual(copy.cards,v2.cards)
  assert.equal(copy.history.length,0)
  assert.equal(copy.apiKey,undefined)
  assert.deepEqual(importWriting({draft1:'text',key:'ignore'},{}),{draft1:'text'})
  assert.throws(()=>importWriting({draft1:3},{}))
})
test('preview is read-only and counts additions, differences and deletions',()=>{
  const s=example(),raw=JSON.stringify(s),n=JSON.parse(raw)
  delete n.cards.two
  n.cards.one.rating=3
  n.bookmarks.push('three')
  assert.deepEqual(previewChanges(s,n),{added:1,removed:1,conflicts:1,overwritten:2})
  assert.equal(JSON.stringify(s),raw)
})
function mock(fail){
  const map=new Map([[studyKey,JSON.stringify(example())],[undoKey,'prior'],['ain.coach.draft1','original'],['ain.coach.private','secret']])
  let armed=true
  return {map,getItem:k=>map.get(k)??null,removeItem:k=>map.delete(k),setItem:(k,v)=>{
    if(armed&&fail===k){armed=false;throw Error('quota')}
    map.set(k,v)
  }}
}
test('failed restore or undo leaves every key unchanged, even after writing drafts',()=>{
  for(const undo of [true,false])for(const key of [studyKey,'ain.coach.draft2',...(undo?[]:[undoKey])]){
    const st=mock(key),prior=new Map(st.map)
    const s={...example(),writing:currentWriting(st)}
    const n={...initial(),writing:{...s.writing,draft1:'new',draft2:'second'}}
    assert.throws(()=>replaceProgress(st,s,n,undo),/quota/)
    assert.deepEqual(st.map,prior)
  }
})
test('committed restore and undo preserve unrelated keys and restore earlier drafts',()=>{
  const st=mock()
  const a={...JSON.parse(st.getItem(studyKey)),writing:currentWriting(st)}
  const b={...initial(),writing:{...a.writing,draft1:'new'}}
  replaceProgress(st,a,b)
  assert.equal(st.getItem('ain.coach.draft1'),'new')
  assert.equal(st.getItem(undoKey).includes('secret'),false)
  replaceProgress(st,b,JSON.parse(st.getItem(undoKey)),true)
  assert.equal(st.getItem(undoKey),null)
  assert.equal(st.getItem('ain.coach.private'),'secret')
  assert.deepEqual({...JSON.parse(st.getItem(studyKey)),writing:currentWriting(st)},a)
})

test('v1 historical mastery survives a later miss and duplicate credits cannot earn a bonus',()=>{
  const s=example()
  const before=s.cards.one.due
  s.cards.one.rating=1
  delete s.cards.one.mastered
  s.daily['2026-12-25'].list.push('ONE')
  assert.throws(()=>restore(s))
  const migrated=restore({...s,version:1})
  assert.equal(migrated.daily['2026-12-25'].list.length,7)
  assert.equal(migrated.cards.one.mastered,true)
  assert.equal(migrated.cards.one.rating,3)
  assert.equal(migrated.cards.one.due,before)
})
test('preview ignores serialization order and importing the same study file has no conflicts',()=>{
  const s=example()
  assert.deepEqual(previewChanges(s,restore(s)),{added:0,removed:0,overwritten:0,conflicts:0})
})
