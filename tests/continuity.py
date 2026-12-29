"""Local Playwright acceptance. Only synthetic study data and loopback URLs."""
import argparse
import json
import tempfile
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
from ui import accept_guide

parser=argparse.ArgumentParser()
parser.add_argument('url',nargs='?',default='http://127.0.0.1:4173/')
parser.add_argument('--shots',type=Path)
args=parser.parse_args()
root=Path(__file__).resolve().parents[1]
errors=[]
friday='2026-12-25T19:00:00+08:00'
monday='2026-12-28T08:00:00+08:00'
key='ain.study.1'


def page_for(browser,width,when,url=None,context=None):
    ctx=context or browser.new_context(viewport={'width':width,'height':900 if width>400 else 844 if width==390 else 680},
        has_touch=True,locale='zh-CN',timezone_id='Asia/Shanghai',service_workers='block')
    p=ctx.new_page()
    p.set_default_timeout(8000)
    p.on('pageerror',lambda e:errors.append(str(e)[:220]))
    p.on('console',lambda m:errors.append(m.text[:180]) if m.type=='error' else None)
    p.clock.set_fixed_time(when)
    p.goto(url or args.url,wait_until='networkidle')
    expect(p.locator('.c-hero')).to_be_visible()
    return p


def take(p,name):
    overflow=p.evaluate("""() => [document.documentElement,...document.querySelectorAll('dialog[open],.c-hero,.box,.c-plan-strip')]
        .filter(x=>x.clientWidth&&x.scrollWidth>x.clientWidth+1).map(e=>[e.className,e.scrollWidth,e.clientWidth])""")
    assert not overflow,(name,overflow)
    if args.shots:
        args.shots.mkdir(parents=True,exist_ok=True)
        p.wait_for_function("!document.querySelector('#toast').classList.contains('show')")
        p.wait_for_timeout(330)
        p.screenshot(path=args.shots/(name+'.jpg'),quality=90,full_page=p.viewport_size['width']>800)


def tap(p,command):
    p.locator('[data-do="'+command+'"]:visible').first.tap()
    if command=='start':
        accept_guide(p, touch=True)


def data(p):
    return p.evaluate('(key)=>JSON.parse(localStorage.getItem(key))',key)


def grade(p,n):
    if not p.locator('.grades').count():
        p.keyboard.press('Space')
    p.keyboard.press(str(n))
    expect(p.locator('.grades')).to_have_count(0)


def backup(p,name):
    with p.expect_download() as d:
        tap(p,'export')
    f=tmp/name
    d.value.save_as(f)
    assert 'fake-private-value' not in f.read_text()
    return f


def upload(p,path):
    p.set_input_files('#restore',path)
    expect(p.locator('#popup[open] .changes')).to_be_visible()


def confirm(p):
    tap(p,'confirm-import')
    expect(p.locator('#popup')).not_to_be_visible()


def local_book(p):
    tap(p,'library')
    expect(p.locator('main')).to_contain_text('换设备前建议导出备份')
    expect(p.locator('main')).to_contain_text('离线文件和网站的进度不会自动互通')
    expect(p.locator('main')).to_contain_text('材料不上传、不随备份导出')
    p.set_input_files('#personal',dict(name='本地材料.txt',mimeType='text/plain',buffer='本人本地练习材料'.encode()))
    expect(p.locator('#localFile pre')).to_have_text('本人本地练习材料')
    incoming=dict(name='training.csv',mimeType='text/csv',buffer='word,zh\ntideland,潮滩\nsustain,维持'.encode())
    before=data(p)
    p.set_input_files('#upload',incoming)
    expect(p.locator('.changes')).to_contain_text('新增 1 词')
    p.keyboard.press('Escape')
    assert data(p)==before
    p.set_input_files('#upload',incoming)
    expect(p.locator('.changes')).to_be_visible()
    confirm(p)
    assert len(data(p)['books'][0]['words'])==1
    tap(p,'home')


