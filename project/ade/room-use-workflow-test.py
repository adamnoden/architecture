"""Compare native Study receipts with fresh Chrome sessions on the static entry."""
import argparse
import hashlib
import json
import os
import subprocess
from contextlib import contextmanager
from pathlib import Path
from urllib.request import urlopen

from playwright.sync_api import TimeoutError, expect, sync_playwright

KEY = 'ovid-room-use-draft/1'
STUDY = 'GROUND/G-STUDY'
CLOAK = 'GROUND/G-CLOAK'
READING = 'dry-reading-room'
STAGES = {'studyRoomKit', 'studyLighting', 'studyLightingLining', 'occupiedServices'}
LIVE_ORIGIN = 'https://adamnoden.github.io/architecture/'
HISTORY = ('#draft-undo', '#draft-redo', '#draft-reset')


def native_comparison():
    """Compile from source again, independently of the JS embedded in the stage."""
    return json.loads(subprocess.check_output(['node', '--import', 'tsx', '--input-type=module', '-e', """
        import assert from 'node:assert/strict'
        import {sha256SemanticFingerprint as digest} from './compiler/core/identity.ts'
        import {readGeorgianDesignSnapshot} from './compiler/reference-house/current-design/georgian-source.ts'
        import {prepareRoomUseComparison} from './compiler/reference-house/room-use/comparison.ts'
        import {compileRoomUseSchedule, roomUseIntent, roomUseReservations} from './compiler/reference-house/room-use/intent.ts'
        import {compileRoomUseEvidence} from './compiler/reference-house/room-use/evidence.ts'
        const design = readGeorgianDesignSnapshot()
        const basis = await prepareRoomUseComparison(design)
        function evaluate(use) {
          const intent = roomUseIntent(basis.sourceRevision, use)
          const schedule = compileRoomUseSchedule(basis, intent)
          return {intent, schedule, evidence: compileRoomUseEvidence(basis, intent)}
        }
        const other = structuredClone(design)
        other.storeys.GROUND.rooms.find(r => r.id === 'GROUND/G-STUDY').boxes[0].width -= 10
        await assert.rejects(prepareRoomUseComparison(other), /Snapshot differs/)
        const {sourceRevision, ...projection} = basis
        const stale = digest({...projection, acceptedPlanDigest:digest(other), reservations:roomUseReservations(other)})
        assert.notEqual(stale, sourceRevision)
        const source = {plan:design.source.id, acceptedPlanDigest:digest(design),
          sourceBindingsDigest:basis.sourceBindingsDigest, documentDigest:basis.documentDigest}
        console.log(JSON.stringify({stale, review:{source, before:evaluate('study'), proposed:evaluate('dry-reading-room')}}))
    """]))


def stored(page):
    return page.evaluate('key => localStorage.getItem(key)', KEY)


def write_raw(page, raw):
    page.evaluate('([key, value]) => localStorage.setItem(key, value)', [KEY, raw])


def read_deployed(paths, commit, tree):
    with urlopen(LIVE_ORIGIN + 'dataplate.json', timeout=20) as response:
        build = json.load(response)['build']
    assert (build['commit'], build['tree']) == (commit, tree), build
    hashes = {}
    for name, path in paths.items():
        with urlopen(LIVE_ORIGIN + name, timeout=20) as response:
            assert response.geturl() == LIVE_ORIGIN + name, name
            hashes[name] = hashlib.sha256(response.read()).hexdigest()
        assert hashes[name] == hashlib.sha256(path.read_bytes()).hexdigest(), name
    return {'commit': commit, 'tree': tree, 'assets': hashes}


def controls_disabled(page, *selectors):
    for selector in selectors:
        expect(page.locator(selector)).to_be_disabled()


def show_use(page, mode, use):
    status = page.locator('#plan-status')
    expect(status).to_have_attribute('data-mode', mode)
    expect(status).to_have_attribute('data-use', use)


def history_action(page, selector, key='Enter'):
    button = page.locator(selector)
    expect(button).to_be_enabled()
    button.focus()
    button.press(key)


def keep(page, use=READING):
    review(page, use)
    page.locator('#commit').click()
    show_use(page, 'kept', use)
    expect(page.locator('#export')).to_be_enabled()
    raw = stored(page)
    assert raw is not None and isinstance(json.loads(raw), dict)
    return raw


