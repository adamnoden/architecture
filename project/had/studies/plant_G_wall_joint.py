"""Conditional G component comparison using the existing frame/contact solver.

Rigid plate and rear-receiver references are explicit. No wall strength, thread
grip, head fixity, plate/weld resistance or installed acceptance is supplied.
"""
import json, math, sys
from tube_route_condensation import FrameModel, cross, sub, add, finite
from inlet_plant_supports import global_wrench


def at(model, node, point, force, moment=(0., 0., 0.)):
    arm = cross([v / 1000 for v in sub(point, model.nodes[node])], force)
    model.load(node, [v / 1000 for v in force] + add(moment, arm))


def rod_reference(length, material, section, mass):
    m = FrameModel()
    m.node('rear', [0., 0., 0.]);m.node('tip', [0., length, 0.])
    for axis in range(6):m.fixed['rear', axis] = 0.
    m.member('rod', 'rear', 'tip', section, material)
    stiffness = []
    for axis in [0, 1, 2]:
        m.loads = {};f = [0.] * 6;f[axis] = .001;m.load('tip', f)
        u = m.solve()['displacements']['tip'][axis]
        if not math.isfinite(u) or u <= 0:raise ValueError('Positive finite rod reference compliance required')
        stiffness.append(1. / u)
    # Same consistent straight-member gravity as the carrier solver. Recover
    # the free-tip offset, then condense it with its actual rod compliance.
    m.loads = {};fz = -mass * 9.81
    moment = cross([0., 1., 0.], [0., 0., fz / length])
    for node, sign in [('rear', 1.), ('tip', -1.)]:
        m.load(node, [0., 0., fz / 2000] + [sign * v * length**2 / 12000 for v in moment])
    gravity = m.solve()['displacements']['tip']
    return stiffness, [stiffness[i] * gravity[i] for i in range(3)]


def joint_rod_reference(g, p):
    E, nu, As, d = p['elasticModulusMpa'], p['poissonRatio'], p['boltStressAreaMm2'], p['authoredFlexureDiameterMm']
    if not finite([E, nu, As, d]) or min(E, As, d) <= 0 or not 0 < nu < .5:raise ValueError('Finite authored metal reference required')
    I = math.pi * d**4 / 64
    section = {'A': As, 'Iy': I, 'Iz': I, 'J': 2 * I}
    material = {'elasticModulusMPa': E, 'poissonRatio': nu, 'flexuralFactor': 1., 'torsionFactor': 1., 'shearAreaFactor': .5}
    L = g['frontThreadPlaneYMm'] - g['rearHeadBearingYMm']
    if L <= 0:raise ValueError('Positive actual through-bolt grip reference required')
    area = math.pi * p['boltDiameterMm']**2 / 4
    beam_mass = L * area * p['boltDensityKgM3'] / 1e9
    k, gravity_tip = rod_reference(L, material, section, beam_mass)
    return {'I': I, 'As': As, 'd': d, 'L': L, 'beam_mass': beam_mass, 'k': k, 'gravity_tip': gravity_tip}


def install_joint_reference(m, front, rear, g, normal, reference):
    k = reference['k']
    gravity_tip = reference['gravity_tip']
    beam_mass = reference['beam_mass']
    for i, bolt in enumerate(g['bolts']):
        point = bolt['frontTransferPointMm']
        for axis in [0, 1, 2]:
            direction = [float(axis == j) for j in range(3)]
            m.spring(f'bolt/{i}/{axis}', front, rear, point, direction, k[axis] / 1000,
                     mode='tension' if axis == 1 else 'bilateral')
        # Condensed free-tip rod gravity and its complementary rear wrench
        # preserve the actual rod-weight force and centroid first moment.
        at(m, front, point, gravity_tip)
        force = [0., 0., -beam_mass * 9.81]
        mid = [point[0], (g['frontThreadPlaneYMm'] + g['rearHeadBearingYMm']) / 2, point[2]]
        at(m, rear, mid, force)
        at(m, rear, point, [-v for v in gravity_tip])
    if normal:
        for i, contact in enumerate(g['contactPoints']):
            m.spring(f'wall-contact/{i}', front, rear, contact['pointMm'], [0., 1., 0.],
                     normal * contact['areaMm2'] / 1000, mode='compression')


def recover_joint_reference(r, g, p, reference):
    I = reference['I']
    As = reference['As']
    d = reference['d']
    L = reference['L']
    beam_mass = reference['beam_mass']
    gravity_tip = reference['gravity_tip']
    rods = []
    for i in range(len(g['bolts'])):
        springs = {int(v['id'].split('/')[-1]): v for v in r['springs'] if v['id'].startswith(f'bolt/{i}/')}
        # Gravity free-tip offset is external to the zero-rest shear
        # spring; subtract it to recover the actual front force on a rod.
        f = [springs[axis]['forceKN'] * 1000 - gravity_tip[axis] for axis in range(3)]
        tension = max(0., f[1]);V = math.hypot(f[0], f[2])
        root_moment_bound = V * L + beam_mass * 9.81 * L / 2
        axial = tension / As;bending = root_moment_bound * d / (2 * I)
        shear = 4 * (V + beam_mass * 9.81) / (3 * math.pi * d**2 / 4)
        stress = math.hypot(axial + bending, math.sqrt(3) * shear)
        rods.append({'id': i, 'frontForceOnRodN': f, 'tensionN': tension,
                     'rootMomentUpperBoundNmm': root_moment_bound, 'hybridElasticStressReferenceMpa': stress,
                     'hybridOverMaterialProofReference': stress / p['boltProofReferenceMpa'],
                     'materialProofReferenceIsNotDesignResistance': True})
    contact = [{'id': v['id'], 'active': v['active'], 'forceN': -v['forceKN'] * 1000,
                'sampledPressureMpa': -v['forceKN'] * 1000 / g['contactPoints'][int(v['id'].split('/')[-1])]['areaMm2']}
               for v in r['springs'] if v['id'].startswith('wall-contact/')]
    return {'rods': rods, 'normalContactSamples': contact}


