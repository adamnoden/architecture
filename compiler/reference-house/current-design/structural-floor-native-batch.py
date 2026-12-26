"""Invocation-local scheduler for three independent, exact floor native requests.

No numerical method, source adoption or recovery occurs here.  The TypeScript
caller supplies live commands and consumes their original stdout exactly once.
Linux-only resource admission, at most two native children, no cached results.
"""
from __future__ import annotations

import ctypes
import hashlib
import json
import os
from pathlib import Path
import signal
import subprocess
import sys
import time

MIB = 2**20
RESERVE = 1024 * MIB
CUSHION = 256 * MIB
# Prior measured full worker peaks: 1118/1605/981 MiB. Inflate and reserve;
# these are admission budgets, not a proof of absolute future memory safety.
BUDGET = {"ordinary": 1230*MIB, "finite": 1755*MIB, "manifest": 1080*MIB}


class BatchError(RuntimeError):
    pass


def host_available():
    try:
        row = next(line for line in Path("/proc/meminfo").read_text().splitlines()
                   if line.startswith("MemAvailable:"))
        return int(row.split()[1])*1024
    except (OSError, ValueError, StopIteration, IndexError):
        return None


def cgroup_available():
    """Honor a visible Linux v2 memory limit, including ancestor limits.

    Some included environments expose /proc but not the cgroup filesystem.
    Report that explicitly; an explicit host-only qualification is permitted.
    A *visible* finite limit with unavailable usage is a hard unknown.
    """
    def unescape(value):
        for escaped, decoded in (("\\040", " "), ("\\011", "\t"), ("\\012", "\n"), ("\\134", "\\")):
            value = value.replace(escaped,decoded)
        return value
    try:
        row = next((r for r in Path("/proc/self/cgroup").read_text().splitlines()
                    if r.startswith("0::")),None)
        if row is None:
            return None,"unavailable"
        member=Path(row.split(":",2)[2])
        mounts=[]
        for line in Path("/proc/self/mountinfo").read_text().splitlines():
            before,after=line.split(" - ",1)
            if after.split()[0]=="cgroup2":
                fields=before.split()
                mounts.append((Path(unescape(fields[3])),Path(unescape(fields[4]))))
        if not mounts:
            return None,"unavailable"
        limits=[]
        visible=False
        for mount_root,mount in mounts:
            if member.is_relative_to(mount_root):
                current=mount/member.relative_to(mount_root)
            elif member==Path("/"):
                # Cgroup-namespaced task may see itself at "/" while the
                # mount root names its outer hierarchy.
                current=mount
            else:
                continue
            if ".." in current.parts:
                return None,"unknown"
            if not (current/"memory.max").is_file():
                if (mount/"memory.max").is_file():
                    return None,"unknown"
                continue
            visible=True
            while current.is_relative_to(mount):
                limit_file=current/"memory.max"
                if limit_file.is_file():
                    limit=limit_file.read_text().strip()
                    if limit!="max":
                        limits.append(max(0,int(limit)-int((current/"memory.current").read_text())))
                if current==mount:
                    break
                current=current.parent
        if not visible:
            return None,"unavailable"
        return (min(limits),"limited") if limits else (None,"unlimited")
    except (OSError,ValueError,IndexError):
        return None,"unknown"


def available():
    host = host_available()
    group, state = cgroup_available()
    if host is None or state == "unknown":
        return None, host, group, state
    return min(host, group) if group is not None else host, host, group, state


def tree_rss(pid):
    """Sum owned descendants from the Linux proc table, including containers
    which expose /proc/<pid>/stat but not task/<tid>/children.
    Unknown or inaccessible process accounting defers additional launches.
    """
    if not sys.platform.startswith("linux"):
        return None
    processes={}
    children={}
    try:
        for path in Path("/proc").iterdir():
            if not path.name.isdigit():
                continue
            try:
                fields=(path/"stat").read_text().rsplit(")",1)[1].split()
            except FileNotFoundError:
                continue # process exited during snapshot
            process=int(path.name)
            children.setdefault(int(fields[1]),[]).append(process)
            processes[process]=int(fields[21])*os.sysconf("SC_PAGE_SIZE")
        if pid not in processes:
            return None
        seen=set()
        pending=[pid]
        while pending:
            child=pending.pop()
            if child in seen:
                continue
            seen.add(child)
            pending.extend(children.get(child,[]))
        return sum(processes[child] for child in seen)
    except (OSError,ValueError,IndexError,KeyError):
        return None


