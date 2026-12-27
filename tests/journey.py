"""Exercise actual chapter controls. Use the bundled exam items as the answer key."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:4397/'

def click(a):
    p.locator('[data-j="'+a+'"]').first.click()

def nav(a):
    p.locator('[data-do="'+a+'"]').first.click()

def data():
    return p.evaluate("JSON.parse(localStorage.getItem('ain.study.1'))")

def shot(n):
    p.wait_for_timeout(350)
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    if len(sys.argv)>2:
        p.screenshot(path=Path(sys.argv[2])/(n+'.jpg'),quality=90)

def solve(good=True, rating=1, name=None):
    expect(p.locator('.j-quiz')).to_be_visible()
    item=p.evaluate("""async ()=>{
      const s=JSON.parse(localStorage.getItem('ain.study.1')),r=s.trail.run
      const {words}=await import('./words.js')
      const {stageQuestion}=await import('./stageQuestions.js')
      const w=words.find(w=>w.word.toLowerCase()===r.ids[r.i])
      return stageQuestion(Math.ceil(r.chapter/5),w,r.positions?.[r.i]??r.i,words)
    }""")
    if name in ('s2','s3'):
        expect(p.locator('.j-origin')).to_contain_text('[语料 syn-')
    if name:shot(name)
    if item['options']:
        choices=p.locator('.j-quiz .answer')
        labels=choices.all_text_contents()
        if good: index=labels.index(item['answer'])
        else:index=next(i for i,label in enumerate(labels) if label!=item['answer'])
        choices.nth(index).click()
    else:
        p.fill('#j-form input',item['answer'] if good else 'zzzz')
        p.keyboard.press('Enter')
    expect(p.locator('.j-feedback '+('.good' if good else '.oops'))).to_be_visible()
    if name in ('s2','s3'):
        expect(p.locator('.j-feedback .context')).to_contain_text('近义表达')
        if name=='s3':
            expect(p.locator('.j-feedback .context')).to_contain_text('take in')
            shot('evidence')
    if name=='s1' and not good:
        expect(p.locator('mark').first).to_be_visible()
        shot('marked')
    p.keyboard.press(str(rating if good else 3))
    expect(p.locator('.j-feedback')).to_have_count(0)
    return item['kind']

with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--no-sandbox'])
    p=b.new_page(viewport={'width':1360,'height':930},service_workers='block')
    p.set_default_timeout(6000)
    p.emulate_media(reduced_motion='reduce')
    p.on('dialog',lambda d:d.accept())
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)[:120]))
    p.on('console',lambda m:errors.append(m.text[:120]) if m.type=='error' else None)
    p.goto(base)
    nav('map')
    expect(p.locator('.j-chapter')).to_have_count(5)
    expect(p.locator('[data-j="level:1-2"]')).to_be_disabled()
    p.select_option('[name=quantity]','15')
    p.select_option('[name=accent]','US')
    shot('path')
    click('level:1-1')
    first=solve(True,2)
    p.fill('#j-form input','abc')
    p.reload()
    nav('challenge')
    expect(p.locator('#j-form input')).to_have_value('abc')
    second=solve(False,3,'s1')
    assert first!=second
    for i in range(13):solve(i>=5)
    expect(p.locator('.finish')).to_contain_text('再练一次')
    assert len(data()['trail']['results']['1-1']['misses'])==6
    click('retry')
    assert data()['trail']['run']['positions']==[1,2,3,4,5,6]
    expect(p.locator('#j-form input')).to_be_visible()
    p.reload()
    nav('challenge')
    assert solve()==second
    for i in range(5):solve()
    assert data()['trail']['results']['1-1']['attempts']==1
    expect(p.locator('.finish')).to_contain_text('挑战通过')
    click('path')
    for level in range(2,6):
        click('level:1-'+str(level))
        state=data()
        ids=state['trail']['run']['ids']
        if level==5:
            assert any(w not in state['cards'] for w in ids)
            assert any(state['cards'].get(w,{}).get('rating')==2 for w in ids)
        for _ in ids:solve()
        expect(p.locator('.finish')).to_contain_text('挑战通过')
        click('path')
    assert list(data()['calendar']['awards'])==['1']
    expect(p.locator('[data-j="level:2-1"]')).to_be_enabled()
    before=data()
    expect(p.locator('.j-chapter').first).to_contain_text('未学')
    click('supplement:1')
    extra=data()['trail']['run']
    assert extra['kind']=='supplement' and len(extra['ids'])==15
    assert not set(extra['ids']).intersection(before['cards'])
    for _ in extra['ids']:solve()
    expect(p.locator('.finish')).to_contain_text('补练完成')
    assert data()['trail']['results']==before['trail']['results']
    click('supplement:1')
    assert not set(data()['trail']['run']['ids']).intersection(extra['ids'])
    click('path')
    print('PASS first four levels, wrong-only retry, chapter Boss, award and optional batches')
    click('placement')
    for _ in range(15):solve()
    assert data()['trail']['skipped']
    click('path')
    expect(p.locator('[data-j="level:6-1"]')).to_be_enabled()
    click('free')
    p.set_viewport_size({'width':390,'height':844})
    nav('theme')
    for stage,chapter in [(2,6),(3,11),(4,16)]:
        click('stage:'+str(stage))
        click('level:'+str(chapter)+'-1')
        a=solve(True,1,'s'+str(stage))
        c=solve()
        assert a!=c
        print('PASS stage',stage,a,c)
        click('path')
    assert len(data()['trail']['results'])==5
    # An official sample sentence in the evidence panel must not replace a rewrite prompt.
    p.evaluate('''()=>{
      const s=JSON.parse(localStorage.getItem('ain.study.1'))
      Object.assign(s.trail.run,{ids:['adapt','wealthy'],i:1,total:2,misses:[],answer:null,typed:''})
      localStorage.setItem('ain.study.1',JSON.stringify(s))
    }''')
    p.reload()
    nav('challenge')
    task=p.locator('.j-quiz .quiz > h2')
    original=task.inner_text()
    p.fill('#j-form input','wealthy')
    p.keyboard.press('Enter')
    expect(p.locator('.j-feedback .good')).to_be_visible()
    expect(task).to_have_text(original)
    click('path')
    p.locator('[name=timed]').check()
    p.clock.set_fixed_time('2026-12-28T10:00:00+08:00')
    click('level:16-1')
    p.clock.set_fixed_time('2026-12-28T10:00:31+08:00')
    expect(p.locator('.j-feedback')).to_contain_text('时间到')
    nav('home')
    p.reload()
    nav('challenge')
    expect(p.locator('.j-feedback')).to_contain_text('时间到')
    assert not errors,errors
    b.close()
    print('PASS placement, free review, countdown expiry, refresh and console')
