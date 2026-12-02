"""Finite receiver checks use current source input, not a historical reaction fixture."""
import copy,json,math,sys,unittest
from plant_carrier_comparison import solve_carrier_comparison
REQUEST=json.load(sys.stdin)

class CarrierTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):cls.result=solve_carrier_comparison(REQUEST)

    def test_whole_pipe_and_known_carrier_gravity_has_independent_six_wrench_closure(self):
        r=self.result;rho=REQUEST['steelLaw']['densityKgM3']/1e9
        loads=[];mass=REQUEST['pipeRequest']['valve']['knownKg'];loads.append((REQUEST['pipeRequest']['valve']['pointMm'],mass))
        for p in REQUEST['pipeRequest']['paths']:
            loads.extend(([(a[i]+b[i])/2 for i in range(3)],m) for a,b,m in zip(p['pointsMm'],p['pointsMm'][1:],p['chordMassKg']))
        steel_mass=0.
        for g in r['geometry']:
            for e in g['members']:
                area=e['section']['A'];m=math.dist(e['pa'],e['pb'])*area*rho;steel_mass+=m
                loads.append(([(a+b)/2 for a,b in zip(e['pa'],e['pb'])],m))
            for p in g['plates']:
                m=p['size']**2*REQUEST['choice']['dimensionsMm']['plateThickness']*rho;steel_mass+=m;loads.append((p['pointMm'],m))
        self.assertLess(abs(steel_mass-r['knownRhsAndPlateMassKg']),1e-9)
        applied=[0.]*6
        for p,m in loads:
            fz=-m*9.81;applied[2]+=fz;applied[3]+=p[1]/1000*fz;applied[4]-=p[0]/1000*fz
        points={s['id']:s['pointMm'] for s in r['supports']};points.update(REQUEST['pipeRequest']['terminals'])
        for law,c in r['cases'].items():
            head=applied[:]
            def add_head(p,w):
                f=[v*1000 for v in w[:3]]
                for i in range(3):head[i]+=f[i]
                cross=[p[1]/1000*f[2]-p[2]/1000*f[1],p[2]/1000*f[0]-p[0]/1000*f[2],p[0]/1000*f[1]-p[1]/1000*f[0]]
                for i in range(3):head[i+3]+=w[i+3]+cross[i]
            for g in r['geometry']:
                anchor_points={a['id']:a['pointMm'] for a in g['anchors']}
                for n,w in c['anchorWrenchesKN_KNmm'][g['id']].items():add_head(anchor_points[n],w)
            for n,w in c['terminalSupportWrenchesKN_KNmm'].items():add_head(points[n],w)
            self.assertLess(max(map(abs,head)),1e-7)
            self.assertLess(max(map(abs,c['pipeClosureN_Nm'])),1e-7)
            self.assertLess(c['carrierCompatibilityMm'],1e-7)
            self.assertLess(c['maximumFreeResidualNOrNmm'],1e-7)
        self.assertFalse(r['actualAnchorsJointsAndGripQualified']);self.assertFalse(r['installedClearanceAccepted'])
        self.assertTrue(r['independentSegmentThermalEnvelopeComputed'])

    def test_actual_finite_carrier_families_superpose_and_signed_chord_bound_is_attained(self):
        for law, case in self.result['cases'].items():
            families = case['families']
            for node, motion in case['retainedMotionsMmRad'].items():
                for axis, value in enumerate(motion):
                    self.assertAlmostEqual(value, math.fsum(f['retainedMotionsMmRad'][node][axis] for f in families.values()), places=8)
            for axis, value in enumerate(case['pipeOnCarrierSelectedForcesN']):
                self.assertAlmostEqual(value, math.fsum(f['pipeOnCarrierSelectedForcesN'][axis] for f in families.values()), places=7)
            envelope = case['independentSignedChordThermal']
            self.assertEqual(len(envelope['chordIds']), len(envelope['attainingChordTemperaturesK']))
            self.assertEqual(len(envelope['chordIds']), len(set(envelope['chordIds'])))
            self.assertTrue(all(abs(t) == REQUEST['pipeRequest']['temperatureExcursionK'] for t in envelope['attainingChordTemperaturesK']))
            self.assertGreater(envelope['governingBoundN'], 0.)
            self.assertLess(envelope['maximumInfluencePipeClosureNOrNm'], 1e-7)
            self.assertLess(envelope['maximumInfluenceFreeResidualNOrNmm'], 1e-7)
            self.assertTrue(envelope['thermalBoundsAreNotOneSimultaneousWrenchState'])
            self.assertTrue(envelope['anchorEnvelopeComputed'])
            self.assertTrue(envelope['anchorEnvelopeIsReferenceRestraintOnly'])
            self.assertFalse(envelope['operatingEnvelopeAccepted'])
            dof = self.result['guideDOFs'].index(tuple(envelope['governingSelectedDof']))
            self.assertAlmostEqual(envelope['attainingThermalWitness']['pipeOnCarrierSelectedForcesN'][dof], envelope['governingBoundN'], places=7)
            for i, bound in enumerate(envelope['pipeOnCarrierSelectedForceComponentBoundsN']):
                self.assertLessEqual(abs(families['uniformThermal']['pipeOnCarrierSelectedForcesN'][i]), bound + 1e-7)
            # The signed adverse temperature state is actually solved with gravity
            # and pressure, with full route motion and receiver compatibility.
            combined = envelope['gravityPressurePlusAttainingWitness']
            for i, value in enumerate(combined['pipeOnCarrierSelectedForcesN']):
                expected = families['gravity']['pipeOnCarrierSelectedForcesN'][i] + families['pressure']['pipeOnCarrierSelectedForcesN'][i] + envelope['attainingThermalWitness']['pipeOnCarrierSelectedForcesN'][i]
                self.assertAlmostEqual(value, expected, places=7)
            self.assertLess(combined['carrierCompatibilityMm'], 1e-7)
            self.assertLess(max(map(abs, combined['fullPipeCarrierClosureN_Nm'])), 1e-7)

    def test_reference_anchor_thermal_bounds_keep_units_arms_and_attained_component_states(self):
        core_mid = math.fsum(REQUEST['reference']['wall']['structuralCore']) / 2
        for law, case in self.result['cases'].items():
            envelope = case['independentSignedChordThermal']
            self.assertLess(envelope['maximumAnchorCoreUniformInfluenceResidualNOrNm'], 1e-7)
            bounds = envelope['anchorCoreReferenceWrenchComponentBoundsN_Nm']
            ranges = envelope['anchorCoreGravityPressureComponentRangesN_Nm']
            self.assertEqual(set(bounds), {g['id'] for g in self.result['geometry']})
            for group in self.result['geometry']:
                frame = group['id']
                self.assertEqual(set(bounds[frame]), {a['id'] for a in group['anchors']})
                for anchor in group['anchors']:
                    name, point = anchor['id'], anchor['pointMm']
                    row = bounds[frame][name]
                    reference = [point[0], core_mid, point[2]] if name.startswith('wall') else point
                    self.assertEqual(row['referencePointMm'], reference)
                    for family in case['families'].values():
                        raw = family['anchorWrenchesKN_KNmm'][frame][name]
                        # Independently reconstruct the reaction shift in N/Nm.
                        force = [1000 * v for v in raw[:3]]
                        dx, dy, dz = [(a - b) * .001 for a, b in zip(point, reference)]
                        fx, fy, fz = force
                        moment = [raw[3] + dy * fz - dz * fy,
                                  raw[4] + dz * fx - dx * fz,
                                  raw[5] + dx * fy - dy * fx]
                        expected = force + moment
                        actual = family['anchorCoreReferenceWrenchesN_Nm'][frame][name]['wrenchN_Nm']
                        for a, b in zip(actual, expected):self.assertAlmostEqual(a, b, places=9)
                    for axis, bound in enumerate(row['componentBoundsN_Nm']):
                        self.assertGreaterEqual(bound, 0.)
                        uniform = case['families']['uniformThermal']['anchorCoreReferenceWrenchesN_Nm'][frame][name]['wrenchN_Nm'][axis]
                        self.assertLessEqual(abs(uniform), bound + 1e-7)
                        baseline = math.fsum(case['families'][f]['anchorCoreReferenceWrenchesN_Nm'][frame][name]['wrenchN_Nm'][axis]
                                             for f in ['gravity', 'pressure'])
                        self.assertAlmostEqual(ranges[frame][name]['minimumN_Nm'][axis], baseline - bound, places=8)
                        self.assertAlmostEqual(ranges[frame][name]['maximumN_Nm'][axis], baseline + bound, places=8)
            witnesses = envelope['anchorCoreAttainingWitnesses']
            self.assertEqual([w['kind'] for w in witnesses], ['force', 'moment'])
            for witness in witnesses:
                frame, name, axis = witness['frameId'], witness['anchorId'], witness['componentIndex']
                self.assertEqual(witness['unit'], 'N' if axis < 3 else 'Nm')
                self.assertEqual(len(witness['attainingChordTemperaturesK']), 202)
                self.assertTrue(all(abs(v) == REQUEST['pipeRequest']['temperatureExcursionK'] for v in witness['attainingChordTemperaturesK']))
                self.assertAlmostEqual(witness['bound'], bounds[frame][name]['componentBoundsN_Nm'][axis], places=9)
                thermal = witness['attainingThermalWitness']
                loaded = witness['gravityPressurePlusAttainingWitness']
                self.assertAlmostEqual(thermal['anchorCoreReferenceWrenchesN_Nm'][frame][name]['wrenchN_Nm'][axis], witness['bound'], places=7)
                self.assertAlmostEqual(loaded['anchorCoreReferenceWrenchesN_Nm'][frame][name]['wrenchN_Nm'][axis], ranges[frame][name]['maximumN_Nm'][axis], places=7)
                for result in [thermal, loaded]:
                    self.assertLess(max(map(abs, result['fullPipeCarrierClosureN_Nm'])), 1e-7)
                    self.assertLess(result['carrierCompatibilityMm'], 1e-7)
            self.assertFalse(envelope['operatingEnvelopeAccepted'])
            self.assertFalse(self.result['actualAnchorsJointsAndGripQualified'])

    def test_finite_stiffness_and_actual_stock_density_change_the_coupled_result(self):
        a=copy.deepcopy(REQUEST);a['steelLaw']['elasticModulusMpa']/=2;soft=solve_carrier_comparison(a)
        self.assertEqual(soft['knownRhsAndPlateMassKg'],self.result['knownRhsAndPlateMassKg'])
        self.assertGreater(abs(soft['cases']['free']['entryCutMotion']['motionMmRad'][1]-self.result['cases']['free']['entryCutMotion']['motionMmRad'][1]),.01)
        a=copy.deepcopy(REQUEST);a['steelLaw']['densityKgM3']*=2;heavy=solve_carrier_comparison(a)
        self.assertLess(abs(heavy['knownRhsAndPlateMassKg']-2*self.result['knownRhsAndPlateMassKg']),1e-8)
        self.assertNotEqual(heavy['cases']['free']['entryCutMotion']['motionMmRad'],self.result['cases']['free']['entryCutMotion']['motionMmRad'])

    def test_anchor_temperature_bounds_scale_without_inheriting_gravity_or_pressure(self):
        request = copy.deepcopy(REQUEST)
        request['pipeRequest']['temperatureExcursionK'] /= 2
        half = solve_carrier_comparison(request)
        request['pipeRequest']['temperatureExcursionK'] = 0.
        zero = solve_carrier_comparison(request)
        for law, control in self.result['cases'].items():
            for frame, anchors in control['independentSignedChordThermal']['anchorCoreReferenceWrenchComponentBoundsN_Nm'].items():
                for name, row in anchors.items():
                    a = half['cases'][law]['independentSignedChordThermal']['anchorCoreReferenceWrenchComponentBoundsN_Nm'][frame][name]['componentBoundsN_Nm']
                    b = zero['cases'][law]['independentSignedChordThermal']['anchorCoreReferenceWrenchComponentBoundsN_Nm'][frame][name]['componentBoundsN_Nm']
                    for old, changed, absent in zip(row['componentBoundsN_Nm'], a, b):
                        self.assertAlmostEqual(changed, old / 2, places=8)
                        self.assertEqual(absent, 0.)
                    for family in ['gravity', 'pressure']:
                        self.assertEqual(half['cases'][law]['families'][family]['anchorCoreReferenceWrenchesN_Nm'][frame][name],
                                         control['families'][family]['anchorCoreReferenceWrenchesN_Nm'][frame][name])
            self.assertFalse(half['actualAnchorsJointsAndGripQualified'])
            self.assertFalse(zero['installedClearanceAccepted'])
        request['pipeRequest']['temperatureExcursionK'] = -1.
        with self.assertRaisesRegex(ValueError, 'Nonnegative finite pressure/temperature'):
            solve_carrier_comparison(request)

    def test_unbraced_rod_lateral_credit_and_missing_receiving_body_reject(self):
        a=copy.deepcopy(REQUEST);a['choice']['hangerLaw']='unbraced-axial-rods'
        with self.assertRaisesRegex(ValueError,'Unbraced axial rods'):solve_carrier_comparison(a)
        a=copy.deepcopy(REQUEST);a['reference']['floorFields']=[]
        with self.assertRaisesRegex(ValueError,'outside source reference floor'):solve_carrier_comparison(a)
        a=copy.deepcopy(REQUEST);a['choice']['sourceGuideXMm']=11360
        with self.assertRaisesRegex(ValueError,'Ambiguous'):solve_carrier_comparison(a)
        a=copy.deepcopy(REQUEST);a['pipeRequest']['terminalMovementsMmRad']['store'][2]=1.
        with self.assertRaisesRegex(ValueError,'zero reference terminal'):solve_carrier_comparison(a)

    def test_actual_fitting_reservation_sets_the_outer_bend_guide(self):
        s=next(s for s in self.result['supports'] if s['id']=='C');tree=next(p for p in REQUEST['reference']['paths'] if p['id']=='plant/tree-fixed')
        box=tree['corners'][-1]['boxMm'];clear=box[1]-s['pointMm'][1]-REQUEST['choice']['dimensionsMm']['collarAxialWidth']/2-2*REQUEST['reference']['settingsEachMm']
        self.assertGreaterEqual(clear,REQUEST['choice']['clearanceTargetMm'])
        self.assertAlmostEqual(s['pointMm'][1],4860.,places=7)
        self.assertEqual(next(s for s in self.result['supports'] if s['id']=='L')['axes'],[0,1])

if __name__=='__main__':unittest.main()
