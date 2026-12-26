import test from 'node:test'
import assert from 'node:assert/strict'
import {planCard,normalizePlan} from '../plan.js'

const deck = Array.from({length:120},(_,i)=>({word:'term'+i}))
const today = '2026-12-26' // Saturday
const plan = {score:7.5,stage:'专项强化',examDate:'2027-01-05',startDate:today}
const render = (overrides={}, date=today, words=deck) =>
  planCard({plan,goal:20,cards:{},daily:{},...overrides},words,date)

test('old plans can be absent; backup fields are validated and copied selectively',()=>{
  assert.equal(normalizePlan(),null)
  assert.equal(normalizePlan(null),null)
  assert.deepEqual(normalizePlan({...plan,extra:'ignored'}),plan)
  for(const invalid of [{score:7.4},{score:'6.5'},{score:9.5},{score:Infinity},{score:0},
    {stage:'<img src=x>'},{examDate:'2027-02-29'},{examDate:'2027-2-01'},{startDate:'2027-01-06'}]) {
    assert.throws(()=>normalizePlan({...plan,...invalid}),/备考计划/)
  }
  assert.match(render({plan:null}),/设置备考目标/)
})

test('one calendar day per date across leap years and DST changes',()=>{
  const leap={score:6.5,stage:'基础积累',examDate:'2028-03-01'}
  assert.match(render({plan:leap},'2028-02-28'),/距考试 2 天/)
  assert.match(render({plan:{...leap,examDate:'2027-03-16'}},'2027-03-13'),/距考试 3 天/)
  assert.match(render(),/距考试 10 天/)
  assert.match(render(),/专项强化/)
  assert.match(render(),/7\.5/)
})

test('exam day, expired plan and empty vocabulary remain finite',()=>{
  assert.match(render({},plan.examDate),/今天考试/)
  assert.match(render({},plan.examDate),/不安排/)
  assert.doesNotMatch(render({},plan.examDate),/每日新词参考/)
  assert.match(render({},'2027-01-06'),/考试日期已过/)
  const empty=render({},today,[])
  assert.match(empty,/已学完/)
  assert.doesNotMatch(empty,/NaN|Infinity|0 \/ 0/)
})

test('counts first mastery once, due time by calendar date and only unseen vocabulary as new',()=>{
  const cards={
    term0:{mastered:true,due:today+'T23:30:00'},
    term1:{mastered:false,due:'2026-12-23'},
    term2:{mastered:true,due:'2026-12-27'},
    old:{mastered:true,due:today}
  }
  const html=render({cards},today,[...deck,{word:'TERM0'}])
  for (const [label,n] of [['词库总词数',120],['已掌握',2],['今日待复习',2],['剩余未学',117]]) {
    assert.match(html,new RegExp('<dt>'+label+'</dt><dd>'+n+'</dd>'))
  }
})

test('midweek start counts only remaining days and preserves progress before the plan',()=>{
  const cards={term0:{},term1:{},term2:{}}
  const daily={
    '2026-12-20':{newWords:['term3']}, // last week
    '2026-12-23':{newWords:['term0','term1']},
    [today]:{newWords:['Term2','term2','term1','not-in-deck']},
    '2026-12-27':{newWords:['term4']} // future
  }
  const html=render({cards,daily})
  assert.match(html,/今日新词<\/span><b>1 \/ 12/)
  assert.match(html,/本周新词<\/span><b>3 \/ 26/)
  assert.match(render({cards,daily},'2026-12-28'),/本周新词<\/span><b>0 \/ 105/)
})

test('daily and weekly targets remain fixed while the learner approaches and exceeds them',()=>{
  const first=render()
  assert.match(first,/0 \/ 12</)
  assert.match(first,/0 \/ 24</)
  const keys=deck.slice(0,45).map(w=>w.word)
  const after=render({cards:Object.fromEntries(keys.map(k=>[k,{mastered:true}])),daily:{[today]:{newWords:keys}}})
  assert.match(after,/45 \/ 12</)
  assert.match(after,/45 \/ 24</)
  assert.equal(after.match(/aria-valuenow="100"/g)?.length,2)
  assert.doesNotMatch(after,/width:[2-9]\d\d%/)
})

test('short deadlines show the real workload and cap weekly goals at available vocabulary',()=>{
  const html=render({plan:{...plan,examDate:'2026-12-27'}})
  assert.match(html,/120 词/)
  assert.match(html,/高于打卡上限/)
  assert.match(html,/本周新词<\/span><b>0 \/ 120/)
})
