import {words} from './words.js'
import {id,day} from './study.js'
import {speak,stopSound} from './audio.js'
import {icon} from './art.js'
import {retryPositions,challengeResult} from './trail.js'
import {stageChapters,stageDeck,stageOpen,stageScore,stageUnseen} from './stages.js'
import {stageQuestion,checkStageAnswer} from './stageQuestions.js'

const bands=['5.5–6.0','6.5–7.0','7.5+','8.0']
const names=['夯实拼写','同义替换','语境搭配','全真冲刺']
const tasks=['听音辨义与拼写补全','同义速配与干扰辨析','语境完形与搭配组合','混合听写与句子改写']
const numbered=n=>String(n).padStart(2,'0')
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
const byId=new Map(words.map(w=>[id(w),w]))
let chapters
const button=(act,label,cls='btn')=>`<button type="button" data-j="${act}" class="${cls}">${label}</button>`
const stars=n=>`<span class="j-stars" aria-label="${n} 星">${'★'.repeat(n)}<span>${'☆'.repeat(3-n)}</span></span>`

export function journey(root,s,ctx){
  chapters??=stageChapters(words)
  const t=s.trail, controller=new AbortController()
  const first=chapters.find(c=>!(t.skipped&&c.stage===1)&&!t.results[c.number+'-5']?.passed)
  let stage=first?.stage||4, timer, question, last, busy=false, screen='',audioToken=0
  const live=()=>!controller.signal.aborted
  function reset(next){
    screen=next
    clearInterval(timer)
    ++audioToken
    stopSound()
    window.scrollTo(0,0)
  }
  function canSupplement(c){
    return t.mode==='free'||t.results[c.number+'-5']?.passed||(t.skipped&&c.stage===1)
  }
  function supplement(n){
    const chapter=chapters[n-1]
    if(!chapter||!canSupplement(chapter))return
    const ids=stageUnseen(chapter,s).slice(0,t.quantity).map(id)
    if(ids.length)launch(n,1,'supplement',ids)
  }
  function map(){
    reset('path')
    const free=t.mode==='free'
    const path=chapters.filter(c=>c.stage===stage).map(c=>{
      const n=c.number,pass=t.results[n+'-5']?.passed
      const rate=Math.round(100*c.words.filter(w=>s.cards[id(w)]?.mastered).length/c.words.length)
      const left=stageUnseen(c,s).length
      const extra=left&&canSupplement(c)?button('supplement:'+n,'补练未学词','btn light'):''
      const buttons=Array.from({length:5},(_,i)=>{
        const key=n+'-'+(i+1),score=t.results[key],open=stageOpen(t,n,i+1)
        const label=i===4?'Boss':'第 '+(i+1)+' 关'
        const state=!open?'未解锁':score?.passed?'已通过':score?'再试':'可练习'
        return `<button data-j="level:${key}" class="j-node ${open?'open':''} ${score?.passed?'passed':''}" ${open?'':'disabled'} aria-label="第 ${n} 章 ${label} ${state}">
          <i>${!open?icon('lock',16):i===4?icon('flag'):score?.passed?icon('check'):numbered(i+1)}</i>
          <b>${label}</b>${score?stars(score.stars):`<small>${state}</small>`}</button>`
      }).join('')
      const tipWords=c.words.slice(0,6).map(w=>w.word).join(' · ')
      return `<article class="box j-chapter"><div class="row"><div data-tip="本章核心词预览：${esc(tipWords)} 等 ${c.words.length} 词"><small>CH. ${numbered(n)}</small><h2>${esc(c.title)}</h2></div>
        <div class="j-emblem">${pass?icon('spark')+' 已通关 · ':''}掌握 ${rate}%</div></div><div class="j-path">${buttons}</div>
        <div class="row"><small>未学 ${left} / ${c.words.length} 词</small>${extra}</div></article>`
    }).join('')
    root.innerHTML=`<div class="title"><small>STUDY PATH</small><h1>闯关地图</h1><p>4 阶 · 20 章 · 100 关。普通关答对 70% 即可过关，章节 Boss 需要 85%。</p></div>
      ${t.run?`<div class="rebalance"><b>第 ${t.run.chapter} 章 · 已完成 ${t.run.i} / ${t.run.ids.length}</b>${button('resume','继续挑战')}</div>`:''}
      <div class="j-layout"><aside class="box j-controls">
      <div class="j-modes" role="group" aria-label="练习模式">${button('challenge','闯关模式',free?'chip':'btn')}${button('free','自由复习',free?'btn':'chip')}</div>
      <p class="hint">${free?'全部开放，计入学习记录，自由练习不解锁新章。':'依次通过 4 个普通关与章节 Boss。首次通过 Boss 可得 1 张保护卡。'}</p>
      <div class="j-stages">${names.map((name,i)=>button('stage:'+(i+1),`<b>${numbered(i+1)} · ${name}</b><small>Band ${bands[i]}</small>`,'j-tab '+(stage===i+1?'active':''))).join('')}</div>
      <div class="j-pref">
        <label>每关词量<select name="quantity">${[15,25,40].map(n=>`<option value="${n}" ${n===t.quantity?'selected':''}>${n} 词</option>`).join('')}</select></label>
        <label>默认发音<select name="accent"><option value="GB" ${s.accent==='GB'?'selected':''}>英音</option><option value="US" ${s.accent==='US'?'selected':''}>美音</option></select></label>
        <label><input type="checkbox" name="timed" ${t.timed?'checked':''}> 计时挑战 · 每题 30 秒</label></div>
      <p class="hint">第四阶闯关默认计时，自由复习可关闭。Boss 优先收录全章薄弱词，题数可能增加。通关后或在自由复习中可分批补练未学词，不影响星级。</p>
      ${!t.skipped&&!t.results['5-5']?.passed?button('placement','跳级测验 · 15 题答对 85% 进入第二阶','textbtn'):'<small>第二阶已解锁</small>'}
      <button data-do="classic" class="btn light">经典词卡 · 120 关 ${icon('right',16)}</button>
      <button data-do="games" class="btn light">专项快练 · 4 题型 ${icon('right',16)}</button>
      </aside><div class="j-list"><div class="row"><h2>${names[stage-1]}</h2><small>${tasks[stage-1]}</small></div>${path}</div></div>`
  }
  function launch(chapter,level,kind,ids,total=ids.length,positions){
    if(t.run&&!confirm('开始新挑战会替换上一轮位置。已经作答的记录仍会保留。确定开始吗？'))return
    const pressure=t.timed||(chapters[chapter-1].stage===4&&kind==='challenge')
    t.run={chapter,level,kind,ids,i:0,total,misses:[],typed:'',answer:null,deadline:pressure?Date.now()+30000:0}
    if(positions)t.run.positions=positions
    ctx.persist()
    render()
  }
  function start(key){
    const [n,l]=key.split('-').map(Number)
    if(!stageOpen(t,n,l))return
    launch(n,l,t.mode,stageDeck(chapters[n-1],l,s,t.quantity).map(id))
  }
  function play(){
    const k=++audioToken,w=byId.get(t.run.ids[t.run.i])
    speak(w.word,s.accent).catch(()=>{
      if(!live()||k!==audioToken)return
      const fallback=root.querySelector('.j-fallback')
      if(fallback)fallback.textContent='音频暂不可用 · '+(question.options.length?w.word:w.zh)
    })
  }
  async function render(){
    reset('quiz')
    const r=t.run,w=byId.get(r.ids[r.i]),c=chapters[r.chapter-1]
    stage=c.stage
    const token=audioToken
    const refs=stage===2||stage===3||r.answer?await ctx.evidence(w):[]
    if(!live()||token!==audioToken||t.run!==r)return
    const hit=(stage===2||stage===3)&&refs.find(v=>v.id.startsWith('syn-')&&v.headword.toLowerCase()===id(w))
    question=stageQuestion(stage,w,r.positions?.[r.i]??r.i,words,hit?{...hit,word:hit.headword}:null)
    const q=question,ans=r.answer
    const choices=q.options.map((opt,i)=>button('pick:'+i,esc(opt),'answer')).join('')
    const input=choices?`<div class="choices">${choices}</div>`:
      `<form id="j-form"><input aria-label="输入答案" maxlength="720" required autocomplete="off" autocapitalize="none" spellcheck="false" value="${esc(r.typed)}"><button class="btn">检查</button></form>`
    const head=r.kind==='placement'?'跳级测验':`第 ${r.chapter} 章 · ${r.kind==='supplement'?'补练未学词':r.level===5?'Boss':'第 '+r.level+' 关'}`
    root.innerHTML=`<div class="study j-quiz">
      <div class="row">${button('path',icon('back',18)+' 地图','textbtn')}<b>${head}</b><span>${r.i+1} / ${r.ids.length}</span></div>
      <div class="track"><div style="width:${(r.i+Number(!!ans))*100/r.ids.length}%"></div></div>
      <article class="box quiz"><div class="row"><small>${esc(q.title)}</small><b id="j-clock"></b></div>
      <h2 lang="en">${esc(q.prompt)}</h2>
      ${q.audio&&!ans?`<div class="actions center">${button('sound',icon('sound',19)+' 重播') }${button('swap','换为'+(s.accent==='GB'?'美音':'英音'),'chip')}</div><p class="j-fallback"></p>`:''}
      ${hit?`<small class="j-origin">${esc(hit.source)} · [语料 ${esc(hit.id)}]</small>`:''}
      ${!ans&&q.hint?`<p>${esc(q.hint)}</p>`:''}${ans?feedback(ans,w,q,hit):input}
      ${ans&&refs.length?`<details class="j-evidence"><summary>查看语境与近义词 · ${esc(refs[0].id)}</summary>${ctx.references(refs)}</details>`:''}
      </article>
      ${ans?`<div class="grades">${['记得','模糊','不认识'].map((lab,i)=>button('rate:'+(i+1),`<b>${icon(['check','timer','repeat'][i],15)}${i+1} · ${lab}</b>`,'grade')).join('')}</div><p class="hint centerText">${ans.correct?'按记忆程度排期，分数以首次作答为准。':'本题答错，按 3 加入错题本并继续。'}</p>`:''}</div>`
    if(ans&&!ans.correct)root.querySelectorAll('.grade:not(:last-child)').forEach(b=>b.disabled=true)
    if(!ans){
      if(q.audio)play()
      root.querySelector('#j-form input')?.focus({preventScroll:true})
      if(r.deadline){
        const tick=()=>{
          const left=Math.max(0,Math.ceil((r.deadline-Date.now())/1000))
          root.querySelector('#j-clock').textContent='剩余 '+left+' 秒'
          if(!left)submit(r.typed,true)
        }
        timer=setInterval(tick,250);tick()
      }
    }
  }
  function feedback(a,w,q,hit){
    const gloss=w.word+' · '+w.zh
    const explanation=(q.explanation||w.example).replace(gloss+'。','')
    const tip=hit&&q.kind==='synonym'?hit.exam_trap:explanation
    const extra=hit?`<p>近义表达　${esc(hit.synonyms.join(' · '))}</p>
       ${tip.includes(hit.exam_trap)?'':`<p>${esc(hit.exam_trap)}</p>`}`:''
    const letters=checkStageAnswer(q,a.input).letters
    const line=!a.correct&&letters?.length&&!q.options.length?letters.map(x=>x.wrong?'<mark>'+esc(x.char||'＿')+'</mark>':esc(x.char)).join(''):esc(a.input)
    return `<div class="j-feedback" role="status">
     <b class="${a.correct?'good':'oops'}">${a.correct?icon('check')+' 正确':icon('repeat')+(a.timeout?' 时间到':' 再记一次')}</b>
     ${a.correct?'':`<p>你的答案　${line||'未填写'}</p>`}
     <h2>${esc(q.answer)}</h2>
     <p>${esc(q.answer===w.word?w.zh:q.answer===w.zh?w.word:gloss)}</p>
     <div class="context">${esc(tip)}${extra}</div></div>`
  }
  function submit(input,timeout=false){
    const r=t.run
    if(!r||r.answer||!ctx.fresh())return
    timeout=timeout||!!r.deadline&&Date.now()>=r.deadline
    const {correct}=checkStageAnswer(question,input)
    r.answer={input,correct:!!correct&&!timeout,timeout}
    ctx.persist()
    render()
  }
  function rate(n){
    const r=t.run
    if(busy||!r?.answer||(!r.answer.correct&&n!==3))return
    busy=true
    const commit=()=>{
      try{
        if(!live()||!ctx.fresh())return
        const word=r.ids[r.i]
        if(!r.answer.correct)r.misses.push(word)
        ctx.record(byId.get(word),r.answer.correct?n:3,question.mode)
        r.i++
        if(r.i===r.ids.length)return finish(r)
        r.answer=null;r.typed=''
        if(r.deadline)r.deadline=Date.now()+30000
        ctx.persist();render()
      }finally{busy=false}
    }
    if(navigator.locks?.request)navigator.locks.request('ain.study.1',commit).catch(()=>{busy=false;ctx.toast('请重新提交')})
    else commit()
  }
  function finish(r){
    reset('finish')
    last=r
    const placement=r.kind==='placement',challenge=r.kind==='challenge',boss=r.level===5||placement
    const score=stageScore(r.total-r.misses.length,r.total,boss)
    const {passed,stars:count,percent}=score
    let reward=''
    if(placement&&passed)t.skipped=true
    if(challenge){
      const key=r.chapter+'-'+r.level,prior=t.results[key]
      t.results[key]=challengeResult(r,prior,score)
      if(boss&&passed&&!s.calendar.awards[r.chapter]){
        s.calendar.awards[r.chapter]=day()
        reward=' · 点亮章节徽章，保护卡 +1'
      }
    }
    t.run=null;ctx.persist()
    const status=placement?(passed?'已解锁第二阶':'跳级测验未通过'):r.kind==='supplement'?'补练完成':r.kind==='free'?'自由复习完成':passed?'挑战通过':'再练一次'
    const chapter=chapters[r.chapter-1]
    const more=(r.kind==='supplement'||boss&&challenge&&passed)&&canSupplement(chapter)&&stageUnseen(chapter,s).length>0
    root.innerHTML=`<section class="box finish"><div class="j-medal">${icon(passed?'spark':'repeat',36)}</div><h1>${status}</h1>${stars(count)}
       <p>正确 ${r.total-r.misses.length} / ${r.total} · ${percent}%${reward}</p>
       <div class="actions center">${r.misses.length&&!placement?button('retry','只重刷错词 · '+r.misses.length):''}
       ${more?button('supplement:'+r.chapter,'继续补练未学词','btn light'):''}
       ${button('path','返回地图','btn light')}</div></section>`
    if(passed&&(placement||boss)&&r.kind!=='free')stage=placement?2:Math.min(4,Math.floor(r.chapter/5)+1)
  }
  const listen=(element,type,fn)=>element.addEventListener(type,fn,{signal:controller.signal})
  listen(root,'click',e=>{
    const b=e.target.closest('[data-j]')
    if(!b||busy||!ctx.fresh())return
    const [act,arg]=b.dataset.j.split(':')
    if(act==='stage'){stage=+arg;map();if(innerWidth<=840)root.querySelector('.j-list').scrollIntoView({block:'start'});return}
    if(act==='free'||act==='challenge'){t.mode=act;ctx.persist();map();return}
    if(act==='level')return start(arg)
    if(act==='supplement')return supplement(+arg)
    if(act==='path')return map()
    if(act==='resume')return render()
    if(act==='placement'){
      stage=1
      const ids=chapters.slice(0,5).flatMap(c=>c.levels.slice(0,3).map(a=>id(a[0])))
      return launch(1,1,'placement',ids)
    }
    if(act==='retry')return launch(last.chapter,last.level,last.kind,last.misses,last.total,retryPositions(last))
    if(act==='swap'){s.accent=s.accent==='GB'?'US':'GB';ctx.persist();b.textContent='换为'+(s.accent==='GB'?'美音':'英音');play()}
    if(act==='sound')return play()
    if(act==='pick')return submit(question.options[+arg])
    if(act==='rate')return rate(+arg)
  })
  listen(root,'change',e=>{
    const el=e.target
    if(!['timed','accent','quantity'].includes(el.name)||!ctx.fresh())return
    if(el.name==='accent')s.accent=el.value
    if(el.name==='quantity')t.quantity=Number(el.value)
    if(el.name==='timed')t.timed=el.checked
    ctx.persist()
  })
  listen(root,'input',e=>{
    if(e.target.matches('#j-form input')&&ctx.fresh()){t.run.typed=e.target.value;ctx.persist()}
  })
  listen(root,'submit',e=>{
    if(e.target.id==='j-form'){e.preventDefault();submit(e.target.querySelector('input').value)}
  })
  listen(document,'keydown',e=>{
    if(screen==='quiz'&&t.run?.answer&&!e.repeat&&!e.metaKey&&!e.altKey&&!e.ctrlKey&&/^[1-3]$/.test(e.key)&&!document.querySelector('dialog[open]'))rate(+e.key)
  })
  if(ctx.open&&t.run)render()
  else map()
  return ()=>{controller.abort();++audioToken;clearInterval(timer);stopSound()}
}
