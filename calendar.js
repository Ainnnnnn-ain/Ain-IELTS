import {day,id,reviewQueue,streak} from './study.js'
import {dailyTarget} from './plan.js'
import {allocations} from './continuity.js'

const elapsed=(a,b)=>Math.round((Date.parse(a)-Date.parse(b))/86400000)
const atNoon=date=>new Date(date+'T12:00:00')
export function cardBalance(s,today){
  const month=today.slice(0,7)
  const earned=Object.values(s.calendar.awards).filter(d=>d.startsWith(month)).length
  const used=Object.values(s.calendar.protected).filter(d=>d.startsWith(month)).length
  return {earned,used,left:Math.max(0,2+earned-used)}
}

export function gaps(s,today){
  const first=Object.keys(s.daily).filter(d=>s.daily[d].done).sort()[0]
  if(!first)return []
  return Array.from({length:7},(_,i)=>day(-i-1,atNoon(today))).filter(d=>
    d>first&&!s.daily[d]?.done&&!s.calendar.protected[d])
}
export function protect(s,date,today=day()){
  if(!cardBalance(s,today).left||!gaps(s,today).includes(date))return false
  s.calendar.protected[date]=today
  return true
}

// Take a fresh snapshot in priority order. Do not rewrite review dates or invent grades.
export function rebalance(s,deck,today){
  const plan=s.plan,calendar=s.calendar
  const missed=Object.keys(s.daily).filter(d=>d<today&&s.daily[d].done).sort().at(-1)
  const since=missed||Object.keys(s.daily).filter(d=>d<today).sort()[0]
  const absent=since?Math.max(0,elapsed(today,since)-1):0
  const all=reviewQueue(s.cards,deck,today)
  const past=all.filter(w=>s.cards[id(w)].due<today).map(id)
  if(!calendar.changed&&(!absent||!past.length||calendar.adjusted===today||s.spread?.start===today))return null
  const daysLeft=plan?Math.max(1,elapsed(plan.examDate,today)):7
  const budget=(plan?.minutes||30)*60
  const desired=Math.max(Math.min(3,absent)+1,Math.ceil(past.length/Math.max(1,Math.floor(budget/20))))
  // Reserve part of the day for regular reviews and new material. When a
  // backlog is large, the old seven-day ceiling can exceed the entire budget.
  const dueNow=all.length-past.length
  const target=desired===4?5:desired===6?7:desired
  const room=Math.max(1,Math.floor(budget/10)-dueNow)
  const days=Math.min(daysLeft,365,Math.max(target,Math.ceil(past.length/room)))
  const reviews=all.length-past.length+Math.ceil(past.length/days)
  const spread=days>1&&past.length>1?{days,words:past,start:today}:null
  const learned=s.daily[today]?.newWords?.length||0
  const remaining=budget-reviews*10
  const reviewOnly=remaining<30
  const capacity=learned+Math.max(0,Math.floor(remaining/30))
  const next=plan&&!reviewOnly?{...plan,pace:'custom',dailyCap:Math.min(plan.dailyCap||100,capacity)}:plan
  const amount=reviewOnly?0:dailyTarget({...s,plan:next},deck,today)
  const lines=spread?allocations(past.length,days):[]
  return {absent,spread,next,reviews,amount,lines,reviewOnly,overMinutes:Math.max(0,Math.ceil(-remaining/60))}
}
export function reflowHint(s,deck,today){
  const suggestion=rebalance(s,deck,today)
  if(!suggestion)return ''
  const {absent,next,amount,lines,reviews,reviewOnly,overMinutes}=suggestion
  const why=s.calendar.changed?'目标有调整':'有 '+absent+' 天没打卡了'
  const schedule=lines.length>7?'分 '+lines.length+' 天，每天约 '+lines[0]+' 词。':lines.length?'积压分 '+lines.length+' 天，每天 '+lines.join('、')+' 词。':''
  const extra=overMinutes?'按当前考期，今天预计仍超出 '+overMinutes+' 分钟，可调整考试日期或学习时长。':''
  const cap=reviewOnly?'':next?.dailyCap?' · 按考期推荐，上限 '+next.dailyCap+' 词':''
  return `<section class="rebalance"><div><b>${why}，重新安排一下？</b>
    <p>今天先复习 ${reviews} 词，${reviewOnly?'今天不安排新词':'再学 '+amount+' 个新词'+cap}。${schedule}${extra}</p>
    </div><button class="btn" data-do="reflow">一键重排计划</button></section>`
}

