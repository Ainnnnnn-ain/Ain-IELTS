"""Run python3 tests/mistakes.py [http://127.0.0.1:4397/] with Playwright Chromium."""
from datetime import datetime, timezone
import sys

from playwright.sync_api import expect, sync_playwright
from ui import accept_guide


BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:4397/'
DIALOG = 'dialog.insights[open]'


def state(page):
    return page.evaluate("JSON.parse(localStorage.getItem('ain.study.1'))")


def tap(page, action):
    page.locator(f'[data-do="{action}"]:visible').first.tap()


def layout(page):
    bad = page.evaluate("""() => [
        document.documentElement,
        ...document.querySelectorAll('dialog[open], .in-body, .quiz, .study, .in-list article')
    ].filter(node => node.clientWidth && node.scrollWidth > node.clientWidth + 1)
     .map(node => [node.className, node.clientWidth, node.scrollWidth])""")
    assert not bad, (page.viewport_size, bad)
    expect(page.locator('#saveWarning')).to_be_empty()


def dismiss(page):
    page.keyboard.press('Escape')
    expect(page.locator(DIALOG)).to_have_count(0)


def empty_and_single(page):
    tap(page, 'weekly')
    expect(page.locator(DIALOG + ' .in-note')).to_contain_text('样本不足')
    expect(page.locator(DIALOG + ' .in-stats dd')).to_have_text(['0'] * 4)
    layout(page)
    dismiss(page)
    tap(page, 'errors')
    tap(page, 'daily-errors')
    expect(page.locator(DIALOG + ' .in-empty')).to_contain_text('还没有错词')
    dismiss(page)
    tap(page, 'repeated')
    expect(page.locator(DIALOG + ' .in-empty')).to_be_visible()
    dismiss(page)
    tap(page, 'home')

    # Create the first miss from the live card, then make both audio APIs unavailable.
    tap(page, 'start')
    accept_guide(page, touch=True)
    expect(page.locator('.flash h1')).to_have_text('sustain')
    page.keyboard.press('Space')
    original = page.locator('.context').inner_text()
    page.keyboard.press('3')
    expect(page.locator('.flash h1')).not_to_have_text('sustain')
    tap(page, 'home')
    page.evaluate("""() => {
        for (const prop of ['AudioContext','webkitAudioContext'])
            Object.defineProperty(window, prop, {value: undefined, configurable: true})
    }""")
    tap(page, 'errors')
    tap(page, 'daily-errors')
    expect(page.locator(DIALOG + ' input:checked')).to_have_count(1)
    page.locator(DIALOG + ' [data-practice=listen]').tap()
    expect(page.locator('#noVoice')).to_contain_text('暂时无法播放')
    page.locator('#spelling input').fill('sust')
    tap(page, 'fallback')
    expect(page.locator('.quiz h2')).to_contain_text('______')
    expect(page.locator('#spelling input')).to_have_value('sust')
    assert len(state(page)['history']) == 1
    layout(page)
    page.locator('#spelling button').tap()
    expect(page.locator('#result .oops')).to_contain_text('sustain')
    tap(page, 'next')
    expect(page.locator('.finish p')).to_contain_text('0 / 1')
    saved = state(page)
    assert [(e['word'], e['rating'], e['mode']) for e in saved['history']] == [
        ('sustain', 3, 'read'), ('sustain', 3, 'write')]
    assert list(saved['wrongDays'].values()) == [['sustain']]
    assert saved['errors'] == {'sustain': 2}
    return original


def delayed_retest(page, original):
    tap(page, 'home')
    tap(page, 'errors')
    tap(page, 'repeated')
    card = page.locator(DIALOG + ' article')
    expect(card).to_have_count(1)
    expect(card).to_contain_text('错 2 次')
    card.locator('summary').tap()
    example = card.locator('blockquote').inner_text()
    assert example and 'sustain' in example and example in original
    layout(page)
    before = page.evaluate('Date.now()')
    card.locator('[data-minutes="10"]').tap()
    due = state(page)['retests']['sustain']
    assert before + 600000 <= due <= page.evaluate('Date.now()') + 600000
    expect(card.locator('[data-retest]')).to_be_hidden()
    dismiss(page)
    page.reload()
    expect(page.locator('.c-hero')).to_be_visible()
    assert state(page)['retests'] == {'sustain': due}
    page.clock.fast_forward(due - page.evaluate('Date.now()') - 15000)
    expect(page.locator('[data-do=repeated]')).to_have_count(0)
    page.clock.fast_forward(due - page.evaluate('Date.now()') + 1000)
    expect(page.locator('[data-do=repeated]')).to_have_text('回测 1')
    tap(page, 'repeated')
    card.locator('[data-retest]').tap()
    expect(page.locator('.quiz h2')).to_have_text('sustain')
    page.locator('.choices').get_by_text('v. 维持，使持续', exact=True).tap()
    expect(page.locator('#result .good')).to_be_visible()
    assert state(page)['retests'] == {}
    tap(page, 'next')
    expect(page.locator('.finish p')).to_contain_text('1 / 1')
    page.reload()
    expect(page.locator('.c-hero')).to_be_visible()
    expect(page.locator('[data-do=repeated]')).to_have_count(0)
    saved = state(page)
    assert saved['retests'] == {} and saved['errors'] == {}
    assert len(saved['history']) == 3 and saved['history'][-1]['rating'] == 1


