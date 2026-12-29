import {ZHENJING_SCENES,SYNONYM_CLUSTERS,sceneForWord,sceneSummary,richSynonymsFor,wordPreviewData,renderSynonymHub} from './zhenjing.js'
import {wordEvidence,syncWeakness,weakWords} from './rag.js'
import {journey} from './journey.js'
import {reflowHint,calendarPage,protect,rebalance} from './calendar.js'
import {bootReminder,openReminder} from './reminders.js'
import {allocations,heldBack,saveRun,studyKey,undoKey,previewChanges,replaceProgress,currentWriting,importWriting} from './continuity.js'
import {openInsights} from './insights.js'
import {editPlan,dailyTarget,normalizePlan} from './plan.js'
import {words} from './words.js'
import {initial,day,streak,id,learn,plan,reviewQueue,requeue,updateGoal,safeWord,optionsFor,parseBook,restore} from './study.js'
import {icon,flame,island,owl} from './art.js'
import {settings,coachProvider,renderCoach} from './coach.js'
import {speak,stopSound} from './audio.js'
const $=sel=>document.querySelector(sel), main=$('#main'), top=$('#top'), pop=$('#popup'), hoverEl=$('#hoverCard')
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
const button=(act,label,cls='btn')=>`<button class="${cls}" data-do="${act}">${label}</button>`
const tool=(act,name,label)=>`<button class="tool" data-do="${act}" title="${label}" aria-label="${label}">${icon(name)}</button>`
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const progress=(a,b)=>`<div class="track" role="progressbar" aria-label="进度" aria-valuenow="${Math.min(a,b)}" aria-valuemax="${b}"><div style="width:${Math.min(100,a*100/(b||1))}%"></div></div>`
let timer
function toast(msg){$('#toast').textContent=msg;$('#toast').classList.add('show');clearTimeout(timer);timer=setTimeout(()=>$('#toast').classList.remove('show'),3200)}
const key=studyKey
let s=initial(),baseline=null,dirty=false,damaged=false,proposal=null
let view='home',dispose,session,game,localMaterials=[],installPrompt
const warning=document.createElement('div')
warning.id='saveWarning'
warning.setAttribute('role','alert')
top.after(warning)
function warnStorage(){
  warning.innerHTML=damaged?'读取失败，已保护原始存档。可到词库恢复备份。'+button('raw','下载原始存档','chip')+button('export','导出当前进度','chip'):
    '进度只保留在本页，暂时不要刷新。请先导出备份，再清理空间或重试。'+button('export','导出备份','chip')+button('retry-save','重试保存','chip')
}
function adopt(raw){
  const obj=raw===null?null:JSON.parse(raw)
  s=raw===null?initial():restore(obj)
  keepProgress(obj?.version===1)
  baseline=raw
  syncWeakness(s)
  damaged=dirty=false
  warning.textContent=''
}
function loadStudy(){
  try{
    baseline=localStorage.getItem(key)
    try{adopt(baseline)}catch{damaged=true;warnStorage()}
  }catch{dirty=true;warnStorage()}
}
function fresh(requireRead=false){
  try{
    const raw=localStorage.getItem(key)
    if(raw===baseline)return true
    if(dirty){
      toast('另一页已有更新。请先导出本页备份，避免覆盖。')
      return false
    }
    adopt(raw)
    stopTimer()
    proposal=null
    go()
    toast('进度已从另一页同步，重复操作未计入。请继续上次。')
    return false
  }catch{dirty=true;warnStorage();return !requireRead}
}
function persist(){
  if(damaged){dirty=true;warnStorage();return false}
  if(!fresh(true))return false
  try{
    const raw=JSON.stringify(s)
    if(raw!==baseline)localStorage.setItem(key,raw)
    baseline=raw;dirty=false;warning.textContent=''
    return true
  }catch{
    dirty=true;warnStorage()
    return false
  }
}
// Re-read while holding the same origin lock across tabs. The DOM event
// belongs to the displayed question, even when a previous key is still queued.
function submitOnce(fn){
  const task=session||game
  if(!task||task.busy)return
  const index=task.i
  task.busy=true
  const run=()=>{
    try{
      if(task===(session||game)&&task.i===index&&fresh())fn()
    }finally{task.busy=false}
  }
  if(navigator.locks?.request)return navigator.locks.request(key,run).catch(()=>{task.busy=false;toast('本次未能保存，请重试')})
  run()
}
window.addEventListener('storage',e=>{
  if(e.key!==key&&e.key!==null)return
  if(!dirty&&['home','synonyms','map','library','errors','games'].includes(view)&&!document.querySelector('dialog[open]'))fresh()
})
window.addEventListener('beforeunload',e=>{if(dirty||session?.busy||game?.busy){e.preventDefault();e.returnValue=''}})


