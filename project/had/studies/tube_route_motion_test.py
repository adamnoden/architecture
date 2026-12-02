"""Independent motion oracles: nodal equilibrium alone cannot prove serviceability."""
import copy
import math
import unittest
from tube_route_condensation import condense_tube_route, FrameModel, cross
from tube_route_motion import recover_tube_route_motion, evaluate_power
from tube_route_condensation_test import pipe, E, A, I


def solve_member(points, masses, pressure=0., temperatures=None, tip=None, fixed_tip=False):
    temperatures = temperatures or [0.] * len(masses)
    e = condense_tube_route(points, masses, pipe, pressure)
    equivalent = [g + p + math.fsum(t * row[i] for t, row in
                                   zip(temperatures, e['thermalEquivalentPerChordPerKelvinN_Nmm']))
                  for i, (g, p) in enumerate(zip(e['gravityEquivalentN_Nmm'], e['pressureEquivalentN_Nmm']))]
    model = FrameModel()
    model.node('a', points[0]); model.node('b', points[-1])
    model.members.append(('tube', 'a', 'b', [[v / 1000 for v in row] for row in e['stiffnessN_Nmm']]))
    for axis in range(6):
        model.fixed['a', axis] = 0.
        if fixed_tip:
            model.fixed['b', axis] = 0.
    # FrameModel requires at least one free DOF; fixed-fixed motion is prescribed
    # directly below, using the independently known zero endpoint movements.
    if fixed_tip:
        u = [0.] * 12
    else:
        model.load('a', [v / 1000 for v in equivalent[:6]])
        model.load('b', [v / 1000 for v in equivalent[6:]])
        if tip:
            model.load('b', [v / 1000 for v in tip])
        raw = model.solve()
        u = raw['displacements']['a'] + raw['displacements']['b']
    motion = recover_tube_route_motion(e, u, equivalent, 1., 1., temperatures)
    return e, u, equivalent, motion


