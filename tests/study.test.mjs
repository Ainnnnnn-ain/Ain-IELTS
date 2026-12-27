import test from 'node:test'
import assert from 'node:assert/strict'
import {
  initial,learn,id,day,streak,parseBook,restore,schedule,plan,
  optionsFor,reviewQueue,requeue,updateGoal,safeWord
} from '../study.js'
import {words} from '../words.js'

const [remember,uncertain,miss] = [1,2,3]
const key = words.map(id)
const after = (date,offset) => new Date(date.getFullYear(),date.getMonth(),date.getDate()+offset,12)

test('unique complete vocabulary, cloze-ready examples and usable synonym links',()=>{
  assert.equal(words.length,3080)
  assert.equal(new Set(key).size,words.length)
  assert.ok(new Set(words.map(w=>w.topic)).size>=10)
  for (const w of words.slice(0,80)) assert.equal(w.syn.length,2,w.word)
  for (const w of words) {
    for (const field of ['word','zh','coll','skill','topic','cn','root','hook','example','pos']) {
      assert.ok(typeof w[field]==='string' && w[field].trim(),w.word+' missing '+field)
    }
    assert.ok(safeWord(w.word),w.word)
    assert.match(w.zh,/\p{Script=Han}/u,w.word)
    assert.match(w.cn,/\p{Script=Han}/u,w.word)
    assert.ok(['Reading','Writing','Listening','Speaking'].includes(w.skill),w.word+' skill')
    assert.ok(Array.isArray(w.syn) && w.syn.length>0,w.word+' missing synonym')
    const synonyms=new Set(w.syn.map(t=>t.trim().toLowerCase()))
    assert.equal(synonyms.size,w.syn.length,w.word+' duplicate synonyms')
    assert.ok(!synonyms.has(id(w)),w.word+' self-reference')
    for (const t of w.syn) assert.ok(safeWord(t),w.word+' invalid synonym '+t)
    assert.equal(w.example.match(new RegExp('\\b'+w.word+'\\b','gi'))?.length,1,w.word+' cloze')
  }
})

test('stage numbers start at zero, have no gaps and contain 18–40 cards',()=>{
  const counts=new Map()
  for(const w of words) {
    assert.ok(Number.isInteger(w.stage) && w.stage>=0,w.word)
    counts.set(w.stage,(counts.get(w.stage)||0)+1)
  }
  assert.deepEqual([...counts.keys()].sort((a,b)=>a-b),Array.from({length:counts.size},(_,i)=>i))
  for(const [stage,n] of counts) assert.ok(n>=18 && n<=40,'stage '+stage+' size '+n)
})

test('remembered cards follow 1, 2, 4, 7, 15, 30 days and then adapt to ease',()=>{
  let now=new Date(2026,11,31,23,59), card
  for (const interval of [1,2,4,7,15,30]) {
    card=schedule(card,remember,now)
    assert.equal(card.interval,interval)
    assert.equal(card.last,day(0,now))
    assert.equal(card.due,day(interval,now))
    if (interval===1) assert.equal(card.due,'2027-01-01')
    now=after(now,interval)
  }
  const easier=schedule(card,remember,now)
  const harder=schedule({...card,ease:1.4},remember,now)
  assert.ok(easier.interval>harder.interval && harder.interval>30)
  assert.equal(day(1,new Date(2028,1,28,23,59)),'2028-02-29')
  for(let j=0;j<8;j++) card=schedule(card,miss,now)
  assert.equal(card.reps,0)
  assert.equal(card.ease,1.3)
  assert.equal(card.interval,0)
  assert.equal(card.due,day(0,now))
  for(const n of [0,4,-1,1.5,null,'1']) assert.throws(()=>schedule(card,n,now))
})

test('same-day replay preserves the visible forecast, schedule, XP and first-study count',()=>{
  const s=initial(),w=words[0]
  learn(s,w,remember)
  const first={...s.cards[id(w)]}
  const p=plan(first,remember)
  learn(s,w,remember)
  assert.deepEqual(p,s.cards[id(w)])
  assert.deepEqual(p,first)
  assert.equal(s.xp,10)
  assert.equal(p.interval,1)
  assert.deepEqual(s.daily[day()].newWords,[id(w)])
  assert.deepEqual(s.daily[day()].list,[id(w)])
})

test('fuzzy cards return in the latter half once, missed cards reappear quickly even at the end',()=>{
  const session={arr:words.slice(0,10),i:0,fuzzy:new Set()}
  const first=session.arr[0]
  requeue(session,first,uncertain)
  const repeat=session.arr.lastIndexOf(first)
  assert.ok(repeat>=5 && repeat<session.arr.length)
  session.i=repeat
  requeue(session,first,uncertain)
  assert.equal(session.arr.length,11)
  requeue(session,first,remember)
  assert.equal(session.arr.length,11)
  session.i=2
  const wrong=session.arr[2]
  requeue(session,wrong,miss)
  assert.ok([3,4].includes(session.arr.lastIndexOf(wrong)))
  const tail={arr:[wrong],i:0,fuzzy:new Set()}
  requeue(tail,wrong,miss)
  assert.deepEqual(tail.arr,[wrong,wrong])
})

