"""Exercise v3 spellings in storage, backup and offline audio on synthetic data."""
import json
from pathlib import Path
import sys
from urllib.parse import urlparse
from playwright.sync_api import expect, sync_playwright
from ui import accept_guide

root = Path(__file__).resolve().parents[1]
base = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:4173/'
assert urlparse(base).hostname in ('localhost', '127.0.0.1')
added = ['photosynthesis', 'garment', 'botany', 'empathy', 'consensus']


def backup():
    day = '2026-12-20'
    return dict(version=3, theme='light', accent='GB', goal=20, xp=100, unlocked=1,
                books=[], bookmarks=['fiber'], wrongDays={day: ['fiber']}, errors={'fiber': 1},
                daily={day: dict(list=[], newWords=['fiber'], done=False)}, retests={'fiber': 20},
                history=[dict(word='fiber', day=day, at=1, rating=3, mode='read', due=day)],
                cards={'fiber': dict(last=day, due=day, ease=2.15, reps=0, interval=0, rating=3, priority=2)},
                runs={'main': dict(ids=['fiber', 'habitat'], i=0, at=1, title='Review', unit=0,
                                   reviews=['fiber'], fuzzy=['fiber'], flip=True, xp=0, was=0, ms=0)},
                lastRun='main', trail=dict(mode='challenge', quantity=25, timed=False, skipped=False,
                    results={'1-1': dict(stars=0, percent=0, attempts=1, passed=False, misses=['fiber'])},
                    run=dict(chapter=1, level=1, kind='challenge', ids=['fiber', 'habitat'],
                             i=1, total=2, misses=['fiber'], typed='ha', answer=None, deadline=0)))


def run(browser, url):
    offline = url.startswith('file:')
    ctx = browser.new_context(viewport={'width': 360, 'height': 800}, service_workers='block',
                              offline=offline, reduced_motion='reduce')
    p = ctx.new_page()
    p.set_default_timeout(6500)
    issues = []
    p.on('pageerror', lambda e: issues.append(str(e)))
    p.on('request', lambda r: issues.append(r.url[:100]) if offline and r.url.startswith('http') else None)
    p.add_init_script("""Object.defineProperty(window,'speechSynthesis',{value:undefined});
        window.heard=[];addEventListener('ainplay',e=>heard.push([e.detail.text,e.detail.accent]))""")
    p.goto(url)

    def click(action):
        p.locator(f'[data-do="{action}"]:visible').first.click()

    def saved():
        return p.evaluate("JSON.parse(localStorage.getItem('ain.study.1'))")

    def seed(s):
        p.evaluate("s=>localStorage.setItem('ain.study.1',JSON.stringify(s))", s)
        p.reload()
        expect(p.locator('.c-hero')).to_be_visible()
        expect(p.locator('#saveWarning')).to_be_empty()

    def import_preview():
        p.set_input_files('#restore', dict(name='study.json', mimeType='application/json',
                                          buffer=json.dumps(backup()).encode()))
        expect(p.locator('.changes')).to_be_visible()

    seed(backup())
    click('resume')
    accept_guide(p)
    expect(p.locator('.flash h1')).to_have_text('fibre')
    expect(p.locator('.grades')).to_be_visible()
    click('home')
    click('map')
    p.locator('[data-j=resume]').click()
    expect(p.locator('#j-form input')).to_have_value('ha')
    click('library')
    with p.expect_download() as event:
        click('export')
    exported = json.loads(event.value.path().read_text())
    assert exported['history'][0]['word'] == 'fibre' and exported['xp'] == 100
    assert exported['trail']['run']['misses'] == exported['trail']['results']['1-1']['misses'] == ['fibre']
    original = backup()
    original['xp'] = 210
    original['runs']['main'].update(ids=added, flip=False, reviews=[], fuzzy=[])
    seed(original)
    click('library')
    before = saved()
    import_preview()
    click('close')
    assert saved() == before
    import_preview()
    click('confirm-import')
    expect(p.locator('#popup')).to_be_hidden()
    current = saved()
    assert current['xp'] == 100 and current['runs']['main']['ids'][0] == 'fibre'
    assert current['trail'] == exported['trail']
    p.reload()
    click('library')
    click('undo')
    click('confirm-import')
    expect(p.locator('#popup')).to_be_hidden()
    assert saved()['xp'] == 210 and saved()['runs']['main']['ids'] == added
    click('home')
    click('resume')
    for i, word in enumerate(added):
        expect(p.locator('.flash h1')).to_have_text(word)
        for accent in ('GB', 'US'):
            click('sound:'+accent)
            p.wait_for_function("pair=>heard.some(([w,a])=>w===pair[0]&&a===pair[1])", arg=[word, accent])
        if i < len(added)-1:
            p.keyboard.press('Space')
            expect(p.locator('.grades')).to_be_visible()
            p.keyboard.press('1')
    assert not issues, issues
    ctx.close()
    print('PASS old storage, challenge, backup, undo and ten decoded clips', 'file' if offline else 'site')


with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--no-sandbox'])
    for url in [base, (root/'preview.html').as_uri()]:
        run(browser, url)
    browser.close()
