import {icon} from './art.js'

const key = word => typeof word==='string' ? word.trim().toLowerCase() : ''
const text = value => String(value ?? '').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'})[c])
const modes = {read:'看懂',listen:'听出',write:'主动写出'}
const titles = {weekly:'学习周报',mistakes:'今日错词练习',repeated:'反复错词'}
const shortDate = day => day.slice(5).replace('-','/')

// Dates are local calendar labels. Do not subtract 24 hours from a local timestamp.
export function insightStats(s,deck,today) {
  const end=Date.parse(today+'T00:00:00Z')
  const week=new Map()
  for(let n=6;n>=0;n--){
    const day=new Date(end-n*86400000).toISOString().slice(0,10)
    week.set(day,new Set())
  }
  const words=new Map(deck.map(w=>[key(w.word),w]))
  const fresh=new Set(), wrong=new Set(), detailed=new Set()
  const ratings={read:[0,0,0],listen:[0,0,0],write:[0,0,0]}
  const misses=new Map()
  for(const [day,seen] of week){
    const log=s.daily?.[day]
    for(const word of log?.list||[]) if(key(word)) seen.add(key(word))
    for(const word of log?.newWords||[]){
      const k=key(word)
      if(k){seen.add(k);fresh.add(k)}
    }
  }
  for(const item of s.history||[]){
    const k=key(item.word), {day,mode,rating}=item
    if(!k || !day || day>today || ![1,2,3].includes(rating)) continue
    if(week.has(day)){
      week.get(day).add(k)
      if(Object.hasOwn(modes,mode)){
        ratings[mode][rating-1]++
        detailed.add(day)
      }
    }
    if(rating===3){
      if(!misses.has(day)) misses.set(day,new Map())
      const counts=misses.get(day)
      counts.set(k,(counts.get(k)||0)+1)
    }
  }
  // Old backups know which words were missed on a given day, but not how often.
  // Count that evidence once, only when the detailed log has no matching miss.
  for(const [day,list] of Object.entries(s.wrongDays||{})){
    if(day>today) continue
    if(!misses.has(day)) misses.set(day,new Map())
    const counts=misses.get(day)
    for(const word of list){
      const k=key(word)
      if(k&&!counts.has(k)) counts.set(k,1)
    }
  }
  const totals=new Map()
  for(const [day,counts] of misses){
    for(const [k,count] of counts){
      if(week.has(day)){
        week.get(day).add(k)
        wrong.add(k)
      }
      if(!words.has(k)) continue
      if(!totals.has(k)) totals.set(k,{entry:words.get(k),count:0,last:day,at:s.retests?.[k]||0})
      const row=totals.get(k)
      row.count+=count
      if(row.last<day) row.last=day
    }
  }
  const days=Array.from(week,([day,set])=>({day,count:set.size}))
  const missed=misses.get(today)||new Map()
  return {
    days, active:days.filter(d=>d.count).length, detailDays:detailed.size, ratings,
    studied:new Set([...week.values()].flatMap(set=>[...set])).size, fresh:fresh.size, wrong:wrong.size,
    mistakes:[...missed.keys()].map(k=>words.get(k)).filter(Boolean), missed:missed.size,
    repeated:[...totals.values()].filter(w=>w.count>=2).sort((a,b)=>
      (a.at||Infinity)-(b.at||Infinity)||b.count-a.count||b.last.localeCompare(a.last))
  }
}

function weekly(stats) {
  const {days,active,detailDays,ratings,studied,fresh,wrong}=stats
  const max=Math.max(1,...days.map(d=>d.count))
  const numbers=[['学习天数',active],['练习词数',studied],['新词',fresh],['错词',wrong]]
  return `<div class="in-range">${days[0].day} 至 ${days[6].day}</div>
    <dl class="in-stats">${numbers.map(([label,n])=>`<div><dt>${label}</dt><dd>${n}</dd></div>`).join('')}</dl>
    ${detailDays<7?`<p class="in-note">样本不足 · ${detailDays?`近 7 天只有 ${detailDays} 天的作答明细。`:'近 7 天暂无作答明细。'}</p>`:''}
    <h3>每日练习词数</h3>
    <ol class="in-days">${days.map(({day,count},i)=>`<li>
      <b>${count}</b><i style="height:${count?Math.max(4,count/max*50):0}px"></i>
      <time datetime="${day}">${i===6?'今天':shortDate(day)}</time></li>`).join('')}</ol>
    <table class="in-modes">
      <caption>分项作答次数</caption>
      <thead><tr><th scope="col">练习</th><th scope="col">记得</th><th scope="col">模糊</th><th scope="col">不认识</th></tr></thead>
      <tbody>${Object.entries(modes).map(([mode,name])=>{
        const counts=ratings[mode]
        return `<tr><th scope="row">${name}</th>${counts.some(Boolean)?counts.map(n=>`<td>${n}</td>`).join(''):'<td colspan="3">暂无记录</td>'}</tr>`
      }).join('')}</tbody>
    </table>
    <p class="hint">只统计本地记录。周报词数按周去重，柱状图按天去重。分项次数包含重复作答，缺少明细的旧记录只计入词数和天数。</p>`
}