test('unseen fuzzy words are not mastered and take priority on the following day',()=>{
  const s=initial()
  learn(s,words[0],remember)
  learn(s,words[1],uncertain)
  learn(s,words[2],miss)
  assert.equal(s.cards[key[1]].due,day(1))
  assert.equal(s.cards[key[1]].mastered,false)
  assert.equal(s.cards[key[2]].mastered,false)
  assert.deepEqual(reviewQueue(s.cards,words).map(id),[key[2]])
  assert.deepEqual(reviewQueue(s.cards,words,day(1)).map(id),[key[2],key[1],key[0]])
  learn(s,words[1],remember)
  assert.equal(s.cards[key[1]].due,day(1))
  assert.ok(s.cards[key[1]].priority>0)
  assert.deepEqual(s.daily[day()].newWords,key.slice(0,3))
  assert.deepEqual(s.daily[day()].list,key.slice(0,2))
  assert.equal(s.xp,20)
})

test('within a priority class the oldest review comes first and future cards remain excluded',()=>{
  const cards=Object.fromEntries(key.slice(0,4).map((k,i)=>[k,{due:day([1,-1,-3,0][i]),priority:0}]))
  assert.deepEqual(reviewQueue(cards,words.slice(0,5)).map(id),[key[2],key[1],key[3]])
})

test('a lapse cannot relock a mastered word, even after restore',()=>{
  const s=initial(),w=words[0]
  learn(s,w,remember);learn(s,w,miss)
  const saved=restore(s)
  assert.ok(saved.cards[id(w)].mastered)
  assert.equal(saved.errors[id(w)],1)
  learn(saved,w,uncertain)
  assert.equal(saved.errors[id(w)],1)
  learn(saved,w,remember)
  assert.equal(saved.errors[id(w)],undefined)
  assert.deepEqual(saved.wrongDays[day()],[id(w)])
  assert.equal(saved.cards[id(w)].due,day(1))
  assert.equal(saved.xp,10)
})

test('mistakes remain pending until correct and do not award duplicate XP or new words',()=>{
  const s=initial(),w=words[1]
  learn(s,w,miss);learn(s,w,miss)
  assert.equal(s.cards[id(w)].mastered,false)
  assert.equal(s.xp,0)
  assert.equal(s.errors[id(w)],2)
  assert.deepEqual(s.daily[day()].newWords,[id(w)])
  assert.deepEqual(s.wrongDays[day()],[id(w)])
  learn(s,w,remember)
  assert.equal(s.xp,10)
  assert.equal(s.errors[id(w)],undefined)
  assert.deepEqual(s.daily[day()].list,[id(w)])
})

test('all presets, custom goals and 100-word check-in; daily and streak bonuses never repeat',()=>{
  const s=initial()
  for (const n of [1,20,30,50,80,37,100]) {
    updateGoal(s,n)
    assert.equal(s.goal,n)
  }
  for (const n of [0,101,-1,2.5,NaN,Infinity,'30']) {
    assert.throws(()=>updateGoal(s,n))
    assert.equal(s.goal,100)
    assert.throws(()=>restore({...s,goal:n}))
  }
  s.daily[day(-1)]={done:true,list:[],newWords:[]}
  assert.equal(streak(s),1)
  words.slice(0,99).forEach(w=>learn(s,w,remember))
  assert.equal(s.daily[day()].done,false)
  assert.equal(s.xp,990)
  learn(s,words[99],remember)
  learn(s,words[99],remember)
  assert.equal(streak(s),2)
  assert.equal(s.xp,1020)
  assert.equal(s.daily[day()].list.length,100)
  assert.deepEqual(restore(s),s)
  delete s.daily[day(-1)]
  assert.equal(streak(s),1)
})

test('goal reduction awards one check-in; a later increase does not erase it or pay twice',()=>{
  const s=initial()
  updateGoal(s,30)
  words.slice(0,20).forEach(w=>learn(s,w,remember))
  assert.equal(s.xp,200)
  updateGoal(s,20)
  assert.equal(s.xp,220)
  updateGoal(s,30)
  assert.ok(s.daily[day()].done)
  words.slice(20,30).forEach(w=>learn(s,w,remember))
  assert.equal(s.xp,320)
})

