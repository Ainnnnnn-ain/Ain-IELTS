import {test,before} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {words} from '../words.js'
import {labCards,localLab,termRuns,validLab} from '../wordLab.js'
import {lineFeedback} from '../speakingFeedback.js'

const keys=words.map(w=>w.word.toLowerCase())
const cards=[]
const contains=(text,key)=>new RegExp('(?<![a-z0-9])'+key.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![a-z0-9])','i').test(text)
const group=(...terms)=>terms.map(k=>cards[keys.indexOf(k)])
const descriptors=['FC','LR','GRA','P'].map(criterion=>({criterion,id:'ref-'+criterion}))
before(async()=>{
  const bundled=globalThis.AIN_CORPORA
  globalThis.AIN_CORPORA={synonyms_corpus:readFileSync(new URL('../materials/synonyms_corpus.json',import.meta.url),'utf8')}
  try{
    for(let i=0;i<keys.length;i+=8)cards.push(...await labCards(keys.slice(i,i+8),words))
  }finally{
    if(bundled===undefined)delete globalThis.AIN_CORPORA
    else globalThis.AIN_CORPORA=bundled
  }
})

test('every built-in lab card has an exact contextual occurrence and corpus reference',()=>{
  assert.equal(new Set(keys).size,3080)
  assert.deepEqual(cards.map(c=>c.key),keys)
  const missing=cards.filter(c=>!c.example||!contains(c.example,c.key)||!c.ref||!c.source)
  assert.deepEqual(missing.map(c=>c.key),[])
})

test('offline reading and speaking cover every eight-word batch, including mixed contexts',()=>{
  for(let i=0;i<cards.length;i+=8){
    const batch=cards.slice(i,i+8)
    for(const type of ['reading','speaking']){
      const r=localLab(batch,type,i/8)
      assert.equal(r.questions.length,3)
      assert.ok(r.questions.every(o=>o.q.trim()&&o.a.trim()))
      const body=type==='reading'?r.text:[r.text,...r.questions.flatMap(o=>[o.q,o.a])].join(' ')
      for(const {key} of batch)assert.ok(contains(body,key),key)
    }
  }
  assert.ok(!localLab(group('sustain','habitat','impact','restore'),'reading').extracts)
})

test('story selection rejects homographs and conflicting senses, even when the spelling is exact',()=>{
  const terms=['flat','found','strip','class','however','measure','equal','test','constant','commute','request','establish','study']
  const wrong=terms.filter(k=>!localLab(group(k),'reading').extracts)
  assert.deepEqual(wrong,[])
  assert.equal(localLab(group('flat','deposit'),'reading').extracts,true)
})

test('extract matching identifies all matching passages when a term occurs in two extracts',()=>{
  const r=localLab(group('medication','prescription','vaccine'),'reading')
  assert.ok(r.extracts)
  const item=r.questions.find(o=>/extracts/i.test(o.q)&&contains(o.q,'prescription'))
  assert.ok(item)
  assert.match(item.a,/\bA\b/)
  assert.match(item.a,/\bB\b/)
  assert.doesNotMatch(item.a,/\bC\b/)
})

test('each standalone speaking target appears in at least one model answer, not just a cue',()=>{
  const missing=cards.filter(c=>!localLab([c],'speaking').questions.some(o=>contains(o.a,c.key)))
  assert.equal(missing.length,0,'Missing '+missing.length+' targets, including '+missing.slice(0,10).map(c=>c.key).join(', '))
})

test('highlighting distinguishes substrings, overlapping expressions and curly apostrophes',()=>{
  const text="The platform is flat. It’s a flat rate."
  const parts=termRuns(text,['form','flat','flat rate',"it's"])
  assert.equal(parts.join(''),text)
  assert.deepEqual(parts.filter((s,i)=>i%2),['flat','It’s','flat rate'])
})

