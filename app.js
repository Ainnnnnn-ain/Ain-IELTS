import {planCard,editPlan} from './plan.js'
import {words} from './words.js'
import {initial,day,streak,id,learn,plan,reviewQueue,requeue,updateGoal,safeWord,optionsFor,parseBook,restore} from './study.js'
import {icon,flame,island} from './art.js'
import {settings,coachProvider,renderCoach} from './coach.js'
import {speak,stopSound} from './audio.js'
const $=sel=>document.querySelector(sel), main=$('#main'), top=$('#top'), pop=$('#popup')
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
const button=(act,label,cls='btn')=>`<button class="${cls}" data-do="${act}">${label}</button>`
const tool=(act,name,label)=>`<button class="tool" data-do="${act}" title="${label}" aria-label="${label}">${icon(name)}</button>`
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const progress=(a,b)=>`<div class="track" role="progressbar" aria-label="进度" aria-valuenow="${Math.min(a,b)}" aria-valuemax="${b}"><div style="width:${Math.min(100,a*100/(b||1))}%"></div></div>`
let timer
function toast(msg){$('#toast').textContent=msg;$('#toast').classList.add('show');clearTimeout(timer);timer=setTimeout(()=>$('#toast').classList.remove('show'),3200)}
const key='ain.study.1'
let s=initial()
try{const data=localStorage.getItem(key);if(data)s=restore(JSON.parse(data))}catch{toast('学习数据读取失败，请在词库中恢复备份')}
const persist=()=>{try{localStorage.setItem(key,JSON.stringify(s));return true}catch{toast('浏览器空间不足，请导出学习备份');return false}}
let view='home',dispose,session,game,localMaterials=[],installPrompt
const units=[]
for(const w of words)(units[w.stage]??=[]).push(w)
const unitIndex=new Map(words.map(w=>[id(w),w.stage]))
const topics=units.map(a=>a[0].topic)
let mapPage=0
const deck=()=>[...new Map([...s.books.flatMap(b=>b.words),...words].map(w=>[id(w),w])).values()]
const due=()=>reviewQueue(s.cards,deck())
const errors=()=>deck().filter(w=>s.errors[id(w)]).sort((a,b)=>s.errors[id(b)]-s.errors[id(a)])
const passed=w=>!!s.cards[id(w)]?.mastered
const complete=a=>a.every(passed)
const originalBadges=['山林守望者','旅程规划师','街区探索家','校园向导','趋势观察员','营养研究员','职业领航员','实验室先锋','城市设计师','教育倡导者']
const badgeTitles=['林间向导','登峰者','秋野旅人','古堡守卫','远航者','自然学家','小镇访客','观星者','城市漫游者','读书家']
const badges=units.map((a,i)=>originalBadges[i]||badgeTitles[i%10]+' · '+Math.floor(i/10))
function keepProgress(legacy=false){
  if(legacy)for(let n=0;n<10;n++){
    if(!words.slice(8*n,8*n+8).every(passed))break
    s.unlocked=Math.max(s.unlocked,n+1)
  }
  s.unlocked=Math.min(units.length-1,s.unlocked)
}
try{keepProgress(JSON.parse(localStorage.getItem(key)||'null')?.version===1)}catch{keepProgress()}
function record(w,rating){
  const unit=unitIndex.get(id(w))??-1
  const first=unit>=0&&!complete(units[unit])
  learn(s,w,rating)
  if(first&&complete(units[unit])){
    s.xp+=30
    if(unit===s.unlocked)s.unlocked=Math.min(units.length-1,unit+1)
    toast('获得「'+badges[unit]+'」徽章 · +30 XP')
  }
  persist()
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
const navs=[['home','home','今日学习'],['map','map','闯关地图'],['games','game','练习场'],['speaking','spark','AI 陪练'],['library','book','我的词库']]
const modesCN=['口语陪练','作文批改','智能出题']
const games=[['listen','hear','听音辨义','听发音，选释义'],['pair','swap','英中速配','匹配单词与释义'],['syn','link','同义连线','识别阅读替换词'],['spell','edit','语境拼写','补全句中单词']]
function header(){
  document.documentElement.dataset.theme=s.theme
  const active=modes.includes(view)?'speaking':view==='game'?'games':view==='study'?'map':view
  const title=navs.find(n=>n[0]===active)?.[2]||'单词训练'
  document.title=title+' · Ain IELTS'
  top.innerHTML=`<div class="wrap bar">${button('home','<img src="icon.svg" alt="" width="38" height="38">Ain <em>IELTS</em>','brand')}
  <nav aria-label="主导航">${navs.map(([v,i,t])=>button(v,icon(i,18)+t,'navbtn '+(active===v?'sel':''))).join('')}</nav>
  <div class="tools">${button('api',icon('key',17)+esc(coachProvider()||'接入 AI'),'api')}${tool('theme',s.theme==='dark'?'sun':'moon','切换主题')}</div></div>`
}
const ctx=()=>({toast,speak:(...args)=>speak(...args).catch(()=>toast('此设备缺少英文语音，请安装系统英语语音包')),navigate:go,mistakes:s.wrongDays[day()]?.slice()||[]})
window.addEventListener('coachchange',header)
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e})
function go(next='home'){
  dispose?.();dispose=null;stopSound();pop.close()
  if(next==='map'&&view!=='map')mapPage=Math.floor(current()/10)
  view=next;session=game=null;header();window.scrollTo(0,0)
  if(modes.includes(view)){
    main.innerHTML=`<div class="tabs">${modes.map((m,i)=>button(m,modesCN[i],'navbtn '+(view===m?'sel':''))).join('')}</div><div id="coach"></div>`
    dispose=renderCoach($('#coach'),view,ctx())
  }else main.innerHTML=({home,map,games:practice,library,errors:mistakes}[view]||home)()
}
function home(){
  const n=current(),a=units[n],count=today().list.length
  const monday=(new Date().getDay()+6)%7
  const newCount=level()<0?0:a.filter(w=>!s.cards[id(w)]).length
  const err=errors().length
  return planCard(s,deck(),day())+`<div class="dashboard"><div class="leftcol">
    <section class="hero"><div class="heroBody">
    <div class="tag">${icon('flag',15)} 第 ${String(n+1).padStart(2,'0')} 关 <span>·</span> ${esc(a[0].skill)}</div>
    <h1>${esc(a[0].topic)}</h1>
    <div class="numbers">待学新词 <b>${newCount}</b><i></i> 到期复习 <b>${due().length}</b></div>
    ${button('start',(level()<0&&!due().length?'巩固词汇':count?'继续闯关':'开始闯关')+icon('right',20),'btn cta')}
    </div></section>
    <section class="box route"><div class="row"><h2>闯关地图</h2>${button('map','全部 '+units.length+' 关'+icon('next',14),'textbtn')}</div>
    <div class="islands">${units.slice(Math.min(n,units.length-4),Math.min(n,units.length-4)+4).map((u,i)=>node(u,i+Math.min(n,units.length-4))).join('')}</div></section>
    ${gameList()}</div>
    <aside>
    <section class="box target"><div class="row"><h2>今日目标</h2>${tool('goal','edit','修改每日目标')}</div>
    <div class="daily"><strong>${count}</strong> / ${s.goal} 词 <span class="reward">+20 XP</span></div>
    ${progress(count,s.goal)}<p class="hint">${today().done?(left()?'今日已打卡 · 新目标还差 '+left()+' 词':'今日已打卡，明天继续！'):'再掌握 '+left()+' 个词，完成今天的打卡'}</p>
    <div class="streak">${flame}<div><b>连续打卡 <strong>${streak(s)}</strong> 天</b><small>累计 ${s.xp} XP</small></div></div>
    <div class="week">${Array.from('一二三四五六日',(t,i)=>`<div class="${i===monday?'now':''}">${t}<i class="${s.daily[day(i-monday)]?.done?'hit':''}">${s.daily[day(i-monday)]?.done?icon('check',14):new Date(day(i-monday)+'T12:00:00').getDate()}</i></div>`).join('')}</div></section>
    <section class="box quick"><h2>巩固复习</h2>
    ${quick('review','repeat','到期复习',due().length+' 词','violet')}
    ${quick('errors','note','错题本',err+' 词','peach')}</section>
    <section class="box quick"><div class="row"><h2>AI 陪练</h2><small>${esc(coachProvider()||'本地体验')}</small></div>
    ${modes.map((m,i)=>quick(m,['mic','edit','spark'][i],modesCN[i], '', ['mint','sky','violet'][i])).join('')}</section>
    </aside></div>`
}
function quick(act,i,t,num,color){
  return button(act,`<i class="tile ${color}">${icon(i,19)}</i>${t}<small>${num}</small>${icon('next',15)}`,'quickbtn')
}
function node(a,n,showNumber=false){
  const locked=!accessible(n)
  return button('unit:'+n,`${island(n,locked,!locked&&complete(a))}<b>${esc(a[0].topic)}</b><small>${locked||showNumber?'第 '+(n+1)+' 关':complete(a)?'已通关':a.filter(passed).length+' / '+a.length+' 词'}</small>`,'node '+(locked?'muted':n===level()?'here':''))
}
function pageTitle(en,title,desc=''){
  return `<div class="title"><small>${en}</small><h1>${title}</h1>${desc?'<p>'+desc+'</p>':''}</div>`
}
function map(){
  const maxPage=Math.ceil(units.length/10)-1
  mapPage=Math.max(0,Math.min(maxPage,mapPage))
  const offset=mapPage*10
  const page=units.slice(offset,offset+10)
  return pageTitle('LEARNING PATH','闯关地图','共 '+units.length+' 关 · 每关全词掌握后，领取专属徽章和 30 XP。')+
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
  return pageTitle('QUICK PRACTICE','练习场','优先复习错词，再从已解锁关卡和导入词书抽题。')+gameList()+`<div class="box practiceMore">${quick('errors','note','错题回炉',errors().length+' 词','peach')}${quick('generate','spark','用今日错词出题','','violet')}</div>`
}
function popup(title,body){
  pop.innerHTML=`<div class="row"><h2>${esc(title)}</h2>${tool('close','close','关闭')}</div>${body}`
  pop.showModal()
}
function mistakes(){
  const bad=errors()
  return pageTitle('TRY AGAIN','错题本','答错的词会自动加入下一轮练习，掌握后移出。')+`<div class="box">${bad.length?button('retry','复习 '+bad.length+' 个错词 '+icon('right')):'暂时没有错题，去练习场试一试吧。'}${bad.map(w=>`<div class="wordrow"><b>${esc(w.word)}</b> ${esc(w.zh)}<small>错 ${s.errors[id(w)]} 次</small></div>`).join('')}</div>`
}