def remaining_growth(active_sizes, breached):
    if breached or any(rss is None or rss > BUDGET[name] for name, rss in active_sizes.items()):
        return None
    return sum(BUDGET[name] - rss for name, rss in active_sizes.items())


def required_memory(name, active_sizes, breached):
    growth = remaining_growth(active_sizes, breached)
    return None if growth is None else RESERVE+CUSHION+BUDGET[name]+growth


def sha(path):
    h = hashlib.sha256()
    with path.open("rb") as stream:
        while block := stream.read(MIB):
            h.update(block)
    return h.hexdigest()


def attach_parent_death(expected_parent):
    # SIGTERM on supervising process death, including SIGKILL of that parent.
    # The signal handler is installed before this is called. Native children
    # also receive parent-death SIGTERM if this scheduler disappears.
    libc = ctypes.CDLL(None, use_errno=True)
    if libc.prctl(1, signal.SIGTERM, 0, 0, 0) != 0:
        raise OSError(ctypes.get_errno(), "PR_SET_PDEATHSIG")
    if os.getppid() != expected_parent:
        os.kill(os.getpid(), signal.SIGTERM)


def native_child_parent_death(expected_parent):
    signal.signal(signal.SIGTERM, signal.SIG_DFL)
    signal.signal(signal.SIGINT, signal.SIG_DFL)
    attach_parent_death(expected_parent)


def terminate_group(pid, signum):
    try:
        os.killpg(pid, signum)
    except ProcessLookupError:
        pass


def group_exists(pid):
    try:
        os.killpg(pid, 0)
        return True
    except ProcessLookupError:
        return False


def stop_child(proc):
    """Terminate and reap the owned process group before returning or relaunch."""
    terminate_group(proc.pid, signal.SIGTERM)
    try:
        proc.wait(timeout=3)
    except subprocess.TimeoutExpired:
        terminate_group(proc.pid, signal.SIGKILL)
        proc.wait()
    if group_exists(proc.pid):
        terminate_group(proc.pid, signal.SIGKILL)
        # An exited process may leave descendants in its group. Do not claim a
        # clean success for this unsupported child topology.
        deadline = time.monotonic()+3
        while group_exists(proc.pid) and time.monotonic() < deadline:
            # As a Linux subreaper, we own newly orphaned descendants in
            # this native group after its leader exits. Reap these as well.
            try:
                while os.waitpid(-proc.pid, os.WNOHANG)[0]:
                    pass
            except ChildProcessError:
                pass
            time.sleep(.05)
        if group_exists(proc.pid):
            raise BatchError(f"Owned native process group {proc.pid} did not disappear")


