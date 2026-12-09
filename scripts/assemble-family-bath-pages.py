"""Assemble the exact reviewed Family Bath preview, default off.

Only an explicitly reviewed `{"admitted": true}` in the tracked gate enables
the build. Revert to false (or remove the gate) and let ordinary Pages rebuild
from scratch to withdraw the route. This does not delete existing browser drafts.
The four byte pins below apply only to #1712's Chrome-tested static artifact.
"""
import hashlib
import json
from pathlib import Path
import stat
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
GATE = ROOT / "project/ade/door-pages-admission.json"
ASSETS = Path("assets/ade-door")
# #1712 fc5ffa267331aa8821be2fcb744393e9ec2fcc66; Actions 48097175016 artifact 16183214180.
PINS = {
    Path("door.html"): "4aa19eb394827ed36c70ae599a425910161d5f84d7d7ed938616f686a2b91edf",
    ASSETS / "door-BhRtH7Ka.js": "22b8fc19178a0891b7bb8685aa7bb76a3d79ddd417ea986028ee1e22dffcbc2c",
    ASSETS / "door-Dhik-WQg.css": "58690d9b5fb89ce0d7ad92486002f2d0ec9757a0957a7c2734329addac4f3534",
    ASSETS / "plan-worker-CDJayAmM.js": "6029576d78f3d916cddac8f274c4feb5780649ebae27204d6145a184cf92704c",
}


def admitted(gate):
    try:
        if not stat.S_ISREG(gate.lstat().st_mode):
            raise ValueError("Family Bath admission must be a regular file")
    except FileNotFoundError:
        return False
    # Keep duplicate keys visible: false followed by true must not admit.
    pairs = json.loads(gate.read_text(), object_pairs_hook=tuple)
    if not isinstance(pairs, tuple) or len(pairs) != 1 or pairs[0][0] != "admitted" or type(pairs[0][1]) is not bool:
        raise ValueError("Expected exactly one Boolean Family Bath admission switch")
    return pairs[0][1]


def require_directory(path):
    if not stat.S_ISDIR(path.lstat().st_mode):
        raise ValueError(f"Expected an ordinary directory: {path}")


def require_absent(path):
    try:
        path.lstat()
    except FileNotFoundError:
        return
    raise ValueError(f"Refusing to overwrite or expose a reserved Family Bath route: {path}")


def require_available(site):
    require_directory(site)
    require_directory(site / "assets")
    for route in ("door", "door.html", ASSETS):
        require_absent(site / route)


def pinned_bytes(path, expected):
    if not stat.S_ISREG(path.lstat().st_mode):
        raise ValueError(f"Expected a regular reviewed Family Bath file: {path}")
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() != expected:
        raise ValueError(f"Reviewed Family Bath byte digest differs: {path.name}")
    return data


def stage(source, site):
    require_available(site)
    for directory, names in [
        (source, {"door.html", "assets"}),
        (source / "assets", {"ade-door"}),
        (source / ASSETS, {path.name for path in PINS if path.parent == ASSETS}),
    ]:
        require_directory(directory)
        if {child.name for child in directory.iterdir()} != names:
            raise ValueError(f"Unexpected Family Bath artifact entries: {directory.name}")
    payload = {path: pinned_bytes(source / path, expected) for path, expected in PINS.items()}
    (site / ASSETS).mkdir()
    created = []
    try:
        for path, data in payload.items():
            target = site / path
            with target.open("xb") as output:
                created.append(target)
                output.write(data)
            pinned_bytes(target, PINS[path])
    except Exception:
        for path in reversed(created):
            path.unlink()
        (site / ASSETS).rmdir()
        raise


def assemble(site):
    require_available(site)
    if not admitted(GATE):
        print("Family Bath preview not admitted; Pages output unchanged.")
        return
    with tempfile.TemporaryDirectory(prefix="family-bath-pages-") as directory:
        artifact = Path(directory) / "artifact"
        subprocess.run([
            "node", "node_modules/vite/bin/vite.js", "build",
            "--config", "project/ade/browser-editor/vite.door-pages.config.ts",
            "--outDir", str(artifact),
        ], cwd=ROOT, check=True)
        stage(artifact, site)
    print("Assembled the four exact reviewed Family Bath Pages files.")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("Use: assemble-family-bath-pages.py SITE")
    assemble(Path(sys.argv[1]).absolute())