def seed(page):
    # The six misses today overlap yesterday once. One older miss is outside the report.
    words = page.evaluate("""async () => {
        const {initial,learn}=await import('./study.js')
        const {words}=await import('./words.js')
        const store=initial()
        const miss=(i,offset)=>{
            const now=new Date()
            now.setDate(now.getDate()+offset)
            now.setHours(8,i,0,0)
            learn(store,words[i],3,'read',now)
        }
        miss(7,-8)
        miss(0,-1)
        miss(6,-1)
        for(let i=0;i<6;i++) miss(i,0)
        localStorage.setItem('ain.study.1',JSON.stringify(store))
        return words.slice(0,6).map(({word,zh})=>({word,zh}))
    }""")
    page.reload()
    expect(page.locator('.c-hero')).to_be_visible()
    return words


def practice(page, words, kind):
    tap(page, 'errors')
    tap(page, 'daily-errors')
    choices = page.locator(DIALOG + ' .in-choices')
    expect(choices.locator('b')).to_have_text([w['word'] for w in words])
    checks = choices.locator('input')
    expect(choices.locator(':checked')).to_have_count(3)
    if kind == 'spell':
        checks.first.tap()
        expect(page.locator(DIALOG + ' [data-practice]:disabled')).to_have_count(3)
        for i in (3, 4, 5):
            checks.nth(i).tap()
        expect(checks.first).to_be_disabled()
        selected = words[1:]
    else:
        selected = words[:3]
    layout(page)
    page.locator(f'{DIALOG} [data-practice="{kind}"]').tap()
    assert state(page)['runs']['practice']['ids'] == [w['word'] for w in selected]
    previous = len(state(page)['history'])
    mode = 'write' if kind == 'spell' else kind
    for i, item in enumerate(selected):
        word = item['word']
        if kind == 'read':
            expect(page.locator('.quiz h2')).to_have_text(word)
            page.locator('.choices').get_by_text(item['zh'], exact=True).tap()
        else:
            if kind == 'listen':
                # Require actual local clip playback before submitting a dictation answer.
                page.wait_for_function('word => window.plays.at(-1) === word', arg=word)
            else:
                expect(page.locator('.quiz h2')).to_contain_text('______')
            page.locator('#spelling input').fill(word)
            page.locator('#spelling input').press('Enter')
        expect(page.locator('#result .good')).to_contain_text(word)
        layout(page)
        saved = state(page)
        assert len(saved['history']) == previous + i + 1
        last = saved['history'][-1]
        assert (last['word'], last['rating'], last['mode']) == (word, 1, mode)
        assert saved['cards'][word]['due'] == last['due']
        tap(page, 'next')
    expect(page.locator('.finish p')).to_contain_text(f'{len(selected)} / {len(selected)}')
    assert 'practice' not in state(page)['runs']
    tap(page, 'home')


def report(page):
    page.reload()
    tap(page, 'weekly')
    weekly = page.locator(DIALOG)
    expect(weekly.locator('.in-note')).to_contain_text('样本不足')
    expect(weekly.locator('.in-stats dd')).to_have_text(['2', '7', '7', '7'])
    expect(weekly.locator('.in-days b')).to_have_text(['0'] * 5 + ['2', '6'])
    for label, counts in [('看懂', ['3', '0', '8']), ('听出', ['3', '0', '0']), ('主动写出', ['5', '0', '0'])]:
        row = weekly.locator('tbody tr').filter(has_text=label)
        expect(row.locator('td')).to_have_text(counts)
    layout(page)
    dismiss(page)


def run(browser, width, height):
    page = browser.new_page(viewport={'width': width, 'height': height}, is_mobile=True,
                            has_touch=True, timezone_id='Asia/Shanghai', service_workers='block')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
    page.set_default_timeout(8000)
    page.clock.install(time=datetime(2026, 12, 27, 2, 0, tzinfo=timezone.utc))
    page.add_init_script("""
        Object.defineProperty(window, 'speechSynthesis', {value: undefined})
        window.plays=[]
        window.addEventListener('ainplay', e => window.plays.push(e.detail.text))
    """)
    page.goto(BASE)
    original = empty_and_single(page)
    delayed_retest(page, original)
    words = seed(page)
    for kind in ['spell', 'listen', 'read']:
        practice(page, words, kind)
    report(page)
    assert not errors, errors
    page.close()
    print(f'PASS {width}×{height}: empty, selection, spell/listen/read, audio fallback, report, delayed retest, console')


if __name__ == '__main__':
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(args=['--no-sandbox'])
        for size in [(390, 844), (320, 568)]:
            run(browser, *size)
        browser.close()