const units=[]
for(const w of words)(units[w.stage]??=[]).push(w)
const unitIndex=new Map(words.map(w=>[id(w),w.stage]))
const topics=units.map(a=>a[0].topic)
let mapPage=0
const deck=()=>[...new Map([...s.books.flatMap(b=>b.words),...words].map(w=>[id(w),w])).values()]
function due(){
  const skip=heldBack(s,day()),all=deck()
  const delayed=all.filter(w=>s.retests[id(w)]<=Date.now())
  return unique([...delayed,...reviewQueue(s.cards,all).filter(w=>!skip.has(id(w)))])
}
const errors=()=>deck().filter(w=>s.errors[id(w)]).sort((a,b)=>s.errors[id(b)]-s.errors[id(a)])
const passed=w=>!!s.cards[id(w)]?.mastered
const complete=a=>a.every(passed)
const originalBadges=['山林守望者','旅程规划师','街区探索家','校园向导','趋势观察员','营养研究员','职业领航员','实验室先锋','城市设计师','教育倡导者']
const badgeTitles=['林间向导','登峰者','秋野旅人','古堡守卫','远航者','自然学家','小镇访客','观星者','城市漫游者','读书家']
const badges=units.map((a,i)=>originalBadges[i]||badgeTitles[i%10]+' · '+Math.floor(i/10))
function keepProgress(legacy=false,state=s){
  if(legacy)for(let n=0;n<10;n++){
    if(!words.slice(8*n,8*n+8).every(w=>state.cards[id(w)]?.mastered))break
    state.unlocked=Math.max(state.unlocked,n+1)
  }
  state.unlocked=Math.min(units.length-1,state.unlocked)
}
loadStudy()
function record(w,rating,mode='read'){
  const unit=unitIndex.get(id(w))??-1
  const first=unit>=0&&!complete(units[unit])
  learn(s,w,rating,mode)
  syncWeakness(s)
  if(first&&complete(units[unit])){
    s.xp+=30
    if(unit===s.unlocked)s.unlocked=Math.min(units.length-1,unit+1)
    toast('获得「'+badges[unit]+'」徽章 · +30 XP')
  }
}
const level=()=>{
  const first=units.findIndex(a=>!complete(a))
  if(first===-1)return -1
  const open=units.findIndex((a,n)=>n>=s.unlocked&&!complete(a))
  return open===-1?first:open
}
const current=()=>level()<0?units.length-1:level()
const accessible=n=>n<=Math.max(s.unlocked,current())
const today=()=>s.daily[day()]||{list:[],done:false}
const left=()=>Math.max(0,s.goal-today().list.length)
const modes=['speaking','writing','generate']
const navs=[['home','home','背单词'],['synonyms','link','同义词'],['map','map','闯关'],['speaking','spark','AI 陪练'],['library','book','词库']]
const modesCN=['口语陪练','作文批改','错词串题']
const games=[['listen','hear','听音辨义','听发音，选释义'],['pair','swap','英中速配','匹配单词与释义'],['syn','link','同义连线','识别阅读替换词'],['spell','edit','语境拼写','补全句中单词']]
function header(){
  document.documentElement.dataset.theme=s.theme
  const active=['classic','challenge','games','game'].includes(view)?'map':view==='study'?'home':view==='errors'?'library':modes.includes(view)?'speaking':view
  const title=navs.find(n=>n[0]===active)?.[2]||'单词训练'
  document.title=title+' · Ain IELTS'
  top.innerHTML=`<div class="wrap bar">${button('home',owl(true)+'Ain <em>IELTS</em>','brand')}
  <nav aria-label="主导航">${navs.map(([v,i,t])=>button(v,icon(i,18)+t,'navbtn '+(active===v?'sel':''))).join('')}</nav>
  <div class="tools">${button('api',icon('key',17)+esc(coachProvider()||'AI 设置'),'api')}${tool('theme',s.theme==='dark'?'sun':'moon','切换深浅色')}</div></div>`
}
const ctx=()=>({toast,stopSound,deck,openSpeaking:seed=>go('speaking',{seed}),study:()=>s,speak:(...args)=>speak(...args).catch(()=>toast('此设备缺少英文语音，请安装系统英语语音包')),navigate:go,mistakes:s.wrongDays[day()]?.slice()||[]})
window.addEventListener('coachchange',header)
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e})
function openLab(instant){
  if(fresh(true))go('generate',{instant})
}
function go(next='home',options={}){
  if(personalUrl){URL.revokeObjectURL(personalUrl);personalUrl=null}
  hideHover(true)
  if(next!=='home'&&view==='home')trail()
  if(next==='home'&&window.history.state?.training)window.history.replaceState(null,'')
  pauseClock()
  dispose?.();dispose=null;stopSound();pop.close();pop.replaceChildren()
  if(next==='classic'&&view!=='classic')mapPage=Math.floor(current()/10)
  view=next;session=game=null;header();window.scrollTo(0,0)
  if(next==='synonyms'){
    dispose=renderSynonymHub(main,s,{
      deck,toast,
      speak:term=>ctx().speak(term,s.accent),
      record:(w,r,m)=>{if(!fresh(true))return false;record(w,r,m);return persist()},
      startWords:(arr,title)=>start(arr,title),
      playMatch:()=>play('syn'),
      initialScene:options.scene||0
    })
  }else if(next==='map'||next==='challenge'){
    dispose=journey(main,s,{go,persist,fresh,record,toast,evidence,references,open:next==='challenge'})
  }else if(modes.includes(view)){
    main.innerHTML=`<div class="tabs">${modes.map((m,i)=>button(m,modesCN[i],'navbtn '+(view===m?'sel':''))).join('')}</div><div id="coach"></div>`
    dispose=renderCoach($('#coach'),view,{...ctx(),...options})
  }else main.innerHTML=({home,classic:map,profile:()=>calendarPage(s,day(),day().slice(0,4)),games:practice,library,errors:mistakes}[view]||home)()
}
function trail(){
  try{
    if(!window.history.state?.training)window.history.pushState({training:true},'')
  }catch{}
}
function home(){
  displayDay=day()
  const allDeck=deck()
  const n=current(),a=units[n],count=today().list.length
  const monday=(new Date().getDay()+6)%7
  const newCount=dailyTarget(s,allDeck,day())
  const errList=errors(),err=errList.length
  const dueList=due(),reviews=dueList.length
  const delayed=Object.values(s.retests).filter(t=>t<=Date.now()).length
  const titles={main:'经典词卡',cards:'词卡',practice:'练习',short:'10 分钟'}
  const slot=s.lastRun,r=s.runs[slot]
  const resumeLabel=slot==='short'?'续刷 10 分钟':slot==='practice'?'继续练习':'继续背词'
  const hint=r?titles[slot]+' · '+(r.i+1)+' / '+r.ids.length+(slot==='practice'?' 题':' · '+r.ids[r.i]):''
  const overdue=reviewQueue(s.cards,allDeck).some(w=>s.cards[id(w)].due<day())
  const scene=sceneForWord(a[0],allDeck)
  const sampleSyns=richSynonymsFor(a[0],allDeck).slice(0,3)
  const masteredTotal=allDeck.filter(passed).length
  const pct=Math.min(100,Math.round(count*100/Math.max(1,s.goal)))
  const circ=213.6
  const offset=(circ*(1-pct/100)).toFixed(1)
  let activePlan=null
  try{activePlan=normalizePlan(s.plan)}catch{}
  const daysLeft=activePlan?Math.round((Date.parse(activePlan.examDate+'T00:00:00Z')-Date.parse(day()+'T00:00:00Z'))/86400000):null
  const dueTip=reviews?'待复习：'+dueList.slice(0,6).map(w=>w.word).join(' · ')+(reviews>6?' 等 '+reviews+' 词':''):'今日暂无到期复习词'
  const newTip=newCount?'今日新词选自「'+a[0].topic+'」：'+a.filter(w=>!s.cards[id(w)]).slice(0,6).map(w=>w.word).join(' · '):'今日新词配额已完成'
  const errTip=err?'错题本高频词：'+errList.slice(0,6).map(w=>w.word).join(' · '):'暂无未掌握错词'
  const deckPct=Math.min(100,Math.round(masteredTotal*100/Math.max(1,allDeck.length)))

  const allScenes=sceneSummary(allDeck)
  // 精选展示当前场景及高频章节，填满首屏底部视觉节奏且支持一键开刷
  const orderedScenes=[...allScenes.slice(Math.max(0,scene.id-1)),...allScenes.slice(0,Math.max(0,scene.id-1))]

  return `<div class="c-home">
    <div class="c-lead">
      <section class="c-hero">
        ${owl()}
        <div>
          <div class="c-hero-badges">
            <button type="button" class="c-pill" data-do="scene-syn:${scene.id}" data-tip="${esc('雅思词汇 '+scene.code+' '+scene.title+' · '+scene.focus+'（'+scene.cue+'）')}">${icon('book',14)} 场景 ${scene.code} · ${esc(scene.title)}</button>
            <span class="c-pill muted-pill">${icon('flag',13)} 第 ${String(n+1).padStart(2,'0')} 关 · ${esc(a[0].skill)}</span>
          </div>
          <h1>${esc(a[0].topic)}</h1>
          <div class="c-queue-pills">
            <button type="button" class="c-qpill" data-do="${reviews?'review':'start'}" data-tip="${esc(dueTip)}"><i></i>待复习 <b>${reviews}</b></button>
            <button type="button" class="c-qpill new-dot" data-do="start" data-tip="${esc(newTip)}"><i></i>新词 <b>${newCount}</b></button>
            <button type="button" class="c-qpill ${err?'warn':''}" data-do="errors" data-tip="${esc(errTip)}"><i></i>错词 <b>${err}</b></button>
          </div>
        </div>
        <div>
          <div class="c-cta-row">
            ${r?button('resume',resumeLabel+icon('right',19),'btn cta'):button('start',(level()<0&&!reviews?'巩固词卡':'开始背词')+icon('right',19),'btn cta')}
            ${slot==='short'?'':button('short',icon('timer',16)+(s.runs.short?'续刷 10 分钟':'10 分钟速刷'),'shortcut')}
            ${r?button('start','按今日计划','textbtn'):''}
            ${overdue||s.spread?button('spread',s.spread?'分摊中（缓 '+heldBack(s,day()).size+'）':'分摊积压','textbtn'):''}
            ${delayed?button('repeated','回测 '+delayed,'textbtn'):''}
          </div>
          ${r?`<div class="lastPlace" title="${esc(hint)}">上次进度：${esc(hint)}</div>`:''}
          ${Object.keys(s.runs).filter(k=>k!==slot&&k!=='short').map(k=>
            button('resume:'+k,'继续'+titles[k]+' · '+(s.runs[k].i+1)+' / '+s.runs[k].ids.length,'textbtn resume-slot')
          ).join('')}
        </div>
      </section>

      <aside class="box c-ring-card">
        <div class="c-ring-top">
          <div class="c-ring-heading">
            <h2>今日打卡</h2>
            <small>${today().done?'今日已达标 ✓':'每日目标 '+s.goal+' 词'}</small>
          </div>
          <div class="c-ring-tools">
            <button type="button" class="c-icon-pill" data-do="weekly" data-tip="查看近 7 日四科掌握度与错词分析周报">${icon('note',15)}<span>周报</span></button>
            <button type="button" class="c-icon-pill" data-do="profile" data-tip="年度打卡热力图、连胜保护卡与每日提醒">${icon('timer',15)}<span>日历</span></button>
          </div>
        </div>
        <div class="c-ring-body">
          <div class="c-ring-wrap" role="progressbar" aria-label="今日打卡进度" aria-valuenow="${pct}">
            <svg class="c-ring-svg" viewBox="0 0 80 80" aria-hidden="true">
              <circle class="c-ring-track" cx="40" cy="40" r="34" fill="none" stroke-width="7"/>
              <circle class="c-ring-bar" cx="40" cy="40" r="34" fill="none" stroke-width="7" stroke-linecap="round"
                stroke-dasharray="${circ}" stroke-dashoffset="${offset}" transform="rotate(-90 40 40)"/>
            </svg>
            <em class="c-ring-pct">${pct}%</em>
          </div>
          <div class="c-ring-num">
            <button type="button" class="c-goal-btn" data-do="goal" data-tip="点击修改每日背词目标（当前 ${s.goal} 词/天）">
              <strong>${count}</strong><span>/ ${s.goal} 词</span>${icon('edit',14)}
            </button>
            <div class="c-streak-pill" data-tip="连续打卡 ${streak(s)} 天 · 累计获得 ${s.xp} XP">${flame} 连续 ${streak(s)} 天 · ${s.xp} XP</div>
          </div>
        </div>
        <div class="c-week-dots">
          ${Array.from('一二三四五六日',(t,i)=>{
            const d=day(i-monday),rec=s.daily[d],learned=rec?.list?.length||0
            return `<button type="button" class="c-wdot ${i===monday?'now':''} ${rec?.done?'hit':''}" data-do="profile"
              data-tip="${esc(d+'（周'+t+'）· '+(rec?.done?'已打卡':'未打卡')+' · 掌握 '+learned+' 词')}">
              <span>${t}</span><i>${rec?.done?icon('check',13):new Date(d+'T12:00:00').getDate()}</i>
            </button>`
          }).join('')}
        </div>
      </aside>
    </div>

    <div class="c-plan-strip" data-tip="${esc('总词库 '+allDeck.length+' 词 · 已掌握 '+masteredTotal+' 词 · 待复习 '+reviews+' 词 · 剩余未学 '+(allDeck.length-Object.keys(s.cards).length)+' 词')}">
      <div class="c-plan-left">
        <button type="button" class="c-plan-badge" data-do="plan">
          ${icon('target',17)}
          ${activePlan?`目标 <strong>${activePlan.score.toFixed(1)}</strong> · ${daysLeft>0?'距考 '+daysLeft+' 天':daysLeft===0?'今天考试':'考期已过'} · ${esc(activePlan.stage)}`:'设置目标分与考试日期'}
          ${icon('edit',14)}
        </button>
        <div class="c-plan-mini-bar" aria-hidden="true"><i style="width:${deckPct}%"></i></div>
      </div>
      <div class="c-plan-right">
        <span>已掌握 <b>${masteredTotal}</b> / ${allDeck.length}</span>
        ${button('classic','120 关词卡'+icon('next',13),'textbtn')}
      </div>
    </div>

    ${reflowHint(s,allDeck,day())}

    <div class="c-bento">
      <div class="c-bento-card">
        <div class="c-bento-head">
          <div class="c-bento-title"><i class="tile violet">${icon('link',20)}</i><div><b>同义词训练馆</b><small>22 场景 · ${SYNONYM_CLUSTERS.length}+ 词群</small></div></div>
          ${button('synonyms','进入'+icon('next',14),'textbtn')}
        </div>
        <div class="c-bento-visual grid2">
          <span class="c-mini-chip accent" data-preview-word="${esc(a[0].word)}">${esc(a[0].word)}</span>
          ${sampleSyns.slice(0,3).map(sy=>`<span class="c-mini-chip" data-preview-word="${esc(sy.term)}" data-preview-zh="${esc(sy.zh)}" data-preview-coll="${esc(sy.coll)}" data-preview-role="${esc(sy.role)}" data-preview-nuance="${esc(sy.nuance)}">↔ ${esc(sy.term)}</span>`).join('')}
        </div>
      </div>

      <div class="c-bento-card">
        <div class="c-bento-head">
          <div class="c-bento-title"><i class="tile sky">${icon('map',20)}</i><div><b>四阶闯关与快练</b><small>${s.trail.run?'第 '+s.trail.run.chapter+' 章进行中':'20 章 100 关 · 4 种题型'}</small></div></div>
          ${button(s.trail.run?'challenge':'map',(s.trail.run?'继续':'闯关')+icon('next',14),'textbtn')}
        </div>
        <div class="c-bento-visual grid2">
          ${games.map(([g,,t,d])=>`<button type="button" class="c-mini-chip" data-do="play:${g}" data-tip="${esc(t+'：'+d)}">${t}</button>`).join('')}
        </div>
      </div>

      <div class="c-bento-card">
        <div class="c-bento-head">
          <div class="c-bento-title"><i class="tile mint">${icon('mic',20)}</i><div><b>AI 听说读写</b><small>${esc(coachProvider()||'离线智能陪练可用')}</small></div></div>
          ${button('speaking','开练'+icon('next',14),'textbtn')}
        </div>
        <div class="c-bento-visual grid2">
          <button type="button" class="c-mini-chip" data-do="speaking" data-tip="Part 1/2/3 真人语音跟练与四维提分替换">口语模考</button>
          <button type="button" class="c-mini-chip" data-do="writing" data-tip="Task 1/2 官方四维评分与逐句平替升级">作文批改</button>
          <button type="button" class="c-mini-chip" data-do="generate" data-tip="用今日错词自动串成雅思短阅读或口语题">错词串题</button>
          <button type="button" class="c-mini-chip" data-do="targeted" data-tip="抽取近期易错与薄弱词进行 10 题快测">靶向补弱</button>
        </div>
      </div>
    </div>

    <section class="box c-scene-shelf" aria-label="雅思词汇 22 大场景">
      <div class="c-shelf-head">
        <div class="c-shelf-title"><b>雅思词汇 · 22 大场景</b><small>碰一碰预览核心词 · 点击进入对应场景同义词与词卡</small></div>
        ${button('synonyms','全部 22 章'+icon('next',13),'textbtn')}
      </div>
      <div class="c-shelf-track">
        ${orderedScenes.map(sc=>{
          const doneCount=sc.words.filter(passed).length
          const spct=Math.min(100,Math.round(doneCount*100/Math.max(1,sc.count)))
          const sample=sc.words.slice(0,5).map(w=>w.word).join(' · ')
          return `<button type="button" class="c-scene-tile ${sc.id===scene.id?'current':''}" data-do="scene-syn:${sc.id}"
            data-tip="${esc(sc.code+' '+sc.title+'（'+sc.focus+'）· 含 '+sample+' 等 '+sc.count+' 词')}">
            <div class="c-st-top"><em>${sc.code}</em><span>${doneCount}/${sc.count}</span></div>
            <b>${esc(sc.title)}</b>
            <i class="c-st-bar"><u style="width:${spct}%"></u></i>
          </button>`
        }).join('')}
      </div>
    </section>
  </div>`
}
function quick(act,i,t,num,color){
  return button(act,`<i class="tile ${color}">${icon(i,19)}</i>${t}<small>${num}</small>${icon('next',15)}`,'quickbtn')
}
function node(a,n,showNumber=false){
  const locked=!accessible(n)
  const sc=sceneForWord(a[0],words)
  const tip=`第 ${n+1} 关 · 场景 ${sc.code} ${sc.title} · 含 ${a.slice(0,5).map(w=>w.word).join(', ')} 等 ${a.length} 词`
  return `<button class="node ${locked?'muted':n===level()?'here':''}" data-do="unit:${n}" data-tip="${esc(tip)}">${island(n,locked,!locked&&complete(a))}<b>${esc(a[0].topic)}</b><small>${locked||showNumber?'第 '+(n+1)+' 关':complete(a)?'已通关':a.filter(passed).length+' / '+a.length+' 词'}</small></button>`
}
function pageTitle(en,title,desc=''){
  return `<div class="title"><small>${en}</small><h1>${title}</h1>${desc?'<p>'+desc+'</p>':''}</div>`
}
function map(){
  const maxPage=Math.ceil(units.length/10)-1
  mapPage=Math.max(0,Math.min(maxPage,mapPage))
  const offset=mapPage*10
  const page=units.slice(offset,offset+10)
  return pageTitle('CLASSIC DECK','经典词卡','共 '+units.length+' 关 · 每关全词掌握后，领取专属徽章和 30 XP。')+
    `<div class="maptools"><button class="chip" aria-label="上一章" data-do="mappage:${mapPage-1}" ${mapPage===0?'disabled':''}>${icon('back',18)}</button><select id="chapter" aria-label="选择地图章节">${units.filter((_,i)=>i%10===0).map((a,j)=>`<option value="${j}" ${j===mapPage?'selected':''}>第 ${j*10+1}–${Math.min((j+1)*10,units.length)} 关 · ${esc(a[0].topic)}</option>`).join('')}</select><button class="chip" aria-label="下一章" data-do="mappage:${mapPage+1}" ${mapPage===maxPage?'disabled':''}>${icon('right',18)}</button>${button('mappage:'+Math.floor(current()/10),'当前关','textbtn')}</div>
    <div class="mapgrid">${page.map((a,i)=>{
      const n=i+offset
      return `<div class="box mapnode">${node(a,n,true)}<small>${esc(a[0].skill)} · ${a.filter(passed).length} / ${a.length} 词</small>${progress(a.filter(passed).length,a.length)}<span class="badge ${complete(a)?'earned':''}">${icon(complete(a)?'check':'lock',14)} ${esc(badges[n])}</span></div>`
    }).join('')}</div>`
}
function gameList(){
  return `<section class="box games"><div class="row"><h2>专项练习</h2>${view==='home'?button('games','练习场'+icon('next',14),'textbtn'):''}</div><div class="gamegrid">${games.map(([g,i,t,d],j)=>button('play:'+g,`<i class="tile ${['sky','peach','violet','mint'][j]}">${icon(i,23)}</i><b>${t}</b><small>${d}</small>`,'gamebtn')).join('')}</div></section>`
}
function practice(){
  return pageTitle('QUICK PRACTICE','练习场','优先复习错词，再从已解锁关卡和导入词书抽题。')+gameList()+`<div class="box practiceMore">${quick('targeted','target','今日靶向补弱小测','10–15 词','mint')}${quick('daily-errors','edit','今日错词练习',(s.wrongDays[day()]?.length||0)+' 词','mint')}${quick('errors','note','错题回炉',errors().length+' 词','peach')}${quick('generate','spark','用今日错词出题','','violet')}</div>`
}
function popup(title,body){
  pop.innerHTML=`<div class="row"><h2>${esc(title)}</h2>${tool('close','close','关闭')}</div>${body}`
  pop.showModal()
}
function mistakes(){
  const bad=errors()
  return pageTitle('TRY AGAIN','错题本','鼠标碰一碰单词即可速览同义替换与搭配，掌握后自动移出。')+`<div class="box"><div class="actions mistakeLinks">${button('daily-errors','今日错词练习')}${s.wrongDays[day()]?.length?button('lab:reading','错词短阅读','btn light')+button('lab:speaking','错词口语串题','btn light'):''}${button('repeated','反复错词与回测','btn light')}${button('weekly','学习周报','textbtn')}</div>${bad.length?button('retry','复习 '+bad.length+' 个错词 '+icon('right')):'暂时没有错题，去背词或同义词馆试一试吧。'}${bad.map(w=>`<div class="wordrow" data-preview-word="${esc(w.word)}"><b lang="en">${esc(w.word)}</b> <span>${esc(w.zh)}</span><small>错 ${s.errors[id(w)]} 次</small></div>`).join('')}</div>`
}


