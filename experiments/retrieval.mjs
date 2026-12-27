import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {words} from '../words.js'
import {wordEvidence} from '../rag.js'
import {buildIndex,rankWords} from './legacy-rank.mjs'

const data=readFileSync(new URL('../materials/synonyms_corpus.json',import.meta.url),'utf8')
const corpus=JSON.parse(data)
const cards=new Map(words.map(w=>[w.word,w]))
const order=(value)=>createHash('sha256').update('ain-20261228/'+value).digest('hex')
const sample=(rows,n)=>rows.map(x=>[order(x.headword),x]).sort(([a],[b])=>a<b?-1:a>b?1:0).slice(0,n).map(x=>x[1])

// No ranks or output labels enter the sample. The two diagnostic groups exclude
// the uniform sample. Each contains only queries with a direct alias in the deck.
export function queries(){
  const uniform=sample(corpus,40)
  const used=new Set(uniform)
  const mixed=[],same=[]
  for(const doc of corpus){
    if(used.has(doc))continue
    const aliases=doc.synonyms.map(s=>cards.get(s)).filter(Boolean)
    if(!aliases.length)continue
    const risk=aliases.some(w=>w.pos!==cards.get(doc.headword).pos)
    ;(risk?mixed:same).push(doc)
  }
  return {uniform,linked:sample(same,24),mixed:sample(mixed,24)}
}

export async function rankPairs(){
  const legacy=buildIndex(corpus)
  const rows=[]
  // Keep Node's optional localStorage isolated from any host data.
  const storage=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  const bundled=globalThis.AIN_CORPORA
  try{
    Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>null,setItem:()=>{}},configurable:true})
    globalThis.AIN_CORPORA={synonyms_corpus:data}
    for(const [stratum,items] of Object.entries(queries())){
      for(const {headword:q} of items){
        const before=rankWords(legacy,q,{words:[]},7)
        const after=await wordEvidence(q,{plan:{score:7}})
        for(const [arm,ranked] of [['A',before],['B',after]]){
          if(ranked.length!==3||ranked[0].headword!==q)throw Error('Unexpected result shape for '+q)
          ranked.slice(1).forEach(({headword:c},i)=>rows.push({stratum,q,arm,slot:i+1,c}))
        }
      }
    }
    return rows
  }finally{
    if(storage)Object.defineProperty(globalThis,'localStorage',storage)
    else delete globalThis.localStorage
    if(bundled===undefined)delete globalThis.AIN_CORPORA
    else globalThis.AIN_CORPORA=bundled
  }
}

// Collapse duplicates and hide arm, rank, stratum, alias links and frequency.
export function pool(rows){
  const keys=[...new Set(rows.map(r=>r.q+'|'+r.c))].sort()
  return keys.map(k=>{
    const [q,c]=k.split('|')
    return {q,c,querySense:cards.get(q).zh,queryPhrase:cards.get(q).coll,
      candidateSense:cards.get(c).zh,candidatePhrase:cards.get(c).coll}
  })
}

// The review sheet contains single-line cells without commas, so it is
// intentionally stricter than a general-purpose CSV reader.
function annotations(rows){
  const raw=readFileSync(new URL('./judgments.csv',import.meta.url),'utf8').trim().split(/\r?\n/)
  const fields=raw.shift().split(',')
  const pairs=pool(rows)
  if(raw.length!==pairs.length||fields.join(',')!=='q,c,querySense,queryPhrase,candidateSense,candidatePhrase,label,reason')
    throw Error('Refresh the judgment pool instead of imputing new labels.')
  const keyed=new Map()
  for(const [i,line] of raw.entries()){
    const cells=line.split(',')
    const row=Object.fromEntries(fields.map((k,j)=>[k,cells[j]]))
    if(cells.length!==fields.length||!['S','R','X'].includes(row.label)||!row.reason||
      Object.entries(pairs[i]).some(([k,v])=>row[k]!==v))
      throw Error('Re-check judgment or corpus drift at line '+(i+2))
    keyed.set(row.q+'|'+row.c,row)
  }
  return keyed
}

const count=(rows,fn)=>rows.filter(fn).length
const sum=(rows,k)=>rows.reduce((a,r)=>a+r[k],0)
const rate=(n,d)=>+(100*n/d).toFixed(2)

// Queries, not slots, are the resampling unit. Keep diagnostic strata fixed.
// The interval is descriptive of this sample, not traffic or a second judge.
function pairedInterval(rows,metric){
  let seed=20261228
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const groups=[...new Set(rows.map(r=>r.stratum))].map(k=>rows.filter(r=>r.stratum===k))
  const estimates=[]
  for(let n=0;n<10000;n++){
    let delta=0
    for(const group of groups)for(let i=0;i<group.length;i++){
      const r=group[Math.floor(rng()*group.length)]
      delta+=r['B'+metric]-r['A'+metric]
    }
    estimates.push(delta)
  }
  estimates.sort((a,b)=>a-b)
  return [rate(estimates[249],2*rows.length),rate(estimates[9749],2*rows.length)]
}

export async function evaluateRetrieval(){
  const pairs=await rankPairs(),gold=annotations(pairs)
  const slots=pairs.map(row=>{
    const {label,reason}=gold.get(row.q+'|'+row.c)
    return {...row,label,reason}
  })
  const paired=[...new Set(slots.map(r=>r.q))].map(q=>{
    const rows=slots.filter(r=>r.q===q)
    const record={stratum:rows[0].stratum,q}
    for(const arm of ['A','B']){
      const list=rows.filter(r=>r.arm===arm)
      record[arm+'1']=list[0].c
      record[arm+'2']=list[1].c
      for(const label of ['S','R','X'])record[arm+label]=count(list,r=>r.label===label)
    }
    return record
  })
  const totals=[],effects=[]
  for(const stratum of ['uniform','linked','mixed','all']){
    const set=paired.filter(x=>stratum==='all'||x.stratum===stratum)
    const queries=set.length,denominator=2*queries
    for(const arm of ['A','B']){
      const s=sum(set,arm+'S'),r=sum(set,arm+'R'),x=sum(set,arm+'X')
      totals.push({stratum,arm,queries,slots:denominator,S:s,R:r,X:x,
        precisionPct:rate(s,denominator),relatedPct:rate(s+r,denominator),offTopicPct:rate(x,denominator),
        anyX:count(set,v=>v[arm+'X']>0),anyS:count(set,v=>v[arm+'S']>0)})
    }
    for(const metric of ['S','X']){
      const a='A'+metric,b='B'+metric
      const [lo,hi]=pairedInterval(set,metric)
      effects.push({stratum,metric,queries,higher:count(set,v=>v[b]>v[a]),
        equal:count(set,v=>v[b]===v[a]),lower:count(set,v=>v[b]<v[a]),
        deltaPP:rate(sum(set,b)-sum(set,a),denominator),lo,hi})
    }
  }
  return {slots,paired,totals,effects}
}
