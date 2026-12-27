"""Offline dialog harness. Notifications and worker messages stay inside a temporary browser profile."""
from datetime import datetime, timezone
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
HTML = """<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<link rel="stylesheet" href="style.css"><link rel="stylesheet" href="plan.css">
<button id="open">设置</button>
<script type="module">
import {bootReminder,openReminder} from './reminders.js'
window.sent=[]
window.requestCount=0
window.done=false
Object.defineProperty(window,'Notification',{value:{
  permission:'default',
  async requestPermission(){ window.requestCount++; return this.permission='granted' }
}})
const worker={postMessage(data,[port]){sent.push(data);port.postMessage(true)}}
Object.defineProperty(navigator,'serviceWorker',{value:{
  async getRegistration(){ return {active:worker} }
}})
document.getElementById('open').onclick=openReminder
bootReminder(()=>window.done)
</script>"""


def route(req):
    asset = req.request.url.rsplit('/', 1)[-1]
    if asset in {'reminders.js', 'style.css', 'plan.css'}:
        req.fulfill(path=ROOT / asset)
    elif not asset:
        req.fulfill(content_type='text/html', body=HTML)
    else:
        req.abort()


with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--no-sandbox'])
    page = browser.new_page(viewport={'width': 320, 'height': 568}, timezone_id='Asia/Shanghai')
    page.set_default_timeout(4000)
    page.route('**/*', route)
    page.clock.install(time=datetime(2026, 12, 27, 12, 59, tzinfo=timezone.utc))
    page.goto('https://device.test/')
    page.click('#open')
    dialog = page.locator('#ain-reminder[open]')
    assert dialog.evaluate('d=>d.scrollWidth<=d.clientWidth')
    field = dialog.locator('[name=time]')
    expect(field).to_have_value('21:00')
    field.fill('21:01')
    assert page.evaluate('requestCount') == 0
    dialog.locator('[name=enabled]').check()
    dialog.locator('[type=submit]').click()
    expect(dialog.locator('[role=status]')).to_contain_text('已开启')
    assert page.evaluate('requestCount') == 1
    page.keyboard.press('Escape')
    page.clock.fast_forward(90000)
    assert page.evaluate('sent') == []
    page.clock.fast_forward(60000)
    page.wait_for_function("JSON.parse(localStorage.getItem('ain.reminder.1')).last==='2026-12-27'")
    page.clock.fast_forward(120000)
    assert page.evaluate('sent') == [{'type': 'ain-daily-reminder', 'day': '2026-12-27'}]
    page.evaluate('window.done=true')
    page.clock.fast_forward(86400000)
    assert page.evaluate('sent.length') == 1
    page.evaluate("Notification.permission='denied'")
    page.click('#open')
    expect(dialog.locator('[name=enabled]')).to_be_disabled()
    expect(field).to_have_value('21:01')
    with page.expect_download() as pending:
        dialog.locator('[data-calendar]').click()
    data = pending.value.path().read_bytes()
    assert b'DTSTART:20261229T210100\r\n' in data
    assert b'RRULE:FREQ=DAILY\r\n' in data and b'BEGIN:VALARM\r\n' in data
    assert page.evaluate("Object.keys(localStorage)") == ['ain.reminder.1']
    assert page.evaluate('requestCount') == 1
    print('PASS 320px settings, simulated opt-in, timed delivery, deduplication, done, denied, ICS download')
    browser.close()
