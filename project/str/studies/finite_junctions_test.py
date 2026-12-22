import unittest
from finite_junctions import compare, fall, limit, package_margin, receiver, relative, shift


class Junctions(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        result = compare()
        cls.s = result['study']
        cls.t = result['court']

    def test_steel_only_and_unknown_contacts(self):
        s = self.s
        self.assertEqual([s['ffl'], s['soffit'], s['ceiling']], [3800, 3200.4, 3100])
        self.assertEqual([s['gross'], s['net'], s['remainingForPadBedsAndHead']], [100.4, 30.4, 24.4])
        self.assertEqual(s['exposedSpare'], [-4, -4])
        self.assertEqual(s['transitionZ'], [3170, 3176])
        for reserve, depth in [(0, 100.4), (70, 30.4), (76, 24.4)]:
            self.assertEqual(package_margin(3200.4, 3100, reserve, depth), 0)
            self.assertEqual(package_margin(3200.4, 3100, reserve, depth+1), -1)
        self.assertTrue(all(v is None for v in s['sourceDepths'].values()))
        self.assertIsNone(s['steelLocalFireAirClosure'])
        self.assertAlmostEqual(s['fireSideOverReturn'], 70.65)
        self.assertEqual(min(b['minBelowCeiling'] for b in s['serviceBands']), 25)

    def test_independent_settings_at_west_end(self):
        s = self.s
        self.assertEqual(s['head'], [2819.5, 2576, 3123.5, 2724])
        self.assertEqual(s['pad'], [2821.5, 2578, 3121.5, 2722])
        self.assertEqual([s['eccentricity'], s['padEast']], [-29, 4])
        self.assertEqual([a[0] for a in s['worstWSEN'][1:]], [0, 0])
        self.assertEqual(s['minusOneWest'], -1)
        self.assertEqual(relative(shift(s['pad'], 1, 0), s['head'], 1)[2], -1)
        self.assertEqual(min(s['separateNeckWorst']), -2)
        self.assertEqual(s['frameClear'], [569.5, 408.5])
        self.assertEqual(s['cloakClear'], 179.5)

    def test_distinct_sources_and_finite_falls(self):
        t = self.t
        self.assertEqual(t['coverGaps'], [100, 400])
        self.assertAlmostEqual(t['mouthDistance'], 531.5072906367)
        self.assertEqual(t['x'], [7735, 7750, 7852.5, 7902.5])
        self.assertEqual(t['invert'], [278.5, 280, 290.25, 293.375])
        self.assertEqual(t['outletY'], [5900, 6100])
        self.assertEqual(t['afterOne']['shortTip'], -.5)
        self.assertEqual(t['afterOne']['originalEnd'], -.4)
        self.assertEqual(t['afterOne']['shortEnd'], .2)
        self.assertEqual(t['afterOne']['extendedTip'], .5)
        self.assertEqual(fall(10, 10, 1), 0)
        self.assertLess(fall(9, 10, 1), 0)
        self.assertEqual(t['nominalPerpendGap'], 0)
        self.assertEqual(limit(t['sideGap'], 6), -1)
        self.assertEqual(limit(t['brushHalfGaps'][0], 1), 0)
        self.assertEqual(limit(t['faceAboveBand'], t['faceAboveBand']+1), -1)
        self.assertGreater(t['backAbovePeak'], 150)
        self.assertEqual(t['source']['drop'], 0)
        self.assertFalse(t['dischargeProved'])

    def test_bare_seat_and_missing_level(self):
        t = self.t
        r = t['receiver']
        self.assertIsNone(r['actual'])
        self.assertIsNone(t['downstream'])
        self.assertAlmostEqual(r['drop'], 100/30)
        self.assertGreater(fall(r['run'], r['ratio'], 1), 0)
        def trial(w, d):
            return receiver(w, 100, 30, 20, 1.5, -180, 120, d)['actual']
        hi = r['upperLimit']
        self.assertEqual(trial(hi['top']+1, 0)['dampSpare'], -1)
        self.assertEqual(trial(r['minTop']-1, 0)['beamGap'], -1)
        self.assertEqual(trial(hi['top'], hi['maxDownstream']+1)['downstreamSpare'], -1)
        self.assertEqual(t['rampGap'], 180)
        self.assertGreater(t['liftGap'], 0)
        self.assertTrue(all(t['underPanelClearY'][0] < y < t['underPanelClearY'][1] for y in t['outletY']))


if __name__ == '__main__':
    unittest.main()
