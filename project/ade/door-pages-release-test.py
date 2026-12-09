"""Prove the ordinary Pages assembly without deploying an editor or a test PDF."""
from hashlib import sha256
from importlib.util import module_from_spec, spec_from_file_location
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[2]
TOOL = ROOT / "scripts/assemble-family-bath-pages.py"
SPEC = spec_from_file_location("family_bath_assembly", TOOL)
GUARD = module_from_spec(SPEC)
SPEC.loader.exec_module(GUARD)
PDF_NAMES = ("ovids-house.pdf", "ovids-house-primer.pdf")
READER_PAGES = ("index.html", "reference-house/index.html", "drawings.html", "reading-guide.html")
BUILD_ADMISSION = "OVID_FAMILY_BATH_PAGES_ADMITTED"


def inventory(folder):
    return {
        path.relative_to(folder).as_posix(): sha256(path.read_bytes()).hexdigest()
        for path in sorted(folder.rglob("*")) if path.is_file()
    }


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT, text=True).strip()


def seed_pdf_sentinels(dist):
    for name in PDF_NAMES:
        # Preserve the two existing copy targets, not a substitute PDF build.
        with (dist / name).open("xb") as f:
            f.write(f"Pages assembly test sentinel only: {name}\n".encode())


def render_site(out, gate, *, default=False):
    enabled = GUARD.admitted(gate)
    env = os.environ.copy()
    if default:
        assert not enabled, "Unset build fixture must not admit the preview"
        env.pop(BUILD_ADMISSION, None)
    else:
        env[BUILD_ADMISSION] = "true" if enabled else "false"
    subprocess.run(["npm", "run", "docs:build", "--", "--outDir", str(out)],
                   cwd=ROOT, env=env, check=True)
    seed_pdf_sentinels(out)


def inspect_reader(dist, enabled):
    marker = 'data-family-bath-preview="true"'
    href = 'href="/architecture/door.html"'
    for name in READER_PAGES:
        text = (dist / name).read_text(encoding="utf-8")
        if name != "reference-house/index.html" or not enabled:
            assert marker not in text and href not in text, name
            continue
        assert text.count(marker) == text.count(href) == 1, name
        drawings, after = text.index('id="drawings"'), text.index('id="current-design-basis"')
        assert drawings < text.index(marker) < after, "Preview link left Reference House Drawings"
        assert "Try moving the Family Bath door" in text[drawings:after]


def rejected_assembly(area, label, source, gate, message, transform=lambda text: text):
    fixture = area / label
    (fixture / "assets").mkdir(parents=True)
    page = fixture / GUARD.REFERENCE_HOUSE
    page.parent.mkdir()
    page.write_text(transform((source / GUARD.REFERENCE_HOUSE).read_text(encoding="utf-8")), encoding="utf-8")
    seed_pdf_sentinels(fixture)
    before = inventory(fixture)
    try:
        GUARD.assemble(fixture, gate)
    except ValueError as exc:
        assert message in str(exc), str(exc)
    else:
        raise AssertionError(f"{label} passed Pages assembly")
    assert inventory(fixture) == before, f"{label} changed ordinary artifacts"
    assert not (fixture / GUARD.ASSETS).exists(), f"{label} staged editor assets"


