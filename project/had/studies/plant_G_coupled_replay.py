"""Twelve loaded reference-state replays with the finite G joint coupled.

The existing frame/contact solver and copper recovery remain the mechanics.
No independent-temperature box bound is transferred through unilateral contact.
"""
import json
import math
import sys
import hashlib
from pathlib import Path
from tube_route_condensation import FrameModel, add, sub, cross, dot, finite, factor
from inlet_plant_supports import global_wrench
from plant_carrier_comparison import build_carrier_reference, recover_carrier_pipe_motion
from plant_G_wall_joint import at, joint_rod_reference, install_joint_reference, recover_joint_reference


FRONT = 'G-wall-front'
REAR = 'G-wall-rear'


def body_gravity_wrench(body):
    force = [0., 0., -body['kg']*9.81]
    return force + cross([v/1000 for v in body['pointMm']], force)


def compare_rigid_state(actual, expected, errors):
    if actual['state'] != 'computed-rigid-control':raise ValueError('Rigid control did not compute')
    for name, motion in expected['retainedMotionsMmRad'].items():
        for axis, value in enumerate(motion):
            key = 'translationMm' if axis < 3 else 'rotationRad'
            errors[key] = max(errors[key], abs(value-actual['retainedMotionsMmRad'][name][axis]))
    if len(actual['pipeOnCarrierSelectedForcesN']) != len(expected['pipeOnCarrierSelectedForcesN']):raise ValueError('Rigid guide-force dimension changed')
    errors['forceN'] = max(errors['forceN'], *(abs(a-b) for a, b in zip(actual['pipeOnCarrierSelectedForcesN'], expected['pipeOnCarrierSelectedForcesN'])))
    for frame, anchors in expected['anchorCoreReferenceWrenchesN_Nm'].items():
        for name, wrench in anchors.items():
            current = actual['anchorCoreReferenceWrenchesN_Nm'][frame][name]
            if list(current['referencePointMm']) != list(wrench['referencePointMm']):raise ValueError('Rigid receiver reference moved')
            for axis, value in enumerate(wrench['wrenchN_Nm']):
                key = 'forceN' if axis < 3 else 'momentNm'
                errors[key] = max(errors[key], abs(value-current['wrenchN_Nm'][axis]))
    if set(actual['terminalSupportWrenchesKN_KNmm']) != set(expected['terminalSupportWrenchesKN_KNmm']):raise ValueError('Rigid terminal laws changed')
    for name, wrench in expected['terminalSupportWrenchesKN_KNmm'].items():
        for axis, value in enumerate(wrench):
            key = 'forceN' if axis < 3 else 'momentNm'
            errors[key] = max(errors[key], abs(value-actual['terminalSupportWrenchesKN_KNmm'][name][axis])*(1000 if axis < 3 else 1))
    errors['boreMarginMm'] = max(errors['boreMarginMm'], abs(actual['fixedBoreMarginMm']-expected['fixedBoreMarginMm']))
    errors['continuousBoundMm'] = max(errors['continuousBoundMm'], abs(actual['continuousTranslationUpperBoundMm']-expected['continuousTranslationUpperBoundMm']))
    if any(value > (1e-9 if key == 'rotationRad' else 1e-7) for key, value in errors.items()):raise ValueError('Rigid G zero-added-mass control no longer reproduces the native v2 reference: '+str(errors))


