"""Mechanical controls consume the fresh shared-driver request on stdin."""
import copy
import json
import math
import sys
import unittest
from plant_G_coupled_replay import solve_coupled_replays, run_coupled_mode, condensed_carriers
from plant_carrier_comparison import build_carrier_reference


class CoupledReplayChecks(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.payload = json.load(sys.stdin)
        cls.result = solve_coupled_replays(cls.payload)

    def test_rigid_zero_added_mass_reproduces_all_actual_reference_states(self):
        r = self.result['rigidControl']
        self.assertEqual(len(r['cases']), 12)
        self.assertEqual(r['addedMassAppliedKg'], 0.)
        for key, value in r['rigidReferenceMaximumErrors'].items():
            self.assertLess(value, 1e-9 if key == 'rotationRad' else 1e-7)
        self.assertTrue(all(c['state'] == 'computed-rigid-control' for c in r['cases']))

    def test_finite_joint_and_known_stock_change_the_actual_pipe_bore_response(self):
        r = self.result['coupled']
        self.assertEqual(len(r['cases']), 12)
        self.assertEqual(len(r['guideDOFs']), 18)
        self.assertEqual(len(r['retainedJointDOFs']), 6)
        self.assertGreater(max(math.dist(c['jointFrontMotionMmRad'][:3], [0., 0., 0.]) for c in r['cases']), .01)
        self.assertGreater(abs(r['cases'][0]['fixedBoreMarginMm']-self.result['rigidControl']['cases'][0]['fixedBoreMarginMm']), .01)
        for c in r['cases']:
            self.assertEqual(c['state'], 'computed-coupled-reference')
            for key in ['pipeClosureN_Nm', 'fullPipeCarrierJointClosureN_Nm', 'jointInterfaceResidualN_Nm', 'jointStockGravityResidualN_Nm']:
                self.assertLess(max(map(abs, c[key])), 1e-7)
            self.assertLess(c['carrierCompatibilityMm'], 1e-7)
            self.assertLess(c['jointRotationCompatibilityRad'], 1e-9)
            self.assertFalse(c['accepted'])
        self.assertFalse(self.result['independentTemperatureBoxBoundComputed'])
        self.assertFalse(self.result['linearReferenceBoundsInherited'])
        self.assertTrue(all(v is False for v in self.result['qualifications'].values()))
        self.assertNotIn('independentSignedChordThermal', json.dumps(self.result))

    def test_direct_wall_plate_collar_and_rods_keep_their_real_application_points(self):
        r, g = self.result['coupled'], self.payload['geometry']
        self.assertEqual(r['directWallPlateStock'], g['sourceRearPlates'])
        collar = r['collarPointGravity']
        self.assertEqual(len(collar), 1)
        self.assertEqual(collar[0]['node'], 'G')
        self.assertEqual(collar[0]['pointMm'], g['collar']['pointMm'])
        self.assertNotEqual(collar[0]['pointMm'], g['frontReferenceMm'])
        bodies = r['knownPointOrDistributedStockApplications']+collar
        self.assertEqual(len({b['id'] for b in bodies}), len(bodies))
        expected_mass = math.fsum(b['kg'] for b in bodies if b.get('receiver') != 'direct-wall')
        self.assertAlmostEqual(r['addedMassAppliedKg'], expected_mass, places=12)
        # A fixed rear master may be re-originated without moving any physical
        # body, rod end or load. Real centroid moments must cancel that change.
        q = copy.deepcopy(self.payload);q['geometry']['rearReferenceMm'][1] -= 17.
        moved = run_coupled_mode(q['referenceRequest'], q['referenceResult'], q['geometry'], q['materials'], q['wallJoint'])
        for a, b in zip(r['cases'], moved['cases']):
            self.assertAlmostEqual(a['fixedBoreMarginMm'], b['fixedBoreMarginMm'], places=10)
            for x, y in zip(a['anchorCoreReferenceWrenchesN_Nm']['high-wall-rail']['wallG']['wrenchN_Nm'], b['anchorCoreReferenceWrenchesN_Nm']['high-wall-rail']['wallG']['wrenchN_Nm']):self.assertLess(abs(x-y), 1e-7)

    def test_a_known_collar_mass_perturbation_enters_at_G_without_changing_rigid_control(self):
        q = copy.deepcopy(self.payload);original = q['geometry']['collar']['stockKg'];q['geometry']['collar']['stockKg'] *= 2
        altered = solve_coupled_replays(q)
        self.assertEqual(altered['rigidControl']['cases'], self.result['rigidControl']['cases'])
        self.assertAlmostEqual(altered['coupled']['addedMassAppliedKg']-self.result['coupled']['addedMassAppliedKg'], original, places=12)
        self.assertNotEqual(altered['coupled']['cases'][0]['fixedBoreMarginMm'], self.result['coupled']['cases'][0]['fixedBoreMarginMm'])
        q['geometry']['collar']['pointMm'][1] += 1.
        with self.assertRaisesRegex(ValueError, 'actual collar'):solve_coupled_replays(q)

    def test_no_normal_foundation_can_redistribute_to_other_receivers_without_invented_contact(self):
        q = copy.deepcopy(self.payload);q['wallJoint']['normalFoundationNmm3'] = 0.
        altered = solve_coupled_replays(q)
        for c in altered['coupled']['cases']:
            self.assertEqual(c['state'], 'computed-coupled-reference')
            self.assertEqual(c['joint']['normalContactSamples'], [])
        self.assertNotEqual(altered['coupled']['cases'][0]['jointFrontMotionMmRad'], self.result['coupled']['cases'][0]['jointFrontMotionMmRad'])
        self.assertFalse(altered['qualifications']['normalFoundationQualified'])

    def test_an_ungrounded_carrier_mechanism_and_duplicate_stock_cannot_inherit_a_pass(self):
        env = build_carrier_reference(self.payload['referenceRequest'])
        for f in env['frames']:f.m.fixed.clear()
        env['frames'][0].contacts += [('wallG', a) for a in range(6)]
        with self.assertRaises(ValueError):condensed_carriers(env['frames'], env['DOFs'])
        q = copy.deepcopy(self.payload);q['geometry']['bolts'][1]['id'] = q['geometry']['bolts'][0]['id']
        with self.assertRaisesRegex(ValueError, 'Duplicate known stock'):solve_coupled_replays(q)

    def test_stale_and_missing_actual_reference_inputs_reject(self):
        q = copy.deepcopy(self.payload);q['source']['couplingMethodSHA256'] = '0'*64
        with self.assertRaisesRegex(ValueError, 'Stale coupled replay method'):solve_coupled_replays(q)
        q = copy.deepcopy(self.payload);q['referenceResult']['choice']['sourceGuideXMm'] += 1.
        with self.assertRaisesRegex(ValueError, 'Stale rigid carrier'):solve_coupled_replays(q)
        q = copy.deepcopy(self.payload);q['geometry']['sourceRearPlates'] = []
        with self.assertRaisesRegex(ValueError, 'Exact direct rear'):solve_coupled_replays(q)


if __name__ == '__main__':unittest.main()
