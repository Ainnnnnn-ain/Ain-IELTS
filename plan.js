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

const validScore = score => Number.isFinite(score) && score>=1 && score<=9 && Number.isInteger(score*2)
const maxCap = 9999
const skills = {listening:'听力',reading:'阅读',writing:'写作',speaking:'口语'}
const rhythms = {custom:'自定义',easy:'轻松保底',standard:'标准节奏',sprint:'考前冲刺'}
const presets = {easy:20,standard:40,sprint:90}
const durations = [15,30,60,90]
const targetBand = x => validScore(x) && x>=5.5 && x<=8.5
const estimate = (fresh,reviews) => Math.ceil((fresh*30+reviews*10)/60)
function fits(name,n) {
  return name==='custom' || (name==='sprint' ? n>=80 && n<=100 : presets[name]===n)
}

export function normalizePlan(value) {
  if (value == null) return null
  const {score, examDate, stage, startDate, startScore, dailyCap, minutes, targets, pace} = value
  if (typeof value !== 'object' || Array.isArray(value) || !validScore(score) ||
      !stages.includes(stage) || !Number.isFinite(dateNumber(examDate)) ||
      (startDate!==undefined && (!Number.isFinite(dateNumber(startDate)) || startDate>examDate)) ||
      (startScore!=null && !validScore(startScore)) ||
      (dailyCap!==undefined && (!Number.isInteger(dailyCap) || dailyCap<1 || dailyCap>maxCap))) {
    throw Error('备考计划的分数、日期、阶段或新词上限无效')
  }
  const clean = {score,examDate,stage}
  if (startDate!==undefined) clean.startDate=startDate
  if (startScore!=null) clean.startScore=startScore
  if (dailyCap!==undefined) clean.dailyCap=dailyCap
  if (minutes!==undefined) {
    if (!durations.includes(minutes)) throw Error('备考计划的每日时长无效')
    clean.minutes=minutes
  }
  if (targets!==undefined) {
    if (!targets || typeof targets!=='object' || Array.isArray(targets) ||
        Object.keys(skills).some(k=>!targetBand(targets[k]))) throw Error('备考计划的单科目标无效')
    clean.targets=Object.fromEntries(Object.keys(skills).map(k=>[k,targets[k]]))
  }
  if (pace!==undefined) {
    if (typeof pace!=='string' || !Object.hasOwn(rhythms,pace)) throw Error('备考计划的学习节奏无效')
    clean.pace=dailyCap===undefined || fits(pace,dailyCap) ? pace : 'custom'
  }
  return clean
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
  return {keys,total:keys.size,unseen,mastered,due,now,monday,first,weekCount:week.size,
    dayCount:[...first.values()].filter(n=>n===now).length}
}

function capacity(days, cap, learnedToday) {
  if (!days) return 0
  return cap*(days-1) + Math.max(0,cap-learnedToday)
}

function pace(stats, plan, goal) {
  const {now,monday,first,dayCount,weekCount,unseen} = stats
  const fallback = Number.isInteger(goal) && goal>0 ? goal : 20
  const start = plan?.startDate ? dateNumber(plan.startDate) : monday
  const end = plan ? dateNumber(plan.examDate) : monday+7
  const days = plan ? end-now : null
  const begin = Math.max(start, now)
  const studyDays = Math.max(0,end-begin)
  const active = start<=now && now<end
  const learned = start<=now ? dayCount : 0
  // Legacy plans have no explicit cap. Preserve their original pace until edited.
  const preset = presets[plan?.pace]
  const cap = plan ? plan.dailyCap ?? preset ?? Math.max(100, stats.total) : fallback
  const pool = unseen + learned
  const pacePerDay = plan ? (studyDays ? Math.ceil(pool/studyDays) : 0) : fallback
  const suggested = Math.min(pool,preset ? cap : Math.min(cap,pacePerDay))
  const dailyGoal = active ? suggested : 0
  const left = Math.max(0,dailyGoal-dayCount)

  // Reconstruct Monday's pool; past progress stays visible even if the plan
  // starts midweek. Missed days must not make the weekly target unreachable.
  const weekStart = Math.max(monday,start)
  const prior = [...first.values()].filter(n=>n<weekStart).length
  const weekPool = unseen+weekCount-prior
  const span = Math.max(0,end-weekStart)
  const weeklyPace = plan && !preset && span ? Math.min(cap,Math.ceil(weekPool/span)) : cap
  const weekEnd = Math.min(end,monday+7)
  const weeklyGoal = span && weekEnd>begin ? Math.min(
    prior+Math.min(weekPool,weeklyPace*(weekEnd-weekStart)),
    weekCount+capacity(weekEnd-begin,cap,learned)
  ) : 0

  const available = capacity(studyDays,cap,learned)
  const gap = plan ? Math.max(0,unseen-available) : 0
  // If today's usage already exceeds the new cap, only the remaining full
  // days count. Otherwise the first day has just its unused capacity.
  const requiredCap = studyDays>1
    ? Math.min( Math.ceil(pool/studyDays), Math.ceil(unseen/(studyDays-1)) )
    : studyDays===1 ? pool : 0
  const neededDays = 1+Math.ceil(Math.max(0,unseen-Math.max(0,cap-learned))/cap)
  const laterExam = gap && begin+neededDays<=dateNumber('9999-12-31') ? dateLabel(begin+neededDays) : null
  return {days,studyDays,active,suggested,dailyGoal,left,weeklyGoal,gap,available,requiredCap,laterExam}
}

