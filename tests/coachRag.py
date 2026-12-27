"""Exercise coach review, offline retrieval and an intercepted compatibility API."""
import json
import sys
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:4173/'
mock = 'https://coach.invalid/v1'
credential = 'synthetic-only-secret'
prior = 'OLD_PRIVATE_WRITING_DO_NOT_SEND'
requests, errors, unexpected = [], [], []
response_mode = 'valid'
held = []
rubrics = {
    'writing_task1': ['TA', 'CC', 'LR', 'GRA'],
    'writing_task2': ['TR', 'CC', 'LR', 'GRA'],
    'speaking': ['FC', 'LR', 'GRA', 'P'],
}


def respond(route):
    request = route.request
    if request.url != mock + '/chat/completions':
        unexpected.append(request.url)
        route.abort()
        return
    headers = {'Access-Control-Allow-Origin': '*',
               'Access-Control-Allow-Headers': 'authorization,content-type',
               'Access-Control-Allow-Methods': 'POST,OPTIONS'}
    if request.method == 'OPTIONS':
        route.fulfill(status=204, headers=headers)
        return
    assert request.headers['authorization'] == 'Bearer ' + credential
    assert 'referer' not in request.headers
    assert prior not in request.post_data and credential not in request.post_data
    system, user = request.post_data_json['messages']
    assert system['role'] == 'system' and user['role'] == 'user'
    refs = json.loads(system['content'].split('\nEVIDENCE ', 1)[1])
    entries = refs['descriptors']
    assert [d['criterion'] for d in entries] == rubrics[refs['skill']]
    assert all(d['skill'] == refs['skill'] and d['descriptor'] and d['upgrade_tip'] for d in entries)
    phrase, = refs['collocations']
    assert phrase['sample_sentence'] and phrase['source']
    assert 'people is' in user['content'] and 'people is' not in system['content']
    requests.append(refs)
    if response_mode == 'hold':
        held.append(route)
        return
    if response_mode == 'bad-json':
        route.fulfill(headers=headers, json={'choices': [{'message': {'content': 'incomplete'}}]})
        return
    advice = {
        'feedback': [{'criterion': d['criterion'], 'descriptorId': d['id'],
                      'comment': '对照题干复查例证。' if d['criterion'] != 'P' else '试读原句，在重音处停顿。'}
                     for d in entries],
        'edits': [{'from': 'people is', 'to': 'people are', 'why': '复数主语用 are。',
                   'descriptorId': next(d['id'] for d in entries if d['criterion'] == 'GRA')}],
        'collocation': {'id': phrase['id'], 'comment': '先确认例句与上下文一致，再考虑替换。'},
        'rewrite': 'Local people are turning to public transport.',
        'scores': None if refs['skill'] == 'speaking' else [6, 6.5, 7, 6.5],
    }
    if response_mode == 'swap':
        advice['feedback'][0]['descriptorId'] = entries[1]['id']
    elif response_mode == 'forged':
        advice['collocation']['id'] = 'col-fake'
    elif response_mode == 'edit':
        advice['edits'][0]['descriptorId'] = 'bd-unknown'
    elif response_mode == 'quote':
        advice['edits'][0]['from'] = 'invented excerpt'
    elif response_mode == 'xss':
        advice['feedback'][1]['comment'] = '<img onerror="window.hijacked=true" src=x>'
    elif response_mode == 'grade':
        advice['feedback'][1]['comment'] = '官方成绩为满分。'
    elif response_mode == 'audio':
        advice['feedback'][3]['comment'] = '你的发音很标准。'
    elif response_mode == 'grade-en':
        advice['feedback'][1]['comment'] = 'Your official IELTS Speaking score is 9.0.'
    elif response_mode == 'claim-in-rewrite':
        advice['rewrite'] = 'Your pronunciation is flawless. Your official IELTS Speaking score is 9.0.'
    elif response_mode == 'pronunciation-en':
        advice['feedback'][3]['comment'] = 'Your pronunciation is flawless.'
    elif response_mode == 'claim-in-phrase':
        advice['collocation']['comment'] = '你的语调太平。'
    elif response_mode == 'claim-in-reason':
        advice['edits'][0]['why'] = '无录音无法判断。不过你的发音很标准。'
    elif response_mode == 'claim-in-edit':
        advice['edits'][0]['to'] = 'Your pronunciation is accurate.'
    elif response_mode == 'p-edit':
        advice['edits'][0]['descriptorId'] = entries[3]['id']
    elif response_mode == 'story':
        advice['rewrite'] = 'I heard about it from a friend when I was in Grade 8. I took the bus to the park.'
    elif response_mode == 'self-check':
        advice['feedback'][3]['comment'] = '只有文字稿，不能判断你的发音。请回听录音，检查重音是否清晰。'
        advice['feedback'][0]['comment'] = 'I cannot judge your pronunciation from text. Check if your pace is steady.'
        advice['collocation']['comment'] = '本练习不代表官方成绩。'
    elif response_mode == 'verbatim':
        advice['feedback'][1]['comment'] = '你提到了 “Your pronunciation is flawless.”，可以补充当时的情境。'
        advice['edits'][0]['from'] = 'Your pronunciation is flawless.'
        advice['edits'][0]['to'] = 'The teacher gave me some encouraging feedback.'
    elif response_mode == 'oral-score':
        advice['scores'] = [7] * 4
    route.fulfill(headers=headers, json={'choices': [{'message': {'content': json.dumps(advice)}}]})