def condensed_carriers(frames, guide_dofs):
    """Work-conjugate loads are N/Nmm; translations mm, rotations rad."""
    dofs = list(guide_dofs) + [(FRONT, axis) for axis in range(6)]
    C = [[0.] * len(dofs) for _ in dofs]
    gravity = [0.] * len(dofs)
    for frame in frames:
        frame.coupled_indices = [dofs.index((FRONT if n == 'wallG' else n, axis)) for n, axis in frame.contacts]
        block = frame.compliance()
        movement = frame.projected(frame.solve(gravity=1.))
        for i, at_i in enumerate(frame.coupled_indices):
            gravity[at_i] = movement[i]
            for j, at_j in enumerate(frame.coupled_indices):C[at_i][at_j] = block[i][j]
    if max(abs(C[i][j]-C[j][i]) for i in range(len(C)) for j in range(len(C))) > 1e-8:
        raise ValueError('Coupled retained carrier flexibility fails reciprocity')
    C = [[(C[i][j]+C[j][i])/2 for j in range(len(C))] for i in range(len(C))]
    # Match the existing frame's radian scaling before inversion/factorisation.
    # This changes coordinates, not the physical stiffness or numerical limits.
    scales = [1. if axis < 3 else .001 for _, axis in dofs]
    balanced = [[C[i][j]/scales[i]/scales[j] for j in range(len(C))] for i in range(len(C))]
    inverse = factor(balanced)
    K = list(map(list, zip(*[inverse([float(i == j) for i in range(len(C))]) for j in range(len(C))])))
    if max(abs(dot(row, [K[k][j] for k in range(len(C))])-float(i == j)) for i, row in enumerate(balanced) for j in range(len(C))) > 1e-7:
        raise ValueError('Coupled retained carrier inverse fails its boundary')
    K = [[(K[i][j]+K[j][i])/2 for j in range(len(C))] for i in range(len(C))]
    lower = [[0.] * len(C) for _ in C]
    for i in range(len(C)):
        for j in range(i+1):
            value = K[i][j]-math.fsum(lower[i][k]*lower[j][k] for k in range(j))
            if i == j:
                if value <= 0:raise ValueError('Nonpositive coupled retained carrier stiffness')
                lower[i][j] = math.sqrt(value)
            else:lower[i][j] = value/lower[j][j]
    modes = []
    for j in range(len(C)):
        column = [lower[i][j]/scales[i] for i in range(len(C))]
        length = math.hypot(*column)
        modes.append((length**2, [v/length for v in column]))
    def action(displacement, gravity_factor):
        u = [(v-gravity_factor*g)/s for v, g, s in zip(displacement, gravity, scales)]
        return [-dot(row, u)/s for row, s in zip(K, scales)]
    return dofs, gravity, modes, action


def source_states(reference, elements, excursion):
    terms = [(i, j, chord_id) for i, e in enumerate(elements) for j, chord_id in enumerate(e['chordIds'])]
    states = []
    expected_laws = ('free', 'fixedXYZ', 'fixed6')
    if set(reference['cases']) != set(expected_laws):
        raise ValueError('Complete seized reference terminal laws required')
    for law in expected_laws:
        value = reference['cases'][law]
        e = value['independentSignedChordThermal']
        if e['chordIds'] != [name for _, _, name in terms]:raise ValueError('Reference thermal chord order changed')
        candidates = [('uniform', [excursion]*len(terms), value),
                      ('collar-force', e['attainingChordTemperaturesK'], e['gravityPressurePlusAttainingWitness'])]
        candidates += [('anchor-'+w['kind'], w['attainingChordTemperaturesK'], w['gravityPressurePlusAttainingWitness']) for w in e['anchorCoreAttainingWitnesses']]
        for name, temperatures, expected in candidates:
            if len(temperatures) != len(terms) or not finite(temperatures):raise ValueError('Complete finite reference temperature state required')
            states.append({'id': law+'/'+name, 'law': law, 'temperaturesK': list(temperatures),
                           'temperature': {(i, j): value for (i, j, _), value in zip(terms, temperatures)}, 'expected': expected})
    if len(states) != 12:raise ValueError('Exactly twelve reference loaded states required')
    return states


