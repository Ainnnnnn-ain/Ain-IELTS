import test from 'node:test'
import assert from 'node:assert/strict'
import {planCard,normalizePlan,dailyTarget} from '../plan.js'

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

const capped = {...plan,score:8,startScore:6.5,dailyCap:10}
function studied(n,when=today,settings=capped) {
  const keys=deck.slice(0,n).map(w=>w.word)
  return {plan:settings,goal:30,cards:Object.fromEntries(keys.map(k=>[k,{mastered:false}])),
    daily:{[when]:{newWords:keys,list:[],done:false}}}
}

test('optional starting score and new-word cap round trip without changing older plans',()=>{
  assert.deepEqual(normalizePlan(capped),capped)
  const legacy={score:8,examDate:plan.examDate,stage:plan.stage}
  assert.deepEqual(normalizePlan(legacy),legacy)
  assert.deepEqual(normalizePlan({...legacy,startScore:null}),legacy)
  assert.equal(dailyTarget({plan:legacy},deck,today),12)
  for (const startScore of [0,5.1,9.5,Infinity,'6.5',false]) {
    assert.throws(()=>normalizePlan({...capped,startScore}),/备考计划/)
  }
  for (const dailyCap of [null,0,1.5,-1,10000,Infinity,'15',false]) {
    assert.throws(()=>normalizePlan({...capped,dailyCap}),/备考计划/)
  }
})

test('without a plan, only first encounters reduce today’s new-word allowance',()=>{
  const state=studied(4,today,null)
  state.daily[today].list=deck.slice(0,30).map(w=>w.word)
  state.daily[today].newWords.push('TERM1','term3','foreign')
  assert.equal(dailyTarget(state,deck,today),26)
  assert.equal(dailyTarget(state,deck.slice(0,8),today),4)
  assert.equal(dailyTarget(state,deck,'2026-12-27'),30)
  assert.equal(dailyTarget({...state,goal:3},deck,today),0)
  assert.equal(dailyTarget(state,[],today),0)
})

test('today’s cap and weekly limit count real first encounters, never a score or a review',()=>{
  const state=studied(4)
  const before=JSON.stringify(state)
  assert.equal(dailyTarget(state,deck,today),6)
  assert.equal(dailyTarget({...state,goal:100,plan:{...capped,startScore:4,score:9}},deck,today),6)
  assert.match(render(state),/今日新词<\/span><b>4 \/ 10/)
  assert.match(render(state),/本周新词<\/span><b>4 \/ 20/)
  assert.match(render(state),/缺口 20 词/)
  assert.equal(JSON.stringify(state),before)
  const adjusted={...state,plan:{...capped,dailyCap:12}}
  assert.equal(dailyTarget(adjusted,deck,today),8)
  assert.doesNotMatch(render(adjusted),/缺口/)
})

test('a future starting date limits this week, and no new words are assigned outside the plan',()=>{
  const state=studied(0,today,{...capped,startDate:'2026-12-27'})
  assert.equal(dailyTarget(state,deck,today),0)
  assert.match(render(state),/2026-12-27 开始/)
  assert.match(render(state),/本周新词<\/span><b>0 \/ 10/)
  assert.match(render(state),/缺口 30 词/)
  assert.equal(dailyTarget(state,deck,'2026-12-27'),10)
  assert.equal(dailyTarget(state,deck,plan.examDate),0)
  assert.equal(dailyTarget(state,deck,'2027-01-06'),0)
  const nextWeek=studied(0,today,{...capped,startDate:'2026-12-28'})
  assert.match(render(nextWeek),/本周新词<\/span><b>不安排/)
  const noTime=studied(0,today,{...capped,startDate:plan.examDate})
  assert.equal(dailyTarget(noTime,deck,today),0)
  assert.match(render(noTime),/缺口 120 词/)
})

test('missed days reduce remaining capacity while a Monday resets only weekly progress',()=>{
  const state=studied(4)
  assert.match(render(state,'2026-12-27'),/本周新词<\/span><b>4 \/ 14/)
  assert.match(render(state,'2026-12-27'),/缺口 26 词/)
  assert.match(render(state,'2026-12-28'),/本周新词<\/span><b>0 \/ 70/)
  assert.match(render(state,'2026-12-28'),/缺口 36 词/)
  assert.equal(dailyTarget(state,deck,'2026-12-28'),10)
  assert.equal(dailyTarget({...state,plan:{...capped,dailyCap:20}},deck,'2026-12-28'),15)
})

test('lowering the cap after overachieving today leaves full capacity tomorrow',()=>{
  const state=studied(15)
  assert.equal(dailyTarget(state,deck,today),0)
  assert.match(render(state),/缺口 15 词/)
  assert.equal(dailyTarget(state,deck,'2026-12-27'),10)
  const complete=studied(deck.length)
  assert.equal(dailyTarget(complete,deck,today),0)
  assert.doesNotMatch(render(complete),/缺口|NaN|Infinity/)
})
