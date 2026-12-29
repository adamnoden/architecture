"""Fast cooperative-boundary and direct-child tests. No archived solver run."""
from copy import deepcopy
import hashlib
import json
import os
from pathlib import Path
import signal
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

import outward_arch_workers as batch

ROOT = Path(__file__).resolve().parent
CLI = ROOT / 'current-house-outward-arches.py'
CASES = [(.2, .15, True, True), (.35, .25, True, True),
         (.2, .08, False, False), (.35, .25, False, True)]


class Controls(unittest.TestCase):
    def setUp(self):
        # Shape fixtures only. No reader can return these as a solver result.
        self.controls = json.loads(CLI.with_suffix('.json').read_bytes())['controls']
        self.parts = []
        for i in range(2):
            part = deepcopy(self.controls)
            for width in part:
                width['coupled'] = width['coupled'][i::2]
            self.parts.append(['test', i, part, ['first', 'second']])

    def combine(self, parts):
        return batch.combine([batch.encode(p) for p in parts], (160,180), CASES, 'test')

    def test_serial_tie_order(self):
        src = CLI.read_bytes()
        body = src[src.index(b'        structure=Structure(s,torsion)'):src.index(b'        width_results.append(row)')]
        # Entire original case body, including strict first-witness comparisons.
        self.assertEqual(hashlib.sha256(body).hexdigest(),
                         'a79cf1cb60b48d87ce0d8bd13327f139fa92770ec7fefd1837b39e0176d949d8')
        rows, messages = self.combine(self.parts)
        self.assertEqual(json.dumps(rows, indent=2, sort_keys=True),
                         json.dumps(self.controls, indent=2, sort_keys=True))
        self.assertEqual(messages, ['first','second'])

    def test_inventory_refusals(self):
        for fault in ('missing', 'duplicate', 'malformed', 'reordered', 'changed log', 'wrong width',
                      'missing worker', 'duplicate worker', 'stale'):
            parts = deepcopy(self.parts)
            rows = parts[1][2][0]['coupled']
            if fault == 'missing': rows.pop()
            if fault == 'duplicate': rows[1] = rows[0]
            if fault == 'malformed': rows[0]['allLowerBearings'] = 1
            if fault == 'reordered': rows.reverse()
            if fault == 'changed log': parts[0][3][0] = 'changed'
            if fault == 'wrong width': parts[1][2].reverse()
            if fault == 'missing worker': parts.pop()
            if fault == 'duplicate worker': parts[1] = parts[0]
            if fault == 'stale': parts[0][0] = 'other'
            with self.subTest(fault=fault), self.assertRaises(ValueError):
                self.combine(parts)

    def test_source_change_and_reversal(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp).resolve() / 'str' / 'studies'
            root.mkdir(parents=True)
            for p in [root / n for n in batch.LOCAL] + [root.parents[1] / n for n in batch.EXTERNAL]:
                p.parent.mkdir(parents=True, exist_ok=True)
                p.write_bytes((ROOT / p.relative_to(root) if p.is_relative_to(root)
                               else ROOT.parents[1] / p.relative_to(root.parents[1])).read_bytes())
            receipt = root / 'current-house-outward-arches.json'
            text = receipt.read_text()
            stamp = batch.snapshot(root)
            batch.verify(root, stamp, receipt, text)
            with self.assertRaisesRegex(ValueError, 'receipt mismatch'):
                batch.verify(root, stamp, receipt, text+' ')
            src = root / 'arch-space-kernel.py'
            raw = src.read_bytes()
            for new in (raw+b'\n# changed\n',raw):
                src.write_bytes(new)
                with self.assertRaisesRegex(ValueError, 'source changed'):
                    batch.verify(root, stamp, receipt, text)
            batch.verify(root, batch.snapshot(root), receipt, text)
            self.assertEqual(receipt.read_bytes(), text.encode())

    def test_generation_is_serial_only(self):
        before = batch.snapshot(ROOT)
        for args, workers in [([], '2'), (['--bearing'], '2'), (['--check'], '3')]:
            p = subprocess.run([sys.executable, '-B', CLI, *args], capture_output=True,
                               env=dict(os.environ, STR_OUTWARD_WORKERS=workers))
            self.assertNotEqual(p.returncode, 0)
            self.assertIn(b'expected serial default', p.stderr)
        self.assertEqual(batch.snapshot(ROOT), before)

    def test_worker_cleanup(self):
        slow = [sys.executable,'-I','-c','import time; time.sleep(30)']
        dead = [sys.executable,'-I','-c','import os,signal; os.kill(os.getpid(),signal.SIGKILL)']
        for fault, error in [('timeout',TimeoutError), ('death',ValueError), ('launch TERM',InterruptedError)]:
            started = []
            real = subprocess.Popen
            def launch(*args, **kwargs):
                p = real(*args, **kwargs)
                started.append(p)
                if fault == 'launch TERM':
                    os.kill(os.getpid(), signal.SIGTERM)
                return p
            with self.subTest(fault=fault), patch.object(batch.subprocess,'Popen', launch):
                with self.assertRaises(error):
                    batch.run_pair([slow, dead if fault == 'death' else slow], .25 if fault == 'timeout' else 5)
                self.assertEqual(len(started), 1 if fault == 'launch TERM' else 2)
                for p in started:
                    self.assertIsNotNone(p.returncode)
                    with self.assertRaises(ChildProcessError):
                        os.waitpid(p.pid, os.WNOHANG)


if __name__ == '__main__':
    unittest.main()
