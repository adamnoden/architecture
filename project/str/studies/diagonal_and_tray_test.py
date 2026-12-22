import math
import unittest
from xml.etree import ElementTree
from diagonal_and_tray import HERE, compare, grade, outlet_check, read, redirect, split, sweep, wet


class Diagonal(unittest.TestCase):
    def setUp(self):
        self.r = compare()['rc']

    def test_line_and_cells(self):
        d = self.r
        self.assertEqual([[round(q,6) for q in p] for p in d['stations']],[[332.5,2844.725],[2917.5,3917.5],[3917.5,4332.5]])
        self.assertAlmostEqual(d['length'],3881.456,places=3)
        self.assertAlmostEqual(d['apertureWorst'],446.231,places=3)
        self.assertAlmostEqual(d['westJambWorst'],434.456,places=3)
        self.assertTrue(all(p['uncovered']==0 for p in d['sweep']))
        slab = read(HERE/'physical-slab-join.json')
        fields = read(HERE/'open-loggia-support.json')['floor_fields']
        rects = [f['rectangle'] for f in fields]+[p['rect'] for p in slab['cells']]
        rects.remove([2902.5,3917.5,2917.5,4250])
        self.assertGreater(sum(p['uncovered'] for p in sweep(d['band'],rects*2)),1000)

    def test_patch_and_arch(self):
        d = self.r
        a,b,c = d['patches']
        self.assertAlmostEqual(d['westInnerArea'],2800)
        self.assertAlmostEqual(d['Lmax'],14.708321,places=6)
        self.assertAlmostEqual(a['ySpare'],.271502,places=6)
        self.assertAlmostEqual(b['ySpare'],-.1118015,places=6)
        self.assertAlmostEqual(c['requiredDepth'],213.255917,places=6)
        self.assertLess(c['ring']['boxGap'], -4)
        self.assertGreater(c['ring']['radialGap'],21)
        self.assertIsNone(a['ring']['peak'])
        self.assertAlmostEqual(d['oldWestHeaderRing']['peak'],2946.84268349)
        self.assertEqual(d['globalGaps'],[105,5,-10])

    def test_equilibrium(self):
        d = self.r
        ledger = d['ledger']
        self.assertEqual(ledger['residualCount'],71)
        self.assertEqual(ledger['swCount'],4)
        self.assertIsNone(ledger['revisedReactions'])
        self.assertAlmostEqual(sum(ledger['unitDeltaSouth_OldW_NewW_E']),0)
        for axis in (0,1):
            coords = [[2917.5,2650],[332.5,4332.5],d['stations'][0],d['stations'][2]]
            self.assertAlmostEqual(sum(q*p[axis] for q,p in zip(ledger['unitDeltaSouth_OldW_NewW_E'],coords)),0)
        self.assertAlmostEqual(d['localMyPerDownKN'],-.0325)
        self.assertAlmostEqual(d['lowerEast'][0],32.5/1007.5)
        with self.assertRaises(AssertionError):
            split(4332.5,4053,6200)
        frame = read(HERE/'open-loggia-support.json')['finite_floor_frame']
        with self.assertRaises(AssertionError):
            redirect(frame,read(HERE/'physical-slab-join.json'),[1,1])


class Tray(unittest.TestCase):
    def setUp(self):
        self.c = read(HERE/'finite-junctions.json')['court']
        self.p = read(HERE/'terminal-options.json')['court']
        self.t = wet(self.c,self.p)

    def test_lips(self):
        t = self.t
        self.assertEqual(t['slots'], [[5890,5910],[5940,5960]])
        self.assertEqual(t['solidWorst'],28)
        self.assertEqual(t['runs'],[30,21.5,180])
        self.assertAlmostEqual(t['backSpare'],157.355)
        self.assertAlmostEqual(t['saddle20'],.075)
        self.assertAlmostEqual(t['differential1'][1],13/30)
        self.assertLess(t['saddle15Independent1'],0)
        self.assertGreater(min(t['alternativeWorst']),.14)
        self.assertAlmostEqual(t['slotZ'][1],311.757481,places=6)
        self.assertAlmostEqual(t['slotZ'][0],278.492519,places=6)
        self.assertAlmostEqual(t['tipGap'],26.992519,places=6)

    def test_maintenance(self):
        t = self.t
        self.assertEqual([p['strip'] for p in t['feet']],[2,127])
        self.assertEqual([p['panelSweep'] for p in t['feet']],[7,132])
        self.assertEqual(t['installedWorst'],[2.5,1,-4])
        self.assertEqual(t['removedWorst'],[17.5,16,11])
        self.assertEqual(t['stripBeamOverlap'],0)
        self.assertEqual(wet(self.c,self.p,end=5974)['feet'][0]['stripWorst'],-1)
        self.assertEqual(wet(self.c,self.p,second=5952)['installedWorst'][1],-1)

    def test_boundaries(self):
        t = self.t
        self.assertAlmostEqual(t['endBelowW'],39.56333333)
        self.assertAlmostEqual(grade(-63-1/3,223)['endMax'],-69-169/300)
        self.assertFalse(t['dischargeProved'])
        self.assertEqual([b['alternate'] for b in t['blocks']],[5950,5900,None])
        # Synthetic relative levels only. Each missing boundary must fail alone.
        for args in [(None,False,True,1),(-1,True,True,1),(-1,False,False,1),
                     (-1,False,True,0),(1,False,True,1),(math.nan,False,True,1)]:
            self.assertFalse(outlet_check(*args,0))
        self.assertTrue(outlet_check(0,False,True,1,0))
        ElementTree.parse(HERE/'diagonal-and-tray.svg')


if __name__ == '__main__':
    unittest.main()