function library(){
  const books=s.books
  const scenes=sceneSummary(deck())
  return pageTitle('MY LIBRARY','词库与备份','碰一碰任意词条可速览同义词与场景；换设备前建议导出备份。')+
  `<div class="lib"><section class="box"><div class="row"><h2>词库 · ${deck().length} 词</h2>${button('upload','导入词书')}</div>
    <input type="file" id="upload" accept=".csv,.txt,.json" hidden>
    <p class="hint">支持 CSV / TXT / JSON · ${button('format','格式示例','textbtn')}</p>
    ${quick('classic','book','雅思核心词汇（120 关）',words.length+' 词','mint')}
    ${quick('synonyms','link','22 大场景 · 同义词群',scenes.length+' 章','sky')}
    ${quick('saved','spark','收藏的关联同义词',s.bookmarks.length+' 词','violet')}
    ${quick('errors','note','我的错题本',errors().length+' 词','peach')}
    <input type="search" id="searchWord" placeholder="搜单词、中文或同义词（碰一碰结果即看详情）" aria-label="查词" maxlength="75"><div id="matches"></div>
    ${books.map((b,i)=>quick('book:'+i,'book',esc(b.name),b.words.length+' 词','sky')).join('')}
    <h3>本地真题与材料</h3>
    <p class="hint">从本机选取自己的 PDF、图片、音频或文本。材料不上传、不随备份导出。TXT 会在本页匹配词卡，刷新后清空。</p>
    <input type="file" id="personal" hidden accept=".pdf,.txt,.jpg,.jpeg,.webp,.png,.mp3,.wav,.m4a,.ogg">
    <div class="actions">${button('personal','选择本地材料','chip')}${button('forget-text','清除文本匹配','textbtn')}</div><div id="localFile"></div>
    ${localMaterials.length?localMaterials.map((m,i)=>m.book?quick('material:'+i,'book',esc(m.name),'导入','peach'):`<a class="quickbtn" href="materials/${encodeURIComponent(m.name)}" download>${icon('note')}${esc(m.name)}<small>下载课件</small></a>`).join(''):'<p class="hint">将词书或课件放入 materials/ 后，重启服务或重新构建即可在这里看到。</p>'}
    </section>
    <section class="box"><h2>学习备份</h2><p class="hint">v3 · 学习计划、词书、续学位置、作答历史、错题、收藏、回测和作文草稿。备份不含 API Key。</p>
    <p class="hint">离线文件和网站的进度不会自动互通。切换前请导出备份，再到新页面恢复。</p>
    <div class="actions">${button('export','导出备份')}${button('restore','恢复备份','btn light')}${undoAvailable()?button('undo','撤销最近一次导入','textbtn'):''}</div>
    <input id="restore" type="file" accept=".json" hidden><h3>安装到设备</h3><p class="hint">在 HTTPS 或本机服务打开，用浏览器菜单「添加到主屏幕」。首次加载完成后可离线复习。</p>
    ${installPrompt?button('install','安装 Ain IELTS'):''}</section></div>`
}
function writing(){
  try{return currentWriting(localStorage)}catch{return {}}
}
function download(raw,name='Ain-IELTS'){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}))
  a.download=name+'-'+day()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function exportStudy(){
  if(!dirty&&!damaged&&!fresh())return
  download(JSON.stringify({...s,writing:writing(),exportedAt:new Date().toISOString()}))
}
function undoAvailable(){
  try{return localStorage.getItem(undoKey)!==null}catch{return false}
}
function preview(incoming,label,undo=false,note=''){
  const current={...s,writing:currentWriting(localStorage)}
  const stats=previewChanges(current,incoming)
  proposal={incoming,current,undo}
  const {added,conflicts,removed,overwritten}=stats
  popup(label,`<div class="changes">
    <div><b>新增 ${added}</b><b>冲突 ${conflicts}</b><b>覆盖 ${overwritten}</b></div>
    <p>${esc(note)}${incoming.books.length} 本词书 · ${Object.keys(incoming.cards).length} 个已学词 · ${incoming.history.length} 次作答</p>
    <p>${incoming.plan?'目标 '+incoming.plan.score.toFixed(1)+' 分 · 考试 '+esc(incoming.plan.examDate):'未设备考计划'} · 每日 ${incoming.goal} 词</p>
    <p class="hint">按词卡、整本词书、逐次作答、日记录、草稿及设置项计数。相同项跳过。覆盖数含 ${conflicts} 个冲突和 ${removed} 个仅当前存档有的项目。</p>
    <p>${undo?'撤销将回到导入前。之后的进度会被替换，请先导出。':'确认后才写入，最近一次导入可以撤销。'}${damaged?'原档无法读取，请先下载原始存档，损坏数据无法撤销。':''}</p>
    <p class="import-fail" role="alert"></p>
    <div class="actions">${button('close','取消','btn light')}${button('confirm-import',undo?'确认撤销':'确认导入')}</div>
  </div>`)
}
function showBackup(raw,undo=false){
  const obj=JSON.parse(raw)
  const incoming=restore(obj)
  if(obj.version===1)keepProgress(true,incoming)
  const ids=new Set([...words,...incoming.books.flatMap(b=>b.words)].map(id))
  for(const r of Object.values(incoming.runs)){
    if(r.ids.some(k=>!ids.has(k)))throw Error('备份缺少本轮使用的词，请检查词书')
  }
  const draft=importWriting(obj.writing,currentWriting(localStorage))
  const label=undo?'撤销最近一次导入':'恢复备份 · v'+obj.version
  preview({...incoming,writing:draft},label,undo,obj.version<3?'旧版迁移，保留原复习日期。':'')
}
function applyImport(){
  if(!proposal||!fresh(true))return
  const {current,incoming,undo}=proposal
  try{
    if(JSON.stringify(current.writing)!==JSON.stringify(currentWriting(localStorage)))throw Error('作文草稿已更新，请重新预览')
    restore(incoming)
    const raw=replaceProgress(localStorage,current,incoming,undo)
    adopt(raw)
    proposal=null
    go('library')
    toast(undo?'已撤销，进度恢复到导入前':'已导入，可在学习备份中撤销')
  }catch(err){
    $('.import-fail').textContent=err.message.includes('作文')?err.message:'写入失败，原档已保留。请检查存储空间或先导出备份。'
  }
}
function importText(text,name){
  const data=parseBook(text,name)
  const existing=new Set(deck().map(id)), fresh=data.filter(w=>!existing.has(id(w)))
  if(!fresh.length)return toast('词库中已有这些单词，未重复添加')
  const incoming={...s,books:[...s.books,{name:name.slice(0,120),words:fresh}],writing:currentWriting(localStorage)}
  preview(incoming,'导入词书',false,`新增 ${fresh.length} 词，已跳过 ${data.length-fresh.length} 个重复词。${name.slice(0,80)} · `)
}

