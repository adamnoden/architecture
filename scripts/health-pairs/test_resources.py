import dataclasses
import json
import os
import subprocess
import sys
import time
import unittest
from types import SimpleNamespace
from unittest.mock import patch

import resources as r


class Resources(unittest.TestCase):
    def test_actual_waited_child(self):
        before = time.monotonic_ns()
        sample = r.start()
        subprocess.run([sys.executable, '-I', '-B', '-c',
                        'b=bytearray(1024*1024); assert sum(b)==0'],
                       stdin=subprocess.DEVNULL, capture_output=True, timeout=10, check=True)
        report = r.finish(sample)
        self.assertLessEqual(report['elapsedSeconds'], (time.monotonic_ns()-before)/1e9)
        self.assertGreater(report['maxChildRssKiB'], 0)
        self.assertGreater(report['selfMaxRssKiB'], 0)
        self.assertGreater(report['childrenUserSeconds']+report['childrenSystemSeconds'], 0)
        self.assertIsNone(r.validate(json.loads(json.dumps(report, allow_nan=False))))

    def fixture(self):
        # Prior child peak exceeds the new child's usage. ru_maxrss is not a delta.
        with patch.object(r.time, 'monotonic_ns', side_effect=[100, 500000100]), \
             patch.object(r, '_usage', side_effect=[
                 ((3., 1., 2048), (26., 20., 8192)),
                 ((3.125, 1.25, 3072), (28., 20.5, 8192))]):
            return r.finish(r.start())

    def test_prior_usage_and_parallel_cpu(self):
        report = self.fixture()
        self.assertEqual(report['elapsedSeconds'], 0.5)
        self.assertEqual([report[k] for k in r.CPU], [0.125, 0.25, 2., 0.5])
        self.assertEqual(report['cpuSeconds'], 2.875)
        self.assertEqual([report[k] for k in r.PEAKS], [2048, 3072, 8192, 8192])

    def test_refuse_modified_evidence(self):
        good = self.fixture()
        for key in good:
            with self.subTest(removed=key), self.assertRaises(ValueError):
                r.validate({k:v for k,v in good.items() if k != key})
        for key in (*r.CPU, *r.PEAKS, 'elapsedSeconds', 'cpuSeconds'):
            for bad in (True, '1', None, float('nan'), float('inf'), -1, 2**53):
                with self.subTest(field=key, value=bad), self.assertRaises(ValueError):
                    r.validate(good | {key:bad})
        for edit in (dict(limits=[]), dict(schema='other'), dict(headroom=True),
                     dict(cpuSeconds=1), dict(elapsedSeconds=0), dict(selfMaxRssKiB=1),
                     dict(maxChildRssKiB=1), dict(maxChildRssKiB=8192.0),
                     dict(initialSelfMaxRssKiB=0),dict(initialMaxChildRssKiB=0,maxChildRssKiB=0),
                     dict(childrenUserSeconds=0,childrenSystemSeconds=0,cpuSeconds=0.375)):
            with self.subTest(edit=edit), self.assertRaises(ValueError):
                r.validate(good | edit)

    def test_invalid_samples(self):
        sample = r.start()
        for value in (None, {}, dataclasses.replace(sample, pid=os.getpid()+1)):
            with self.assertRaises(ValueError):
                r.finish(value)
        with patch.object(r.sys, 'platform', 'darwin'), self.assertRaises(ValueError):
            r.start()
        for end in (99, 100):
            with patch.object(r.time, 'monotonic_ns', side_effect=[100,end]), \
                 patch.object(r, '_usage', side_effect=[((1.,0.,1),(0.,0.,0)),
                                                        ((1.,0.,1),(1.,1.,1))]), \
                 self.assertRaisesRegex(ValueError, 'elapsed'):
                r.finish(r.start())
        with patch.object(r, '_usage', side_effect=[((1.,1.,1),(2.,0.,1)),
                                                   ((1.,1.,1),(1.,3.,1))]), \
             self.assertRaisesRegex(ValueError, 'duration'):
            r.finish(r.start())
        with patch.object(r.resource, 'getrusage', return_value=SimpleNamespace(
                ru_utime=float('nan'), ru_stime=0., ru_maxrss=1)), self.assertRaises(ValueError):
            r.start()


if __name__ == '__main__':
    unittest.main()
