import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {reminderCalendar, reminderDue} from '../reminders.js'

test('local reminders skip completed days, prior deliveries and disabled schedules',()=>{
  const config={enabled:true,time:'21:00',last:'2026-12-26'}
  const now=new Date(2026,11,27,21)
  assert.equal(reminderDue(config,new Date(2026,11,27,20,59,59),false),false)
  assert.equal(reminderDue(config,now,false),true)
  assert.equal(reminderDue(config,now,true),false)
  assert.equal(reminderDue({...config,last:'2026-12-27'},now,false),false)
  assert.equal(reminderDue({...config,enabled:false},now,false),false)
  assert.equal(reminderDue({...config,time:'00:00'},new Date(2027,0,1),false),true)
})

test('ICS uses floating wall time and an explicit daily display alarm, with CRLF lines',()=>{
  const now=new Date(2026,11,31,20,59)
  const text=reminderCalendar('21:00',now)
  const lines=text.split('\r\n')
  assert.equal(lines[0],'BEGIN:VCALENDAR')
  assert.equal(lines.at(-2),'END:VCALENDAR')
  assert.equal(lines.at(-1),'')
  assert.ok(lines.every(line=>Buffer.byteLength(line)<=75 && !/[\r\n]/.test(line)))
  assert.match(text,/DTSTAMP:\d{8}T\d{6}Z\r\n/)
  for(const line of ['DTSTART:20261231T210000','DURATION:PT10M','RRULE:FREQ=DAILY',
    'BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT0S','END:VALARM']) assert.ok(lines.includes(line))
  assert.match(reminderCalendar('20:58',now),/DTSTART:20270101T205800/)
  assert.match(reminderCalendar('00:00',new Date(2028,1,28,15)),/DTSTART:20280229T000000/)
})

test('invalid values cannot alter a calendar or trigger the reminder',()=>{
  for(const time of ['24:00','1:00','23:60','12:30:00','12:30\r\nATTACH:bad',null,0]){
    assert.throws(()=>reminderCalendar(time))
    assert.equal(reminderDue({time,enabled:true},new Date(),false),false)
  }
})

test('worker serializes duplicate tab messages and acknowledges only successful delivery',async()=>{
  const scope='https://local.test/ain/', events={}, shown=[], replies=[]
  const self={
    addEventListener:(type,fn)=>{events[type]=fn},
    registration:{
      scope,
      getNotifications:async({tag})=>shown.filter(n=>n.tag===tag),
      showNotification:async(title,options)=>shown.push(options)
    }
  }
  runInNewContext(readFileSync(new URL('../sw.js',import.meta.url),'utf8'),{self})
  const deliver=(day,url=scope)=>{
    let done
    events.message({source:{url},data:{type:'ain-daily-reminder',day},
      ports:[{postMessage:ok=>replies.push(ok)}],waitUntil:task=>{done=task}})
    return done
  }
  assert.equal(deliver('invalid'),undefined)
  assert.equal(deliver('2026-12-27','https://other.test/'),undefined)
  await Promise.all([deliver('2026-12-27'),deliver('2026-12-27')])
  assert.equal(shown.length,1)
  assert.deepEqual(replies,[true,true])
  await deliver('2026-12-28')
  assert.equal(shown.length,2)
  self.registration.showNotification=async()=>{throw Error('denied')}
  await deliver('2026-12-29')
  assert.equal(replies.at(-1),false)
  let focused=false,closed=false,done
  self.clients={matchAll:async()=>[{url:scope+'index.html',focus:()=>{focused=true}}]}
  events.notificationclick({notification:{tag:shown[0].tag,close:()=>{closed=true}},waitUntil:p=>{done=p}})
  await done
  assert.ok(focused && closed)
})
