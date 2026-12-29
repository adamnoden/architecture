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
        self.tracked = {'.vitepress/config.ts','code/source','public/source'}
        self.generated = {'.vitepress/dist/private/index','node_modules/.cache/proof',
                          'public/drawing-gallery/index'}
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
                (self.root/'public/drawing-gallery').write_bytes(b'new')
        self.assertEqual((self.root/'public/drawing-gallery').read_bytes(),b'new')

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

    def test_parked_evidence(self):
        before = boundary.collect(self.root,self.tracked)[1]
        receipt = {}
        with boundary.isolated(self.root,self.tracked,self.out,receipt) as visible:
            self.assertFalse(receipt)
        boundary.verify_receipt(before, visible, receipt)
        for delta in [dict(entries=True),dict(entries=0),dict(digest='a'*64),dict(extra=1)]:
            with self.assertRaises(ValueError):
                boundary.verify_receipt(before,visible,receipt|delta)

    def test_mutate_restore_parked_file(self):
        with self.assertRaisesRegex(ValueError,'parked inventory changed'):
            with boundary.isolated(self.root,self.tracked,self.out):
                parked, = self.out.glob('prelude-*')
                parked.chmod(0o700)
                try:
                    target, = parked.rglob('proof')
                    target.write_bytes(b'changed')
                    target.write_bytes(b'raw')
                finally:
                    parked.chmod(0)
        self.assertEqual((self.root/'node_modules/.cache/proof').read_bytes(),b'raw')

    def test_unknown_siblings(self):
        for name in ('drawing-gallery-copy','drawing-gallery ','DRAWING-GALLERY','unexpected'):
            child=self.root/'public'/name
            child.mkdir()
            with self.assertRaisesRegex(ValueError,'unexpected generated'):
                with boundary.isolated(self.root,self.tracked,self.out):
                    self.fail('unreviewed root admitted')
            child.rmdir()

    def test_lighting_duration(self):
        label='✔ only owning regeneration repairs a stale lighting receipt; ordinary consumers and unrelated authored sources stay strict'
        def check(a,b,role='rh-4'):
            reports = {k:dict(native=dict(rows=[],seconds=200)) for k in health.rh.ROLES}
            reports['oracle']['native']['rows']=a
            reports[role]['native']['rows']=b
            return health.lighting_times(reports)
        good=label+' (89158ms)'
        late=label+' (120000ms)'
        self.assertEqual(check([good],[late]),{'oracle':89.158,'rh-4':120})
        for bad in [[],[good,good],[label+' (nanms)'],[good+' # SKIP'],[label+' (200001ms)']]:
            with self.assertRaises(ValueError):
                check([good],bad)
        with self.assertRaises(ValueError):
            check([good],[late],'rh-1')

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
