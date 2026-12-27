import test from 'node:test'
import assert from 'node:assert/strict'
import {rebalance,protect,cardBalance,gaps} from '../calendar.js'
import {words} from '../words.js'
import {heldBack} from '../continuity.js'
import {dailyTarget,planCard} from '../plan.js'
import {initial,streak,restore} from '../study.js'

const mon='2026-12-28', fri='2026-12-25'
const deck='a b c d e'.split(' ').map(word=>({word}))
function sample(){
  const s=initial()
  s.plan={score:8,minutes:15,dailyCap:80,stage:'专项强化',examDate:'2027-01-03'}
  s.daily[fri]={list:['a'],newWords:['a'],done:true}
  for(const {word} of deck)s.cards[word]={rating:1,due:fri,last:fri,interval:1,reps:1,ease:2.5,priority:word==='d'?2:0,mastered:true}
  return s
}
test('two missed days spread oldest priority reviews within the time and exam window',()=>{
  const s=sample(),before=JSON.stringify(s)
  const r=rebalance(s,deck,mon)
  assert.deepEqual(r.lines,[2,2,1])
  assert.equal(r.absent,2)
  assert.equal(r.spread.words[0],'d')
  assert.equal(r.next.dailyCap,29)
  assert.equal(JSON.stringify(s),before)
  s.plan.examDate='2026-12-29'
  assert.equal(rebalance(s,deck,mon).spread,null)
  s.calendar.adjusted=mon
  assert.equal(rebalance(s,deck,mon),null)
  s.calendar.changed=true
  assert.ok(rebalance(s,deck,mon))
})
test('two monthly protections and one chapter bonus never create grades or XP',()=>{
  const s=sample()
  const base=JSON.stringify(s.daily)
  assert.equal(gaps(s,mon).length,2)
  for(const d of gaps(s,mon))assert.ok(protect(s,d,mon))
  assert.equal(protect(s,'2026-12-27',mon),false)
  assert.equal(streak(s,new Date(mon+'T11:00:00')),3)
  assert.equal(s.xp,0)
  assert.equal(JSON.stringify(s.daily),base)
  assert.equal(cardBalance(s,mon).left,0)
  s.calendar.awards['1']=mon
  assert.equal(cardBalance(s,mon).left,1)
  assert.equal(cardBalance(s,'2027-01-01').left,2)
  assert.deepEqual(restore(s).calendar,s.calendar)
  delete s.calendar
  assert.deepEqual(restore(s).calendar,initial().calendar)
})

test('large overdue queues can span weeks without forcing new words or changing grades',()=>{
  const s=sample()
  s.cards={}
  s.daily[fri].list=s.daily[fri].newWords=['sustain']
  s.plan.examDate='2027-02-02'
  for(const {word} of words.slice(0,700))s.cards[word.toLowerCase()]={...sample().cards.a}
  const result=rebalance(s,words,mon)
  assert.equal(result.lines.length,16)
  assert.equal(result.reviews,44)
  assert.equal(result.amount,15)
  assert.equal(result.overMinutes,0)
  s.spread=result.spread
  const loaded=restore(s)
  assert.equal(heldBack(loaded,mon).size,656)
  assert.equal(heldBack(loaded,'2027-01-12').size,0)
  assert.deepEqual(loaded.cards,s.cards)
  s.plan.examDate='2026-12-29'
  s.calendar.changed=true
  const urgent=rebalance(s,words,mon)
  assert.equal(urgent.reviews,700)
  assert.equal(urgent.overMinutes,102)
  assert.equal(urgent.amount,0)
  assert.equal(urgent.reviewOnly,true)
  s.calendar.reviewOnly=mon
  assert.equal(dailyTarget(restore(s),words,mon),0)
  assert.match(planCard(s,words,mon),/今天专注复习/)
  delete s.calendar.reviewOnly
  assert.ok(dailyTarget(s,words,mon)>0)
})