def prove(dist, review, receipt):
    seed_pdf_sentinels(dist)
    ordinary = inventory(dist)
    reviewed = inventory(review)
    expected = {path.as_posix(): digest for path, digest in GUARD.PINS.items()}
    assert reviewed == expected, "Chrome-proven staged bytes differ from the release pins"
    enabled = GUARD.admitted(GUARD.GATE)
    assert not (ordinary.keys() & expected.keys()), "Ordinary Pages owns a reserved editor path"
    inspect_reader(dist, enabled)

    with tempfile.TemporaryDirectory(prefix="family-bath-release-proof-") as tmp:
        area = Path(tmp)
        # Exercise the normal workflow command against the tracked candidate.
        subprocess.run([sys.executable, str(TOOL), str(dist)], cwd=ROOT, check=True)
        assert inventory(dist) == ordinary | (expected if enabled else {}), "Changed ordinary output"
        off_gate, missing_gate, on_gate = (area / name for name in ("off.json", "missing.json", "on.json"))
        off_gate.write_text('{"admitted":false}\n')
        on_gate.write_text('{"admitted":true}\n')
        off = area / "off-site"
        default = area / "default-site"
        # A copied enabled HTML page is not a rollback proof. Render these afresh.
        render_site(off, off_gate)
        render_site(default, missing_gate, default=True)
        for site, gate in ((off, off_gate), (default, missing_gate)):
            inspect_reader(site, False)
            before = inventory(site)
            GUARD.assemble(site, gate)
            assert inventory(site) == before
            assert not (site / GUARD.ASSETS).exists()
            assert not (site / "door.html").exists()

        on = dist
        if not enabled:
            on = area / "explicit-on-site"
            render_site(on, on_gate)
            before = inventory(on)
            GUARD.assemble(on, on_gate)
            assert inventory(on) == before | expected
            inspect_reader(on, True)

        for label, source, gate in (("on-with-off", on, off_gate), ("on-with-missing", on, missing_gate),
                                     ("off-with-on", off, on_gate)):
            rejected_assembly(area, label, source, gate, "preview link does not match")
        rejected_assembly(area, "wrong-base", on, on_gate, "preview link does not match",
                          lambda html: html.replace('href="/architecture/door.html"',
                                                    'href="/architecture/architecture/door.html"'))
        rejected_assembly(area, "duplicate-link", on, on_gate, "preview link does not match",
                          lambda html: html + '<a href="/architecture/door.html">Duplicate</a>')
        rejected_assembly(area, "router-would-intercept", on, on_gate, "preview link does not match",
                          lambda html: html.replace('target="_self"', ''))
        bad_gate = area / "duplicates.json"
        bad_gate.write_text('{"admitted":false,"admitted":true}\n')
        rejected_assembly(area, "duplicate-flag", off, bad_gate, "exactly one Boolean")

        before = inventory(off)
        for label in ("digest", "extra"):
            bad = shutil.copytree(review, area / label)
            if label == "digest":
                (bad / "door.html").write_bytes(b"stale proof bytes")
            else:
                (bad / GUARD.ASSETS / "unreviewed.txt").write_bytes(b"extra payload")
            try:
                GUARD.stage(bad, off)
            except ValueError as exc:
                assert ("digest differs" if label == "digest" else "Unexpected") in str(exc)
            else:
                raise AssertionError(f"Unreviewed {label} passed assembly")
            assert inventory(off) == before

    result = {
        "checkoutHead": git("rev-parse", "HEAD"),
        "checkoutTree": git("rev-parse", "HEAD^{tree}"),
        "trackedAdmission": enabled,
        "ordinarySiteFilesUnchanged": len(ordinary),
        "pdfPlaceholdersAreNotPublicPdfs": {name: ordinary[name] for name in PDF_NAMES},
        "reviewedChromeArtifact": reviewed,
        "assembledEditorFiles": expected if enabled else {},
        "onOrOffMatchesTrackedAdmission": True,
        "referenceHousePreviewHref": GUARD.PREVIEW_HREF,
        "cleanOffAndMissingRollbackUnchanged": True,
        "independentlyRenderedOffAndMissing": True,
        "mismatchedLinkAndGateRejected": True,
        "wrongBaseAndDuplicateLinkRejected": True,
        "spaInterceptionRejected": True,
        "duplicateFlagRejected": True,
        "changedOrExtraInputRejected": True,
    }
    receipt.parent.mkdir(parents=True, exist_ok=True)
    with receipt.open("x") as stream:
        json.dump(result, stream, indent=2)
        stream.write("\n")
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    if len(sys.argv) != 4:
        sys.exit("Use: door-pages-release-test.py SITE REVIEWARTIFACT RECEIPT")
    prove(*(Path(path).resolve() for path in sys.argv[1:]))
