import {test,before} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {words} from '../words.js'
import {experiment,checkArtifacts} from '../experiments/run.mjs'
import {pool} from '../experiments/retrieval.mjs'
import {horizon} from '../experiments/pressure.mjs'

let data
before(async()=>{data=await experiment()})

test('offline experiment replay reproduces every published CSV and frozen legacy ranker',()=>{
  const old=readFileSync(new URL('../experiments/legacy-rank.mjs',import.meta.url),'utf8')
    .replaceAll('\r\n','\n').trimEnd().split('\n').slice(2,-1).join('\n')+'\n'
  assert.equal(createHash('sha256').update(old).digest('hex'),
    '96aa0006a017c42645c6e1430f6137e60d251057ede59418b79002cd21620d30')
  checkArtifacts(data)
})

test('matched pressure arms account for deferred words, new due dates, same-day retries and time budgets',()=>{
  assert.equal(data.daily.length,600)
  for(const c of data.cases)for(const arm of ['A','B']){
    const days=data.daily.filter(r=>r.scenario===c.scenario&&r.arm===arm)
    assert.equal(days.length,horizon)
    let remaining=words.length-c.past-c.todayDue-c.upcoming
    let past=c.past, today=c.todayDue
    for(const r of days){
      assert.equal(r.overdue,past)
      assert.equal(r.dueToday,today)
      assert.equal(r.held+r.visibleReviews,past+today)
      assert.ok(r.held<=past)
      if(arm==='A')assert.equal(r.held,0)
      assert.equal(r.offeredSec,30*r.newTarget+10*r.visibleReviews)
      assert.equal(r.usedSec,30*r.newDone+10*(r.reviewDone+r.retryDone))
      assert.ok(r.usedSec<=r.budgetSec)
      assert.ok(r.newDone<=r.newTarget&&r.reviewDone<=r.visibleReviews)
      assert.ok(r.tomorrowFromToday<=r.dueTomorrow)
      if(r.d>c.examOffset)assert.equal(r.newDone,0)
      if(r.finished)assert.equal(r.newDone+r.reviewDone,r.newTarget+r.visibleReviews)
      remaining-=r.newDone
      assert.equal(r.unseenEnd,remaining)
      past=r.dueEnd
      today=r.dueTomorrow
    }
  }
})

test('no backlog is a negative control; the tight-budget tradeoff and exam boundary remain observable',()=>{
  const pick=(k,arm)=>[...data.summary,...data.diagnostic].find(r=>r.scenario===k&&r.arm===arm)
  assert.deepEqual({...pick('clean','A'),arm:'B'},pick('clean','B'))
  assert.equal(pick('tight','B').capAfter,1)
  assert.ok(pick('tight','B').newDone<pick('tight','H').newDone)
  assert.ok(pick('tight','B').dueWordDays>pick('tight','A').dueWordDays)
  assert.ok(pick('exam','B').firstSec>15*60)
  assert.ok(pick('light','B').overDays>pick('light','A').overDays)
  assert.equal(pick('perfect','A').retryDone,0)
  assert.equal(pick('perfect','B').retryDone,0)
})

test('retrieval evaluation excludes the self-hit, disallows duplicate queries and retains semantic disagreements with POS',()=>{
  const {slots,paired,totals,effects}=data
  assert.equal(slots.length,352)
  assert.equal(new Set(paired.map(r=>r.q)).size,88)
  assert.equal(pool(slots).length,207)
  assert.ok(pool(slots).every(r=>!('arm' in r||'slot' in r||'label' in r)))
  for(const {q} of paired)for(const arm of ['A','B']){
    const pair=slots.filter(r=>r.q===q&&r.arm===arm)
    assert.deepEqual(pair.map(r=>r.slot),[1,2])
    assert.equal(new Set([q,...pair.map(r=>r.c)]).size,3)
  }
  const judgment=(q,c)=>slots.find(r=>r.q===q&&r.c===c).label
  assert.equal(judgment('command','order'),'S')
  assert.equal(judgment('apartment','flat'),'X')
  assert.equal(judgment('track','progress'),'X')
  for(const r of totals)assert.equal(r.S+r.R+r.X,r.slots)
  for(const e of effects){
    assert.equal(e.higher+e.equal+e.lower,e.queries)
    if(e.stratum==='all')assert.ok(e.lo<0&&e.hi>0)
  }
})