test('generated exercises cannot satisfy coverage with a reversed list alone',()=>{
  const terms=['medication','prescription','vaccine']
  const questions=['How do you travel to school?','Describe a journey you remember.','How should cities improve public transport?']
    .map((q,i)=>({q:'Part '+(i+1)+' '+q,a:'I used the bus to get to school.'}))
  const list='Target terms: vaccine, prescription, medication.'
  const paragraph='At the station a boy bought a ticket and waited with a friend. They shared an apple on the platform and talked about the weekend. On the train he noticed he had left his coat on the bench. He asked the driver if anyone had found it. By the end of the day the coat was back with him. His friend had left it in the school office for him to collect.'
  const valid={title:'A visit to the clinic',
    text:'On Friday I went to a clinic near my office for a flu vaccine. I had expected a long wait, but the nurse called me in early. Before the appointment she asked me about the medication I took each morning. I had forgotten the name, so I showed her a photograph of the prescription on my phone. We talked about how useful it was to keep a record of such details. I decided to store a paper copy in my bag as well, in case the battery ever ran out.',
    questions:[
      {q:'Part 1 How do you prepare for an appointment?',a:'I check the name of my medication in advance.'},
      {q:'Part 2 Describe a visit to a local clinic.',a:'I went to the clinic for a flu vaccine on Friday.'},
      {q:'Part 3 How might technology help patients?',a:'A photo of a prescription can help them recall a difficult name.'}
    ]}
  assert.equal(validLab(valid,'speaking',terms),true)
  assert.equal(validLab(valid,'reading',terms),true)
  const base={title:'A journey to school',questions}
  assert.equal(validLab({...base,text:list},'speaking',terms),false)
  assert.equal(validLab({...base,text:paragraph+' '+list},'reading',terms),false)
})

test('local suggestions preserve demonstratives, tense, clauses and subject agreement',()=>{
  const cases=[
    ['I think that would help.',/say would/i],
    ['I think that is why I moved.',/say is/i],
    ['I usually went swimming on Sundays.',/tend to went/i],
    ['I usually don’t drink coffee.',/tend to don['’]t/i],
    ['I usually can afford the fare.',/tend to can/i],
    ['I usually am free on Fridays.',/tend to am/i],
    ['I usually enjoyed reading novels.',/tend to enjoyed/i],
    ['I like that I can study at home.',/fond of that I/i],
    ['I really enjoy myself in class.',/pleasure in myself/i],
    ['The number of people is growing.',/people are/i],
    ['One of the people is absent.',/people are/i],
    ['These informations are useful.',/these information are/i]
  ]
  const lines=lineFeedback(cases.map(([answer])=>({answer})),[],descriptors)
  assert.equal(lines.length,cases.length)
  assert.deepEqual(lines.filter((line,i)=>cases[i][1].test(line.revised)).map(l=>l.revised),[])
  const [fix]=lineFeedback([{answer:'People is worried about traffic.'}],[],descriptors)
  assert.match(fix.revised,/people are/i)
  assert.ok(fix.notes.some(n=>n.ref==='ref-GRA'))
})

test('line edits respect UTF-16 positions across answers and preserve local evidence for unedited sentences',()=>{
  const answers=['  I read 📚 each day. The book was good.  ','The book was good.','Nothing happened']
  const text=answers.join('\n')
  const edit=(from,to,start,criterion)=>({from,to,start,end:start+from.length,descriptorId:'ref-'+criterion,why:'Meaning preserved.'})
  const edits=[
    edit('read','study',text.indexOf('read'),'LR'),
    edit('each day','every day',text.indexOf('each day'),'FC'),
    edit('good','excellent',text.lastIndexOf('good'),'LR')
  ]
  const lines=lineFeedback(answers.map(answer=>({answer})),edits,descriptors)
  assert.deepEqual(lines.map(r=>r.round),[1,1,2,3])
  assert.equal(lines[0].revised,'I study 📚 every day.')
  assert.deepEqual(lines[0].notes.map(n=>n.ref).sort(),['ref-FC','ref-LR'])
  assert.ok(!lines[1].revised.includes('excellent'))
  assert.equal(lines[2].revised,'The book was excellent.')
  assert.equal(lines[3].original,answers[2])
  assert.ok(lines[3].notes.some(n=>n.ref==='ref-FC'))
})

test('invalid spans, pronunciation-only and unknown references never become text edits',()=>{
  const answer='Birds sing. Trees grow.'
  for(const e of [
    {from:'Birds',start:0,end:5,descriptorId:'ref-P'},
    {from:'Birds',start:0,end:5,descriptorId:'missing'},
    {from:'Trees',start:0,end:5,descriptorId:'ref-LR'},
    {from:'sing. Trees',start:6,end:17,descriptorId:'ref-LR'}
  ]){
    const lines=lineFeedback([{answer}],[{...e,to:'badedit',why:'unsourced'}],descriptors)
    assert.equal(lines.length,2)
    assert.ok(lines.every(l=>!l.revised.includes('badedit')&&l.notes.every(n=>n.ref!=='ref-P')))
  }
})
