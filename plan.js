// Work with calendar dates throughout. UTC here represents a local date label,
// so a daylight-saving transition never changes the number of study days.
const stages = ['基础积累', '专项强化', '套题模考', '考前冲刺']
const dayMs = 86400000
function dateNumber(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(value)) return NaN
  const time = Date.parse(value+'T00:00:00Z')
  return Number.isFinite(time) && new Date(time).toISOString().slice(0,10) === value ? time/dayMs : NaN
}
const dateLabel = n => new Date(n*dayMs).toISOString().slice(0,10)

export function normalizePlan(value) {
  if (value == null) return null
  const {score, examDate, stage, startDate} = value
  if (typeof value !== 'object' || Array.isArray(value) || !Number.isFinite(score) ||
      score < 1 || score > 9 || !Number.isInteger(score*2) || !stages.includes(stage) ||
      !Number.isFinite(dateNumber(examDate)) || (startDate !== undefined &&
      (!Number.isFinite(dateNumber(startDate)) || startDate > examDate))) {
    throw Error('备考计划的目标分、日期或阶段无效')
  }
  return startDate === undefined ? {score,examDate,stage} : {score,examDate,stage,startDate}
}

// Only first encounters count as new study. Due and mastered can overlap.
function planStats(s,deck,today) {
  const now = dateNumber(today)
  if (!Number.isFinite(now)) throw Error('无效的学习日期')
  const keys = new Set(deck.map(w => w.word.trim().toLowerCase()))
  let unseen=0, mastered=0, due=0
  for (const key of keys) {
    const card = Object.hasOwn(s.cards || {},key) && s.cards[key]
    if (!card) { unseen++; continue }
    if (card.mastered) mastered++
    if (typeof card.due==='string' && dateNumber(card.due.slice(0,10)) <= now) due++
  }
  const monday = now - (new Date(now*dayMs).getUTCDay()+6)%7
  const week = new Set(), first = new Map()
  for (let n=monday;n<=now;n++) {
    const words = s.daily?.[dateLabel(n)]?.newWords || []
    for (const word of words) {
      const key=word.trim().toLowerCase()
      if (keys.has(key) && !week.has(key)) { week.add(key); first.set(key,n) }
    }
  }
  return {total:keys.size,unseen,mastered,due,now,monday,first,weekCount:week.size,
    dayCount:[...first.values()].filter(n=>n===now).length}
}

function pace(stats, plan, goal) {
  const {now,monday,first,dayCount,weekCount,unseen} = stats
  const days = plan ? dateNumber(plan.examDate)-now : null
  if (days===0) return {days,dailyGoal:dayCount,weeklyGoal:weekCount}
  // Use the remaining vocabulary at the start of the day/week. Studying a
  // word must move the progress bar, without moving that day's finish line.
  const dailyPool = unseen+dayCount
  const start = days>0 && plan.startDate ? Math.max(monday,Math.min(now,dateNumber(plan.startDate))) : monday
  const prior = [...first.values()].filter(n=>n<start).length
  const weeklyPool = unseen+weekCount-prior
  const fallback = Math.max(1,Math.min(100,Number(goal)||20))
  const dailyGoal = days>0 ? Math.ceil(dailyPool/days) : Math.min(fallback,dailyPool)
  const span = days>0 ? days+now-start : 7
  const weeklyPace = days>0 ? Math.ceil(weeklyPool/span) : fallback
  const weeklyGoal = prior+Math.min(weeklyPool,weeklyPace*Math.min(span,monday+7-start))
  return {days,dailyGoal,weeklyGoal}
}

function remaining(days) {
  if (days===null) return '设置考试日期'
  if (days<0) return '考试日期已过'
  if (days===0) return '今天考试'
  return '距考试 '+days+' 天'
}

const planIcon = `<svg class="sp-art" viewBox="0 0 58 58" width="56" height="56" fill="none" aria-hidden="true">
  <rect x="1" y="1" width="56" height="56" rx="18" fill="var(--soft)"/>
  <path d="M10 41c5-9 10-14 17-14s11 3 21 14z" fill="#77d5b2"/>
  <path d="M10 41c8-1 11-5 16-7 10-4 18 1 22 7 0 4-38 4-38 0Z" fill="#24a785"/>
  <path d="M24 43c1-4 10-5 8-7s-7-1-5-5l2-2" stroke="#faffdb" stroke-width="2.8" stroke-linecap="round"/>
  <path d="M28 28V13" stroke="#155c50" stroke-width="2" stroke-linecap="round"/>
  <path d="M29 13q5-3 13 1l-3 4 3 4q-6-3-13 0Z" fill="#ffae40"/>
  <path d="M16 15v6m-3-3h6" stroke="#36b595" stroke-width="2" stroke-linecap="round"/>
</svg>`
const pen = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true" width="15" height="15"><path d="M3 17l1-4L14 3a2 2 0 0 1 3 3L7 16zM12 5l3 3"/></svg>'

function meter(label,n,goal,examDay) {
  const empty = examDay ? '不安排' : '已学完'
  const pct = goal ? Math.min(100,n*100/goal) : examDay ? 0 : 100
  return `<div class="sp-meter"><div><span>${label}</span><b>${goal ? n+' / '+goal : empty}</b></div>
    <div role="progressbar" aria-label="${label}" aria-valuenow="${Math.round(pct)}" aria-valuetext="${goal ? '已学 '+n+' 词，目标 '+goal+' 词' : empty}"><i style="width:${pct}%"></i></div></div>`
}