def run_batch(directory, cap, jobs, expected_parent):
    """Fresh subprocesses only. A prelaunch skip may use the original serial path.

    After any native launch, scheduler/resource/ordinary/manifest errors are
    fatal (no duplicate solve or stale fallback). A finite process failure is
    retained as unsupported at its original TS adapter, not as a substitute.
    """
    if cap not in (1, 2) or [j["name"] for j in jobs] != list(BUDGET):
        raise BatchError("Exact ordinary/finite/manifest batch required")
    if any(os.environ.get(key) != "1" for key in ("OPENBLAS_NUM_THREADS", "OMP_NUM_THREADS")):
        raise BatchError("Original single-threaded native child environment required")
    report = {"workers":cap, "status":"not-started", "actualMaxActive":0,
              "minHostAvailableBytes":None, "minCgroupAvailableBytes":None,
              "peakNativeTreeRssBytes":0, "cgroupStates":[], "children":[], "launches":[],
              "sampledBudgetExceeded":[], "unknownRSSObserved":[]}
    started = time.monotonic()
    current, host, group, state = available()
    initial = max((4096 if cap == 2 else 3072)*MIB,
                  RESERVE+CUSHION+sum(sorted(BUDGET.values(), reverse=True)[:cap]))
    report["initialHeadroomBytes"] = current
    report["initialRequiredBytes"] = initial
    report["cgroupStates"].append(state)
    if not sys.platform.startswith("linux") or current is None or current < initial:
        report.update(status="not-started", reason="insufficient-known-initial-headroom")
        return report

    active = {}
    pending = list(jobs)
    sampled_breaches = set()
    sampled_peaks = {}
    unknown = set()
    interrupted = None
    def mark_signal(signum, frame):
        nonlocal interrupted
        interrupted = signum
    def ensure_live():
        if interrupted is not None:
            raise BatchError(f"Native batch interrupted by signal {interrupted}")
    def sample():
        headroom, host_value, group_value, group_state = available()
        if group_state not in report["cgroupStates"]:
            report["cgroupStates"].append(group_state)
        for key, value in (("minHostAvailableBytes",host_value), ("minCgroupAvailableBytes",group_value)):
            if value is not None:
                previous = report[key]
                report[key] = value if previous is None else min(previous,value)
        sizes = {name:tree_rss(proc.pid) for name,(_,proc,_,_) in active.items()}
        report["peakNativeTreeRssBytes"] = max(report["peakNativeTreeRssBytes"],sum(v for v in sizes.values() if v is not None))
        for name, value in sizes.items():
            if value is None:
                unknown.add(name)
            else:
                sampled_peaks[name] = max(sampled_peaks.get(name,0),value)
                if value > BUDGET[name]:
                    sampled_breaches.add(name)
        if active and (headroom is None or headroom < RESERVE):
            raise BatchError("Known native batch memory reserve lost; batch aborted")
        return headroom, sizes

    def files(name):
        return [directory/f"{name}.{suffix}" for suffix in ("stdin","stdout","stderr")]
    def finish(name, job, proc, began, epoch, usage, failure=None):
        _, out, err = files(name)
        output_size, error_size = out.stat().st_size, err.stat().st_size
        if failure is None and (output_size > job["maxBuffer"] or error_size > job["maxBuffer"]):
            failure = "maxBuffer"
        if failure is None and proc.returncode:
            failure = "exit"
        if group_exists(proc.pid):
            stop_child(proc)
            raise BatchError(f"Native operation {name} left an unexpected live process group")
        row = {"name":name, "pid":proc.pid, "startEpochNs":str(epoch), "finishEpochNs":str(time.time_ns()),
               "wallS":time.monotonic()-began, "returncode":proc.returncode, "failure":failure,
               "userS":usage.ru_utime if usage is not None else None,
               "systemS":usage.ru_stime if usage is not None else None,
               "kernelPeakRssBytes":usage.ru_maxrss*1024 if usage is not None else None,
               "sampledTreePeakRssBytes":sampled_peaks.get(name,0),
               "budgetRssBytes":BUDGET[name], "stdoutBytes":output_size, "stderrBytes":error_size,
               "stdoutSHA256":sha(out), "stderrSHA256":sha(err), "inputSHA256":sha(files(name)[0])}
        report["children"].append(row)
        if failure and name != "finite":
            with err.open("rb") as error_stream:
                detail=error_stream.read(4096).decode("utf8",errors="replace")
            raise BatchError(f"Native operation {name} failed ({failure}, {proc.returncode}): {detail}")
    previous_handlers = {s:signal.signal(s,mark_signal) for s in (signal.SIGTERM,signal.SIGINT)}
    try:
        attach_parent_death(expected_parent)
        ensure_live()
        # Normally these numerical children have no subprocesses. A graceful
        # abort still owns and reaps an unexpected descendant in their group.
        if ctypes.CDLL(None,use_errno=True).prctl(36,1,0,0,0)!=0:
            raise OSError(ctypes.get_errno(),"PR_SET_CHILD_SUBREAPER")
        scheduler_pid = os.getpid()
        for job in jobs:
            # Exclusivity and raw byte identity: no historical stdout path exists.
            stdin,stdout,stderr = files(job["name"])
            if stdout.exists() or stderr.exists() or stdin.exists():
                raise BatchError("Native batch workspace is not fresh")
            stdin.write_bytes(job["input"].encode("utf8"))
        while pending or active:
            ensure_live()
            sample()
            for name,(job,proc,began,epoch) in list(active.items()):
                pid,status,usage = os.wait4(proc.pid, os.WNOHANG)
                if pid:
                    proc.returncode = os.waitstatus_to_exitcode(status)
                    finish(name,job,proc,began,epoch,usage)
                    del active[name]
                    continue
                _,out,err = files(name)
                failure = None
                if job.get("timeout") is not None and (time.monotonic()-began)*1000 > job["timeout"]:
                    failure = "timeout"
                elif out.stat().st_size > job["maxBuffer"] or err.stat().st_size > job["maxBuffer"]:
                    failure = "maxBuffer"
                if failure:
                    stop_child(proc)
                    finish(name,job,proc,began,epoch,None,failure)
                    del active[name]
            while pending and len(active) < cap:
                ensure_live()
                job = pending[0]
                name = job["name"]
                headroom,sizes = sample()
                needed = required_memory(name,sizes,sampled_breaches.intersection(active))
                if needed is None or headroom is None or headroom < needed:
                    if not active:
                        # A resource failure after entering the batch never
                        # restarts native work or substitutes archived results.
                        raise BatchError("Insufficient safe native memory for remaining operation")
                    break
                stdin,stdout,stderr = files(name)
                began,epoch = time.monotonic(),time.time_ns()
                pending.pop(0)
                try:
                    with stdin.open("rb") as src,stdout.open("xb") as dst,stderr.open("xb") as errors:
                        proc = subprocess.Popen([job["file"],*job["args"]], cwd=job["cwd"], stdin=src,
                                                stdout=dst,stderr=errors,
                                                start_new_session=True,
                                                preexec_fn=lambda:native_child_parent_death(scheduler_pid))
                        active[name]=(job,proc,began,epoch)
                except OSError as error:
                    if name != "finite":
                        raise
                    report["children"].append({"name":name,"failure":"spawn","message":str(error),
                      "inputSHA256":sha(stdin),"stdoutSHA256":sha(stdout),"stderrSHA256":sha(stderr),"stdoutBytes":0,"stderrBytes":0})
                    continue
                report["actualMaxActive"]=max(report["actualMaxActive"],len(active))
                report["launches"].append({"name":name,"pid":proc.pid,"active":list(active),
                  "headroomBytes":headroom,"requiredBytes":needed,"activeRssBytes":sizes})
                ensure_live()
            if active:
                time.sleep(.1)
        ensure_live()
        if sorted(row["name"] for row in report["children"]) != sorted(BUDGET):
            raise BatchError("Incomplete native batch")
        report["status"]="completed"
    except BaseException:
        report["status"]="aborted"
        report["sampledBudgetExceeded"]=sorted(sampled_breaches)
        report["unknownRSSObserved"]=sorted(unknown)
        report["wallS"]=time.monotonic()-started
        print("STR_FLOOR_NATIVE_BATCH "+json.dumps(report,allow_nan=False),file=sys.stderr)
        raise
    finally:
        for signum in previous_handlers:
            signal.signal(signum,signal.SIG_IGN)
        cleanup_error = None
        for _,proc,_,_ in list(active.values()):
            try:
                stop_child(proc)
            except BaseException as error:
                cleanup_error = error
        for signum,handler in previous_handlers.items():
            signal.signal(signum,handler)
        if cleanup_error:
            raise cleanup_error
    report["sampledBudgetExceeded"] = sorted(sampled_breaches)
    report["unknownRSSObserved"] = sorted(unknown)
    report["wallS"] = time.monotonic()-started
    return report


if __name__ == "__main__":
    directory = Path(sys.argv[1]).resolve()
    payload = json.load(sys.stdin)
    json.dump(run_batch(directory,payload["workers"],payload["jobs"],payload["parentPid"]),sys.stdout,allow_nan=False)
