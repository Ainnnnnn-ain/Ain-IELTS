import {words} from '../words.js'
import {initial,day,id,schedule,reviewQueue,learn,requeue} from '../study.js'
import {dailyTarget} from '../plan.js'
import {heldBack} from '../continuity.js'
import {rebalance} from '../calendar.js'

export const seed=20261228
export const horizon=30
// Cases are not population weights. Two controls, routine stressors and
// an imminent-exam boundary are kept even when smoothing is disadvantageous.
export const cases=[
  // name          absent   past   due   next week   min    new cap   exam offset   grading
  ['clean',             0,     0,   36,      84,      30,       40,       30,     'base'],
  ['light',             1,    25,   18,      56,      30,       40,       30,     'base'],
  ['standard',          3,   240,   36,     140,      30,       40,       30,     'base'],
  ['tight',             3,   245,   56,     210,      15,       40,       30,     'base'],
  ['large',             7,   900,   50,      84,      30,       40,       30,     'base'],
  ['exam',              3,   440,   28,      56,      15,       40,        3,     'base'],
  ['due_wave',          3,   180,  115,     210,      15,       40,       30,     'base'],
  ['sprint',            3,   195,   42,     140,      60,       90,       30,     'base'],
  ['perfect',           3,   240,   36,     140,      30,       40,       30,     'perfect'],
  ['difficult',         3,   240,   36,     140,      30,       40,       30,     'hard']
].map(([scenario,absent,past,todayDue,upcoming,minutes,cap,examOffset,grading])=>
  ({scenario,absent,past,todayDue,upcoming,minutes,cap,examOffset,grading}))

const now=d=>new Date(2026,11,28+d,12)
const date=d=>day(0,now(d))
const total=(rows,key)=>rows.reduce((n,r)=>n+r[key],0)

// Coupled pseudo-random responses. Order and arm never enter the draw.
// Compare the same word's nth encounter, even when it falls on a different day.
function draw(word,n){
  let h=seed
  for(const c of word+'#'+n)h=Math.imul(h^c.charCodeAt(0),16777619)
  h=Math.imul(h^(h>>>16),0x7feb352d)
  h=Math.imul(h^(h>>>15),0x846ca68b)
  return ((h^(h>>>16))>>>0)/4294967296
}
function response(grading,word,n,fresh){
  if(grading==='perfect')return 1
  const u=draw(word,n)
  const miss=(fresh ? .18 : .07)*(grading==='hard'?2:1)
  const fuzzy=fresh ? .17 : .10
  return u<miss?3:u<miss+fuzzy?2:1
}

function prepare(c,arm){
  const s=initial()
  s.plan={stage:'专项强化',score:7,examDate:date(c.examOffset),minutes:c.minutes,dailyCap:c.cap,
    pace:c.cap===90?'sprint':'standard'}
  s.daily[date(-1-c.absent)]={list:[],newWords:[],done:true}
  const backlog=new Set()
  const n=c.past+c.todayDue+c.upcoming
  for(let i=0;i<n;i++){
    const k=id(words[i])
    // All starting cards have 15-day intervals. Their previous answers
    // predate the simulated gap; only scheduled dates vary.
    const offset=i<c.past?-(i%c.absent)-1:i<c.past+c.todayDue?0:1+(i-c.past-c.todayDue)%7
    s.cards[k]=schedule({reps:4},1,now(offset-15))
    if(offset<0)backlog.add(k)
  }
  // Mirror a single click on the day of return, including the retained cap.
  // H is an explanatory replay only: retain the original plan and apply
  // just the production spread. Never include it in the paired A/B totals.
  const change=arm==='A'?null:rebalance(s,words,date(0))
  if(change){
    if(arm==='B')s.plan=change.next
    s.spread=change.spread
    s.calendar.adjusted=date(0)
    s.calendar.changed=false
    if(arm==='B'&&change.reviewOnly)s.calendar.reviewOnly=date(0)
  }
  return {s,backlog}
}

export function simulate(c,arm){
  const {s,backlog}=prepare(c,arm)
  const visits=new Map(), daily=[]
  for(let d=0;d<horizon;d++){
    const today=date(d),tomorrow=date(d+1)
    const due=reviewQueue(s.cards,words,today)
    const overdue=due.filter(w=>s.cards[id(w)].due<today).length
    const holds=heldBack(s,today)
    const visible=due.filter(w=>!holds.has(id(w)))
    const newTarget=dailyTarget(s,words,today)
    // Plan-level simulation: continue through unit boundaries until the
    // new-word goal, the visible queue or the daily time budget runs out.
    const fresh=words.filter(w=>!s.cards[id(w)]).slice(0,newTarget)
    const session={arr:[...visible,...fresh],i:0,fuzzy:new Set()}
    const offeredSec=visible.length*10+fresh.length*30
    const budgetSec=60*c.minutes
    const seen=new Set()
    let usedSec=0,newDone=0,reviewDone=0,retryDone=0
    while(session.i<session.arr.length){
      const w=session.arr[session.i],k=id(w),isNew=!s.cards[k]
      const cost=isNew?30:10
      if(usedSec+cost>budgetSec)break
      usedSec+=cost
      if(isNew)newDone++
      else if(seen.has(k))retryDone++
      else reviewDone++
      seen.add(k)
      backlog.delete(k)
      const n=(visits.get(k)||0)+1
      visits.set(k,n)
      const rating=response(c.grading,k,n,isNew)
      learn(s,w,rating,'read',now(d))
      requeue(session,w,rating)
      session.i++
    }
    const cards=Object.values(s.cards)
    daily.push({
      scenario:c.scenario,arm,d:d+1,date:today,budgetSec,overdue,dueToday:due.length-overdue,
      held:due.length-visible.length,visibleReviews:visible.length,newTarget,offeredSec,
      overBudget:Number(offeredSec>budgetSec),usedSec,newDone,reviewDone,retryDone,
      finished:Number(session.i===session.arr.length),initialLeft:backlog.size,
      dueEnd:cards.filter(w=>w.due<=today).length,
      dueTomorrow:cards.filter(w=>w.due===tomorrow).length,
      tomorrowFromToday:[...seen].filter(k=>s.cards[k].due===tomorrow).length,
      unseenEnd:words.length-cards.length
    })
  }
  const summary={
    scenario:c.scenario,arm,spreadDays:s.spread?.days||0,capAfter:s.plan.dailyCap,
    firstSec:daily[0].offeredSec,peakSec:Math.max(...daily.map(r=>r.offeredSec)),
    overDays:total(daily,'overBudget'),finishedDays:total(daily,'finished'),
    newDone:total(daily,'newDone'),reviewDone:total(daily,'reviewDone'),retryDone:total(daily,'retryDone'),
    dueWordDays:total(daily,'dueEnd'),initialClear:c.past?daily.find(r=>!r.initialLeft)?.d??'>30':0,
    dueEnd:daily.at(-1).dueEnd,unseenEnd:daily.at(-1).unseenEnd
  }
  return {summary,daily}
}
