"""Run with Python + Playwright Chromium after npm start. No external API calls."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json, sys, tempfile
base = sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:4173/'
root=Path(__file__).resolve().parents[1]
errors=[]
def see(page):
    page.set_default_timeout(4000)
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text[:120]) if m.type=='error' else None)
    page.add_init_script("window.plays = [];window.addEventListener('ainplay',e=>plays.push(e.detail))")
    page.on('dialog',lambda d:d.accept())
def do(action):
    page.locator('[data-do="'+action+'"]').first.click()
def ac(action):
    page.locator('[data-ac="'+action+'"]').first.click()
def state():
    return page.evaluate("JSON.parse(localStorage.getItem('ain.study.1'))")
def width():
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(page.viewport_size,page.locator('main').inner_text()[:60])
def grade(n=3):
    page.keyboard.press('Space')
    page.keyboard.press(str(n))
with sync_playwright() as p, tempfile.TemporaryDirectory() as tmp:
    browser=p.chromium.launch(args=['--no-sandbox'])
    page=browser.new_page()
    see(page)
    page.goto(base,wait_until='networkidle')
    print('shell',page.title())
    page.locator('.hero').wait_for()
    do('unit:1')
    assert '解锁' in page.locator('#toast').inner_text()
    do('start')
    assert page.locator('.flash h1').inner_text()=='sustain'
    for j,act in enumerate(['sound:GB','sound:US','slow']):
        do(act)
        page.wait_for_function('plays.length>'+str(j))
    assert page.evaluate('plays[2].rate')==.75
    page.keyboard.press('Space')
    assert page.locator('.dict a').count()==2
    do('sentence')
    page.wait_for_function('plays.length===4')
    do('rate:1')
    assert state()['errors']['sustain']==1
    for _ in range(7):grade()
    assert '错词回炉' in page.locator('main').inner_text()
    grade()
    assert '第 2 关已解锁' in page.locator('.finish').inner_text()
    assert state()['xp']==130 and not state()['errors']
    do('map');do('unit:0')
    do('flip')
    assert '1 天后' in page.locator('[data-do="rate:3"]').inner_text()
    do('rate:1');do('home');do('unit:1')
    assert '住宿与预订' in page.locator('main').inner_text()
    do('home');do('errors');do('retry');grade()
    assert not state()['errors']
    print('PASS lock, audio, flip, retry, today, unlock permanence, SM-2')
    do('games')
    for kind in ['pair','syn']:
        do('play:'+kind)
        do('a:0');do('b:1')
        for j in range(4):
            do('a:'+str(j));do('b:'+str(j))
        assert '3 / 4' in page.locator('.finish').inner_text()
        do('games')
    do('play:spell')
    for j in range(6):
        page.locator('#spelling input').fill('wrong')
        page.keyboard.press('Enter')
        assert '错题本' in page.locator('#result').inner_text()
        do('next')
    assert len(state()['errors'])>=6
    do('games');do('play:listen')
    for j in range(6):
        do('option:0');do('next')
    assert '练习完成' in page.locator('main').inner_text()
    print('PASS listen, cloze, synonym match, Chinese match')
    do('library')
    for name,data in [('one.csv','word,zh\nlighthouse,灯塔'),('two.txt','coast 海岸'),('three.json','[{"word":"otter","zh":"水獭"}]')]:
        page.set_input_files('#upload',dict(name=name,mimeType='text/plain',buffer=data.encode()))
        page.get_by_text(name,exact=False).first.wait_for()
    assert len(state()['books'])==3
    do('book:0');assert page.locator('.flash h1').inner_text()=='lighthouse'
    grade();do('library')
    page.evaluate("localStorage.setItem('ain.coach.draft1','Example draft')")
    page.evaluate("localStorage.setItem('ain.coach.privateTest','exclude-this-field')")
    with page.expect_download() as saved:do('export')
    f=Path(tmp)/'backup.json'
    saved.value.save_as(f)
    assert 'exclude-this-field' not in f.read_text()
    assert 'Example draft' in f.read_text()
    page.evaluate("localStorage.removeItem('ain.coach.draft1')")
    old=state()
    page.evaluate("localStorage.removeItem('ain.study.1')")
    page.reload(wait_until='networkidle')
    do('library');page.set_input_files('#restore',f)
    page.locator('[data-do="book:2"]').wait_for()
    assert old==state()
    assert page.evaluate("localStorage.getItem('ain.coach.draft1')")== 'Example draft'
    print('PASS 3 formats, import, study, export, restore, credential exclusion')
    do('speaking');ac('p2');ac('timer')
    page.locator('#coach textarea').fill('I enjoy walking in the hills because the air is clean.')
    ac('next')
    page.locator('#coach textarea').fill('For example, yesterday I went out with my sister.')
    ac('review')
    page.locator('.ac-pill').wait_for()
    assert '示例' in page.locator('.ac-pill').inner_text()
    do('writing')
    for n in ['t1','t2']:
        ac(n);ac('example');ac('submit')
        page.locator('.ac-results').wait_for()
        before=page.locator('[name=draft]').input_value()
        page.locator('[data-ac^=apply]').first.click()
        assert before!=page.locator('[name=draft]').input_value()
    do('generate')
    assert 'sustain' in page.locator('.ac-chips').inner_text()
    ac('make')
    page.locator('.ac-passage summary').first.click()
    assert page.locator('.ac-passage mark').count()>0
    print('PASS Part 2 follow-up, demonstration review, Task 1&2 in-place edits, daily mistakes')
    do('theme');page.reload(wait_until='networkidle')
    assert page.locator('html').get_attribute('data-theme')=='dark'
    for w in [320,360,390,430,600,768,841,960,1024,1280,1440]:
        page.set_viewport_size({'width':w,'height':810})
        for action in ['home','start','flip','map','games','play:pair','library','speaking','writing','generate']:
            do(action);width()
        do('api');width();ac('close')
    print('PASS theme + 11 viewports')
    page.evaluate("navigator.serviceWorker.ready.then(()=>true)")
    page.context.set_offline(True)
    page.reload(wait_until='networkidle');do('start');do('sound:GB')
    page.wait_for_function('plays.length>0')
    print('PASS offline reload and pronunciation')
    page.close()
    page=browser.new_page(viewport={'width':390,'height':840})
    see(page)
    page.context.set_offline(True)
    page.goto((root/'preview.html').as_uri(),wait_until='load')
    do('start');do('sound:US')
    page.wait_for_function('plays.length>0')
    grade()
    assert state()['xp']==10
    do('speaking');ac('p3');width()
    print('PASS file-only offline preview')
    browser.close()
    assert not errors,errors
    print('PASS no page or console errors')
