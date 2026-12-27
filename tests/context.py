"""Exercise local evidence, private materials, targeted quiz and real offline resources."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]
base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:4397/'
def tap(act):
    p.locator('[data-do="'+act+'"]').first.click()
def find(word):
    tap('library')
    p.fill('#searchWord',word)
    p.locator('#matches b').get_by_text(word,exact=True).first.click()
    tap('evidence')
    expect(p.locator('dialog[open] .j-evidence')).to_be_visible()
def shot(name):
    p.wait_for_timeout(400)
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    if len(sys.argv)>2:p.screenshot(path=Path(sys.argv[2])/(name+'.jpg'),quality=90)

with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--no-sandbox'])
    for standalone in [False,True]:
        context=b.new_context(viewport={'width':390,'height':844})
        p=context.new_page()
        p.set_default_timeout(6000)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)[:120]))
        p.on('console',lambda m:errors.append(m.text[:100]) if m.type=='error' else None)
        if standalone:context.set_offline(True)
        p.goto((root/'preview.html').as_uri() if standalone else base,wait_until='networkidle')
        if not standalone:
            p.evaluate("navigator.serviceWorker.ready.then(()=>true)")
            context.set_offline(True)
            p.reload()
        find('mitigate')
        ref=p.locator('dialog[open] .j-evidence')
        expect(ref).to_contain_text('alleviate')
        expect(ref).to_contain_text('syn-')
        expect(ref.locator('details')).to_have_count(2)
        shot('context')
        tap('close')
        find('adapt')
        expect(ref).to_contain_text('官方样题')
        expect(ref.locator('a').first).to_have_attribute('href','https://ielts.org/cdn/Sample-tests/ielts-academic-reading-sample-tasks-2023.pdf#page=6')
        tap('close')
        tap('library')
        secret='Our team can adapt to a confidential example.'
        p.set_input_files('#personal',dict(name='notes.txt',mimeType='text/plain',buffer=secret.encode()))
        expect(p.locator('#localFile h3')).to_contain_text('匹配')
        find('adapt')
        expect(ref).to_contain_text(secret)
        tap('close')
        tap('rate:3')
        p.wait_for_function("JSON.parse(localStorage.getItem('user_weakness_index')).words.some(x=>x.word==='adapt')")
        tap('home')
        tap('targeted')
        expect(p.locator('.quiz h2')).to_have_text('adapt')
        data="JSON.parse(localStorage.getItem('ain.study.1'))"
        assert p.evaluate(data+'.runs.practice.ids.length')==10
        p.locator('.quiz .answer').first.click()
        expect(p.locator('#result button')).to_be_visible()
        p.reload()
        tap('resume')
        expect(p.locator('#result button')).to_be_visible()
        tap('library')
        with p.expect_download() as saved:tap('export')
        assert secret not in saved.value.path().read_text()
        assert secret not in p.evaluate("JSON.stringify(localStorage)")
        tap('speaking')
        p.locator('#coach textarea').first.fill('I enjoy reading because reading gives me time to reflect on my day.')
        p.locator('[data-ac="review"]').click()
        expect(p.locator('.ac-evidence .ac-cite')).to_have_count(5)
        expect(p.locator('.ac-evidence')).to_contain_text('bd-speaking-')
        tap('writing')
        p.locator('[data-ac="t2"]').click()
        p.locator('[data-ac="example"]').click()
        p.locator('[data-ac="submit"]').click()
        expect(p.locator('.ac-evidence .ac-cite')).to_have_count(5)
        expect(p.locator('.ac-evidence')).to_contain_text('bd-writing_task2-')
        if standalone:tap('theme')
        p.locator('.ac-evidence').evaluate("e=>e.scrollIntoView({block:'start'})")
        shot('coachdark' if standalone else 'coachday')
        assert not errors,errors
        context.close()
        print('PASS offline context, source, private TXT, targeted ten, saved verdict and backup', 'file' if standalone else 'PWA')
    b.close()