def journey(browser):
    p=page_for(browser,1440,friday)
    local_book(p)
    tap(p,'plan')
    p.select_option('[name=startScore]','6.5')
    p.fill('[name=examDate]','2027-01-24')
    p.fill('[name=dailyCap]','12')
    expect(p.locator('.sp-shortfall')).to_contain_text('2721')
    take(p,'goal')
    p.locator('[data-adjust=examDate]').click()
    assert p.locator('[name=examDate]').input_value()!='2027-01-24' and data(p)['plan'] is None
    p.fill('[name=examDate]','2027-01-24')
    p.click('.sp-save [type=submit]')
    assert data(p)['plan']['score']==8 and data(p)['plan']['startScore']==6.5
    tap(p,'goal');p.fill('#customGoal input','2');p.click('#customGoal button')
    tap(p,'start');tap(p,'flip');tap(p,'synonym:0');tap(p,'saveword:0')
    for n in [1,1,1,3,2]:
        grade(p,n)
    a=data(p)
    assert a['daily']['2026-12-25']['done'] and a['xp']==50
    assert a['cards']['scarce']['due']=='2026-12-25' and a['cards']['conserve']['due']=='2026-12-26'
    assert a['runs']['main']['i']==5 and a['errors']=={'scarce':1}
    original=p.locator('.flash h1').inner_text()
    p.go_back()
    expect(p.locator('.c-hero')).to_be_visible()
    take(p,'friday')
    p.reload(wait_until='networkidle');tap(p,'resume')
    expect(p.locator('.flash h1')).to_have_text(original)
    assert data(p)['history']==a['history']
    # The same profile at phone width after the weekend.
    p.set_viewport_size({'width':390,'height':844})
    p.clock.set_fixed_time(monday)
    p.reload(wait_until='networkidle')
    expect(p.locator('.c-streak-pill')).to_contain_text('连续 0 天')
    expect(p.locator('.c-queue-pills b')).to_have_text(['5','12','1'])
    take(p,'monday')
    tap(p,'spread')
    expect(p.locator('#spreadRows tbody td:last-child')).to_have_text(['2 词','2 词','1 词'])
    take(p,'spread')
    tap(p,'apply-spread')
    assert data(p)['cards']==a['cards']
    expect(p.locator('.c-queue-pills b')).to_have_text(['2','12','1'])
    tap(p,'short')
    expect(p.locator('.flash h1')).to_have_text('scarce')
    p.clock.set_fixed_time('2026-12-28T08:01:10+08:00')
    grade(p,1)
    expect(p.locator('.flash h1')).to_have_text('conserve')
    grade(p,3)
    expect(p.locator('#short-clock')).to_have_text('8:50')
    take(p,'short')
    p.locator('.shortRow button').tap()
    b=data(p)
    assert b['runs']['short']['ms']==530000 and b['runs']['main']==a['runs']['main']
    assert b['cards']['scarce']['due']=='2026-12-29' and b['cards']['conserve']['due']=='2026-12-28'
    assert b['errors']=={'conserve':1} and b['xp']==60
    tap(p,'weekly')
    expect(p.locator('dialog.insights')).to_contain_text('样本不足')
    take(p,'week')
    p.keyboard.press('Escape')
    p.evaluate("""() => {
        localStorage.setItem('ain.coach.draft1','sample draft')
        localStorage.setItem('ain.coach.privateTest','fake-private-value')
    }""")
    tap(p,'library');f=backup(p,'journey.json')
    assert '本人本地练习材料' not in f.read_text()
    assert json.loads(f.read_text())['version']==3
    p.context.close()

    # A new Chromium process and a distinct storage area, without a network.
    other=driver.chromium.launch(args=['--no-sandbox'])
    q=page_for(other,320,monday,(root/'preview.html').as_uri())
    q.context.set_offline(True)
    tap(q,'start');grade(q,1);tap(q,'library')
    q.evaluate("localStorage.setItem('ain.coach.draft1','previous text')")
    previous=data(q)
    upload(q,f)
    assert previous==data(q)
    take(q,'restore')
    tap(q,'close')
    assert previous==data(q)
    upload(q,f);confirm(q)
    assert data(q)==b
    assert q.evaluate("localStorage.getItem('ain.coach.draft1')")=='sample draft'
    tap(q,'undo');confirm(q)
    assert data(q)==previous and q.evaluate("localStorage.getItem('ain.coach.draft1')")=='previous text'
    upload(q,f);confirm(q)
    q.reload(wait_until='load')
    assert data(q)==b
    expect(q.locator('[data-do="resume"]')).to_contain_text('续刷 10 分钟')
    expect(q.locator('[data-do="short"]')).to_have_count(0)
    expect(q.locator('[data-do="resume:main"]')).to_be_visible()
    tap(q,'resume')
    expect(q.locator('#short-clock')).to_have_text('8:50')
    assert q.locator('.flash h1').inner_text()==b['runs']['short']['ids'][2]
    q.clock.set_fixed_time('2026-12-28T08:09:10+08:00')
    expect(q.locator('.c-hero')).to_be_visible()
    assert data(q)['runs']['short']['ms']==0
    tap(q,'resume:main')
    expect(q.locator('.flash h1')).to_have_text(original)
    other.close()
    print('PASS Friday to Monday, delayed slices, timed session and timeout, offline transfer, exact restore, undo')


