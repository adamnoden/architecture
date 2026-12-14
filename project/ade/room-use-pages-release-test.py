"""Prove guarded Study assembly against rendered ordinary Pages output."""
from hashlib import sha256
from html.parser import HTMLParser
from importlib.util import module_from_spec, spec_from_file_location
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[2]
TOOL = ROOT / 'scripts/assemble-study-room-use-pages.py'
DOOR_TOOL = ROOT / 'scripts/assemble-family-bath-pages.py'
REFERENCE_HOUSE = Path('reference-house/index.html')
READER_PAGES = ('index.html', REFERENCE_HOUSE.as_posix(), 'drawings.html', 'reading-guide.html')
PDF_NAMES = ('ovids-house.pdf', 'ovids-house-primer.pdf')
ADMISSION = 'OVID_STUDY_ROOM_USE_PAGES_ADMITTED'
HREF = '/architecture/room-use.html'
MARKER = 'data-study-room-use-preview'


def inventory(folder):
    return {path.relative_to(folder).as_posix(): sha256(path.read_bytes()).hexdigest()
            for path in sorted(folder.rglob('*')) if path.is_file()}


class StudyLinks(HTMLParser):
    def __init__(self, text):
        super().__init__()
        self.links = []
        self.feed(text)

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if tag == 'a' and (MARKER in values or (values.get('href') or '').endswith('room-use.html')):
            self.links.append(values)


def inspect_links(site, enabled):
    for name in READER_PAGES:
        links = StudyLinks((site / name).read_text()).links
        if name != REFERENCE_HOUSE.as_posix() or not enabled:
            assert not links, (name, links)
            continue
        assert len(links) == 1, (name, links)
        assert links[0].get(MARKER) == 'true' and links[0].get('href') == HREF, links
        assert links[0].get('target') == '_self', links


def add_pdf_sentinels(site):
    for name in PDF_NAMES:
        with (site / name).open('xb') as pdf:
            pdf.write(f'Study assembly proof sentinel only: {name}\n'.encode())


def render_site(site, env):
    subprocess.run(['npm', 'run', 'docs:build', '--', '--outDir', str(site)], cwd=ROOT, env=env, check=True)
    add_pdf_sentinels(site)


def reader_fixture(site, html):
    (site / 'assets').mkdir(parents=True)
    page = site / REFERENCE_HOUSE
    page.parent.mkdir()
    page.write_text(html)
    add_pdf_sentinels(site)
    return site


def expect_unchanged_rejection(site, operation, label, reason):
    before = inventory(site)
    try:
        operation()
    except ValueError as error:
        assert reason in str(error), (label, error)
    else:
        raise AssertionError(f'{label} passed Study Pages assembly.')
    assert inventory(site) == before, f'{label} changed ordinary artifacts.'


def git_value(argument):
    return subprocess.check_output(['git', 'rev-parse', argument], cwd=ROOT, text=True).strip()


