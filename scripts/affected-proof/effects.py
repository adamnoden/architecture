"""Linux observations around an ordinary command. Never positive reuse evidence.

Observe the checkout including ignored dependencies, except .git internals.
Keep paths outside the reviewed input set and scratch contents out of artifacts.
"""
from collections import Counter
import ctypes
import errno
import re
import hashlib
import json
import os
from pathlib import Path
import stat
import struct
import time

# linux/inotify.h. Directory watches include immediate children only.
EVENT = struct.Struct("iIII")
ACCESS, OPEN, ISDIR = 0x1, 0x20, 0x40000000
CHANGES = 0x2 | 0x4 | 0x8 | 0x40 | 0x80 | 0x100 | 0x200 | 0x400 | 0x800
INVALID = 0x2000 | 0x4000 | 0x8000  # unmount, queue overflow, ignored
ONLYDIR, DONT_FOLLOW = 0x01000000, 0x02000000
LIMITS = ["no process attribution", "failed lookups and metadata reads invisible",
          "mmap and external aliases unproved", "new directories not recursively watched",
          "Git internals, external runtime, clock, network and IPC not mediated"]


def require(condition, message):
    if not condition:
        raise ValueError(message)


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(",", ":")).encode()).hexdigest()


def inventory(root, *, checkout=False):
    directories = []
    rows = []
    counts = Counter(files=0, aliases=0, directories=0, bytes=0)

    def visit(folder):
        directories.append(folder)
        with os.scandir(folder) as entries:
            for entry in sorted(entries, key=lambda item: item.name):
                if checkout and folder == root and entry.name == ".git":
                    continue
                path = Path(entry.path)
                meta = entry.stat(follow_symlinks=False)
                mode = meta.st_mode
                if stat.S_ISDIR(mode):
                    counts["directories"] += 1
                    token = "directory"
                    visit(path)
                elif stat.S_ISLNK(mode):
                    counts["aliases"] += 1
                    token = os.readlink(path)
                elif stat.S_ISREG(mode):
                    counts["files"] += 1
                    counts["bytes"] += meta.st_size
                    counts["aliases"] += int(meta.st_nlink > 1)
                    with open(os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK), "rb") as stream:
                        require(os.path.samestat(os.fstat(stream.fileno()), meta), "inventory race")
                        token = hashlib.file_digest(stream, "sha256").hexdigest()
                else:
                    raise ValueError("unexpected special file")
                rows.append([str(path.relative_to(root)), mode, meta.st_nlink, token])

    visit(root)
    return dict(counts, sha256=digest(rows)), directories


def events(chunk, watches):
    offset = 0
    while offset < len(chunk):
        require(len(chunk) - offset >= EVENT.size, "short event")
        wd, mask, _, size = EVENT.unpack_from(chunk, offset)
        offset += EVENT.size
        require(not mask & INVALID and wd in watches, "lost events")
        require(offset + size <= len(chunk), "short event name")
        name = os.fsdecode(chunk[offset:offset + size].split(b"\0")[0])
        offset += size
        yield watches[wd] / name, mask


def observe(directories, scratch, invoke):
    libc = ctypes.CDLL(None, use_errno=True)
    fd = libc.inotify_init1(os.O_CLOEXEC | os.O_NONBLOCK)
    require(fd >= 0, "inotify unavailable")
    watches = {}
    activity = {}
    try:
        for directory in [*directories, scratch]:
            wd = libc.inotify_add_watch(fd, os.fsencode(directory),
                                        ACCESS | OPEN | CHANGES | ONLYDIR | DONT_FOLLOW)
            require(wd >= 0 and wd not in watches, "incomplete or aliased directory watches")
            watches[wd] = directory
        result = invoke()
        while True:
            try:
                chunk = os.read(fd, 262144)
            except BlockingIOError:
                break
            require(chunk, "unexpected end of event queue")
            for path, mask in events(chunk, watches):
                activity[path] = activity.get(path, 0) | mask
    finally:
        os.close(fd)
    return result, activity