def concurrency(browser):
    p=page_for(browser,390,friday)
    tap(p,'start');tap(p,'flip')
    q=page_for(browser,390,friday,context=p.context)
    tap(q,'resume')
    for item in [p,q]:
        expect(item.locator('.grade')).to_have_count(3)
    # Hold the origin's write lock while both pages submit the same card.
    p.evaluate("""() => { navigator.locks.request('ain.study.1',()=>new Promise(r=>window.release=r)) }""")
    p.wait_for_function('!!window.release')
    for item in [p,q]:
        item.keyboard.press('3')
    p.evaluate('window.release()')
    p.wait_for_function("JSON.parse(localStorage.getItem('ain.study.1')).history.length===1")
    expect(q.locator('.c-hero')).to_be_visible()
    assert data(q)['errors']=={'sustain':1}
    tap(q,'plan');q.fill('[name=examDate]','2027-03-10')
    grade(p,1)
    q.click('.sp-save [type=submit]')
    expect(q.locator('.sp-error')).not_to_be_empty()
    q.click('.sp-save [type=submit]')
    expect(q.locator('.sp-edit')).to_have_count(0)
    assert data(p)['xp']==10 and len(data(q)['history'])==2 and data(q)['errors']=={'sustain':1}
    q.reload(wait_until='load');tap(q,'resume')
    q.clock.set_fixed_time('2026-12-26T00:01:00+08:00')
    grade(q,1)
    s=data(q)
    assert s['xp']==20 and s['daily']['2026-12-26']['list']==['sustain']
    assert s['cards']['sustain']['due']=='2026-12-27'
    p.context.close()
    print('PASS simultaneous double submission, stale plan editor, midnight and real daily totals')


def failure(browser):
    p=page_for(browser,320,friday)
    tap(p,'start');grade(p,1)
    before=data(p)
    p.evaluate("""() => {
        const write=Storage.prototype.setItem
        Storage.prototype.setItem=function(k,v){
            if(window.blocked && k==='ain.study.1')throw new DOMException('test','QuotaExceededError')
            return write.call(this,k,v)
        }
        window.blocked=true
    }""")
    grade(p,3)
    expect(p.locator('#saveWarning')).to_contain_text('导出备份')
    assert data(p)==before
    take(p,'quota')
    f=backup(p,'unsaved.json')
    assert json.loads(f.read_text())['errors']=={'habitat':1}
    p.evaluate('window.blocked=false')
    tap(p,'retry-save')
    assert data(p)['errors']=={'habitat':1}
    tap(p,'library')
    p.evaluate("localStorage.setItem('ain.coach.draft1','keep');window.blocked=true")
    before=data(p)
    upload(p,tmp/'journey.json');tap(p,'confirm-import')
    expect(p.locator('.import-fail')).to_contain_text('原档已保留')
    assert data(p)==before and p.evaluate("localStorage.getItem('ain.coach.draft1')")=='keep'
    tap(p,'close');p.evaluate('window.blocked=false')
    invalid={**before,'history':[{'word':'invalid'}]}
    p.set_input_files('#restore',dict(name='invalid.json',mimeType='application/json',buffer=json.dumps(invalid).encode()))
    expect(p.locator('#toast')).to_contain_text('原档未修改')
    assert data(p)==before
    legacy={k:v for k,v in before.items() if k not in ['runs','lastRun','retests','history','spread']}
    legacy['version']=2
    f=tmp/'old.json'
    f.write_text(json.dumps(legacy))
    upload(p,f);confirm(p)
    assert data(p)['version']==3 and not data(p)['history'] and data(p)['cards']==before['cards']
    p.context.close()
    print('PASS quota, unsaved export, retry, atomic rollback, malformed file, v2 backup migration')


