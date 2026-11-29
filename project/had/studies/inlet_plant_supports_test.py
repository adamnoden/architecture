"""Native integration controls; stdin must be a freshly built current source request."""
import copy
import json
import math
import sys
import unittest
from inlet_plant_supports import make_graph, solve_request

REQUEST = json.load(sys.stdin)


class PlantSupportTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.baseline = solve_request(REQUEST)

    def test_source_gravity_closes_at_original_chord_centres(self):
        force, moment = [0., 0., 0.], [0., 0., 0.]
        rows = [(REQUEST['valve']['pointMm'], REQUEST['valve']['knownKg'])]
        for path in REQUEST['paths']:
            rows.extend(([ (a[j] + b[j]) / 2 for j in range(3)], m)
                        for a, b, m in zip(path['pointsMm'], path['pointsMm'][1:], path['chordMassKg']))
        for p, mass in rows:
            fz = -mass * 9.81
            force[2] += fz
            moment[0] += p[1] / 1000 * fz
            moment[1] -= p[0] / 1000 * fz
        for case in self.baseline['cases'].values():
            actual = case['families']['gravity']['appliedWrenchAboutLocalOriginN_Nm']
            self.assertLess(max(abs(a-b) for a, b in zip(actual, force + moment)), 1e-8)
        self.assertLess(self.baseline['maximumClosureNOrNm'], 1e-7)
        self.assertLess(self.baseline['maximumFreeResidualNOrNmm'], 1e-7)

    def test_wrong_terminal_extra_leaf_and_valve_master_are_rejected(self):
        wrong = copy.deepcopy(REQUEST)
        wrong['terminals']['tree'] = list(wrong['paths'][2]['pointsMm'][0])
        with self.assertRaisesRegex(ValueError, 'terminal cuts'):
            make_graph(wrong)
        stub = copy.deepcopy(REQUEST)
        p = stub['paths'][2]['pointsMm'][0]
        stub['paths'].append({'id': 'unqualified-stub', 'pointsMm': [p, [p[0], p[1] + 100., p[2]]], 'chordMassKg': [1.]})
        with self.assertRaisesRegex(ValueError, 'terminal cuts'):
            make_graph(stub)
        master = copy.deepcopy(REQUEST)
        master['paths'][0]['pointsMm'][-1] = master['valve']['pointMm']
        with self.assertRaisesRegex(ValueError, 'rigid master'):
            make_graph(master)
        missing_port = copy.deepcopy(REQUEST)
        missing_port['valve']['portPointsMm'][0][2] -= 1.
        with self.assertRaisesRegex(ValueError, 'exactly one incident'):
            make_graph(missing_port)

    def test_removed_guides_cannot_be_rescued_by_fixed_terminals(self):
        for name in ['G', 'H']:
            request = copy.deepcopy(REQUEST)
            next(s for s in request['supports'] if s['id'] == name)['axes'] = []
            with self.assertRaises((ValueError, ZeroDivisionError)):
                solve_request(request)

    def test_seized_vertical_slide_reaches_independent_EA_alpha_T_limit(self):
        request = copy.deepcopy(REQUEST)
        next(s for s in request['supports'] if s['id'] == 'G')['axes'] = [0, 1, 2]
        result = solve_request(request)
        fz = result['cases']['free']['families']['uniformThermal']['supportOnPipeWrenchesN_Nm']['F'][2]
        p = request['pipe']
        expected = p['elasticModulusMpa'] * p['areaMm2'] * p['alphaPerK'] * request['temperatureExcursionK']
        self.assertLess(abs(abs(fz) - expected), 1e-6)

    def test_prescribed_movements_are_separate_and_do_not_contaminate_thermal_bounds(self):
        request = copy.deepcopy(REQUEST)
        request['terminalMovementsMmRad']['source'] = [1., 0., 0., 0., 0., .001]
        request['terminalMovementsMmRad']['store'] = [0., 0., 1., 0., 0., 0.]
        moved = solve_request(request)
        for law, case in moved['cases'].items():
            old = self.baseline['cases'][law]
            for family in ['gravity', 'pressure', 'uniformThermal']:
                self.assertEqual(case['families'][family], old['families'][family])
            self.assertEqual(case['independentSignedChordThermalComponentBoundsN_Nm'], old['independentSignedChordThermalComponentBoundsN_Nm'])
            for name, combined in case['families']['combinedUniform']['supportOnPipeWrenchesN_Nm'].items():
                rows = [case['families'][key]['supportOnPipeWrenchesN_Nm'][name] for key in ['gravity', 'pressure', 'uniformThermal', 'prescribedTerminalMovements']]
                self.assertLess(max(abs(v - math.fsum(row[j] for row in rows)) for j, v in enumerate(combined)), 1e-8)
            effective = case['effectiveTerminalMovementsMmRad']['source']
            self.assertEqual(effective[5], .001 if law == 'fixed6' else 0.)
            self.assertEqual(effective[0], 0. if law == 'free' else 1.)

    def test_reference_point_shift_changes_only_receiver_moment(self):
        request = copy.deepcopy(REQUEST)
        for s in request['supports']:
            s['receiverPointMm'][1] -= 100.
        moved = solve_request(request)
        for law, case in moved['cases'].items():
            old = self.baseline['cases'][law]
            for family in case['families']:
                a, b = case['families'][family], old['families'][family]
                self.assertEqual(a['supportOnPipeWrenchesN_Nm'], b['supportOnPipeWrenchesN_Nm'])
                for name in ['F', 'G', 'H']:
                    wa, wb = (r['pipeOnReceiver'][name]['pipeOnReceiverWrenchN_Nm'] for r in [a, b])
                    self.assertEqual(wa[:3], wb[:3])
                    expected = [.1 * wb[2], 0., -.1 * wb[0]]
                    self.assertLess(max(abs(wa[j+3]-wb[j+3]-expected[j]) for j in range(3)), 1e-8)


if __name__ == '__main__':
    unittest.main()