def go(action):
    page.locator('[data-do="' + action + '"]').first.click()


def ac(action):
    page.locator('[data-ac="' + action + '"]').first.click()


def width():
    for w in (320, 390, 1440):
        page.set_viewport_size({'width': w, 'height': 860})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), w


def review(skill, ai=False, fallback=False):
    ac('review' if skill == 'speaking' else 'submit')
    page.locator('.ac-busy').wait_for(state='hidden')
    panel = page.locator('.ac-evidence')
    panel.wait_for()
    badge = page.locator('.ac-pill').inner_text()
    assert ('AI 参考反馈' if ai else '示例') in badge, (badge, page.locator('#coach').inner_text()[:400])
    assert bool(page.locator('.ac-fallback').count()) == fallback
    checks = panel.locator('.ac-checks input')
    assert checks.count() == 4
    citations = page.locator('.ac-scores .ac-cite').all_text_contents()
    assert len(citations) == 4
    for i, key in enumerate(rubrics[skill]):
        code = checks.nth(i).get_attribute('value')
        assert code.startswith('bd-' + skill + '-' + key.lower() + '-') and code in citations[i]
    assert panel.locator('a').get_attribute('href').startswith('https://ielts.org/')
    assert 'col-' in panel.locator('.ac-phrase .ac-cite').inner_text()
    assert '→' in panel.locator('.ac-phrase strong').inner_text()
    assert not page.locator('#coach img').count() and not page.evaluate('!!window.hijacked')
    if fallback:
        assert '模型参考' not in page.locator('#coach').inner_text()
    checks.first.check()
    assert checks.first.is_checked()


