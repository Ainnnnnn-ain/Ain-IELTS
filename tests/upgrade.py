"""Run 'npm run build' then 'python3 tests/upgrade.py' with Playwright Chromium.

Build the locally available v2, v3 and both v4 releases outside the checkout. Serve the releases
from one origin under a subpath. The HTTP server is closed before the new app reload.
"""
import os
import re
import shutil
import subprocess
import tempfile
from contextlib import contextmanager
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright
from ui import accept_guide

ROOT = Path(__file__).resolve().parents[1]
V5 = '20c86985d9af3248ab9a53e46e8db62463011d54'
V4 = '4fe7434189eae81d69de8186fc6dd6e3b36641c9'
V3 = 'c8bfad723ca589a9830e7430a708110918d4d6e4'
V2 = 'df9490a9840c3026f368557e9086ecc76c44cc92'
OLD_FILES = """
    build.mjs index.html app.js study.js plan.js plan.css words.js art.js audio.js
    coach.js style.css coach.css valley.svg icon.svg icon-192.png icon-512.png
    voice-gb.mp3 voice-us.mp3 manifest.webmanifest sw.js materials/index.json
""".split()
PREFIX = '/ielts/'
TYPES = {
    '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
    '.png': 'image/png', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg',
    '.json': 'application/json', '.webmanifest': 'application/manifest+json'
}


def build_previous(folder, version=V2):
    # No fetch, checkout, documentation, preview bundle or personal materials.
    env = dict(os.environ, GIT_NO_LAZY_FETCH='1', GIT_ALLOW_PROTOCOL='')
    (folder / 'materials').mkdir(parents=True)
    extra = ['continuity.js','insights.js','insights.css','focus.css'] if version in (V3,V4,V5) else []
    if version in (V4,V5):
        extra += '''calendar.js trail.js stages.js stageQuestions.js journey.js journey.css
                    rag.js corpora.js reminders.js materials/synonyms_corpus.json
                    materials/collocations_templates.json materials/band_descriptors.json'''.split()
    for name in OLD_FILES + extra:
        with (folder / name).open('wb') as target:
            subprocess.run(['git', 'show', version + ':' + name], cwd=ROOT, env=env,
                           stdout=target, check=True)
    subprocess.run(['node', 'build.mjs'], cwd=folder, check=True)
    return folder / 'dist'


def revision(folder):
    sw = (folder / 'sw.js').read_text(encoding='utf8')
    stamp = re.search(r"const revision = '([0-9a-f]{20})'", sw)
    assert stamp, 'Run npm run build to produce a versioned service worker'
    return stamp[1]


class Assets(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def do_GET(self):
        path = urlsplit(self.path).path
        name = path.removeprefix(PREFIX) or 'index.html'
        root = self.server.folder
        file = root / name
        if (not path.startswith(PREFIX) or name.startswith('.') or
                ('/' in name and name not in {
                    'materials/index.json','materials/band_descriptors.json',
                    'materials/synonyms_corpus.json','materials/collocations_templates.json'}) or
                file.suffix not in TYPES or not file.is_file() or
                file.resolve() != file):
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header('Content-Type', TYPES[file.suffix])
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(file.stat().st_size))
        self.end_headers()
        with file.open('rb') as stream:
            shutil.copyfileobj(stream, self.wfile)


@contextmanager
def serve(folder):
    with ThreadingHTTPServer(('127.0.0.1', 0), Assets) as server:
        server.folder = folder
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield server, f'http://127.0.0.1:{server.server_port}{PREFIX}'
        finally:
            server.shutdown()
            thread.join()


def verify_cache(page, base, folder):
    # No leftover old cache in this scope. The actual release modules must be
    # present, including those that didn't exist when v2 was installed.
    prefix = 'ain-ielts:' + base + ':'
    expected = prefix + revision(folder)
    keys = page.evaluate('() => caches.keys()')
    assert [key for key in keys if key.startswith(prefix)] == [expected], keys
    cached = page.evaluate("""async name => {
      const cache = await caches.open(name)
      return (await cache.keys()).map(request => request.url)
    }""", expected)
    files = {base + f.name for f in folder.iterdir()
             if f.is_file() and f.suffix in TYPES and f.name != 'sw.js'}
    files.update(base+'materials/'+f.name for f in (folder/'materials').glob('*.json'))
    assert set(cached) == files, files.symmetric_difference(cached)
    print('PASS cache', revision(folder), len(files), 'assets')


