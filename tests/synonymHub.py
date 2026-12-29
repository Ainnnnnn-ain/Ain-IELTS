"""Exercise all 22 scene filters with a disposable, offline Chromium profile."""
import sys
from urllib.parse import urlparse

from playwright.sync_api import expect, sync_playwright


url = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:4173/'
assert urlparse(url).hostname in ('localhost', '127.0.0.1')
errors = []


def click(action):
    page.locator('[data-zj="' + action + '"]').click()


def history():
    return page.evaluate("JSON.parse(localStorage.getItem('ain.study.1') || '{}').history || []")


def check_width():
    overflow = page.evaluate("""() => [document.documentElement, ...document.querySelectorAll('.zj-quiz-card,.zj-pair,.zj-finish')]
      .filter(x => x.clientWidth && x.scrollWidth > x.clientWidth + 1).map(x => [x.className, x.scrollWidth, x.clientWidth])""")
    assert not overflow, overflow


def credits(saved, extra=0, failed=0):
    text = page.locator('.zj-finish .zj-credit').inner_text()
    assert f'已记入学习记录 {saved} 题' in text, text
    assert ('拓展词' in text) == bool(extra), text
    assert ('未保存' in text) == bool(failed), text
    if extra:
        assert f'拓展词 {extra} 题' in text, text
    if failed:
        assert f'未保存 {failed} 题' in text, text
    check_width()


with sync_playwright() as driver:
    browser = driver.chromium.launch(args=['--no-sandbox'])
    page = browser.new_page(viewport={'width': 320, 'height': 740}, service_workers='block', has_touch=True, reduced_motion='reduce')
    page.set_default_timeout(5000)
    page.on('pageerror', lambda e: errors.append(str(e)[:180]))
    page.route('**/*', lambda route: route.continue_() if route.request.url.startswith(url) else route.abort())
    page.goto(url)
    page.locator('[data-do="synonyms"]:visible').first.click()
    assert page.locator('[data-zj^="scene:"]').count() == 23
    # Compare the rendered, shuffled exercises with the independently tested question builder.
    questions = page.evaluate("""async () => {
      const {buildSynonymDrills} = await import('./zhenjing.js')
      const senses = new Map(buildSynonymDrills('reading').map(q => [q.id.slice(3), q.answer]))
      return buildSynonymDrills('upgrade').map(q => ({
        scene:q.scene.id, word:q.answer, meaning:senses.get(q.id.slice(3)),
        gap:q.context, options:q.options, scored:!!q.wordObj
      }))
    }""")
    by_word = {q['word']: q for q in questions}
    assert len(by_word) == len(questions)
    assert not history()
    saved = 0
    for scene in range(1, 23):
        click(f'scene:{scene}')
        click('drill:upgrade')
        pending = {q['gap']: q for q in questions if q['scene'] == scene}
        extra = graded = 0
        assert pending
        while pending:
            gap = page.locator('.zj-q-ctx').inner_text()
            q = pending.pop(gap)
            options = page.locator('[data-zj^="pick:"] span').all_inner_texts()
            assert len(options) == len(set(options)) == 4 and sorted(options) == sorted(q['options'])
            assert gap.count('___') == 1 and all(option.lower() not in gap.lower() for option in options)
            assert q['meaning'] in page.locator('.zj-quiz-card h2').inner_text()
            assert ('不计入学习记录' in page.locator('.zj-q-tags').inner_text()) != q['scored']
            assert not page.locator('.zj-explain,.right-ans,.zj-quiz-card [data-preview-word]').count()
            check_width()
            click('pick:' + str(options.index(q['word'])))
            expect(page.locator('.right-ans')).to_have_text(q['word'])
            expect(page.locator('.zj-explain.ok')).to_contain_text(gap.replace('___', q['word']))
            check_width()
            if q['scored']:
                saved += 1
                graded += 1
                last = history()[-1]
                assert (last['word'], last['rating'], last['mode']) == (q['word'], 1, 'write')
            else:
                extra += 1
            assert len(history()) == saved
            click('next-q')
        credits(graded, extra)
        click('exit-drill')

    # A wrong reading answer is recorded only against the actual headword.
    click('scene:4')
    click('cluster-drill:c04-1')
    expect(page.locator('.zj-q-ctx')).to_contain_text('one orbit around Earth')
    meaning = by_word['orbit']['meaning']
    opts = page.locator('[data-zj^="pick:"] span').all_inner_texts()
    assert meaning in opts and 'satellite' not in opts
    click('pick:' + str(next(i for i, opt in enumerate(opts) if opt != meaning)))
    expect(page.locator('.zj-explain.bad')).to_contain_text(meaning)
    last = history()[-1]
    assert (last['word'], last['rating'], last['mode']) == ('orbit', 3, 'read')
    saved += 1
    click('exit-drill')

    # Match by displayed meaning, never by the hidden index.
    click('drill:match')
    check_width()
    expect(page.locator('.zj-sub')).to_contain_text('已补充其他场景')
    left = page.locator('[data-zj^="pair:L:"] b').all_inner_texts()
    right = page.locator('[data-zj^="pair:R:"] b').all_inner_texts()
    assert len(set(left)) == len(set(right)) == 4 and 'orbit' in left and 'propel' in left
    graded = 0
    for word in left:
        q = by_word[word]
        page.get_by_text(word, exact=True).click()
        page.get_by_text(q['meaning'], exact=True).click()
        if q['scored']:
            saved += 1
            graded += 1
            assert history()[-1]['word'] == word
        assert len(history()) == saved
    credits(graded, 4 - graded)
    click('exit-drill')

    # Simulate quota exhaustion in this profile only.
    click('scene:14')
    click('drill:upgrade')
    page.evaluate("() => {Storage.prototype.setItem = () => {throw new DOMException('test', 'QuotaExceededError')}}")
    page.get_by_text('accessible', exact=True).click()
    expect(page.locator('.zj-explain')).to_contain_text('本题未保存')
    click('next-q')
    credits(0, failed=1)
    assert len(history()) == saved
    assert not errors, errors
    browser.close()
    print(f'Passed 22 scenes, {len(questions)} writing questions, reading, matching and failed persistence')
