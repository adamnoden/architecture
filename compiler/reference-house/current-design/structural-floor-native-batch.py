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


def child_identity(pid):
    """Linux proc PPID, start-time ticks, process group and session identity."""
    try:
        fields = Path(f"/proc/{pid}/stat").read_text().rsplit(")",1)[1].split()
        return int(fields[1]), int(fields[19]), int(fields[2]), int(fields[3])
    except (FileNotFoundError, ProcessLookupError):
        return None


def owned_children():
    # The included host does not expose task/<tid>/children. Scan the same
    # visible proc table as tree_rss; never follow an unverified process group.
    result = {}
    for path in Path("/proc").iterdir():
        if path.name.isdigit():
            pid = int(path.name)
            identity = child_identity(pid)
            if identity is not None and identity[0] == os.getpid():
                result[pid] = identity
    return result


def signal_owned_child(pid, identity, signum):
    """Target only a verified direct child through a kernel PID handle.

    A child may exit between enumeration and signaling; never fall back to
    numeric PID/group signaling. The PID handle itself cannot be recycled.
    """
    if identity is None or identity[0] != os.getpid() or child_identity(pid) != identity:
        return
    try:
        fd = os.pidfd_open(pid)
    except ProcessLookupError:
        return
    try:
        if child_identity(pid) == identity:
            try:
                signal.pidfd_send_signal(fd, signum)
            except ProcessLookupError:
                pass
    finally:
        os.close(fd)


def pidfd_supported():
    try:
        fd = os.pidfd_open(os.getpid())
        try:
            signal.pidfd_send_signal(fd, 0)
        finally:
            os.close(fd)
        return True
    except (AttributeError, OSError):
        return False


def wait_exit_without_reap(pid, seconds):
    deadline = time.monotonic()+seconds
    while True:
        if os.waitid(os.P_PID,pid,os.WEXITED|os.WNOHANG|os.WNOWAIT) is not None:
            return True
        remaining = deadline-time.monotonic()
        if remaining <= 0:
            return False
        time.sleep(min(.05,remaining))


def drain_cancelled_session(proc, identity, known_leaders):
    """Expected timeout/maxBuffer cancellation may reap its own session only.

    The exited leader is deliberately NOT reaped yet (waitid WNOWAIT), so
    its PID/session/group cannot be reused while attributing adopted children.
    A detached or otherwise unattributed child is not excused by cancellation.
    """
    if child_identity(proc.pid) != identity or identity[2:] != (proc.pid,proc.pid):
        raise BatchError("Cancelled native session identity cannot be established")
    deadline = time.monotonic()+3
    while time.monotonic() < deadline:
        children = {pid: child for pid,child in owned_children().items()
                    if pid not in known_leaders and child[2:] == (proc.pid,proc.pid)}
        if not children:
            return
        for pid,child in children.items():
            signal_owned_child(pid,child,signal.SIGKILL)
            if child_identity(pid) == child:
                try:
                    os.waitpid(pid,os.WNOHANG)
                except ChildProcessError:
                    pass
        time.sleep(min(.05,max(0,deadline-time.monotonic())))
    raise BatchError(f"Cancelled native session {proc.pid} did not drain")


def stop_child(proc, identity, clean_session=False, known_leaders=()):
    """Bounded termination of the known leader, with no numeric group kill."""
    if proc.returncode is not None:
        return
    signal_owned_child(proc.pid, identity, signal.SIGTERM)
    if not wait_exit_without_reap(proc.pid,3):
        signal_owned_child(proc.pid, identity, signal.SIGKILL)
        if not wait_exit_without_reap(proc.pid,3):
            raise BatchError(f"Owned native child {proc.pid} did not exit")
    try:
        if clean_session:
            drain_cancelled_session(proc,identity,known_leaders)
    finally:
        # The leader is known waitable and was deliberately held unreaped.
        # Keep its Popen bookkeeping coherent even if session cleanup failed.
        try:
            proc.wait(timeout=3)
        except subprocess.TimeoutExpired as error:
            raise BatchError(f"Owned native child {proc.pid} did not reap") from error


