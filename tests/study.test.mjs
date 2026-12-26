import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,learn,id,day,streak,parseBook,restore,schedule,plan,optionsFor} from '../study.js'
import {words} from '../words.js'

test('80 distinct complete cards, 10 topics, cloze-ready sentences',()=>{
  assert.equal(words.length,80)
  assert.equal(new Set(words.map(id)).size,80)
  assert.equal(new Set(words.map(w=>w.topic)).size,10)
  for(const w of words){
    for(const key of ['word','zh','coll','skill','topic','cn','root','hook','example'])assert.ok(w[key])
    assert.equal(w.syn.length,2)
    assert.equal(w.example.match(new RegExp('\\b'+w.word+'\\b','gi'))?.length,1)
  }
})
test('SM-2 intervals, midnight and year boundary',()=>{
  const seed=new Date(2026,11,31,23,59)
  let a=schedule(undefined,3,seed)
  assert.equal(a.due,'2027-01-01')
  a=schedule(a,3);assert.equal(a.interval,6)
  a=schedule(a,3);assert.equal(a.interval,15)
  for(let j=0;j<5;j++)a=schedule(a,1)
  assert.equal(a.reps,0);assert.equal(a.ease,1.3);assert.equal(a.interval,1)
})
test('same-day replay preserves date, XP and preview',()=>{
  const s=initial(),w=words[0]
  learn(s,w,3)
  const p=plan(s.cards[id(w)],4)
  learn(s,w,4)
  assert.deepEqual(p,s.cards[id(w)]);assert.equal(s.xp,10)
  assert.equal(p.interval,1)
})
test('streak has one reward per day and breaks after a missed day',()=>{
  const s=initial()
  s.daily[day(-1)]={done:true,list:[]}
  assert.equal(streak(s),1)
  words.slice(0,8).forEach(w=>learn(s,w,3))
  learn(s,words[1],3)
  assert.equal(streak(s),2);assert.equal(s.xp,100)
  delete s.daily[day(-1)];assert.equal(streak(s),1)
})
test('a lapse cannot relock a completed stage, even after restore',()=>{
  const s=initial(),w=words[0]
  learn(s,w,3);learn(s,w,1)
  const saved=restore(s)
  assert.ok(saved.cards[id(w)].mastered);assert.equal(saved.errors[id(w)],1)
  learn(saved,w,2)
  assert.equal(saved.errors[id(w)],undefined)
  assert.deepEqual(saved.wrongDays[day()],[id(w)])
  assert.equal(saved.cards[id(w)].due,day(1))
})
test('unseen missed word remains pending until correct',()=>{
  const s=initial();learn(s,words[1],1)
  assert.ok(!s.cards[id(words[1])].mastered);assert.equal(s.xp,0)
})
test('zero duplicate answer labels in either matching game',()=>{
  const pool=['fast','speedy','quick','swift'].map(word=>({word,zh:'快',syn:['rapid']})).concat(words)
  for(const mode of ['syn','pair','listen'])assert.equal(optionsFor(pool,mode).length,81)
})
test('quoted CSV, UTF-8 BOM, escaped quote and newline',()=>{
  const [w]=parseBook('\uFEFFword,zh,example\r\ncoast,"海岸,沿海","a ""word""\nnext"','a.csv')
  assert.equal(w.zh,'海岸,沿海');assert.equal(w.example,'a "word"\nnext')
})
test('TXT, tab, phrase and JSON round trip',()=>{
  const a=parseBook('coast 海岸\nlake\t湖泊\nput off  延期\ncoast 海岸')
  assert.equal(a.length,3);assert.equal(a[2].word,'put off')
  assert.deepEqual(parseBook(JSON.stringify({words:a}),'a.json'),a)
})
test('malformed, empty and invalid inputs rejected',()=>{
  for(const x of ['','__proto__ 虚拟','constructor 构造'])assert.throws(()=>parseBook(x))
  assert.throws(()=>parseBook('"abc,text','bad.csv'))
  assert.throws(()=>restore({...initial(),goal:-1}))
})
test('imported backup uses explicit allowed fields only',()=>{
  const s=initial()
  s.books=[{name:'demo',words:parseBook('cabin 小屋')}]
  learn(s,s.books[0].words[0],2)
  assert.deepEqual(restore({...s,unexpected:'drop'}),s)
})