def run_coupled_mode(request, reference, geometry, materials, choice, rigid=False):
    env = build_carrier_reference(request)
    q, frames, points, elements, guides = (env[k] for k in ['q', 'frames', 'points', 'elements', 'DOFs'])
    if request['choice']['schema'] != 'had-plant-carrier-choice/2' or list(map(list, guides)) != reference['guideDOFs']:
        raise ValueError('Same explicit seized carrier reference required')
    high = next(f for f in frames if f.name == 'high-wall-rail')
    if list(high.m.nodes['wallG']) != geometry['frontReferenceMm']:raise ValueError('Actual G face reference mismatch')
    for axis in range(6):del high.m.fixed['wallG', axis]
    high.contacts += [('wallG', axis) for axis in range(6)]
    rear = [p for p in high.plates if p['node'] == 'wallG' and p['pointMm'][1] < sum(geometry['coreMm'])/2]
    if rear != geometry['sourceRearPlates'] or len(rear) != 1:raise ValueError('Exact direct rear G plate stock required')
    for p in rear:high.plates.remove(p)
    if not rigid:high.point_gravity.append({'id': 'G/collar-annulus', 'node': 'G', 'pointMm': geometry['collar']['pointMm'], 'kg': geometry['collar']['stockKg']})
    if list(high.m.nodes['G']) != geometry['collar']['pointMm']:raise ValueError('Collar gravity must act at the actual collar, not the wall face')
    dofs, gravity, modes, action = condensed_carriers(frames, guides)
    rod_data = joint_rod_reference(geometry, materials)
    added = []
    if not rigid:
        for bolt in geometry['bolts']:
            for stock in bolt['stock']:
                if stock['receiver'] not in ['front', 'rear']:raise ValueError('Unknown wall hardware receiver')
                added.append({**stock, 'id': bolt['id']+'/'+stock['id']})
    rods = [] if rigid else [{'id': b['id']+'/rod-shank', 'pointMm': [b['xMm'], (geometry['frontThreadPlaneYMm']+geometry['rearHeadBearingYMm'])/2, b['zMm']], 'kg': rod_data['beam_mass'], 'receiver': 'consistent-distributed-rod'} for b in geometry['bolts']]
    direct = [{**p, 'id': 'source/rear-G-plate/'+str(i), 'receiver': 'direct-wall'} for i, p in enumerate(rear)]
    bodies = direct + added + rods
    if len({b['id'] for b in bodies+high.point_gravity}) != len(bodies+high.point_gravity):raise ValueError('Duplicate known stock application')
    expected_joint_gravity = [math.fsum(body_gravity_wrench(b)[axis] for b in bodies) for axis in range(6)]
    states = source_states(reference, elements, q['temperatureExcursionK'])
    results = [];control_errors = {key: 0. for key in ['translationMm', 'rotationRad', 'forceN', 'momentNm', 'boreMarginMm', 'continuousBoundMm']}
    for state in states:
        model = FrameModel()
        for name, point in points.items():model.node(name, point)
        model.node(FRONT, geometry['frontReferenceMm']);model.node(REAR, geometry['rearReferenceMm'])
        for axis in range(6):model.fixed[REAR, axis] = 0.
        if rigid:
            for axis in range(6):model.fixed[FRONT, axis] = 0.
        if state['law'] != 'free':
            for name in q['terminals']:
                for axis in (range(3) if state['law'] == 'fixedXYZ' else range(6)):model.fixed[name, axis] = 0.
        for e in elements:model.members.append((e['id'], e['a'], e['b'], [[v/1000 for v in row] for row in e['stiffnessN_Nmm']]))
        for i, (stiffness, mode) in enumerate(modes):
            terms = {}
            for (name, axis), value in zip(dofs, mode):terms.setdefault(name, [0.]*6)[axis] = value
            model.springs.append({'id': 'carrier-mode/'+str(i), 'terms': list(terms.items()), 'stiffness': stiffness/1000, 'mode': 'bilateral', 'gap': 0.})
        model.load('valve', [0., 0., -q['valve']['knownKg']*9.81/1000, 0., 0., 0.])
        equivalent = {}
        for i, e in enumerate(elements):
            f = [g+p for g, p in zip(e['gravityEquivalentN_Nmm'], e['pressureEquivalentN_Nmm'])]
            for j, influence in enumerate(e['thermalEquivalentPerChordPerKelvinN_Nmm']):
                t = state['temperature'].get((i, j), 0.)
                f = [v+t*a for v, a in zip(f, influence)]
            equivalent[e['id']] = f
            model.load(e['a'], [v/1000 for v in f[:6]]);model.load(e['b'], [v/1000 for v in f[6:]])
        pipe_external = global_wrench(model, model.loads)
        if not rigid:install_joint_reference(model, FRONT, REAR, geometry, choice['normalFoundationNmm3'], rod_data)
        for plate in rear:at(model, REAR, plate['pointMm'], [0., 0., -plate['kg']*9.81])
        for body in added:at(model, FRONT if body['receiver'] == 'front' else REAR, body['pointMm'], [0., 0., -body['kg']*9.81])
        physical_external = global_wrench(model, model.loads)
        joint_gravity = sub(physical_external, pipe_external)
        joint_gravity_residual = sub(joint_gravity, expected_joint_gravity)
        if not finite(joint_gravity_residual) or max(map(abs, joint_gravity_residual)) > 1e-7:raise ValueError('Known direct plate/hardware/rod gravity loses its actual source centroid or is duplicated')
        offset = action([0.]*len(dofs), 1.)
        for (name, axis), force in zip(dofs, offset):
            row = [0.]*6;row[axis] = force/1000;model.load(name, row)
        try:raw = model.solve()
        except ValueError as error:
            results.append({'id': state['id'], 'state': 'unsupported-contact-state', 'reason': str(error), 'accepted': False})
            continue
        u = [raw['displacements'][name][axis] for name, axis in dofs]
        force = action(u, 1.)
        pipe_force = {}
        for (name, axis), value in zip(guides, force[:len(guides)]):pipe_force.setdefault(name, [0.]*6)[axis] = value/1000
        terminals = {name: value for name, value in raw['supportWrenches'].items() if name in q['terminals']}
        pipe_closure = add(add(pipe_external, global_wrench(model, terminals)), global_wrench(model, pipe_force))
        anchor_wrench = [0.]*6;carrier_gravity = [0.]*6;compatibility_mm = 0.;compatibility_rad = 0.;core = {};interface_residual = [0.]*6
        for frame in frames:
            load = [-force[i] for i in frame.coupled_indices]
            if frame.name == 'high-wall-rail':
                # Standard kinematic recovery at the already SOLVED retained
                # face pose. This avoids subtracting large opposing face loads
                # in a second free-face solve; no global DOF is constrained.
                for axis in range(6):frame.m.fixed['wallG', axis] = raw['displacements'][FRONT][axis]
                load = [0. if name == 'wallG' else value for (name, _), value in zip(frame.contacts, load)]
            recovered = frame.solve(gravity=1., contact_force=load)
            for (_, axis), value, at_i in zip(frame.contacts, frame.projected(recovered), frame.coupled_indices):
                error = abs(value-u[at_i])
                if axis < 3:compatibility_mm = max(compatibility_mm, error)
                else:compatibility_rad = max(compatibility_rad, error)
            core[frame.name] = frame.core_wrenches(recovered)
            fixed_receivers = recovered['supportWrenches']
            if frame.name == 'high-wall-rail':
                w = fixed_receivers['wallG']
                interface_residual = [w[axis]*1000+force[len(guides)+axis] if axis < 3 else w[axis]+force[len(guides)+axis]/1000 for axis in range(6)]
                fixed_receivers = {name: w for name, w in fixed_receivers.items() if name != 'wallG'}
            anchor_wrench = add(anchor_wrench, global_wrench(frame.m, fixed_receivers))
            frame.loads(gravity=1.);carrier_gravity = add(carrier_gravity, global_wrench(frame.m, frame.m.loads))
        full = add(add(add(physical_external, global_wrench(model, raw['supportWrenches'])), anchor_wrench), carrier_gravity)
        free = raw['maximumFreeResidualKNOrKNmm']*1000
        if not finite(pipe_closure+full+interface_residual+[free, compatibility_mm, compatibility_rad]) or max(map(abs, pipe_closure+full+interface_residual)) > 1e-7 or free > 1e-7 or compatibility_mm > 1e-7 or compatibility_rad > 1e-9:
            raise ValueError('Coupled G replay fails unchanged closure/free-node/compatibility boundaries: '+str({'pipe': pipe_closure, 'full': full, 'free': free, 'mm': compatibility_mm, 'rad': compatibility_rad}))
        # Both the direct wall plate and rear joint law act at their real nodes.
        # Shift each actual reaction to the same core only for reporting/control.
        core_point = [geometry['frontReferenceMm'][0], sum(geometry['coreMm'])/2, geometry['frontReferenceMm'][2]]
        reference_model = FrameModel();reference_model.node('core', core_point)
        for name in [FRONT, REAR]:
            if name in raw['supportWrenches']:
                w = raw['supportWrenches'][name]
                at(reference_model, 'core', model.nodes[name], [v*1000 for v in w[:3]], w[3:])
        w = reference_model.loads['core']
        core['high-wall-rail']['wallG'] = {'referencePointMm': core_point, 'wrenchN_Nm': [v*1000 for v in w[:3]]+w[3:]}
        motion = recover_carrier_pipe_motion(q, elements, raw['displacements'], equivalent, 1., 1., state['temperature'])
        result = {'id': state['id'], 'state': 'computed-rigid-control' if rigid else 'computed-coupled-reference',
                        **motion, 'pipeOnCarrierSelectedForcesN': [-v for v in force[:len(guides)]],
                        'jointFrontMotionMmRad': raw['displacements'][FRONT], 'anchorCoreReferenceWrenchesN_Nm': core,
                        'terminalSupportWrenchesKN_KNmm': terminals, 'pipeClosureN_Nm': pipe_closure,
                        'fullPipeCarrierJointClosureN_Nm': full, 'maximumFreeResidualNOrNmm': free,
                        'carrierCompatibilityMm': compatibility_mm, 'jointRotationCompatibilityRad': compatibility_rad,
                        'jointInterfaceResidualN_Nm': interface_residual,
                        'jointStockGravityWrenchN_Nm': joint_gravity, 'jointStockGravityResidualN_Nm': joint_gravity_residual,
                        'joint': None if rigid else recover_joint_reference(raw, geometry, materials, rod_data),
                        'temperaturesK': state['temperaturesK'], 'accepted': False}
        if rigid:compare_rigid_state(result, state['expected'], control_errors)
        results.append(result)
    return {'mode': 'rigid-G-zero-added-mass-control' if rigid else 'finite-G-joint-coupled',
            'guideDOFs': guides, 'retainedJointDOFs': dofs[len(guides):],
            'directWallPlateStock': rear, 'addedWallStock': added, 'collarPointGravity': high.point_gravity,
            'knownPointOrDistributedStockApplications': bodies, 'expectedJointStockGravityWrenchN_Nm': expected_joint_gravity,
            'stockQuantityLaw': 'Same authored gross-source quantity references; no shop-cut or measured mass acceptance.',
            'addedMassAppliedKg': math.fsum(b['kg'] for b in added+rods+high.point_gravity),
            'rodStockKg': 0. if rigid else len(geometry['bolts'])*rod_data['beam_mass'],
            'rigidReferenceMaximumErrors': control_errors if rigid else None, 'cases': results}