def prove(review, receipt):
    spec = spec_from_file_location('study_pages_assembly', TOOL)
    guard = module_from_spec(spec)
    spec.loader.exec_module(guard)
    expected = {path.as_posix(): digest for path, digest in guard.PINS.items()}
    reviewed = inventory(review)
    assert len(reviewed) == 3 and 'room-use.html' in reviewed, reviewed
    assert sum(p.startswith('assets/room-use-') and p.endswith('.js') for p in reviewed) == 1, reviewed
    assert sum(p.startswith('assets/room-use-') and p.endswith('.css') for p in reviewed) == 1, reviewed
    enabled = guard.admitted(guard.GATE)
    if enabled or expected:
        assert reviewed == expected, 'Chrome candidate differs from the exact Study release pins.'
    family = subprocess.check_output([sys.executable, str(DOOR_TOOL), '--print-admission'], cwd=ROOT, text=True).strip()
    assert family in {'false', 'true'}, family
    env = os.environ.copy()
    env['OVID_FAMILY_BATH_PAGES_ADMITTED'] = family

    with tempfile.TemporaryDirectory(prefix='study-pages-proof-') as tmp:
        area = Path(tmp)
        on_gate, off_gate, missing_gate = (area / name for name in ('on.json', 'off.json', 'missing.json'))
        on_gate.write_text('{"admitted":true}\n')
        off_gate.write_text('{"admitted":false}\n')
        bad_gate = area / 'duplicate.json'
        bad_gate.write_text('{"admitted":false,"admitted":true}\n')

        ordinary = area / 'ordinary'
        render_site(ordinary, dict(env, **{ADMISSION: 'true' if enabled else 'false'}))
        inspect_links(ordinary, enabled)
        subprocess.run([sys.executable, str(DOOR_TOOL), str(ordinary)], cwd=ROOT, check=True)
        baseline = inventory(ordinary)
        assert ('door.html' in baseline) == (family == 'true')
        assert not (baseline.keys() & reviewed.keys())
        subprocess.run([sys.executable, str(TOOL), str(ordinary)], cwd=ROOT, check=True)
        assert inventory(ordinary) == baseline | (expected if enabled else {})

        default, off = area / 'default', area / 'off-site'
        default_env = env.copy()
        default_env.pop(ADMISSION, None)
        render_site(default, default_env)
        render_site(off, dict(env, **{ADMISSION: 'false'}))
        for site, gate in ((default, missing_gate), (off, off_gate)):
            inspect_links(site, False)
            before = inventory(site)
            guard.assemble(site, gate)
            assert inventory(site) == before and not (reviewed.keys() & before.keys())

        expect_unchanged_rejection(off, lambda: guard.assemble(off, bad_gate),
                                   'Duplicate admission flag', 'exactly one Boolean')
        link_error = 'Rendered Reference House link does not match'
        expect_unchanged_rejection(off, lambda: guard.assemble(off, on_gate),
                                   'Enabled gate on disabled reader output', link_error)
        aliases = (
            ('Trailing whitespace in an unmarked Study link', HREF + ' '),
            ('Backslash in an unmarked Study link', r'/architecture\room-use.html'),
        )
        for label, alternate in aliases:
            fixture = reader_fixture(area / label, f'<a href="{alternate}">Study</a>')
            expect_unchanged_rejection(fixture, lambda: guard.assemble(fixture, off_gate), label, link_error)

        if enabled:
            def bad_reader(label, transform, gate=on_gate):
                fixture = reader_fixture(area / label, transform((ordinary / REFERENCE_HOUSE).read_text()))
                expect_unchanged_rejection(fixture, lambda: guard.assemble(fixture, gate), label, link_error)

            bad_reader('Link with disabled gate', lambda html: html, off_gate)
            bad_reader('Link without a gate', lambda html: html, missing_gate)
            bad_reader('Wrong base link', lambda html: html.replace(HREF, '/room-use.html'))
            bad_reader('Additional Study link', lambda html: html + f'<a href="{HREF}">Duplicate</a>')
            bad_reader('Router-controlled link', lambda html: html.replace('target="_self"', ''))
            for label, alternate in aliases:
                bad_reader(f'Enabled scope with {label.lower()}', lambda html: html + f'<a href="{alternate}">Duplicate</a>')

            changed = shutil.copytree(review, area / 'changed-stage')
            (changed / 'room-use.html').write_text('Stale proof bytes')
            expect_unchanged_rejection(off, lambda: guard.stage(changed, off), 'Stale HTML bytes', 'digest differs')
            extra = shutil.copytree(review, area / 'extra-stage')
            (extra / 'assets' / 'room-use-unreviewed.txt').write_text('Unreviewed bytes')
            expect_unchanged_rejection(off, lambda: guard.stage(extra, off), 'Extra static asset', 'Unexpected')
            symlink = shutil.copytree(review, area / 'symlink-stage')
            (symlink / 'room-use.html').unlink()
            (symlink / 'room-use.html').symlink_to(review / 'room-use.html')
            expect_unchanged_rejection(off, lambda: guard.stage(symlink, off), 'Symlink at valid path', 'regular reviewed')
        elif not expected:
            fixture = reader_fixture(area / 'enabled-link-unpinned',
                                     f'<a {MARKER}="true" href="{HREF}" target="_self">Study</a>')
            expect_unchanged_rejection(fixture, lambda: guard.assemble(fixture, on_gate),
                                       'Enabled gate without pins', 'three exact reviewed')

        reserve = off / 'room-use.html'
        reserve.write_text('Reserved path witness')
        expect_unchanged_rejection(off, lambda: guard.assemble(off, off_gate),
                                   'Unadmitted reserved route', 'reserved Study room-use route')

    result = {
        'checkoutHead': git_value('HEAD'),
        'checkoutTree': git_value('HEAD^{tree}'),
        'trackedAdmission': enabled,
        'reviewedChromeArtifact': reviewed,
        'assembledStudyFiles': expected if enabled else {},
        'ordinaryOutputFilesPreserved': len(baseline),
        'existingFamilyBathPreserved': True,
        'familyBathAdmission': family == 'true',
        'pdfPlaceholdersAreNotPublicPdfs': {name: baseline[name] for name in PDF_NAMES},
        'independentlyRenderedOffAndMissing': True,
        'admittedByteAndLinkControlsRun': enabled,
    }
    receipt.parent.mkdir(parents=True, exist_ok=True)
    with receipt.open('x') as stream:
        stream.write(json.dumps(result, indent=2) + '\n')
    print(json.dumps(result, indent=2))


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit('Use: room-use-pages-release-test.py STUDY_ARTIFACT RECEIPT')
    prove(*(Path(path).resolve() for path in sys.argv[1:]))