let personalUrl
function personalFile(f){
  if(personalUrl)URL.revokeObjectURL(personalUrl)
  const kind=f.type==='application/pdf'?'pdf':/^image\/(png|jpeg|webp)$/.test(f.type)?'img':f.type.startsWith('audio/')?'audio':f.type==='text/plain'?'txt':null
  const target=$('#localFile')
  target.replaceChildren()
  if(!kind)return toast('支持 PDF、图片、音频和 TXT 文件')
  const title=document.createElement('h3')
  title.textContent=f.name
  target.append(title)
  const el=document.createElement(({img:'img',audio:'audio',pdf:'a',txt:'pre'})[kind])
  target.append(el)
  if(kind==='txt'){
    if(f.size>3000000)return toast('文本请控制在 3 MB 内')
    return f.text().then(text=>{
      el.textContent=text
      if(el.isConnected){
        personalSentences=new Map()
        const lookup=new Set(deck().map(id))
        let i=0
        for(const sentence of text.split(/(?<=[.!?])\s+|[\r\n]+/)){
          i++
          if(sentence.length<12||sentence.length>520)continue
          for(const k of sentence.toLowerCase().match(/[a-z]+(?:['-][a-z]+)*/g)||[]){
            if(lookup.has(k)&&!personalSentences.has(k))personalSentences.set(k,{id:'local-'+i,ielts_context:sentence})
          }
        }
        title.textContent+=' · 匹配 '+personalSentences.size+' 词，本页可用'
      }
    }).catch(()=>toast('无法读取本地文本'))
  }
  personalUrl=URL.createObjectURL(f)
  if(kind==='pdf'){
    el.href=personalUrl;el.target='_blank';el.rel='noopener noreferrer'
    el.textContent='在浏览器打开本地 PDF ↗'
    return
  }
  el.controls=true
  el.src=personalUrl
}

async function loadMaterials(){
  try{
    const raw=window.AIN_MATERIALS??await fetch('./materials/index.json').then(r=>r.json())
    localMaterials=raw.filter(m=>!m.kind&&m.name&&!/[\\/]/.test(m.name)&&m.name!=='.'&&m.name!=='..')
    if(view==='library')go('library')
  }catch{}
}
document.addEventListener('change',async e=>{
  const input=e.target,f=input.files?.[0]
  if(input.id==='chapter'){mapPage=Number(input.value);go('classic');return}
  if(input.id==='personal'&&f){input.value='';return personalFile(f)}
  if(!f||!['upload','restore'].includes(input.id))return
  input.value=''
  try{
    if(f.size>(input.id==='upload'?5000000:16000000))throw Error('文件过大，请拆分后再导入')
    const raw=await f.text()
    if(input.id==='upload')return importText(raw,f.name)
    showBackup(raw)
  }catch(err){toast(err instanceof SyntaxError?'JSON 文件格式有误':err.message)}
})
function unique(arr){return [...new Map(arr.map(w=>[id(w),w])).values()]}
function clockText(ms){
  const seconds=Math.ceil(ms/1000)
  return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
}
let tick,started,displayDay=day()
function debitTime(){
  if(!started||session?.slot!=='short')return
  session.ms=Math.max(0,session.ms-Math.max(0,Date.now()-started))
  started=Date.now()
}
function stopTimer(){
  clearInterval(tick);started=null
}
function pauseClock(){
  if(!started)return
  debitTime();stopTimer()
  if(session?.slot==='short')checkpoint()
}
function runTimer(){
  stopTimer()
  if(session?.slot!=='short'||document.hidden)return
  started=Date.now()
  tick=setInterval(()=>{
    debitTime()
    if($('#short-clock'))$('#short-clock').textContent=clockText(session.ms)
    if(session.ms<=0){
      stopTimer()
      checkpoint()
      go()
      toast('10 分钟到了，已保留剩下的词。可继续下一段。')
    }
  },500)
}
function checkpoint(){
  if(!session)return
  debitTime()
  const {slot,arr,i,title,unit,fuzzy,reviews,flip,xp,was,ms}=session
  saveRun(s,slot,i>=arr.length?null:{ids:arr.map(id),i,title,unit,fuzzy:[...fuzzy],reviews:[...reviews],flip,xp,was,ms})
  persist()
}
function savePractice(){
  const g=game
  const {list,i,kind,failed,done,right,answered,selected,typed}=g
  saveRun(s,'practice',i===list.length?null:{ids:list.map(id),i,kind,failed:[...failed],done:[...done],right,answered,selected,typed})
  persist()
}
function training(next){
  hideHover(true)
  if(view==='home')trail()
  dispose?.();dispose=null;stopSound();stopTimer();session=game=null
  view=next
  header()
}
function resume(slot=s.lastRun){
  const r=s.runs[slot]
  if(!r)return toast('还没有未完成的练习')
  const lookup=new Map(deck().map(w=>[id(w),w]))
  const arr=r.ids.map(k=>lookup.get(k))
  if(arr.some(w=>!w))return toast('词书不完整，请先恢复学习备份')
  if(slot==='practice'){
    training('game')
    game={...r,matching:['syn','pair'].includes(r.kind),list:arr,chosen:null,failed:new Set(r.failed),done:new Set(r.done),options:deck()}
    if(slot!==s.lastRun)savePractice()
    return round()
  }
  training('study')
  session={...r,arr,slot,reviews:new Set(r.reviews),fuzzy:new Set(r.fuzzy),checked:today().done,ms:r.ms||600000}
  if(slot!==s.lastRun)checkpoint()
  runTimer()
  card()
}
function start(arr,title,unit=-1,reviews=[],slot=unit>=0?'main':'cards'){
  if(!arr.length)return toast('暂时没有需要复习的词')
  training('study')
  session={arr:unique(arr),slot,title,unit,reviews:new Set(reviews.map(id)),i:0,flip:false,fuzzy:new Set(),xp:s.xp,was:level(),checked:today().done,ms:600000}
  checkpoint()
  runTimer()
  card()
}
function startUnit(i,auto=false,short=false){
  if(!accessible(i))return toast('先掌握上一关的全部单词来解锁')
  const u=units[i],skip=heldBack(s,day())
  const a=complete(u)?u:u.filter(w=>!passed(w))
  const reviews=auto?unique([...due(),...errors().filter(w=>!skip.has(id(w)))]):[]
  let fresh=a
  if(auto){
    const limit=dailyTarget(s,deck(),day())
    const newWords=a.filter(w=>!s.cards[id(w)])
    const old=a.filter(w=>s.cards[id(w)]&&!skip.has(id(w))&&!passed(w))
    fresh=level()<0?(reviews.length?[]:u):[...old,...newWords.slice(0,limit)]
    if(!fresh.length&&!reviews.length){
      if(skip.size)return toast('已完成今天的分摊任务，可在分摊设置中调整')
      if(short)return start(shuffle(deck().filter(passed)).slice(0,20),'10 分钟巩固',-1,[],'short')
      return popup('今天的计划已完成',`<p class="hint">可以休息了，也可以自行加练本关。新词会计入今天的记录。</p>${button('extra:'+i,'加练本关')}`)
    }
  }
  const list=unique([...reviews,...fresh])
  start(short?list.slice(0,20):list,short?'10 分钟学习':'第 '+(i+1)+' 关 · '+u[0].topic,i,reviews,short?'short':'main')
}
function openSpread(){
  const past=reviewQueue(s.cards,deck()).filter(w=>s.cards[id(w)].due<day())
  if(!past.length&&!s.spread)return toast('没有积压的复习词')
  popup('分摊积压',`<p class="hint">只分配过期未复习的 ${past.length} 个词。当天新增的到期词照常复习，原来的记忆间隔和日期不变。</p>
    <div class="actions">${[...new Set([2,3,5,7,s.spread?.days||3])].map(n=>button('days:'+n,n+' 天','chip')).join('')}</div>
    <div id="spreadRows"></div>
    <div class="actions">${s.spread?button('clear-spread','取消分摊','btn light'):''}${past.length?button('apply-spread','按此分摊'):''}</div>
    <p class="hint">计划从今天开始，没做完会累计到次日。已保存的练习仍可按原顺序续学。</p>`)
  renderSpread(s.spread?.days||3)
}
function renderSpread(n){
  const past=reviewQueue(s.cards,deck()).filter(w=>s.cards[id(w)].due<day())
  const counts=allocations(past.length,n)
  const rows=$('#spreadRows')
  rows.dataset.days=n
  pop.querySelectorAll('[data-do^="days:"]').forEach(x=>x.classList.toggle('on',x.dataset.do==='days:'+n))
  const old=heldBack(s,day())
  const todayDue=reviewQueue(s.cards,deck()).filter(w=>s.cards[id(w)].due===day()).length
  rows.innerHTML=`<table><thead><tr><th>日期</th><th>当前安排</th><th>分摊后</th></tr></thead>
    <tbody>${counts.slice(0,7).map((count,i)=>{
      const date=day(i)
      const fixed=i?Object.values(s.cards).filter(c=>c.due===date).length:todayDue
      const hold=heldBack(s,date)
      const last=i?heldBack(s,day(i-1)):null
      const before=past.filter(w=>i?(last.has(id(w))&&!hold.has(id(w))):!old.has(id(w))).length
      return `<tr><th>${i?date.slice(5):'今天'}</th><td>${fixed+before} 词</td><td>${fixed+count} 词</td></tr>`
    }).join('')}</tbody></table>${n>7?'<p class="hint">预览前 7 天，共 '+n+' 天，最后一天为 '+day(n-1)+'。</p>':''}`
}
function insights(tab){
  openInsights(tab,s,deck(),day(),{
    lab:openLab,provider:coachProvider(),
    practice:(kind,items)=>play(kind==='listen'?'dictate':kind,items),
    delay:(w,minutes)=>{
      if(!fresh(true))return false
      const t=new Date()
      if(minutes===1440)t.setDate(t.getDate()+1)
      else t.setMinutes(t.getMinutes()+minutes)
      const target=s,backup={...s.retests}
      s.retests[id(w)]=t.getTime()
      if(!persist()){target.retests=backup;return false}
      toast('已安排延迟回测')
      return true
    }
  })
}

let personalSentences=new Map()
async function evidence(w){
  const refs=await wordEvidence(w.word,s)
  // Personal material is view-only and never sent to the coach.
  const local=personalSentences.get(id(w))
  if(local){
    const item={headword:w.word,synonyms:w.syn||[],exam_trap:w.coll?'词卡搭配 '+w.coll:'核对原句中的词性。',...local,source:'个人导入文本 · 仅此页面'}
    refs.unshift(item)
  }
  return refs
}
function references(refs){
  return refs.map((r,i)=>{
    const source=r.url?.startsWith('https://ielts.org/')?`<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.source)} ↗</a>`:esc(r.source)
    const text=`<p class="j-english" lang="en">${esc(r.ielts_context)}</p>
    <p>近义表达　${esc(r.synonyms.join(' · ')||'暂无')}</p>
    <p>${esc(r.exam_trap)}</p><small>${source} · [语料 ${esc(r.id)}]</small>`
    return i?`<details><summary>${esc(r.headword)} · 相关语境</summary>${text}</details>`:text
  }).join('')
}
async function contextFor(w){
  const old=session
  const refs=await evidence(w)
  if(!old||session!==old||session.arr[session.i]!==w||pop.open)return
  popup(w.word+' · 考试语境',`<div class="j-evidence">${refs.length?references(refs):'<p>本机未收录这个词的考试语境，可先复习自己的例句。</p><p>'+esc(w.example||w.zh)+'</p>'}</div>`)
}

function synonyms(w){
  const list=richSynonymsFor(w,deck())
  if(!list.length)return ''
  return `<div class="flash-syn-zone">
    <div class="flash-syn-head"><small>${icon('link',14)} 同义替换词群</small><span>碰一碰速览词义与辨析</span></div>
    <div class="flash-syn-list">${list.map(item=>{
      const act=item.synIndex>=0?'synonym:'+item.synIndex:'synterm:'+encodeURIComponent(item.term)
      return `<button type="button" class="syn-pill" data-do="${act}"
        data-preview-word="${esc(item.term)}"
        data-preview-zh="${esc(item.zh)}"
        data-preview-coll="${esc(item.coll)}"
        data-preview-role="${esc(item.role)}"
        data-preview-nuance="${esc(item.nuance)}">
        <span lang="en">${esc(item.term)}</span><em>${esc(item.role)}</em>
      </button>`
    }).join('')}</div>
  </div>`
}
function saveTermBookmark(term,w){
  const clean=decodeURIComponent(term).trim(),k=clean.toLowerCase()
  if(!safeWord(k))return
  const had=s.bookmarks.includes(k)
  const prior=s,before=JSON.stringify(s)
  if(had)s.bookmarks=s.bookmarks.filter(a=>a!==k)
  else{
    if(!deck().some(v=>id(v)===k)){
      let book=s.books.find(b=>b.name==='关联表达'&&b.words.length<5000)
      if(!book){book={name:'关联表达',words:[]};s.books.push(book)}
      book.words.push(...parseBook(JSON.stringify([{word:clean,zh:w?.zh||'近义表达',skill:w?.skill||'Reading',syn:w?[w.word]:['related'],topic:'关联表达',hook:w?'通过 '+w.word+' 关联记忆。':'同义词馆收藏表达。'}]),'related.json'))
    }
    s.bookmarks.push(k)
  }
  pop.close()
  if(!persist()){if(s===prior)s=JSON.parse(before);return}
  toast(had?'已移出关联词复习':'已加入词库 · 关联词复习')
}
function linkedSense(w,j){
  const alias=w.syn[j].trim(),key=alias.toLowerCase()
  const match=deck().find(v=>id(v)===key)
  // One saved spelling represents one card. If the linked headword is used
  // with another part of speech, keep the source sentence as the review card.
  const conflict=match&&w.pos&&match.pos&&w.pos!==match.pos
  return {alias,match,conflict,k:conflict?id(w):key}
}
function related(w,j){
  const {alias,match,conflict,k}=linkedSense(w,j)
  const meaning=w.zh.replace(/^[a-z]+\.\s*/,'')
  const pos=w.pos||w.zh.split(' ')[0]
  const text=conflict?`<p class="hint">词库另收了 ${esc(alias)}（${esc(match.zh)}）。这次按 ${esc(w.word)} 的例句复习这组用法。</p>`:
    match&&match.zh!==w.zh?`<p class="hint">词库中的独立义项 · ${esc(match.zh)}</p>`:''
  const label=s.bookmarks.includes(k)?'已收藏 · 移出复习':conflict?'收藏原词与用法':'加入关联词复习'
  popup(alias,`<div class="related"><small>${esc(w.skill||'综合')} · ${esc(pos)}</small><h3>${esc(meaning)}</h3><p>${esc(w.word)} ↔ ${esc(alias)}</p>
    ${text}<p class="hint">这里展示的是当前语境中的近义表达。搭配和语法可能不同。</p>
    <div class="actions">${match&&!conflict?button('jump:'+j,'查看关联词卡','btn light'):''}${safeWord(k)?button('saveword:'+j,label):''}</div></div>`)
}
function saveRelated(w,j){
  const {alias:term,k}=linkedSense(w,j)
  if(!safeWord(k))return
  const had=s.bookmarks.includes(k)
  const prior=s,before=JSON.stringify(s)
  if(had)s.bookmarks=s.bookmarks.filter(a=>a!==k)
  else {
    if(!deck().some(v=>id(v)===k)){
      let book=s.books.find(b=>b.name==='关联表达'&&b.words.length<5000)
      if(!book){book={name:'关联表达',words:[]};s.books.push(book)}
      book.words.push(...parseBook(JSON.stringify([{word:term,zh:w.zh,skill:w.skill||'Reading',syn:[w.word],topic:'关联表达',hook:'通过 '+w.word+' 记忆这一表达。'}]),'related.json'))
    }
    s.bookmarks.push(k)
  }
  pop.close()
  if(!persist()){if(s===prior)s=JSON.parse(before);return}
  toast(had?'已移出关联词复习':'已加入词库 · 关联词复习')
}
let results=[]
document.addEventListener('input',e=>{
  if(game&&!game.answered&&e.target.matches('#spelling input')){game.typed=e.target.value;savePractice();return}
  if(e.target.id!=='searchWord')return
  const q=e.target.value.trim().toLowerCase()
  if(!q){$('#matches').innerHTML='';return}
  const rank=w=>id(w)===q?0:id(w).startsWith(q)?1:2
  results=deck().filter(w=>[w.word,w.zh,...w.syn].some(v=>v.toLowerCase().includes(q))).sort((a,b)=>rank(a)-rank(b)).slice(0,10)
  $('#matches').innerHTML=results.length?results.map((w,j)=>`<button class="lookup" data-do="result:${j}" data-preview-word="${esc(w.word)}"><b lang="en">${esc(w.word)}</b><small>${esc(w.zh)}</small></button>`).join(''):'<p class="hint">没有匹配的词条</p>'
})
const mask=w=>w.example?.replace(new RegExp('\\b'+w.word+'\\b','gi'),'______')
function memoryNotes(w,info){
  const raw=(w.root||'').trim()
  const ipa=/^\/([^/]+)\/(?:\s*·\s*(.*))?$/.exec(raw)
  const form=ipa?ipa[2]:raw
  const recall=w.collZh&&w.hook?.startsWith('用“'+w.collZh+'”回想 ')
  return (ipa?info('发音参考','/'+ipa[1]+'/'):'')+
    info(form?.startsWith('同族词')?'词族与词形':'词形与构词',form)+
    (recall?'':info('记忆联想',w.hook))
}
function phrase(w){
  if(!w.coll)return ''
  const active=w.collZh&&w.coll.toLowerCase().includes(id(w))
  return `<div><small>高频搭配</small><span lang="en">${esc(w.coll)}</span>${w.collZh?' · '+esc(w.collZh):''}
    ${active?button('recall','遮词回想 '+icon('next',13),'textbtn phrase-test'):''}</div>`
}
function recallPhrase(w){
  const blank=w.coll.replace(new RegExp('\\b'+w.word+'\\b','i'),'______')
  popup('遮词回想',`<form id="phrase-test">
    <p>${esc(w.collZh)}</p><p class="phrase-line" lang="en">${esc(blank)}</p>
    <input aria-label="补全搭配" lang="en" required autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="75" placeholder="写出缺少的英文词">
    <div role="status" aria-live="polite"></div>
    <div class="actions"><button type="submit" class="btn">核对答案</button>
    <button type="button" class="btn light">看提示</button></div>
    <small>只练这组搭配。返回词卡后再选择记忆程度。</small></form>`)
  const form=$('#phrase-test'), field=form.querySelector('input')
  const help=form.querySelector('button[type=button]'),status=form.querySelector('[role=status]')
  field.focus()
  help.onclick=()=>{
    status.textContent='首字母 '+w.word[0]+' · '+w.word.length+' 个字符 · '+w.zh
    field.focus()
  }
  form.onsubmit=e=>{
    e.preventDefault()
    if(field.value.trim().toLowerCase()!==id(w)){
      status.textContent='再试一次。核对词形和拼写，或返回词卡查看原句。'
      field.focus()
      field.select()
      return
    }
    field.readOnly=true
    status.innerHTML=`<strong>✓ 答对了</strong> · ${esc(w.coll)}<p lang="en">${esc(w.example)}</p>`
    form.querySelector('.actions').innerHTML=button('close','返回词卡')
    form.querySelector('.actions button').focus()
  }
}
const ratings=['认识','模糊','不认识']
const defaultKeys=[' ','a','d']
const choices=[...' abcdefghijklmnopqrstuvwxyz0123456789']
const keyName=k=>k===' '?'空格':k.toUpperCase()
const keyStore='ain-ielts.gradeKeys.v1'
function validKeys(keys){
  return Array.isArray(keys)&&keys.length===3&&new Set(keys).size===3&&keys.every(k=>choices.includes(k))
}
let gradeKeys=defaultKeys
try{
  const saved=JSON.parse(localStorage.getItem(keyStore))
  if(validKeys(saved))gradeKeys=saved
}catch{}

function editKeys(){
  const fields=ratings.map((name,i)=>`<label>${name}
    <select>${choices.map(k=>`<option value="${k}" ${gradeKeys[i]===k?'selected':''}>${keyName(k)}</option>`).join('')}</select></label>`).join('')
  popup('背词快捷键',`<p>正面按空格查看释义，翻开后按以下快捷键评分。</p>
    <form id="gradeKeys"><div class="actions">${fields}</div>
    <p role="alert"></p><div class="actions"><button type="button" class="chip">恢复默认</button>
    <button class="btn">保存</button></div></form>`)
  const form=pop.querySelector('form')
  const selects=[...form.querySelectorAll('select')]
  form.querySelector('.chip').onclick=()=>selects.forEach((el,i)=>el.value=defaultKeys[i])
  form.onsubmit=e=>{
    e.preventDefault()
    const keys=selects.map(el=>el.value)
    const error=form.querySelector('[role=alert]')
    if(!validKeys(keys)){error.textContent='三个快捷键不能重复';return}
    try{localStorage.setItem(keyStore,JSON.stringify(keys))}
    catch{error.textContent='浏览器无法保存快捷键';return}
    gradeKeys=keys
    pop.close()
    card()
  }
}

const srsIntroKey='ain-ielts.srsIntro.v1'
function showSrsGuide(manual=false){
  try{localStorage.setItem(srsIntroKey,'1')}catch{}
  popup(manual?'三档记忆排期规则':'开始前 · 三档记忆节奏（仅首次提示）',`<div class="srs-guide">
    <div class="srs-guide-row"><span class="grade-dot" style="background:var(--accent)"></span><div><b>认识</b><small>按艾宾浩斯 / SM-2 记忆曲线自动拉长下次复习间隔（1 → 2 → 4 → 7 → 15 → 30 天）</small></div></div>
    <div class="srs-guide-row"><span class="grade-dot" style="background:var(--accent-warm)"></span><div><b>模糊</b><small>本轮后半段自动重测一次，并在次日优先安排复习</small></div></div>
    <div class="srs-guide-row"><span class="grade-dot" style="background:var(--status-error)"></span><div><b>不认识</b><small>几张卡片后立即回炉再记，并加入错词巩固，直到真正掌握</small></div></div>
  </div>
  <p class="hint">为保持背词界面清爽专注，评分按钮上不再重复显示天数。随时可点右上角「?」回顾。</p>
  <div class="actions">${button('close','知道了，开始背词')}</div>`)
}
function extractIpaAndNote(w){
  const raw=(w.root||'').trim()
  const ipa=/^\/([^/]+)\/(?:\s*·\s*(.*))?$/.exec(raw)
  const form=ipa?(ipa[2]||''):raw
  const recall=w.collZh&&w.hook?.startsWith('用“'+w.collZh+'”回想 ')
  const hook=recall?'':(w.hook||'')
  const tip=[form,hook].filter(Boolean).join(' · ')
  return {ipa:ipa?'/'+ipa[1]+'/':'', form, hook, tip}
}

function card(){
  hideHover(true)
  if(!session)return
  stopSound()
  hideHover(true)
  const {arr,title,i,flip}=session,w=arr[i]
  const allDeck=deck()
  const review=session.reviews?.has(id(w))
  const reading=arr.slice(0,i).includes(w)?'本轮回炉':review?'到期与错词回顾':title
  const link=encodeURIComponent(w.word.toLowerCase().replaceAll(' ','-'))
  const sc=sceneForWord(w,allDeck)
  const richSyns=richSynonymsFor(w,allDeck)
  const {ipa,tip}=extractIpaAndNote(w)
  const activeColl=w.coll&&w.collZh&&w.coll.toLowerCase().includes(id(w))
  const scenePeers=(sceneSummary(allDeck)[sc.id-1]?.words||[]).filter(v=>id(v)!==id(w)).slice(0,5).map(v=>v.word).join(' · ')

  main.innerHTML=`<div class="study recall">
   <div class="row">${tool('home','back','暂停并退出')}<b>${esc(reading)}</b><span><button type="button" class="textbtn keys" data-do="srs-help" data-tip="认识：动态拉长复习周期 · 模糊：本轮重测+明日优先 · 不认识：当轮回炉" aria-label="记忆规则说明">?</button>${button('grade-keys','快捷键','textbtn keys')} ${i+1} / ${arr.length}</span></div>${progress(i+1,arr.length)}
   ${session.slot==='short'?`<div class="shortRow">${icon('timer',17)}<b id="short-clock">${clockText(session.ms)}</b><small>剩余</small>${button('home','暂停保存','textbtn')}</div>`:''}
   <article class="box flash${flip?' turned':''}">
   <div class="flash-top-tags">
     <span class="c-pill" data-tip="${esc('雅思词汇 '+sc.code+' '+sc.title+' · '+sc.focus+(scenePeers?' · 同场景词：'+scenePeers:''))}">场景 ${sc.code} · ${esc(sc.title)}</span>
     <span class="c-pill muted-pill">${esc(w.skill||'词汇')} · ${esc(w.topic||title)}</span>
   </div>
   <h1 lang="en">${esc(w.word)}</h1>
   ${ipa?`<div class="flash-ipa">${esc(ipa)}</div>`:''}
   <div class="actions center">${['GB','US'].map((ac,j)=>button('sound:'+ac,icon('sound',16)+(j?'美':'英'),'chip '+(s.accent===ac?'on':''))).join('')}${button('slow','0.75×','chip')}</div>
   ${flip?`<h2>${esc(w.zh)}</h2>
   ${synonyms(w)}
   <div class="flash-zj-bar">
     ${w.coll?`<div class="zj-coll-box" data-tip="${esc('地道搭配 · '+(w.collZh||'语境高频组合'))}"><div><em>搭</em><b lang="en">${esc(w.coll)}</b>${w.collZh?' <small>'+esc(w.collZh)+'</small>':''}</div>${activeColl?button('recall','拼写自测','textbtn'):''}</div>`:''}
     ${tip?`<button type="button" class="zj-note-chip" data-do="note-pop" data-tip="${esc(tip)}"><em>记</em>词源与助记</button>`:''}
   </div>
   ${w.example?`<div class="context">${button('sentence',icon('sound',16)+' 跟读','textbtn')}<span lang="en">${esc(w.example)}</span><p>${esc(w.cn)}</p></div>`:''}`:
   `<div class="think">${w.example?esc(mask(w)):'先在脑海里回想词义与同义替换…'}</div>
   ${richSyns.length?`<div class="flash-front-syn" data-tip="${esc('同义线索：'+richSyns.map(x=>x.term).join(' · '))}">${icon('link',13)} 关联 ${richSyns.length} 个同义替换（碰一碰偷看线索）</div><br>`:''}
   ${button('flip','查看释义 <kbd>Space</kbd>')}`}
   <div class="j-context">${button('evidence',icon('book',15)+' 真题语境','textbtn')}</div>
   <div class="dict"><a target="_blank" rel="noopener noreferrer" href="https://www.oxfordlearnersdictionaries.com/definition/english/${link}">Oxford ↗</a><a target="_blank" rel="noopener noreferrer" href="https://dictionary.cambridge.org/dictionary/english/${link}">Cambridge ↗</a></div>
   </article>
   ${flip?`<div class="grades clean-grades">${ratings.map((r,j)=>`<button class="grade ${['grade-know','grade-fuzzy','grade-miss'][j]}" data-do="rate:${j+1}"><span class="grade-dot"></span><b>${r}</b><kbd>${keyName(gradeKeys[j])}</kbd></button>`).join('')}</div>`:''}
   <p class="hint centerText">${left()?'距今日打卡还差 '+left()+' 词':'今日已打卡 ✓'}</p></div>`
  window.scrollTo(0,0)
  try{
    if(!localStorage.getItem(srsIntroKey)&&!pop.open)showSrsGuide(false)
  }catch{}
}
function rate(n){
  if(!session?.flip)return
  const t=session,w=t.arr[t.i]
  t.checked=today().done
  record(w,n)
  requeue(t,w,n)
  if(!t.checked&&today().done){t.checked=true;toast('打卡成功 · 额外获得 20 XP')}
  t.flip=false
  t.i++
  checkpoint()
  if(t.i<t.arr.length)return card()
  stopTimer()
  stopSound()
  const unlock=t.was>=0&&level()!==t.was
  const next=level()
  session=null
  main.innerHTML=`<section class="box finish">${island(t.unit>=0?t.unit:0,false,true)}<h1>${unlock?next===-1?'全部关卡已完成！':'第 '+(next+1)+' 关已解锁！':'本轮学习完成'}</h1>
  <p>${unlock?'获得「'+badges[t.was]+'」徽章 · ':''}+${s.xp-t.xp} XP · ${left()?'再学 '+left()+' 词完成今日目标':'今日已打卡'}</p>
  <div class="actions center">${button('home','回到首页','btn light')}${button(next<0?'games':'start',next<0?'专项练习':'继续闯关')}</div></section>`
}
function play(kind,items){
  const pool=unique([...(items||[]),...errors(),...shuffle([...units.slice(0,current()+1).flat(),...s.books.flatMap(b=>b.words)])])
  const arr=pool.filter(w=>kind==='syn'?w.syn?.length:kind==='spell'?w.example&&mask(w)!==w.example:true)
  const matching=kind==='pair'||kind==='syn'
  let eligible=arr
  if(kind==='listen'&&!window.speechSynthesis?.getVoices().some(v=>/^en[-_]/i.test(v.lang))){
    eligible=arr.filter(w=>words.includes(w))
  }
  const list=items||(matching||kind==='listen'?optionsFor(eligible,kind):eligible).slice(0,matching?4:6)
  if(!list.length)return toast('没有符合条件的词')
  const right=shuffle(list.map((_,i)=>i))
  training('game')
  game={kind,list,matching,right,i:0,failed:new Set(),done:new Set(),chosen:null,answered:false,selected:!!items,typed:'',options:arr}
  savePractice()
  round()
}
function playAgain(){
  const g=game,i=g.i
  speak(g.list[i].word,s.accent).catch(()=>{
    if(g===game&&g.i===i&&!g.answered){
      const msg=$('#noVoice')
      if(msg)msg.textContent='暂时无法播放，切换到文字拼写也能完成本轮。'
    }
  })
}
function round(){
  if(!game)return
  const g=game,{kind,list,i,matching}=g,w=list[i]
  if(i===list.length){
    stopSound()
    main.innerHTML=`<div class="box finish">${island(2,false,true)}<h1>练习完成</h1><p>首次答对 ${list.length-g.failed.size} / ${list.length} · ${g.failed.size?'错词已加入复习':'全部答对'}</p><div class="actions center">${button('games','再练一次','btn light')}${button(g.failed.size?'retry':'home',g.failed.size?'错题回炉':'回到首页')}</div></div>`
    game=null;return
  }
  const label={dictate:'听写',read:'看懂词义'}[kind]||games.find(x=>x[0]===kind)[2]
  const listen=kind==='dictate'||kind==='listen'
  const cue=listen?`${button('again',icon('sound',30)+' 重播','btn playSound')}
    <div id="noVoice" role="status" class="hint"></div>${button('fallback','改用文字拼写','textbtn')}`:''
  let body=''
  if(matching){
    const col=(xs,side)=>xs.map(k=>`<button class="answer ${g.chosen?.[0]===side&&g.chosen[1]===k?'chosen':''}" data-do="${side}:${k}" ${g.done.has(k)?'disabled':''}>${esc(side==='a'?list[k].word:kind==='syn'?list[k].syn[0]:list[k].zh)}</button>`).join('')
    body=`<p>各选一项，把两列的对应词配成一组。</p><div class="columns"><div>${col(list.map((_,j)=>j),'a')}</div><div>${col(g.right,'b')}</div></div>`
  }else if(kind==='spell'||kind==='dictate'){
    const sentence=mask(w)
    const cloze=sentence&&sentence!==w.example
    body=(cue||`<h2>${cloze?esc(sentence):'根据释义写出英文'}</h2><p>${esc(cloze?w.cn||w.zh:w.zh)}</p>`)+
      `<form id="spelling"><input autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="输入单词" aria-label="拼写" required maxlength="80" value="${esc(g.typed)}"><button class="btn">检查</button></form>`
  }else{
    const choices=shuffle([w,...optionsFor(shuffle(g.options),kind).filter(a=>a.zh.toLowerCase()!==w.zh.toLowerCase()).slice(0,3)])
    g.choices=choices
    body=`${cue||'<h2 lang="en">'+esc(w.word)+'</h2>'}<div class="choices">${choices.map((v,j)=>button('option:'+j,esc(v.zh),'answer')).join('')}</div>`
  }
  main.innerHTML=`<section class="study"><div class="row">${tool('games','close','暂停练习')}<b>${list.length>6?'靶向补弱 · ':g.selected?'错词练习 · ':''}${label}</b>${i+1} / ${list.length}</div>${progress(i+1,list.length)}<div class="box quiz">${body}<div id="result" aria-live="polite"></div></div></section>`
  if(g.answered)return showAnswer()
  if(listen)playAgain()
  $('#spelling input')?.focus()
}
function showAnswer(){
  const g=game,w=g.list[g.i],ok=!g.failed.has(g.i)
  main.querySelectorAll('.answer,form input,form button,[data-do="fallback"]').forEach(b=>b.disabled=true)
  $('#result').innerHTML=`<p class="${ok?'good':'oops'}">${ok?'答对了':'已加入错题本'} · ${esc(w.word)} · ${esc(w.zh)}</p>${button('next','下一题 '+icon('right'))}`
  $('#result button').focus()
}
function answer(ok){
  const g=game
  if(g.answered)return
  g.answered=true
  const w=g.list[g.i]
  record(w,ok?1:3,['listen','dictate'].includes(g.kind)?'listen':g.kind==='spell'?'write':'read')
  if(!ok)g.failed.add(g.i)
  savePractice()
  showAnswer()
}
function pair(side,k){
  const g=game,a=g.chosen
  if(g.done.has(k))return
  if(!a||a[0]===side){g.chosen=[side,k];return round()}
  const j=side==='a'?k:a[1],ok=k===a[1]
  g.chosen=null
  if(ok){g.done.add(j);g.i++}
  else{g.failed.add(j);toast('还差一点，再试一次')}
  if(!ok||!g.failed.has(j))record(g.list[j],ok?1:3)
  savePractice()
  round()
}

document.addEventListener('submit',e=>{
  if(e.target.id==='customGoal'){
    e.preventDefault()
    updateGoal(s,Number(e.target.querySelector('input').value))
    persist();go();return
  }
  if(e.target.id!=='spelling')return
  e.preventDefault()
  submitOnce(()=>answer($('#spelling input').value.trim().toLowerCase()===id(game.list[game.i])))
})
document.addEventListener('click',async e=>{
  const btn=e.target.closest('[data-do]')
  if(!btn)return
  if(session?.busy||game?.busy)return
  const [act,arg]=btn.dataset.do.split(':'),n=Number(arg)
  if((session||game)&&!['home','synonyms','map','library','games','export','raw','close'].includes(act)&&!fresh())return
  if(['home','synonyms','map','library','errors','games',...modes].includes(act))return go(act)
  const w=session?.arr[session.i]
  // Space after a pointer click should flip the card. Keep Tab navigation native.
  if(session&&e.detail>0&&['sound','slow','sentence'].includes(act))btn.blur()
  switch(act){
    case 'scene-syn':return go('synonyms',{scene:n})
    case 'srs-help':return showSrsGuide(true)
    case 'note-pop':{
      if(!w)return
      const {form,hook}=extractIpaAndNote(w)
      return popup(w.word+' · 词源与记忆联想',`<div class="related">${form?'<p><b>词形与构词</b><br>'+esc(form)+'</p>':''}${hook?'<p><b>记忆联想</b><br>'+esc(hook)+'</p>':''}</div>`)
    }
    case 'synterm':{
      const term=decodeURIComponent(arg)
      ctx().speak(term,s.accent)
      const hit=deck().find(v=>id(v)===term.toLowerCase())
      if(hit&&session){
        const saved=s.bookmarks.includes(id(hit))
        return popup(hit.word,`<div class="related"><small>${esc(hit.skill||'核心词')} · ${esc(hit.pos||'')}</small><h3>${esc(hit.zh)}</h3><p lang="en">${esc(hit.coll||hit.example||'')}</p><div class="actions">${button('jumpterm:'+encodeURIComponent(hit.word),'跳看该词卡','btn light')}${button('saveterm:'+encodeURIComponent(hit.word),saved?'已收藏 · 移出':'加入关联词复习')}</div></div>`)
      }
      return saveTermBookmark(arg,w)
    }
    case 'saveterm':hideHover(true);return saveTermBookmark(arg,w)
    case 'jumpterm':{
      hideHover(true)
      const term=decodeURIComponent(arg).toLowerCase()
      const hit=deck().find(v=>id(v)===term)
      if(!hit)return
      pop.close()
      if(session){
        session.arr.splice(session.i+1,0,hit)
        if(w)session.arr.splice(session.i+2,0,w)
        session.i++;session.flip=true;checkpoint();return card()
      }
      start([hit],'同义词速查');if(session){session.flip=true;checkpoint();card()}
      return
    }
    case 'hover-speak':return ctx().speak(decodeURIComponent(arg),s.accent)
    case 'challenge':case 'classic':return go(act)
    case 'profile':return go('profile')
    case 'reminder':return openReminder()
    case 'guard':
      if(!fresh(true))return
      if(protect(s,arg)&&persist())go('profile')
      return
    case 'reflow':{
      if(!fresh(true))return
      const suggestion=rebalance(s,deck(),day())
      if(!suggestion)return go()
      s.plan=suggestion.next
      s.spread=suggestion.spread
      s.calendar.adjusted=day()
      if(suggestion.reviewOnly)s.calendar.reviewOnly=day()
      else delete s.calendar.reviewOnly
      s.calendar.changed=false
      if(persist()){go();toast('已重排，原复习日期不变')}
      return
    }
    case 'resume':return resume(arg)
    case 'short':return s.runs.short?resume('short'):startUnit(current(),true,true)
    case 'extra':pop.close();return startUnit(n)
    case 'spread':return openSpread()
    case 'days':return renderSpread(n)
    case 'apply-spread':{
      const days=Number($('#spreadRows').dataset.days)
      const words=reviewQueue(s.cards,deck()).filter(w=>s.cards[id(w)].due<day()).map(id)
      s.spread={days,start:day(),words}
      persist();return go()
    }
    case 'clear-spread':s.spread=null;persist();return go()
    case 'lab':return openLab(arg)
    case 'daily-errors':return insights('mistakes')
    case 'weekly':case 'repeated':return insights(act)
    case 'personal':return $('#personal').click()
    case 'retry-save':if(persist())toast('学习进度已保存');return
    case 'raw':return download(baseline,'Ain-IELTS-recovery')
    case 'confirm-import':return navigator.locks?.request?navigator.locks.request(key,applyImport):applyImport()
    case 'undo':try{return showBackup(localStorage.getItem(undoKey),true)}catch{return toast('无法读取撤销记录')}
    case 'fallback':if(!game?.answered){stopSound();game.kind='spell';savePractice();round()}return

    case 'api':return settings(ctx())
    case 'theme':s.theme=s.theme==='dark'?'light':'dark';persist();header();break
    case 'plan':return editPlan(s,deck(),day(),(next,g)=>{
      if(!fresh(true))return false
      const prior=s,old=JSON.stringify(s)
      if(s.plan&&JSON.stringify(s.plan)!==JSON.stringify(next))s.calendar.changed=true
      if(s.calendar.changed)delete s.calendar.reviewOnly
      s.plan=next
      if(g)updateGoal(s,g)
      if(!persist()){if(s===prior)s=JSON.parse(old);return false}
      go();toast('备考计划已更新')
    })
    case 'mappage':mapPage=n;return go('classic')
    case 'goal':return popup('设置每日目标',`<p class="hint">每天记得的不同单词达到目标即打卡，复习也计入。</p><div class="actions goalset">${[20,30,50,80,100].map(x=>button('setgoal:'+x,x+' 词',s.goal===x?'btn':'btn light')).join('')}</div><form id="customGoal"><label>自定义 · 1 至 100 词<input type="number" value="${s.goal}" required min="1" max="100" step="1" inputmode="numeric"></label><button class="btn">保存</button></form>`)
    case 'setgoal':updateGoal(s,n);persist();return go()
    case 'evidence':return contextFor(w)
    case 'forget-text':{
      personalSentences.clear()
      $('#localFile')?.replaceChildren()
      toast('已清除本页的文本匹配')
      return
    }
    case 'targeted':{
      if(!fresh())return
      const selected=weakWords(s,deck())
      if(!selected.length)return toast('暂无薄弱词，先完成一次词卡练习吧')
      return play('read',selected)
    }
    case 'recall':return recallPhrase(w)
    case 'synonym':return related(w,n)
    case 'saveword':return saveRelated(w,n)
    case 'saved':return s.bookmarks.length?start(deck().filter(v=>s.bookmarks.includes(id(v))),'关联词复习'):toast('翻开单词卡，点击同义词加入复习')
    case 'jump':{
      const {match:next,conflict}=linkedSense(w,n)
      if(!next||conflict)return
      pop.close()
      session.arr.splice(session.i+1,0,next)
      session.arr.splice(session.i+2,0,w)
      session.i++;session.flip=true;checkpoint()
      return card()
    }
    case 'result':start([results[n]],'词库查询');if(session){session.flip=true;checkpoint();card()}return
    case 'close':return pop.close()
    case 'start':return startUnit(current(),true)
    case 'unit':return startUnit(n)
    case 'review':return start(due(),'到期复习')
    case 'retry':return start(errors(),'错题回炉')
    case 'grade-keys':return editKeys()
    case 'flip':session.flip=!session.flip;checkpoint();return card()
    case 'rate':return submitOnce(()=>rate(n))
    case 'sound':s.accent=arg;persist()
      btn.parentElement.querySelectorAll('.on').forEach(x=>x.classList.remove('on'));btn.classList.add('on')
      return ctx().speak(w.word,arg)
    case 'slow':return ctx().speak(w.word,s.accent,.75)
    case 'sentence':return ctx().speak(w.example,s.accent)
    case 'play':return play(arg)
    case 'again':return playAgain()
    case 'option':return submitOnce(()=>answer(game.choices[n]===game.list[game.i]))
    case 'a':case 'b':return submitOnce(()=>pair(act,n))
    case 'next':if(game?.answered){game.i++;game.answered=false;game.typed='';savePractice();round()}return
    case 'upload':case 'restore':return $('#'+act).click()
    case 'book':{
      const b=s.books[n],unlearned=b.words.filter(w=>!passed(w))
      return start((unlearned.length?unlearned:shuffle(b.words)).slice(0,s.goal),b.name)
    }
    case 'material':{
      try{
        const m=localMaterials[n]
        const text=m.text??await fetch('./materials/'+encodeURIComponent(m.name)).then(r=>{if(!r.ok)throw Error('下载失败');return r.text()})
        importText(text,m.name)
      }catch{toast('导入失败，请检查课件格式与网络')}
      break
    }
    case 'format':return popup('词书格式',`<h3>CSV</h3><pre>word,zh,example,cn\ncoast,海岸,We walked along the coast.,我们沿着海岸行走。</pre><h3>TXT</h3><pre>coast 海岸\nvoyage 航行</pre><h3>JSON</h3><pre>[{"word":"coast","zh":"海岸"}]</pre><p class="hint">可选字段包括 example、cn、syn、root、hook、coll、topic、skill。已有的单词与无效行会跳过。</p>`)
    case 'install':await installPrompt?.prompt();installPrompt=null;break
    case 'export':return exportStudy()
  }
})
document.addEventListener('keydown',e=>{
  if(!session||e.defaultPrevented||e.isComposing||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||
    document.querySelector('dialog[open]')||e.target.isContentEditable||e.target.closest('input,textarea,select'))return
  const key=e.key.toLowerCase()
  const legacy=gradeKeys.every((k,i)=>k===defaultKeys[i])&&/^[1-3]$/.test(key)
  const rating=legacy?Number(key):gradeKeys.indexOf(key)+1
  if(key!==' '&&(!session.flip||!rating))return
  if(key===' '&&e.target.closest('button:focus-visible,a:focus-visible')&&!e.repeat)return
  e.preventDefault()
  if(session.busy||e.repeat)return
  if(!session.flip){
    if(!fresh())return
    session.flip=true
    checkpoint()
    card()
  }else if(rating)submitOnce(()=>rate(rating))
})
function refreshHome(){
  if(view==='home'&&!document.querySelector('dialog[open]')&&fresh())go()
}
window.addEventListener('pageshow',refreshHome)
window.addEventListener('pagehide',pauseClock)
window.addEventListener('popstate',()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());go()})
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)return pauseClock()
  if(session?.slot==='short')runTimer()
  refreshHome()
})
setInterval(()=>{
  if(document.hidden)return
  if(displayDay!==day()){
    displayDay=day()
    if(session)card()
    else refreshHome()
  }else if(view==='home'&&Object.values(s.retests).some(t=>t<=Date.now()&&t>Date.now()-5000))refreshHome()
},4000)
main.addEventListener('change',e=>{
  if(e.target.id==='heat-year')main.innerHTML=calendarPage(s,day(),e.target.value)
})
function showHeat(e){
  if(e.target.dataset.heat)$('#heat-label').textContent=e.target.dataset.heat
}
main.addEventListener('focusin',showHeat)
main.addEventListener('click',showHeat)
// 全局「碰到了就可以看」悬浮速览引擎（支持桌面端零点击悬浮与触屏轻点）
let hoverTimer=null, hoverAnchor=null
function hideHover(immediate=false){
  clearTimeout(hoverTimer)
  if(!hoverEl)return
  if(immediate){
    hoverAnchor=null
    hoverEl.classList.remove('show')
    hoverEl.hidden=true
    return
  }
  hoverTimer=setTimeout(()=>{
    hoverAnchor=null
    hoverEl.classList.remove('show')
    hoverEl.hidden=true
  },130)
}
function positionHover(anchor){
  if(!hoverEl||!anchor?.isConnected)return
  const rect=anchor.getBoundingClientRect()
  const w=hoverEl.offsetWidth||290, h=hoverEl.offsetHeight||120
  const mobileBottomNav=window.innerWidth<=840?74:12
  const maxTop=Math.max(12,window.innerHeight-h-mobileBottomNav)
  const left=rect.left+rect.width/2-w/2
  let topPos=rect.top-h-10
  if(topPos<12)topPos=Math.min(maxTop,rect.bottom+10)
  hoverEl.style.setProperty('--hover-left',Math.round(left)+'px')
  hoverEl.style.top=Math.round(Math.max(12,Math.min(maxTop,topPos)))+'px'
}
function showHoverFor(target){
  if(!hoverEl)return
  clearTimeout(hoverTimer)
  const wordAttr=target.dataset.previewWord
  const tipAttr=target.dataset.tip
  if(!wordAttr&&!tipAttr)return
  hoverAnchor=target
  if(wordAttr){
    const currentWord=session?.arr?.[session.i]||null
    const info=wordPreviewData(wordAttr,deck(),currentWord)||{
      word:wordAttr,key:wordAttr.toLowerCase(),ipa:'',pos:'',zh:target.dataset.previewZh||'',
      coll:target.dataset.previewColl||'',nuance:target.dataset.previewNuance||'',
      role:target.dataset.previewRole||'同义替换',scene:'',syns:[],inDeck:false
    }
    const zh=target.dataset.previewZh||info.zh
    const coll=target.dataset.previewColl||info.coll
    const role=target.dataset.previewRole||info.role
    const nuance=target.dataset.previewNuance||info.nuance
    const saved=s.bookmarks.includes(info.key)
    const enc=encodeURIComponent(info.word)
    hoverEl.innerHTML=`<div class="hc-top">
      <div class="hc-word"><b lang="en">${esc(info.word)}</b>${info.ipa?`<span>${esc(info.ipa)}</span>`:''}</div>
      <span class="hc-role">${esc(role)}</span>
    </div>
    ${zh?`<div class="hc-zh">${esc(zh)}</div>`:''}
    ${coll?`<div class="hc-coll"><em>搭</em><span lang="en">${esc(coll)}</span>${info.collZh?' · '+esc(info.collZh):''}</div>`:''}
    ${nuance?`<div class="hc-nuance">${esc(nuance)}</div>`:''}
    ${info.syns?.length?`<div class="hc-syns">${info.syns.map(sy=>`<span lang="en">↔ ${esc(sy)}</span>`).join('')}</div>`:''}
    <div class="hc-actions">
      <button type="button" data-do="hover-speak:${enc}">${icon('sound',14)} 发音</button>
      ${safeWord(info.key)?`<button type="button" data-do="saveterm:${enc}">${saved?'✓ 已收藏':'+ 收藏'}</button>`:''}
      ${info.inDeck&&(!currentWord||id(currentWord)!==info.key)?`<button type="button" data-do="jumpterm:${enc}">查看词卡 ↗</button>`:''}
    </div>`
  }else{
    hoverEl.innerHTML=`<div class="hc-tip-only">${esc(tipAttr)}</div>`
  }
  hoverEl.hidden=false
  positionHover(target)
  requestAnimationFrame(()=>{if(hoverAnchor===target&&target.isConnected)hoverEl.classList.add('show')})
}
window.addEventListener('resize',()=>hideHover(true))
document.addEventListener('pointerover',e=>{
  if(e.pointerType==='touch')return
  if(hoverEl&&hoverEl.contains(e.target)){clearTimeout(hoverTimer);return}
  const t=e.target.closest('[data-preview-word],[data-tip]')
  if(!t){if(hoverAnchor)hideHover();return}
  if(t===hoverAnchor){clearTimeout(hoverTimer);return}
  showHoverFor(t)
})
document.addEventListener('pointerout',e=>{
  if(e.pointerType==='touch')return
  if(!hoverAnchor)return
  const rel=e.relatedTarget
  if(rel&&(hoverAnchor.contains(rel)||(hoverEl&&hoverEl.contains(rel))))return
  hideHover()
})
document.addEventListener('focusin',e=>{
  const t=e.target.closest?.('[data-preview-word],[data-tip]')
  if(t)showHoverFor(t)
})
document.addEventListener('focusout',e=>{
  if(hoverEl&&e.relatedTarget&&hoverEl.contains(e.relatedTarget))return
  if(hoverAnchor)hideHover()
})
// 移动端触屏轻点预览支持（点同义词芯片先弹悬浮速览卡，点空白处关闭）
document.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='touch')return
  if(hoverEl&&!hoverEl.hidden&&hoverEl.contains(e.target))return
  const t=e.target.closest('[data-preview-word],[data-tip]')
  if(!t){if(hoverAnchor)hideHover(true);return}
  const isPurePreview=!t.dataset.do||t.classList.contains('syn-pill')||t.classList.contains('c-mini-chip')||t.classList.contains('flash-front-syn')
  if(isPurePreview&&hoverAnchor!==t){
    e.preventDefault()
    showHoverFor(t)
  }
},{passive:false})
window.addEventListener('scroll',()=>{if(hoverAnchor)hideHover(true)},{passive:true})
document.addEventListener('keydown',e=>{if(e.key==='Escape')hideHover(true)})

go();loadMaterials()
bootReminder(()=>{
  const date=day()
  // A study or writing tab can keep an intentionally stale in-memory draft.
  // Check saved progress without replacing the active view or overwriting it.
  if(dirty&&s.daily[date]?.done)return true
  try{
    const raw=localStorage.getItem(key)
    if(raw!==baseline)return !!JSON.parse(raw)?.daily?.[date]?.done
  }catch{}
  return !!s.daily[date]?.done
})
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>toast('离线缓存不可用，仍可在线学习'))
