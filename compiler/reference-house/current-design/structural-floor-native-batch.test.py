"""Synthetic lifecycle controls; no engineering solver imported or executed."""
import contextlib
import ctypes
import importlib.util
import inspect
import json
import os
from pathlib import Path
import signal
import subprocess
import sys
import tempfile
import time
import unittest
from unittest.mock import patch

spec=importlib.util.spec_from_file_location("floor_batch",Path(__file__).with_name("structural-floor-native-batch.py"))
batch=importlib.util.module_from_spec(spec)
spec.loader.exec_module(batch)
MIB=batch.MIB
HEAP=(8*1024*MIB,8*1024*MIB,None,"unavailable")

def live(pid):
    try:return (Path("/proc")/str(pid)/"stat").read_text().rsplit(")",1)[1].split()[0] not in ("Z","X")
    except FileNotFoundError:return False

def await_absent(pids):
    end=time.monotonic()+5
    while any(live(pid) for pid in pids) and time.monotonic()<end:time.sleep(.05)
    return not any(live(pid) for pid in pids)


def birth(pid):
    try:return int((Path("/proc")/str(pid)/"stat").read_text().rsplit(")",1)[1].split()[19])
    except FileNotFoundError:return None

@contextlib.contextmanager
def fixture_subreaper():
    # A failing regression must not leak a test-created detached process.
    libc=ctypes.CDLL(None,use_errno=True)
    previous=ctypes.c_int()
    assert libc.prctl(37,ctypes.byref(previous),0,0,0)==0
    assert libc.prctl(36,1,0,0,0)==0
    try:yield
    finally:assert libc.prctl(36,previous.value,0,0,0)==0


def require_isolated_fixture():
    # Non-reaping ownership check: refuse to touch another test's children.
    try:os.waitid(os.P_ALL,0,os.WEXITED|os.WNOHANG|os.WNOWAIT)
    except ChildProcessError:return
    raise AssertionError("Fixture controller already has owned children")


def cleanup_failed_fixture(p):
    # The only child at admission was the freshly launched test driver.
    # Graceful production cleanup first, then bounded exact pidfd escalation.
    identity=batch.child_identity(p.pid)
    if p.poll() is None:
        if identity is None or identity[0]!=os.getpid():
            raise AssertionError("Fixture driver ownership unavailable")
        batch.signal_owned_child(p.pid,identity,signal.SIGTERM)
        try:p.wait(timeout=15)
        except subprocess.TimeoutExpired:
            batch.signal_owned_child(p.pid,identity,signal.SIGKILL)
            p.wait(timeout=5)
    # Driver was reaped. Its orphaned descendants are now our direct children
    # under the isolated fixture subreaper; never trust a marker as ownership.
    deadline=time.monotonic()+5
    while time.monotonic()<deadline:
        try:pid,_=os.waitpid(-1,os.WNOHANG)
        except ChildProcessError:return
        if pid:continue
        for pid,identity in batch.owned_children().items():
            batch.signal_owned_child(pid,identity,signal.SIGKILL)
        time.sleep(.01)
    raise AssertionError("Failed fixture did not reap all owned children")


@contextlib.contextmanager
def fixture_failure_guard(launch):
    # Only this serial, isolated test may spawn children during this scope.
    # No cleanup may run before the caller's original success assertions.
    require_isolated_fixture()
    with fixture_subreaper():
        p=launch()
        try:
            yield p
            require_isolated_fixture()
        except BaseException as primary:
            errors=[primary]
            try:cleanup_failed_fixture(p)
            except BaseException as cleanup:errors.append(cleanup)
            for pipe in (p.stdout,p.stderr):
                if pipe is not None:
                    try:pipe.close()
                    except BaseException as cleanup:errors.append(cleanup)
            if len(errors)>1:
                raise BaseExceptionGroup("Fixture failure and cleanup failure",errors) from None
            raise
        else:
            for pipe in (p.stdout,p.stderr):
                if pipe is not None:pipe.close()


