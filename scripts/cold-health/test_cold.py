"""Local refusal controls. No provider requests and no real receipts."""
from contextlib import chdir
from copy import deepcopy
import hashlib
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import cold
import verify

D = 'b'*64
TOTALS = ['ℹ '+s for s in ('tests 1185','suites 20','pass 1180','fail 0','cancelled 0','skipped 5','todo 0')]


class Controls(unittest.TestCase):
    def test_roster(self):
        rows = ['✔ Name (20.25ms)', '﹣ Deferred (0.2ms) # SKIP', 'ℹ {"run":"diagnostic"}',*TOTALS]
        expected = ['✔ Name','﹣ Deferred # SKIP']
        with patch.object(cold,'ROSTER',cold.sha(('\n'.join(expected)+'\n').encode())):
            self.assertEqual(cold.rh(rows),expected)
            for bad in (rows[:-1],rows+rows[:1],rows[1:],rows+TOTALS,
                        [rows[0],'✔ Deferred',*TOTALS], ['✔ Other',*rows[1:]]):
                with self.assertRaises(ValueError):
                    cold.rh(bad)

    def test_inventory(self):
        with TemporaryDirectory() as d, chdir(d):
            Path('.git').mkdir()
            p = Path('source')
            p.write_bytes(b'x')
            p.chmod(0o644)
            rows = ['100644 '+hashlib.sha1(b'blob 1\0x').hexdigest()+' 0\tsource']
            before = cold.inventory(rows)
            Path('ignored').write_text('v')
            self.assertNotEqual(cold.inventory(rows),before)
            p.write_bytes(b'y')
            with self.assertRaises(ValueError):
                cold.inventory(rows)
            p.unlink()
            p.symlink_to('ignored')
            with self.assertRaises(ValueError):
                cold.inventory(rows)

    def test_invocations(self):
        for cmd in ('npm run test:rh-c1 -- --test-only','npm run test; echo','npx tsx extra'):
            with self.assertRaises(ValueError):
                cold.execute(cmd)

    def test_job_ledger(self):
        jobs = [dict(id=i,name=name) for i,name in enumerate(
            [verify.SOURCE,*('Cold '+r for r in cold.ROLES),verify.COMPARE],1)]
        steps = [dict(name=f'Read {role} {i} {D} {D}-100') for i,role in enumerate(cold.ROLES,1)]
        jobs[-1]['steps'] = steps
        self.assertEqual(len(verify.ledger(jobs)[1]),3)
        for wrong in (steps[::-1],steps[:-1],[*steps,steps[1]],
                      [dict(name=steps[0]['name'].replace(' 1 ',' 2 ')),*steps[1:]]):
            with self.assertRaises(ValueError):
                verify.ledger([*jobs[:-1],jobs[-1] | dict(steps=wrong)])
        with self.assertRaises(ValueError):
            verify.ledger(jobs[1:])

    def test_roles(self):
        commands = cold.plan()
        self.assertEqual(commands['ordinary-oracle'],commands['health-core'][:21]+[cold.RH]+commands['health-core'][21:])
        groups = {k:[1,D] for k in ('preview','installed','browser')}
        def entry(name):
            return dict(command=name,exit=0,seconds=1,peakSessionRSS=1,
                        stdoutSHA256=D,stderrSHA256=D,rows=['✔ name'])
        def role_data(role):
            return dict(schema=1,role=role,runtime='example',source='reviewed',decision='FULL_COLD',
                        boot=cold.sha(role.encode()),projections=dict.fromkeys(cold.PROJECTIONS,D),
                        parallelism=3,seconds=60,initial=groups,prefix=groups,final=groups,
                        commands=[entry(c) for c in commands[role]])
        good = {role:role_data(role) for role in cold.ROLES}
        def check(r):
            names = cold.sha(('✔ name\n'*1258).encode())
            with patch.object(cold,'rh',return_value=['✔ name']*1205), patch.object(cold,'ALL_NAMES',names):
                return cold.check_reports(r,'reviewed',commands)
        self.assertFalse(check(good)['promotionAllowed'])
        for k,v in dict(boot=good['health-rh']['boot'],runtime='other',role='health-rh',seconds=1,
                        source='wrong',decision='SKIP',initial={},commands=[],projections={}).items():
            with self.subTest(k=k),self.assertRaises(ValueError):
                bad=deepcopy(good)
                bad['health-core'][k]=v
                check(bad)
        for k,v in dict(command=cold.RH,exit=1,peakSessionRSS=0,seconds=-1,rows=[],stdoutSHA256='').items():
            with self.subTest(k=k),self.assertRaises(ValueError):
                bad=deepcopy(good)
                bad['health-core']['commands'][0][k]=v
                check(bad)


if __name__ == '__main__':
    unittest.main()
