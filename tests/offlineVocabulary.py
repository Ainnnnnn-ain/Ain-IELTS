from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from ui import accept_guide
import re,sys
root=Path(__file__).resolve().parents[1]
out=Path(sys.argv[2]) if len(sys.argv)==3 and sys.argv[1]=='--shots' else None
if out:out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--no-sandbox'])
    p=b.new_page(viewport={'width':390,'height':1120},reduced_motion='reduce',timezone_id='Asia/Shanghai')
    p.set_default_timeout(6000)
    p.context.set_offline(True)
    errors=[]
    p.on('pageerror',lambda ex:errors.append(str(ex)[:160]))
    p.on('console',lambda m:errors.append(m.text[:150]) if m.type=='error' else None)
    p.on('request',lambda req:errors.append(req.url[:120]) if req.url.startswith('http') else None)
    p.goto((root/'preview.html').as_uri())
    def click(action,kind='do'):p.locator(f'[data-{kind}="{action}"]').first.click()
    def snap(name):
        p.wait_for_timeout(250)
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        if out:p.screenshot(path=out/(name+'.jpg'),quality=93)
    click('start')
    accept_guide(p)
    click('flip');snap('card')
    click('map');click('free','j');click('stage:3','j')
    p.set_viewport_size({'width':1360,'height':920})
    p.evaluate('scrollTo(0,0)')
    snap('extra')
    click('level:12-3','j')
    p.get_by_role('button',name='vocational',exact=True).click()
    expect(p.locator('.j-feedback .good')).to_be_visible()
    p.keyboard.press('1')
    expect(p.locator('.j-origin')).to_contain_text('p.34')
    p.set_viewport_size({'width':390,'height':1020})
    choices=p.locator('.j-quiz .answer')
    labels=choices.all_text_contents()
    prompt=p.locator('.j-quiz .quiz > h2').inner_text()
    index=next(i for i,label in enumerate(labels)
               if re.sub('_+',label,prompt).lower().strip()=='provide evidence of')
    choices.nth(index).click()
    expect(p.locator('.j-feedback .good')).to_be_visible()
    expect(p.locator('.j-feedback')).to_contain_text('fossil evidence')
    expect(p.locator('.j-feedback')).to_contain_text('a piece of evidence')
    expect(p.locator('.j-evidence a').first).to_have_attribute('href','https://ielts.org/cdn/Sample-tests/ielts-academic-reading-sample-tasks-2023.pdf#page=34')
    snap('sample')
    p.keyboard.press('1')
    expect(p.locator('.j-feedback')).to_have_count(0)
    click('path','j')
    # Starting a different exercise must protect an unfinished challenge.
    dialogs=[]
    def confirm(dialog):
        dialogs.append(dialog.message)
        if len(dialogs)==1:dialog.dismiss()
        else:dialog.accept()
    p.on('dialog',confirm)
    click('supplement:12','j')
    assert len(dialogs)==1 and '替换上一轮位置' in dialogs[0]
    assert p.evaluate("JSON.parse(localStorage.getItem('ain.study.1')).trail.run.i")==2
    click('supplement:12','j')
    assert len(dialogs)==2
    expect(p.locator('.j-quiz')).to_contain_text('补练未学词')
    p.reload()
    click('challenge')
    expect(p.locator('.j-quiz')).to_contain_text('补练未学词')
    assert not errors,errors
    print('PASS standalone, third-stage official evidence, extra batch, reload, zero HTTP and console errors')
    b.close()