class TubeMotionTests(unittest.TestCase):
    def close(self, value, expected, relative=1e-8):
        self.assertLessEqual(abs(value - expected), relative * max(1., abs(expected)))

    def test_cantilever_tip_force_and_torque_have_independent_motion_limits(self):
        L, P, torque = 1000., 2., 100.
        _, _, _, r = solve_member([[0., 0., 0.], [L, 0., 0.]], [0.], tip=[0., 0., -P, torque, 0., 0.])
        u = r['verticesMmRad'][-1]
        self.close(u[2], -P * L ** 3 / (3 * E * I))
        self.close(u[4], P * L ** 2 / (2 * E * I))
        self.close(u[3], torque * L / (pipe['shearModulusMpa'] * pipe['torsionMm4']))

    def test_uniform_gravity_cantilever_and_fixed_fixed_interior(self):
        L, mass = 1000., 1.
        points = [[0., 0., 0.], [L, 0., 0.]]
        q = -mass * 9.81 / L
        _, _, _, cantilever = solve_member(points, [mass])
        self.close(cantilever['verticesMmRad'][-1][2], q * L ** 4 / (8 * E * I))
        self.close(cantilever['verticesMmRad'][-1][4], -q * L ** 3 / (6 * E * I))
        e, u, equivalent, fixed = solve_member(points, [mass], fixed_tip=True)
        self.assertLess(fixed['maximumVertexTranslationMm'], 1e-7)
        midpoint = evaluate_power(fixed['chords'][0]['translationPowerMm'], .5)
        self.close(midpoint[2], q * L ** 4 / (384 * E * I))
        cut = {'id': 'midspan', 'pointMm': [L / 2, 0., 0.]}
        cut_result = recover_tube_route_motion(e, u, equivalent, 1., 1., [0.], [cut])
        self.close(cut_result['requestedCuts']['midspan']['motionMmRad'][2], midpoint[2])
        self.assertGreater(fixed['continuousTranslationUpperBoundMm'], abs(midpoint[2]))
        for k in range(101):
            v = evaluate_power(fixed['chords'][0]['translationPowerMm'], k / 100)
            self.assertLessEqual(math.hypot(*v), fixed['continuousTranslationUpperBoundMm'] + 1e-12)

    def test_free_and_fixed_pressure_and_thermal_rods_recover_actual_strain(self):
        L, P, temp = 1000., 500., 40.
        points = [[0., 0., 0.], [L, 0., 0.]]
        for pressure, temperature in [(P, 0.), (0., temp), (P, temp)]:
            for fixed in [False, True]:
                _, _, _, r = solve_member(points, [0.], pressure, [temperature], fixed_tip=fixed)
                middle = evaluate_power(r['chords'][0]['translationPowerMm'], .5)
                expected = 0. if fixed else (pressure / (E * A) + pipe['alphaPerK'] * temperature) * L / 2
                self.close(middle[0], expected)
                self.assertLess(max(abs(v) for v in middle[1:]), 1e-9)

    def test_bent_out_of_plane_tip_load_includes_true_torsion(self):
        L, P = 1000., 2.
        _, _, _, r = solve_member([[0., 0., 0.], [L, 0., 0.], [L, L, 0.]], [0., 0.], tip=[0., 0., -P, 0., 0., 0.])
        u = r['verticesMmRad'][-1]
        GJ = pipe['shearModulusMpa'] * pipe['torsionMm4']
        self.close(u[2], -(2 * P * L ** 3 / (3 * E * I) + P * L ** 3 / GJ))
        self.close(u[3], -P * L ** 2 / GJ - P * L ** 2 / (2 * E * I))
        self.close(u[4], P * L ** 2 / (2 * E * I))

    def test_bent_pressure_and_independent_chord_temperatures_preserve_zero_curvature(self):
        L, P, temperatures = 1000., 500., [30., -10.]
        _, _, _, r = solve_member([[0., 0., 0.], [L, 0., 0.], [L, L, 0.]], [0., 0.], P, temperatures)
        u = r['verticesMmRad'][-1]
        for axis in [0, 1]:
            self.close(u[axis], L * (P / (E * A) + pipe['alphaPerK'] * temperatures[axis]))
        self.assertLess(max(abs(v) for row in r['verticesMmRad'] for v in row[3:]), 1e-9)

    def test_reversal_preserves_all_recovered_physical_vertices(self):
        points = [[10., 20., 30.], [400., 20., 30.], [400., 600., 100.], [500., 650., 900.]]
        masses, temperatures = [1., 2., 3.], [40., -20., 10.]
        _, u, _, forward = solve_member(points, masses, 500., temperatures)
        e = condense_tube_route(points[::-1], masses[::-1], pipe, 500.)
        equivalent = [g + p + math.fsum(t * row[i] for t, row in
                                       zip(temperatures[::-1], e['thermalEquivalentPerChordPerKelvinN_Nmm']))
                      for i, (g, p) in enumerate(zip(e['gravityEquivalentN_Nmm'], e['pressureEquivalentN_Nmm']))]
        reverse = recover_tube_route_motion(e, u[6:] + u[:6], equivalent, 1., 1., temperatures[::-1])
        for a, b in zip(forward['verticesMmRad'], reverse['verticesMmRad'][::-1]):
            for x, y in zip(a, b):
                self.close(x, y)

    def test_master_offsets_requested_cut_and_missing_compatibility_reject(self):
        points = [[10., 20., 30.], [400., 20., 30.], [400., 600., 100.]]
        masters = [[-20., 0., 5.], [400., 650., 120.]]
        e = condense_tube_route(points, [0., 0.], pipe, 0., *masters)
        rotation, translation = [.001, .002, -.001], [2., 3., 4.]
        u = [v for p in masters for row in
             [[x + y for x, y in zip(cross(rotation, p), translation)], rotation] for v in row]
        cut = {'id': 'actual-wall-cut', 'pointMm': [200., 20., 30.]}
        r = recover_tube_route_motion(e, u, [0.] * 12, 0., 0., [0., 0.], [cut])
        expected = [x + y for x, y in zip(cross(rotation, cut['pointMm']), translation)] + rotation
        for x, y in zip(r['requestedCuts'][cut['id']]['motionMmRad'], expected):
            self.close(x, y)
        e, u, equivalent, _ = solve_member([[0., 0., 0.], [1000., 0., 0.]], [0.], tip=[0., 0., -2., 0., 0., 0.])
        changed = copy.deepcopy(e)
        changed['motionSource']['pipe']['elasticModulusMpa'] *= 1.1
        with self.assertRaisesRegex(ValueError, 'endpoint compatibility'):
            recover_tube_route_motion(changed, u, equivalent, 1., 1., [0.])


if __name__ == '__main__':
    unittest.main()