def cleanup_detached_fixture(path):
    for marker in path.glob("*.grandchild.birth"):
        pid,ticks=map(int,marker.read_text().split())
        if birth(pid)!=ticks:continue
        try:fd=os.pidfd_open(pid)
        except ProcessLookupError:continue
        try:
            if birth(pid)==ticks:
                try:signal.pidfd_send_signal(fd,signal.SIGKILL)
                except ProcessLookupError:pass
        finally:os.close(fd)
        deadline=time.monotonic()+5
        while time.monotonic()<deadline:
            try:
                if os.waitpid(pid,os.WNOHANG)[0]:break
            except ChildProcessError:break
            time.sleep(.01)
        else:raise AssertionError('Fixture child did not reap')



def publish_marker(name, value):
    # The observer must see the complete marker or no marker at all.
    # The sibling temporary suffix is outside both marker and birth scans.
    path=Path(name)
    pending=path.with_name(path.name+".pending")
    pending.write_text(value)
    os.replace(pending,path)

def jobs(directory, mode):
    # Write owned PID markers (and optional real child PID) before sleeping.
    out=[]
    for name in batch.BUDGET:
        delay=.25
        extra=""
        if mode in ("fatal","interrupt","parent-death","hard-helper-death","post-wait"):
            delay=.45 if mode=="fatal" and name=="ordinary" else 30
            if name=="finite" and mode!="hard-helper-death":
                extra="p=subprocess.Popen([sys.executable,'-c','import time;time.sleep(30)']);publish_marker('finite.grandchild',str(p.pid));"
            if mode=="post-wait" and name=="ordinary":
                delay=.45
                extra="p=subprocess.Popen([sys.executable,'-c','import time;time.sleep(30)']);publish_marker('ordinary.grandchild',str(p.pid));"
        if (mode,name) in (("detached-normal","ordinary"),("detached-fatal","finite")):
            extra=("p=subprocess.Popen([sys.executable,'-c','import time;time.sleep(30)'],start_new_session=True);"
                   f"publish_marker({(name+'.grandchild')!r},str(p.pid));"
                   "f=pathlib.Path('/proc',str(p.pid),'stat').read_text().rsplit(')',1)[1].split();"
                   f"publish_marker({(name+'.grandchild.birth')!r},str(p.pid)+' '+f[19]);")
            delay=30 if mode=="detached-fatal" else .25
        if mode=="detached-fatal" and name=="ordinary":delay=.5
        if mode=="late-clean" and name=="finite":
            extra="exec(\"while not pathlib.Path('finite.release').exists():time.sleep(.005)\");"
            delay=1.2
        code=("import os,pathlib,subprocess,sys,time\nfrom pathlib import Path\n"
              +inspect.getsource(publish_marker)
              +f"\npublish_marker({name+'.pid'!r},str(os.getpid()));"
              +extra+f"time.sleep({delay});"
              +("sys.exit(7)" if (mode in ("fatal","detached-fatal") and name=="ordinary") or (mode=="finite-error" and name=="finite") else "print(sys.stdin.read(),end='')"))
        out.append({"name":name,"file":sys.executable,"args":["-B","-c",code],
                    "input":"input-"+name,"cwd":str(directory),"maxBuffer":1024*1024,
                    "timeout":100 if mode=="timeout" and name=="finite" else 1000 if mode=="late-clean" and name=="finite" else None})
        if mode=="shell-timeout" and name=="finite":
            out[-1].update(file="/bin/sh",args=["-c","sleep 0.03; cat"],timeout=5)
    return out


def driver(mode,cap,directory,expected_parent):
    sample=lambda:HEAP
    rss=batch.tree_rss
    if mode=="low":sample=lambda:(MIB,MIB,None,"unavailable")
    elif mode=="unknown":rss=lambda pid:None
    elif mode=="breach":rss=lambda pid:max(batch.BUDGET.values())+1
    with patch.dict(os.environ,{"OPENBLAS_NUM_THREADS":"1","OMP_NUM_THREADS":"1"}),patch.object(batch,"available",sample),patch.object(batch,"tree_rss",rss):
        return batch.run_batch(directory,cap,jobs(directory,mode),expected_parent)


