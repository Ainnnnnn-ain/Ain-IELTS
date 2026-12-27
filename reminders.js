const reminderKey='ain.reminder.1'
const validTime=t=>typeof t==='string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t)
const pad=n=>String(n).padStart(2,'0')
const localDay=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')
const localTime=d=>pad(d.getHours())+':'+pad(d.getMinutes())

export function reminderDue(settings,now,done) {
  return settings?.enabled===true && !done && validTime(settings.time) &&
    settings.last!==localDay(now) && localTime(now)>=settings.time
}

// Floating local DTSTART keeps the chosen wall time when the clock changes.
export function reminderCalendar(time,now=new Date()) {
  if(!validTime(time)) throw Error('请选择有效的提醒时间')
  const day=new Date(now)
  if(localTime(now)>=time) day.setDate(day.getDate()+1)
  const start=localDay(day).replaceAll('-','')+'T'+time.replace(':','')+'00'
  const stamp=now.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'')
  return [
    'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Ain IELTS//Daily review//ZH','CALSCALE:GREGORIAN',
    'BEGIN:VEVENT','UID:daily-review@ain-ielts.local','DTSTAMP:'+stamp,'DTSTART:'+start,
    'DURATION:PT10M','RRULE:FREQ=DAILY','TRANSP:TRANSPARENT','SUMMARY:Ain IELTS 每日打卡',
    'BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT0S','DESCRIPTION:留十分钟，复习几个熟悉的单词。',
    'END:VALARM','END:VEVENT','END:VCALENDAR',''
  ].join('\r\n')
}

function preferences() {
  try {
    const saved=JSON.parse(localStorage.getItem(reminderKey))
    return {enabled:saved?.enabled===true,time:validTime(saved?.time)?saved.time:'21:00',
      last:typeof saved?.last==='string'?saved.last:''}
  } catch { return {enabled:false,time:'21:00',last:''} }
}

function permission() {
  if(location.protocol==='file:' || !globalThis.Notification || !navigator.serviceWorker ||
     typeof Notification.requestPermission!=='function') return 'unavailable'
  return Notification.permission
}

function sendReminder(worker,day) {
  return new Promise(resolve=>{
    const channel=new MessageChannel()
    const finish=ok=>{clearTimeout(timer);channel.port1.close();resolve(ok)}
    const timer=setTimeout(()=>finish(false),6000)
    channel.port1.onmessage=event=>finish(event.data===true)
    worker.postMessage({type:'ain-daily-reminder',day},[channel.port2])
  })
}

let stopReminder, checkReminder

// A service worker cannot be relied upon to wake itself on a daily timer.
// Check on foregrounding and while this page is running. The SW displays the notification.
export function bootReminder(done=()=>false) {
  stopReminder?.()
  let active=true, busy=false
  async function deliver() {
    const worker=(await navigator.serviceWorker.getRegistration())?.active
    if(!active || !worker) return
    const now=new Date(), settings=preferences(), day=localDay(now)
    if(!reminderDue(settings,now,done())) return
    if(await sendReminder(worker,day)){
      localStorage.setItem(reminderKey,JSON.stringify({...preferences(),last:day}))
    }
  }
  async function check() {
    if(!active || busy) return
    busy=true
    try {
      if(!reminderDue(preferences(),new Date(),done()) || permission()!=='granted') return
      if(navigator.locks) await navigator.locks.request(reminderKey,deliver)
      else await deliver()
    } catch { /* A missing worker or temporary storage failure can be retried. */ }
    finally { busy=false }
  }
  checkReminder=check
  const timer=setInterval(check,30000)
  document.addEventListener('visibilitychange',check)
  window.addEventListener('pageshow',check)
  check()
  return stopReminder=()=>{
    active=false
    clearInterval(timer)
    document.removeEventListener('visibilitychange',check)
    window.removeEventListener('pageshow',check)
  }
}

function downloadCalendar(time) {
  const blob=new Blob([reminderCalendar(time)],{type:'text/calendar;charset=utf-8'})
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob)
  a.download='Ain-IELTS-'+time.replace(':','')+'.ics'
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}

export function openReminder() {
  if(document.querySelector('#ain-reminder[open]')) return
  const dialog=document.createElement('dialog')
  dialog.id='ain-reminder'
  dialog.setAttribute('aria-labelledby','reminder-title')
  dialog.innerHTML=`<form>
    <div class="row"><h2 id="reminder-title">每日打卡提醒</h2>
      <button type="button" class="chip" aria-label="关闭提醒设置">关闭</button></div>
    <div class="sp-fields"><label class="sp-date">本地提醒时间<input type="time" name="time" step="60" required></label></div>
    <label class="sp-check"><input type="checkbox" name="enabled"><span>在这台设备启用浏览器通知</span></label>
    <p class="hint" role="status"></p>
    <div class="actions"><button type="submit" class="btn">保存提醒</button>
      <button type="button" data-calendar class="btn light">导出日历 .ics</button></div>
    <p class="hint">当天已打卡会跳过浏览器通知。关闭网页或系统暂停后台运行后，不能保证准时提醒。</p>
    <p class="hint">将 .ics 导入系统日历即可每天提醒，无需网页权限。日历独立运行，修改或取消请在日历中操作。</p>
  </form>`
  const form=dialog.querySelector('form'), {time,enabled}=form.elements
  const status=dialog.querySelector('[role=status]'), saved=preferences()
  time.value=saved.time
  enabled.checked=saved.enabled
  const messages={
    granted:'通知权限已允许。',
    default:'勾选后保存时，浏览器会询问通知权限。',
    denied:'通知权限已拒绝。可在网站设置中允许通知，或导出日历。',
    unavailable:'当前环境无法发送浏览器通知，可直接导出日历。'
  }
  function describe(prefix='') {
    const access=permission()
    status.textContent=prefix+messages[access]
    enabled.disabled=access==='unavailable'||access==='denied'
    if(enabled.disabled) enabled.checked=false
  }
  describe()
  dialog.querySelector('.chip').onclick=()=>dialog.close()
  dialog.querySelector('[data-calendar]').onclick=()=>{
    if(!time.reportValidity()) return
    try {
      downloadCalendar(time.value)
      status.textContent='已生成每日 '+time.value+' 的日历文件，请导入系统日历。'
    } catch { status.textContent='当前浏览器无法下载，请在系统日历中手动设置。' }
  }
  form.onsubmit=async event=>{
    event.preventDefault()
    if(!validTime(time.value)) return time.reportValidity()
    const submit=form.querySelector('[type=submit]')
    submit.disabled=true
    try {
      if(enabled.checked && permission()==='default') {
        try { await Notification.requestPermission() } catch { /* Calendar remains available. */ }
      }
      if(!dialog.open) return
      const on=enabled.checked && permission()==='granted'
      localStorage.setItem(reminderKey,JSON.stringify({time:time.value,enabled:on,last:preferences().last}))
      enabled.checked=on
      describe(on?'已开启每日 '+time.value+' 提醒。':'已保存时间，浏览器提醒未开启。')
      if(on) checkReminder?.()
    } catch { status.textContent='无法在本机保存，请导出日历。' }
    finally { submit.disabled=false }
  }
  dialog.onclose=()=>dialog.remove()
  document.body.append(dialog)
  dialog.showModal()
  return dialog
}
