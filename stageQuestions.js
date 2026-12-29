// Stable prompts and option positions allow a saved challenge to resume.
const variants = {
  enrol:'enroll', fibre:'fiber', sceptical:'skeptical', dialogue:'dialog', rumour:'rumor', harbour:'harbor',
  tumour:'tumor', endeavour:'endeavor', enrolment:'enrollment', defence:'defense',
  theatre:'theater', flavour:'flavor', odour:'odor', licence:'license', catalogue:'catalog',
  monologue:'monolog', tyre:'tire', labour:'labor', honour:'honor', humour:'humor',
  neighbourhood:'neighborhood', litre:'liter', manoeuvre:'maneuver', programme:'program',
  neighbor:'neighbour', metre:'meter', enroll:'enrol', enquire:'inquire', inquire:'enquire',
  memorise:'memorize', neighboring:'neighbouring', meagre:'meager', favourable:'favorable',
  honourable:'honorable', fertiliser:'fertilizer', urbanisation:'urbanization',
  pedestrianisation:'pedestrianization', cancellation:'cancelation', behaviour:'behavior'
}
const confusions = [
  ['adapt','adopt'], ['effect','affect'], ['access','assess'], ['assure','insure','ensure'],
  ['persecute','prosecute'], ['economic','economical'], ['devise','device'],
  ['migration','immigration','emigration']
]
const normalize = x => String(x??'').normalize('NFKC').replace(/[’‘]/g,"'").trim().replace(/\s+/g,' ').toLowerCase()
const mask = '______'
function occurrence(text,word) {
  const escaped=word.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&')
  const hits=[...text.matchAll(new RegExp('\\b'+escaped+'\\b','gi'))]
  if (hits.length!==1) return null
  const i=hits[0].index
  return {before:text.slice(0,i),after:text.slice(i+word.length)}
}

function phrase(w) {
  const part=occurrence(w.coll||'',w.word)
  if (!part) return null
  const left=part.before.trim(), right=part.after.trim()
  // For "reach a peak of", leave the less informative preposition in place.
  if (left && (!right || /^(of|to|on|in|with|by|at|for)$/i.test(right))) {
    return {side:'left',answer:left,prompt:mask+' '+w.word+part.after}
  }
  return right ? {side:'right',answer:right,prompt:part.before+w.word+' '+mask} : null
}

function hash(value) {
  let n=0
  for (const char of value) n=(Math.imul(31,n)+char.charCodeAt(0))>>>0
  return n
}

function meaning(w) {
  return (w.zh||'').replace(/^[a-z]+\.\s*/i,'').split(/[，,、；;]/).map(v=>v.trim()).filter(Boolean)
}

// Avoid known synonyms, overlapping senses and alternative spellings. A
// near-spelling distractor is useful only if it is a different word.
function choices(q,w,index,pool,alias,fragment) {
  const seed=hash(w.word+'|'+index+'|'+q.kind)
  const avoid=new Set([w.word,...w.syn,alias,...q.accepts].map(normalize))
  const senses=meaning(w)
  const used=new Set([normalize(q.answer)])
  const other=[]
  function add(v,sameClass=true) {
    if (!v || (sameClass && v.pos!==w.pos)) return
    const key=normalize(v.word)
    if (avoid.has(key) || avoid.has(variants[key]) || v.syn?.some(t=>avoid.has(normalize(t)))) return
    if (meaning(v).some(t=>senses.includes(t))) return
    let label=v.word
    if (q.kind==='listen') label=v.zh
    if (q.kind==='synonym') label=v.syn?.[0]
    if (fragment) {
      const x=phrase(v)
      if (!x || x.side!==fragment.side) return
      label=x.answer
      if (normalize(label)[0]===normalize(q.answer)[0]) return
    }
    const value=normalize(label)
    if (!value || used.has(value) || avoid.has(value)) return
    used.add(value)
    other.push({label,word:v.word,zh:v.zh})
  }
  if (q.kind==='distinguish') {
    const family=confusions.find(group=>group.includes(w.word))
    for (const word of family||[]) if (word!==w.word) add(pool.find(x=>x.word===word),false)
  }
  for (let pass=0; pass<3 && other.length<3; pass++) {
    for (let j=0; j<pool.length && other.length<3; j++) {
      const v=pool[(j+seed)%pool.length]
      if (!pass && q.kind==='distinguish' && v.word[0]!==w.word[0]) continue
      if (!pass && q.kind!=='distinguish' && v.topic!==w.topic) continue
      add(v,pass<2)
    }
  }
  if (q.kind==='distinguish' && other.length) {
    q.explanation+=' 容易混淆的 '+other[0].word+' 表示「'+meaning(other[0]).join('，')+'」。'
  }
  if (other.length) {
    q.options=other.map(x=>x.label)
    q.options.splice((seed>>>7)%(q.options.length+1),0,q.answer)
  }
  return q
}

