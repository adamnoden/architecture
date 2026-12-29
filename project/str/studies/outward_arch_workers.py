"""Check-only fresh interpreter stripes for the two outward arch receipts."""
import contextlib
import io
import hashlib
import json
import os
from pathlib import Path
import runpy
import signal
import subprocess
import sys
import tempfile
import time

LOCAL = """
arch-normal-kernel.py
arch-space-flexibility.py
arch-space-kernel.py
arch-width-geometry.py
current-house-arch-detail.json
current-house-arch-jambs.json
current-house-coupled-arches.py
current-house-floor-closure.json
current-house-floor-closure.py
current-house-floor-closure.svg
current-house-membrane.py
current-house-outward-arches.json
current-house-outward-arches.py
current-house-ring-floor-stations.json
current-house-roof-bracing.py
current-house-spatial-arches.py
current-house-welded-heel.json
current-house-welded-network.json
current-house-window-receivers.json
open-loggia-support.json
structural-linear.py
current-house-arch-bearing.json
outward_arch_workers.py
""".split()
EXTERNAL = ('had/studies/water-replan.json','oas/studies/north-export-occurrence.json')


def require(ok, message):
    if not ok:
        raise ValueError(message)


def snapshot(root):
    files = [root / name for name in LOCAL] + [root.parents[1] / name for name in EXTERNAL]
    rows = []
    for p in files:
        require(p.is_file() and p.resolve() == p, 'redirected source')
        s = p.stat()
        rows.append((s.st_dev, s.st_ino, s.st_mode, s.st_size, s.st_mtime_ns,
                     s.st_ctime_ns, hashlib.sha256(p.read_bytes()).hexdigest()))
    return hashlib.sha256(json.dumps(rows).encode()).hexdigest()


def run_pair(commands, timeout):
    # The kernels run in-process. Keep direct workers in the caller's process
    # group, and unwind on a TERM sent only to the coordinator as well.
    cancelled = False

    def interrupted(signum, frame):
        # Never unwind between process creation and recording its PID, or
        # between killing and reaping either child.
        nonlocal cancelled
        cancelled = True

    def guard():
        if cancelled:
            raise InterruptedError('outward coordinator cancelled')

    previous = signal.signal(signal.SIGTERM, interrupted)
    try:
        result = _run(commands, timeout, guard)
    finally:
        signal.signal(signal.SIGTERM, previous)
    guard()
    return result


def _run(commands, timeout, guard):
    require(len(commands) == 2 and timeout > 0, 'expected two commands')
    end = time.monotonic() + timeout
    children = []
    with tempfile.TemporaryFile() as a, tempfile.TemporaryFile() as b:
        files = (a, b)
        try:
            for cmd, output in zip(commands, files, strict=True):
                guard()
                children.append(subprocess.Popen(cmd, stdin=subprocess.DEVNULL, stdout=output))
                guard()
            while True:
                guard()
                status = [p.poll() for p in children]
                if time.monotonic() >= end:
                    raise TimeoutError('outward worker deadline')
                require(all(v in (None, 0) for v in status), 'outward worker failed')
                require(all(os.fstat(f.fileno()).st_size <= 512000 for f in files), 'oversize worker result')
                if status == [0, 0]:
                    break
                time.sleep(.025)
            for f in files:
                f.seek(0)
            data = [f.read(512001) for f in files]
            require(all(len(item) <= 512000 for item in data), 'oversize response')
            if time.monotonic() >= end:
                raise TimeoutError('outward result deadline')
            return data
        finally:
            for p in children:
                if p.poll() is None:
                    try:
                        p.kill()
                    except ProcessLookupError:
                        pass
            for p in children:
                p.wait()


def encode(data):
    return json.dumps(data, allow_nan=False, separators=(',', ':')).encode()


def combine(raw, widths, cases, baseline):
    require(len(raw) == 2, 'missing worker')
    merged = []
    for role, data in enumerate(raw):
        payload = json.loads(data)
        require(encode(payload) == data and type(payload) is list and len(payload) == 4,
                'noncanonical worker result')
        stamp, index, controls, messages = payload
        require(type(messages) is list and len(messages) == len(widths)
                and all(type(m) is str for m in messages), 'missing kernel output')
        if role == 0:
            original = messages
        require(original == messages, 'kernel output drift')
        require(stamp == baseline and type(index) is int and index == role, 'wrong worker')
        require(type(controls) is list and len(controls) == len(widths), 'wrong width count')
        for i, (width, control) in enumerate(zip(widths, controls, strict=True)):
            require(type(control) is dict and set(control) == {'geometry','coupled'}
                    and control['geometry']['normalWidthNominal'] == width, 'wrong geometry')
            if role == 0:
                merged.append(dict(geometry=control['geometry'], coupled=[None]*len(cases)))
            require(encode(control['geometry']) == encode(merged[i]['geometry']), 'geometry drift')
            rows = control['coupled']
            require(type(rows) is list and len(rows) == len(cases[role::2]), 'missing or extra case')
            for n, row in enumerate(rows):
                pos = role + 2*n
                key = [row[k] for k in ('crackedEI','LAndUpstandTorsionFactor',
                                        'allLowerBearings','floorRoofYawJoin')]
                require(encode(key) == encode(cases[pos]), 'wrong case or order')
                merged[i]['coupled'][pos] = row
    return merged, original


def collect(widths, cases, baseline, args):
    commands = [[sys.executable, '-I', '-B', __file__, str(role), baseline, *args]
                for role in range(2)]
    return combine(run_pair(commands, 900), widths, cases, baseline)


def verify(root, baseline, path, text):
    require(path.read_bytes() == text.encode(), 'outward receipt mismatch')
    require(snapshot(root) == baseline, 'source changed during solve')


if __name__ == '__main__':
    root = Path(__file__).resolve().parent
    index, expected, *args = sys.argv[1:]
    require(args in (['--check'], ['--bearing', '--check']), 'check-only worker')
    require(index in ('0','1') and os.environ.get('STR_OUTWARD_WORKERS') == '2',
            'invalid outward worker')
    require(snapshot(root) == expected, 'source changed before solve')
    sys.argv = [str(root / 'current-house-outward-arches.py'), *args]
    with contextlib.redirect_stdout(io.StringIO()) as log:
        solved = runpy.run_path(sys.argv[0], init_globals={'_outward_stripe': int(index)})
    positions = solved['messages'] + [log.tell()]
    require(positions[0] == 0, 'unexpected startup output')
    messages = [log.getvalue()[a:b] for a,b in zip(positions,positions[1:])]
    require(snapshot(root) == expected, 'source changed in worker')
    sys.stdout.buffer.write(encode([expected, int(index), solved['controls'], messages]))