const writingKeys=['draft1','draft2','prompt1','prompt2']
function library(){
  const books=s.books
  return pageTitle('MY LIBRARY','我的词库','词书和进度存放在当前浏览器，换设备前记得导出备份。')+
  `<div class="lib"><section class="box"><div class="row"><h2>词书 · ${deck().length} 词</h2>${button('upload','导入词书')}</div>
    <input type="file" id="upload" accept=".csv,.txt,.json" hidden>
    <p class="hint">CSV、TXT 或 JSON · ${button('format','查看格式','textbtn')}</p>
    ${quick('map','book','雅思核心词汇',words.length+' 词','mint')}
    ${quick('saved','link','关联词复习',s.bookmarks.length+' 词','violet')}
    <input type="search" id="searchWord" placeholder="查单词、释义或同义替换" aria-label="查词" maxlength="75"><div id="matches"></div>
    ${books.map((b,i)=>quick('book:'+i,'book',esc(b.name),b.words.length+' 词','sky')).join('')}
    <h3>课件与材料</h3>
    ${localMaterials.length?localMaterials.map((m,i)=>m.book?quick('material:'+i,'book',esc(m.name),'导入','peach'):`<a class="quickbtn" href="materials/${encodeURIComponent(m.name)}" download>${icon('note')}${esc(m.name)}<small>下载课件</small></a>`).join(''):'<p class="hint">将词书或课件放入 materials/ 后，重启服务或重新构建即可在这里看到。</p>'}
    </section>
    <section class="box"><h2>学习备份</h2><p class="hint">包括词书、复习计划、错词、打卡记录和作文草稿。备份不含 API Key。</p>
    <div class="actions">${button('export','导出备份')}${button('restore','恢复备份','btn light')}</div>
    <input id="restore" type="file" accept=".json" hidden><h3>安装到设备</h3><p class="hint">在 HTTPS 或本机服务打开，用浏览器菜单「添加到主屏幕」。首次加载完成后可离线复习。</p>
    ${installPrompt?button('install','安装 Ain IELTS'):''}</section></div>`
}
function importText(text,name){
  const data=parseBook(text,name)
  const existing=new Set(deck().map(id)), fresh=data.filter(w=>!existing.has(id(w)))
  if(!fresh.length)return toast('词库中已有这些单词，未重复添加')
  s.books.push({name:name.slice(0,120),words:fresh})
  if(!persist()){s.books.pop();return}
  go('library');toast('已导入 '+fresh.length+' 个新词，重复 '+(data.length-fresh.length)+' 个')
}
async function loadMaterials(){
  try{
    const raw=window.AIN_MATERIALS??await fetch('./materials/index.json').then(r=>r.json())
    localMaterials=raw.filter(m=>m.name&&!/[\\/]/.test(m.name)&&m.name!=='.'&&m.name!=='..')
    if(view==='library')go('library')
  }catch{}
}
document.addEventListener('change',async e=>{
  const input=e.target,f=input.files?.[0]
  if(input.id==='chapter'){mapPage=Number(input.value);go('map');return}
  if(!f||!['upload','restore'].includes(input.id))return
  input.value=''
  try{
    if(f.size>(input.id==='upload'?5000000:16000000))throw Error('文件过大，请拆分后再导入')
    const raw=await f.text()
    if(input.id==='upload')return importText(raw,f.name)
    const backup=JSON.parse(raw),restored=restore(backup)
    if(!confirm('恢复将替换当前学习进度、词书和备份中的作文草稿，确定继续？'))return
    const old=s;s=restored;keepProgress(backup.version===1)
    if(!persist()){s=old;return}
    if(backup.writing){
      for(const name of writingKeys){
        const value=backup.writing[name]
        if(typeof value==='string')localStorage.setItem('ain.coach.'+name,value.slice(0,12000))
      }
    }
    go('library');toast('备份已恢复')
  }catch(err){toast(err instanceof SyntaxError?'JSON 文件格式有误':err.message)}
})
function unique(arr){return [...new Map(arr.map(w=>[id(w),w])).values()]}
function start(arr,title,unit=-1,reviews=[]){
  if(!arr.length)return toast('暂时没有需要复习的词')
  dispose?.();dispose=null;view='study';header()
  session={arr:unique(arr),title,unit,reviews:new Set(reviews.map(id)),i:0,flip:false,fuzzy:new Set(),xp:s.xp,was:level(),checked:today().done}
  card()
}
function startUnit(i,auto=false){
  if(!accessible(i))return toast('先掌握上一关的全部单词来解锁')
  const u=units[i],a=complete(u)?u:u.filter(w=>!passed(w))
  const reviews=auto?unique([...due(),...errors()]):[]
  const list=auto?[...reviews,...(level()<0&&reviews.length?[]:a)]:a
  start(list,'第 '+(i+1)+' 关 · '+u[0].topic,i,auto?reviews:[])
}
function synonyms(w){
  if(!w.syn?.length)return ''
  const skill={Reading:'阅读替换',Writing:'写作升级',Speaking:'口语表达',Listening:'听力辨义'}[w.skill]||'语境替换'
  return `<div><small>同义词关联 · ${esc(w.pos||w.zh.split(' ')[0])} · ${skill}</small><div class="syns">${w.syn.map((t,j)=>button('synonym:'+j,esc(t)+icon('next',13),'synlink')).join('')}</div></div>`
}
function related(w,j){
  const alias=w.syn[j]
  const match=deck().find(v=>id(v)===alias.trim().toLowerCase())
  const k=match?id(match):alias.trim().toLowerCase()
  const meaning=w.zh.replace(/^[a-z]+\.\s*/,'')
  const pos=w.pos||w.zh.split(' ')[0]
  const text=match&&match.zh!==w.zh?`<p class="hint">词库中的独立义项 · ${esc(match.zh)}</p>`:''
  popup(alias,`<div class="related"><small>${esc(w.skill||'综合')} · ${esc(pos)}</small><h3>${esc(meaning)}</h3><p>${esc(w.word)} ↔ ${esc(alias)}</p>
    ${text}<p class="hint">这里展示的是当前语境中的近义表达。搭配和语法可能不同。</p>
    <div class="actions">${match?button('jump:'+j,'查看关联词卡','btn light'):''}${safeWord(k)?button('saveword:'+j,s.bookmarks.includes(k)?'已收藏 · 移出复习':'加入关联词复习'):''}</div></div>`)
}
function saveRelated(w,j){
  const term=w.syn[j].trim(),k=term.toLowerCase()
  if(!safeWord(k))return
  const had=s.bookmarks.includes(k)
  const before=JSON.stringify(s)
  if(had)s.bookmarks=s.bookmarks.filter(a=>a!==k)
  else {
    if(!deck().some(v=>id(v)===k)){
      let book=s.books.find(b=>b.name==='关联表达')
      if(!book){book={name:'关联表达',words:[]};s.books.push(book)}
      book.words.push(...parseBook(JSON.stringify([{word:term,zh:w.zh,skill:w.skill||'Reading',syn:[w.word],topic:'关联表达',hook:'通过 '+w.word+' 记忆这一表达。'}]),'related.json'))
    }
    s.bookmarks.push(k)
  }
  pop.close()
  if(!persist()){s=JSON.parse(before);return}
  toast(had?'已移出关联词复习':'已加入词库 · 关联词复习')
}
let results=[]
document.addEventListener('input',e=>{
  if(e.target.id!=='searchWord')return
  const q=e.target.value.trim().toLowerCase()
  if(!q){$('#matches').innerHTML='';return}
  const rank=w=>id(w)===q?0:id(w).startsWith(q)?1:2
  results=deck().filter(w=>[w.word,w.zh,...w.syn].some(v=>v.toLowerCase().includes(q))).sort((a,b)=>rank(a)-rank(b)).slice(0,10)
  $('#matches').innerHTML=results.length?results.map((w,j)=>button('result:'+j,'<b>'+esc(w.word)+'</b><small>'+esc(w.zh)+'</small>','lookup')).join(''):'<p class="hint">没有匹配的词条</p>'
})
const mask=w=>w.example?.replace(new RegExp('\\b'+w.word+'\\b','gi'),'______')
function card(){
  stopSound()
  const {arr,title,i,flip}=session,w=arr[i]
  const review=session.reviews?.has(id(w))
  const forecast=plan(s.cards[id(w)],1)
  const reading=arr.slice(0,i).includes(w)?'本轮回炉':review?'到期与错词回顾':title
  const link=encodeURIComponent(w.word.toLowerCase().replaceAll(' ','-'))
  const info=(label,value)=>value?`<div><small>${label}</small>${esc(value)}</div>`:''
  main.innerHTML=`<div class="study">
   <div class="row">${tool('home','close','退出本轮')}<b>${esc(reading)}</b><span>${i+1} / ${arr.length}</span></div>${progress(i+1,arr.length)}
   <article class="box flash">
   <div class="tag">${esc(w.skill||'我的词书')} · ${esc(w.topic||title)}</div>
   <h1 lang="en">${esc(w.word)}</h1>
   <div class="actions center">${['GB','US'].map((ac,j)=>button('sound:'+ac,icon('sound',17)+(j?'美音':'英音'),'chip '+(s.accent===ac?'on':''))).join('')}${button('slow','0.75× 慢速','chip')}</div>
   ${flip?`<h2>${esc(w.zh)}</h2>
   <div class="detail">${info('词形与构词',w.root)}${info('记忆联想',w.hook)}${synonyms(w)}${info('高频搭配',(w.coll||'')+(w.coll&&w.collZh?' · '+w.collZh:''))}</div>
   ${w.example?`<div class="context">${button('sentence',icon('sound',16)+' 跟读','textbtn')}${esc(w.example)}<p>${esc(w.cn)}</p></div>`:''}`:
   `<div class="think">${w.example?esc(mask(w)):'想一想，这个词是什么意思？'}</div>${button('flip','查看释义 <kbd>Space</kbd>')}`}
   <div class="dict"><a target="_blank" rel="noopener noreferrer" href="https://www.oxfordlearnersdictionaries.com/definition/english/${link}">牛津词典 ↗</a><a target="_blank" rel="noopener noreferrer" href="https://dictionary.cambridge.org/dictionary/english/${link}">剑桥词典 ↗</a></div>
   </article>
   ${flip?`<div class="grades">${['记得','模糊','不认识'].map((r,j)=>button('rate:'+(j+1),`<b>${j+1} · ${r}</b><small>${[forecast.interval+' 天后','明日优先','马上回炉'][j]}</small>`,'grade')).join('')}</div>
   <p class="hint centerText">选「记得」预计 ${forecast.due} 复习 · 模糊词将在本轮后段重测</p>`:''}
   <p class="hint centerText">${left()?'再掌握 '+left()+' 个词就能打卡':'今日打卡完成'}</p></div>`
  window.scrollTo(0,0)
}
function rate(n){
  if(!session?.flip)return
  const t=session,w=t.arr[t.i]
  record(w,n)
  requeue(t,w,n)
  if(!t.checked&&today().done){t.checked=true;toast('打卡成功 · 额外获得 20 XP')}
  t.flip=false
  if(++t.i<t.arr.length)return card()
  stopSound()
  const unlock=t.was>=0&&level()!==t.was
  const next=level()
  session=null
  main.innerHTML=`<section class="box finish">${island(t.unit>=0?t.unit:0,false,true)}<h1>${unlock?next===-1?'全部关卡已完成！':'第 '+(next+1)+' 关已解锁！':'本轮学习完成'}</h1>
  <p>${unlock?'获得「'+badges[t.was]+'」徽章 · ':''}+${s.xp-t.xp} XP · ${left()?'再学 '+left()+' 词完成今日目标':'今日已打卡'}</p>
  <div class="actions center">${button('home','回到首页','btn light')}${button(next<0?'games':'start',next<0?'专项练习':'继续闯关')}</div></section>`
}
function play(kind){
  const pool=unique([...errors(),...shuffle([...units.slice(0,current()+1).flat(),...s.books.flatMap(b=>b.words)])])
  const arr=pool.filter(w=>kind==='syn'?w.syn?.length:kind==='spell'?w.example&&mask(w)!==w.example:true)
  const matching=kind==='pair'||kind==='syn'
  let eligible=arr
  if(kind==='listen'&&!window.speechSynthesis?.getVoices().some(v=>/^en[-_]/i.test(v.lang))){
    eligible=arr.filter(w=>words.includes(w))
  }
  const list=(matching||kind==='listen'?optionsFor(eligible,kind):eligible).slice(0,matching?4:6)
  const right=shuffle(list.map((_,i)=>i))
  view='game';header()
  game={kind,list,matching,right,i:0,failed:new Set(),done:new Set(),chosen:null,answered:false,options:arr}
  round()
}
function round(){
  const g=game,{kind,list,i,matching}=g,w=list[i]
  if(i===list.length){
    stopSound()
    main.innerHTML=`<div class="box finish">${island(2,false,true)}<h1>练习完成</h1><p>首次答对 ${list.length-g.failed.size} / ${list.length} · ${g.failed.size?'错词已加入复习':'全部答对'}</p><div class="actions center">${button('games','再练一次','btn light')}${button(g.failed.size?'retry':'home',g.failed.size?'错题回炉':'回到首页')}</div></div>`
    game=null;return
  }
  const label=games.find(x=>x[0]===kind)[2]
  let body=''
  if(matching){
    const col=(xs,side)=>xs.map(k=>`<button class="answer ${g.chosen?.[0]===side&&g.chosen[1]===k?'chosen':''}" data-do="${side}:${k}" ${g.done.has(k)?'disabled':''}>${esc(side==='a'?list[k].word:kind==='syn'?list[k].syn[0]:list[k].zh)}</button>`).join('')
    body=`<p>各选一项，把两列的对应词配成一组。</p><div class="columns"><div>${col(list.map((_,j)=>j),'a')}</div><div>${col(g.right,'b')}</div></div>`
  }else if(kind==='spell'){
    body=`<h2>${esc(mask(w))}</h2><p>${esc(w.cn||w.zh)}</p><form id="spelling"><input autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="输入缺失的单词" aria-label="拼写" required maxlength="80"><button class="btn">检查</button></form>`
  }else{
    const choices=shuffle([w,...optionsFor(shuffle(g.options),kind).filter(a=>a.zh.toLowerCase()!==w.zh.toLowerCase()).slice(0,3)])
    g.choices=choices
    body=`${button('again',icon('sound',30)+' 重播','btn playSound')}<div class="choices">${choices.map((v,j)=>button('option:'+j,esc(v.zh),'answer')).join('')}</div>`
  }
  main.innerHTML=`<section class="study"><div class="row">${tool('games','close','结束练习')}<b>${label}</b>${i+1} / ${list.length}</div>${progress(i+1,list.length)}<div class="box quiz">${body}<div id="result" aria-live="polite"></div></div></section>`
  if(kind==='listen')ctx().speak(w.word,s.accent)
  if(kind==='spell')$('#spelling input').focus()
}
function answer(ok){
  const g=game
  if(g.answered)return
  g.answered=true
  const w=g.list[g.i]
  record(w,ok?1:3)
  if(!ok)g.failed.add(g.i)
  main.querySelectorAll('.answer,form input,form button').forEach(b=>b.disabled=true)
  $('#result').innerHTML=`<p class="${ok?'good':'oops'}">${ok?'答对了':'已加入错题本'} · ${esc(w.word)} · ${esc(w.zh)}</p>${button('next','下一题 '+icon('right'))}`
  $('#result button').focus()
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
  answer($('#spelling input').value.trim().toLowerCase()===id(game.list[game.i]))
})
document.addEventListener('click',async e=>{
  const btn=e.target.closest('[data-do]')
  if(!btn)return
  const [act,arg]=btn.dataset.do.split(':'),n=Number(arg)
  if(['home','map','library','errors','games',...modes].includes(act))return go(act)
  const w=session?.arr[session.i]
  switch(act){
    case 'api':return settings(ctx())
    case 'theme':s.theme=s.theme==='dark'?'light':'dark';persist();header();break
    case 'plan':return editPlan(s,deck(),day(),(next,g)=>{
      const old=JSON.stringify(s)
      s.plan=next
      if(g)updateGoal(s,g)
      if(!persist()){s=JSON.parse(old);return false}
      go();toast('备考计划已更新')
    })
    case 'mappage':mapPage=n;return go('map')
    case 'goal':return popup('设置每日目标',`<p class="hint">每天记得的不同单词达到目标即打卡，复习也计入。</p><div class="actions goalset">${[20,30,50,80,100].map(x=>button('setgoal:'+x,x+' 词',s.goal===x?'btn':'btn light')).join('')}</div><form id="customGoal"><label>自定义 · 1 至 100 词<input type="number" value="${s.goal}" required min="1" max="100" step="1" inputmode="numeric"></label><button class="btn">保存</button></form>`)
    case 'setgoal':updateGoal(s,n);persist();return go()
    case 'synonym':return related(w,n)
    case 'saveword':return saveRelated(w,n)
    case 'saved':return s.bookmarks.length?start(deck().filter(v=>s.bookmarks.includes(id(v))),'关联词复习'):toast('翻开单词卡，点击同义词加入复习')
    case 'jump':{
      const next=deck().find(v=>id(v)===w.syn[n].toLowerCase())
      if(!next)return
      pop.close()
      session.arr.splice(session.i+1,0,next)
      session.arr.splice(session.i+2,0,w)
      session.i++;session.flip=true
      return card()
    }
    case 'result':start([results[n]],'词库查询');session.flip=true;return card()
    case 'close':return pop.close()
    case 'start':return startUnit(current(),true)
    case 'unit':return startUnit(n)
    case 'review':return start(due(),'到期复习')
    case 'retry':return start(errors(),'错题回炉')
    case 'flip':session.flip=!session.flip;return card()
    case 'rate':return rate(n)
    case 'sound':s.accent=arg;persist()
      btn.parentElement.querySelectorAll('.on').forEach(x=>x.classList.remove('on'));btn.classList.add('on')
      return ctx().speak(w.word,arg)
    case 'slow':return ctx().speak(w.word,s.accent,.75)
    case 'sentence':return ctx().speak(w.example,s.accent)
    case 'play':return play(arg)
    case 'again':return ctx().speak(game.list[game.i].word,s.accent)
    case 'option':return answer(game.choices[n]===game.list[game.i])
    case 'a':case 'b':return pair(act,n)
    case 'next':game.i++;game.answered=false;return round()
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
    case 'export':{
      const a=document.createElement('a')
      const writing=Object.fromEntries(writingKeys.map(name=>[name,localStorage.getItem('ain.coach.'+name)||'']))
      a.href=URL.createObjectURL(new Blob([JSON.stringify({...s,writing})],{type:'application/json'}))
      a.download='Ain-IELTS-'+day()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);break
    }
  }
})
document.addEventListener('keydown',e=>{
  if(!session||e.repeat||e.metaKey||e.ctrlKey||e.altKey||document.querySelector('dialog[open]')||e.target.matches('input,textarea,select'))return
  if(e.code==='Space'){e.preventDefault();session.flip=!session.flip;card()}
  if(/^[1-3]$/.test(e.key)&&session.flip){e.preventDefault();rate(+e.key)}
})
window.addEventListener('pageshow',()=>{if(view==='home')go()})
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&view==='home'&&!pop.open)go()})
go();loadMaterials()
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>toast('离线缓存不可用，仍可在线学习'))
