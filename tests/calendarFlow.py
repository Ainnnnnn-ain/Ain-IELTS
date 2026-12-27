"""Goal and calendar walkthrough, local synthetic dates only."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright, expect

url=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:4397/'
def tap(action):
    p.locator('[data-do="'+action+'"]').first.click()

def take(name):
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    if len(sys.argv)>2:
        p.wait_for_timeout(430)
        p.screenshot(path=Path(sys.argv[2])/(name+'.jpg'),quality=90)

with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--no-sandbox'])
    p=b.new_page(viewport={'width':1360,'height':940},timezone_id='Asia/Shanghai',service_workers='block')
    p.set_default_timeout(5500)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text[:100]) if m.type=='error' else None)
    p.clock.set_fixed_time('2026-12-28T10:00:00+08:00')
    p.goto(url)
    p.evaluate("""async ()=>{
      const {initial,learn}=await import('./study.js'), {words}=await import('./words.js')
      const s=initial()
      delete s.calendar
      s.goal=2
      for(const w of words.slice(0,5))learn(s,w,1,'read',new Date('2026-12-25T10:00:00+08:00'))
      localStorage.setItem('ain.study.1',JSON.stringify(s))
    }""")
    p.reload()
    tap('plan')
    p.select_option('[name=score]','7.5')
    p.select_option('[name=reading]','8.0')
    p.select_option('[name=minutes]','15')
    p.select_option('[name=pace]','standard')
    p.fill('[name=examDate]','2027-02-01')
    take('goals')
    p.click('.sp-save [type=submit]')
    tap('reflow')
    p.reload()
    expect(p.locator('.numbers b').first).to_have_text('2')
    assert p.evaluate("""()=>{let s=JSON.parse(localStorage.getItem('ain.study.1'))
    return s.spread.days===3&&s.plan.dailyCap===29&&s.plan.targets.reading===8&&s.plan.minutes===15}""")
    tap('profile')
    tap('guard:2026-12-26')
    tap('guard:2026-12-27')
    expect(p.locator('.title p')).to_contain_text('连续打卡 3 天')
    expect(p.locator('.guarded')).to_have_count(2)
    p.locator('.heat-1').first.click()
    expect(p.locator('#heat-label')).to_contain_text('5 词')
    take('heat')
    p.set_viewport_size({'width':320,'height':700})
    tap('reminder')
    expect(p.locator('#ain-reminder')).to_be_visible()
    with p.expect_download() as dl:
        p.locator('[data-calendar]').click()
    assert b'RRULE:FREQ=DAILY' in dl.value.path().read_bytes()
    take('notice')
    assert not errors,errors
    b.close()
    print('PASS legacy v3, 2 missed days, reflow, two shields, real heatmap, ICS download')