export function dailyTarget(s,deck,todayString) {
  if(s.calendar?.reviewOnly===todayString)return 0
  return pace(planStats(s,deck,todayString),normalizePlan(s.plan),s.goal).left
}

function remaining(days) {
  if (days===null) return '设置考试日期'
  if (days<0) return '考试日期已过'
  if (days===0) return '今天考试'
  return '距考试 '+days+' 天'
}

const planIcon = `<svg class="sp-art" viewBox="0 0 56 56" width="50" height="50" fill="none" aria-hidden="true">
  <rect x="1" y="1" width="54" height="54" rx="16" fill="var(--soft)"/>
  <g stroke="var(--accent)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <path d="M23 39V15q5-4 10-1t10 0l-3 7 3 6q-5 3-10 0t-10 1M13 41q13-7 30 0"/>
  </g></svg>`
const pen = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true" width="15" height="15"><path d="M3 17l1-4L14 3a2 2 0 0 1 3 3L7 16zM12 5l3 3"/></svg>'

function meter(label,n,goal,inactive) {
  const empty = label==='今日复习' ? '暂无' : inactive ? n ? n+' 词' : '不安排' : '已学完'
  const pct = goal ? Math.min(100,n*100/goal) : inactive ? 0 : 100
  return `<div class="sp-meter"><div><span>${label}</span><b>${goal ? n+' / '+goal : empty}</b></div>
    <div role="progressbar" aria-label="${label}" aria-valuenow="${Math.round(pct)}" aria-valuetext="${goal ? '已学 '+n+' 词，目标 '+goal+' 词' : empty}"><i style="width:${pct}%"></i></div></div>`
}

export function planCard(s,deck,todayString,scheduledDue) {
  const plan=normalizePlan(s.plan)
  const stats=planStats(s,deck,todayString)
  const todayPace=pace(stats,plan,s.goal)
  const {days,active,weeklyGoal,gap}=todayPace
  const reviewOnly=s.calendar?.reviewOnly===todayString
  const dailyGoal=reviewOnly?stats.dayCount:todayPace.dailyGoal
  const left=reviewOnly?0:todayPace.left
  // Use the recorded local calendar day. Multiple modes or a retry still
  // count as one review, and a card still due is only on the remaining side.
  const done=new Set()
  for (const event of s.history || []) {
    if (event.day!==todayString) continue
    const key=event.word.trim().toLowerCase()
    if (!stats.keys.has(key) || stats.first.get(key)===stats.now) continue
    if (event.rating===3 || s.cards?.[key]?.due?.slice(0,10)<=todayString ||
        s.retests?.[key]<=Date.now()) done.delete(key)
    else done.add(key)
  }
  const reviews=scheduledDue??stats.due
  const minutes=estimate(left,reviews)
  const subjects=plan?.targets ? Object.keys(skills).map((k,i)=>'听读写说'[i]+' '+plan.targets[k].toFixed(1)).join(' · ') : ''
  const numbers=[['词库总词数',stats.total],['已掌握',stats.mastered],['今日待复习',reviews],['剩余未学',stats.unseen]]
  const sub = plan ? remaining(days)+' · '+plan.stage : '设置目标分、考试日期与阶段'
  const headline = reviewOnly?'今天专注复习':active ? (plan?'今日计划':'每日新词参考')+' <b>'+dailyGoal+' 词</b>'
    : days>0 ? plan.startDate+' 开始' : days===0 ? '考试日 · 优先回顾' : '请更新考试日期'
  const detail = reviewOnly?'':gap ? '<small class="sp-gap">缺口 '+gap+' 词</small>'
    : dailyGoal>100 ? '<small>高于打卡上限</small>'
    : plan?.dailyCap && active ? '<small>上限 '+plan.dailyCap+' 词</small>' : ''
  return `<section class="sp-card" aria-label="我的目标与学习计划">
    <button type="button" class="sp-goal" data-do="plan" aria-label="${plan?'编辑备考计划，目标总分 '+plan.score.toFixed(1)+'，'+sub:'设置备考计划'}">
      ${planIcon}<span><span class="sp-title">${plan?'目标总分 <strong>'+plan.score.toFixed(1)+'</strong>':'设置备考目标'} ${pen}</span>
      <small>${sub}</small>${subjects?'<small class="sp-targets">'+subjects+'</small>':''}</span>
    </button>
    <dl class="sp-stats">${numbers.map(([t,n])=>'<div><dt>'+t+'</dt><dd>'+n+'</dd></div>').join('')}</dl>
    <div class="sp-pace">
      <div class="sp-tips">${headline}${detail}</div>
      <div class="sp-time" title="新词按每词 30 秒、复习按每词 10 秒估算">预计还需 <b>${minutes} 分钟</b>${plan?.minutes?' · 每天 '+plan.minutes+' 分钟':''}${plan?.pace?' · '+rhythms[plan.pace]:''}</div>
      <div class="sp-bars">${meter('今日新词',stats.dayCount,dailyGoal,!active)}${meter('今日复习',done.size,done.size+reviews,true)}${meter('本周新词',stats.weekCount,weeklyGoal,!active)}</div>
    </div>
  </section>`
}

