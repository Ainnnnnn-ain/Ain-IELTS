import {builtInId} from './trail.js'
import {freshExtras,restoreExtras} from './continuity.js'
import {normalizePlan} from './plan.js'
export function day(offset=0,now=new Date()){
  const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()+offset)
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
export const initial=()=>({...freshExtras(),version:3,cards:{},daily:{},books:[],goal:20,xp:0,errors:{},wrongDays:{},theme:'light',accent:'GB',plan:null,unlocked:0,bookmarks:[]})
const ladder=[1,2,4,7,15,30]
export function schedule(card={},rating,now=new Date()){
  if(![1,2,3].includes(rating))throw Error('请选择记忆程度')
  const last=day(0,now), repeat=card.last===last
  if(repeat&&card.rating===1&&rating===1)return {...card}
  const carry=repeat&&card.priority>0
  const priority=rating===3?2:rating===2?1:carry?card.priority:0
  const reps=rating===1?(carry?1:(card.reps||0)+1):0
  const ease=Math.min(2.7,Math.max(1.3,(card.ease||2.5)+(rating===1?(carry?0:.05):rating===2?-.15:-.35)))
  const interval=rating===3?0:rating===2?1:ladder[reps-1]??Math.min(365,Math.round(Math.max(30,card.interval||30)*ease))
  return {last,interval,due:day(interval,now),priority,reps,rating,ease:+ease.toFixed(2),mastered:!!card.mastered||rating===1}
}
export const plan=schedule
export function reviewQueue(cards,deck,now=day()){
  return deck.filter(w=>cards[id(w)]?.due<=now).sort((a,b)=>{
    const x=cards[id(a)],y=cards[id(b)]
    return (y.priority||0)-(x.priority||0)||x.due.localeCompare(y.due)
  })
}
export function requeue(session,w,rating){
  if(rating===1)return
  const {arr,i,fuzzy}=session
  if(rating===2){
    if(fuzzy.has(id(w)))return
    fuzzy.add(id(w))
    arr.splice(Math.max(i+2,Math.ceil((arr.length+i+1)/2)),0,w)
  }else arr.splice(i+2,0,w)
}
export function updateGoal(s,n,date=day()){
  if(!Number.isInteger(n)||n<1||n>100)throw Error('请输入 1 到 100 之间的整数')
  s.goal=n
  const log=s.daily[date]
  if(log&&log.list.length>=n&&!log.done){log.done=true;s.xp+=20}
}
export function streak(s,now=new Date()){
  const counts=d=>s.daily[d]?.done||s.calendar?.protected[d]
  let n=0,off=counts(day(0,now))?0:1
  while(counts(day(-off-n,now))) n++
  return n
}
export const id=w=>w.word.trim().toLowerCase()
export const safeWord=x=>typeof x==='string'&&/^[a-zA-Z][a-zA-Z’' -]{0,70}$/.test(x)&&!Object.hasOwn(Object.prototype,x.toLowerCase())
export function learn(s,w,rating,mode='read',now=new Date()){
  const k=id(w),today=day(0,now),prev=s.cards[k]
  const next=plan(prev,rating,now)
  if(!['read','listen','write'].includes(mode))throw Error('未知练习类型')
  const log=s.daily[today]??={list:[],done:false,newWords:[]}
  log.newWords??=[]
  if(!prev&&!log.newWords.includes(k))log.newWords.push(k)
  if(rating===3){
    s.errors[k]=(s.errors[k]||0)+1
    const list=s.wrongDays[today]??=[]
    if(!list.includes(k))list.push(k)
  }else if(rating===1){
    delete s.errors[k]
    if(!log.list.includes(k)){log.list.push(k);s.xp+=10}
    updateGoal(s,s.goal,today)
  }
  s.cards[k]=next
  s.history.push({word:k,day:today,at:now.getTime(),rating,mode,due:next.due})
  if(s.retests[k]<=now.getTime())delete s.retests[k]
}
export function optionsFor(pool,kind){
  const seen=new Set()
  return pool.filter(w=>{
    if(kind==='syn'&&!w.syn?.length)return false
    const label=(kind==='syn'?w.syn[0]:w.zh).trim().toLowerCase()
    if(!label||seen.has(label))return false
    seen.add(label)
    return true
  })
}
function csv(text){
  const rows=[]; let q=false,v='',row=[]
  for(let i=0;i<text.length;i++){
    const c=text[i]
    if(c==='"'){
      if(q&&text[i+1]==='"'){v+='"';i++}else q=!q
    }else if(!q&&(c===','||c==='\t'||c==='\n')){
      row.push(v.trim());v=''
      if(c==='\n'){rows.push(row);row=[]}
    }else v+=c
  }
  if(q)throw Error('CSV 引号不成对')
  if(v||row.length)rows.push([...row,v.trim()])
  return rows
}
const clean=v=>typeof v==='string'?v.trim().slice(0,600):''
export function parseBook(text,name='words.txt',stored=false){
  if(!stored&&text.length>3000000)throw Error('单次导入请控制在 3 MB 内')
  text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trim()
  let rows
  if(/\.json$/i.test(name)){
    const src=JSON.parse(text)
    rows=Array.isArray(src)?src:src?.words
    if(!Array.isArray(rows))throw Error('请选择 JSON 数组或包含 words 的对象')
  }else if(/\.csv$/i.test(name)){
    rows=csv(text)
    if(/^(word|单词|英文)$/i.test(rows[0]?.[0])){
      const cols=rows.shift().map(c=>({单词:'word',英文:'word',中文:'zh',释义:'zh',例句:'example',翻译:'cn'}[c]||c))
      rows=rows.map(r=>Object.fromEntries(cols.map((c,i)=>[c,r[i]])))
    }
  }else rows=text.split('\n').map(line=>{
    const parts=line.split(/\t|\s*[,，:：|]\s*|\s+[-—]\s+| {2,}/)
    if(parts.length>1)return parts
    const m=line.trim().match(/^([a-zA-Z'’ -]+?)\s+(.+)$/)
    return m?.slice(1)||[]
  })
  const out=new Map()
  for(const item of rows){
    if(!item)continue
    const a=Array.isArray(item)?Object.fromEntries(['word','zh','example','cn','syn','coll','root','hook','skill','topic'].map((c,i)=>[c,item[i]])):item
    const word=clean(a.word||a.en),zh=clean(a.zh||a.meaning||a.translation||a.definition)
    if(!safeWord(word)||!zh)continue
    const syn=(Array.isArray(a.syn)?a.syn:clean(a.syn||a.synonyms).split(/[;；|]/)).map(clean).filter(Boolean).slice(0,8)
    out.set(word.toLowerCase(),{word,zh,syn,...Object.fromEntries(['example','cn','coll','root','hook','skill','topic'].map(k=>[k,clean(a[k])]))})
    if(out.size>5000)throw Error('每本词书最多 5000 词')
  }
  if(!out.size)throw Error('未找到有效的英文单词和中文释义，请核对格式')
  return [...out.values()]
}
// All entry points (startup, preview, import and undo) share this migration.
// A personal book can legitimately introduce a retired spelling as its own ID.
function mergeSpellings(s,check){
  const personal=new Set(s.books.flatMap(b=>b.words.map(id)))
  const key=k=>personal.has(k)?k:builtInId(k)
  const unique=keys=>[...new Set(keys.map(key))]
  for(const [old,card] of Object.entries(s.cards)){
    const k=key(old)
    if(k===old)continue
    const other=s.cards[k]
    // Use the latest review. On the same day prefer the earlier due date.
    const chosen=!other||card.last>other.last||(card.last===other.last&&card.due<other.due)?card:other
    s.cards[k]={...chosen,mastered:!!(card.mastered||other?.mastered)}
    delete s.cards[old]
  }
  for(const [old,count] of Object.entries(s.errors)){
    const k=key(old)
    if(k===old)continue
    const sum=(s.errors[k]||0)+count
    check(Number.isSafeInteger(sum))
    s.errors[k]=sum
    delete s.errors[old]
  }
  for(const [old,at] of Object.entries(s.retests)){
    const k=key(old)
    if(k===old)continue
    s.retests[k]=Math.min(s.retests[k]??at,at)
    delete s.retests[old]
  }
  for(const e of s.history)e.word=key(e.word)
  for(const d of Object.values(s.daily)){
    d.list=unique(d.list)
    d.newWords=unique(d.newWords)
  }
  for(const day of Object.keys(s.wrongDays))s.wrongDays[day]=unique(s.wrongDays[day])
  s.bookmarks=unique(s.bookmarks)
  if(s.spread)s.spread.words=unique(s.spread.words)
  for(const r of Object.values(s.runs)){
    // Requeued cards and practice answers use positional indexes.
    r.ids=r.ids.map(key)
    if(r.reviews)r.reviews=unique(r.reviews)
    if(r.fuzzy)r.fuzzy=unique(r.fuzzy)
  }
}

export function restore(obj){
  if(!obj||![1,2,3].includes(obj.version)||!Array.isArray(obj.books)||!Number.isInteger(obj.goal)||obj.goal<1||obj.goal>100||!Number.isSafeInteger(obj.xp)||obj.xp<0)throw Error('备份版本或格式不正确')
  const result=initial()
  result.goal=obj.goal;result.xp=obj.xp
  result.plan=normalizePlan(obj.plan)
  if(Number.isSafeInteger(obj.unlocked)&&obj.unlocked>=0)result.unlocked=obj.unlocked
  if(Array.isArray(obj.bookmarks))result.bookmarks=[...new Set(obj.bookmarks.filter(safeWord))]
  const legacy=obj.version===1
  if(obj.theme==='dark')result.theme='dark'
  if(obj.accent==='US')result.accent='US'
  const date=v=>{
    if(typeof v!=='string'||!/^\d{4}-\d\d-\d\d$/.test(v))return false
    const d=new Date(v+'T00:00:00Z')
    return Number.isFinite(+d)&&d.toISOString().slice(0,10)===v
  }
  const list=v=>Array.isArray(v)&&v.every(safeWord)
  function check(ok){if(!ok)throw Error('学习记录损坏，未覆盖当前进度')}
  for(const group of [obj.cards,obj.daily,obj.errors,obj.wrongDays])check(group&&typeof group==='object'&&!Array.isArray(group))
  if(obj.version===3){
    check(list(obj.bookmarks)&&Number.isSafeInteger(obj.unlocked)&&obj.unlocked>=0&&obj.unlocked<120)
    check(['dark','light'].includes(obj.theme)&&['US','GB'].includes(obj.accent))
  }
  for(const [k,v] of Object.entries(obj.cards)){
    check(safeWord(k)&&date(v.last)&&date(v.due)&&Number.isFinite(v.ease)&&[1,2,3,4].includes(v.rating)&&[v.reps,v.interval].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=365000))
    check(legacy||v.rating!==4)
    result.cards[k]={last:v.last,due:v.due,ease:v.ease,reps:v.reps,interval:v.interval,
      rating:legacy?(v.rating===1?3:1):v.rating,priority:legacy?(v.rating===1?2:0):([1,2].includes(v.priority)?v.priority:0),
      mastered:v.mastered===true||(legacy?v.rating>1:v.rating===1)}
  }
  function normalized(words){
    const keys=words.map(w=>w.trim().toLowerCase())
    const distinct=[...new Set(keys)]
    check(obj.version!==3||distinct.length===words.length)
    return distinct
  }
  const prior=new Set()
  for(const [k,v] of Object.entries(obj.daily).sort(([a],[b])=>a.localeCompare(b))){
    check(date(k)&&list(v.list)&&typeof v.done==='boolean'&&(v.newWords==null||list(v.newWords)))
    const credited=normalized(v.list)
    const newWords=v.newWords?normalized(v.newWords):credited.filter(w=>!prior.has(w))
    credited.forEach(w=>{
      prior.add(w)
      if(legacy&&result.cards[w])result.cards[w].mastered=true
    })
    result.daily[k]={list:credited,done:v.done,newWords}
  }
  for(const [k,v] of Object.entries(obj.errors)){check(safeWord(k)&&Number.isSafeInteger(v)&&v>=0);result.errors[k]=v}
  for(const [k,v] of Object.entries(obj.wrongDays)){check(date(k)&&list(v));result.wrongDays[k]=normalized(v)}
  result.books=obj.books.map(b=>{
    check(b&&Array.isArray(b.words)&&typeof b.name==='string'&&b.name.length<=600)
    const words=parseBook(JSON.stringify(b.words),'book.json',true)
    check(words.length===b.words.length)
    return {name:clean(b.name),words}
  })
  Object.assign(result,restoreExtras(obj,safeWord,date))
  mergeSpellings(result,check)
  return result
}
