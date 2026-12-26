import {words} from './words.js'
import {initial,day,streak,id,learn,plan,optionsFor,parseBook,restore} from './study.js'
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
const units=Array.from({length:Math.ceil(words.length/8)},(_,i)=>words.slice(i*8,i*8+8))
const deck=()=>[...new Map([...s.books.flatMap(b=>b.words),...words].map(w=>[id(w),w])).values()]
const due=()=>deck().filter(w=>s.cards[id(w)]?.due<=day()).sort((a,b)=>s.cards[id(a)].due.localeCompare(s.cards[id(b)].due))
const errors=()=>deck().filter(w=>s.errors[id(w)]).sort((a,b)=>s.errors[id(b)]-s.errors[id(a)])
const passed=w=>!!s.cards[id(w)]?.mastered
const complete=a=>a.every(passed)
const badges=['山林守望者','旅程规划师','街区探索家','校园向导','趋势观察员','营养研究员','职业领航员','实验室先锋','城市设计师','教育倡导者']
function record(w,rating){
  const unit=units.findIndex(group=>group.some(item=>id(item)===id(w)))
  const first=unit>=0&&!complete(units[unit])
  learn(s,w,rating)
  if(first&&complete(units[unit])){
    s.xp+=30
    toast('获得「'+badges[unit]+'」徽章 · +30 XP')
  }
  persist()
}
const level=()=>units.findIndex(a=>!complete(a))
const current=()=>level()<0?units.length-1:level()
const today=()=>s.daily[day()]||{list:[],done:false}
const left=()=>today().done?0:Math.max(0,s.goal-today().list.length)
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
  return `<div class="dashboard"><div class="leftcol">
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
    ${progress(count,s.goal)}<p class="hint">${today().done?'今日已打卡，明天继续！':'再掌握 '+left()+' 个词，完成今天的打卡'}</p>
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
function node(a,n){
  const locked=level()>=0&&n>level()
  return button('unit:'+n,`${island(n,locked,!locked&&complete(a))}<b>${esc(a[0].topic)}</b><small>${locked?'第 '+(n+1)+' 关':complete(a)?'已通关':a.filter(passed).length+' / '+a.length+' 词'}</small>`,'node '+(locked?'muted':n===level()?'here':''))
}
function pageTitle(en,title,desc=''){
  return `<div class="title"><small>${en}</small><h1>${title}</h1>${desc?'<p>'+desc+'</p>':''}</div>`
}
function map(){
  return pageTitle('LEARNING PATH','闯关地图','掌握本关全部单词，解锁下一站，领取专属徽章和 30 XP。')+
    `<div class="mapgrid">${units.map((a,n)=>`<div class="box mapnode">${node(a,n)}<small>${n+1} · ${esc(a[0].skill)}</small>${progress(a.filter(passed).length,a.length)}<span class="badge ${complete(a)?'earned':''}">${icon(complete(a)?'check':'lock',14)} ${badges[n]}</span></div>`).join('')}</div>`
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
  if(!f||!['upload','restore'].includes(input.id))return
  input.value=''
  try{
    if(f.size>(input.id==='upload'?5000000:16000000))throw Error('文件过大，请拆分后再导入')
    const raw=await f.text()
    if(input.id==='upload')return importText(raw,f.name)
    const backup=JSON.parse(raw),restored=restore(backup)
    if(!confirm('恢复将替换当前学习进度、词书和备份中的作文草稿，确定继续？'))return
    const old=s;s=restored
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
function start(arr,title,unit=-1){
  if(!arr.length)return toast('暂时没有需要复习的词')
  dispose?.();dispose=null;view='study';header()
  session={arr:unique(arr),title,unit,i:0,flip:false,retry:[],xp:s.xp,was:level(),checked:today().done}
  card()
}
function startUnit(i,auto=false){
  if(level()>=0&&i>current())return toast('先掌握上一关的全部单词来解锁')
  const u=units[i],a=complete(u)?u:u.filter(w=>!passed(w))
  const list=auto?[...due(),...errors(),...(level()<0&&due().length?[]:a)]:a
  start(list,'第 '+(i+1)+' 关 · '+u[0].topic,i)
}
const mask=w=>w.example?.replace(new RegExp('\\b'+w.word+'\\b','gi'),'______')
function card(){
  stopSound()
  const {arr,title,i,flip,retry}=session,w=arr[i]
  const link=encodeURIComponent(w.word.toLowerCase().replaceAll(' ','-'))
  const info=(label,value)=>value?`<div><small>${label}</small>${esc(value)}</div>`:''
  main.innerHTML=`<div class="study">
   <div class="row">${tool('home','close','退出本轮')}<b>${esc(title)}</b><span>${i+1} / ${arr.length}</span></div>${progress(i+1,arr.length)}
   <article class="box flash">
   <div class="tag">${esc(w.skill||'我的词书')} · ${esc(w.topic||title)}</div>
   <h1 lang="en">${esc(w.word)}</h1>
   <div class="actions center">${['GB','US'].map((ac,j)=>button('sound:'+ac,icon('sound',17)+(j?'美音':'英音'),'chip '+(s.accent===ac?'on':''))).join('')}${button('slow','0.75× 慢速','chip')}</div>
   ${flip?`<h2>${esc(w.zh)}</h2>
   <div class="detail">${info('构词拆解',w.root)}${info('记忆联想',w.hook)}${info('同义替换 · '+esc(w.skill||'综合'),w.syn?.join('  →  '))}${info('高频搭配',w.coll)}</div>
   ${w.example?`<div class="context">${button('sentence',icon('sound',16)+' 跟读','textbtn')}${esc(w.example)}<p>${esc(w.cn)}</p></div>`:''}`:
   `<div class="think">${w.example?esc(mask(w)):'想一想，这个词是什么意思？'}</div>${button('flip','查看释义 <kbd>Space</kbd>')}`}
   <div class="dict"><a target="_blank" rel="noopener noreferrer" href="https://www.oxfordlearnersdictionaries.com/definition/english/${link}">牛津词典 ↗</a><a target="_blank" rel="noopener noreferrer" href="https://dictionary.cambridge.org/dictionary/english/${link}">剑桥词典 ↗</a></div>
   </article>
   ${flip?`<div class="grades">${['再来','困难','记得','熟练'].map((r,j)=>button('rate:'+(j+1),`<b>${j+1} · ${r}</b><small>${j?plan(s.cards[id(w)],j+1).interval+' 天后':'本轮再练'}</small>`,'grade')).join('')}</div>`:''}
   <p class="hint centerText">${retry.length?'本轮还有 '+retry.length+' 个词要再练':left()?'再掌握 '+left()+' 个词就能打卡':'今日打卡完成'}</p></div>`
  window.scrollTo(0,0)
}
function rate(n){
  if(!session?.flip)return
  const t=session,w=t.arr[t.i]
  record(w,n)
  if(n===1)t.retry.push(w)
  if(!t.checked&&today().done){t.checked=true;toast('打卡成功 · 额外获得 20 XP')}
  t.flip=false
  if(++t.i<t.arr.length)return card()
  if(t.retry.length){t.arr=t.retry;t.retry=[];t.i=0;t.title='错词回炉';return card()}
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
  record(w,ok?3:1)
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
  if(!ok||!g.failed.has(j))record(g.list[j],ok?3:1)
  round()
}

document.addEventListener('submit',e=>{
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
    case 'goal':return popup('设置每日目标',`<p class="hint">当天掌握的不同单词达到目标即自动打卡。</p><div class="actions">${[4,8,12,16,24].map(x=>button('setgoal:'+x,x+' 词',s.goal===x?'btn':'btn light')).join('')}</div>`)
    case 'setgoal':{
      s.goal=n
      if(today().list.length>=n&&!today().done){today().done=true;s.xp+=20}
      persist();return go()
    }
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
  if(/^[1-4]$/.test(e.key)&&session.flip){e.preventDefault();rate(+e.key)}
})
window.addEventListener('pageshow',()=>{if(view==='home')go()})
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&view==='home'&&!pop.open)go()})
go();loadMaterials()
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>toast('离线缓存不可用，仍可在线学习'))