function suggestion(stats,plan,p) {
  const {days,studyDays,active,suggested,dailyGoal,left,weeklyGoal,gap,available,requiredCap,laterExam}=p
  if (!stats.unseen) return '词库已学完，今天有 '+stats.due+' 词待复习。'
  const status = active ? '今日计划 '+dailyGoal+' 词，还可学 '+left+' 词。'
    : days<=0 ? '今天不安排新词，优先回顾 '+stats.due+' 个到期词。'
    : studyDays ? plan.startDate+' 起，建议每天学 '+suggested+' 词。' : '学习开始日与考试日相同，暂无学习时间。'
  const week = weeklyGoal ? '本周计划 '+weeklyGoal+' 词，已学 '+stats.weekCount+' 词。' : ''
  let html = '<strong>'+remaining(days)+' · 剩余未学 '+stats.unseen+' 词</strong><br>'+status+week
  if (gap) {
    html+='<div class="sp-shortfall">考前还可学 '+available+' 词，<b>缺口 '+gap+' 词</b>。可保留当前安排，或调整计划后保存。</div>'
    const actions=[]
    if (requiredCap && requiredCap<=maxCap) actions.push('<button type="button" data-adjust="dailyCap" value="'+requiredCap+'">上限调至 '+requiredCap+' 词</button>')
    if (laterExam) actions.push('<button type="button" data-adjust="examDate" value="'+laterExam+'">考试改至 '+laterExam+'</button>')
    if (actions.length) html+='<div class="sp-adjust">'+actions.join('')+'</div>'
  }
  return html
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
  const bands=scores.filter(x=>targetBand(Number(x)))
  const target=plan?.score??8
  const totals=targetBand(target) ? bands : [target.toFixed(1),...bands]
  const skillFields=Object.entries(skills).map(([k,label])=>
    `<label>${label}<select name="${k}">${options(bands,(plan?.targets?.[k]??(targetBand(target)?target:8)).toFixed(1))}</select></label>`
  ).join('')
  const rhythm=plan?.pace??'custom'
  const date=plan?.examDate || ''
  const start=plan?.startDate || (date && date<todayString ? date : todayString)
  dialog.innerHTML=`<form>
    <div class="row"><h2 id="sp-heading">我的目标与学习计划</h2>
      <button type="button" aria-label="关闭计划" class="tool"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5 5l10 10M5 15 15 5"/></svg></button></div>
    <div class="sp-scroll">
    <div class="sp-fields">
      <label>目标总分<select name="score">${options(totals,target.toFixed(1))}</select></label>
      <label>起始分数 <small>选填</small><select name="startScore"><option value="">暂不填写</option>${options(scores,plan?.startScore?.toFixed(1))}</select></label>
      <fieldset class="sp-subjects"><legend>单项目标</legend>${skillFields}</fieldset>
      <label class="sp-date">开始学习日期<input type="date" name="startDate" max="9999-12-31" value="${start}" required></label>
      <label class="sp-date">预计考试日期<input type="date" name="examDate" min="${todayString}" max="9999-12-31" value="${date}" required></label>
      <label>当前阶段<select name="stage">${options(stages,plan?.stage||stages[0])}</select></label>
      <label>每日投入<select name="minutes">${durations.map(n=>`<option value="${n}"${n===(plan?.minutes??30)?' selected':''}>${n} 分钟</option>`).join('')}</select></label>
      <label>学习节奏<select name="pace">${Object.entries(rhythms).map(([k,v])=>`<option value="${k}"${k===rhythm?' selected':''}>${v}</option>`).join('')}</select></label>
      <label>每日新词上限<input type="number" name="dailyCap" inputmode="numeric" min="1" max="${maxCap}" step="1" value="${plan?.dailyCap??presets[rhythm]??100}" required></label>
    </div>
    <div class="sp-suggest" role="status"></div>
    <label class="sp-check"><input type="checkbox" name="sync"><span></span></label>
    <p class="hint">轻松 20 词、标准 40 词、冲刺 80–100 词，自定义按考期计算。估时按新词 30 秒、复习 10 秒。打卡包括复习。每周一重算周计划，考试当天不安排新词。分数仅作记录，不根据词汇量估分。</p>
    <div class="sp-error" role="alert"></div>
    </div>
    <div class="sp-save"><button type="button" class="btn light">取消</button><button type="submit" class="btn">保存计划</button></div>
  </form>`
  const form=dialog.querySelector('form'), f=form.elements
  const output=dialog.querySelector('.sp-suggest'), hint=dialog.querySelector('.sp-check span')
  const error=dialog.querySelector('.sp-error')
  function preview() {
    error.textContent=''
    const examDate=f.examDate.value, startDate=f.startDate.value
    const dailyCap=Number(f.dailyCap.value)
    const invalidOrder=startDate && examDate && startDate>examDate
    f.startDate.setCustomValidity(invalidOrder?'开始学习日期不能晚于考试日期':'')
    let next=null, syncTo=0
    if (!f.dailyCap.validity.valid) output.textContent='每日新词上限需为 1 至 '+maxCap+' 之间的整数。'
    else if (!Number.isFinite(dateNumber(examDate))) output.textContent='剩余未学 '+stats.unseen+' 词。选择考试日期，计算新词安排。'
    else if (!Number.isFinite(dateNumber(startDate))) output.textContent='请选择开始学习日期。'
    else if (invalidOrder) output.textContent='开始学习日期不能晚于考试日期。'
    else {
      if (!fits(f.pace.value,dailyCap)) f.pace.value='custom'
      const targets=Object.fromEntries(Object.keys(skills).map(k=>[k,Number(f[k].value)]))
      next=normalizePlan({score:Number(f.score.value),stage:f.stage.value,examDate,startDate,
        targets,minutes:Number(f.minutes.value),pace:f.pace.value,
        dailyCap,startScore:f.startScore.value ? Number(f.startScore.value) : undefined})
      const p=pace(stats,next,s.goal)
      const needed=estimate(p.left,stats.due)
      output.innerHTML=suggestion(stats,next,p)+
        `<div class="sp-estimate">预计还需 ${needed} 分钟${needed>next.minutes?'，超出每日预算 '+(needed-next.minutes)+' 分钟':''}。</div>`
      if (stats.unseen && p.studyDays) syncTo=Math.min(100,p.suggested)
      if (examDate<todayString) {
        error.textContent='考试日期已过，请更新后再保存。'
        next=null
      }
    }
    f.sync.disabled=!syncTo
    if (!syncTo) f.sync.checked=false
    hint.textContent=syncTo?'同时将每日打卡目标设为 '+syncTo+' 词'+(syncTo===100?'（上限）':''):'同时调整每日打卡目标'
    return {next,syncTo}
  }
  output.addEventListener('click',event=>{
    const btn=event.target.closest('[data-adjust]')
    if (!btn) return
    const field=f[btn.dataset.adjust]
    field.value=btn.value
    preview()
    field.focus()
  })
  let preferredPace=rhythm
  const edited=new Set(plan?.targets ? Object.keys(skills) : [])
  form.addEventListener('input',event=>{
    const name=event.target.name
    if (Object.hasOwn(skills,name)) edited.add(name)
    if (name==='score' && targetBand(Number(f.score.value))) {
      for (const k of Object.keys(skills)) if (!edited.has(k)) f[k].value=f.score.value
    }
    if (name==='pace') {
      preferredPace=f.pace.value
      if (presets[preferredPace]) f.dailyCap.value=presets[preferredPace]
    }
    if (name==='dailyCap' && fits(preferredPace,Number(f.dailyCap.value))) f.pace.value=preferredPace
    preview()
  })
  form.addEventListener('submit',event=>{
    event.preventDefault()
    const {next,syncTo}=preview()
    if (!next) return
    const saved=onSave(next,f.sync.checked && syncTo ? syncTo : undefined)
    if (saved!==false) dialog.close()
    else error.textContent='计划未能保存。请先备份学习进度，再重试。'
  })
  for (const b of form.querySelectorAll('button[type=button]')) b.onclick=()=>dialog.close()
  dialog.onclose=()=>dialog.remove()
  document.body.append(dialog)
  preview()
  dialog.showModal()
}
