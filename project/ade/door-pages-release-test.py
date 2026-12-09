"""Prove the ordinary Pages assembly without deploying an editor or a test PDF."""
from hashlib import sha256
from importlib.util import module_from_spec, spec_from_file_location
import json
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
READER_PAGES = ("index.html", "reference-house/index.html", "drawings.html")


def inventory(folder):
    return {
        path.relative_to(folder).as_posix(): sha256(path.read_bytes()).hexdigest()
        for path in sorted(folder.rglob("*")) if path.is_file()
    }


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT, text=True).strip()


def prove(dist, review, receipt):
    for name in READER_PAGES:
        assert (dist / name).is_file(), name
    for name in PDF_NAMES:
        # Preserve the two existing copy targets, not a substitute PDF build.
        with (dist / name).open("xb") as f:
            f.write(f"Pages assembly test sentinel only: {name}\n".encode())
    ordinary = inventory(dist)
    reviewed = inventory(review)
    expected = {path.as_posix(): digest for path, digest in GUARD.PINS.items()}
    assert reviewed == expected, "Chrome-proven staged bytes differ from the release pins"
    enabled = GUARD.admitted(GUARD.GATE)
    assert not (ordinary.keys() & expected.keys()), "Ordinary Pages owns a reserved editor path"

    with tempfile.TemporaryDirectory(prefix="family-bath-release-proof-") as tmp:
        area = Path(tmp)
        rollback = shutil.copytree(dist, area / "rollback")
        # Use the exact normal workflow command with the tracked candidate flag.
        subprocess.run([sys.executable, str(TOOL), str(dist)], cwd=ROOT, check=True)
        after = inventory(dist)
        wanted = ordinary | (expected if enabled else {})
        assert after == wanted, "Unexpected editor files or changed ordinary output"

        # Rollback is a clean normal artifact. Do not delete a prior output or drafts.
        GUARD.GATE = area / "admission.json"
        for setting in (None, '{"admitted":false}\n'):
            if setting is not None:
                GUARD.GATE.write_text(setting)
            GUARD.assemble(rollback)
            assert inventory(rollback) == ordinary
        GUARD.GATE.write_text('{"admitted":false,"admitted":true}\n')
        try:
            GUARD.assemble(rollback)
        except ValueError as exc:
            assert "exactly one Boolean" in str(exc)
        else:
            raise AssertionError("Duplicate admission flag was accepted")
        assert inventory(rollback) == ordinary

        if enabled:
            # Rebuild a package that includes one stale byte or one unknown path.
            for label in ("digest", "extra"):
                bad = shutil.copytree(review, area / label)
                if label == "digest":
                    (bad / "door.html").write_bytes(b"stale proof bytes")
                else:
                    (bad / GUARD.ASSETS / "unreviewed.txt").write_bytes(b"extra payload")
                try:
                    GUARD.stage(bad, rollback)
                except ValueError as exc:
                    assert ("digest differs" if label == "digest" else "Unexpected") in str(exc)
                else:
                    raise AssertionError(f"Unreviewed {label} passed assembly")
                assert inventory(rollback) == ordinary

    result = {
        "checkoutHead": git("rev-parse", "HEAD"),
        "checkoutTree": git("rev-parse", "HEAD^{tree}"),
        "trackedAdmission": enabled,
        "ordinarySiteFilesUnchanged": len(ordinary),
        "pdfPlaceholdersAreNotPublicPdfs": {name: ordinary[name] for name in PDF_NAMES},
        "reviewedChromeArtifact": reviewed,
        "assembledEditorFiles": expected if enabled else {},
        "onOrOffMatchesTrackedAdmission": True,
        "cleanOffAndMissingRollbackUnchanged": True,
        "duplicateFlagRejected": True,
        "changedOrExtraInputRejected": enabled,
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