def drain_owned_children():
    """After all known leaders, terminate/reap adopted descendants to ECHILD.

    Linux subreaper adoption covers this visible host/PID namespace. A hard
    kill of the helper itself cannot guarantee arbitrary escaped descendants.
    """
    deadline = time.monotonic()+3
    adopted = set()
    while time.monotonic() < deadline:
        try:
            pid, _ = os.waitpid(-1, os.WNOHANG)
        except ChildProcessError:
            return adopted  # ECHILD: no waitable OR live owned children remain
        if pid:
            adopted.add(pid)
            continue
        for pid, identity in owned_children().items():
            adopted.add(pid)
            signal_owned_child(pid, identity, signal.SIGKILL)
        time.sleep(min(.05,max(0,deadline-time.monotonic())))
    raise BatchError("Owned native descendants did not drain to ECHILD")


def job_deadline(job, began):
    timeout = job.get("timeout")
    return None if timeout in (None,0) else began+timeout/1000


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
    if not pidfd_supported():
        report.update(status="not-started", reason="linux-pidfd-unavailable")
        return report

    active = {}
    pending = list(jobs)
    sampled_breaches = set()
    sampled_peaks = {}
    unknown = set()
    interrupted = None
    subreaper = False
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
        sizes = {name:tree_rss(proc.pid) for name,(_,proc,_,_,_) in active.items()}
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
    def ensure_no_adopted():
        # A leader that exits before a descendant causes synchronous kernel
        # reparenting to this subreaper. Reject unsupported topology before
        # accepting its outputs or starting another operation. Do not reap
        # arbitrary children while known leaders need individual wait4 usage.
        unexpected = set(owned_children()).difference(proc.pid for _,proc,_,_,_ in active.values())
        if unexpected:
            raise BatchError(f"Native operation left unexpected adopted children: {sorted(unexpected)}")
    def finish(name, job, proc, began, epoch, usage, failure=None):
        _, out, err = files(name)
        output_size, error_size = out.stat().st_size, err.stat().st_size
        if failure is None and (output_size > job["maxBuffer"] or error_size > job["maxBuffer"]):
            failure = "maxBuffer"
        if failure is None and proc.returncode:
            failure = "exit"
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
        # Normally these numerical children have no subprocesses. Adoption
        # also covers unexpected detached descendants on this Linux host.
        if ctypes.CDLL(None,use_errno=True).prctl(36,1,0,0,0)!=0:
            raise OSError(ctypes.get_errno(),"PR_SET_CHILD_SUBREAPER")
        subreaper = True
        scheduler_pid = os.getpid()
        for job in jobs:
            # Exclusivity and raw byte identity: no historical stdout path exists.
            stdin,stdout,stderr = files(job["name"])
            if stdout.exists() or stderr.exists() or stdin.exists():
                raise BatchError("Native batch workspace is not fresh")
            stdin.write_bytes(job["input"].encode("utf8"))
        while pending or active:
            ensure_live()
            ensure_no_adopted()
            sample()
            for name,(job,proc,began,epoch,identity) in list(active.items()):
                pid,status,usage = os.wait4(proc.pid, os.WNOHANG)
                observed = time.monotonic()
                deadline = job_deadline(job,began)
                if pid:
                    proc.returncode = os.waitstatus_to_exitcode(status)
                    del active[name]
                    ensure_no_adopted()
                    # Linux wait4 does not supply the exit monotonic instant.
                    # A completion observed at/after the deadline is timeout,
                    # even when its exit code and stdout would otherwise pass.
                    failure = "timeout" if deadline is not None and observed >= deadline else None
                    finish(name,job,proc,began,epoch,usage,failure)
                    continue
                _,out,err = files(name)
                failure = None
                if deadline is not None and observed >= deadline:
                    failure = "timeout"
                elif out.stat().st_size > job["maxBuffer"] or err.stat().st_size > job["maxBuffer"]:
                    failure = "maxBuffer"
                if failure:
                    stop_child(proc,identity,clean_session=True,
                               known_leaders={leader.pid for _,leader,_,_,_ in active.values()})
                    del active[name]
                    ensure_no_adopted()
                    finish(name,job,proc,began,epoch,None,failure)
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
                ensure_no_adopted()
                stdin,stdout,stderr = files(name)
                began,epoch = time.monotonic(),time.time_ns()
                pending.pop(0)
                try:
                    with stdin.open("rb") as src,stdout.open("xb") as dst,stderr.open("xb") as errors:
                        proc = subprocess.Popen([job["file"],*job["args"]], cwd=job["cwd"], stdin=src,
                                                stdout=dst,stderr=errors,
                                                start_new_session=True,
                                                preexec_fn=lambda:native_child_parent_death(scheduler_pid))
                        active[name]=(job,proc,began,epoch,None)
                except OSError as error:
                    if name != "finite":
                        raise
                    report["children"].append({"name":name,"failure":"spawn","message":str(error),
                      "inputSHA256":sha(stdin),"stdoutSHA256":sha(stdout),"stderrSHA256":sha(stderr),"stdoutBytes":0,"stderrBytes":0})
                    continue
                identity = child_identity(proc.pid)
                if identity is None or identity[0] != scheduler_pid:
                    raise BatchError("Native child identity cannot be established")
                active[name]=(job,proc,began,epoch,identity)
                report["actualMaxActive"]=max(report["actualMaxActive"],len(active))
                report["launches"].append({"name":name,"pid":proc.pid,"active":list(active),
                  "headroomBytes":headroom,"requiredBytes":needed,"activeRssBytes":sizes})
                ensure_live()
            if active:
                deadlines = [d for job,_,began,_,_ in active.values() if (d:=job_deadline(job,began)) is not None]
                time.sleep(min(.1,max(0,min(deadlines)-time.monotonic())) if deadlines else .1)
        ensure_live()
        if sorted(row["name"] for row in report["children"]) != sorted(BUDGET):
            raise BatchError("Incomplete native batch")
    except BaseException:
        report["status"]="aborted"
        raise
    finally:
        cleanup_error = None
        for _,proc,_,_,identity in list(active.values()):
            try:
                stop_child(proc,identity)
            except BaseException as error:
                cleanup_error = error
        if subreaper:
            try:
                if any(proc.returncode is None for _,proc,_,_,_ in active.values()):
                    # Do not let an undifferentiated wait(-1) steal a known
                    # leader from Popen or claim closure after a failed reap.
                    raise BatchError("Known native leaders did not reap; ECHILD unproven")
                adopted = drain_owned_children()
                report["cleanup"]={"boundary":"linux-subreaper","reapedECHILD":True}
                if adopted and report["status"] != "aborted":
                    cleanup_error = BatchError(f"Native batch left unexpected adopted children: {sorted(adopted)}")
            except BaseException as error:
                cleanup_error = error
        if interrupted is not None and report["status"] != "aborted":
            cleanup_error = BatchError(f"Native batch interrupted by signal {interrupted}")
        for signum,handler in previous_handlers.items():
            signal.signal(signum,handler)
        if cleanup_error:
            report["status"]="aborted"
        if report["status"] == "aborted":
            report["sampledBudgetExceeded"]=sorted(sampled_breaches)
            report["unknownRSSObserved"]=sorted(unknown)
            report["wallS"]=time.monotonic()-started
            print("STR_FLOOR_NATIVE_BATCH "+json.dumps(report,allow_nan=False),file=sys.stderr)
        if cleanup_error:
            raise cleanup_error
    report["status"]="completed"
    report["sampledBudgetExceeded"] = sorted(sampled_breaches)
    report["unknownRSSObserved"] = sorted(unknown)
    report["wallS"] = time.monotonic()-started
    return report


if __name__ == "__main__":
    directory = Path(sys.argv[1]).resolve()
    payload = json.load(sys.stdin)
    json.dump(run_batch(directory,payload["workers"],payload["jobs"],payload["parentPid"]),sys.stdout,allow_nan=False)