test('v1 ratings, streak, mistakes and chronological first-study dates survive an upgrade',()=>{
  const last='2026-12-31',due='2027-01-01'
  const legacy={
    version:1,books:[],theme:'dark',accent:'US',goal:8,xp:200,
    cards:Object.fromEntries(['coast','river','forest','bridge'].map((word,i)=>
      [word,{last,due,interval:1,reps:i?1:0,ease:2.5,rating:i+1}])),
    daily:{[last]:{list:['river','forest','bridge'],done:true},'2026-12-30':{list:['river'],done:false}},
    wrongDays:{[last]:['coast']},errors:{coast:1}
  }
  const s=restore(legacy)
  assert.equal(s.version,3)
  assert.equal(s.goal,8)
  assert.equal(s.xp,200)
  assert.equal(s.theme,'dark')
  assert.equal(s.accent,'US')
  assert.equal(s.plan,null)
  assert.deepEqual(s.bookmarks,[])
  assert.deepEqual(s.daily[last].newWords,['forest','bridge'])
  assert.equal(s.daily[last].done,true)
  assert.equal(s.cards.coast.rating,miss)
  assert.equal(s.cards.coast.mastered,false)
  assert.equal(s.cards.coast.due,due)
  for(const w of ['river','forest','bridge']) {
    assert.ok(s.cards[w].mastered)
    assert.equal(s.cards[w].rating,remember)
  }
  assert.deepEqual(restore(JSON.parse(JSON.stringify(s))),s)
  assert.equal(legacy.version,1)
  assert.equal(legacy.cards.coast.rating,1)
})

test('answer choices are unique by normalised meaning or synonym, including colliding real cards',()=>{
  const pool=['fast','speedy','quick','swift'].map(word=>({word,zh:'快',syn:['rapid']}))
  pool.push({word:'prompt',zh:' 快 ',syn:['RAPID']},{word:'blank',zh:'无近义词',syn:[]})
  assert.equal(optionsFor(pool,'syn').length,1)
  for(const mode of ['pair','listen'])assert.equal(optionsFor(pool,mode).length,2)
  for(const mode of ['syn','pair','listen']) {
    const label=w=>(mode==='syn'?w.syn[0]:w.zh).trim().toLowerCase()
    const all=pool.concat(words)
    const expected=new Set(all.filter(w=>mode!=='syn'||w.syn.length).map(label))
    const options=optionsFor(all,mode)
    assert.equal(options.length,expected.size)
    assert.deepEqual(new Set(options.map(label)),expected)
  }
})

test('quoted CSV, UTF-8 BOM, escaped quote and newline',()=>{
  const [w]=parseBook('\uFEFFword,zh,example\r\ncoast,"海岸,沿海","a ""word""\nnext"','a.csv')
  assert.equal(w.zh,'海岸,沿海')
  assert.equal(w.example,'a "word"\nnext')
})

test('TXT, tab, phrase and JSON round trip',()=>{
  const a=parseBook('coast 海岸\nlake\t湖泊\nput off  延期\ncoast 海岸')
  assert.equal(a.length,3)
  assert.equal(a[2].word,'put off')
  assert.deepEqual(parseBook(JSON.stringify({words:a}),'a.json'),a)
})

test('malformed and unsafe imports are rejected before overwriting progress',()=>{
  for(const x of ['','__proto__ 虚拟','constructor 构造'])assert.throws(()=>parseBook(x))
  assert.throws(()=>parseBook('"abc,text','bad.csv'))
  assert.throws(()=>restore({...initial(),goal:-1}))
  assert.throws(()=>restore({...initial(),plan:{score:9.5,examDate:'2027-01-01',stage:'基础积累'}}))
  for (const invalid of [{rating:4},{due:'2027-02-29'},{last:'2026-13-01'},{interval:-1},{reps:1.2}]) {
    assert.throws(()=>restore({...initial(),cards:{demo:{...schedule({},1),...invalid}}}))
  }
  assert.throws(()=>restore({...initial(),errors:{demo:-1}}))
  assert.throws(()=>restore({...initial(),wrongDays:{'2026-02-30':['demo']}}))
})

test('v2 import retains learning settings and only permitted fields',()=>{
  const s=initial()
  s.plan={score:7.5,stage:'专项强化',examDate:'2028-03-01',startDate:'2028-01-01'}
  s.books=[{name:'demo',words:parseBook('cabin 小屋')}]
  s.bookmarks=['cabin']
  s.unlocked=2
  learn(s,s.books[0].words[0],uncertain)
  const saved=restore({...s,version:2,unexpected:'drop',bookmarks:['cabin','cabin','constructor']})
  assert.deepEqual(saved,{...s,history:[]})
})

test('built-in cards supply bilingual phrase prompts without corrupted pronunciation markers',()=>{
  for(const w of words){
    assert.match(w.collZh,/\p{Script=Han}/u,w.word)
    assert.doesNotMatch(w.root,/[\u0400-\u04ff^]/u,w.word)
    assert.equal(w.coll.match(new RegExp('\\b'+w.word+'\\b','gi'))?.length,1,w.word)
  }
})
