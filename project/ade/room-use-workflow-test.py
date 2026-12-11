"""Playwright proof against the built room-use entry, with fresh Chrome profiles.
Run from the repository root. Only the supplied static files can answer requests.
"""
import argparse
import hashlib
import json
import subprocess
from contextlib import contextmanager
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

KEY = 'ovid-room-use-draft/1'
STUDY = 'GROUND/G-STUDY'
CLOAK = 'GROUND/G-CLOAK'
READING = 'dry-reading-room'
STAGES = {'studyRoomKit', 'studyLighting', 'studyLightingLining', 'occupiedServices'}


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
def pending_keep(page):
    """Queue Keep behind a real Web Lock, then wait for the queue to drain."""
    page.evaluate("""key => {
        navigator.locks.request(key, () => new Promise(resolve => { window.releaseLock = resolve }))
    }""", KEY)
    page.wait_for_function('typeof window.releaseLock === "function"')
    page.locator('#commit').click()
    expect(page.locator('#commit')).to_be_disabled()
    try:
        yield
    finally:
        page.evaluate("""key => { window.releaseLock(); return navigator.locks.request(key, () => {}) }""", KEY)


def reject_during_keep(page, receipt):
    # Even a failed import supersedes a queued save. The existing review is still inspectable.
    with pending_keep(page):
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


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, required=True)
    parser.add_argument('--chrome', help='Path to Google Chrome or Chrome for Testing shell')
    parser.add_argument('--evidence', type=Path, required=True)
    args = parser.parse_args()
    out = args.evidence
    out.mkdir(parents=True, exist_ok=True)
    origin = 'http://localhost/'
    files = {f.relative_to(args.dist).as_posix(): f for f in args.dist.rglob('*') if f.is_file()}
    assert 'room-use.html' in files
    errors, requests, checks = [], set(), []

    def serve(route):
        url = route.request.url
        name = url.removeprefix(origin)
        if route.request.method == 'GET' and name in files:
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
        chrome = pw.chromium.launch(executable_path=args.chrome) if args.chrome else pw.chromium.launch(channel='chrome')

        def fresh(width=1440):
            page = chrome.new_page(viewport={'width': width, 'height': 1000})
            page.on('pageerror', lambda exc: errors.append(str(exc)))
            page.route('**/*', serve)
            page.goto(origin + 'room-use.html')
            expect(page.locator('#plan svg')).to_be_visible()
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
        page.locator('#undo').click()
        expect(page.locator('#review-panel')).to_be_hidden()
        expect(page.locator('#receipt')).to_be_empty()
        expect(page.locator('#room-use')).to_have_value('study')
        assert stored(page) is None
        plan(page, 'Study')
        capture(page, '03-undo')
        review(page)
        assert json.loads(page.locator('#receipt').text_content()) == receipt
        page.locator('#commit').click()
        expect(page.locator('#export')).to_be_enabled()
        saved = stored(page)
        assert json.loads(saved)['intent'] == after['intent']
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
        assert json.loads(stored(clean))['intent'] == draft

        assert receipt == native['review'], 'Browser and native compiler disagree'
        checks.append('native-replay')
        # A valid Study choice would change the kept value if any negative case slipped through.
        change = before['intent']
        for name, value in [
            ('malformed', '{'),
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
        with pending_keep(late):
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
        chrome.close()
        assert not errors, errors
        assert requests == set(files), 'Stage contains unexercised assets'
        result = dict(chrome=chrome.version, checks=checks, sourceRevision=draft['sourceRevision'],
                      assets={name: hashlib.sha256(files[name].read_bytes()).hexdigest()
                              for name in sorted(requests)})
        (out / 'results.json').write_text(json.dumps(result, indent=2))
        print(json.dumps(result, indent=2))


if __name__ == '__main__':
    main()