def compare_G_wall_joint(q):
    if set(q) != {'schema', 'choice', 'geometry', 'materials', 'cases', 'source'} or q['schema'] != 'had-G-wall-joint-request/1':
        raise ValueError('Explicit G wall-joint component request required')
    c, g, p = q['choice'], q['geometry'], q['materials']
    normal = c['normalFoundationNmm3']
    if not finite([normal]) or normal < 0:raise ValueError('Nonnegative explicit reference normal foundation required')
    rod_data = joint_rod_reference(g, p)
    I = rod_data['I']
    As = rod_data['As']
    d = rod_data['d']
    L = rod_data['L']
    beam_mass = rod_data['beam_mass']
    k = rod_data['k']
    gravity_tip = rod_data['gravity_tip']
    centre, rear = g['frontReferenceMm'], g['rearReferenceMm']
    stock = []
    for bolt in g['bolts']:
        for body in bolt['stock']:
            stock.append(body)
    results = []
    for case in q['cases']:
        m = FrameModel();m.node('front', centre);m.node('rear', rear)
        for axis in range(6):m.fixed['rear', axis] = 0.
        install_joint_reference(m, 'front', 'rear', g, normal, rod_data)
        # The source carrier cut includes the original opposed G plate. Remove
        # its rear-plate gravity from the front load and apply it at its own
        # actual point once; do not pass it through the bolts a second time.
        action = [-v for v in case['receiverOnCarrierWrenchN_Nm']]
        reference = case['referencePointMm']
        at(m, 'front', reference, action[:3], action[3:])
        for plate in g['sourceRearPlates']:
            force = [0., 0., -plate['kg'] * 9.81]
            at(m, 'front', plate['pointMm'], [-v for v in force])
            at(m, 'rear', plate['pointMm'], force)
        for body in stock:
            at(m, body['receiver'], body['pointMm'], [0., 0., -body['kg'] * 9.81])
        try:
            r = m.solve()
        except ValueError as e:
            results.append({'id': case['id'], 'state': 'unsupported-contact-state', 'reason': str(e),
                            'sourceWrench': case, 'accepted': False})
            continue
        closure = add(global_wrench(m, m.loads), global_wrench(m, r['supportWrenches']))
        free = r['maximumFreeResidualKNOrKNmm'] * 1000
        if not finite(closure + [free]) or max(map(abs, closure)) > 1e-7 or free > 1e-7:
            raise ValueError('G wall-joint component fails its whole-wrench/free-node boundary')
        joint = recover_joint_reference(r, g, p, rod_data)
        results.append({'id': case['id'], 'state': 'computed-conditional-component', 'sourceWrench': case,
                        'frontMotionMmRad': r['displacements']['front'], 'rearReceiverReactionKN_KNmm': r['supportWrenches']['rear'],
                        **joint, 'closureN_Nm': closure,
                        'maximumFreeResidualNOrNmm': free, 'accepted': False})
    return {'schema': 'had-G-wall-joint-result/1', 'source': q['source'], 'geometry': g,
            'materials': p, 'choice': c, 'rodTranslationStiffnessNmm': k, 'rodGravityFreeTipEquivalentN': gravity_tip,
            'componentAdditionalStockKg': len(g['bolts']) * beam_mass + math.fsum(v['kg'] for v in stock),
            'cases': results, 'scope': 'Conditional rigid-plate, fixed-rear-reference component. Bolts have finite cantilever-reference bending and tension-only axial laws; wall contact is compression-only at four quadrature points with an explicit unqualified foundation law. No shaft bearing or preload friction is credited. The carrier source cut is an actual simultaneous loaded witness, not independent component maxima.',
            'qualifications': {'rigidPlateReferenceQualified': False, 'rearReceiverFixityQualified': False,
                               'normalFoundationQualified': False, 'masonryCapacityAccepted': False,
                               'boltHeadFixityQualified': False, 'threadAndWeldCapacityAccepted': False,
                               'pipeGripAccepted': False, 'installedAcceptance': False}}


if __name__ == '__main__':
    try:
        json.dump(compare_G_wall_joint(json.load(sys.stdin)), sys.stdout, allow_nan=False);sys.stdout.write('\n')
    except (ValueError, KeyError, TypeError) as e:
        print(str(e), file=sys.stderr);sys.exit(1)
