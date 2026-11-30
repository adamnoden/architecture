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
            self.assertFalse(envelope['anchorEnvelopeComputed'])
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

    def test_finite_stiffness_and_actual_stock_density_change_the_coupled_result(self):
        a=copy.deepcopy(REQUEST);a['steelLaw']['elasticModulusMpa']/=2;soft=solve_carrier_comparison(a)
        self.assertEqual(soft['knownRhsAndPlateMassKg'],self.result['knownRhsAndPlateMassKg'])
        self.assertGreater(abs(soft['cases']['free']['entryCutMotion']['motionMmRad'][1]-self.result['cases']['free']['entryCutMotion']['motionMmRad'][1]),.01)
        a=copy.deepcopy(REQUEST);a['steelLaw']['densityKgM3']*=2;heavy=solve_carrier_comparison(a)
        self.assertLess(abs(heavy['knownRhsAndPlateMassKg']-2*self.result['knownRhsAndPlateMassKg']),1e-8)
        self.assertNotEqual(heavy['cases']['free']['entryCutMotion']['motionMmRad'],self.result['cases']['free']['entryCutMotion']['motionMmRad'])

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
