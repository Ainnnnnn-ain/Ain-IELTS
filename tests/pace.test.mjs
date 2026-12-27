import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizePlan,dailyTarget,planCard} from '../plan.js'

const today='2026-12-25'
const deck=Array.from({length:120},(_,i)=>({word:'term'+i}))
const old={score:8,stage:'专项强化',examDate:'2027-01-04',startDate:today}
const targets={listening:8.5,reading:7,writing:5.5,speaking:6.5}
const plan={...old,targets,minutes:30,pace:'easy',dailyCap:20}

test('existing plans remain unchanged and new skill targets round trip',()=>{
  for (const score of [1,5,5.5,8.5,9]) assert.deepEqual(normalizePlan({...old,score}),{...old,score})
  assert.deepEqual(normalizePlan({...plan,targets:{...targets,unknown:7}}),plan)
  for (const minutes of [15,30,60,90]) assert.equal(normalizePlan({...plan,minutes}).minutes,minutes)
  for (const change of [{minutes:'15'},{minutes:45},{targets:{}},{targets:null},{pace:'bad'},
    ...[5,5.6,9,'7'].map(writing=>({targets:{...targets,writing}}))]) {
    assert.throws(()=>normalizePlan({...plan,...change}),/备考计划/)
  }
})

test('presets keep their pace, sprint accepts 80–100 and custom follows the deadline',()=>{
  const goal=p=>dailyTarget({plan:p,goal:2},deck,today)
  for(const [pace,dailyCap] of [['easy',20],['standard',40],['sprint',80],['sprint',90],['sprint',100]]) {
    assert.equal(goal({...plan,pace,dailyCap}),dailyCap)
  }
  assert.equal(goal(old),12)
  assert.equal(goal({...plan,pace:'custom',dailyCap:100}),12)
  assert.equal(goal({...plan,pace:'custom',dailyCap:7}),7)
  assert.equal(goal({...plan,startDate:'2026-12-26'}),0)
  assert.equal(goal({...plan,examDate:today}),0)
  assert.equal(normalizePlan({...plan,dailyCap:8}).pace,'custom')
})

test('remaining minutes and reviews use unique local-day attempts, excluding new or still-due words',()=>{
  const cards={term0:{due:'2026-12-26'},term1:{due:'2026-12-26'},term2:{due:today},term3:{due:today}}
  const entries=['term0','term1','TERM1','term2','not-in-deck']
  const history=entries.map(word=>({word,day:today,rating:1}))
  history.push({word:'term2',day:today,rating:3},{word:'term4',day:'2026-12-24',rating:1})
  const s={plan,cards,history,daily:{[today]:{newWords:['term0']}}}
  const html=planCard(s,deck,today,1)
  assert.match(html,/今日新词<\/span><b>1 \/ 20/)
  assert.match(html,/今日复习<\/span><b>1 \/ 2/)
  assert.match(html,/预计还需 <b>10 分钟/)
  assert.match(html,/听 8\.5 · 读 7\.0 · 写 5\.5 · 说 6\.5/)
  assert.match(planCard(s,deck,today,4),/预计还需 <b>11 分钟/)
  assert.match(planCard(s,deck,today),/今日复习<\/span><b>1 \/ 3/)
  assert.match(planCard(s,deck,'2026-12-26',2),/今日复习<\/span><b>0 \/ 2/)
})
