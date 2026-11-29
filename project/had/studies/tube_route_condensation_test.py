import math
import unittest
from tube_route_condensation import condense_tube_route, recover_tube_end_actions, FrameModel, cross, dot


D, wall, E, nu = 28., 1.2, 117200., .34
inner = D - 2 * wall
A = math.pi * (D * D - inner * inner) / 4
I = math.pi * (D ** 4 - inner ** 4) / 64
pipe = {'areaMm2': A, 'inertiaMm4': I, 'torsionMm4': 2 * I,
        'elasticModulusMpa': E, 'shearModulusMpa': E / (2 * (1 + nu)), 'alphaPerK': 17e-6}


def cantilever(points, end_force, end_moment=None):
    e = condense_tube_route(points, [0.] * (len(points) - 1), pipe, 0.)
    m = FrameModel()
    m.node('root', points[0])
    m.node('tip', points[-1])
    m.members.append(('tube', 'root', 'tip', [[v / 1000 for v in row] for row in e['stiffnessN_Nmm']]))
    for axis in range(6):
        m.fixed['root', axis] = 0.
    m.load('tip', [v / 1000 for v in end_force] + [v / 1000 for v in (end_moment or [0., 0., 0.])])
    return m.solve()


class TubeCondensationTests(unittest.TestCase):
    def close(self, actual, expected, relative=1e-9):
        self.assertLessEqual(abs(actual - expected), relative * max(1., abs(expected)))

    def test_straight_cantilever_independent_bending_limit(self):
        length, force = 1200., 100.
        r = cantilever([[0., 0., 0.], [length, 0., 0.]], [0., force, 0.])
        self.close(r['displacements']['tip'][1], force * length ** 3 / (3 * E * I))
        self.close(r['displacements']['tip'][5], force * length ** 2 / (2 * E * I))
        self.close(r['supportWrenches']['root'][1] * 1000, -force)
        self.close(r['supportWrenches']['root'][5] * 1000, -force * length)

    def test_straight_cantilever_independent_torsion_limit(self):
        length, torque = 1200., 1000.
        r = cantilever([[0., 0., 0.], [length, 0., 0.]], [0., 0., 0.], [torque, 0., 0.])
        self.close(r['displacements']['tip'][3], torque * length / (pipe['shearModulusMpa'] * 2 * I))
        self.close(r['supportWrenches']['root'][3] * 1000, -torque)

    def test_bent_cantilever_virtual_work_has_independent_closed_form(self):
        length, height, force = 900., 600., 70.
        r = cantilever([[0., 0., 0.], [length, 0., 0.], [length, height, 0.]], [force, 0., 0.])
        compliance = length / (E * A) + height ** 2 * length / (E * I) + height ** 3 / (3 * E * I)
        self.close(r['displacements']['tip'][0], force * compliance)

    def test_uniform_gravity_pressure_and_thermal_equivalent_load_oracles(self):
        length, mass, pressure = 1200., 3., 500.
        e = condense_tube_route([[0., 0., 0.], [length, 0., 0.]], [mass], pipe, pressure)
        gravity = [0., 0., -mass * 9.81 / 2, 0., mass * 9.81 * length / 12, 0.,
                   0., 0., -mass * 9.81 / 2, 0., -mass * 9.81 * length / 12, 0.]
        pressure_load = [-pressure, 0., 0., 0., 0., 0., pressure, 0., 0., 0., 0., 0.]
        thermal = [-E * A * pipe['alphaPerK'], 0., 0., 0., 0., 0.,
                   E * A * pipe['alphaPerK'], 0., 0., 0., 0., 0.]
        for name, expected in [('gravityEquivalentN_Nmm', gravity), ('pressureEquivalentN_Nmm', pressure_load)]:
            for a, b in zip(e[name], expected):
                self.close(a, b)
        for a, b in zip(e['thermalEquivalentPerChordPerKelvinN_Nmm'][0], thermal):
            self.close(a, b)

    def test_closed_end_pressure_completion_is_not_lost_or_counted_as_wall_stress(self):
        length, pressure = 1200., 500.
        e = condense_tube_route([[0., 0., 0.], [length, 0., 0.]], [0.], pipe, pressure)
        u = [0.] * 12
        u[6] = pressure * length / (E * A)
        free = recover_tube_end_actions(e, u, e['pressureEquivalentN_Nmm'], 1.)
        for end in free:
            self.assertLess(max(map(abs, end['jointOnLoadedModelWrenchN_Nmm'])), 1e-8)
        self.close(free[0]['jointOnNominalTubeWallWrenchN_Nmm'][0], -pressure)
        self.close(free[1]['jointOnNominalTubeWallWrenchN_Nmm'][0], pressure)
        fixed = recover_tube_end_actions(e, [0.] * 12, e['pressureEquivalentN_Nmm'], 1.)
        for end in fixed:
            self.assertLess(max(map(abs, end['jointOnNominalTubeWallWrenchN_Nmm'])), 1e-8)
        self.close(fixed[0]['jointOnLoadedModelWrenchN_Nmm'][0], pressure)

    def test_reversing_a_three_dimensional_route_preserves_physical_member(self):
        points = [[10., 20., 30.], [400., 20., 30.], [400., 600., 100.], [500., 650., 900.]]
        masses = [1., 2., 3.]
        a = condense_tube_route(points, masses, pipe, 500.)
        b = condense_tube_route(points[::-1], masses[::-1], pipe, 500.)
        swap = [*range(6, 12), *range(6)]
        for i in range(12):
            for j in range(12):
                self.close(a['stiffnessN_Nmm'][i][j], b['stiffnessN_Nmm'][swap[i]][swap[j]], 1e-7)
        for name in ['gravityEquivalentN_Nmm', 'pressureEquivalentN_Nmm']:
            for i in range(12):
                self.close(a[name][i], b[name][swap[i]], 1e-7)

    def test_master_offsets_preserve_rigid_rotation_and_translation(self):
        points = [[10., 20., 30.], [400., 20., 30.], [400., 600., 100.]]
        masters = [[-20., 0., 5.], [400., 650., 120.]]
        e = condense_tube_route(points, [1., 2.], pipe, 500., *masters)
        rotation = [.001, .002, -.001]
        u = []
        for p in masters:
            u.extend([v + t for v, t in zip(cross(rotation, p), [2., 3., 4.])])
            u.extend(rotation)
        self.assertLess(max(abs(dot(row, u)) for row in e['stiffnessN_Nmm']), 1e-6)

    def test_declared_thermal_and_mass_perturbations_preserve_section_control(self):
        p = [[0., 0., 0.], [900., 0., 0.], [900., 600., 0.]]
        a = condense_tube_route(p, [1., 2.], pipe, 500.)
        b = condense_tube_route(p, [2., 4.], pipe, 500.)
        self.assertEqual(a['stiffnessN_Nmm'], b['stiffnessN_Nmm'])
        self.assertEqual(a['thermalEquivalentPerChordPerKelvinN_Nmm'], b['thermalEquivalentPerChordPerKelvinN_Nmm'])
        for x, y in zip(a['gravityEquivalentN_Nmm'], b['gravityEquivalentN_Nmm']):
            self.close(2 * x, y)

    def test_missing_nonfinite_and_zero_length_inputs_reject(self):
        for bad in [{**pipe, 'areaMm2': 0.}, {**pipe, 'alphaPerK': float('nan')}, {**pipe, 'guessedPass': True}]:
            with self.assertRaises(ValueError):
                condense_tube_route([[0., 0., 0.], [100., 0., 0.]], [1.], bad, 0.)
        with self.assertRaisesRegex(ValueError, 'Zero-length'):
            condense_tube_route([[0., 0., 0.], [0., 0., 0.]], [1.], pipe, 0.)
        with self.assertRaises(ValueError):
            condense_tube_route([[0., 0., 0.], [100., 0., 0.]], [-1.], pipe, 0.)


if __name__ == '__main__':
    unittest.main()
