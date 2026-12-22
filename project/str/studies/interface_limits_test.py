import unittest
from xml.etree import ElementTree
from interface_limits import HERE, compare, pressure, read


class Limits(unittest.TestCase):
    def setUp(self):
        self.d = compare()

    def test_pressure_cut(self):
        p = self.d['pressure']
        self.assertEqual(p['cut'],3948)
        self.assertAlmostEqual(p['lost'],1974.04390849)
        self.assertAlmostEqual(p['lostFraction'],.15422218)
        self.assertAlmostEqual(p['excess'],37.272509,places=6)
        self.assertAlmostEqual(p['arbitraryPairArea'],0)
        self.assertIsNone(self.d['revisedReactions'])
        zero = pressure(read(HERE/'diagonal-and-tray.json')['rc'],read(HERE/'seats-and-catch.json')['east'],0)
        self.assertAlmostEqual(zero['lost'],1768.487873,places=6)
        self.assertLess(zero['lost'],p['lost'])
        self.assertAlmostEqual(p['mx'][1],.106627958)
        self.assertAlmostEqual(p['my'][0],-.102386255)
        self.assertAlmostEqual(p['my'][1],.037386255)
        # The most northerly point and most easterly point differ.
        self.assertNotEqual(max(p['face']),max(p['face'],key=lambda q:q[1]))

    def test_section_blocks_both_routes(self):
        p = self.d['pier']
        self.assertEqual(p['pier'],[2683,3783,2952,4052])
        self.assertEqual(p['span'],1100)
        self.assertAlmostEqual(p['unit'][0],.246656761)
        self.assertAlmostEqual(sum(p['unit']),1)
        self.assertGreater(p['doorWestGap'],0)
        self.assertEqual(p['passMargins'],[-161.5,-479])
        self.assertEqual(p['pathY'],3458)
        self.assertEqual(p['preStairMargin'],25)
        self.assertEqual(p['bodyMargin'],-186.5)
        self.assertEqual(p['deskOverlap'],86.5)
        self.assertEqual(p['translatedDeskMargin'],-41)
        self.assertGreater(p['minimumDeskMargin'],0)
        self.assertEqual(p['bedOverlap'],181.5)
        self.assertEqual(p['coreMargin'],18.5)
        self.assertEqual(p['baseMargin'],-19)

    def test_open(self):
        t = self.d['court']
        self.assertEqual(t['area'],20868)
        self.assertEqual(t['edgeWorst'],[1,1])
        self.assertEqual(t['feet'],[[3,1],[128,126]])
        self.assertEqual(t['openWidth'],[82.5,80.5])
        self.assertEqual(t['north'],[13,11])
        self.assertEqual(t['tipWorst'],[62,16.5])
        self.assertEqual([t['rampGap'],t['thresholdGap']],[278,253])
        self.assertGreater(t['guardRay'][0],61)
        self.assertLess(t['guardRay'][1],-32)
        self.assertFalse(t['upstreamWarning']['blockedBothCatchWarns'])
        self.assertIsNone(t['siteInvert'])
        self.assertFalse(t['sharedReceiver'] or t['accessible'] or self.d['adopted'])
        self.assertAlmostEqual(t['terminal'],-69.573333,places=6)
        self.assertTrue(0<t['skinDelta']<.0004)

    def test_covered(self):
        t = self.d['court']
        self.assertEqual([q['area'] for q in t['covered']],[135,150,195,210])
        self.assertEqual([q['spare'] for q in t['covered']],[-5,10,-3,12])
        self.assertEqual(t['covered'][1]['channelWorst'],[1,13.5])
        for q in t['covered']:
            self.assertEqual(q['liftWorst'],4)
            self.assertEqual(q['entryWorst'],1.5)
        self.assertAlmostEqual(t['cheekTipWorst'],4.492519,places=6)
        self.assertIsNone(t['capacity'])
        ElementTree.parse(HERE/'interface-limits.svg')


if __name__=='__main__':
    unittest.main()