function empty(message) {
  return `<div class="in-empty">${icon('book',32)}<p>${message}</p></div>`
}

export function insightSelection(items,indices) {
  const chosen=items.filter((_,i)=>indices.has(i))
  const min=Math.min(3,items.length)
  return {chosen,min,valid:!!min && chosen.length>=min && chosen.length<=5}
}

function choose(dialog,{mistakes,missed},start,{lab,provider}) {
  const min=Math.min(3,mistakes.length)
  const body=dialog.querySelector('.in-body')
  if(!min){
    body.innerHTML=empty(missed?'今天的错词已不在当前词库中。':'今天还没有错词。答错或选「不认识」的词会出现在这里。')
    return
  }
  body.innerHTML=`${lab?`<div class="wl-invite"><strong>用今天的错词出题</strong>
    <p>每组最多 8 个词，自动分组。${provider?'联网时将发送本组英文词，可能产生费用。':'在本机生成练习。'}</p>
    <div><button type="button" class="btn light" data-lab="reading">${icon('book',16)}短阅读</button>
    <button type="button" class="btn light" data-lab="speaking">${icon('hear',16)}口语串题</button></div></div>`:''}
    <p class="in-guide">${min<3?`今天可练 ${min} 个错词，全部选中即可开始。`:'每轮选 3–5 个错词，再点下方的练习方式。'}
    ${missed>mistakes.length?`另有 ${missed-mistakes.length} 个词已不在词库中。`:''}</p>
    <div class="in-choices" role="group" aria-label="选择今日错词">${mistakes.map((entry,i)=>`<label>
      <input type="checkbox" value="${i}" ${i<min?'checked':''}>
      <span><b lang="en">${text(entry.word)}</b><small>${text(entry.zh)}</small></span></label>`).join('')}</div>`
  const footer=document.createElement('footer')
  const kinds=[['spell','edit','拼写'],['listen','hear','听写'],['read','book','看懂']]
  footer.innerHTML=`<p role="status"></p><div role="group" aria-label="开始练习">${kinds.map(([kind,image,name])=>
    `<button type="button" data-practice="${kind}" class="btn${kind==='spell'?'':' light'}">${icon(image,16)}${name}</button>`).join('')}</div>`
  dialog.append(footer)
  for(const button of body.querySelectorAll('[data-lab]'))button.onclick=()=>{
    if(!dialog.open)return
    dialog.close()
    lab(button.dataset.lab)
  }
  const inputs=[...body.querySelectorAll('input')]
  function sync(){
    const indices=new Set(inputs.filter(input=>input.checked).map(input=>Number(input.value)))
    const {chosen,valid}=insightSelection(mistakes,indices)
    for(const input of inputs) input.disabled=!input.checked && chosen.length>=5
    for(const button of footer.querySelectorAll('button')) button.disabled=!valid
    const extra=!valid?` · 还需选 ${min-chosen.length} 个`:chosen.length===5?' · 换词请先取消勾选':''
    footer.querySelector('p').textContent=`已选 ${chosen.length} 个 / 共 ${mistakes.length} 个${extra}`
    return valid?chosen:null
  }
  body.addEventListener('change',sync)
  footer.onclick=event=>{
    const button=event.target.closest('button')
    if(!button) return
    const chosen=sync()
    if(chosen) start(button.dataset.practice,chosen)
  }
  sync()
}

