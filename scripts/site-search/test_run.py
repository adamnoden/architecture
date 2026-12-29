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
        self.assertIn('Check repository health\n        run: npm run check\n\n      - name: Verify admitted preassembly',actual)
        self.assertIn("'preassembly':preassembly",r.Path('scripts/site-search/pages.py').read_text())
        actual = actual.replace('      - name: Verify admitted preassembly\n'
            '        run: python3 -B scripts/site-search/pages.py preassembly\n\n','')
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
                runtime=dict(node='v24.24.0',kernel='test'),projections=dict.fromkeys(r.cold.PROJECTIONS,'0'*64),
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
        for role in r.ROLES:
            bad = copy.deepcopy(reports)
            bad[role][0]['runtime']['kernel']='foreign'
            with self.assertRaisesRegex(ValueError,'origin drift'):
                r.check(bad,source)
        for change in ({'site/'+index:b'bad'}, {'site/assets/chunks/@localSearchIndexother.js':b'x'},
                       {'home/review.json':b'{"result":"FAIL"}'}):
            bad = copy.deepcopy(reports)
            bad['ordered-b'][1].update(change)
            with self.assertRaises(ValueError):
                r.check(bad,source)
        with self.assertRaises(ValueError):
            readback.ledger([])


    def test_private_pair(self):
        import paired
        from pathlib import Path
        idx='assets/chunks/@localSearchIndexroot.test.js'
        site={idx:b'index','index.html':b'page'}
        rows=[['/architecture/'+str(i),'title'] for i in range(16)]
        ui=dict(index=idx,hash=r.sha(site[idx]),documents=4000,terms=6500,errors=[],
                binary='a'*64,chrome='test',keyboard=rows[1][0],click=rows[0][0],
                results=[dict(query=q,ranking='b'*64,rows=rows if i<6 else [],
                              count=400 if i<6 else 0) for i,q in enumerate(r.QUERIES)],
                tied=[dict(id='/architecture/computational/g01-cases/'+prefix+
                           '#architectural-grammar-moved',rank=324+i,score=3.571230282318774)
                      for i,prefix in enumerate(('76-dean-street',''))])
        def sample(root,role,t,digest):
            binding=dict(root=root,job='ordered-a',boot='a'*64,admission=None,runner='worker')
            orig=dict(hashes=[r.ORIGINAL],url=(Path(root)/'node_modules/minisearch/dist/es/index.js').as_uri())
            return dict(binding=binding,boot=binding['boot'],role=role,decision='FULL_COLD',
                        source={'tree':'t'},runtime=dict(node='v24.24.0',kernel='linux',image='ubuntu'),
                        tracked='c'*64,finalTracked='c'*64,upstream=[1,'x'],prepared=[1,'y'],
                        browser=copy.deepcopy(ui),manifest=paired.manifest(site),
                        patch=dict(original=orig,installed=dict(orig,hashes=[digest])),
                        start=f'2026-12-29T00:00:0{t}Z',end=f'2026-12-29T00:00:0{t+1}Z')
        rec=sample('/primary','ordered-a',3,r.ORDERED)
        rec['serial']=sample('/fresh','serial',1,r.CONTROL)
        self.assertEqual(paired.same_pair(rec,site,'ordered-a')['files'],2)
        for path,value in [
            (['binding','root'],'/fresh'),(['serial','binding','boot'],'f'*64),
            (['serial','binding','job'],'ordered-b'),(['binding','admission'],'true'),
            (['serial','runtime','kernel'],'other'),(['runtime','image'],'other'),
            (['serial','tracked'],'d'*64),(['finalTracked'],'e'*64),
            (['serial','source','tree'],'future'),(['serial','end'],rec['end']),
            (['serial','patch','installed','hashes'],[r.ORDERED]),
            (['browser','results',1,'ranking'],'c'*64),(['browser','tied',1,'rank'],999),
            (['browser','hash'],'f'*64)]:
            bad=copy.deepcopy(rec)
            parent=bad
            for key in path[:-1]:
                parent=parent[key]
            parent[path[-1]]=value
            with self.subTest(path=path),self.assertRaises(ValueError):
                paired.same_pair(bad,site,'ordered-a')
        bad=copy.deepcopy(rec)
        for item in (bad,bad['serial']):
            item['browser']['tied'].reverse()
        with self.assertRaises(ValueError):
            paired.same_pair(bad,site,'ordered-a')
        for changes in ({'index.html':b'new'},{idx:b'changed'},{'private':b'x'}):
            with self.assertRaises(ValueError):
                paired.same_pair(rec,site|changes,'ordered-a')

    def test_post_build_guards(self):
        import tempfile
        from contextlib import chdir
        from pathlib import Path
        import paired
        with tempfile.TemporaryDirectory() as d, chdir(d):
            Path('.git').mkdir()
            paired.pristine()
            Path('.vitepress/dist').mkdir(parents=True)
            with self.assertRaises(ValueError):
                paired.pristine()
            p=Path('tracked')
            p.write_bytes(b'x')
            p.chmod(0o644)
            rows=['100644 c1b0730e0133447badcfd47fd144e254807b06e1 0\ttracked']
            r.cold.inventory(rows)
            p.chmod(0o755)
            with self.assertRaises(ValueError):
                r.cold.inventory(rows)
            p.chmod(0o644)
            Path('alias').hardlink_to(p)
            with self.assertRaises(ValueError):
                r.cold.inventory(rows)
            Path('alias').unlink()
            p.write_bytes(b'y')
            with self.assertRaises(ValueError):
                r.cold.inventory(rows)


    def test_assembly_boundary(self):
        import pages
        from unittest.mock import patch
        import runpy
        pins=runpy.run_path('scripts/assemble-family-bath-pages.py')['PINS']
        before={'index.html':b'ordinary'}
        raw=r.Path('project/dataplate.json').read_bytes()
        source=dict(merge='m',tree='t')
        plate=r.provider.strict_json(raw)
        plate['build']=dict(commit='m',tree='t',canonicalPlate=dict(fingerprint=r.sha(raw)))
        files={'site/'+str(k):b'test' for k in pins}
        files.update({'site/index.html':b'ordinary','site/dataplate.json':r.encode(plate)})
        rec=dict(serial=dict(manifest=pages.paired.manifest(before)),source=source,
                 browser={},assembledBrowser={},original={},installed={},patch=dict(original={},installed={}))
        with patch.object(pages.paired,'same_pair') as check:
            pages.assembly(rec,files)
            check.assert_called_once_with(rec,before,'pages')
            for delta in ({'site/extra':b'leak'}, {'site/ovids-house.pdf':b'%PDF-'}):
                with self.assertRaises(ValueError):
                    pages.assembly(rec,files|delta)
            for edit in (dict(source=dict(merge='wrong',tree='t')), dict(assembledBrowser={'new':True})):
                with self.assertRaises(ValueError):
                    pages.assembly(rec|edit,files)


if __name__=='__main__':
    unittest.main()