def handoff_payload(raw, expected_wire_sha, expected_manifest_sha):
    # The calling compiler checks its exact method inventory and constructs
    # every physical field from the current admitted input. These arguments
    # are transport checks, not credentials or a public standalone admission.
    if hashlib.sha256(raw).hexdigest() != expected_wire_sha:
        raise ValueError('Stale coupled source handoff bytes')
    payload = json.loads(raw)
    if set(payload) != {'schema', 'referenceRequest', 'referenceResult', 'geometry', 'materials', 'wallJoint', 'source'} or payload['schema'] != 'had-G-coupled-replay-request/2':
        raise ValueError('Complete source-bound G coupled replay request required')
    request, reference = payload['referenceRequest'], payload['referenceResult']
    if request['source'] != reference['source'] or request['choice'] != reference['choice']:
        raise ValueError('Stale rigid carrier reference input/result')
    methods = request['source']['methodFingerprints']
    # File names and hexadecimal hashes are ASCII. This stable byte encoding
    # matches the compiler's canonical JSON for this particular string map.
    manifest = json.dumps(methods, sort_keys=True, separators=(',', ':')).encode()
    if not methods or hashlib.sha256(manifest).hexdigest() != expected_manifest_sha:
        raise ValueError('Missing or changed exact coupled reference method inventory')
    root = Path(__file__).resolve().parents[3]
    for name, digest in methods.items():
        path = (root/name).resolve()
        if root not in path.parents or not path.is_file() or hashlib.sha256(path.read_bytes()).hexdigest() != digest:
            raise ValueError('Stale coupled reference method: '+name)
    current = Path(__file__).resolve()
    if methods.get(current.relative_to(root).as_posix()) != payload['source']['couplingMethodSHA256']:
        raise ValueError('Stale coupled replay method')
    if request['source']['mechanicsInputDigest'] != payload['source']['referenceInputDigest']:
        raise ValueError('Stale coupled replay reference input digest')
    return payload


