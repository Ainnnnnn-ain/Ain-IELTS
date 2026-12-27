"""Deterministic Web Speech lifecycle tests. No microphone, provider or real audio.
Run after npm start with python3 tests/speech.py http://127.0.0.1:4173/ [shots].
"""
from pathlib import Path
from urllib.parse import urlsplit
import sys

from playwright.sync_api import sync_playwright, expect

url = sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:4397/'
shots = Path(sys.argv[2]) if len(sys.argv)>2 else None
errors, outgoing = [], []

# Keep the original callbacks so late events still fire after JS cleared the
# engine handlers. Recognition.start never requests an actual browser device.
mock = """
window.sessions=[];
window.current=()=>sessions.at(-1)
class MockRecognition {
  constructor(){sessions.push(this)}
  start(){
    this.events={begin:this.onstart,result:this.onresult,error:this.onerror,end:this.onend};
    this.stops=0;this.aborts=0;
    if(window.throwOnStart) throw new DOMException('blocked','NotAllowedError')
    if(!window.delayStart)this.events.begin()
  }
  update(entries,resultIndex=0){
    const results=entries.map(([transcript,isFinal])=>Object.assign([{transcript}],{isFinal}))
    this.events.result({results,resultIndex})
  }
  stop(){this.stops++}
  abort(){this.aborts++}
}
Object.defineProperty(window,'SpeechRecognition',{configurable:true,value:RECOGNITION})
Object.defineProperty(window,'webkitSpeechRecognition',{configurable:true,value:WEBKIT})
Object.defineProperty(window,'MediaRecorder',{value:class {constructor(){throw Error('Unexpected recording')}}})
"""


def setup(browser, support='standard'):
    p = browser.new_page(service_workers='block', viewport={'width':1440, 'height':950},
                         locale='zh-CN', reduced_motion='reduce')
    p.set_default_timeout(5500)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text[:180]) if m.type=='error' else None)
    p.add_init_script(mock.replace('RECOGNITION','MockRecognition' if support=='standard' else 'undefined')
                      .replace('WEBKIT','MockRecognition' if support=='webkit' else 'undefined'))
    def allow_local(route):
        req=route.request
        if urlsplit(req.url).netloc!=urlsplit(url).netloc or req.method not in ['GET','HEAD']:
            outgoing.append((req.method,req.url))
            route.abort()
        else:
            route.continue_()
    p.route('**/*',allow_local)
    p.clock.install(time='2026-12-28T01:30:00Z')
    p.goto(url, wait_until='networkidle')
    p.clock.pause_at('2026-12-28T01:31:00Z')
    p.locator('[data-do=speaking]').first.click()
    return p


def click(name, prefix='ac'):
    page.locator(f'[data-{prefix}="{name}"]').first.click()


def state(name):
    expect(page.locator('.sr-panel')).to_have_attribute('data-state',name)


def say(*items, index=0):
    page.evaluate('([rows,n])=>current().update(rows,n)',[items,index])


def end():
    page.evaluate('current().events.end()')


def fail(error):
    page.evaluate('error=>current().events.error({error})',error)


def late():
    page.evaluate("""() => {
      retired.events.begin()
      retired.update([['Late result must not overwrite text.',true]])
      retired.events.error({error:'network'})
      retired.events.end()
    }""")


def snap(name, selector='.sr-panel'):
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),name
    if not shots:
        return
    shots.mkdir(parents=True,exist_ok=True)
    page.locator(selector).first.evaluate("n=>n.scrollIntoView({block:'center',behavior:'instant'})")
    page.screenshot(path=shots/('speech-'+name+'.png'), animations='disabled')


def privacy():
    assert not outgoing and not errors,(outgoing,errors)
    assert page.evaluate("""!JSON.stringify([localStorage,sessionStorage]).includes('quartzpiers')""")