function dueLabel(at) {
  const d=new Date(at)
  const pad=n=>String(n).padStart(2,'0')
  return `${d.getMonth()+1} 月 ${d.getDate()} 日 ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function repeated(dialog,rows,start,delay) {
  const body=dialog.querySelector('.in-body')
  if(!rows.length){
    body.innerHTML=empty('同一个词累计两次答错或选「不认识」后，可以在这里查看原句、安排回测。')
    return
  }
  body.innerHTML=`<p class="in-guide">这些词至少答错过两次。展开看原句，再选个时间回测。</p>
    <div class="in-list">${rows.map(({entry,count,last},i)=>`<article data-row="${i}" aria-labelledby="in-term-${i}">
      <div class="in-word"><div><b id="in-term-${i}" lang="en">${text(entry.word)}</b><small>错 ${count} 次 · 最近一次 ${text(last)}</small></div>
        <button type="button" class="btn" data-retest hidden>开始回测</button></div>
      <p role="status"></p>
      <details>
        <summary>查看原句与释义</summary>
        <p>${text(entry.zh)}</p>
        ${entry.example?`<blockquote lang="en">${text(entry.example)}</blockquote>${entry.cn?`<p>${text(entry.cn)}</p>`:''}`:'<p>这条词卡没有原句。</p>'}
      </details>
      <div class="in-delays" role="group" aria-label="安排回测">
        <button type="button" class="chip" data-minutes="10">10 分钟后测</button>
        <button type="button" class="chip" data-minutes="1440">明天此时测</button>
      </div></article>`).join('')}</div>`
  const cards=[...body.querySelectorAll('article')]
  let timer
  function refresh() {
    clearTimeout(timer)
    const now=Date.now()
    let next=Infinity
    rows.forEach(({at},i)=>{
      if(!at) return
      const card=cards[i], ready=at<=now
      card.querySelector('[data-retest]').hidden=!ready
      card.querySelector('[role="status"]').textContent=ready?'回测已到期':dueLabel(at)+' 回测'
      if(!ready) next=Math.min(next,at)
    })
    if(Number.isFinite(next)) timer=setTimeout(refresh,Math.min(2147483647,next-now))
  }
  refresh()
  dialog.addEventListener('close',()=>clearTimeout(timer))
  body.onclick=async event=>{
    const button=event.target.closest('button')
    if(!button) return
    const card=button.closest('article')
    const row=rows[Number(card.dataset.row)]
    if(button.hasAttribute('data-retest')){
      if(row.at && row.at<=Date.now()) start('read',[row.entry])
      return
    }
    const now=new Date()
    let minutes=Number(button.dataset.minutes)
    if(minutes===1440){
      // Keep tomorrow's local clock time even when daylight saving changes.
      const next=new Date(now)
      next.setDate(next.getDate()+1)
      minutes=Math.round((next-now)/60000)
    }
    const controls=card.querySelectorAll('button')
    const restoreFocus=document.activeElement===button
    for(const control of controls) control.disabled=true
    try {
      const saved=await delay(row.entry,minutes)
      if(saved===false) throw Error()
      row.at=now.getTime()+minutes*60000
      if(dialog.open) refresh()
    } catch {
      card.querySelector('[role="status"]').textContent='回测安排未能保存，请重试。'
    } finally {
      for(const control of controls) control.disabled=false
      if(dialog.open && restoreFocus && document.activeElement===document.body) button.focus({preventScroll:true})
    }
  }
}

export function openInsights(tab,s,deck,today,callbacks={}) {
  if(!Object.hasOwn(titles,tab)||document.querySelector('dialog.insights[open]')) return
  const stats=insightStats(s,deck,today)
  const dialog=document.createElement('dialog')
  dialog.className='insights'
  dialog.setAttribute('aria-labelledby','in-title')
  dialog.innerHTML=`<header class="row"><h2 id="in-title">${titles[tab]}</h2>
    <button type="button" class="tool" aria-label="关闭${titles[tab]}" autofocus>${icon('close')}</button>
    </header><div class="in-body" tabindex="0"></div>`
  dialog.querySelector('.tool').onclick=()=>dialog.close()
  dialog.onclose=()=>dialog.remove()
  function start(kind,selected) {
    if(!dialog.open) return
    dialog.close()
    callbacks.practice(kind,selected)
  }
  if(tab==='weekly') dialog.querySelector('.in-body').innerHTML=weekly(stats)
  if(tab==='mistakes') choose(dialog,stats,start,callbacks)
  if(tab==='repeated') repeated(dialog,stats.repeated,start,callbacks.delay)
  document.body.append(dialog)
  dialog.showModal()
  return dialog
}
