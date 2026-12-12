"""Admit the exact Chrome-proven Study assets to the ordinary Pages build."""
from hashlib import sha256
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
import stat
import subprocess
import sys
import tempfile
from urllib.parse import unquote, urlsplit


ROOT = Path(__file__).resolve().parents[1]
GATE = ROOT / "project/ade/room-use-pages-admission.json"
REFERENCE_HOUSE = Path("reference-house/index.html")
ASSETS = Path("assets")
ENTRY = Path("room-use.html")
PREVIEW_HREF = "/architecture/room-use.html"
PREVIEW_MARKER = "data-study-room-use-preview"
ASSET_PREFIX = "room-use-"
URL_EDGE_WHITESPACE = "".join(map(chr, range(0x21)))
# Populate only from independently verified current-source Chrome stage bytes.
PINS: dict[Path, str] = {}


def admitted(gate):
    try:
        if not stat.S_ISREG(gate.lstat().st_mode):
            raise ValueError("Study room-use admission must be a regular file")
    except FileNotFoundError:
        return False
    pairs = json.loads(gate.read_text(encoding="utf-8"), object_pairs_hook=tuple)
    if (not isinstance(pairs, tuple) or len(pairs) != 1
            or pairs[0][0] != "admitted" or type(pairs[0][1]) is not bool):
        raise ValueError("Expected exactly one Boolean Study room-use admission switch")
    return pairs[0][1]


def require_directory(path):
    if not stat.S_ISDIR(path.lstat().st_mode):
        raise ValueError(f"Expected an ordinary directory: {path}")


def require_available(site):
    require_directory(site)
    require_directory(site / ASSETS)
    for path in (site / "room-use", site / ENTRY):
        if os.path.lexists(path):
            raise ValueError(f"Refusing to overwrite or expose a reserved Study room-use route: {path}")
    for path in (site / ASSETS).iterdir():
        if path.name.startswith(ASSET_PREFIX):
            raise ValueError(f"Refusing to overwrite or expose a reserved Study room-use asset: {path}")


def refers_to_study(href):
    # HTTPS browsers discard surrounding ASCII C0/space and treat backslashes
    # as separators. Check their destination while still requiring literal attrs.
    normalized = href.strip(URL_EDGE_WHITESPACE).replace("\\", "/")
    path = unquote(urlsplit(normalized).path).replace("\\", "/").rstrip("/")
    return path.rsplit("/", 1)[-1] in ("room-use", ENTRY.name)


class PreviewLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.matches = []

    def handle_starttag(self, tag, attrs):
        markers = [value for name, value in attrs if name == PREVIEW_MARKER]
        hrefs = [value for name, value in attrs if name == "href"]
        targets = [value for name, value in attrs if name == "target"]
        entry_link = tag == "a" and any(href and refers_to_study(href) for href in hrefs)
        if markers or entry_link:
            self.matches.append((tag, markers, hrefs, targets))


def require_reference_house_link(site, enabled):
    page = site / REFERENCE_HOUSE
    require_directory(page.parent)
    if not stat.S_ISREG(page.lstat().st_mode):
        raise ValueError(f"Expected a rendered Reference House page: {page}")
    parser = PreviewLinks()
    parser.feed(page.read_text(encoding="utf-8"))
    parser.close()
    expected = [("a", ["true"], [PREVIEW_HREF], ["_self"])] if enabled else []
    if parser.matches != expected:
        raise ValueError("Rendered Reference House link does not match Study room-use admission")


def require_pins():
    assets = set(PINS) - {ENTRY}
    if (len(PINS) != 3 or ENTRY not in PINS or {path.suffix for path in assets} != {".js", ".css"}
            or any(path.parent != ASSETS or not re.fullmatch(r"room-use-[A-Za-z0-9_-]+\.(js|css)", path.name)
                   for path in assets)
            or any(not re.fullmatch(r"[0-9a-f]{64}", digest) for digest in PINS.values())):
        raise ValueError("Expected three exact reviewed Study room-use asset pins")


def pinned_bytes(path, expected):
    if not stat.S_ISREG(path.lstat().st_mode):
        raise ValueError(f"Expected a regular reviewed Study room-use file: {path}")
    content = path.read_bytes()
    if sha256(content).hexdigest() != expected:
        raise ValueError(f"Reviewed Study room-use byte digest differs: {path.name}")
    return content


def stage(source, site):
    require_pins()
    require_available(site)
    for directory, names in [
        (source, {ENTRY.name, ASSETS.name}),
        (source / ASSETS, {path.name for path in PINS if path.parent == ASSETS}),
    ]:
        require_directory(directory)
        if {child.name for child in directory.iterdir()} != names:
            raise ValueError(f"Unexpected Study room-use artifact entries: {directory.name}")
    payload = {path: pinned_bytes(source / path, expected) for path, expected in PINS.items()}
    created = []
    try:
        for path, content in payload.items():
            target = site / path
            with target.open("xb") as output:
                created.append(target)
                output.write(content)
            pinned_bytes(target, PINS[path])
    except Exception:
        for target in reversed(created):
            target.unlink()
        raise


def assemble(site, gate=GATE):
    enabled = admitted(gate)
    require_available(site)
    require_reference_house_link(site, enabled)
    if not enabled:
        print("Study room-use preview not admitted; Pages output unchanged.")
        return
    require_pins()
    with tempfile.TemporaryDirectory(prefix="study-room-use-pages-") as directory:
        artifact = Path(directory) / "artifact"
        subprocess.run([
            "node", "--max-old-space-size=384", "--max-semi-space-size=8",
            "node_modules/vite/bin/vite.js", "build",
            "--config", "project/ade/browser-editor/vite.room-use.config.ts",
            "--outDir", str(artifact),
        ], cwd=ROOT, env={**os.environ, "OPENBLAS_NUM_THREADS": "1", "OMP_NUM_THREADS": "1", "MKL_NUM_THREADS": "1"},
            check=True)
        stage(artifact, site)
    print("Assembled the three exact reviewed Study room-use Pages files.")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("Use: assemble-study-room-use-pages.py SITE | --print-admission")
    if sys.argv[1] == "--print-admission":
        print("true" if admitted(GATE) else "false")
    else:
        assemble(Path(sys.argv[1]).absolute())
