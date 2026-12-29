import unittest
from copy import deepcopy
from pathlib import Path

import run
import readback


class Controls(unittest.TestCase):
    def test_coverage(self):
        groups = run.provider.strict_json((run.HERE/'files.json').read_bytes())
        actual = run.plan(run.cold.git('write-tree'))
        self.assertEqual(list(map(len,actual.values())),[262,65,66,65,66])
        self.assertEqual(run.command(actual['oracle'])[8:],actual['oracle'])
        for change in ('omit','append','duplicate','order','foreign','role'):
            bad = deepcopy(groups)
            first = bad['rh-1']
            if change=='omit':
                first.pop()
            elif change=='append':
                first.append(first[-1])
            elif change=='duplicate':
                first[0]=bad['rh-2'][0]
            elif change=='order':
                first.reverse()
            elif change=='foreign':
                first[0]='elsewhere.test.ts'
            else:
                bad['extra']=[]
            with self.subTest(change=change),self.assertRaises(ValueError):
                run.partition(bad,actual['oracle'])

    def test_workflow(self):
        self.assertEqual(run.cold.file_hash(Path(run.cold.WORKFLOW)),
                         'ed54a08a6a4c4d56426aa1d05c7c9052c8b9f4c1e6afd16b620ee01904c0e21c')

    def test_ledger(self):
        rows=[dict(id=i,name=name) for i,name in enumerate(
            [readback.SOURCE,*('Native '+r for r in run.ROLES),readback.COMPARE],1)]
        d='d'*64
        steps=[dict(name=f'Read {r} {i} {d} {d}-100') for i,r in enumerate(run.ROLES,1)]
        rows[-1]['steps']=steps
        self.assertEqual(len(readback.ledger(rows)[1]),5)
        for changed in (steps[::-1],steps[:-1],steps*2,[dict(name=steps[0]['name'].replace(' 1 ',' 2 ')),*steps[1:]]):
            with self.assertRaises(ValueError):
                readback.ledger([*rows[:-1],rows[-1]|dict(steps=changed)])
        with self.assertRaises(ValueError):
            readback.ledger(rows[1:])


if __name__=='__main__':
    unittest.main()
