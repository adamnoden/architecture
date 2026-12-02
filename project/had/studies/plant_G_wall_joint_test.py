"""Independent rod/active-contact checks against the existing frame solver."""
import copy
import json
import math
from pathlib import Path
import unittest
from plant_G_wall_joint import rod_reference, compare_G_wall_joint


class GWallJointChecks(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        result = json.loads(Path(__file__).with_name('inlet-plant-G-wall-joint.results.json').read_text())
        cls.result = result['wallJointDevelopment']
        cls.payload = {key: cls.result[key] for key in ['choice', 'geometry', 'materials', 'source']}
        cls.payload.update(schema='had-G-wall-joint-request/1', cases=[v['sourceWrench'] for v in cls.result['cases']])

    def test_cantilever_translation_and_distributed_gravity(self):
        # Independent Timoshenko cantilever formula, including shear; this is
        # not the Euler-only 3EI/L^3 approximation used as an assertion of itself.
        E, nu, A, d, L, mass = 200000., .3, 157., 13., 168., 1.3
        I, G = math.pi*d**4/64, E/(2*(1+nu))
        material = dict(elasticModulusMPa=E, poissonRatio=nu, flexuralFactor=1., torsionFactor=1., shearAreaFactor=.5)
        section = dict(A=A, Iy=I, Iz=I, J=2*I)
        k, f = rod_reference(L, material, section, mass)
        compliance = L**3/(3*E*I)+L/(.5*G*A)
        for axis in [0, 2]:self.assertAlmostEqual(k[axis], 1/compliance, places=10)
        self.assertAlmostEqual(k[1], E*A/L, places=9)
        expected = -mass*9.81*(L**3/(8*E*I)+L/(2*.5*G*A))/compliance
        self.assertAlmostEqual(f[2], expected, places=11)
        self.assertEqual(f[:2], [0., 0.])

    def simple_case(self, normal_force):
        q = copy.deepcopy(self.payload)
        g = q['geometry'];L = g['frontThreadPlaneYMm']-g['rearHeadBearingYMm']
        g.update(frontReferenceMm=[0., 0., 0.], rearReferenceMm=[0., -L, 0.], frontThreadPlaneYMm=0., rearHeadBearingYMm=-L,
                 sourceRearPlates=[], contactPoints=[dict(pointMm=[x, 0., z], areaMm2=5625.) for x in [-50., 50.] for z in [-50., 50.]])
        g['bolts'] = [dict(frontTransferPointMm=[x, 0., z], stock=[]) for x in [-50., 50.] for z in [-50., 50.]]
        q['materials']['boltDensityKgM3'] = 0.
        q['cases'] = [dict(id='isolated-normal', referencePointMm=[0., 0., 0.], receiverOnCarrierWrenchN_Nm=[0., -normal_force, 0., 0., 0., 0.], actualPipeOnGuideForceN=[0., 0., 0.], gravityApplied=False)]
        return q

    def test_positive_front_normal_load_tensions_bolts_without_wall_tension(self):
        r = compare_G_wall_joint(self.simple_case(1000.))['cases'][0]
        self.assertEqual(r['state'], 'computed-conditional-component')
        self.assertTrue(all(not v['active'] for v in r['normalContactSamples']))
        for v in r['rods']:self.assertAlmostEqual(v['tensionN'], 250., places=9)
        self.assertGreater(r['frontMotionMmRad'][1], 0.)

    def test_negative_front_normal_load_compresses_wall_without_bolt_compression(self):
        r = compare_G_wall_joint(self.simple_case(-1000.))['cases'][0]
        self.assertEqual(r['state'], 'computed-conditional-component')
        self.assertTrue(all(v['active'] for v in r['normalContactSamples']))
        for v in r['rods']:self.assertAlmostEqual(v['tensionN'], 0., places=9)
        self.assertAlmostEqual(sum(v['forceN'] for v in r['normalContactSamples']), 1000., places=9)
        self.assertLess(r['frontMotionMmRad'][1], 0.)

    def test_no_normal_foundation_cannot_invent_compressive_rod_capacity(self):
        q = self.simple_case(-1000.);q['choice']['normalFoundationNmm3'] = 0.
        r = compare_G_wall_joint(q)['cases'][0]
        self.assertEqual(r['state'], 'unsupported-contact-state')
        self.assertFalse(r['accepted'])

    def test_actual_source_cut_closure_and_conditional_flags(self):
        fresh = compare_G_wall_joint(self.payload)
        self.assertEqual(fresh['cases'], self.result['cases'])
        self.assertEqual(len(fresh['cases']), 12)
        for r in fresh['cases']:
            self.assertEqual(r['state'], 'computed-conditional-component')
            self.assertLess(max(map(abs, r['closureN_Nm'])), 1e-7)
            self.assertLess(r['maximumFreeResidualNOrNmm'], 1e-7)
            self.assertFalse(r['accepted'])
        self.assertTrue(all(v is False for v in fresh['qualifications'].values()))


if __name__ == '__main__':unittest.main()