export function planCard(s,deck,todayString) {
  const plan=normalizePlan(s.plan)
  const stats=planStats(s,deck,todayString)
  const {days,dailyGoal,weeklyGoal}=pace(stats,plan,s.goal)
  const numbers=[['词库总词数',stats.total],['已掌握',stats.mastered],['今日待复习',stats.due],['剩余未学',stats.unseen]]
  const sub = plan ? remaining(days)+' · '+plan.stage : '设置目标分、考试日期与阶段'
  return `<section class="sp-card" aria-label="我的目标与学习计划">
    <button type="button" class="sp-goal" data-do="plan" aria-label="${plan?'编辑备考计划':'设置备考计划'}">
      ${planIcon}<span><span class="sp-title">${plan?'目标总分 <strong>'+plan.score.toFixed(1)+'</strong>':'设置备考目标'} ${pen}</span>
      <small>${sub}</small></span>
    </button>
    <dl class="sp-stats">${numbers.map(([t,n])=>'<div><dt>'+t+'</dt><dd>'+n+'</dd></div>').join('')}</dl>
    <div class="sp-pace">
      <div class="sp-tips">${days===0?'考试日 · 优先回顾':(days>0?'建议每日新词':'每日新词参考')+' <b>'+dailyGoal+' 词</b>'}
        ${days>0 && dailyGoal>100?'<small>高于打卡上限</small>':''}</div>
      <div class="sp-bars">${meter('今日新词',stats.dayCount,dailyGoal,days===0)}${meter('本周新词',stats.weekCount,weeklyGoal,days===0)}</div>
    </div>
  </section>`
}

export function editPlan(s,deck,todayString,onSave) {
  if (document.querySelector('dialog.sp-edit[open]')) return
  const plan=normalizePlan(s.plan)
  const stats=planStats(s,deck,todayString)
  const dialog=document.createElement('dialog')
  dialog.className='sp-edit'
  dialog.setAttribute('aria-labelledby','sp-heading')
  const options=(values,v)=>values.map(x=>'<option'+(x===v?' selected':'')+'>'+x+'</option>').join('')
  const scores=Array.from({length:17},(_,i)=>(9-i*.5).toFixed(1))
  const date=plan && plan.examDate>=todayString ? plan.examDate : ''
  dialog.innerHTML=`<form>
    <div class="row"><h2 id="sp-heading">我的目标与学习计划</h2>
      <button type="button" aria-label="关闭计划" class="tool"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5 5l10 10M5 15 15 5"/></svg></button></div>
    <div class="sp-fields">
      <label>目标总分<select name="score">${options(scores,(plan?.score??7).toFixed(1))}</select></label>
      <label>当前阶段<select name="stage">${options(stages,plan?.stage||stages[0])}</select></label>
      <label>预计考试日期<input type="date" name="examDate" min="${todayString}" max="9999-12-31" value="${date}" required></label>
    </div>
    <div class="sp-suggest" role="status"></div>
    <label class="sp-check"><input type="checkbox" name="sync"><span></span></label>
    <p class="hint">计划只统计初学的新词，打卡也计入复习。每周一重算周计划，考试当天不安排冲刺新词。</p>
    <div class="sp-save"><button type="button" class="btn light">取消</button><button type="submit" class="btn">保存计划</button></div>
  </form>`
  const form=dialog.querySelector('form'), f=form.elements
  const output=dialog.querySelector('.sp-suggest'), hint=dialog.querySelector('.sp-check span')
  function preview() {
    const examDate=f.examDate.value
    const ok=f.examDate.validity.valid && Number.isFinite(dateNumber(examDate))
    const startDate=plan?.examDate===examDate && plan.startDate ? plan.startDate : todayString
    const next=ok ? normalizePlan({score:Number(f.score.value),stage:f.stage.value,examDate,startDate}) : null
    const {days,dailyGoal,weeklyGoal}=pace(stats,next,s.goal)
    const syncTo=days>0 && stats.unseen ? Math.min(100,dailyGoal) : 0
    f.sync.disabled=!syncTo
    if (!syncTo) f.sync.checked=false
    hint.textContent=syncTo?'同时将每日打卡目标设为 '+syncTo+' 词'+(dailyGoal>100?'（上限）':''):'同时调整每日打卡目标'
    output.textContent=!ok ? '剩余未学 '+stats.unseen+' 词。选择考试日期，计算建议量。'
      : !stats.unseen ? '词库已学完，今天有 '+stats.due+' 词待复习。'
      : days===0 ? '今天考试，优先回顾 '+stats.due+' 个到期词。'
      : remaining(days)+'，剩余未学 '+stats.unseen+' 词。建议今日新学 '+dailyGoal+' 词，本周共学 '+weeklyGoal+' 词。'
    return {next,syncTo}
  }
  form.addEventListener('input',preview)
  form.addEventListener('submit',event=>{
    event.preventDefault()
    const {next,syncTo}=preview()
    if (!next) return
    const saved=onSave(next,f.sync.checked && syncTo ? syncTo : undefined)
    if (saved!==false) dialog.close()
  })
  for (const b of form.querySelectorAll('button[type=button]')) b.onclick=()=>dialog.close()
  dialog.onclose=()=>dialog.remove()
  document.body.append(dialog)
  preview()
  dialog.showModal()
}