export function stageQuestion(stage,w,index,pool,context=null) {
  if (![1,2,3,4].includes(stage) || !w?.word || !Number.isInteger(index) || index<0) {
    throw Error('关卡或词卡无效')
  }
  const word=w.word
  const hit=normalize(context?.word)===normalize(word) && typeof context.ielts_context==='string'
    && occurrence(context.ielts_context,word) ? context : null
  const sentence=hit?.ielts_context || w.example || w.coll
  const parts=occurrence(sentence,word) || {before:'',after:''}
  const cloze=parts.before+mask+parts.after
  const alias=hit?.synonyms?.find(t=>typeof t==='string' && normalize(t) && normalize(t)!==normalize(word)) || w.syn[0]
  const meaningHint=hit ? w.zh : w.cn || w.zh
  const explanation=word+' · '+w.zh+'。'+sentence+(hit?.exam_trap?' '+hit.exam_trap:'')
  const q={kind:'',title:'',prompt:cloze,hint:meaningHint,options:[],answer:word,audio:false,explanation,mode:'read',accepts:[]}
  const odd=index%2===1
  const choose=fragment=>choices(q,w,index,pool,alias,fragment)
  if (stage===1) {
    if (!odd) {
      Object.assign(q,{kind:'listen',title:'听音辨义',audio:true,mode:'listen',answer:w.zh,
        hint:'听单词，结合句意选出对应的中文释义。'})
      return choose()
    }
    const partial=Array.from(word,(c,i)=>i%2 && /[a-z]/i.test(c)?'_':c).join(' ')
    return {...q,kind:'complete',title:'字母补全',mode:'write',
      hint:w.zh+' · '+partial+' · 请写出完整单词。'}
  }
  if (stage===2) {
    if (!odd) {
      Object.assign(q,{kind:'synonym',title:'同义速配',prompt:sentence,answer:alias,
        hint:'哪一项最接近 '+word+' 在句中的含义？',explanation:word+' ≈ '+alias+'。'+explanation})
    } else {
      Object.assign(q,{kind:'distinguish',title:'干扰词辨析',
        hint:'选出符合句意的词。近义提示 '+alias+' · '+w.zh})
    }
    return choose()
  }
  if (stage===3) {
    const fragment=odd && phrase(w)
    if (fragment) {
      Object.assign(q,{kind:'collocation',title:'搭配组合',prompt:fragment.prompt,answer:fragment.answer,
        hint:(w.collZh||w.zh)+' · 缺失部分以 '+fragment.answer[0].toUpperCase()+' 开头。',
        explanation:w.coll+(w.collZh?' · '+w.collZh:'')+'。'+sentence})
      return choose(fragment)
    }
    Object.assign(q,{kind:'cloze',title:'语境完形',hint:'根据句意选择填空词。'+meaningHint})
    return choose()
  }
  if (!odd) {
    return {...q,kind:'dictate',title:'单词听写',audio:true,mode:'listen',
      hint:'听录音，写出句中缺失的单词。'+w.zh,accepts:variants[word]?[variants[word]]:[]}
  }
  // Brackets are meaning cues, not a claim that a synonym can replace a
  // word verbatim in every grammatical construction.
  return {...q,kind:'rewrite',title:'句子同义改写',mode:'write',
    prompt:parts.before+'〔'+alias+'〕'+parts.after,
    hint:'用一个 '+word[0].toUpperCase()+' 开头、共 '+word.length+' 个字母的词表达括号里的意思。输入替换词或改写后的整句。',
    explanation:alias+' → '+word+'。'+explanation,accepts:[sentence]}
}

// Align insertions and omissions instead of marking an entire suffix wrong.
function markLetters(expected,typed) {
  const a=Array.from(expected), b=Array.from(typed)
  const costs=Array.from({length:a.length+1},()=>new Uint16Array(b.length+1))
  for (let i=0;i<=a.length;i++) costs[i][0]=i
  for (let j=0;j<=b.length;j++) costs[0][j]=j
  const swapped=(i,j)=>i>1 && j>1 && a[i-1]===b[j-2] && a[i-2]===b[j-1]
  for (let i=1;i<=a.length;i++) for (let j=1;j<=b.length;j++) {
    const distance=Math.min(costs[i-1][j]+1,costs[i][j-1]+1,costs[i-1][j-1]+Number(a[i-1]!==b[j-1]))
    costs[i][j]=swapped(i,j) ? Math.min(distance,costs[i-2][j-2]+1) : distance
  }
  const out=[]
  let i=a.length,j=b.length
  while (i || j) {
    const cost=costs[i][j]
    if (i && j && a[i-1]===b[j-1]) {
      out.push({char:a[--i],wrong:false}); j--
    } else if (swapped(i,j) && cost===costs[i-2][j-2]+1) {
      out.push({char:a[--i],wrong:true},{char:a[--i],wrong:true}); j-=2
    } else if (i && j && cost===costs[i-1][j-1]+1) {
      out.push({char:a[--i],wrong:true}); j--
    } else if (i && cost===costs[i-1][j]+1) {
      out.push({char:a[--i],wrong:true})
    } else {
      out.push({char:b[--j],wrong:true})
    }
  }
  return out.reverse()
}

export function checkStageAnswer(q,input) {
  const clean=value=>q.kind==='rewrite' ? normalize(value).replace(/[.?!]$/,'') : normalize(value)
  const typed=clean(input)
  const accepted=[q.answer,...(q.accepts||[])].map(clean)
  const correct=typed!=='' && accepted.includes(typed)
  if (q.options?.length) return {correct,letters:[]}
  const full=q.kind==='rewrite' && typed.includes(' ') && accepted[1]
  const expected=full || accepted[0]
  const letters=correct ? Array.from(typed,char=>({char,wrong:false}))
    : markLetters(expected.slice(0,600),typed.slice(0,601))
  return {correct,letters}
}
