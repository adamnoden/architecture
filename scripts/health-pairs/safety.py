"""Check a complete boundary.collect roots list before parking anything.

#1925 run 52484628274 had these three directories on each prepared worker.
Only the serial/core prefix added the STR bytecode directory. This is an
endpoint check on cooperative disposable checkouts. collect still owns the
tracked/untracked partition and descendant checks.
"""
from pathlib import Path
import stat

PREPARED = frozenset({'.vitepress/dist', 'node_modules/.cache', 'public/drawing-gallery'})
BYTECODE = 'project/str/studies/__pycache__'


def verify(root: Path, roots: list[Path]) -> None:
    """Refuse unreviewed names and redirected or non-directory roots."""
    if not isinstance(root, Path) or not root.is_absolute() or type(roots) is not list:
        raise ValueError('invalid parking inventory')
    required = {root / name for name in PREPARED}
    optional = root / BYTECODE
    if (not all(isinstance(p, Path) for p in roots) or len(set(roots)) != len(roots)
            or set(roots) not in (required, required | {optional})):
        raise ValueError('unexpected generated root set')
    try:
        if root.resolve(strict=True) != root or not stat.S_ISDIR(root.lstat().st_mode):
            raise ValueError('redirected checkout')
        device = root.lstat().st_dev
        for path in required | {optional}:
            current = root
            for part in path.relative_to(root).parts:
                current = current / part
                try:
                    metadata = current.lstat()
                except FileNotFoundError:
                    if path == optional and path not in roots:
                        break
                    raise
                if not stat.S_ISDIR(metadata.st_mode) or metadata.st_dev != device:
                    raise ValueError('invalid generated directory')
            else:
                if path not in roots:
                    raise ValueError('omitted generated directory')
    except (OSError, RuntimeError):
        raise ValueError('unavailable generated directory') from None


def seal(pairs):
    """Independent, path-sensitive commitment of the physical trees.

    Use original relative root names even when the trees are parked.
    Metadata stamps below are local continuity checks, not cross-VM identities.
    """
    import hashlib
    import json
    import os
    rows, stamps = {}, []
    def record(name, a, kind, value):
        group = 'preview' if name.startswith('.vitepress/') else 'cache' if name.startswith('node_modules/') else 'other'
        key = hashlib.sha256(os.fsencode(name)).hexdigest()
        rows[key] = [group,kind,a.st_mode,a.st_nlink,value]
    def walk(logical, p):
        a = p.lstat()
        if stat.S_ISDIR(a.st_mode):
            names = sorted(os.listdir(p))
            record(logical,a,'d',hashlib.sha256(json.dumps(names).encode()).hexdigest())
            for name in names:
                walk(logical+'/'+name, p/name)
        elif stat.S_ISREG(a.st_mode) and a.st_nlink == 1:
            with p.open('rb') as f:
                b = os.fstat(f.fileno())
                if (b.st_dev,b.st_ino) != (a.st_dev,a.st_ino):
                    raise ValueError('parked file identity')
                record(logical,a,'f',hashlib.file_digest(f,'sha256').hexdigest())
        else:
            raise ValueError('unexpected parked entry')
        if a.st_ctime_ns != p.lstat().st_ctime_ns:
            raise ValueError('parked entry changed')
        # Moving each top directory changes its ctime.
        stamps.append([logical,a.st_dev,a.st_ino,a.st_mtime_ns,
                       None if logical in PREPARED else a.st_ctime_ns])
    for logical, path in sorted(pairs):
        walk(logical,path)
    return hashlib.sha256(json.dumps(rows,sort_keys=True).encode()).hexdigest(), stamps


def physical(root):
    """One full checkout owned by this job, with a local object store."""
    import os
    import subprocess
    if any(k in os.environ for k in ('GIT_DIR','GIT_WORK_TREE','GIT_INDEX_FILE',
            'GIT_OBJECT_DIRECTORY','GIT_ALTERNATE_OBJECT_DIRECTORIES','GIT_COMMON_DIR')):
        raise ValueError('external Git state')
    database = root / '.git'
    for p in [root, database, database/'objects', database/'objects/info', root/'node_modules']:
        if p.resolve(strict=True) != p or not p.is_dir():
            raise ValueError('physical checkout required')
    if os.path.lexists(database/'objects/info/alternates'):
        raise ValueError('alternate object store')
    result = subprocess.check_output(['git','--no-replace-objects','rev-parse','--show-toplevel',
            '--absolute-git-dir','--path-format=absolute','--git-common-dir','--is-shallow-repository'],
            cwd=root, text=True)
    if result.splitlines() != [str(root), str(database), str(database), 'false']:
        raise ValueError('foreign or shallow checkout')
    return [(p.stat().st_dev,p.stat().st_ino) for p in (root,database,database/'objects',root/'node_modules')]
