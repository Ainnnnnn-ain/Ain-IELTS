"""Run with Python + Playwright Chromium after npm start. No external API calls."""
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
from ui import accept_guide
import json, sys, tempfile
from datetime import date, timedelta
base = sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:4173/'
root=Path(__file__).resolve().parents[1]
errors=[]
def see(page):
    page.set_default_timeout(10000)
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text[:120]) if m.type=='error' else None)
    page.add_init_script("window.plays = [];window.addEventListener('ainplay',e=>plays.push(e.detail))")
    page.on('dialog',lambda d:d.accept())
def do(action):
    page.locator('[data-do="'+action+'"]:visible').first.click()
def ac(action):
    page.locator('[data-ac="'+action+'"]:visible').first.click()
def state():
    return page.evaluate("JSON.parse(localStorage.getItem('ain.study.1'))")
def width():
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(page.viewport_size,page.locator('main').inner_text()[:60])
def grade(n=1):
    page.keyboard.press('Space')
    page.keyboard.press(str(n))
    page.locator('.grade').first.wait_for(state='detached')
def shortcuts():
    page.clock.set_fixed_time('2026-12-28T09:00:00+08:00')
    page.goto(base,wait_until='networkidle')
    page.locator('.c-cta-row [data-do=start]').click()
    accept_guide(page)
    for key in ('Space','a','d'):
        page.keyboard.press('Space')
        expect(page.locator('.grade kbd')).to_have_text(['空格','A','D'])
        page.keyboard.press(key)
        expect(page.locator('.grade')).to_have_count(0)
    assert [(h['word'],h['rating']) for h in state()['history']]==[
        ('sustain',1),('habitat',2),('species',3)]
    do('grade-keys')
    keys=page.locator('#gradeKeys select')
    keys.first.select_option('a')
    page.locator('#gradeKeys button.btn').click()
    expect(page.locator('#gradeKeys [role=alert]')).to_have_text('三个快捷键不能重复')
    for index,key in enumerate('jkl'):
        keys.nth(index).select_option(key)
    page.locator('#gradeKeys button.btn').click()
    expect(page.locator('#popup')).to_be_hidden()
    page.clock.set_fixed_time('2026-12-29T09:00:00+08:00')
    page.reload(wait_until='networkidle')
    do('review')
    expect(page.locator('#popup')).to_be_hidden()
    for i,key in enumerate('jkl',1):
        page.keyboard.press('Space')
        expect(page.locator('.grade kbd')).to_have_text(['J','K','L'])
        page.keyboard.press(str(i))
        expect(page.locator('.grade')).to_have_count(3)
        page.keyboard.press(key)
        expect(page.locator('.grade')).to_have_count(0)
    saved=state()
    assert [h['rating'] for h in saved['history']]==[1,2,3,1,2,3]
    assert saved['daily']['2026-12-29']['newWords']==[]
    print('PASS default shortcuts, duplicate prevention and custom review keys across reload')

