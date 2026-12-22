import unittest
from stair_south_base import HERE, MAT, cut_gap, margins, outside_l, read, setting, shift, stack


class SouthBase(unittest.TestCase):
    def setUp(self):
        self.r = read(HERE / 'stair-south-base.json')

    def test_real_cut_and_door(self):
        r = self.r
        self.assertEqual(r['axis'], [2942.5, 2650])
        self.assertEqual(r['pad'], [2817.5, 2580, 3117.5, 2720])
        self.assertEqual(r['girder'], [2817.5, 2350, 4800, 2950])
        self.assertEqual(r['arm']['holes'], [])
        self.assertEqual(r['door'], [1350, 2250])
        self.assertEqual(list(map(min, zip(*r['frameGapsXY']))), [567.5, 412.5])
        self.assertEqual(r['contactPadCoreBaseGridWSEN'][1:], [
            [0, 0, 1682.5, 0], [0, 37.5, 0, 37.5], [0, 192.5, 0, 192.5]])
        self.assertEqual(r['field']['widenedFieldInArmMm2'], 0)
        self.assertEqual(r['field']['earlierFieldInArmMm2'], 37558.5)
        self.assertFalse(r['belowPadLoadPathAccepted'] or r['adopted'])

    def test_first_loss_and_independent_settings(self):
        r = self.r
        p, c, f = r['pad'], r['arm']['core'], r['flange']
        self.assertEqual(r['west1'][0], -1)
        self.assertEqual(r['north1'][3], -1)
        self.assertEqual(r['outsideCoreUnionMm2'], dict(west1=70, north1=230, south1=300))
        self.assertEqual(outside_l(shift(p, -.5, 0), c, r['turn']['core']), 35)
        trial = setting(p, c, f, 1, 1)
        self.assertEqual(trial['area'], 298*138)
        self.assertEqual(min(trial['worst']), 0)
        self.assertEqual(min(trial['flangeInPatch']), -1)
        self.assertLess(min(setting(p, c, f, 1, 1.001)['worst']), 0)
        self.assertEqual(min(margins(shift(trial['patch'], -1, 1), shift(c, 1, -1))), -1)
        self.assertEqual(setting(p, c, f, 2, 2)['area'], 296*136)

    def test_corner_and_separate_z_cases(self):
        r = self.r
        self.assertEqual(r['corner']['core'], [2817.5, 2650, 2887.5, 2720])
        self.assertEqual(r['corner']['base'], [2817.5, 2650, 2925, 2757.5])
        self.assertEqual(r['trialCut']['axisEast'], 17.5)
        self.assertAlmostEqual(r['trialCut']['flangeAcross'][0], 56.15)
        for movement, opening in [(-1, 0), (0, 0), (1, 215)]:
            self.assertEqual(cut_gap(r['arm']['base'], r['turn']['base'], movement)['openArea'], opening)
        self.assertEqual(r['dpcZ'], [-180, -170, -105, -95, -30])
        self.assertEqual((r['steel']['ffl'], r['steel']['soffit'], r['rcReference']['FFL']), (3800, 3200.4, 3450))
        self.assertIsNone(r['steel']['padDepth'])
        self.assertIsNone(r['steel']['bedBelowBeam'])
        pour = read(MAT / 'floor-pour-boundary.results.json')
        dpc = pour['airAndCapillaryRegister']['ordinaryDpcControl']
        floor = pour['actualFloor']['stack']
        with self.assertRaises(AssertionError):
            stack(floor, {**dpc, 'beds': [10, 9]}, -180)
        with self.assertRaises(AssertionError):
            stack(floor, dpc, -181)


if __name__ == '__main__':
    unittest.main()