def resource_and_long_text(browser):
    p=page_for(browser,320,friday)
    p.evaluate("""() => {
        Object.defineProperty(window, 'speechSynthesis', {value:undefined, configurable:true})
        window.soundEvents=[]
        addEventListener('ainplay', e=>soundEvents.push(e.detail))
    }""")
    tap(p,'start');tap(p,'sound:US')
    p.wait_for_function('soundEvents.length===1')
    tap(p,'slow');grade(p,1)
    assert data(p)['xp']==10 and len(data(p)['history'])==1
    # A truncated resource still returns HTTP 200, so exercise the audio
    # decoder's error path rather than introducing a synthetic network error.
    p.route('**/voice-gb.mp3',lambda route:route.fulfill(status=200,content_type='audio/mpeg',body=b'incomplete'))
    tap(p,'sound:GB')
    expect(p.locator('#toast')).to_contain_text('英文语音')
    grade(p,2)
    assert data(p)['cards']['habitat']['rating']==2
    tap(p,'library')
    long_word='a'*68
    note='<button>文本</button>'+'释义'*250
    book=[{'word':long_word,'zh':note,'syn':['testing'],'example':'The term '+long_word+' appears in the text.'}]
    p.set_input_files('#upload',dict(name='demo.json',mimeType='application/json',buffer=json.dumps(book).encode()))
    expect(p.locator('.changes')).to_be_visible()
    confirm(p)
    tap(p,'book:0');tap(p,'flip')
    expect(p.locator('.flash h2')).to_have_text(note)
    assert p.locator('.flash h2 button').count()==0
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    p.reload(wait_until='networkidle');tap(p,'resume')
    expect(p.locator('.flash h2')).to_have_text(note)
    tap(p,'home');tap(p,'play:spell')
    p.fill('#spelling input','half')
    p.reload(wait_until='networkidle');tap(p,'resume')
    expect(p.locator('#spelling input')).to_have_value('half')
    p.keyboard.press('Enter')
    expect(p.locator('#result button')).to_be_visible()
    snapshot=data(p)
    p.reload(wait_until='networkidle');tap(p,'resume')
    expect(p.locator('#result button')).to_be_visible()
    assert data(p)['history']==snapshot['history']
    p.context.close()
    print('PASS interrupted and truncated audio, long escaped text, saved game input and graded state')


def denied_reads(browser):
    p=page_for(browser,390,friday)
    tap(p,'start')
    p.evaluate("""() => {
        window.read=Storage.prototype.getItem
        Storage.prototype.getItem=function(k){
            if(k==='ain.study.1')throw new DOMException('test','SecurityError')
            return window.read.call(this,k)
        }
    }""")
    grade(p,1)
    expect(p.locator('#saveWarning')).to_contain_text('保留在本页')
    p.evaluate("() => { Storage.prototype.getItem=window.read }")
    assert len(data(p)['history'])==0
    tap(p,'retry-save')
    assert data(p)['xp']==10 and len(data(p)['history'])==1
    p.context.close()
    print('PASS read denial blocks writeback until retry')



with tempfile.TemporaryDirectory() as folder,sync_playwright() as driver:
    tmp=Path(folder)
    browser=driver.chromium.launch(args=['--no-sandbox'])
    journey(browser)
    concurrency(browser)
    failure(browser)
    resource_and_long_text(browser)
    denied_reads(browser)
    browser.close()
    assert not errors,errors
    print('PASS no console errors or page exceptions')