with sync_playwright() as p, tempfile.TemporaryDirectory() as tmp:
    browser=p.chromium.launch(args=['--no-sandbox'])
    page=browser.new_page()
    see(page)
    page.goto(base,wait_until='networkidle')
    print('shell',page.title())
    page.locator('.c-hero').wait_for()
    page.locator('.c-plan-strip').hover()
    expect(page.locator('#hoverCard:visible')).to_have_text('总词库 3080 词 · 已掌握 0 词 · 待复习 0 词 · 剩余未学 3080 词')
    do('plan')
    exam=(date.fromisoformat(page.locator('input[name=examDate]').get_attribute('min'))+timedelta(days=60)).isoformat()
    page.select_option('.sp-fields [name=score]','7.5')
    page.select_option('.sp-fields [name=stage]',index=1)
    page.fill('input[name=examDate]',exam)
    assert '52 词' in page.locator('.sp-suggest').inner_text()
    page.check('.sp-check input')
    page.click('.sp-save [type=submit]')
    assert state()['goal']==52 and state()['plan']['score']==7.5
    assert '60 天' in page.locator('.c-plan-badge').inner_text()
    do('goal')
    page.fill('#customGoal input','101')
    page.click('#customGoal button')
    assert state()['goal']==52
    page.fill('#customGoal input','73')
    page.click('#customGoal button')
    assert state()['goal']==73
    for n in [30,50,80,100,20]:
        do('goal');do('setgoal:'+str(n));assert state()['goal']==n
    do('map');do('classic')
    last=page.locator('#chapter option').count()-1
    page.select_option('#chapter',str(last));width()
    assert page.locator('[data-do="unit:119"]').count()==1
    do('mappage:0');do('unit:1')
    assert '解锁' in page.locator('#toast').inner_text()
    do('home')
    print('PASS countdown, plan, custom and preset goals, chapter navigation')
    do('start')
    accept_guide(page)
    assert page.locator('.flash h1').inner_text()=='sustain'
    for j,act in enumerate(['sound:GB','sound:US','slow']):
        do(act)
        page.wait_for_function('plays.length>'+str(j))
    assert page.evaluate('plays[2].rate')==.75
    page.keyboard.press('Space')
    assert page.locator('.dict a').count()==2
    do('sentence')
    page.wait_for_function('plays.length===4')
    assert page.locator('.grade').count()==3
    do('srs-help')
    accept_guide(page)
    do('synonym:0')
    assert '维持' in page.locator('.related').inner_text()
    do('saveword:0')
    assert state()['bookmarks']==['maintain']
    page.keyboard.press('3')
    page.locator('.grade').first.wait_for(state='detached')
    assert state()['errors']['sustain']==1
    grade(2)
    assert page.locator('.flash h1').inner_text()=='sustain'
    assert '本轮回炉' in page.locator('main').inner_text()
    grade()
    rest=[]
    for _ in range(45):
        if page.locator('.finish').count():break
        rest.append(page.locator('.flash h1').inner_text())
        grade()
    assert rest.index('habitat')>=10
    assert state()['cards']['habitat']['priority']==1
    assert '第 2 关已解锁' in page.locator('.finish').inner_text()
    assert state()['xp']==300 and not state()['errors']
    do('map');do('classic');do('unit:0')
    do('flip')
    assert page.locator('[data-do="rate:1"] b').inner_text()=='认识'
    card=state()['cards']['sustain']
    assert card['interval']==1 and date.fromisoformat(card['due'])-date.fromisoformat(card['last'])==timedelta(days=1)
    do('rate:3');do('home');do('classic');do('unit:1')
    assert '住宿与预订' in page.locator('main').inner_text()
    do('home');do('start')
    assert '到期与错词回顾' in page.locator('main').inner_text()
    assert page.locator('.flash h1').inner_text()=='sustain'
    do('home');do('errors');do('retry');grade()
    assert not state()['errors']
    do('library');do('saved')
    assert page.locator('.flash h1').inner_text()=='maintain'
    do('library');page.fill('#searchWord','sustain');do('result:0')
    do('synonym:0');do('jump:0')
    assert page.locator('.flash h1').inner_text()=='maintain'
    do('library');page.fill('#searchWord','biodiversity');do('result:0')
    assert page.locator('.flash h1').inner_text()=='biodiversity'
    before=page.evaluate('plays.length');do('sound:GB')
    page.wait_for_function('n=>plays.length>n',arg=before)
    print('PASS lock, audio, flip, retry, today, unlock permanence, SM-2')
    do('home')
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
        page.locator('#result button').wait_for()
        assert '错题本' in page.locator('#result').inner_text()
        do('next')
    assert len(state()['errors'])>=6
    do('games');do('play:listen')
    for j in range(6):
        do('option:0');do('next')
    assert '练习完成' in page.locator('main').inner_text()
    print('PASS listen, cloze, synonym match, Chinese match')
    do('library')
    for name,data in [('one.csv','word,zh\nlighthouse,灯塔'),('two.txt','tideland 潮滩'),('three.json','[{"word":"otter","zh":"水獭"}]')]:
        page.set_input_files('#upload',dict(name=name,mimeType='text/plain',buffer=data.encode()))
        do('confirm-import')
        page.locator('#popup').wait_for(state='hidden')
        page.locator('main .quickbtn').filter(has_text=name).first.wait_for()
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
    do('library');page.set_input_files('#restore',f);do('confirm-import')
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
        for action in ['home','start','flip','map','home','play:pair','games','library','speaking','writing','generate']:
            do(action);width()
        do('api');width();ac('close')
        do('home');do('plan');width()
        page.click('.sp-edit [aria-label="关闭计划"]')
        do('map');do('classic');page.select_option('#chapter','9');width()
    print('PASS theme + 11 viewports')
    do('home');do('goal');do('setgoal:100')
    page.reload(wait_until='networkidle')
    assert state()['plan']['examDate']==exam and state()['goal']==100
    page.evaluate("navigator.serviceWorker.ready.then(()=>true)")
    page.context.set_offline(True)
    page.reload(wait_until='networkidle');do('start');do('sound:GB')
    page.wait_for_function('plays.length>0')
    print('PASS offline reload and pronunciation')
    page.close()
    page=browser.new_page(timezone_id='Asia/Shanghai')
    see(page)
    shortcuts()
    page.close()
    page=browser.new_page(viewport={'width':360,'height':760})
    see(page)
    page.goto(base,wait_until='networkidle')
    do('plan')
    today=date.fromisoformat(page.locator('input[name=examDate]').get_attribute('min'))
    key=today.isoformat()
    past=(today-timedelta(days=1)).isoformat()
    future=(today+timedelta(days=1)).isoformat()
    original='sustain habitat species scarce conserve adapt erosion restore'.split()
    legacy={'version':1,'goal':8,'xp':130,'books':[],'errors':{},'wrongDays':{},
            'daily':{past:{'list':original,'done':True}},
            'cards':{w:dict(last=past,due=future,interval=2,reps=1,ease=2.5,rating=4) for w in original}}
    page.evaluate("(x)=>localStorage.setItem('ain.study.1',JSON.stringify(x))",legacy)
    page.reload(wait_until='networkidle')
    do('classic');do('unit:1')
    accept_guide(page)
    assert page.locator('.flash h1').inner_text()=='accommodation'
    grade()
    assert state()['unlocked']>=1 and state()['version']==3 and state()['xp']==140
    assert all(state()['cards'][w]['mastered'] for w in original)
    do('home');do('goal');do('setgoal:100')
    partial=state()
    names=['word'+chr(97+i//26)+chr(97+i%26) for i in range(98)]
    partial['books']=[{'name':'Daily','words':[dict(word=w,zh='练习') for w in names]}]
    partial['daily'][key]['list']+=names
    partial['daily'][key]['newWords']+=names
    partial['cards'].update({w:dict(partial['cards']['accommodation']) for w in names})
    partial['xp']+=980
    for i,w in enumerate(original[:2]):
        partial['cards'][w].update(due=key,priority=i,rating=i+1)
    page.evaluate("(x)=>localStorage.setItem('ain.study.1',JSON.stringify(x))",partial)
    page.reload(wait_until='networkidle')
    assert page.locator('.c-ring-num strong').inner_text()=='99'
    do('start')
    assert page.locator('.flash h1').inner_text()=='habitat'
    grade()
    assert page.locator('.flash h1').inner_text()=='sustain'
    assert state()['daily'][key]['done'] and state()['xp']==1150
    do('home');width()
    expect(page.get_by_role('progressbar',name='今日打卡进度')).to_have_attribute('aria-valuenow','100')
    assert page.locator('.c-ring-pct').inner_text()=='100%'
    assert page.locator('.c-ring-num strong').inner_text()=='100'
    assert '连续 2 天' in page.locator('.c-streak-pill').inner_text()
    print('PASS v1 progress, next-day priority, 100-word check-in, XP and streak')
    page.close()
    page=browser.new_page(viewport={'width':390,'height':840})
    see(page)
    page.context.set_offline(True)
    page.goto((root/'preview.html').as_uri(),wait_until='load')
    do('start')
    accept_guide(page)
    do('srs-help')
    accept_guide(page)
    do('sound:US')
    page.wait_for_function('plays.length>0')
    grade()
    assert state()['xp']==10
    do('speaking');ac('p3');width()
    do('library');page.fill('#searchWord','inspiration');do('result:0')
    assert page.locator('.flash h1').inner_text()=='inspiration'
    before=page.evaluate('plays.length');do('sound:US')
    page.wait_for_function('n=>plays.length>n',arg=before)
    print('PASS file-only offline preview, including last audio segment')
    browser.close()
    assert not errors,errors
    print('PASS no page or console errors')