def updated_checkpoint(page, old):
    page.wait_for_function('([key, old]) => { const raw = localStorage.getItem(key); return raw !== null && raw !== old }',
                           arg=[KEY, old])
    raw = stored(page)
    assert raw is not None and raw != old and isinstance(json.loads(raw), dict)
    return raw


def geometry(page):
    """Compare the browser's actual drawing primitives, including transforms."""
    return page.locator('#plan svg').evaluate("""svg => [
        svg.getAttribute('viewBox'),
        ...Array.from(svg.querySelectorAll('path,line,polyline,polygon,rect,circle,ellipse,use'),
        n => [n.tagName, ...Array.from('abcdef', k => n.getCTM()[k]), ...Array.from(n.attributes,
        a => [a.name, a.value]).filter(([name]) =>
        /^(d|x|y|x1|x2|y1|y2|points|width|height|r|rx|ry|cx|cy|href)$/.test(name))])
    ]""")


def review(page, use=READING):
    page.locator('#room-use').select_option(use)
    page.locator('#review').click()
    expect(page.locator('#review-panel')).to_be_visible()


def upload(page, payload):
    with page.expect_file_chooser() as chooser:
        page.locator('#import').click()
    chooser.value.set_files(payload)


@contextmanager
def pending_change(page, selector='#commit'):
    """Queue a draft action behind a real Web Lock, then drain the queue."""
    page.evaluate("""key => {
        navigator.locks.request(key, () => new Promise(resolve => { window.releaseLock = resolve }))
    }""", KEY)
    page.wait_for_function('typeof window.releaseLock === "function"')
    history_action(page, selector)
    expect(page.locator(selector)).to_be_disabled()
    try:
        yield
    finally:
        page.evaluate("""key => { window.releaseLock(); return navigator.locks.request(key, () => {}) }""", KEY)


def reject_during_keep(page, receipt):
    # Even a failed import supersedes a queued save. The existing review is still inspectable.
    with pending_change(page):
        upload(page, dict(name='bad.json', mimeType='application/json', buffer=b'{'))
        expect(page.locator('#error')).to_contain_text('Import rejected')
    expect(page.locator('#commit')).to_be_enabled()
    assert stored(page) is None
    assert json.loads(page.locator('#receipt').text_content()) == receipt


def reject_corrupt_restore(page, receipt):
    page.evaluate("key => localStorage.setItem(key, '{')", KEY)
    page.locator('#restore').click()
    expect(page.locator('#error')).to_contain_text('Restore failed')
    expect(page.locator('#review-panel')).to_be_visible()
    expect(page.locator('#commit')).to_be_disabled()
    assert stored(page) == '{'
    assert json.loads(page.locator('#receipt').text_content()) == receipt


def prove_committed_history(page):
    page.locator('#find-study').click()
    show_use(page, 'accepted', 'study')
    controls_disabled(page, *HISTORY, '#export')
    initial = keep(page)
    controls_disabled(page, '#draft-redo')
    history_action(page, '#draft-undo', 'Space')
    show_use(page, 'accepted', 'study')
    controls_disabled(page, '#draft-undo', '#export')
    undone = updated_checkpoint(page, initial)
    page.reload()
    page.locator('#find-study').click()
    show_use(page, 'accepted', 'study')
    assert stored(page) == undone
    history_action(page, '#draft-redo')
    show_use(page, 'kept', READING)
    assert updated_checkpoint(page, undone) != initial
    keep(page, 'study')
    keep(page)
    history_action(page, '#draft-undo')
    show_use(page, 'kept', 'study')
    expect(page.locator('#draft-redo')).to_be_enabled()
    branch = keep(page)
    controls_disabled(page, '#draft-redo')
    review(page, 'study')
    history_action(page, '#undo')
    show_use(page, 'kept', READING)
    expect(page.locator('#review-panel')).to_be_hidden()
    assert stored(page) == branch
    history_action(page, '#draft-reset')
    show_use(page, 'accepted', 'study')
    controls_disabled(page, *HISTORY, '#export')
    reset = updated_checkpoint(page, branch)
    page.reload()
    show_use(page, 'accepted', 'study')
    controls_disabled(page, *HISTORY, '#export')
    assert stored(page) == reset


