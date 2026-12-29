"""Follow one synthetic profile from the local website into a fresh offline file."""
from pathlib import Path
import json,sys
from playwright.sync_api import sync_playwright,expect
from ui import accept_guide

url=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:4397/'
root=Path(__file__).resolve().parents[1]
errors=[]

def setup(browser,source):
    page=browser.new_page(viewport={'width':1440,'height':955},timezone_id='Asia/Shanghai',reduced_motion='reduce')
    page.on('pageerror',lambda e:errors.append(str(e)[:160]))
    page.on('console',lambda m:errors.append(m.text[:120]) if m.type=='error' else None)
    page.set_default_timeout(6500)
    page.clock.set_fixed_time('2026-12-27T11:00:00+08:00')
    if source.startswith('file:'):page.context.set_offline(True)
    page.goto(source,wait_until='networkidle')
    return page

def click(key,kind='do'):
    p.locator(f'[data-{kind}="{key}"]').first.click()

def snap(name):
    if len(sys.argv)<3:return
    p.wait_for_timeout(340)
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    p.screenshot(path=Path(sys.argv[2])/(name+'.jpg'),quality=91)

def data():
    return p.evaluate("JSON.parse(localStorage.getItem('ain.study.1'))")

with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--no-sandbox'])
    p=setup(b,url)
    snap('home')
    click('plan')
    p.select_option('[name=score]','8.0')
    p.select_option('[name=speaking]','7.5')
    p.select_option('[name=minutes]','30')
    p.select_option('[name=pace]','easy')
    p.fill('[name=examDate]','2027-06-01')
    p.click('.sp-save [type=submit]')
    click('goal')
    p.fill('#customGoal input','1')
    p.click('#customGoal button')
    click('start')
    accept_guide(p)
    click('flip')
    click('rate:1')
    expect(p.locator('.grades')).to_have_count(0)
    assert data()['daily']['2026-12-27']['done']
    click('map')
    p.select_option('[name=quantity]','15')
    click('level:1-1','j')
    expected=p.evaluate("""async()=>{
      const {words}=await import('./words.js')
      const state=JSON.parse(localStorage.getItem('ain.study.1'))
      return words.find(w=>w.word.toLowerCase()===state.trail.run.ids[0]).zh
    }""")
    p.get_by_text(expected,exact=True).first.click()
    expect(p.locator('.j-feedback .good')).to_be_visible()
    p.keyboard.press('1')
    p.fill('#j-form input','hal')
    click('speaking')
    click('writing')
    click('t2','ac')
    click('example','ac')
    click('submit','ac')
    expect(p.locator('.ac-checks input')).to_have_count(4)
    expect(p.locator('.ac-evidence')).to_contain_text('bd-writing_task2-lr-8')
    before=data()
    assert len(before['history'])==2 and before['trail']['run']['i']==1 and before['xp']==40
    p.locator('.ac-evidence').evaluate("el=>el.scrollIntoView()")
    snap('review')
    click('library')
    with p.expect_download() as event:click('export')
    file=event.value.path()
    backup=json.loads(file.read_text())
    assert backup['writing']['draft2']
    assert 'user_weakness_index' not in backup
    p.context.close()
    q=setup(b,(root/'preview.html').as_uri())
    p=q
    p.set_viewport_size({'width':390,'height':844})
    click('library')
    p.set_input_files('#restore',dict(name='progress.json',mimeType='application/json',buffer=json.dumps(backup).encode()))
    click('confirm-import')
    expect(p.locator('#popup')).not_to_be_visible()
    p.reload()
    expect(p.locator('.c-hero')).to_be_visible()
    assert data()==before
    assert p.evaluate("localStorage.getItem('ain.coach.draft2')")==backup['writing']['draft2']
    click('theme')
    snap('after')
    click('challenge')
    expect(p.locator('#j-form input')).to_have_value('hal')
    assert data()['trail']['run']['i']==1
    click('home')
    click('resume')
    accept_guide(p)
    expect(p.locator('.flash h1')).to_have_text('habitat')
    assert len(data()['history'])==2
    b.close()
    assert not errors,errors
    print('PASS plan, check-in, stage answers, grounded writing, v3 transfer and both session checkpoints')