@unittest.skipUnless(sys.platform.startswith("linux"),"Linux native admission")
class Controls(unittest.TestCase):
    def launch(self,directory,mode,cap,expected_parent=None):
        return subprocess.Popen([sys.executable,"-B",__file__,"--driver",mode,str(cap),str(directory),str(expected_parent or os.getpid())],stdout=subprocess.PIPE,stderr=subprocess.PIPE)
    def markers(self,directory):
        return [int(path.read_text()) for path in directory.iterdir() if path.suffix in (".pid",".grandchild")]
    def wait_for_markers(self,directory,count):
        end=time.monotonic()+5
        while len(self.markers(directory))<count and time.monotonic()<end:time.sleep(.05)
        self.assertGreaterEqual(len(self.markers(directory)),count)

    def test_marker_publication_never_exposes_partial_final_name(self):
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp);final=path/"ordinary.pid";pending=path/"ordinary.pid.pending"
            original_write=Path.write_text
            def paused_write(target,value):
                self.assertEqual(target,pending)
                # Deterministically observe the create/truncate window which
                # formerly made int(read_text()) see an empty final marker.
                with target.open("w") as file:
                    self.assertTrue(pending.is_file())
                    self.assertFalse(final.exists())
                    self.assertEqual(self.markers(path),[])
                    file.write(value)
            with patch.object(Path,"write_text",paused_write):
                publish_marker(final,"123")
            self.assertEqual(self.markers(path),[123])
            self.assertFalse(pending.exists())
            birth_marker=path/"ordinary.grandchild.birth"
            publish_marker(birth_marker,"123 456")
            self.assertEqual(birth_marker.read_text(),"123 456")
            self.assertEqual(self.markers(path),[123])
            # A publisher interrupted before replace is not a committed marker.
            interrupted=path/"finite.grandchild"
            with patch.object(os,"replace",side_effect=InterruptedError("before publish")):
                with self.assertRaises(InterruptedError):publish_marker(interrupted,"456")
            self.assertFalse(interrupted.exists())
            self.assertTrue((path/"finite.grandchild.pending").is_file())
            self.assertEqual(self.markers(path),[123])
            # A malformed committed marker is still a hard failure; no poll skip.
            original_write(path/"manifest.pid","")
            with self.assertRaises(ValueError):self.markers(path)
    def test_caps_exact_fresh_outputs_and_no_live_workers(self):
        for cap in (1,2):
            with self.subTest(cap=cap),tempfile.TemporaryDirectory() as tmp:
                path=Path(tmp);p=self.launch(path,"okay",cap);out,err=p.communicate(timeout=15)
                self.assertEqual(p.returncode,0,err.decode());r=json.loads(out)
                self.assertEqual(r["status"],"completed");self.assertEqual(r["actualMaxActive"],cap)
                for row in r["children"]:
                    name=row["name"]
                    self.assertEqual((path/f"{name}.stdout").read_text(),"input-"+name)
                    self.assertEqual(row["stdoutSHA256"],batch.sha(path/f"{name}.stdout"))
                    self.assertEqual(row["stderrSHA256"],batch.sha(path/f"{name}.stderr"))
                    self.assertGreater(row["kernelPeakRssBytes"],0)
                self.assertTrue(await_absent(self.markers(path)))
    def test_low_headroom_skips_before_any_native_launch(self):
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp);p=self.launch(path,"low",2);out,err=p.communicate(timeout=10)
            self.assertEqual(p.returncode,0,err.decode());r=json.loads(out)
            self.assertEqual(r["status"],"not-started");self.assertFalse(list(path.iterdir()))
    def test_unknown_or_latched_budget_prevents_overlap(self):
        for mode,key in (("unknown","unknownRSSObserved"),("breach","sampledBudgetExceeded")):
            with self.subTest(mode=mode),tempfile.TemporaryDirectory() as tmp:
                path=Path(tmp);p=self.launch(path,mode,2);out,err=p.communicate(timeout=15)
                self.assertEqual(p.returncode,0,err.decode());r=json.loads(out)
                self.assertEqual(r["actualMaxActive"],1);self.assertTrue(r[key]);self.assertTrue(await_absent(self.markers(path)))
    def test_finite_failure_and_timeout_leave_other_exact_runs(self):
        for mode,reason in (("finite-error","exit"),("timeout","timeout")):
            with self.subTest(mode=mode),tempfile.TemporaryDirectory() as tmp:
                path=Path(tmp);p=self.launch(path,mode,2);out,err=p.communicate(timeout=15)
                self.assertEqual(p.returncode,0,err.decode());r=json.loads(out);rows={row["name"]:row for row in r["children"]}
                self.assertEqual(rows["finite"]["failure"],reason)
                for name in ("ordinary","manifest"):
                    self.assertIsNone(rows[name]["failure"]);self.assertEqual((path/f"{name}.stdout").read_text(),"input-"+name)
                self.assertTrue(await_absent(self.markers(path)))
    def test_original_shell_timeout_preserves_finite_unsupported(self):
        for cap in (1,2):
            with self.subTest(cap=cap),tempfile.TemporaryDirectory() as tmp:
                path=Path(tmp);p=self.launch(path,"shell-timeout",cap);out,err=p.communicate(timeout=10)
                self.assertEqual(p.returncode,0,err.decode());r=json.loads(out);rows={row["name"]:row for row in r["children"]}
                self.assertEqual(rows["finite"]["failure"],"timeout")
                self.assertEqual(r["cleanup"],{"boundary":"linux-subreaper","reapedECHILD":True})
                for name in ("ordinary","manifest"):
                    self.assertIsNone(rows[name]["failure"]);self.assertEqual((path/f"{name}.stdout").read_text(),"input-"+name)
                self.assertTrue(await_absent(self.markers(path)))
    def test_reaped_clean_exit_after_deadline_is_timeout(self):
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp);p=self.launch(path,"late-clean",2)
            fd=os.pidfd_open(p.pid)
            try:
                until=time.monotonic()+5
                while not (path/"finite.pid").exists() and time.monotonic()<until:time.sleep(.005)
                self.assertTrue((path/"finite.pid").exists())
                pid=int((path/"finite.pid").read_text())
                signal.pidfd_send_signal(fd,signal.SIGSTOP)
                until=time.monotonic()+2
                while time.monotonic()<until:
                    state=(Path("/proc")/str(p.pid)/"stat").read_text().rsplit(")",1)[1].split()[0]
                    if state=="T":break
                    time.sleep(.005)
                else:self.fail("Supervisor did not stop")
                (path/"finite.release").write_text("outer controller witnessed stop")
                until=time.monotonic()+5
                while live(pid) and time.monotonic()<until:time.sleep(.005)
                # Stopped supervisor must still own the exited leader as a zombie.
                self.assertEqual((Path("/proc")/str(pid)/"stat").read_text().rsplit(")",1)[1].split()[0],"Z")
                signal.pidfd_send_signal(fd,signal.SIGCONT)
                out,err=p.communicate(timeout=10)
                self.assertEqual(p.returncode,0,err.decode());r=json.loads(out);rows={row["name"]:row for row in r["children"]}
                self.assertEqual(rows["finite"]["returncode"],0)
                self.assertEqual(rows["finite"]["failure"],"timeout")
                self.assertEqual(r["cleanup"],{"boundary":"linux-subreaper","reapedECHILD":True})
            finally:
                if p.poll() is None:
                    signal.pidfd_send_signal(fd,signal.SIGCONT);signal.pidfd_send_signal(fd,signal.SIGKILL);p.wait(timeout=5)
                os.close(fd)
    def test_detached_children_rejected_and_fully_reaped(self):
        for mode in ("detached-normal","detached-fatal"):
            with self.subTest(mode=mode),fixture_subreaper(),tempfile.TemporaryDirectory() as tmp:
                path=Path(tmp);p=self.launch(path,mode,2)
                try:
                    out,err=p.communicate(timeout=10)
                    self.assertNotEqual(p.returncode,0,err.decode())
                    reports=[json.loads(line.removeprefix("STR_FLOOR_NATIVE_BATCH ")) for line in err.decode().splitlines() if line.startswith("STR_FLOOR_NATIVE_BATCH ")]
                    self.assertEqual(len(reports),1,err.decode())
                    self.assertEqual(reports[0]["cleanup"],{"boundary":"linux-subreaper","reapedECHILD":True})
                    marker=path/("ordinary.grandchild.birth" if mode=="detached-normal" else "finite.grandchild.birth")
                    self.assertTrue(marker.is_file(),err.decode())
                    pid,ticks=map(int,marker.read_text().split())
                    self.assertNotEqual(birth(pid),ticks,"escaped process or unreaped zombie")
                    self.assertFalse((path/"manifest.pid").exists())
                finally:
                    if p.poll() is None:p.kill();p.wait(timeout=5)
                    cleanup_detached_fixture(path)
    def test_fatal_sibling_and_graceful_interrupt_reap_groups(self):
        for mode in ("fatal","interrupt","post-wait"):
            with self.subTest(mode=mode),tempfile.TemporaryDirectory() as tmp:
                path=Path(tmp)
                with fixture_failure_guard(lambda:self.launch(path,mode,2)) as p:
                    self.wait_for_markers(path,3)
                    if mode=="interrupt":p.terminate()
                    out,err=p.communicate(timeout=15)
                    self.assertNotEqual(p.returncode,0);self.assertTrue(await_absent(self.markers(path)),err.decode())
                    self.assertFalse((path/"manifest.pid").exists())

    def test_intentional_fixture_failure_reaps_owned_driver_and_children(self):
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp)
            with self.assertRaisesRegex(ValueError,"intentional fixture assertion"):
                with fixture_failure_guard(lambda:self.launch(path,"interrupt",2)) as p:
                    self.wait_for_markers(path,3)
                    identities={pid:birth(pid) for pid in [p.pid,*self.markers(path)]}
                    self.assertEqual(len(identities),4)
                    self.assertTrue(all(ticks is not None for ticks in identities.values()))
                    raise ValueError("intentional fixture assertion")
            self.assertIsNotNone(p.returncode)
            self.assertTrue(p.stdout.closed and p.stderr.closed)
            for pid,ticks in identities.items():
                self.assertNotEqual(birth(pid),ticks,"owned process or unreaped zombie")
            require_isolated_fixture()
    def test_wrong_parent_rejects_before_launch(self):
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp);p=self.launch(path,"okay",2,1);out,err=p.communicate(timeout=10)
            self.assertNotEqual(p.returncode,0);self.assertFalse(list(path.iterdir()))
    def test_parent_death_cleans_owned_group(self):
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp)
            code=("import os,subprocess,sys,time;pid=os.getpid();"
                  "subprocess.Popen([sys.executable,'-B',sys.argv[1],'--driver','parent-death','2',sys.argv[2],str(pid)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(30)")
            p=subprocess.Popen([sys.executable,"-B","-c",code,__file__,tmp])
            try:
                self.wait_for_markers(path,3);p.kill();p.wait(timeout=5)
                self.assertTrue(await_absent(self.markers(path)))
            finally:
                if p.poll() is None:p.kill();p.wait()
    def test_hard_helper_death_terminates_immediate_native_children(self):
        # Linux drops parent-death signals on fork: no claim for arbitrary
        # daemonised grandchildren after a hard-killed helper. Graceful group
        # cleanup is separately tested above.
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp);p=self.launch(path,"hard-helper-death",2)
            self.wait_for_markers(path,2);p.kill();p.communicate(timeout=10)
            self.assertTrue(await_absent(self.markers(path)))

if __name__=="__main__" and len(sys.argv)>1 and sys.argv[1]=="--driver":
    _,_,mode,cap,directory,parent=sys.argv
    json.dump(driver(mode,int(cap),Path(directory),int(parent)),sys.stdout)
elif __name__=="__main__":
    unittest.main()