def prove_stale_reset(old, other):
    old.locator('#find-study').click()
    earlier = keep(old)
    other.reload()
    other.locator('#find-study').click()
    history_action(other, '#draft-undo')
    show_use(other, 'accepted', 'study')
    history_action(other, '#draft-redo')
    show_use(other, 'kept', READING)
    latest = updated_checkpoint(other, earlier)
    history_action(old, '#draft-reset')
    controls_disabled(old, *HISTORY, '#export')
    expect(old.locator('#notice')).to_contain_text('Another tab')
    assert stored(old) == latest
    history_action(old, '#restore')
    show_use(old, 'kept', READING)
    assert stored(old) == latest


def prove_stale_export(old, other):
    old.locator('#find-study').click()
    first = keep(old)
    other.reload()
    other.locator('#find-study').click()
    latest = keep(other, 'study')
    assert first != latest and stored(old) == latest
    try:
        with old.expect_download(timeout=700):
            old.locator('#export').click()
    except TimeoutError:
        pass
    else:
        raise AssertionError('An old tab exported a superseded Study draft.')
    controls_disabled(old, '#export', *HISTORY)
    expect(old.locator('#receipt')).to_be_empty()
    assert stored(old) == latest
    history_action(old, '#restore')
    show_use(old, 'kept', 'study')


def prove_corrupt_reset(old, other):
    first = '{"unreadable":'
    write_raw(other, first)
    history_action(old, '#restore')
    expect(old.locator('#error')).to_contain_text('Restore failed')
    assert stored(old) == first
    controls_disabled(old, '#draft-undo', '#draft-redo', '#export')
    expect(old.locator('#draft-reset')).to_be_enabled()
    history_action(other, '#restore')
    expect(other.locator('#error')).to_contain_text('Restore failed')
    history_action(other, '#draft-reset')
    show_use(other, 'accepted', 'study')
    latest = updated_checkpoint(other, first)
    history_action(old, '#draft-reset')
    expect(old.locator('#notice')).to_contain_text('Another tab')
    controls_disabled(old, *HISTORY, '#export')
    assert stored(old) == latest
    history_action(old, '#restore')
    show_use(old, 'accepted', 'study')
    assert stored(old) == latest
    second = '{'
    write_raw(other, second)
    history_action(old, '#restore')
    expect(old.locator('#error')).to_contain_text('Restore failed')
    assert stored(old) == second
    history_action(old, '#draft-reset')
    show_use(old, 'accepted', 'study')
    assert updated_checkpoint(old, second) != latest


def prove_legacy_recovery(page, intent, stale_revision):
    portable = dict(intent, sourceRevision=stale_revision)
    upload(page, dict(name='old-source.json', mimeType='application/json', buffer=json.dumps(portable).encode()))
    expect(page.locator('#error')).to_contain_text('Import rejected')
    controls_disabled(page, '#draft-reset')
    assert stored(page) is None
    legacy = dict(schema='ade-room-use-checkpoint/1',
                  checkpointId='cbc03c68-a034-41b4-8f28-bd51cba8f1dc', intent=portable)
    expired = json.dumps(legacy)
    write_raw(page, expired)
    page.reload()
    expect(page.locator('#error')).to_contain_text('Restore failed')
    controls_disabled(page, '#draft-undo', '#draft-redo', '#export')
    assert stored(page) == expired
    history_action(page, '#draft-reset')
    show_use(page, 'accepted', 'study')
    updated_checkpoint(page, expired)
    legacy['intent'] = intent
    valid = json.dumps(legacy)
    write_raw(page, valid)
    page.reload()
    page.locator('#find-study').click()
    show_use(page, 'kept', READING)
    assert stored(page) == valid
    controls_disabled(page, '#draft-undo', '#draft-redo')
    keep(page, 'study')
    history_action(page, '#draft-undo')
    show_use(page, 'kept', READING)
    history_action(page, '#draft-redo')
    show_use(page, 'kept', 'study')
    updated_checkpoint(page, valid)


def prove_withdrawn_kept_receipt(page):
    page.locator('#find-study').click()
    keep(page)
    review(page, 'study')
    receipt = json.loads(page.locator('#receipt').text_content())
    assert receipt['before']['intent']['use'] == READING
    write_raw(page, '{')
    history_action(page, '#restore')
    expect(page.locator('#error')).to_contain_text('Restore failed')
    expect(page.locator('#review-panel')).to_be_hidden()
    expect(page.locator('#receipt')).to_be_empty()
    show_use(page, 'accepted', 'study')
    controls_disabled(page, '#commit', '#export', '#draft-undo', '#draft-redo')
    assert stored(page) == '{'


