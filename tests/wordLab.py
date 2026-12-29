"""Exercise live UI, local HTML and intercepted provider responses. No credentials or microphone.
Run with python3 tests/wordLab.py http://127.0.0.1:4173/ [screenshots]
"""
from pathlib import Path
import json
import sys
from playwright.sync_api import sync_playwright, expect
from ui import accept_guide

root=Path(__file__).resolve().parents[1]
base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:4173/'
out=Path(sys.argv[2]) if len(sys.argv)>2 else None
terms='sustain habitat impact restore'.split()
errors,posts,unknown=[],[],[]
token='synthetic-lab-test-value'
mode='reading'
story={
    'title':'A wetland returns',
    'text':('Residents wanted to restore an abandoned wetland near the school. They planted reeds to provide a habitat '
            'for insects and recorded how often birds came to feed. The impact was difficult to measure at first. '
            'A change in the weather brought birds to the entire valley. The school decided to sustain the work for '
            'another year. Students will now visit two fields each week at the same time of day, so they can compare '
            'the number of insects in each location.'),
    'questions':[{'q':q,'a':a} for q,a in [
        ('Where was the wetland?','Near the school.'),
        ('What else could have attracted birds?','The weather.'),
        ('How often will students visit the fields?','Once a week.')]]
}
speaking={'title':'An outdoor project','text':'A local group wants to restore a habitat and sustain interest in the impact of its work.',
    'questions':[{'q':q,'a':a} for q,a in [
        ('Part 1. Do you visit parks?','Yes, I visit a park to see the birds in their natural habitat.'),
        ('Part 2. Describe a time you helped restore a park.','We planted reeds to restore a pond near our school.'),
        ('Part 3. How can a town measure the impact of a park?','A town could count visitors over time to see whether it can sustain interest.')]]}


def send(route):
    req=route.request
    headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,content-type',
             'Access-Control-Allow-Methods':'POST, OPTIONS'}
    if req.url not in ('https://api.openai.com/v1/chat/completions','https://api.deepseek.com/chat/completions'):
        unknown.append(req.url)
        route.abort()
        return
    if req.method=='OPTIONS':
        route.fulfill(status=204,headers=headers)
        return
    posts.append(req.url)
    body=req.post_data_json
    assert req.method=='POST' and req.headers['authorization']=='Bearer '+token
    assert body['model']==('deepseek-flash' if 'deepseek' in req.url else 'gpt-4o-mini')
    assert token not in req.post_data and 'draft-not-for-generation' not in req.post_data
    assert json.loads(body['messages'][1]['content'])=={'terms':terms}
    if mode=='bad':
        result=dict(story,text=story['text'].replace('restore','restored'))
    elif mode=='unsafe':
        result=dict(story,title='<img onerror=alert(1) src=x>')
    elif mode=='leak':
        result=dict(story,title=token)
    else:
        result=speaking if mode=='speaking' else story
    route.fulfill(json={'choices':[{'message':{'content':json.dumps(result)}}]},headers=headers)


def tap(action):
    page.locator('[data-do="'+action+'"]:visible').first.click()


def ac(action):
    page.locator('[data-ac="'+action+'"]:visible').first.click()


def select(kind):
    tap('errors')
    # Clear hover on the old queue before interacting with the new view.
    page.mouse.move(1, 1)
    tap('daily-errors')
    page.locator('[data-lab="'+kind+'"]').click()
    expect(page.locator('.ac-passage .ac-question')).to_be_visible()
    expect(page.locator('.ac-passage summary')).to_have_count(3)


def snap(name):
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),name
    if out:
        out.mkdir(parents=True,exist_ok=True)
        page.screenshot(path=out/(name+'.jpg'),quality=91,animations='disabled')


def seed(items):
    page.evaluate("""items=>{
      const k='ain.study.1', data=JSON.parse(localStorage[k])
      data.wrongDays={'2026-12-27':['deposit'],'2026-12-28':items}
      localStorage[k]=JSON.stringify(data)
    }""",items)
    page.reload(wait_until='networkidle')


def launch(target,offline):
    ctx=browser.new_context(service_workers='block',timezone_id='Asia/Shanghai',locale='zh-CN',
                            viewport={'width':1320,'height':940},reduced_motion='reduce')
    if offline:
        ctx.set_offline(True)
        ctx.on('request',lambda r:unknown.append(r.url) if r.url.startswith('http') else None)
    else:
        ctx.route('https://**/*',send)
    p=ctx.new_page()
    p.set_default_timeout(7000)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m: errors.append(m.text[:150]) if m.type=='error' else None)
    p.clock.set_fixed_time('2026-12-28T11:50:00+08:00')
    p.goto(target,wait_until='networkidle')
    return p


