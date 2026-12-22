import unittest
from xml.etree import ElementTree

from terminal_options import HAD, HERE, compare, court, grade, overlap, read, shift


class Options(unittest.TestCase):
    def setUp(self):
        self.r = compare()
        self.s = self.r['study']
        self.c = self.r['court']

    def test_whole_axis(self):
        self.assertAlmostEqual(self.s['plateLimit'], 20.7)
        self.assertEqual(self.s['postLimit'], 23)
        trial = self.s['whole'][1]
        for key, value in [('post', -22.65), ('parentCoverage', -24.95), ('door', -18.15), ('westTool', -39.95)]:
            self.assertAlmostEqual(trial[key], value)

    def test_finite_steel(self):
        a, b = self.s['local']
        self.assertEqual(a['pad'][::2], [2863.15, 3163.15])
        self.assertEqual(a['flange'][::2], [2914.5, 3061.8])
        self.assertAlmostEqual(a['additionalMy'], .04565)
        self.assertEqual(a['minimumFireGaps'], [0, -27])
        self.assertAlmostEqual(a['fixedBeamOnMovedPad'], 3.7)
        self.assertAlmostEqual(b['fixedBeamOnMovedPad'], -23.3)
        for row in (a, b):
            self.assertGreaterEqual(min(row['contact']), 0)
            self.assertLess(row['straightWebOverlap'], 0)
            self.assertGreater(row['webFaceGap'], 42)
            self.assertGreater(row['plankWestOverhang'], 20)
            self.assertIsNone(row['connection'])
        self.assertEqual(self.s['returnAfterY'], 3249.5)
        self.assertEqual(self.s['changedPlankRun'], 524.5)
        self.assertEqual(self.s['package'], 24.4)

    def test_return_and_trim(self):
        original, partial, full = self.s['moves']
        self.assertGreater(original['body'], 4)
        self.assertLess(partial['body'], -41)
        self.assertLess(full['body'], -67)
        self.assertAlmostEqual(full['service'], -12.15)
        self.assertAlmostEqual(full['jointLap'], -2.65)
        self.assertAlmostEqual(self.s['fixedWestCore'], 67.35)
        self.assertAlmostEqual(self.s['topOnlySlopeSpare'], -42.25)
        x, y, radius = self.s['trimKnot']
        for dx in [0, 1]:
            distance = ((2720.5-18-x-self.s['maxMoveAtKnot']-dx)**2+(2650-18-y)**2)**.5
            if dx:
                self.assertLess(distance, radius)
            else:
                self.assertAlmostEqual(distance, radius)

    def test_apertures(self):
        near, far, short = self.c['targets']
        self.assertAlmostEqual(near['worst'], -1/3)
        self.assertAlmostEqual(far['southBound'], 4578.515, places=3)
        self.assertTrue(far['crosses'])
        self.assertAlmostEqual(far['chord'], 2138.019, places=3)
        self.assertLess(far['spareAt50'], -15)
        self.assertAlmostEqual(short['widthBudget'], 55/6)
        self.assertGreater(self.c['rampDeficit'], self.c['liftLimitAtFixedTip'])

    def test_settings(self):
        g = self.c['grade']
        self.assertAlmostEqual(g['endMax'], -71-11/60)
        self.assertAlmostEqual(g['startMax']-1-(g['endMax']+1), 385/100)
        self.assertAlmostEqual(grade(self.c['limit']-1, 385)['endMax']-g['endMax'], -1)
        self.assertLess(g['startMax']-1-(g['endMax']+2), 385/100)
        with self.assertRaises(AssertionError):
            grade(0, 0)
        self.assertIsNone(self.c['independentReceiver'])
        self.assertIsNone(self.c['visibleOverflow'])

    def test_feet_and_removed_panel(self):
        n, e = self.c['feet']
        self.assertEqual(n['strip'], [100, 160])
        self.assertEqual(e['panel'], [20, 30])
        for foot in (n, e):
            self.assertGreater(min(foot['liftedWest']), 0)
            dx = foot['shiftWest']
            for loss in (0, 1):
                moved = shift(foot['box'], -dx+2+loss, 0)
                self.assertEqual(overlap(moved, self.c['strip'])[0], loss)
        self.assertGreater(n['shiftWest'], n['westRoom'])
        self.assertLess(e['shiftWest'], e['westRoom'])
        model = read(HAD/'water-replan.json')['model']
        model['maintenanceRainReference']['eastMaintenance']['roof']['temporaryPosts'] = []
        with self.assertRaises(AssertionError):
            court(read(HERE/'finite-junctions.json')['court'], model)
        ElementTree.parse(HERE/'terminal-options.svg')
        self.assertFalse(self.r['accepted'])


if __name__ == '__main__':
    unittest.main()
