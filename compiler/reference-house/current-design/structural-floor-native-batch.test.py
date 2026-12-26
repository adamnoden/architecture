"""Synthetic lifecycle controls; no engineering solver imported or executed."""
import contextlib
import importlib.util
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


def jobs(directory, mode):
    # Write owned PID markers (and optional real child PID) before sleeping.
    out=[]
    for name in batch.BUDGET:
        delay=.25
        extra=""
        if mode in ("fatal","interrupt","parent-death","hard-helper-death","post-wait"):
            delay=.45 if mode=="fatal" and name=="ordinary" else 30
            if name=="finite" and mode!="hard-helper-death":
                extra="p=subprocess.Popen([sys.executable,'-c','import time;time.sleep(30)']);pathlib.Path('finite.grandchild').write_text(str(p.pid));"
            if mode=="post-wait" and name=="ordinary":
                delay=.45
                extra="p=subprocess.Popen([sys.executable,'-c','import time;time.sleep(30)']);pathlib.Path('ordinary.grandchild').write_text(str(p.pid));"
        code=("import os,pathlib,subprocess,sys,time;"
              f"pathlib.Path({name+'.pid'!r}).write_text(str(os.getpid()));"
              +extra+f"time.sleep({delay});"
              +("sys.exit(7)" if (mode=="fatal" and name=="ordinary") or (mode=="finite-error" and name=="finite") else "print(sys.stdin.read(),end='')"))
        out.append({"name":name,"file":sys.executable,"args":["-B","-c",code],
                    "input":"input-"+name,"cwd":str(directory),"maxBuffer":1024*1024,
                    "timeout":100 if mode=="timeout" and name=="finite" else None})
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
    def test_fatal_sibling_and_graceful_interrupt_reap_groups(self):
        for mode in ("fatal","interrupt","post-wait"):
            with self.subTest(mode=mode),tempfile.TemporaryDirectory() as tmp:
                path=Path(tmp);p=self.launch(path,mode,2);self.wait_for_markers(path,3)
                if mode=="interrupt":p.terminate()
                out,err=p.communicate(timeout=15)
                self.assertNotEqual(p.returncode,0);self.assertTrue(await_absent(self.markers(path)),err.decode())
                self.assertFalse((path/"manifest.pid").exists())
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
