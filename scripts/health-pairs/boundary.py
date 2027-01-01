"""Generated checkout boundaries, restricted to disposable shadow workers."""
from contextlib import contextmanager
import hashlib
import json
import os
from pathlib import Path
import stat
import tempfile

import access
import safety

GROUPS = {'preview','cache','other'}


def need(ok, msg):
    if not ok:
        raise ValueError(msg)


def scope(name):
    if name == '.vitepress/dist' or name.startswith('.vitepress/dist/'):
        return 'preview'
    return 'cache' if name.startswith('node_modules/') else 'other'


def collect(root, tracked):
    """Commit directory membership as well as bytes. Never export generated names."""
    keep = {'.', 'node_modules'}
    for path in tracked:
        keep.update(map(str, Path(path).parents))
    roots, entries = [], {}
    for directory, dirs, files in os.walk(root, onerror=lambda e: (_ for _ in ()).throw(e)):
        base = Path(directory)
        rel = str(base.relative_to(root))
        if rel == '.':
            dirs.remove('.git')
        names = sorted(dirs+files)
        if rel == 'node_modules':
            dirs[:] = [d for d in dirs if d=='.cache' or d.startswith('.vite')]
            files = [f for f in files if f=='.cache' or f.startswith('.vite')]
        st = base.lstat()
        entries[access.key(rel)] = [scope(rel),'d',st.st_mode,st.st_nlink,
                                    hashlib.sha256(json.dumps(names).encode()).hexdigest()]
        for name in dirs+files:
            p = base/name
            path = str(p.relative_to(root))
            if path in tracked:
                continue
            s = p.lstat()
            need(not stat.S_ISLNK(s.st_mode), 'generated symlink')
            if rel in keep and path not in keep:
                roots.append(p)
            if not stat.S_ISDIR(s.st_mode):
                need(stat.S_ISREG(s.st_mode) and s.st_nlink==1, 'aliased or special generated file')
                with p.open('rb') as stream:
                    h = hashlib.file_digest(stream,'sha256').hexdigest()
                entries[access.key(path)] = [scope(path),'f',s.st_mode,s.st_nlink,h]
    return sorted(roots),entries


@contextmanager
def isolated(root, tracked, outside, receipt=None):
    """Park generated roots. Refuse collisions. Never delete an input tree."""
    root, outside = root.resolve(strict=True), outside.resolve(strict=True)
    need(not outside.is_relative_to(root) and outside.stat().st_dev==root.stat().st_dev
         and os.geteuid()!=0,'unavailable separate namespace')
    roots, before = collect(root,tracked)
    need(root/'.vitepress/dist' in roots and root/'node_modules/.cache' in roots,
         'missing prepared roots')
    safety.verify(root,roots)
    need(len(roots)==3,'unexpected prefix on shard')
    def sealed(paths):
        return safety.seal([(str(p.relative_to(root)),q) for p,q in zip(roots,paths,strict=True)])
    original = sealed(roots)
    parking = Path(tempfile.mkdtemp(prefix='prelude-', dir=outside))
    moved = []
    try:
        for i,p in enumerate(roots):
            parked = parking/str(i)
            p.rename(parked)
            moved.append((parked,p))
        def attest():
            need(set(parking.iterdir())=={p for p,_ in moved},'parking membership')
            need(sealed([p for p,_ in moved])==original,'parked inventory changed')
        attest()
        parking.chmod(0)
        need(not os.access(parking,os.X_OK),'parked data accessible')
        left, visible = collect(root,tracked)
        need(not left,'unisolated generated root')
        yield visible
        need(parking.stat().st_mode & 0o777 == 0,'changed parking permissions')
        need(not os.access(parking,os.X_OK) and collect(root,tracked)==([],visible),
             'isolated state changed')
        parking.chmod(0o700)
        attest()
    finally:
        parking.chmod(0o700)
        # Never overwrite conflicting inputs or discard a mutated parked tree.

        for parked,p in reversed(moved):
            need(not os.path.lexists(p),'restore collision')
            parked.rename(p)
        parking.rmdir()
    need(sealed(roots)==original,'parked inventory changed')
    if receipt is not None:
        receipt.update(digest=original[0], entries=len(original[1]))
    need(collect(root,tracked)==(roots,before),'restored state differs')


def validate(entries):
    need(type(entries) is dict and access.key('.') in entries, 'missing boundary')
    for key,(group,kind,mode,nlink,value) in entries.items():
        need(group in GROUPS and kind in ('f','d') and type(mode) is int and type(nlink) is int
             and nlink>0 and (stat.S_ISDIR(mode) if kind=='d' else stat.S_ISREG(mode) and nlink==1)
             and all(type(v) is str and len(v)==64 and set(v)<=set('0123456789abcdef') for v in (key,value)),
             'bad boundary row')


def delta(first,second,reads):
    changed = {k for k in first.keys()|second.keys() if first.get(k)!=second.get(k)}
    result = {}
    for group in sorted(GROUPS):
        paths = {k for k in changed if (first.get(k) or second[k])[0]==group}
        result[group] = dict(changed=len(paths), read=len(paths.intersection(reads)))
    return result


def verify_visible(entries,tracked):
    expected = {'.','node_modules'}
    for path in tracked:
        expected.update(map(str, Path(path).parents))
    need({access.key(k) for k in expected}==set(entries),'missing or extra directory')
    children = {p:[] for p in expected}
    for k in (tracked|expected)-{'.'}:
        children[str(Path(k).parent)].append(Path(k).name)
    for directory in expected-{'node_modules'}:
        members = children[directory]
        need(entries[access.key(directory)][4]==hashlib.sha256(json.dumps(sorted(members)).encode()).hexdigest(),
             'directory membership drift')


def verify_receipt(before, visible, receipt):
    removed = {k:v for k,v in before.items() if k not in visible}
    need(all(access.key(p) in removed and removed[access.key(p)][1]=='d' for p in safety.PREPARED),
         'missing prepared root')
    need(type(receipt) is dict and type(receipt.get('entries')) is int and
         receipt == dict(entries=len(removed),
                         digest=hashlib.sha256(json.dumps(removed,sort_keys=True).encode()).hexdigest()),
         'parked receipt mismatch')
