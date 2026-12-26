export function day(offset=0,now=new Date()){
  const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()+offset)
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
export const initial=()=>({version:1,cards:{},daily:{},books:[],goal:8,xp:0,errors:{},wrongDays:{},theme:'light',accent:'GB'})
export function schedule(card={},rating,now=new Date()){
  const q=[0,1,3,4,5][rating]
  if(!q) throw Error('请选择掌握程度')
  const reps=q>=3?(card.reps||0)+1:0
  const interval=reps<=1?1:reps===2?6:Math.round((card.ease||2.5)*card.interval)
  const ease=Math.max(1.3,(card.ease||2.5)+.1-(5-q)*(.08+(5-q)*.02))
  return {ease:+ease.toFixed(2),interval,due:day(interval,now),reps,last:day(0,now),rating}
}
export function streak(s){
  let n=0,off=s.daily[day()]?.done?0:1
  while(s.daily[day(-off-n)]?.done) n++
  return n
}
export const id=w=>w.word.trim().toLowerCase()
export const safeWord=x=>typeof x==='string'&&/^[a-zA-Z][a-zA-Z’' -]{0,70}$/.test(x)&&!Object.hasOwn(Object.prototype,x.toLowerCase())
export function learn(s,w,rating){
  const k=id(w),today=day(),prev=s.cards[k]
  const log=s.daily[today]??={list:[],done:false}
  if(rating===1){
    s.errors[k]=(s.errors[k]||0)+1
    const list=s.wrongDays[today]??=[]
    if(!list.includes(k))list.push(k)
  } else {
    delete s.errors[k]
    if(!log.list.includes(k)){log.list.push(k);s.xp+=10}
    if(log.list.length>=s.goal&&!log.done){log.done=true;s.xp+=20}
  }
  s.cards[k]=plan(prev,rating)
}
export function plan(prev,rating){
  const today=day()
  if(prev?.last===today&&prev.rating!==1&&rating!==1)return prev
  const next=schedule(prev,rating)
  next.mastered=!!(prev?.mastered||prev?.rating>1||rating>1)
  if(prev?.last===today&&prev.rating===1)next.ease=prev.ease
  return next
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
export function parseBook(text,name='words.txt'){
  if(text.length>3000000)throw Error('单次导入请控制在 3 MB 内')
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
export function restore(obj){
  if(!obj||obj.version!==1||!Array.isArray(obj.books)||!Number.isInteger(obj.goal)||obj.goal<1||obj.goal>100||!Number.isSafeInteger(obj.xp)||obj.xp<0)throw Error('备份版本或格式不正确')
  const result=initial()
  result.goal=obj.goal;result.xp=obj.xp
  if(obj.theme==='dark')result.theme='dark'
  if(obj.accent==='US')result.accent='US'
  const date=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v)
  const list=v=>Array.isArray(v)&&v.every(safeWord)
  function check(ok){if(!ok)throw Error('学习记录损坏，未覆盖当前进度')}
  for(const [k,v] of Object.entries(obj.cards)){
    check(safeWord(k)&&date(v.last)&&date(v.due)&&Number.isFinite(v.ease)&&[1,2,3,4].includes(v.rating)&&[v.reps,v.interval].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=365000))
    result.cards[k]={last:v.last,due:v.due,ease:v.ease,reps:v.reps,interval:v.interval,rating:v.rating,mastered:v.mastered===true||v.rating>1}
  }
  for(const [k,v] of Object.entries(obj.daily)){
    check(date(k)&&list(v.list)&&typeof v.done==='boolean')
    result.daily[k]={list:v.list,done:v.done}
  }
  for(const [k,v] of Object.entries(obj.errors)){check(safeWord(k)&&Number.isSafeInteger(v));result.errors[k]=v}
  for(const [k,v] of Object.entries(obj.wrongDays)){check(date(k)&&list(v));result.wrongDays[k]=v}
  result.books=obj.books.map(b=>({name:clean(b.name),words:parseBook(JSON.stringify(b.words),'book.json')}))
  return result
}