def solve_coupled_replays(payload):
    # Numerical kernel only; public source choices must first pass through
    # the compiler and native handoff. Test-only perturbations use this seam.
    request, reference = payload['referenceRequest'], payload['referenceResult']
    args = [request, reference, payload['geometry'], payload['materials'], payload['wallJoint']]
    control = run_coupled_mode(*args, rigid=True)
    if any(case['state'] != 'computed-rigid-control' for case in control['cases']):
        raise ValueError('Not all rigid reference controls computed')
    coupled = run_coupled_mode(*args)
    computed = sum(case['state'] == 'computed-coupled-reference' for case in coupled['cases'])
    expected_fields = ['retainedMotionsMmRad', 'pipeOnCarrierSelectedForcesN', 'anchorCoreReferenceWrenchesN_Nm', 'terminalSupportWrenchesKN_KNmm', 'fixedBoreMarginMm', 'continuousTranslationUpperBoundMm']
    env = build_carrier_reference(request)
    states = source_states(reference, env['elements'], env['q']['temperatureExcursionK'])
    provenance = [{'id': s['id'], 'temperaturesK': s['temperaturesK'], 'expectedRigidState': {key: s['expected'][key] for key in expected_fields}} for s in states]
    return {'schema': 'had-G-coupled-replay-result/1', 'source': payload['source'], 'referenceRequest': request,
            'referenceLoadedStates': provenance, 'jointGeometry': payload['geometry'], 'materials': payload['materials'], 'wallJointChoice': payload['wallJoint'],
            'rigidControl': control, 'coupled': coupled,
            'computedSampleCount': computed, 'allTwelveSamplesComputed': computed == 12,
            'independentTemperatureBoxBoundComputed': False, 'linearReferenceBoundsInherited': False,
            'scope': 'Twelve actual loaded reference temperature-state replays only; finite unilateral receiver law and known reference stock gravity are coupled through the existing frame solver. No all-temperature, actual hardware, pipe grip, capacity, operating or installed acceptance.',
            'knownReferenceStockGravityCoupled': True, 'referenceJointMovementCoupled': True,
            'qualifications': {'actualRearReceiverQualified': False, 'actualPlateAndHeadFixityQualified': False,
                               'normalFoundationQualified': False, 'actualFastenerCapacityAccepted': False,
                               'toeAndCollarConstructionQualified': False, 'actualPipeGripQualified': False,
                               'allTemperatureOperatingEnvelopeAccepted': False, 'installedAcceptance': False},
            'installedAcceptance': False}


if __name__ == '__main__':
    try:
        if len(sys.argv) != 3:
            raise ValueError('G coupled replay requires the bound compiler handoff')
        payload = handoff_payload(sys.stdin.buffer.read(), *sys.argv[1:])
        json.dump(solve_coupled_replays(payload), sys.stdout, allow_nan=False)
        sys.stdout.write('\n')
    except (ValueError, KeyError, TypeError, AttributeError) as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
