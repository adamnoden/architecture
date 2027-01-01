"""Path-level Linux observations for cold comparison, never admission evidence."""
from contextlib import contextmanager
import ctypes
import hashlib
import os
from pathlib import Path
import re
import select
import struct
import threading

# linux/inotify.h
EVENT = struct.Struct("iIII")
READ = 0x01 | 0x20  # ACCESS, OPEN (including directory opens)
EDGES = 0x40 | 0x80 | 0x100 | 0x200  # moved from/to, created, deleted
WRITE = EDGES | 0x02 | 0x04 | 0x08  # modify, attrib, close-write
SELF = 0x400 | 0x800  # delete/move self invalidates the directory path
INVALID = SELF | 0x2000 | 0x4000 | 0x8000  # unmount, overflow, ignored
ISDIR = 0x40000000
WATCH = READ | WRITE | SELF | 0x01000000 | 0x02000000  # onlydir, dont_follow
LIMIT = 32768
GROUPS = ("reads", "writes", "gaps")
LIMITS = (
    "Events may coalesce. Opens include writers. No process attribution.",
    "Failed lookups, metadata reads, mmap, external aliases and external effects unproved.",
    "No .git internals or installed dependency interiors except .cache and .vite*.",
    "Directory edge gaps include unarmed new subtrees. Symlinks are not traversed.",
    "Caller-selected tracked regular-file read paths may be omitted. Writes retained.",
)


def need(condition):
    if not condition:
        raise ValueError("incomplete or invalid checkout observation")


def key(relative):
    return hashlib.sha256(os.fsencode(Path(relative).as_posix())).hexdigest()


def validate(report):
    need(type(report) is dict and set(report) == {*GROUPS, "scope", "closure", "limits", "events", "watches"})
    need(report["scope"] == "checkout-path/1" and report["closure"] == "UNPROVEN"
         and report["limits"] == list(LIMITS))
    need(type(report["events"]) is int and report["events"] >= 0
         and type(report["watches"]) is int and report["watches"] > 0)
    for group in GROUPS:
        values = report[group]
        need(type(values) is list and len(values) <= min(report["events"], LIMIT)
             and all(type(v) is str and re.fullmatch("[0-9a-f]{64}", v) for v in values)
             and values == sorted(set(values)))
    need(sum(len(report[k]) for k in GROUPS) <= LIMIT
         and set(report["gaps"]) <= set(report["writes"]))


def _arm(libc, fd, root, tracked):
    watches, omit = {}, set()

    def visit(rel):
        # Postorder prevents enumeration itself from becoming observed reads.
        with os.scandir(root / rel) as entries:
            for entry in entries:
                name = entry.name
                if name == ".git":
                    continue
                child = rel / name
                if entry.is_dir(follow_symlinks=False):
                    if rel.name != "node_modules" or name == ".cache" or name.startswith(".vite"):
                        visit(child)
                elif child.as_posix() in tracked and entry.is_file(follow_symlinks=False):
                    omit.add(child)
        wd = libc.inotify_add_watch(fd, os.fsencode(root / rel), WATCH)
        need(wd >= 0 and wd not in watches)
        watches[wd] = rel

    visit(Path("."))
    return watches, omit


def _events(chunk, watches):
    need(chunk)
    pos = 0
    while pos < len(chunk):
        need(len(chunk) - pos >= EVENT.size)
        wd, mask, _, size = EVENT.unpack_from(chunk, pos)
        pos += EVENT.size
        need(wd in watches and not mask & INVALID and mask & (READ | WRITE)
             and not mask & ~(READ | WRITE | ISDIR) and size % EVENT.size == 0
             and pos + size <= len(chunk))
        path = watches[wd]
        if size:
            name, nul, tail = chunk[pos:pos + size].partition(b"\0")
            need(nul and not any(tail) and name not in (b"", b".", b"..") and b"/" not in name)
            path /= os.fsdecode(name)
        pos += size
        yield path, mask


def _drain(fd, watches, omit, stop, result):
    paths = {k: set() for k in GROUPS}
    count = 0
    while True:
        finishing = stop.is_set()  # require a fresh empty read after command completion
        try:
            chunk = os.read(fd, 262144)
        except BlockingIOError:
            if finishing:
                break
            select.select([fd], [], [], 0.05)
            continue
        for path, mask in _events(chunk, watches):
            count += 1
            if mask & READ and (mask & ISDIR or path not in omit):
                paths["reads"].add(path)
            if mask & WRITE:
                paths["writes"].add(path)
                if mask & ISDIR and mask & EDGES:
                    paths["gaps"].add(path)
        need(sum(map(len, paths.values())) <= LIMIT)
    report = dict(scope="checkout-path/1", closure="UNPROVEN", limits=list(LIMITS),
                  events=count, watches=len(watches))
    report.update({k: sorted(map(key, values)) for k, values in paths.items()})
    validate(report)
    result.update(report)


@contextmanager
def observe(root, tracked=None):
    """Arm before entry. Publish only after clean drain and successful command."""
    libc = ctypes.CDLL(None, use_errno=True)
    fd = libc.inotify_init1(os.O_CLOEXEC | os.O_NONBLOCK)
    need(fd >= 0)
    try:
        try:
            watches, omit = _arm(libc, fd, Path(root), set(tracked or ()))
        except OSError:
            raise ValueError("checkout watch setup failed") from None
        stop = threading.Event()
        complete, result = {}, {}

        def run():
            try:
                _drain(fd, watches, omit, stop, complete)
            except Exception:
                # No thread traceback or path-bearing error in diagnostic logs.
                complete.clear()

        thread = threading.Thread(target=run)
        thread.start()
        try:
            yield result
        finally:
            stop.set()
            thread.join()
        need(complete)
        result.update(complete)
    finally:
        os.close(fd)