def flags(skill):
    return page.evaluate("k => JSON.parse(localStorage.user_weakness_index).criteria[k]", skill)


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(args=['--no-sandbox'])
    context = browser.new_context(service_workers='block', locale='zh-CN')
    context.route('https://**/*', respond)
    page = context.new_page()
    page.set_default_timeout(8000)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text[:120]) if m.type == 'error' else None)
    page.goto(base, wait_until='networkidle')
    go('speaking')
    ac('p2')
    ac('timer')
    page.fill('#coach textarea', 'This is a good, good, good example.')
    ac('next')
    page.fill('#coach textarea', 'My friends agree that people is important.')
    review('speaking')
    assert 'good × 3' in page.locator('.ac-evidence').inner_text()
    assert flags('speaking') == {'FC': 0, 'LR': 1, 'GRA': 1, 'P': 0}
    width()
    go('writing')
    ac('t1')
    ac('example')
    review('writing_task1')
    assert not any(flags('writing_task1').values())
    page.locator('[data-ac^=apply]').first.click()
    assert page.locator('.ac-checks input').first.is_checked()
    page.fill('[name=draft]', prior)
    ac('t2')
    page.select_option('[name=target]', '8.0')
    page.fill('[name=draft]', 'Local people is good, good, good. <img src=x onerror="window.hijacked=true">')
    context.set_offline(True)
    review('writing_task2')
    assert 'bd-writing_task2-tr-8' in page.locator('.ac-evidence').inner_text()
    assert flags('writing_task2') == {'TR': 0, 'CC': 0, 'LR': 1, 'GRA': 1}
    assert 'people is' not in page.evaluate('localStorage.user_weakness_index')
    assert not requests
    context.set_offline(False)
    print('PASS no-key oral follow-up, Task 1 and 2, offline, local checks, edit and XSS protection')

    ac('settings')
    page.select_option('dialog [name=provider]', 'custom')
    page.fill('dialog [name=base]', mock)
    page.fill('dialog [name=model]', 'fixture')
    page.fill('dialog [name=credential]', credential)
    page.click('dialog [type=submit]')
    draft = 'Local people is concerned about traffic.'
    page.fill('[name=draft]', draft)
    review('writing_task2', ai=True)
    assert '模型参考' not in page.locator('.ac-results h2').inner_text()
    assert requests[-1]['target'] == 8
    assert 'LR 词汇运用 1 次' in requests[-1]['weaknesses']
    assert 'GRA 语法 1 次' in requests[-1]['weaknesses']
    assert 'bd-writing_task2-gra-8' in page.locator('.ac-edit').inner_text()
    assert requests[-1]['collocations'][0]['id'] in page.locator('.ac-phrase').inner_text()
    page.locator('[data-ac^=apply]').first.click()
    assert page.input_value('[name=draft]') == draft.replace('people is', 'people are')
    page.fill('[name=draft]', draft + ' Local residents often choose to walk to work.' * 32)
    review('writing_task2', ai=True)
    assert '模型参考 6.5' in page.locator('.ac-results h2').inner_text()
    width()
    print('PASS intercepted API, current answer only, cited review, applied replacement, grade gating')

    for response_mode in ['swap', 'forged', 'edit', 'quote', 'xss', 'grade', 'bad-json']:
        review('writing_task2', fallback=True)
    size = len(requests)
    context.set_offline(True)
    review('writing_task2', fallback=True)
    assert '离线' in page.locator('.ac-fallback').inner_text()
    assert size == len(requests)
    context.set_offline(False)
    print('PASS malformed, irrelevant, injected or fabricated evidence rejected, no API while offline')

    response_mode = 'hold'
    before = flags('writing_task2')
    ac('submit')
    page.locator('.ac-busy').wait_for()
    for _ in range(50):
        if held:
            break
        page.wait_for_timeout(20)
    assert held
    ac('cancel')
    page.locator('.ac-busy').wait_for(state='hidden')
    held.pop().fulfill(status=200, json={})
    assert flags('writing_task2') == before
    assert page.locator('.ac-fallback').count() == 1
    go('theme')
    go('speaking')
    rejected = ['audio', 'oral-score', 'pronunciation-en', 'grade-en', 'claim-in-rewrite',
                'claim-in-phrase', 'claim-in-reason', 'claim-in-edit', 'p-edit']
    for response_mode in rejected + ['self-check', 'verbatim', 'story', 'valid']:
        text = 'Local people is fond of going to the park.'
        if response_mode == 'verbatim':
            text += ' My teacher said, “Your pronunciation is flawless.”'
        page.fill('#coach textarea', text)
        review('speaking', ai=response_mode not in rejected, fallback=response_mode in rejected)
        if response_mode in rejected:
            assert 'flawless' not in page.locator('#coach').inner_text()
        if response_mode != 'valid':
            ac('new')
    width()
    assert 'people is → people are' in page.locator('#coach').inner_text()
    assert requests[-1]['skill'] == 'speaking'
    assert '模型参考' not in page.locator('#coach').inner_text()
    assert not unexpected and not errors, (unexpected, errors)
    print('PASS cancellation, speech feedback boundaries and widths 320, 390, 1440')
    context.close()

    # Two stale tabs must never write the other field through a target change,
    # draft edit, example, task switch, or replacement based on an old review.
    context = browser.new_context(service_workers='block')
    page = context.new_page()
    other = context.new_page()
    for tab in (page, other):
        tab.set_default_timeout(8000)
        tab.on('pageerror', lambda e: errors.append(str(e)))
        tab.goto(base, wait_until='networkidle')
        tab.locator('[data-do=speaking]').first.click()
        tab.locator('[data-do=writing]').first.click()
    other.fill('[name=draft]', 'A fresh answer from another page.')
    page.select_option('[name=target]', '5.5')
    assert page.evaluate('localStorage["ain.coach.draft2"]') == 'A fresh answer from another page.'
    page.fill('[name=prompt]', 'Is public transport a priority?')
    assert other.evaluate('localStorage["ain.coach.prompt2"]') == 'Is public transport a priority?'
    other.fill('[name=prompt]', 'Do we need new parks?')
    other.fill('[name=draft]', 'Local people is interested in public transport.')
    assert page.evaluate('localStorage["ain.coach.prompt2"]') == 'Is public transport a priority?'
    page.fill('[name=draft]', 'Keep this local draft.')
    page.locator('.ac-conflict [data-ac=latest]').wait_for()
    assert '另一页' in page.locator('.ac-conflict').inner_text()
    ac('t1')
    ac('t2')
    ac('example')
    assert page.input_value('[name=draft]') == 'Keep this local draft.'
    assert other.input_value('[name=prompt]') == 'Do we need new parks?'
    assert other.evaluate('localStorage["ain.coach.draft2"]') == 'Local people is interested in public transport.'
    page.once('dialog', lambda d: d.accept())
    ac('latest')
    review('writing_task2')
    other.fill('[name=draft]', 'The latest draft in the second tab.')
    page.locator('[data-ac^=apply]').first.click()
    assert '另一页' in page.locator('.ac-conflict').inner_text()
    assert page.input_value('[name=draft]') == 'Local people is interested in public transport.'
    assert page.evaluate('localStorage["ain.coach.draft2"]') == 'The latest draft in the second tab.'
    assert not errors, errors
    context.close()
    print('PASS concurrent drafts, target changes, field isolation, stale reviews, task switches')

    # A new profile loads just the shell. The first review happens only after
    # an offline cold reload, so retrieval cannot depend on in-memory results.
    context = browser.new_context(viewport={'width': 390, 'height': 844})
    page = context.new_page()
    page.set_default_timeout(10000)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text[:120]) if m.type == 'error' else None)
    page.goto(base, wait_until='networkidle')
    page.wait_for_function('navigator.serviceWorker.controller != null')
    context.set_offline(True)
    page.reload(wait_until='networkidle')
    go('speaking')
    page.fill('#coach textarea', 'The lake nearby is a good place to have a good picnic.')
    review('speaking')
    go('writing')
    ac('example')
    review('writing_task2')
    assert not any(flags('writing_task2').values())
    assert not errors, errors
    print('PASS PWA cold offline reload, first speaking and writing retrieval')
    browser.close()
