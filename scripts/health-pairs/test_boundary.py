"""Exercise separation and refusals with disposable inputs only."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

import access
import boundary
import paired_health as health


class Controls(unittest.TestCase):
    def setUp(self):
        work = TemporaryDirectory()
        self.addCleanup(work.cleanup)
        self.out = Path(work.name)
        self.root = self.out/'checkout'
        self.tracked = {'.vitepress/config.ts','code/source'}
        self.generated = {'.vitepress/dist/private/index','node_modules/.cache/proof',
                          'code/temporary','output/other'}
        for k in self.tracked | self.generated | {'.git/HEAD','node_modules/tsx/index.js'}:
            path = self.root/k
            path.parent.mkdir(parents=True,exist_ok=True)
            path.write_bytes(b'raw')

    def test_isolated_real_reads_and_delta(self):
        root = self.root
        before = boundary.collect(root,self.tracked)[1]
        boundary.validate(before)
        self.assertNotIn('private',json.dumps(before))
        with access.observe(root,self.tracked) as report:
            for k in self.generated:
                (root/k).read_bytes()
        with boundary.isolated(root,self.tracked,self.out) as visible:
            boundary.validate(visible)
            boundary.verify_visible(visible,self.tracked)
            with self.assertRaises(ValueError):
                boundary.verify_visible(before,self.tracked)
            with self.assertRaises(ValueError):
                boundary.verify_visible(visible,self.tracked|{'hidden'})
            self.assertTrue(all(not (root/k).exists() for k in self.generated))
            self.assertTrue(all((root/k).is_file() for k in self.tracked))
            self.assertEqual((root/'node_modules/tsx/index.js').read_bytes(),b'raw')
            delta = boundary.delta(before,visible,report['reads'])
            for k in boundary.GROUPS:
                self.assertGreater(delta[k]['read'],0)
        self.assertEqual(before,boundary.collect(root,self.tracked)[1])

    def test_collision_is_not_erased(self):
        with self.assertRaisesRegex(ValueError,'restore collision'):
            with boundary.isolated(self.root,self.tracked,self.out):
                (self.root/'code/temporary').write_bytes(b'new')
        self.assertEqual((self.root/'code/temporary').read_bytes(),b'new')

    def test_hardlink_and_escape(self):
        for method in ('hardlink_to','symlink_to'):
            alias = self.root/'alias'
            getattr(alias,method)(self.root/'code/source')
            with self.assertRaises(ValueError):
                boundary.collect(self.root,self.tracked)
            alias.unlink()
        with self.assertRaises(ValueError):
            with boundary.isolated(self.root,self.tracked,self.root):
                self.fail('parking in checkout')

    def test_command_and_position(self):
        def row(name):
            return dict(command=name,exit=0,seconds=1,peakSessionRSS=10,rows=['✔ a'],
                        stdoutSHA256='a'*64,stderrSHA256='b'*64)
        commands=health.cold.plan()['health-core']
        self.assertEqual(len(commands),53)
        core=list(map(row,commands))
        serial=core[:21]+[health.cold.RH]+core[21:]
        def verify(order):
            return health.core_rows(dict(commands=order,role='oracle',wall=60,native=dict(seconds=1)),commands)
        self.assertEqual(len(verify(serial)[0]),53)
        for bad in (serial[:-1],serial[1:]+serial[:1],serial*2,serial[:1]+serial,
                    [dict(serial[0],exit=1)]+serial[1:],serial[:21]+serial[22:]):
            with self.assertRaises(ValueError):
                verify(bad)


if __name__=='__main__':
    unittest.main()
