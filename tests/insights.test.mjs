import test from 'node:test'
import assert from 'node:assert/strict'
import {insightStats,insightSelection} from '../insights.js'

const today='2027-01-03'
const deck=['Sustain','diverse','current','estimate','decline','growth'].map(word=>({word,zh:'释义'}))
const record=(word,mode,rating,day=today,at=Date.parse(day))=>({word,mode,rating,day,at,due:day})
const stats=(s,date=today)=>insightStats(s,deck,date)

test('empty and partial backups never manufacture activity from goals, the current queue or XP',()=>{
  const report=stats({cards:{current:{rating:1}},errors:{estimate:4},goal:20,xp:90,daily:{[today]:{list:[]}}})
  assert.deepEqual(report.days.map(d=>d.count),Array(7).fill(0))
  assert.equal(report.active,0)
  assert.equal(report.detailDays,0)
  assert.equal(report.studied,0)
  assert.deepEqual(report.repeated,[])
  assert.deepEqual(report.mistakes,[])
})

test('the rolling seven local dates include today across year, leap and DST boundaries',()=>{
  for(const [last,first] of [[today,'2026-12-28'],['2028-03-03','2028-02-26'],['2027-03-16','2027-03-10']]){
    const report=stats({history:[record('current','listen',1,first),record('growth','read',3,last)]},last)
    assert.equal(report.days[0].day,first)
    assert.equal(report.days[6].day,last)
    assert.deepEqual(report.days.map(d=>d.count),[1,0,0,0,0,0,1])
    assert.equal(report.detailDays,2)
  }
})

test('daily words and weekly words are distinct, but every rated attempt goes to its own skill',()=>{
  const report=stats({
    history:[
      record('current','read',3,'2026-12-27'), record('sustain','listen',3,'2026-12-28'),
      record('sustain','write',2),record('sustain','write',1),record('sustain','write',1),
      record('estimate','read',1),record('estimate','listen',2),record('decline','write',3,'2027-01-04')
    ],
    daily:{'2026-12-28':{newWords:['Sustain','sustain'],list:[]},[today]:{list:['sustain','current'],newWords:['estimate']}},
    wrongDays:{'2026-12-28':['sustain'],[today]:['diverse']}
  })
  assert.deepEqual(report.ratings,{read:[1,0,0],listen:[0,1,1],write:[2,1,0]})
  assert.equal(report.detailDays,2)
  assert.equal(report.studied,4)
  assert.equal(report.fresh,2)
  assert.equal(report.wrong,2)
  assert.deepEqual(report.days.map(d=>d.count),[1,0,0,0,0,0,4])
  assert.deepEqual(report.mistakes,[deck[1]])
})

test('seven old daily logs still lack a seven-day sample of skill-specific attempts',()=>{
  const dates=stats({}).days.map(d=>d.day)
  const daily=Object.fromEntries(dates.map(day=>[day,{list:['growth']}]))
  const partial=stats({daily,history:[record('growth','read',1)]})
  assert.equal(partial.active,7)
  assert.equal(partial.detailDays,1)
  assert.equal(partial.fresh,0)
  assert.equal(partial.studied,1)
  assert.equal(stats({history:dates.map(day=>record('growth','write',1,day))}).detailDays,7)
})

test('today includes resolved misses and legacy words, omitting missing deck entries and duplicates',()=>{
  const report=stats({
    history:[
      record('sustain','read',3),record('sustain','listen',1),record('diverse','write',2),
      record('growth','read',3,'2027-01-02')
    ],
    wrongDays:{[today]:['sustain','SUSTAIN','missing','current'],'2027-01-04':['estimate']}
  })
  assert.deepEqual(report.mistakes,[deck[0],deck[2]])
  assert.equal(report.missed,3)
  assert.equal(report.wrong,4)
  assert.deepEqual(report.repeated,[])
})

test('a round uses 3–5 real choices, or all available choices when short',()=>{
  const choose=(n,indices)=>insightSelection(deck.slice(0,n),new Set(indices))
  for(const n of [1,2,3,4,5,6]){
    const min=Math.min(n,3)
    const ids=deck.map((_,i)=>i)
    assert.equal(choose(n,ids.slice(0,min-1)).valid,false)
    assert.equal(choose(n,ids.slice(0,min)).valid,true)
    assert.equal(choose(n,ids.slice(0,5)).valid,true)
    assert.equal(choose(n,ids).valid,n<=5)
  }
  assert.equal(choose(0,[]).valid,false)
  assert.deepEqual(choose(6,[4,4,1,-1,2,8]).chosen,[deck[1],deck[2],deck[4]])
})

test('repeated misses preserve separate attempts, do not add daily duplicates, and put retests first',()=>{
  const old='2026-03-09'
  const s={
    history:[
      record('growth','read',3),record('growth','listen',3,today,Date.parse(today)+1000),
      record('growth','write',1),record('sustain','read',3,old),record('estimate','read',3),
      record('estimate','read',3,'2027-01-04')
    ],
    wrongDays:{[old]:['sustain','current'],[today]:['growth','estimate','sustain','current']},
    retests:{current:3000,sustain:1000}
  }
  const before=JSON.stringify(s)
  const report=stats(s)
  assert.deepEqual(report.repeated.map(r=>[r.entry.word,r.count,r.last,r.at]),[
    ['Sustain',2,today,1000],['current',2,today,3000],['growth',2,today,0]
  ])
  assert.equal(report.repeated[0].entry,deck[0])
  assert.equal(JSON.stringify(s),before)
})