def prove_summary_focus(old, other):
    old.locator('#find-study').click()
    keep(old)
    summary = old.locator('#kept-evidence summary')
    summary.focus()
    expect(summary).to_be_focused()
    other.reload()
    other.locator('#find-study').click()
    latest = keep(other, 'study')
    expect(old.locator('#restore')).to_be_focused()
    expect(old.locator('#kept-evidence')).to_be_hidden()
    assert stored(old) == latest


def prove_pending_keep_success(page, deliberate_move=False):
    page.locator('#find-study').click()
    review(page)
    before = stored(page)
    assert before is None
    with pending_change(page, '#commit'):
        if deliberate_move:
            find_study = page.locator('#find-study')
            find_study.focus()
            expect(find_study).to_be_focused()
        assert stored(page) == before
    assert stored(page) not in (None, before)
    show_use(page, 'kept', READING)
    expect(page.locator('#find-study' if deliberate_move else '#draft-status')).to_be_focused()


def prove_pending_focus(old, other, selector, deliberate_move=False):
    old.locator('#find-study').click()
    keep(old)
    later = keep(old, 'study')
    history_action(old, '#draft-undo')
    show_use(old, 'kept', READING)
    if selector == '#commit':
        review(old, 'study')
    with pending_change(old, selector):
        if deliberate_move:
            old.locator('#find-study').focus()
        # Reuse a valid checkpoint from a second tab while the first tab waits.
        write_raw(other, later)
        expect(old.locator('#notice')).to_contain_text('Another tab')
        expect(old.locator('#find-study' if deliberate_move else '#restore')).to_be_focused()
    assert stored(old) == later
    controls_disabled(old, *HISTORY, '#commit', '#export')


HOLD_WORKER_REPLIES = """(() => {
    const NativeWorker = window.Worker;
    window.reviewWorkers = [];
    window.reviewReplies = [];
    window.Worker = class extends NativeWorker {
        constructor(...args) {
            super(...args);
            window.reviewWorkers.push(this);
        }
        addEventListener(type, listener, options) {
            if (type !== 'message') return super.addEventListener(type, listener, options);
            return super.addEventListener(type, event => {
                window.reviewReplies.push(change => listener(change
                    ? new MessageEvent('message', {data: change(structuredClone(event.data))})
                    : event));
            }, options);
        }
    };
})();"""


