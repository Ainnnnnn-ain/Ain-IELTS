import {words} from './words.js'
import {loadCorpus} from './corpora.js'

const storageKey='user_weakness_index'
const rubrics={
  writing_task1:['TA','CC','LR','GRA'],
  writing_task2:['TR','CC','LR','GRA'],
  speaking:['FC','LR','GRA','P']
}
const labels={TA:'任务完成',TR:'任务回应',CC:'连贯衔接',LR:'词汇运用',GRA:'语法',FC:'流利与连贯',P:'发音'}
const normal=x=>typeof x==='string'?x.toLowerCase().trim().replace(/’/g,"'"):''
const validWord=k=>/^[a-z][a-z' -]{0,70}$/.test(k)
const number=n=>Number.isSafeInteger(n)&&n>0?n:0

// This derived index never copies a draft, prompt, API key, transcript or model response.
function readIndex() {
  let saved
  try { saved=JSON.parse(localStorage.getItem(storageKey)) } catch {}
  const criteria={}
  for(const [skill,keys] of Object.entries(rubrics)){
    criteria[skill]=Object.fromEntries(keys.map(k=>[k,number(saved?.criteria?.[skill]?.[k])]))
  }
  const words=[]
  if(Array.isArray(saved?.words)){
    for(const item of saved.words.slice(0,256)){
      const word=normal(item?.word)
      if(validWord(word)&&number(item?.misses)&&Number.isFinite(item.score))
        words.push({word,misses:item.misses,forgotten:number(item.forgotten),score:item.score})
    }
  }
  return {version:1,criteria,words}
}

function writeIndex(index) {
  try {
    const raw=JSON.stringify(index)
    if(localStorage.getItem(storageKey)!==raw) localStorage.setItem(storageKey,raw)
    return true
  } catch { return false }
}

export function logWeakness(skill,criteria) {
  if(!Object.hasOwn(rubrics,skill)||!Array.isArray(criteria)) return false
  const index=readIndex()
  const fields=rubrics[skill].filter(c=>criteria.includes(c))
  if(!fields.length) return false
  for(const field of fields) index.criteria[skill][field]++
  return writeIndex(index)
}

function aggregate(state) {
  const rows=new Map(), now=Date.now()
  function row(word) {
    if(!rows.has(word)) rows.set(word,{misses:0,forgotten:0,at:0,legacy:new Set()})
    return rows.get(word)
  }
  for(const [day,list] of Object.entries(state.wrongDays||{})){
    for(const word of list) row(normal(word)).legacy.add(day)
  }
  for(const e of state.history||[]){
    const entry=row(normal(e.word))
    if(e.rating===3){
      entry.legacy.delete(e.day)
      entry.misses++
      if(entry.last===1) entry.forgotten++
      entry.at=Math.max(entry.at,number(e.at))
    }
    entry.last=e.rating
  }
  for(const word of Object.keys(state.errors||{})) row(normal(word))
  for(const [word,card] of Object.entries(state.cards||{})){
    if(card?.rating===3) row(normal(word))
  }
  const result=[]
  for(const [word,entry] of rows){
    if(!validWord(word)) continue
    const errors=number(state.errors?.[word])
    const last=state.cards?.[word]?.rating??entry.last
    const active=!!errors||last===3
    const misses=Math.max(errors,entry.misses+entry.legacy.size,active?1:0)
    if(!misses || (!active && misses===1 && last===1)) continue
    const age=entry.at?Math.max(0,now-entry.at)/86400000:Infinity
    const score=(active?4:0)+2*Math.log2(1+misses)+Math.min(4,entry.forgotten)+2/(1+age/7)
    result.push({word,misses,forgotten:entry.forgotten,score:Math.round(100*score)/100})
  }
  return result.sort((a,b)=>b.score-a.score||b.misses-a.misses).slice(0,256)
}

export function syncWeakness(state) {
  const index=readIndex()
  if(state&&(state.history||state.errors||state.wrongDays||state.cards)){
    index.words=aggregate(state)
    writeIndex(index)
  }
  return index
}

function summary(index,skill) {
  const counters=index.criteria[skill]||{}
  const items=Object.keys(counters).filter(k=>counters[k]).sort((a,b)=>counters[b]-counters[a])
    .map(k=>k+' '+labels[k]+' '+counters[k]+' 次')
  if(index.words.length){
    const repeated=index.words.filter(w=>w.misses>1).length
    items.push('薄弱词 '+index.words.length+' 个，其中重复答错 '+repeated+' 个')
  }
  return items.length?items.join('，')+'。':'暂无本地薄弱项记录。'
}

export function weakWords(state,deck) {
  const index=syncWeakness(state)
  const pool=new Map(deck.map(w=>[normal(w.word),w]))
  const selected=[], topics=new Map()
  for(const {word,score} of index.words){
    const w=pool.get(word)
    if(!w) continue
    selected.push(w)
    pool.delete(word)
    if(w.topic) topics.set(w.topic,(topics.get(w.topic)||0)+score)
    if(selected.length===15) break
  }
  if(!selected.length||selected.length>=10) return selected
  const related=[...pool.values()].sort((a,b)=>(topics.get(b.topic)||0)-(topics.get(a.topic)||0))
  return selected.concat(related.slice(0,10-selected.length))
}

const stop=new Set(('the a an or and to of in from with on is am be was are as by it that this these those for '
  +'i me you we my our do does can could would should more some people their about think discuss give both '
  +'views own opinion others have has had how what where your when why than will also not most very help use').split(' '))
function tokens(value) {
  const words=normal(value).match(/[a-z][a-z0-9]*/g)||[]
  return words.filter(w=>!stop.has(w)).map(w=>w==='working'?'work':w==='buses'?'bus':w.length>4&&w.endsWith('ies')?w.slice(0,-3)+'y':
    w.length>3&&/[^sui]s$/.test(w)?w.slice(0,-1):w)
}

// A small topic lexicon lets coaching expand a question without loading the
// 3,080-word context corpus. Word lookups instead expand the entry's own aliases.
const families=[
  'education school college university pupil student teacher teaching learning classroom curriculum tuition academic',
  'environment environmental pollution carbon emission wildlife climate forest sustainable ecosystem biodiversity recycling conservation habitat warming species',
  'technology digital internet computer smartphone online software automation artificial intelligence device algorithm broadband',
  'transport transportation traffic commute commuter congestion car bus railway bicycle cycling driving road vehicle subway public',
  'health healthcare medical hospital patient exercise sport fitness diet disease obesity nutrition treatment healthy medicine',
  'work employment job career company employee employer workplace salary office recruitment unemployment',
  'economy economic business cost income trade investment consumer spending finance money price inflation',
  'cities urban housing accommodation countryside hometown rural town suburb apartment rent affordable',
  'culture tradition cultural heritage art museum language music reading history literature',
  'travel tourism tourist trip holiday journey destination visitor',
  'society social inequality population poverty equality',
  'community neighbour neighbourhood friend',
  'family parent child children relationship relative',
  'leisure free relax hobby pastime unwind',
  'policy government law regulation crime prison',

  'research science scientific evidence experiment study scientist',
  'trend graph table chart comparison percentage figure proportion growth increase decline rise data diagram statistic'
].map(group=>new Set(tokens(group)))

function buildIndex(rows) {
  const entries=[], postings=new Map(), exact=new Map(), topics=new Map()
  const parts=rows[0]?.headword?new Map(words.map(w=>[normal(w.word),w.pos])):null
  let length=0
  for(const doc of rows){
    if(!doc?.id) continue
    const head=normal(doc.headword), topic=normal(doc.topic)
    const aliases=(doc.synonyms||[]).map(normal)
    const terms=tokens([head,head,topic,...aliases,doc.ielts_context,doc.basic_expr,
      doc.band75_expr,doc.sample_sentence,doc.descriptor,doc.upgrade_tip].join(' '))
    const entry={doc,head,topic,aliases,pos:parts?.get(head),length:terms.length,terms:new Set(terms)}
    entries.push(entry)
    if(head) exact.set(head,entry)
    if(topic){
      if(!topics.has(topic)) topics.set(topic,[])
      topics.get(topic).push(entry)
    }
    length+=terms.length
    for(const token of terms){
      if(!postings.has(token)) postings.set(token,new Map())
      const list=postings.get(token)
      list.set(entry,(list.get(entry)||0)+1)
    }
  }
  return {entries,postings,exact,topics,mean:length/entries.length||1}
}

// BM25 with distinct query terms so a repeated phrase does not dominate a prompt.
function lexical(index,queries) {
  const scores=new Map(), weights=new Map()
  for(const [terms,weight] of queries){
    for(const t of terms) weights.set(t,Math.max(weight,weights.get(t)||0))
  }
  for(const [token,weight] of weights){
    const docs=index.postings.get(token)
    if(!docs) continue
    const idf=Math.log(1+(index.entries.length-docs.size+.5)/(docs.size+.5))
    for(const [entry,tf] of docs){
      const norm=1.2*(.25+.75*entry.length/index.mean)
      const score=weight*idf*tf*2.2/(tf+norm)
      scores.set(entry,(scores.get(entry)||0)+score)
    }
  }
  return scores
}

function rankWords(index,word,profile,band) {
  const target=index.exact.get(normal(word))
  if(!target) return []
  const query=tokens(target.head), expansion=tokens(target.aliases.join(' '))
  const context=tokens(target.doc.ielts_context).filter(t=>!query.includes(t))
  const scores=lexical(index,[[query,1],[expansion,.55],[context,.24]])
  const personal=new Map(profile.words.map(w=>[w.word,Math.min(3,w.score*.3)]))
  const candidates=new Set([...scores.keys(),...(index.topics.get(target.topic)||[])])
  candidates.delete(target)
  const ranked=[]
  for(const entry of candidates){
    const related=target.aliases.includes(entry.head)
    if(target.pos&&entry.pos&&target.pos!==entry.pos&&
      (related||entry.aliases.includes(target.head)))continue
    const overlap=target.aliases.some(alias=>entry.aliases.includes(alias))
    const topic=entry.topic===target.topic?4:0
    const level=1/(1+Math.abs(Number(entry.doc.band)-band))||0
    const score=(scores.get(entry)||0)+(related?16:overlap?6:entry.aliases.includes(target.head)?2:0)+topic+level+(personal.get(entry.head)||0)
    ranked.push({doc:entry.doc,score})
  }
  ranked.sort((a,b)=>b.score-a.score)
  return [target.doc,...ranked.slice(0,2).map(r=>r.doc)]
}

function selectDescriptors(index,skill,band) {
  // Exact skill and criterion are hard filters. Prefer the higher reference
  // when the target lies exactly between two published bands.
  return rubrics[skill].flatMap(criterion=>{
    const refs=index.entries.filter(({doc})=>doc.skill===skill&&doc.criterion===criterion&&Number.isFinite(+doc.band))
    refs.sort((a,b)=>Math.abs(a.doc.band-band)-Math.abs(b.doc.band-band)||b.doc.band-a.doc.band)
    return refs.length?[refs[0].doc]:[]
  })
}

function rankPhrases(index,{text,topic,skill},profile) {
  const prompt=new Set(tokens(topic)), body=new Set(tokens(text))
  const clean=s=>' '+normal(s).replace(/[^a-z0-9]+/g,' ').trim()+' '
  const question=clean(topic), draft=clean(text)
  const related=new Set(), weights=new Map()
  for(const group of families){
    const hits=[...group].filter(t=>prompt.has(t))
    const count=[...group].filter(t=>body.has(t)).length
    const weight=Math.min(4,hits.length)*4+Math.min(3,count)
    if(weight){
      weights.set(group.values().next().value,weight)
      for(const t of group) related.add(t)
    }
  }
  const scores=lexical(index,[[prompt,1.5],[body,.5],[related,.1]])
  const weak=new Map(profile.words.map(w=>[w.word,Math.min(2,w.score*.2)]))
  let best=null, high=-Infinity
  for(const entry of index.entries){
    const {doc,terms}=entry
    if(doc.skill && doc.skill!==skill) continue
    const tags=tokens(entry.topic)
    const match=tags.some(tag=>prompt.has(tag))?1:0
    const topicBoost=Math.max(0,...tags.map(tag=>weights.get(tag)||0))
    const task=skill==='writing_task1' && entry.topic==='trends' && weights.has('trend')?12:0
    const personal=Math.max(0,...[...terms].map(t=>weak.get(t)||0))
    const phrase=clean(doc.basic_expr)
    const direct=phrase.trim() && question.includes(phrase)?12:phrase.trim() && draft.includes(phrase)?5:0
    // Multi-word topic cues distinguish connectivity from education access.
    const phraseHit=doc.keywords?.some(k=>question.includes(clean(k)))?8:0
    const score=(scores.get(entry)||0)+match+topicBoost+task+personal+direct+phraseHit+(entry.topic==='general' ? .05 : 0)
    if(score>high){high=score;best=doc}
  }
  return best?[best]:[]
}

// Only build the requested indexes. Failed offline reads may be retried later.
const indexes=new Map()
function corpus(name) {
  if(!indexes.has(name)){
    const task=loadCorpus(name).then(buildIndex).catch(()=>{
      indexes.delete(name)
      return null
    })
    indexes.set(name,task)
  }
  return indexes.get(name)
}

export async function wordEvidence(word,state) {
  if(!normal(word)) return []
  const index=await corpus('synonyms_corpus')
  return index?rankWords(index,word,syncWeakness(state),Number(state?.plan?.score)||7):[]
}

export async function coachEvidence({text='',topic='',skill,band,state}={}) {
  if(!Object.hasOwn(rubrics,skill)) return {descriptors:[],collocations:[],weaknesses:''}
  const [refs,phrases]=await Promise.all([corpus('band_descriptors'),corpus('collocations_templates')])
  const profile=syncWeakness(state)
  const subject=skill==='speaking'?'speaking':'writing'
  const target=Number(band)||state?.plan?.targets?.[subject]||state?.plan?.score||7
  return {
    descriptors:refs?selectDescriptors(refs,skill,target):[],
    collocations:phrases?rankPhrases(phrases,{text,topic,skill},profile):[],
    weaknesses:summary(profile,skill)
  }
}