def click(page, action):
    page.locator(f'[data-do="{action}"]').first.click()


def answer(page, rating, following):
    click(page, 'flip')
    click(page, 'rate:' + str(rating))
    expect(page.locator('.flash h1')).to_have_text(following)


def state(page):
    return page.evaluate("JSON.parse(localStorage.getItem('ain.study.1'))")


def study_friday(page, version=2):
    click(page, 'plan')
    page.select_option('.sp-fields [name=score]', '8.0')
    page.fill('[name=examDate]', '2027-02-23')
    page.click('.sp-save [type=submit]')
    click(page, 'goal')
    click(page, 'setgoal:30')
    click(page, 'start')
    expect(page.locator('.flash h1')).to_have_text('sustain')
    click(page, 'flip')
    click(page, 'synonym:0')
    click(page, 'saveword:0')
    click(page, 'rate:1')
    expect(page.locator('.flash h1')).to_have_text('habitat')
    answer(page, 3, 'species')
    old = state(page)
    assert old['version'] == version and old['goal'] == 30 and old['xp'] == 10
    assert old['plan']['score'] == 8 and old['bookmarks'] == ['maintain']
    assert old['cards']['sustain']['due'] == '2026-12-26'
    assert old['cards']['habitat']['due'] == '2026-12-25'
    assert old['errors'] == {'habitat': 1}
    assert old['daily']['2026-12-25']['newWords'] == ['sustain', 'habitat']
    print(f'PASS v{version} Friday grades, review dates, error, plan, goal and bookmark')
    return old


def offline_reload(page, base):
    with page.expect_response(base + 'app.js') as app:
        response = page.reload(wait_until='load')
    for resource in (response, app.value):
        assert resource.status == 200 and resource.from_service_worker, resource.url
    assert not page.evaluate('navigator.onLine')


def study_monday(page, base, old):
    offline_reload(page, base)
    click(page, 'start')
    accept_guide(page)
    expect(page.locator('.flash h1')).to_have_text('habitat')
    migrated = state(page)
    assert migrated['version'] == 3
    for key in old.keys() - {'version'}:
        assert migrated[key] == old[key], key
    assert not migrated['history'], 'v2 had no individual answer history'
    answer(page, 1, 'sustain')
    answer(page, 1, 'species')
    answer(page, 1, 'scarce')
    saved = state(page)
    assert saved['cards']['sustain']['due'] == '2026-12-30'
    assert saved['cards']['habitat']['due'] == '2026-12-29'
    assert saved['wrongDays'] == old['wrongDays'] and saved['errors'] == {}
    assert saved['daily']['2026-12-28']['newWords'] == ['species']
    assert saved['xp'] == 40
    run = saved['runs']['main']
    assert run['ids'][run['i']] == 'scarce'
    print('PASS v3 offline migration, Monday reviews and new-word checkpoint')

    offline_reload(page, base)
    click(page, 'resume')
    expect(page.locator('.flash h1')).to_have_text('scarce')
    resumed = state(page)
    for key in ('cards', 'daily', 'history', 'xp'):
        assert resumed[key] == saved[key], key
    for accent in ('GB', 'US'):
        with page.expect_response(base + 'voice-' + accent.lower() + '.mp3') as audio:
            click(page, 'sound:' + accent)
        assert audio.value.status == 200 and audio.value.from_service_worker
        page.wait_for_function(
            "ac => plays.some(p => p.text === 'scarce' && p.accent === ac)", arg=accent)
    answer(page, 1, 'conserve')
    final = state(page)
    assert final['xp'] == 50
    assert [h['word'] for h in final['history']] == ['habitat', 'sustain', 'species', 'scarce']
    assert final['daily']['2026-12-28']['newWords'] == ['species', 'scarce']
    print('PASS offline resume, GB/US audio from cache, no duplicate grades or XP')