with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--no-sandbox'])
    for target,offline in [(base,False),((root/'preview.html').as_uri(),True)]:
        page=launch(target,offline)
        tap('speaking')
        tap('generate')
        expect(page.locator('.ac-lab aside h2')).to_have_text('示例词组')
        tap('home')
        tap('start')
        accept_guide(page)
        page.keyboard.press('Space')
        page.keyboard.press('3')
        expect(page.locator('.flash h1')).not_to_have_text('sustain')
        tap('home')
        select('reading')
        expect(page.locator('.ac-chips span')).to_have_text('sustain')
        seed(terms)
        start=page.evaluate("localStorage['ain.study.1']")
        select('reading')
        expect(page.locator('.ac-chips span')).to_have_text(terms)
        expect(page.locator('.ac-passage .ac-en mark')).to_have_count(4)
        page.locator('.wl-evidence summary').click()
        expect(page.locator('.wl-evidence small').first).to_contain_text('syn-0001')
        page.locator('.ac-passage summary').first.click()
        page.evaluate('window.scrollTo(0,0)')
        snap('word-reading')
        ac('make')
        expect(page.locator('.ac-passage')).to_contain_text('______')
        tap('home')
        tap('errors')
        tap('lab:speaking')
        expect(page.locator('[data-ac^=try]')).to_have_count(3)
        expect(page.locator('.ac-chips span')).to_have_text(terms)
        ac('try1')
        expect(page.locator('[data-ac=p2]')).to_have_attribute('aria-pressed','true')
        expect(page.locator('.wl-focus')).to_contain_text('habitat')
        expect(page.locator('.ac-question')).to_contain_text('environmental project')
        page.locator('#coach textarea').fill('I think that would help. People is worried about traffic.')
        ac('p3')
        expect(page.locator('.ac-question')).to_contain_text('wildlife')
        ac('p1')
        expect(page.locator('.ac-question')).to_contain_text('outdoor')
        ac('p2')
        expect(page.locator('#coach textarea')).to_have_value('I think that would help. People is worried about traffic.')
        ac('next')
        page.locator('#coach textarea').fill('For example, our local river used to be polluted.')
        ac('review')
        expect(page.locator('.sr-line')).to_have_count(3)
        expect(page.locator('.sr-after').first).to_have_text('I’d say that would help.')
        expect(page.locator('.sr-after').nth(1)).to_contain_text('People are')
        expect(page.locator('.sr-line').last).to_contain_text('第 2 轮')
        expect(page.locator('.ac-scores .ac-cite')).to_have_count(4)
        page.locator('.sr-line').first.evaluate("el=>el.scrollIntoView({block:'center'})")
        snap('line-review')
        expect(page.locator('.wl-check')).to_contain_text('下一遍试试 habitat')
        ac('retryPrompt')
        expect(page.locator('.ac-question')).to_contain_text('environmental project')
        expect(page.locator('#coach textarea')).to_have_value('')
        page.locator('#coach textarea').fill('The reeds provided a habitat for frogs.')
        ac('review')
        expect(page.locator('.wl-check')).to_contain_text('habitat')
        expect(page.locator('.wl-check')).not_to_contain_text('下一遍试试')
        assert page.evaluate("localStorage['ain.study.1']")==start
        assert 'river used to' not in page.evaluate("JSON.stringify([localStorage,sessionStorage])")
        tap('home')
        page.set_viewport_size({'width':390,'height':860})
        tap('errors')
        tap('daily-errors')
        snap('word-entry')
        page.locator('[data-lab=speaking]').click()
        expect(page.locator('[data-ac=try0]')).to_be_visible()
        page.locator('[data-ac=try0]').scroll_into_view_if_needed()
        snap('word-speaking')
        ac('try0')
        expect(page.locator('.wl-focus')).to_be_visible()
        page.evaluate('window.scrollTo(0,0)')
        snap('word-session')
        page.set_viewport_size({'width':320,'height':750})
        seed(terms+['deadline','proportion','flat','vaccine','medication'])
        select('reading')
        expect(page.locator('.ac-chips span')).to_have_count(8)
        expect(page.locator('.ac-passage')).to_contain_text('Cyclists prefer flat terrain')
        snap('word-mixed')
        ac('switch')
        expect(page.locator('.ac-chips span')).to_have_text('medication')
        expect(page.locator('.ac-passage summary')).to_have_count(0)
        ac('make')
        expect(page.locator('.ac-passage .ac-en')).to_contain_text('prescription medication')
        assert not errors and not unknown and not posts,(errors,unknown,posts)
        print('PASS', 'file offline' if offline else 'local site', 'first error, day, story, references, linked parts, sentence feedback, groups, privacy')
        page.context.close()

    page=launch(base,False)
    tap('theme')
    seed(terms)
    page.evaluate("localStorage['ain.coach.draft1']='draft-not-for-generation'")
    for provider in ['deepseek','openai']:
        tap('api')
        page.select_option('[name=provider]',provider)
        page.fill('[name=credential]',token)
        page.locator('dialog.ac [type=submit]').click()
        mode='reading'
        before=len(posts)
        select('reading')
        expect(page.locator('.ac-passage h2')).to_have_text(story['title'])
        assert len(posts)==before+1
        for mode in ['bad','unsafe','leak']:
            ac('make')
            expect(page.locator('.ac-passage .ac-pill')).to_contain_text('本机语料')
            expect(page.locator('.ac-passage .ac-note')).to_contain_text('本地')
            assert token not in page.locator('body').inner_text() and not page.locator('.ac-passage img').count()
        mode='speaking'
        tap('home')
        select('speaking')
        expect(page.locator('.ac-passage .ac-pill')).to_contain_text('AI 创作')
        ac('try1')
        expect(page.locator('.ac-question')).to_have_text('Describe a time you helped restore a park.')
        assert len(posts)==before+5
        tap('home')
    page.context.set_offline(True)
    select('reading')
    expect(page.locator('.ac-passage .ac-note')).to_contain_text('离线')
    assert len(posts)==10 and not errors and not unknown,(posts,errors,unknown)
    print('PASS both intercepted providers, only current terms, invalid and unsafe output, offline fallback')
    browser.close()
