import {freshTrail,restoreTrail} from './trail.js'
// Only plain data crosses reloads and backup boundaries. In particular, the
// queue contains stable word IDs, not indexes into one release's vocabulary.
export const freshExtras=()=>({trail:freshTrail(),calendar:{protected:{},awards:{},changed:false,adjusted:null},history:[],retests:{},spread:null,runs:{},lastRun:null})

export function restoreExtras(src,validWord,date) {
  const out=freshExtras()
  if(src.version<3)return out
  const check=x=>{if(!x)throw Error('复习历史或续学位置无效，原档未修改')}
  const integer=x=>Number.isSafeInteger(x)&&x>=0
  const object=x=>x&&typeof x==='object'&&!Array.isArray(x)
  const ids=x=>Array.isArray(x)&&x.every(validWord)
  check(Array.isArray(src.history)&&object(src.retests)&&object(src.runs))
  for(const e of src.history){
    check(e&&validWord(e.word)&&date(e.day)&&date(e.due)&&integer(e.at)&&[1,2,3].includes(e.rating)&&['read','listen','write'].includes(e.mode))
    out.history.push({word:e.word,day:e.day,at:e.at,rating:e.rating,mode:e.mode,due:e.due})
  }
  for(const [k,v] of Object.entries(src.retests)){
    check(validWord(k)&&integer(v)&&v<=8640000000000000)
    out.retests[k]=v
  }
  out.trail=restoreTrail(src.trail)
  if(src.calendar!=null){
    const {protected:days,awards,changed,adjusted}=src.calendar
    check(object(days)&&object(awards)&&typeof changed==='boolean'&&(adjusted===null||date(adjusted)))
    for(const [d,used] of Object.entries(days)){
      check(date(d)&&date(used)&&used>d&&Date.parse(used)-Date.parse(d)<=7*86400000)
      out.calendar.protected[d]=used
    }
    for(const [chapter,d] of Object.entries(awards)){
      check(/^(?:[1-9]|1[0-9]|20)$/.test(chapter)&&date(d))
      out.calendar.awards[chapter]=d
    }
    out.calendar.changed=changed
    out.calendar.adjusted=adjusted
    if(src.calendar.reviewOnly!=null){
      check(date(src.calendar.reviewOnly))
      out.calendar.reviewOnly=src.calendar.reviewOnly
    }
  }
  if(src.spread!=null){
    const {start,days,words}=src.spread
    check(date(start)&&integer(days)&&days>=2&&days<=365&&ids(words)&&new Set(words).size===words.length)
    out.spread={start,days,words:[...words]}
  }
  for(const [slot,r] of Object.entries(src.runs)){
    check(['main','short','practice','cards'].includes(slot)&&object(r)&&ids(r.ids)&&integer(r.i)&&r.i<r.ids.length&&integer(r.at))
    const common={ids:[...r.ids],i:r.i,at:r.at}
    if(slot==='practice'){
      const {kind,failed,done,right,answered,selected,typed}=r
      check(['pair','syn','listen','spell','dictate','read'].includes(kind)&&r.ids.length<=(kind==='read'&&selected?15:6))
      for(const list of [failed,done,right]){
        check(Array.isArray(list)&&list.every(x=>integer(x)&&x<r.ids.length)&&new Set(list).size===list.length)
      }
      check(right.length===r.ids.length&&typeof answered==='boolean'&&typeof selected==='boolean'&&typeof typed==='string'&&typed.length<=80)
      out.runs[slot]={...common,kind,failed,done,right,answered,selected,typed}
    }else{
      const {title,unit,reviews,fuzzy,flip,xp,was,ms}=r
      check(typeof title==='string'&&title.length<=600&&ids(reviews)&&ids(fuzzy)&&typeof flip==='boolean'&&integer(xp))
      check([unit,was].every(x=>Number.isInteger(x)&&x>=-1&&x<120))
      check(integer(ms)&&ms<=600000)
      out.runs[slot]={...common,title,unit,reviews,fuzzy,flip,xp,was,ms}
    }
  }
  check(src.lastRun===null||Object.hasOwn(out.runs,src.lastRun))
  out.lastRun=src.lastRun
  return out
}

export function saveRun(s,slot,run,now=Date.now()) {
  if(run){
    s.runs[slot]={...run,at:now}
    s.lastRun=slot
  }else{
    delete s.runs[slot]
    s.lastRun=Object.keys(s.runs).sort((a,b)=>s.runs[b].at-s.runs[a].at)[0]||null
  }
}

