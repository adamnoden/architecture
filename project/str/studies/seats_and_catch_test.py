import unittest
from xml.etree import ElementTree
from seats_and_catch import (HERE, catch, compare, contact, contained, lower,
                             read, site_margin, tongue_margin)


class Seats(unittest.TestCase):
    def setUp(self):
        self.r = compare()

    def test_both_faces_and_bed(self):
        w = self.r['west']
        self.assertAlmostEqual(w['minX'],279.238951,places=6)
        self.assertAlmostEqual(w['returnGaps'][1],233.046502,places=6)
        self.assertEqual([q['allContain'] for q in w['trials']],[True,False,False])
        self.assertEqual(w['trials'][0]['maxUpperShoulder'],5)
        self.assertAlmostEqual(w['trials'][2]['area'],27923.97948,places=5)
        args = [[-67,67],[-68,72],[-72,68],[-67,67],[-70,70],[0,100],[0,100]]
        self.assertTrue(contained(contact(*args)))
        for i,bad in [(1,[-67,73]),(2,[-73,67]),(3,None),(3,[-66,67]),
                      (4,[-66,74]),(5,[1,101])]:
            changed = args.copy()
            changed[i] = bad
            self.assertFalse(contained(contact(*changed)))
        self.assertIsNone(w['continuousHead'])
        self.assertEqual(tongue_margin(w['reach']-1,w['reach'],0,1,1),[-1,0])
        self.assertFalse(w['upperFullyCarried'])

    def test_bed_must_itself_be_supported_and_confined(self):
        body,core,span = [-67,67],[-70,70],[0,100]
        def check(bed, support=core, layers=core):
            return contained(contact(body,core,support,bed,layers,span,span))
        self.assertTrue(check(core))
        for bed in ([-71,71], [-71,70], [-70,71]):
            self.assertFalse(check(bed))
            self.assertFalse(check(bed,support=[-72,72]))
            self.assertFalse(check(bed,layers=[-72,72]))
        self.assertFalse(check(core,support=[-68,72]))
        self.assertFalse(check(core,layers=[-72,68]))
        self.assertFalse(check(body,support=None))

    def test_radial_and_centroid(self):
        e = self.r['east']
        for key,value in [('archStart',4460.294118),('archPlan',21.166159),
                          ('xSpare',.113745),('Lmax',32.123151),('limitX',3954.976189)]:
            self.assertAlmostEqual(e[key],value,places=6)
        for got,want in zip(e['radialFinishedBare'],[267.52755,278.60854]):
            self.assertAlmostEqual(got,want,places=5)
        self.assertLess(e['plusOne'],0)
        self.assertTrue(all(p['pairAdmissible'] for p in e['centred']))
        self.assertAlmostEqual(e['edge']['P45'],-.004939,places=5)
        self.assertFalse(e['edge']['pairAdmissible'])
        self.assertEqual([q['appliedMx'] for q in e['offAxis']],[.002,-.002])
        self.assertFalse(any(q['pairAdmissible'] for q in e['offAxis']))
        self.assertFalse(lower(3951,4332.5,[2942.5,4332.5],[3950,4332.5])['pairAdmissible'])
        self.assertIsNone(self.r['ledger']['revisedReactions'])
        self.assertEqual(self.r['ledger']['incidence'],read(HERE/'diagonal-and-tray.json')['rc']['ledger'])

    def test_host_and_clearances(self):
        t = self.r['catch']
        self.assertEqual(t['area'],20868)
        self.assertEqual(t['capOverlap'],[94,197])
        self.assertEqual(t['feet'][0]['stripWorst'],1)
        self.assertEqual(t['formerLandWorst'],1)
        self.assertEqual(t['solid'],[29,27])
        self.assertEqual(t['shoulderWorst'],[1,1])
        c = read(HERE/'finite-junctions.json')['court']
        p = read(HERE/'terminal-options.json')['court']
        g = read(HERE/'current-house-grid.json')
        self.assertLess(catch(c,p,g,end=5974)['feet'][0]['stripWorst'],0)
        g['girders']['court-E']['extent'][0]=5751
        with self.assertRaises(AssertionError):
            catch(c,p,g)

    def test_pickup(self):
        t = self.r['catch']
        for got,want in zip(t['adverseFall'],[2/13,1/9,95/42]):
            self.assertAlmostEqual(got,want)
        self.assertAlmostEqual(t['tipSpare'],.1)
        self.assertAlmostEqual(t['tipWorst'],2.992519,places=6)
        self.assertAlmostEqual(t['pickupSpare'],2/3)
        self.assertEqual(t['areas'],[140,119])
        self.assertEqual(t['dropWorst'],[1,18.5])
        self.assertEqual(t['seatWorst'],[7,5])
        self.assertEqual(t['liftWorst'],4)
        a,b=t['states']
        self.assertIsNone(b['panel'])
        self.assertIsNotNone(a['panel'])
        self.assertEqual(dict(a,panel=None),b)
        self.assertEqual(t['carried'][0],7556)
        self.assertGreater(t['formerExitMiss'],0)

    def test_bedding_and_grade(self):
        t = self.r['catch']
        self.assertIsNone(t['actualMargin'])
        self.assertAlmostEqual(t['minWBeforeBed'],-136.926393,places=6)
        self.assertAlmostEqual(t['line']['endMax'],-69.573333,places=6)
        z = t['minWBeforeBed']
        def check(y,bed):
            return site_margin(z,y,bed,-180,t['skin'],t['Wmax'],t['belowW'])
        terminal = z-t['belowW']
        self.assertAlmostEqual(check(terminal,0)[2],0)
        self.assertAlmostEqual(check(terminal-1,0)[2],-1)
        self.assertAlmostEqual(check(terminal,1)[2],-1)
        self.assertAlmostEqual(check(terminal+1,0)[1],-1)
        self.assertIsNone(check(terminal,None))

    def test_warning(self):
        t = self.r['catch']
        q=t['warning']
        self.assertAlmostEqual(q['saddle'],294.805556,places=6)
        self.assertAlmostEqual(q['stop'],332.557692,places=6)
        self.assertAlmostEqual(q['eyeLimit'],258.32,places=2)
        self.assertGreater(min(q['faceZ']),406)
        self.assertFalse(q['blockedBothCatchWarns'])
        self.assertFalse(t['sharedReceiver'] or t['dischargeProved'] or self.r['adopted'])
        ElementTree.parse(HERE/'seats-and-catch.svg')


if __name__ == '__main__':
    unittest.main()
