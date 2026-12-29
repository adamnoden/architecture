"""Local synthetic refusal controls. No synthetic role is admissible."""
import copy
import unittest
import run as r
import readback


class Controls(unittest.TestCase):
    def test_pages_steps(self):
        # PR dry assembly must preserve every pre-upload Pages command.
        live = r.Path('.github/workflows/docs-pages.yml').read_text()
        shadow = r.Path(r.cold.WORKFLOW).read_text().split('  pages:\n',1)[1].split('  compare:\n',1)[0]
        expected = live[live.index('      - name: Checkout'):live.index('      - name: Upload Pages artifact')]
        actual = shadow[shadow.index('      - name: Checkout'):shadow.index('      - name: Measure')]
        self.assertEqual(actual.replace('      - name: Bind original installation\n'
            '        run: python3 -B scripts/site-search/pages.py begin\n\n',''),expected)
        self.assertNotIn('deploy-pages',shadow)
        self.assertNotIn('upload-pages',shadow)
        self.assertNotIn('pages: write',shadow)

    def test_envelope(self):
        files = {'site/index.html': b'\x00\n', 'home/test': b''}
        raw = r.pack({},files)
        self.assertEqual(r.unpack(raw), ({},files))
        header = r.encode([{},[['site/a',0,r.sha(b'')]]*2])
        for bad in [raw+raw,raw[:-2],r.gzip.compress(header+b'\n'),
                    r.gzip.compress(r.gzip.decompress(raw)+b'x'),
                    r.gzip.compress(r.gzip.decompress(raw)[:-1]+b'y')]:
            with self.assertRaises(ValueError):
                r.unpack(bad)
        for path in ['site/../x','site//x','home/./x','site/','other/x','/site/x','home/\\x']:
            with self.assertRaises(ValueError):
                r.unpack(r.pack({}, {path:b'abc'}))

    def test_roles(self):
        index = 'assets/chunks/@localSearchIndexroot.test.js'
        files = {'site/index.html':b'x','site/'+index:b'i',
                 'home/review.json':r.encode(dict(result='PASS',errors=[],buildCommit='w'))}
        files.update({'home/'+str(i):b'x' for i in range(8)})
        rows = [['/architecture/'+str(i),'test'] for i in range(16)]
        ui = dict(index=index,hash=r.sha(b'i'),documents=3000,terms=9000,chrome='test',
                  binary='a'*64,errors=[],keyboard=rows[1][0],click=rows[0][0],
                  results=[dict(query=q,rows=rows if q!=r.QUERIES[-1] else [],
                                count=16 if q!=r.QUERIES[-1] else 0,ranking='1'*64)
                           for q in r.QUERIES])
        source = dict(merge='w')
        reports = {}
        for i,role in enumerate(r.ROLES):
            reports[role] = (dict(role=role,source=source,boot=str(i)*64,decision='FULL_COLD',
                runtime=dict(node='v24.24.0'),projections=dict.fromkeys(r.cold.PROJECTIONS,'0'*64),
                upstream=[1,'x'],prepared=[1,'y'],browser=copy.deepcopy(ui),
                patch=dict(original=dict(hashes=[r.ORIGINAL]),
                           installed=dict(hashes=[r.ORDERED if i else r.CONTROL])),
                seconds=1,start='2026-01-01T00:00:00Z',end='2026-01-01T00:00:01Z'),files.copy())
        reports['ordered-b'][1]['site/index.html']=b'changed'
        result = r.check(reports,source)
        self.assertEqual(result['builds']['ordered-b']['rawSiteDifferences'],1)
        self.assertFalse(result['promotionAllowed'])
        for change in (dict(role='control'),dict(boot='0'*64),dict(decision='reuse'),
                       dict(source={}),dict(upstream=[]),dict(runtime=dict(node='v22')),
                       dict(projections={}),dict(browser=ui|dict(errors=['network'])),
                       dict(browser=ui|dict(results=[])),dict(seconds=0)):
            bad = copy.deepcopy(reports)
            bad['ordered-a'][0].update(change)
            with self.assertRaises(ValueError):
                r.check(bad,source)
        for change in ({'site/'+index:b'bad'}, {'site/assets/chunks/@localSearchIndexother.js':b'x'},
                       {'home/review.json':b'{"result":"FAIL"}'}):
            bad = copy.deepcopy(reports)
            bad['ordered-b'][1].update(change)
            with self.assertRaises(ValueError):
                r.check(bad,source)
        with self.assertRaises(ValueError):
            readback.ledger([])


if __name__=='__main__':
    unittest.main()
