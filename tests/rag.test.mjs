import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {words} from '../words.js'
import {coachEvidence,wordEvidence,weakWords,logWeakness,syncWeakness} from '../rag.js'

// The single-file application embeds these same JSON strings. Count reads to
// detect accidental eagerly-built indexes and repeated parsing on each card.
const counts={}, files={}, memory=new Map()
let unavailable=false
const key='user_weakness_index'
globalThis.AIN_CORPORA={}
for(const name of ['synonyms_corpus','band_descriptors','collocations_templates']){
  files[name]=readFileSync(new URL('../materials/'+name+'.json',import.meta.url),'utf8')
  Object.defineProperty(globalThis.AIN_CORPORA,name,{get(){
    counts[name]=(counts[name]||0)+1
    return unavailable?'malformed':files[name]
  }})
}
const storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)}
Object.defineProperty(globalThis,'localStorage',{value:storage,configurable:true})
test.beforeEach(()=>memory.clear())

test('build only the needed indexes, coalesce concurrent loads and recover after a failed read',async()=>{
  assert.deepEqual(counts,{})
  assert.deepEqual(weakWords({},words),[])
  assert.deepEqual(await wordEvidence(''),[])
  assert.deepEqual(counts,{})
  const args={text:'',topic:'schools',skill:'speaking',band:7}
  await Promise.all([coachEvidence(args),coachEvidence(args)])
  assert.deepEqual(counts,{band_descriptors:1,collocations_templates:1})
  unavailable=true
  assert.deepEqual(await wordEvidence('mitigate'),[])
  unavailable=false
  const [a,b]=await Promise.all([wordEvidence(' Mitigate '),wordEvidence('MITIGATE')])
  assert.equal(counts.synonyms_corpus,2)
  assert.deepEqual(a,b)
  // 'ease the pressure' is valid, but the noun in 'with ease' is not this sense.
  assert.ok(a[0].synonyms.includes('ease'))
  assert.deepEqual(a.map(w=>w.headword),['mitigate','alleviate','reduce'])
  assert.ok(!a.some(x=>x.ielts_context.includes('with ease')))
  assert.deepEqual(await wordEvidence('not-an-entry'),[])
})

test('all 3,080 original headwords rank first with three unique citation IDs',async()=>{
  const sources=JSON.parse(files.synonyms_corpus)
  const byId=new Map(sources.map(row=>[row.id,row]))
  assert.equal(byId.size,3080)
  let hits=0
  for(const {word} of words){
    const rows=await wordEvidence(word)
    if(rows[0]?.headword.toLowerCase()===word.toLowerCase()) hits++
    assert.equal(new Set(rows.map(r=>r.id)).size,3,word)
    for(const row of rows){
      assert.ok(row.source && row.exam_trap && row.ielts_context && row.synonyms.length,word)
      assert.equal(byId.get(row.id).headword,row.headword)
    }
  }
  assert.equal(hits,3080)
})