def measure(root, scratch, inputs, invoke):
    started = time.monotonic()
    before, dirs = inventory(root, checkout=True)
    require(not any(scratch.iterdir()), "nonempty scratch")
    result, activity = observe(dirs, scratch, invoke)
    after, _ = inventory(root, checkout=True)
    temp, _ = inventory(scratch)
    require(before == after, "persistent checkout drift")
    reads, outside = set(), set()
    scratch_changes = 0
    for path, mask in activity.items():
        if path.is_relative_to(scratch):
            scratch_changes += int(bool(mask & CHANGES))
            continue
        require(not mask & CHANGES, "transient checkout write")
        if mask & (OPEN | ACCESS) and not mask & ISDIR:
            name = str(path.relative_to(root))
            (reads if name in inputs else outside).add(name)
    return result, dict(scope="checkout-inotify/1", checkout=before, after=after,
                        observed=sorted(reads), outsideCount=len(outside), outsideSHA256=digest(sorted(outside)),
                        scratch=temp, scratchChangedEntries=scratch_changes, limits=LIMITS,
                        elapsedSeconds=time.monotonic() - started, closure="UNPROVEN")


def validate(report, inputs, required, elapsed):
    fields = {"scope", "checkout", "after", "observed", "outsideCount", "outsideSHA256",
              "scratch", "scratchChangedEntries", "limits", "elapsedSeconds", "closure"}
    require(type(report) is dict and set(report) in (fields, fields | {"trace"})
            and report["scope"] == "checkout-inotify/1" and report["closure"] == "UNPROVEN"
            and report["limits"] == LIMITS, "unsupported observation claim")
    for key in ("checkout", "after", "scratch"):
        meta = report[key]
        require(type(meta) is dict and set(meta) == {"files", "aliases", "directories", "bytes", "sha256"}
                and all(type(meta[k]) is int and meta[k] >= 0 for k in ("files", "aliases", "directories", "bytes")),
                "bad inventory")
        check_digest(meta["sha256"])
    require(report["checkout"] == report["after"] and report["checkout"]["files"] >= len(inputs),
            "changed or incomplete inventory")
    reads = report["observed"]
    require(reads == sorted(set(reads)) and set(reads) <= set(inputs) and required in reads,
            "missing or unknown observed input")
    check_digest(report["outsideSHA256"])
    require(type(report["outsideCount"]) is int and report["outsideCount"] >= 0
            and (report["outsideCount"] == 0) == (report["outsideSHA256"] == digest([])), "outside reads")
    require(type(report["scratchChangedEntries"]) is int and report["scratchChangedEntries"] >= 0,
            "scratch events")
    require(type(report["elapsedSeconds"]) in (float, int) and elapsed <= report["elapsedSeconds"] < 2400,
            "observation duration")


def scratch_summary(observation):
    meta = observation["scratch"]
    return {"files": meta["files"], "inventorySHA256": meta["sha256"]}


def validate_scratch_summary(summary, observation):
    require(type(summary) is dict and set(summary) == {"files", "inventorySHA256"}
            and type(summary["files"]) is int and summary["files"] >= 0
            and summary == scratch_summary(observation), "invalid scratch summary")
    check_digest(summary["inventorySHA256"])


def check_digest(value):
    require(isinstance(value, str) and len(value) == 64 and all(c in "0123456789abcdef" for c in value),
            "invalid inventory digest")


# Only a stock hosted runner may opt in by actually supporting child tracing.
# Capture metadata in disposable storage. Do not export raw names, arguments,
# credentials or payloads. Counts can falsify closure, never establish it.
TRACE = ["-ff", "-q", "-yy", "-s", "0", "-e",
         "trace=%file,%process,getdents64,io_uring_setup,io_uring_register,io_uring_enter,sendmsg,recvmsg,connect"]


# Only reviewed vocabulary may appear as a counter key, even for malformed lines.
SYSCALLS = frozenset("""
access acct chdir chmod chown chroot clone clone3 connect creat execve execveat
exit exit_group faccessat faccessat2 fchdir fchmod fchmodat fchmodat2 fchown
fchownat fstat fstat64 fstatat64 fstatfs fstatfs64 futimesat getcwd getdents
getdents64 getxattr lgetxattr fgetxattr listxattr llistxattr flistxattr
setxattr lsetxattr fsetxattr removexattr lremovexattr fremovexattr inotify_add_watch
io_uring_setup io_uring_register io_uring_enter kill lchown link linkat lstat
lstat64 mkdir mkdirat mknod mknodat mount mount_setattr move_mount name_to_handle_at
newfstatat open openat openat2 open_by_handle_at open_tree pidfd_open
pidfd_send_signal pivot_root readlink readlinkat recvmsg rename renameat renameat2
rmdir sendmsg setns stat stat64 statfs statfs64 statx symlink symlinkat tgkill
tkill truncate truncate64 umount umount2 unlink unlinkat unshare uselib utime
utimensat utimes vfork fork wait4 waitid waitpid
""".split())
ERRNOS = frozenset(errno.errorcode.values()) | {
    "EWOULDBLOCK", "EDEADLOCK", "ENOTSUP", "ERESTARTSYS", "ERESTARTNOHAND",
    "ERESTARTNOINTR", "ERESTART_RESTARTBLOCK"}