def prove_review_worker_lifecycle(page, portable):
    """Delay genuine Worker replies and inject a fatal failure after a draft is kept."""
    def start(use):
        page.locator('#room-use').select_option(use)
        page.locator('#review').click()

    def wait_reply(index):
        page.wait_for_function('index => window.reviewReplies.length > index', arg=index)

    def deliver(index):
        page.evaluate('async index => { window.reviewReplies[index](); await Promise.resolve(); }', index)

    panel = page.locator('#review-panel')
    page.locator('#find-study').click()
    start(READING)
    wait_reply(0)
    page.locator('#undo').click()
    deliver(0)
    expect(panel).to_be_hidden()
    expect(page.locator('#receipt')).to_be_empty()
    show_use(page, 'accepted', 'study')
    assert stored(page) is None

    start(READING)
    wait_reply(1)
    upload(page, portable)
    wait_reply(2)
    deliver(1)
    expect(panel).to_be_hidden()
    page.locator('#find-study').focus()
    deliver(2)
    expect(panel).to_be_visible()
    expect(page.locator('#find-study')).to_be_focused()
    show_use(page, 'proposed', READING)
    assert stored(page) is None
    page.locator('#commit').click()
    show_use(page, 'kept', READING)
    kept = stored(page)
    assert kept is not None

    start('study')
    wait_reply(3)
    page.evaluate("""() => window.reviewWorkers[0].dispatchEvent(
        new ErrorEvent('error', {message: 'Test review worker failure'}))""")
    expect(page.locator('#error')).to_contain_text('Test review worker failure')
    expect(panel).to_be_hidden()
    show_use(page, 'kept', READING)
    assert stored(page) == kept
    page.locator('#review').click()
    wait_reply(4)
    assert page.evaluate('window.reviewWorkers.length') == 2
    page.evaluate("""() => window.reviewReplies[4](reply => {
        reply.review.schedule.study.nominalAreaM2 += 1;
        return reply;
    })""")
    expect(page.locator('#error')).to_contain_text('does not match the selected room use and source revision')
    expect(panel).to_be_hidden()
    assert stored(page) == kept
    page.locator('#review').click()
    wait_reply(5)
    deliver(5)
    expect(panel).to_be_visible()
    show_use(page, 'proposed', 'study')
    assert stored(page) == kept


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, required=True)
    parser.add_argument('--chrome', help='Path to Google Chrome or Chrome for Testing shell')
    parser.add_argument('--evidence', type=Path, required=True)
    parser.add_argument('--deployed-commit')
    parser.add_argument('--deployed-tree')
    args = parser.parse_args()
    out = args.evidence
    out.mkdir(parents=True, exist_ok=True)
    live = bool(args.deployed_commit or args.deployed_tree)
    if live and not (args.deployed_commit and args.deployed_tree):
        parser.error('Deployed proof requires both commit and tree.')
    origin = LIVE_ORIGIN if live else 'http://localhost/architecture/'
    files = {f.relative_to(args.dist).as_posix(): f for f in args.dist.rglob('*') if f.is_file()}
    assert 'room-use.html' in files
    deployed = read_deployed(files, args.deployed_commit, args.deployed_tree) if live else None
    errors, requests, checks = [], set(), []

    def record_deployed(request):
        name = request.url.removeprefix(origin)
        if name not in files:
            return
        try:
            response = request.response()
            assert response and response.status == 200 and request.redirected_from is None
            digest = hashlib.sha256(response.body()).hexdigest()
            assert digest == deployed['assets'][name], digest
        except Exception as error:
            errors.append(f'Chrome response for {name} disagrees with deployment: {error!s}')
        else:
            requests.add(name)

    def serve(route):
        url = route.request.url
        name = url.removeprefix(origin)
        if route.request.method == 'GET' and url.startswith(origin) and name in files:
            if live:
                route.continue_()
            else:
                requests.add(name)
                route.fulfill(path=files[name])
        else:
            errors.append(url)
            route.abort()

    def capture(page, name):
        page.screenshot(path=out / (name + '.png'), full_page=True)
        checks.append(name)

    def plan(page, label):
        expect(page.locator('#study-label')).to_have_text(label)
        expect(page.locator('#cloak-label')).to_have_text('Cloak')
        assert geometry(page) == initial_plan
        assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')

    native = native_comparison()
    with sync_playwright() as pw:
        settings = {'executable_path': args.chrome} if args.chrome else {'channel': 'chrome'}
        if live and (proxy := os.environ.get('HTTPS_PROXY')):
            settings['proxy'] = {'server': proxy}
        chrome = pw.chromium.launch(**settings)

        def fresh(width=1440, *, context=None, init=None, empty=True):
            if context is None:
                context = chrome.new_context(viewport={'width': width, 'height': 1000}, service_workers='block')
                context.route('**/*', serve)
            page = context.new_page()
            if init:
                page.add_init_script(init)
            page.on('pageerror', lambda exc: errors.append(str(exc)))
            if live:
                page.on('requestfinished', record_deployed)
            page.goto(origin + 'room-use.html')
            expect(page.locator('#plan svg')).to_be_visible()
            if empty:
                assert stored(page) is None
            return page

        page = fresh()
        initial_plan = geometry(page)
        assert len(initial_plan) > 2
        plan(page, 'Study')
        capture(page, '01-open')
        page.keyboard.press('Tab')
        expect(page.locator('#find-study')).to_be_focused()
        page.keyboard.press('Tab')
        target = page.locator('#study-target')
        expect(target).to_be_focused()
        expect(target).to_have_attribute('data-room-id', STUDY)
        target.press('Enter')
        expect(page.locator('#room-heading')).to_be_focused()
        review(page)
        plan(page, 'Reading room')
        assert stored(page) is None
        receipt = json.loads(page.locator('#receipt').text_content())
        before, after = receipt['before'], receipt['proposed']
        assert before['schedule']['study']['boxes'] == after['schedule']['study']['boxes']
        assert before['schedule']['cloak'] == after['schedule']['cloak']
        assert after['schedule']['cloak']['id'] == CLOAK
        expect(page.locator(f'#schedule-rows [data-room-id="{STUDY}"] td').nth(0)).to_have_text('Study')
        expect(page.locator(f'#schedule-rows [data-room-id="{STUDY}"] td').nth(1)).to_have_text('Reading room')
        expect(page.locator(f'#schedule-rows [data-room-id="{CLOAK}"] td').nth(1)).to_have_text('Cloak')
        for stage in STAGES:
            row = page.locator(f'#evidence-rows tr[data-evidence-id="{stage}"]')
            expect(row).to_be_visible()
            expect(row.locator('td')).to_have_text(['Comparison only', 'Withdrawn'])
        (out / 'review.json').write_text(json.dumps(receipt, indent=2))
        (out / 'native.json').write_text(json.dumps(native['review'], indent=2))
        capture(page, '02-review')
        expect(page.locator('#undo')).to_have_text('Discard proposal')
        page.locator('#undo').click()
        expect(page.locator('#review-panel')).to_be_hidden()
        expect(page.locator('#receipt')).to_be_empty()
        expect(page.locator('#room-use')).to_have_value('study')
        assert stored(page) is None
        plan(page, 'Study')
        capture(page, '03-discard-proposal')
        review(page)
        assert json.loads(page.locator('#receipt').text_content()) == receipt
        page.locator('#commit').click()
        expect(page.locator('#export')).to_be_enabled()
        saved = stored(page)
        assert saved is not None and isinstance(json.loads(saved), dict)
        plan(page, 'Reading room')
        capture(page, '04-kept')
        page.reload()
        plan(page, 'Reading room')
        assert stored(page) == saved
        page.locator('#kept-evidence summary').click()
        expect(page.locator('#kept-evidence-rows li')).to_have_count(len(STAGES))
        for item in page.locator('#kept-evidence-rows li').all():
            expect(item).to_contain_text('Withdrawn')
        capture(page, '05-reload')
        page.locator('#find-study').click()
        review(page, 'study')
        plan(page, 'Study')
        page.locator('#restore').click()
        plan(page, 'Reading room')
        expect(page.locator('#review-panel')).to_be_hidden()
        assert stored(page) == saved
        checks.append('restore-kept')
        with page.expect_download() as download:
            page.locator('#export').click()
        portable = out / 'reading-room.json'
        download.value.save_as(portable)
        draft = json.loads(portable.read_text())
        assert draft == after['intent'] == dict(schema='current-room-use/1', roomId=STUDY,
                                              use=READING, sourceRevision=before['intent']['sourceRevision'])

        clean = fresh()
        upload(clean, portable)
        expect(clean.locator('#review-panel')).to_be_visible()
        assert stored(clean) is None
        assert json.loads(clean.locator('#receipt').text_content()) == receipt
        plan(clean, 'Reading room')
        capture(clean, '06-clean-import')
        clean.locator('#commit').click()
        expect(clean.locator('#export')).to_be_enabled()
        show_use(clean, 'kept', READING)
        assert stored(clean) is not None

        assert receipt == native['review'], 'Browser and native compiler disagree'
        checks.append('native-replay')
        # A valid Study choice would change the kept value if any negative case slipped through.
        change = before['intent']
        for name, value in [
            ('malformed', '{'),
            ('escaped-duplicate', '{"use":"study",' + json.dumps(after['intent']).replace('"use"', r'"us\u0065"')[1:]),
            ('unsupported-use', dict(change, use='bedroom')),
            ('wrong-room', dict(change, roomId=CLOAK)),
            ('wrong-source', dict(change, sourceRevision=native['stale'])),
            ('stale-evidence', dict(change, evidence=after['evidence'])),
            ('forged-result', dict(change, receipt={'status': 'approved'})),
        ]:
            page.reload()
            plan(page, 'Reading room')
            data = value if isinstance(value, str) else json.dumps(value)
            upload(page, dict(name=name + '.json', mimeType='application/json', buffer=data.encode()))
            expect(page.locator('#error')).to_contain_text('Import rejected')
            expect(page.locator('#review-panel')).to_be_hidden()
            assert stored(page) == saved
            plan(page, 'Reading room')
            checks.append(name)

        # Real Web Lock contention lets Undo invalidate an in-flight Keep.
        late = fresh()
        late.locator('#find-study').click()
        review(late)
        with pending_change(late):
            late.locator('#undo').click()
        assert stored(late) is None
        plan(late, 'Study')
        checks.append('undo-while-keep-pending')

        # A rejected file or unreadable checkpoint must not erase a pending review.
        late.reload()
        late.locator('#find-study').click()
        review(late)
        reject_during_keep(late, receipt)
        checks.append('malformed-import-while-keep-pending')
        late.reload()
        late.locator('#find-study').click()
        review(late)
        upload(late, dict(name='bad.json', mimeType='application/json', buffer=b'{'))
        expect(late.locator('#error')).to_contain_text('Import rejected')
        assert stored(late) is None
        expect(late.locator('#commit')).to_be_enabled()
        assert json.loads(late.locator('#receipt').text_content()) == receipt
        reject_corrupt_restore(late, receipt)
        plan(late, 'Reading room')
        checks.append('review-preserved-on-rejection')
        late.reload()
        expect(late.locator('#error')).to_contain_text('Restore failed')
        late.locator('#find-study').click()
        review(late)
        expect(late.locator('#commit')).to_be_disabled()
        assert stored(late) == '{'
        checks.append('malformed-local-draft')
        narrow = fresh(width=390)
        narrow_plan = geometry(narrow)
        narrow.locator('#find-study').click()
        review(narrow)
        assert geometry(narrow) == narrow_plan
        assert not narrow.evaluate('document.documentElement.scrollWidth > innerWidth')
        assert json.loads(narrow.locator('#receipt').text_content()) == receipt
        capture(narrow, '07-narrow-review')
        prove_committed_history(fresh())
        checks.append('kept-history-with-keyboard-branch-reset')
        for proof in (prove_stale_reset, prove_corrupt_reset, prove_stale_export):
            with chrome.new_context(service_workers='block') as context:
                context.route('**/*', serve)
                old = fresh(context=context, init="window.addEventListener('storage', event => event.stopImmediatePropagation())")
                proof(old, fresh(context=context))
            checks.append(proof.__name__)
        with chrome.new_context(service_workers='block') as context:
            context.route('**/*', serve)
            prove_summary_focus(fresh(context=context), fresh(context=context))
        checks.append('kept-evidence-summary-focus-recovers-to-restore')
        for deliberate in (False, True):
            prove_pending_keep_success(fresh(), deliberate)
            checks.append('focus-during-successful-pending-keep' + ('-moved-by-user' if deliberate else ''))

        for selector, deliberate in [(name, False) for name in ('#commit', *HISTORY)] + [('#commit', True)]:
            with chrome.new_context(service_workers='block') as context:
                context.route('**/*', serve)
                prove_pending_focus(fresh(context=context), fresh(context=context), selector, deliberate)
            checks.append(f'focus-during-pending-{selector[1:]}' + ('-moved-by-user' if deliberate else ''))
        prove_review_worker_lifecycle(fresh(init=HOLD_WORKER_REPLIES), portable)
        checks.append('review-worker-stale-reply-focus-and-restart')
        prove_legacy_recovery(fresh(), after['intent'], native['stale'])
        checks.append('old-source-portable-versus-held-local-recovery')
        prove_withdrawn_kept_receipt(fresh())
        checks.append('corrupt-kept-basis-withdraws-dependant-receipt')
        denied = fresh(init="""window.studyWriteAttempts = 0;
            const read = Storage.prototype.getItem;
            const write = Storage.prototype.setItem;
            Storage.prototype.getItem = function (key) {
                if (key === 'ovid-room-use-draft/1') throw new DOMException('Denied', 'SecurityError');
                return read.call(this, key);
            };
            Storage.prototype.setItem = function (key, value) {
                if (key === 'ovid-room-use-draft/1') window.studyWriteAttempts += 1;
                return write.call(this, key, value);
            };""", empty=False)
        expect(denied.locator('#error')).to_contain_text('Restore failed')
        controls_disabled(denied, *HISTORY, '#export')
        denied.locator('#draft-reset').dispatch_event('click')
        assert denied.evaluate('window.studyWriteAttempts') == 0
        checks.append('denied-read-has-no-reset-authority')
        version = chrome.version
        chrome.close()
        assert not errors, errors
        assert requests == set(files), 'Stage contains unexercised assets'
        if live:
            assert read_deployed(files, args.deployed_commit, args.deployed_tree) == deployed
        result = dict(chrome=version, checks=checks, sourceRevision=draft['sourceRevision'], deployed=deployed,
                      assets={name: hashlib.sha256(files[name].read_bytes()).hexdigest()
                              for name in sorted(requests)})
        (out / 'results.json').write_text(json.dumps(result, indent=2))
        print(json.dumps(result, indent=2))


if __name__ == '__main__':
    main()