test('rubric filtering covers every task, criterion and published band and returns source links',async()=>{
  const refs=JSON.parse(files.band_descriptors)
  const tasks={writing_task1:['TA','CC','LR','GRA'],writing_task2:['TR','CC','LR','GRA'],speaking:['FC','LR','GRA','P']}
  for(const [skill,keys] of Object.entries(tasks)){
    for(const band of [5,6,7,8,9]){
      const result=await coachEvidence({topic:'human health',skill,band})
      assert.equal(result.collocations.length,1)
      assert.deepEqual(result.descriptors.map(d=>d.criterion),keys)
      for(const d of result.descriptors){
        assert.equal(d.skill,skill)
        assert.equal(d.band,band)
        assert.ok(d.descriptor&&d.upgrade_tip&&d.source)
        assert.match(d.url,/^https:\/\/ielts\.org\//)
        assert.deepEqual(refs.find(row=>row.id===d.id),d)
      }
    }
  }
  const state={plan:{score:6,targets:{speaking:7.5,writing:6.5}}}
  for(const [skill,value] of [['speaking',8],['writing_task2',7]]){
    const result=await coachEvidence({skill,state})
    assert.ok(result.descriptors.every(d=>d.band===value))
  }
  assert.deepEqual((await coachEvidence({skill:'unrecognised'})).descriptors,[])
})

test('the collocation index retrieves every basic expression by its own source ID',async()=>{
  const phrases=JSON.parse(files.collocations_templates)
  assert.ok(phrases.length>=20)
  for(const phrase of phrases){
    const result=await coachEvidence({text:phrase.basic_expr,topic:phrase.basic_expr,skill:'writing_task2',band:7.5})
    assert.equal(result.collocations[0]?.id,phrase.id,phrase.basic_expr)
    assert.ok(result.collocations[0].source)
  }
})

test('topic hit rate exceeds 90 percent across paraphrases and mixed-topic prompts',async t=>{
  const questions=[
    ["education","Should schools teach more practical skills?"],
    ["education","How can universities help students from poorer families?"],
    ["education","Do small classes help teachers give students personal advice?"],
    ["transport","Should we ban private vehicles in city centres?"],
    ["transport","How can the government reduce traffic jams during rush hour?"],
    ["transport","How can cities encourage more people to use public transport?"],
    ["trends","The graph compares numbers of international visitors over time."],
    ["trends","The chart shows the proportion of commuters using public transport over two decades."],
    ["environment","How can cities reduce air pollution?"],
    ["environment","What can people do about global warming and carbon dioxide emissions?"],
    ["environment","Is it important to conserve wildlife and endangered species?"],
    ["technology","Modern businesses use computers instead of paper."],
    ["technology","How does a lack of internet access affect education?"],
    ["technology","Artificial intelligence poses a risk when doctors rely on algorithms."],
    ["health","Can regular exercise reduce the risk of disease?"],
    ["health","Should children be taught about nutrition and healthy diets?"],
    ["work","Is it difficult to find a permanent job?"],
    ["work","Does working from home benefit society as a whole?"],
    ["economy","Why does inflation affect the cost of living?"],
    ["society","How should governments tackle inequality between rich and poor people?"],
    ["cities","A growing shortage of affordable housing affects urban residents."],
    ["culture","Museums protect important aspects of cultural heritage."],
    ["travel","What did you enjoy most about your last holiday?"],
    ["leisure","How do you spend your free time after a busy day?"],
    ["family","Do you often call relatives who live abroad?"],
    ["community","Do people in your neighbourhood know one another?"],
    ["research","How can researchers understand the causes of food waste?"],
    ["policy","Should governments tackle the root causes of unemployment?"]
  ]
  const misses=[]
  for(const [expected,topic] of questions){
    const skill=expected==='trends'?'writing_task1':'writing_task2'
    const {collocations}=await coachEvidence({topic,skill,band:7})
    if(collocations[0]?.topic!==expected) misses.push({topic,actual:collocations[0]?.topic,expected})
  }
  t.diagnostic('Topic hits '+(questions.length-misses.length)+'/'+questions.length)
  assert.ok(misses.length/questions.length<0.1,JSON.stringify(misses))
})

test('personal weight promotes a relevant weak word without changing exact recall',async()=>{
  const generic=await wordEvidence('environment')
  const boosted=await wordEvidence('environment',{errors:{sustain:10}})
  assert.equal(boosted[0].headword,'environment')
  assert.ok(!generic.some(r=>r.headword==='sustain'))
  assert.ok(boosted.some(r=>r.headword==='sustain'))
})

test('aggregate forgetfulness and legacy daily errors once, without recording drafts or transcripts',async()=>{
  const secret='A private piece of student writing.'
  const events=[3,1,3].map((rating,i)=>({word:'habitat',day:'2026-12-27',rating,at:Date.now()+i}))
  const state={history:events,wrongDays:{'2026-12-27':['habitat'],'2026-12-26':['sustain']},
    errors:{habitat:1},cards:{sustain:{rating:3}},text:secret}
  const index=syncWeakness(state)
  assert.equal(index.words[0].word,'habitat')
  assert.equal(index.words[0].misses,2)
  assert.equal(index.words[0].forgotten,1)
  assert.equal(index.words[1].misses,1)
  assert.ok(logWeakness('writing_task2',['LR','LR','GRA','P',secret]))
  logWeakness('writing_task2',['LR'])
  logWeakness('speaking',['P'])
  const evidence=await coachEvidence({skill:'writing_task2',topic:secret,text:secret,state})
  assert.match(evidence.weaknesses,/LR.*2 次/)
  assert.match(evidence.weaknesses,/GRA/)
  assert.doesNotMatch(evidence.weaknesses,/发音/)
  assert.ok(!evidence.weaknesses.includes(secret))
  assert.ok(!memory.get(key).includes(secret))
  const saved=JSON.parse(memory.get(key))
  assert.equal(saved.criteria.writing_task2.LR,2)
  assert.equal(saved.criteria.speaking.P,1)
  assert.equal(saved.criteria.writing_task2.P,undefined)
  assert.equal(saved.words[0].misses,2)
})

test('targeted quiz is unique, uses topic neighbours, and does not invent wrong answers',()=>{
  assert.deepEqual(weakWords({errors:{},history:[]},words),[])
  const first=weakWords({errors:{sustain:1}},words)
  assert.equal(first.length,10)
  assert.equal(first[0].word,'sustain')
  assert.ok(first.every(w=>w.topic===first[0].topic))
  const errors=Object.fromEntries(words.slice(0,18).map((w,i)=>[w.word,i+1]))
  const quiz=weakWords({errors},words)
  assert.equal(new Set(quiz).size,15)
  assert.equal(quiz[0],words[17])
  assert.ok(quiz.every(w=>errors[w.word]>0))
  assert.deepEqual(weakWords({errors:{missing:1}},words.slice(0,6)),[])
  assert.equal(weakWords({errors:{sustain:1}},words.slice(0,6)).length,6)
  assert.deepEqual(weakWords({cards:{sustain:{rating:1}},history:[{word:'sustain',rating:3}]},words),[])
})

test('local evidence still works when storage is damaged or inaccessible',async()=>{
  memory.set(key,'not JSON')
  assert.equal(syncWeakness({errors:{habitat:1}}).words.length,1)
  const getItem=storage.getItem
  storage.getItem=()=>{throw Error('storage unavailable')}
  try{
    assert.equal(logWeakness('writing_task1',['LR']),false)
    assert.equal(weakWords({errors:{habitat:1}},words).length,10)
    assert.equal((await wordEvidence('habitat'))[0].headword,'habitat')
    assert.equal((await coachEvidence({skill:'speaking'})).descriptors.length,4)
  }finally{storage.getItem=getItem}
})

test('related examples keep cross-part-of-speech homographs out of the synonym set',async()=>{
  const lookup=new Map(words.map(w=>[w.word.toLowerCase(),w]))
  let checked=0
  for(const w of words)for(const alias of w.syn){
    const other=lookup.get(alias.toLowerCase())
    if(!other||other.pos===w.pos)continue
    const result=await wordEvidence(w.word)
    assert.equal(result[0].headword,w.word)
    assert.ok(result.every(row=>row.headword!==other.word),w.word+' / '+alias)
    checked++
  }
  assert.ok(checked>=100)
})

test('sample sources identify the page and internet access is distinct from access to education',async()=>{
  for(const [word,page] of [['evidence',34],['material',32]]){
    const [ref]=await wordEvidence(word)
    assert.ok(ref.url.endsWith('#page='+page))
    assert.ok(ref.ielts_context.includes(word))
  }
  for(const [topic,expected] of [
    ['Does broadband coverage improve school participation?','technology'],
    ['How to widen access to education in rural areas?','education']
  ]){
    const result=await coachEvidence({topic,skill:'writing_task2',band:7})
    assert.equal(result.collocations[0].topic,expected)
  }
})