def upgrade_worker(page, server, base, current):
    server.folder = current
    page.evaluate("""async () => {
      window.v2Worker = navigator.serviceWorker.controller
      const registration = await navigator.serviceWorker.ready
      await registration.update()
    }""")
    page.wait_for_function("""() => {
      const active = navigator.serviceWorker.controller
      return active !== window.v2Worker && active?.state === 'activated'
    }""")
    verify_cache(page, base, current)


def upgrade_last_release(browser, previous, current, failures, version):
    page=browser.new_page(timezone_id='Asia/Shanghai', locale='zh-CN')
    page.set_default_timeout(15000)
    page.on('pageerror',lambda e: failures.append(str(e)))
    page.on('console',lambda m: failures.append(m.text) if m.type=='error' else None)
    page.clock.set_fixed_time('2026-12-25T09:00:00+08:00')
    with serve(previous) as (server, base):
        page.goto(base)
        page.wait_for_function("navigator.serviceWorker.controller?.state === 'activated'")
        verify_cache(page,base,previous)
        old=study_friday(page,3)
        assert len(old['history'])==2
        if version==V3:
            assert 'calendar' not in old and 'trail' not in old
        else:
            click(page,'map')
            page.locator('[data-j="level:1-1"]').click()
            expect(page.locator('.j-quiz')).to_be_visible()
            old=state(page)
            assert len(old['trail']['run']['ids'])==25
            click(page,'home')
        upgrade_worker(page,server,base,current)
        page.context.set_offline(True)
    offline_reload(page,base)
    click(page,'resume')
    accept_guide(page)
    expect(page.locator('.flash h1')).to_have_text('species')
    click(page,'flip')
    migrated=state(page)
    for k in old:
        if k!='runs':
            assert migrated[k]==old[k],k
    assert migrated['runs']['main']['i']==2 and migrated['runs']['main']['flip']
    click(page,'evidence')
    expect(page.locator('.j-evidence')).to_contain_text('syn-')
    assert migrated['trail']['results']=={} and migrated['calendar']['protected']=={}
    if version in (V4,V5):
        click(page,'close')
        click(page,'home')
        click(page,'challenge')
        expect(page.locator('.j-quiz')).to_be_visible()
        assert state(page)['trail']['run']==old['trail']['run']
    print('PASS',version[:7],'checkpoint, history, compatible extensions and offline corpus')
    page.close()


def main():
    current = ROOT / 'dist'
    with tempfile.TemporaryDirectory(prefix='ain-upgrade-') as temp, sync_playwright() as pw:
        previous = build_previous(Path(temp).resolve())
        assert revision(previous) != revision(current), 'Stale dist, run npm run build'
        browser = pw.chromium.launch(args=['--no-sandbox'])
        page = browser.new_page(timezone_id='Asia/Shanghai', locale='zh-CN')
        page.set_default_timeout(15000)
        failures = []
        page.on('pageerror', lambda err: failures.append(str(err)))
        page.context.on('console', lambda msg: failures.append(msg.text) if msg.type == 'error' else None)
        # Force the bundled MP3 path instead of silently using an installed voice.
        page.add_init_script("""
          Object.defineProperty(window, 'speechSynthesis', {value: undefined})
          window.plays = []
          window.addEventListener('ainplay', e => plays.push(e.detail))
        """)
        page.clock.set_fixed_time('2026-12-25T09:00:00+08:00')
        with serve(previous) as (server, base):
            page.goto(base)
            page.wait_for_function("navigator.serviceWorker.controller?.state === 'activated'")
            verify_cache(page, base, previous)
            old = study_friday(page)

            upgrade_worker(page, server, base, current)
            assert state(page) == old
            page.context.set_offline(True)

        page.clock.set_fixed_time('2026-12-28T09:00:00+08:00')
        study_monday(page, base, old)
        verify_cache(page, base, current)
        for version in [V3,V4,V5]:
            prior=build_previous(Path(temp).resolve()/version[:7],version)
            upgrade_last_release(browser,prior,current,failures,version)
        browser.close()
        assert not failures, failures
        print('PASS no page or console errors')


if __name__ == '__main__':
    main()