CALL = re.compile(rb"^([a-z][a-z0-9_]{0,63})\(")
RESULT = re.compile(rb"^\s+=\s+\S")
FAILED = re.compile(rb"^\s+=\s+-1(?:\s+([A-Z][A-Z0-9_]{0,63}))?(?=\s|$)")


def trace_call(line):
    """Find the result outside quotes, comments and nested parentheses."""
    match = CALL.match(line)
    if not match:
        return None, None, True
    token = match.group(1).decode("ascii")
    name = token if token in SYSCALLS else "unknown"
    at = match.end()
    depth = 1
    quote = None
    while at < len(line):
        ch = line[at]
        if quote is not None:
            if ch == 92:
                at += 2
                continue
            if ch == quote:
                quote = None
        elif line[at:at+2] == b"/*":
            end = line.find(b"*/", at+2)
            if end < 0:
                return name, None, True
            at = end+2
            continue
        elif ch in (34, 39):
            quote = ch
        elif ch == 60:  # unquoted descriptor labels can contain arbitrary path syntax
            return name, None, True
        elif ch == 40:
            depth += 1
        elif ch == 41:
            depth -= 1
            if depth == 0:
                tail = line[at+1:]
                if not RESULT.match(tail):
                    return name, None, True
                failed = FAILED.match(tail)
                if not failed:
                    return name, None, False
                raw = failed.group(1)
                code = raw.decode("ascii") if raw else "unknown"
                return name, code if code in ERRNOS else "unknown", False
        at += 1
    return name, None, True


def summarize(folder):
    counts = Counter()
    errors = Counter()
    threads = 0
    incomplete = 0
    total = 0
    for child in folder.glob("events.*"):
        threads += 1
        total += child.stat().st_size
        require(total <= 32 * 1024 * 1024 and threads <= 512, "trace budget exceeded")
        rows = child.read_bytes().splitlines()
        if not rows or rows[-1] != b"+++ exited with 0 +++":
            incomplete += 1
        for line in rows:
            if line == b"+++ exited with 0 +++":
                continue
            name, code, unresolved = trace_call(line)
            if name is not None:
                counts[name] += 1
            if code is not None:
                errors[code] += 1
            incomplete += int(unresolved)
    require(threads and counts["execve"], "empty process observation")
    return dict(tasks=threads, calls=dict(counts), failures=dict(errors), unresolved=incomplete)


def ordinary(timed, argv, env):
    import subprocess
    import tempfile

    tracer = Path("/usr/bin/strace")
    held = {"status": "unsupported"}
    if os.environ.get("RUNNER_ENVIRONMENT") != "github-hosted" or not tracer.is_file():
        return timed(argv, env=env), held
    with tempfile.TemporaryDirectory() as tmp:
        folder = Path(tmp)
        probe = subprocess.run([tracer, *TRACE, "-o", folder / "probe", "--", "/usr/bin/true"],
                               env=env, capture_output=True, timeout=10)
        if probe.returncode or probe.stderr:
            return timed(argv, env=env), held
        signature = hashlib.sha256(tracer.read_bytes()).hexdigest()
        result = timed([tracer, *TRACE, "-o", folder / "events", "--", *argv], env=env)
        require(hashlib.sha256(tracer.read_bytes()).hexdigest() == signature, "tracer drift")
        return result, dict(status="diagnostic", binary=signature, options=TRACE, **summarize(folder))


def validate_trace(trace):
    if trace == {"status": "unsupported"}:
        return
    require(type(trace) is dict and set(trace) == {"status", "binary", "options", "tasks", "calls", "failures", "unresolved"}
            and trace["status"] == "diagnostic" and trace["options"] == TRACE, "invalid tracer")
    check_digest(trace["binary"])
    require(type(trace["tasks"]) is int and 0 < trace["tasks"] <= 512
            and type(trace["unresolved"]) is int and trace["unresolved"] >= 0, "bad task count")
    for group, known in (("calls", SYSCALLS), ("failures", ERRNOS)):
        require(type(trace[group]) is dict and all(key in known | {"unknown"} and type(n) is int and n > 0
                    for key, n in trace[group].items()), "invalid observation count")
    require(trace["calls"].get("execve", 0) > 0, "missing exec")
