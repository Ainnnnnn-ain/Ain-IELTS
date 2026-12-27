// Frozen search path of rag.js at 07f5682, lines 10, 125-132, 157-222.
// The harness supplies an empty profile and the same corpus to both arms.
const normal=x=>typeof x==='string'?x.toLowerCase().trim().replace(/’/g,"'"):''
const stop=new Set(('the a an or and to of in from with on is am be was are as by it that this these those for '
  +'i me you we my our do does can could would should more some people their about think discuss give both '
  +'views own opinion others have has had how what where your when why than will also not most very help use').split(' '))
function tokens(value) {
  const words=normal(value).match(/[a-z][a-z0-9]*/g)||[]
  return words.filter(w=>!stop.has(w)).map(w=>w==='working'?'work':w==='buses'?'bus':w.length>4&&w.endsWith('ies')?w.slice(0,-3)+'y':
    w.length>3&&/[^sui]s$/.test(w)?w.slice(0,-1):w)
}
function buildIndex(rows) {
  const entries=[], postings=new Map(), exact=new Map(), topics=new Map()
  let length=0
  for(const doc of rows){
    if(!doc?.id) continue
    const head=normal(doc.headword), topic=normal(doc.topic)
    const aliases=(doc.synonyms||[]).map(normal)
    const terms=tokens([head,head,topic,...aliases,doc.ielts_context,doc.basic_expr,
      doc.band75_expr,doc.sample_sentence,doc.descriptor,doc.upgrade_tip].join(' '))
    const entry={doc,head,topic,aliases,length:terms.length,terms:new Set(terms)}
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
    const overlap=target.aliases.some(alias=>entry.aliases.includes(alias))
    const topic=entry.topic===target.topic?4:0
    const level=1/(1+Math.abs(Number(entry.doc.band)-band))||0
    const score=(scores.get(entry)||0)+(related?16:overlap?6:entry.aliases.includes(target.head)?2:0)+topic+level+(personal.get(entry.head)||0)
    ranked.push({doc:entry.doc,score})
  }
  ranked.sort((a,b)=>b.score-a.score)
  return [target.doc,...ranked.slice(0,2).map(r=>r.doc)]
}
export {buildIndex,rankWords}