export function allocations(total,days){
  const low=Math.floor(total/days)
  return Array.from({length:days},(_,i)=>low+(i<total%days?1:0))
}

// Future slices never alter card intervals. Overdue, unfinished slices roll
// forward. A deliberate extra review or new mistake cancels that word's hold.
export function heldBack(s,today){
  const plan=s.spread
  if(!plan)return new Set()
  const n=Math.max(0,Math.round((Date.parse(today)-Date.parse(plan.start))/86400000)+1)
  const limit=allocations(plan.words.length,plan.days).slice(0,n).reduce((a,b)=>a+b,0)
  return new Set(plan.words.slice(limit).filter(k=>s.cards[k]?.last<plan.start))
}

export const studyKey='ain.study.1'
export const undoKey='ain.study.beforeImport'
const fields=['draft1','draft2','prompt1','prompt2']
const coachKey=name=>'ain.coach.'+name
export function currentWriting(storage){
  return Object.fromEntries(fields.map(k=>[k,storage.getItem(coachKey(k))||'']))
}

export function importWriting(input,existing){
  if(input===undefined)return {...existing}
  if(!input||typeof input!=='object'||Array.isArray(input))throw Error('备份草稿格式无效')
  const clean={...existing}
  for(const k of fields){
    if(!Object.hasOwn(input,k))continue
    if(typeof input[k]!=='string'||input[k].length>12000)throw Error('备份草稿无效或过长')
    clean[k]=input[k]
  }
  return clean
}

// Report record counts, not byte counts. Equal records are left out. For
// replacement, an existing record absent in the backup will also be removed.
export function previewChanges(current,incoming){
  // A freshly scheduled card and a reloaded one can have different field order.
  function canonical(v){
    if(Array.isArray(v))return v.map(canonical)
    if(v&&typeof v==='object')return Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])]))
    return v
  }
  const encoded=v=>JSON.stringify(canonical(v))
  const rows=data=>{
    const map=new Map()
    for(const group of ['cards','daily','wrongDays','errors','retests','runs','writing']){
      for(const [name,v] of Object.entries(data[group]||{})){
        if(group!=='writing'||v)map.set(group+':'+name,encoded(v))
      }
    }
    for(const [i,b] of data.books.entries())map.set('book:'+i+':'+b.name,encoded(b.words))
    for(const k of data.bookmarks)map.set('saved:'+k,'1')
    for(const [i,e] of data.history.entries())map.set('log:'+i,encoded(e))
    for(const k of ['plan','goal','xp','unlocked','theme','accent','spread','lastRun','calendar','trail']){
      if(data[k]!=null)map.set(k,encoded(data[k]))
    }
    return map
  }
  const a=rows(current),b=rows(incoming)
  let added=0,conflicts=0,removed=0
  for(const [k,v] of b){
    if(!a.has(k))added++
    else if(a.get(k)!==v)conflicts++
  }
  for(const k of a.keys())if(!b.has(k))removed++
  return {added,conflicts,removed,overwritten:conflicts+removed}
}

// Snapshot the pre-import state first. Replace the live study key last, so
// quota errors cannot leave a new study record with the old draft content.
export function replaceProgress(storage,current,incoming,undo=false){
  const live=storage.getItem(studyKey)
  const priorUndo=storage.getItem(undoKey)
  const prior=fields.map(k=>[coachKey(k),storage.getItem(coachKey(k))])
  const {writing,...data}=incoming
  const next=JSON.stringify(data)
  const write=(k,value)=>value===null?storage.removeItem(k):storage.setItem(k,value)
  try{
    if(!undo)storage.setItem(undoKey,JSON.stringify(current))
    for(const [k,v] of prior){
      const value=writing[k.slice('ain.coach.'.length)]||null
      if(value!==v)write(k,value)
    }
    if(undo)storage.removeItem(undoKey)
    storage.setItem(studyKey,next)
    return next
  }catch(error){
    // Remove new values before restoring any larger old ones.
    const changed=[...prior,[undoKey,priorUndo],[studyKey,live]].filter(([k,v])=>storage.getItem(k)!==v)
    for(const [k] of changed)storage.removeItem(k)
    for(const [k,v] of changed)write(k,v)
    throw error
  }
}