export function calendarPage(s,today,year){
  const {earned,used,left}=cardBalance(s,today)
  const counts=new Map()
  for(const [date,d] of Object.entries(s.daily))counts.set(date,new Set([...d.list,...d.newWords||[],...s.wrongDays[date]||[]]))
  for(const e of s.history){
    if(!counts.has(e.day))counts.set(e.day,new Set())
    counts.get(e.day).add(e.word)
  }
  const days=[...counts].filter(([d,set])=>d.startsWith(year+'-')&&set.size).length
  const marks=gaps(s,today)
  const years=[...new Set([...counts.keys(),...Object.keys(s.calendar.protected),today].map(x=>x.slice(0,4)))].sort().reverse()
  const monthGrid=m=>{
    const start=new Date(year,m,1,12),length=new Date(year,m+1,0,12).getDate()
    let cells=''
    for(let i=1;i<=length;i++){
      const date=day(i-1,start),n=counts.get(date)?.size||0
      const label=s.calendar.protected[date]?'已保护':s.daily[date]?.done?'已打卡':date>today?'尚未到来':'未打卡'
      const weight=n>=60?4:n>=30?3:n>=10?2:n?1:0
      const text=date+' · '+n+' 词 · '+label
      cells+=`<button type="button" data-heat="${text}" title="${text}" aria-label="${text}" class="heat-${weight}${date===today?' now':''}${s.calendar.protected[date]?' guarded':''}" ${i===1?'style="grid-column-start:'+((start.getDay()+6)%7+1)+'"':''}></button>`
    }
    return `<div><strong>${m+1} 月</strong><div class="month-grid">${cells}</div></div>`
  }
  return `<div class="title"><small>MY YEAR</small><h1>个人中心</h1><p>连续打卡 ${streak(s)} 天 · 累计 ${s.xp} XP</p></div>
    <div class="profile-grid"><aside class="box">
    <h2>本月保护卡 · ${left} 张</h2>
    <p class="hint">每月赠送 2 张 · 章节首通 +${earned} · 已使用 ${used} 张。保护卡当月有效，可补最近 7 天的漏签，只延续打卡天数，不增加经验或学习量。</p>
    ${marks.length?marks.map(d=>`<button class="chip" data-do="guard:${d}" ${left?'':'disabled'}>保护 ${d.slice(5)} 的连续记录</button>`).join(''):'<p>最近没有可补签的日期。</p>'}
    <h3>给每天留一点时间</h3><button class="btn" data-do="reminder">每日提醒与日历</button><p class="hint">可导出日历，关掉网页也能由系统提醒。</p>
    <button class="textbtn" data-do="weekly">查看学习周报</button>
    </aside>
    <section class="box heatmap"><div class="row"><h2>学习热力图</h2><select aria-label="查看年份" id="heat-year">${years.map(y=>`<option ${String(year)===y?'selected':''}>${y}</option>`).join('')}</select></div>
    <p class="hint">学习 ${days} 天 · 每周从周一开始。颜色越明显，当天学习的词越多，圆环代表保护日。</p>
    <output id="heat-label" aria-live="polite">点选日期，查看当天记录</output>
    <div class="year-grid">${Array.from({length:12},(_,i)=>monthGrid(i)).join('')}</div></section></div>`
}