with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--no-sandbox'])
    page=setup(browser)
    draft=page.locator('#coach textarea')
    timer=page.locator('.ac-timer')
    status=page.locator('.sr-status')
    assert page.evaluate('sessions.length')==0
    draft.fill('A walk by quartzpiers.')
    click('mic')
    state('listening')
    assert page.evaluate("[current().lang,current().continuous,current().interimResults]")==['en-GB',True,True]
    say(('I usual',False))
    expect(draft).to_have_value('A walk by quartzpiers. I usual')
    say(('I usually go',False))
    say(('I usually go there.',True),('I feel',False))
    say(('I usually go there.',True),('I feel better.',True),index=1)
    expect(draft).to_have_value('A walk by quartzpiers. I usually go there. I feel better.')
    for w in [320,390,570,850,851,1440]:
        page.set_viewport_size({'width':w,'height':950})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    snap('part1-live')
    click('pause')
    assert page.evaluate('current().stops')==1
    say(('I usually go there.',True),('I feel better.',True),('It helps.',True),index=2)
    end()
    state('paused')
    before=draft.input_value()
    assert before.endswith('I feel better. It helps.')
    page.evaluate('window.retired=current()')
    click('pause')
    state('listening')
    late()
    say(('After work.',True))
    expect(draft).to_have_value(before+' After work.')
    end()  # Browsers may stop a continuous session without an error event.
    state('paused')
    page.clock.fast_forward(30000)
    assert page.evaluate('sessions.length')==2
    click('pause')
    page.evaluate('window.retired=current()')
    say(('This will change',False))
    draft.fill('An edited quartzpiers answer.')
    late()
    expect(draft).to_have_value('An edited quartzpiers answer.')
    assert page.evaluate('retired.aborts')==1
    print('PASS explicit activation, cumulative interim/final, pause tail, unexpected end, manual edits')

    click('retake')
    expect(draft).to_have_value('An edited quartzpiers answer.')
    fail('not-allowed')
    state('error')
    expect(status).to_contain_text('权限')
    expect(draft).to_have_value('An edited quartzpiers answer.')
    click('retake')
    click('review')
    end()
    expect(draft).to_have_value('An edited quartzpiers answer.')
    expect(status).to_contain_text('核对后再提交')
    page.evaluate('window.throwOnStart=true')
    click('retake')
    expect(draft).to_have_value('An edited quartzpiers answer.')
    page.evaluate('window.throwOnStart=false')
    click('retake')
    say(('This is a different take.',True))
    expect(draft).to_have_value('This is a different take.')
    click('restore-take')
    expect(draft).to_have_value('An edited quartzpiers answer.')
    click('mic')
    say(('The weather was fine.',False))
    fail('network')
    state('error')
    expect(draft).to_have_value('An edited quartzpiers answer. The weather was fine.')
    snap('network-fallback')
    click('mic')
    click('review')
    click('settings')
    end()
    click('close')
    expect(draft).to_have_value('An edited quartzpiers answer. The weather was fine.')
    click('mic')
    click('api','do')
    assert page.evaluate('current().stops')==1
    end()
    click('close')
    state('paused')
    privacy()
    print('PASS settings release, denied permission, synchronous start failure, retake, undo and network fallback')

    click('p2')
    expect(draft).to_have_value('')
    starts=page.evaluate('sessions.length')
    click('timer')
    expect(timer).to_have_text('准备 1:00')
    page.clock.fast_forward(13780)
    click('pause')
    expect(timer).to_have_text('已暂停 · 准备 0:47')
    page.clock.fast_forward(150000)
    expect(timer).to_have_text('已暂停 · 准备 0:47')
    click('pause')
    # A single throttled timer callback arrives 11.18 s after preparation.
    page.clock.fast_forward(57400)
    expect(timer).to_have_text('作答 1:49')
    assert page.evaluate('sessions.length')==starts
    click('mic')
    say(('I had never been there before.',True))
    click('pause')
    end()
    page.clock.fast_forward(81000)
    expect(timer).to_have_text('已暂停 · 作答 1:49')
    page.set_viewport_size({'width':390,'height':844})
    snap('part2-paused')
    click('pause')
    page.clock.fast_forward(108900)
    expect(timer).to_have_text('计时结束')
    assert page.evaluate('current().stops')==1
    say(('We walked along the river.',True))
    end()
    expect(draft).to_have_value('I had never been there before. We walked along the river.')
    click('timer')
    page.clock.fast_forward(181000)
    expect(timer).to_have_text('计时结束')
    click('timer')
    click('timer')
    expect(timer).to_have_text('作答 2:00')
    print('PASS Part 2 absolute preparation/talk deadlines, microphone-free clock, pause and timeout tail')

    click('mic')
    say(('It was fun',False))
    click('next')
    state('stopping')
    expect(page.locator('[data-ac=next]')).to_be_disabled()
    say(('It was a fun day.',True))
    end()
    expect(draft).to_have_value('')
    expect(page.locator('details .ac-text').first).to_contain_text('It was a fun day.')
    click('mic')
    say(('I would go back',False))
    click('review')
    say(('I would go back in autumn.',True))
    end()
    page.locator('.ac-evidence').wait_for()
    expect(page.locator('#coach')).to_contain_text('I would go back in autumn.')
    privacy()
    print('PASS final recognition result captured before follow-up and before review')

    click('p3')
    page.evaluate('window.delayStart=true')
    click('mic')
    state('starting')
    page.evaluate('window.retired=current()')
    click('p1')
    late()
    expect(draft).to_have_value('An edited quartzpiers answer. The weather was fine.')
    assert page.evaluate('retired.aborts')==1
    click('p3')
    page.evaluate('window.delayStart=false')
    click('mic')
    say(('Public transport is useful.',True))
    click('review')
    page.clock.fast_forward(2500)
    state('error')
    expect(draft).to_have_value('Public transport is useful.')
    expect(page.locator('[data-ac=review]')).to_be_enabled()
    assert page.evaluate('current().aborts')==1
    click('mic')
    page.evaluate("current().update([['Long transcript ' + 'a'.repeat(5000),true]])")
    state('error')
    assert draft.input_value().endswith('a'*5000)
    click('review')
    expect(draft).to_be_visible()
    draft.fill('Public transport is useful.')
    click('mic')
    say(('It lowers emissions.',True))
    page.evaluate('window.retired=current()')
    click('writing','do')
    late()
    expect(page.locator('[name=draft]')).to_have_value('')
    assert page.evaluate('retired.aborts')==1
    privacy()
    print('PASS Part switch, late callbacks, missing onend, navigation and no voice storage or upload')
    page.close()

    page=setup(browser,'webkit')
    click('p3')
    click('mic')
    say(('Buses can serve everyone.',True))
    click('mic')
    end()
    expect(page.locator('#coach textarea')).to_have_value('Buses can serve everyone.')
    click('review')
    page.locator('.ac-evidence').wait_for()
    privacy()
    page.close()

    page=setup(browser,'none')
    expect(page.locator('[data-ac=mic]')).to_be_hidden()
    expect(page.locator('.sr-status')).to_contain_text('直接输入')
    click('p2')
    click('timer')
    click('pause')
    click('pause')
    page.locator('#coach textarea').fill('I remember walking by quartzpiers.')
    page.locator('#coach textarea').press('Space')
    page.locator('#coach textarea').press('1')
    expect(page.locator('#coach textarea')).to_have_value('I remember walking by quartzpiers. 1')
    for w in [320,390,768,1440]:
        page.set_viewport_size({'width':w,'height':850})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    click('review')
    page.locator('.ac-evidence').wait_for()
    assert not page.evaluate('sessions.length')
    privacy()
    print('PASS prefixed API and unsupported browser; text-only keyboard and review at 320–1440 px')
    browser.close()
