"""Prospective finite Plant carriers, using the existing frame assembler/solver.

No native house load, actual anchor, installed joint or port law is accepted.
The three-guide source request remains the separately rejected control.
"""
import math, json, copy, sys
from tube_route_condensation import FrameModel, sub, add, cross, dot, finite, factor
from tube_route_motion import recover_tube_route_motion
from inlet_plant_supports import make_graph, global_wrench

def additional_guides(q, reference, choice):

    def point(path_id, axis, station):
        path = next((p for p in q['paths'] if p['id'] == path_id))
        found = []
        for a, b in zip(path['pointsMm'], path['pointsMm'][1:]):
            d = b[axis] - a[axis]
            if abs(d) < 1e-10:
                if abs(station - a[axis]) < 1e-09:
                    raise ValueError('Ambiguous straight guide station')
                continue
            t = (station - a[axis]) / d
            if -1e-10 <= t <= 1 + 1e-10:
                if any((abs(b[k] - a[k]) > 1e-08 for k in range(3) if k != axis)):
                    raise ValueError('Carrier guides require actual straight-axis stations')
                p = [x + t * (y - x) for x, y in zip(a, b)]
                if not any((math.dist(p, x) < 1e-07 for x in found)):
                    found.append(p)
        if len(found) != 1:
            raise ValueError('Guide is not on one actual straight route')
        return found[0]
    tree = next((p for p in reference['paths'] if p['id'] == 'plant/tree-fixed'))
    if len(tree['points']) != 4 or any((abs(tree['points'][-1][k] - tree['points'][-2][k]) > 1e-08 for k in [1, 2])):
        raise ValueError('Carrier comparison requires current vertical-Y-X tree topology')
    corner = tree['corners'][-1]
    bend = corner['pointMm']
    before = tree['points'][-3]
    incoming = [v / math.dist(before, bend) for v in sub(bend, before)]
    axis = max(range(3), key=lambda i: abs(incoming[i]))
    if axis != 1:
        raise ValueError('Outer tree bend must have actual Y-axis incoming leg')
    edge = corner['boxMm'][axis] + (corner['boxMm'][axis + 3] if incoming[axis] < 0 else 0.0)
    reach = abs(bend[axis] - edge)
    distance = math.ceil((reach + choice['dimensionsMm']['collarAxialWidth'] / 2 + 2 * reference['settingsEachMm'] + choice['clearanceTargetMm']) / 5) * 5
    C = add(bend, [-distance * v for v in incoming])
    tip = tree['points'][-1]
    prev = tree['points'][-2]
    T = add(tip, [v / math.dist(prev, tip) * choice['treeTipOffsetMm'] for v in sub(prev, tip)])
    positions = {'I': point('plant/upstream', 0, choice['sourceGuideXMm']), 'S': point('plant/store-fixed', 0, choice['upperStoreGuideXMm']), 'L': point('plant/store-removable-drop', 2, choice['lowerStoreGuideZMm']), 'C': C, 'T': T}
    guide_axes = {'I': [1, 2], 'S': [1, 2], 'L': [0, 1], 'C': [i for i in range(3) if i != axis], 'T': [1, 2]}
    rows = [{'id': n, 'pointMm': p, 'axes': guide_axes[n], 'receiverPointMm': [p[0], p[1], reference['sections']['firstFloorRC']['bottom']]} for n, p in positions.items()]
    fixed = next((s['pointMm'] for s in q['supports'] if s['id'] == 'F'))
    for r in rows:
        if r['id'] == 'I':
            r['receiverPointMm'] = [fixed[0], sum(reference['wall']['structuralCore']) / 2, fixed[2]]
        if r['id'] == 'L':
            r['receiverPointMm'] = [r['pointMm'][0] - choice['dimensionsMm']['lowerPostOffsetX'], r['pointMm'][1] - choice['dimensionsMm']['lowerPostOffsetY'], reference['sections']['firstFloorRC']['bottom']]
    return rows

def recover_carrier_pipe_motion(q, elements, displacements, equivalent, gravity, pressure, temperature):
    motions = {}
    for ei, e in enumerate(elements):
        disp = displacements[e['a']] + displacements[e['b']]
        motions[e['id']] = recover_tube_route_motion(e, disp, equivalent[e['id']], gravity, pressure, [0.0 if temperature is None else temperature.get((ei, j), 0.0) for j in range(len(e['chordIds']))], [{'id': q['entryWallCut']['id'], 'pointMm': q['entryWallCut']['pointMm']}])
    cut = next((v['requestedCuts'][q['entryWallCut']['id']] for v in motions.values() if q['entryWallCut']['id'] in v['requestedCuts']))
    radial = math.hypot(*cut['motionMmRad'][1:3])
    return {'continuousTranslationUpperBoundMm': max((m['continuousTranslationUpperBoundMm'] for m in motions.values())), 'observedVertexMaximumMm': max((m['maximumVertexTranslationMm'] for m in motions.values())), 'retainedMotionsMmRad': displacements, 'entryCutMotion': cut, 'fixedBoreMarginMm': q['entryWallCut']['radialPositionReserveMm'] - radial}


def build_carrier_reference(payload):
    required = {'schema', 'source', 'pipeRequest', 'reference', 'choice', 'steelLaw'}
    if set(payload) != required or payload['schema'] != 'had-plant-carrier-request/1':
        raise ValueError('Explicit versioned finite carrier request required')
    c = payload['choice']
    fields = {'schema', 'sourceGuideXMm', 'upperStoreGuideXMm', 'lowerStoreGuideZMm', 'treeTipOffsetMm', 'lowerPostReleaseZMm', 'clearanceTargetMm', 'sectionsMm', 'dimensionsMm', 'hangerLaw'}
    seized = c.get('schema') == 'had-plant-carrier-choice/2'
    if seized:
        fields.add('referenceGuideLaw')
    scalars = [v for k, v in c.items() if k not in ['schema', 'sectionsMm', 'dimensionsMm', 'hangerLaw', 'referenceGuideLaw']]
    if set(c) != fields or (c.get('referenceGuideLaw') != 'G-Z-seized' if seized else c.get('schema') != 'had-plant-carrier-choice/1') or not finite(scalars) or min(scalars) <= 0:
        raise ValueError('Positive explicit carrier geometry choice required')
    if c['hangerLaw'] not in ['braced-rhs', 'unbraced-axial-rods']:
        raise ValueError('Unsupported carrier hanger law')
    if c['hangerLaw'] == 'unbraced-axial-rods':
        raise ValueError('Unbraced axial rods cannot supply the requested lateral guides; no rod-bending or pendulum stiffness is credited')
    required_dims = {'collarAxialWidth', 'collarLoadOffset', 'wallPlate', 'hangerPlate', 'lowerHeadPlate', 'plateThickness', 'lowerJointPlate', 'lowerPostOffsetX', 'lowerPostOffsetY', 'lowerBraceOffsetX', 'lowerBraceOffsetY', 'hangerHalfSpread', 'hangerKneeRise', 'railKneeOffset', 'railBraceRise', 'backingToolSize', 'backingToolStandOff', 'lowerReleaseToolSize'}
    if set(c['sectionsMm']) != {'post', 'brace'} or any((len(v) != 2 or not finite(v) or v[1] <= 0 or (v[0] <= 2 * v[1]) for v in c['sectionsMm'].values())) or set(c['dimensionsMm']) != required_dims or (not finite(c['dimensionsMm'].values())) or (min(c['dimensionsMm'].values()) <= 0):
        raise ValueError('Explicit positive finite RHS and carrier dimensions required')
    dims = c['dimensionsMm']
    sizes = c['sectionsMm']
    steel = payload['steelLaw']
    if set(steel) != {'elasticModulusMpa', 'poissonRatio', 'shearAreaFactor', 'densityKgM3', 'scope'} or not finite([steel['elasticModulusMpa'], steel['poissonRatio'], steel['densityKgM3'], steel['shearAreaFactor']]) or steel['elasticModulusMpa'] <= 0 or (not 0 < steel['poissonRatio'] < 0.5) or (steel['densityKgM3'] <= 0 or not 0 < steel['shearAreaFactor'] <= 1):
        raise ValueError('Explicit finite carrier steel law required')
    if any((abs(v) > 0 for row in payload['pipeRequest']['terminalMovementsMmRad'].values() for v in row)):
        raise ValueError('Finite carrier comparison currently requires explicit zero reference terminal movements')
    if dims['collarAxialWidth'] < sizes['post'][0] or dims['hangerKneeRise'] <= dims['collarLoadOffset']:
        raise ValueError('Collar/knee dimensions cannot contain the proposed RHS toe')
    source = payload['reference']
    q = copy.deepcopy(payload['pipeRequest'])
    if seized:
        guides = [s for s in q['supports'] if s['id'] == 'G']
        if len(guides) != 1 or guides[0]['axes'] != [0, 1]:
            raise ValueError('G-Z seizure comparison requires the source G guide to slide in Z with X/Y restrained')
        # A seized collar couples the same pipe/carrier G node in Z as well.
        # It does not fix G to space, change steel stock or add a rigid anchor.
        guides[0]['axes'] = [0, 1, 2]
    choice = payload['choice']
    additional = additional_guides(q, source, choice)
    q['supports'] += additional
    soffit = source['sections']['firstFloorRC']['bottom']
    core_s, core_n = source['wall']['structuralCore']
    F = next((s['pointMm'] for s in q['supports'] if s['id'] == 'F'))
    G = next((s['pointMm'] for s in q['supports'] if s['id'] == 'G'))
    Ipoint = next((s['pointMm'] for s in q['supports'] if s['id'] == 'I'))
    if math.dist(F[:2], G[:2]) > 1e-08 or F[1] != Ipoint[1] or G[2] - F[2] <= dims['railBraceRise'] or (Ipoint[2] >= F[2]) or (not choice['lowerStoreGuideZMm'] < choice['lowerPostReleaseZMm'] < soffit - dims['hangerKneeRise']):
        raise ValueError('Carrier rail/release topology is outside its declared domain')
    if source['sections']['firstFloorRC']['top'] <= soffit:
        raise ValueError('Positive source RC floor reference required')
    if soffit <= max((s['pointMm'][2] + dims['hangerKneeRise'] for s in q['supports'] if s['id'] in ['S', 'C', 'T'])) + choice['clearanceTargetMm']:
        raise ValueError('Actual reference floor soffit cannot receive the proposed upper hanger geometry')
    wall_y = source['roomPlanMm'][1]
    valve_y = source['referenceValve']['bodyMm'][1]
    lo = wall_y + sizes['post'][0] / 2 + 2 * source['settingsEachMm'] + choice['clearanceTargetMm']
    hi = valve_y - sizes['post'][0] / 2 - 2 * source['settingsEachMm'] - choice['clearanceTargetMm']
    if lo > hi:
        raise ValueError('No declared wall rail fits between actual finish and valve envelope')
    post_y = round((lo + hi) / 2)
    material = {'elasticModulusMPa': payload['steelLaw']['elasticModulusMpa'], 'poissonRatio': payload['steelLaw']['poissonRatio'], 'flexuralFactor': 1.0, 'torsionFactor': 1.0, 'shearAreaFactor': steel['shearAreaFactor']}
    density = payload['steelLaw']['densityKgM3'] / 1000000000.0

    def rhs(size, wall):
        return {'A': size ** 2 - (size - 2 * wall) ** 2, 'Iy': (size ** 4 - (size - 2 * wall) ** 4) / 12, 'Iz': (size ** 4 - (size - 2 * wall) ** 4) / 12, 'J': (size - wall) ** 3 * wall}
    sections = {k: rhs(*v) for k, v in sizes.items()}

    class Carrier:

        def __init__(self, name, contacts):
            self.name = name
            self.contacts = contacts
            self.m = FrameModel()
            self.edges = []
            self.plates = []
            self.point_gravity = []
            self.maximumFreeResidualNOrNmm = 0.0
            self.maximumClosureNOrNm = 0.0

        def node(self, name, p, anchor=False):
            self.m.node(name, p)
            if anchor:
                for ax in range(6):
                    self.m.fixed[name, ax] = 0.0
            return name

        def beam(self, name, a, b, kind='post', pa=None, pb=None):
            pa, pb = (pa or self.m.nodes[a], pb or self.m.nodes[b])
            sec = sections[kind]
            self.m.member(name, a, b, sec, material, physical_start=pa, physical_end=pb)
            self.edges.append({'id': name, 'a': a, 'b': b, 'pa': pa, 'pb': pb, 'section': sec, 'size': sizes[kind][0], 'kg': math.dist(pa, pb) * sec['A'] * density})

        def plate(self, node, size=None, number=1):
            size = dims['lowerHeadPlate'] if size is None else size
            thickness = dims['plateThickness']
            point = self.m.nodes[node]
            for i in range(number):
                if node.startswith('wall'):
                    centre = [point[0], core_n + thickness / 2 if i == 0 else core_s - thickness / 2, point[2]]
                    box = [centre[0] - size / 2, centre[1] - thickness / 2, centre[2] - size / 2, size, thickness, size]
                else:
                    centre = [point[0], point[1], point[2] + (-thickness / 2 if i == 0 else thickness / 2)]
                    box = [centre[0] - size / 2, centre[1] - size / 2, centre[2] - thickness / 2, size, size, thickness]
                self.plates.append({'node': node, 'pointMm': centre, 'boxMm': box, 'size': size, 'kg': size ** 2 * thickness * density})

        def loads(self, gravity=0.0, contact_force=None):
            self.m.loads = {}

            def at(node, p, f, moment):
                arm = cross(sub(p, self.m.nodes[node]), f)
                self.m.load(node, [v / 1000 for v in f] + [(x + y) / 1000 for x, y in zip(moment, arm)])
            if gravity:
                for e in self.edges:
                    L = math.dist(e['pa'], e['pb'])
                    t = [v / L for v in sub(e['pb'], e['pa'])]
                    line = [0.0, 0.0, -e['kg'] * 9.81 * gravity / L]
                    f = [v * L / 2 for v in line]
                    mom = [v * L ** 2 / 12 for v in cross(t, line)]
                    at(e['a'], e['pa'], f, mom)
                    at(e['b'], e['pb'], f, [-v for v in mom])
                for p in self.plates:
                    at(p['node'], p['pointMm'], [0.0, 0.0, -p['kg'] * 9.81 * gravity], [0.0, 0.0, 0.0])
                for p in self.point_gravity:
                    at(p['node'], p['pointMm'], [0.0, 0.0, -p['kg'] * 9.81 * gravity], [0.0, 0.0, 0.0])
            if contact_force is not None:
                for (node, ax), force in zip(self.contacts, contact_force):
                    row = [0.0] * 6
                    row[ax] = force / 1000
                    self.m.load(node, row)

        def solve(self, gravity=0.0, contact_force=None):
            self.loads(gravity, contact_force)
            result = self.m.solve()
            residual = add(global_wrench(self.m, self.m.loads), global_wrench(self.m, result['supportWrenches']))
            free = result['maximumFreeResidualKNOrKNmm'] * 1000
            self.maximumFreeResidualNOrNmm = max(self.maximumFreeResidualNOrNmm, free)
            self.maximumClosureNOrNm = max(self.maximumClosureNOrNm, *map(abs, residual))
            if not finite(residual + [free]) or max(map(abs, residual)) > 1e-07 or free > 1e-07:
                raise ValueError('Steel carrier fails its wrench/free-equilibrium boundary')
            return result

        def projected(self, result):
            return [result['displacements'][n][ax] for n, ax in self.contacts]

        def core_wrenches(self, result):
            """Receiver-on-carrier reactions, shifted to the named core reference.

            FrameModel returns kN and kNmm. Force is converted to N; kNmm is
            already Nm. Use an arm in metres for the additional r cross F.
            These are reference-restraint actions, not qualified anchor groups.
            """
            rows = {}
            for name, w in result['supportWrenches'].items():
                point = self.m.nodes[name]
                reference = [point[0], (core_s + core_n) / 2, point[2]] if name.startswith('wall') else point
                force = [v * 1000 for v in w[:3]]
                lever = cross([v / 1000 for v in sub(point, reference)], force)
                rows[name] = {'referencePointMm': reference, 'wrenchN_Nm': force + add(w[3:], lever)}
            return rows

        def compliance(self):
            columns = []
            self.anchor_core_unit_columns = []
            for i in range(len(self.contacts)):
                force = [0.0] * len(self.contacts)
                force[i] = 1.0
                unit = self.solve(contact_force=force)
                columns.append(self.projected(unit))
                self.anchor_core_unit_columns.append(self.core_wrenches(unit))
            C = list(map(list, zip(*columns)))
            if max((abs(C[i][j] - C[j][i]) for i in range(len(C)) for j in range(len(C)))) > 1e-08:
                raise ValueError('Carrier flexibility reciprocity failed')
            return [[(C[i][j] + C[j][i]) / 2 for j in range(len(C))] for i in range(len(C))]

        def kg(self):
            return sum((e['kg'] for e in self.edges)) + sum((p['kg'] for p in self.plates))

    def contacts(ids):
        return [(s['id'], ax) for s in q['supports'] if s['id'] in ids for ax in s['axes']]
    frames = []
    c = Carrier('high-wall-rail', contacts(['F', 'G', 'I']))
    for z in [Ipoint[2], F[2], F[2] + dims['railBraceRise'], G[2]]:
        c.node('post' + str(z), [F[0], post_y, z])
    for a, b in [(Ipoint[2], F[2]), (F[2], F[2] + dims['railBraceRise']), (F[2] + dims['railBraceRise'], G[2])]:
        c.beam('post/' + str(a), 'post' + str(a), 'post' + str(b))
    for name, z in [('F', F[2]), ('G', G[2])]:
        c.node('wall' + name, [F[0], core_n, z], True)
        c.plate('wall' + name, dims['wallPlate'], 2)
        c.node(name, [F[0], F[1], z])
        c.beam('wallarm' + name, 'wall' + name, 'post' + str(z))
        c.node('arm-knee' + name, [F[0], F[1] - dims['railKneeOffset'], z])
        c.beam('clamp-arm' + name, 'post' + str(z), 'arm-knee' + name)
        c.beam('clamp-toe' + name, 'arm-knee' + name, name, pb=[F[0], F[1] - dims['collarLoadOffset'], z])
    c.node('low-turn', [Ipoint[0], post_y, Ipoint[2]])
    c.node('I', Ipoint)
    c.beam('low-cross', 'post' + str(Ipoint[2]), 'low-turn')
    c.beam('low-to-clamp', 'low-turn', 'I', pb=add(Ipoint, [0, -dims['collarLoadOffset'], 0]))
    c.beam('fixed-brace', 'post' + str(F[2] + dims['railBraceRise']), 'arm-kneeF', 'brace')
    frames.append(c)
    hp = next((s['pointMm'] for s in q['supports'] if s['id'] == 'H'))
    c = Carrier('H-wall-cantilever', contacts(['H']))
    c.node('wallH', [hp[0], core_n, hp[2]], True)
    c.plate('wallH', dims['wallPlate'], 2)
    c.node('H', hp)
    c.beam('H-arm', 'wallH', 'H', pb=add(hp, [0, -dims['collarLoadOffset'], 0]))
    frames.append(c)
    for name, brace_axis in [('S', 1), ('C', 0), ('T', 1)]:
        s = next((s for s in q['supports'] if s['id'] == name))
        p = s['pointMm']
        c = Carrier(name + '-braced-hanger', contacts([name]))
        c.node(name, p)
        knee = add(p, [0, 0, dims['hangerKneeRise']])
        c.node('knee', knee)
        for sign in [-1, 1]:
            head = [p[0], p[1], soffit]
            head[brace_axis] += sign * dims['hangerHalfSpread']
            n = 'head' + str(sign)
            c.node(n, head, True)
            c.plate(n, dims['hangerPlate'])
            c.beam('brace' + str(sign), n, 'knee', 'brace')
        c.beam('neck', 'knee', name, pb=add(p, [0, 0, dims['collarLoadOffset']]))
        frames.append(c)
    lp = next((s['pointMm'] for s in q['supports'] if s['id'] == 'L'))
    p = [lp[0] - dims['lowerPostOffsetX'], lp[1] - dims['lowerPostOffsetY']]
    split = choice['lowerPostReleaseZMm']
    c = Carrier('L-offset-removable', contacts(['L']))
    for name, z in [('low', lp[2]), ('split', split), ('head', soffit)]:
        c.node(name, [*p, z], name == 'head')
    c.plate('head')
    c.beam('upper-post', 'split', 'head')
    c.beam('removable-lower', 'low', 'split')
    for axis, distance in [(0, dims['lowerBraceOffsetX']), (1, dims['lowerBraceOffsetY'])]:
        head = [p[0], p[1], soffit]
        head[axis] += distance
        n = 'head' + str(axis)
        c.node(n, head, True)
        c.plate(n)
        c.beam('upper-brace' + str(axis), n, 'split', 'brace')
    c.node('L', lp)
    c.beam('lower-arm', 'low', 'L', pb=add(lp, [0, -dims['collarLoadOffset'], 0]))
    c.plate('split', dims['lowerJointPlate'], 2)
    frames.append(c)
    base_request = copy.deepcopy(q)
    base_request['supports'] = payload['pipeRequest']['supports']
    points, elements, count = make_graph(base_request, additional)
    for frame in frames:
        for plate in frame.plates:
            if not plate['node'].startswith('wall'):
                continue
            x = plate['pointMm'][0]
            half = plate['size'] / 2 + 2 * source['settingsEachMm'] + choice['clearanceTargetMm']
            if any((x - half < end and x + half > begin for begin, end in source['wall']['holes'])):
                raise ValueError('Wall carrier plate intersects actual source opening')
        for n, ax in frame.m.fixed:
            if ax or n.startswith('wall'):
                continue
            point = frame.m.nodes[n]
            half = max((p['size'] / 2 for p in frame.plates if p['node'] == n)) + 2 * source['settingsEachMm']
            if not any((f['rectangle'][0] < point[0] - half and point[0] + half < f['rectangle'][2] and (f['rectangle'][1] < point[1] - half) and (point[1] + half < f['rectangle'][3]) for f in source['floorFields'])):
                raise ValueError('Carrier head plate is outside source reference floor body')
    DOFs = [item for frame in frames for item in frame.contacts]
    return {'q': q, 'source': source, 'choice': choice, 'seized': seized, 'frames': frames, 'points': points, 'elements': elements, 'material': material, 'DOFs': DOFs}


def solve_carrier_comparison(payload):
    reference = build_carrier_reference(payload)
    q = reference['q']
    source = reference['source']
    choice = reference['choice']
    seized = reference['seized']
    frames = reference['frames']
    points = reference['points']
    elements = reference['elements']
    material = reference['material']
    DOFs = reference['DOFs']
    C = [[0.0] * len(DOFs) for _ in DOFs]
    g = [0.0] * len(DOFs)
    start = 0
    for frame in frames:
        n = len(frame.contacts)
        frame.slice = slice(start, start + n)
        block = frame.compliance()
        g[frame.slice] = frame.projected(frame.solve(gravity=1.0))
        for i in range(n):
            for j in range(n):
                C[start + i][start + j] = block[i][j]
        start += n
    inverse = factor(C)
    K = list(map(list, zip(*[inverse([float(i == j) for i in range(len(C))]) for j in range(len(C))])))
    if max((abs(dot(row, [K[k][j] for k in range(len(C))]) - float(i == j)) for i, row in enumerate(C) for j in range(len(C)))) > 1e-07:
        raise ValueError('Carrier compliance inverse fails its numerical boundary')
    K = [[(K[i][j] + K[j][i]) / 2 for j in range(len(C))] for i in range(len(C))]
    lower = [[0.0] * len(C) for _ in C]
    for i in range(len(C)):
        for j in range(i + 1):
            value = K[i][j] - math.fsum((lower[i][k] * lower[j][k] for k in range(j)))
            if i == j:
                if value <= 0:
                    raise ValueError('Nonpositive carrier guide stiffness')
                lower[i][j] = math.sqrt(value)
            else:
                lower[i][j] = value / lower[j][j]
    modes = []
    for j in range(len(C)):
        column = [lower[i][j] for i in range(len(C))]
        length = math.hypot(*column)
        modes.append((length ** 2, [v / length for v in column]))

    def matvec(matrix, vector):
        return [dot(row, vector) for row in matrix]
    rows = {}
    for law in ['free', 'fixedXYZ', 'fixed6']:
        model = FrameModel()
        for n, p in points.items():
            model.node(n, p)
        for e in elements:
            model.members.append((e['id'], e['a'], e['b'], [[v / 1000 for v in row] for row in e['stiffnessN_Nmm']]))
        if law != 'free':
            for n in q['terminals']:
                for ax in range(3) if law == 'fixedXYZ' else range(6):
                    model.fixed[n, ax] = 0.0
        for i, (value, mode) in enumerate(modes):
            terms = {}
            for (n, ax), v in zip(DOFs, mode):
                terms.setdefault(n, [0.0] * 6)[ax] = float(v)
            model.springs.append({'id': 'carrier-mode/' + str(i), 'terms': list(terms.items()), 'stiffness': float(value) / 1000, 'mode': 'bilateral', 'gap': 0.0})
        def run(gravity=0.0, pressure=0.0, temperature=None, recover=True):
            model.loads = {}
            equivalent = {}
            model.load('valve', [0, 0, -gravity * q['valve']['knownKg'] * 9.81 / 1000, 0, 0, 0])
            for ei, e in enumerate(elements):
                f = [gravity * g + pressure * p for g, p in zip(e['gravityEquivalentN_Nmm'], e['pressureEquivalentN_Nmm'])]
                for j, influence in enumerate(e['thermalEquivalentPerChordPerKelvinN_Nmm']):
                    t = 0.0 if temperature is None else temperature.get((ei, j), 0.0)
                    f = [v + t * a for v, a in zip(f, influence)]
                equivalent[e['id']] = f
                model.load(e['a'], [v / 1000 for v in f[:6]])
                model.load(e['b'], [v / 1000 for v in f[6:]])
            physical_external = global_wrench(model, model.loads)
            offset = [gravity * v for v in matvec(K, g)]
            for (n, ax), f in zip(DOFs, offset):
                row = [0.0] * 6
                row[ax] = float(f) / 1000
                model.load(n, row)
            raw = model.solve()
            u = [raw['displacements'][n][ax] for n, ax in DOFs]
            carrier_force = [-v for v in matvec(K, sub(u, [gravity * v for v in g]))]
            carrier_rows = {}
            for (n, ax), f in zip(DOFs, carrier_force):
                carrier_rows.setdefault(n, [0.0] * 6)[ax] = float(f) / 1000
            pipe_closure = add(add(physical_external, global_wrench(model, raw['supportWrenches'])), global_wrench(model, carrier_rows))
            free = raw['maximumFreeResidualKNOrKNmm'] * 1000
            if not finite(pipe_closure + [free]) or max(map(abs, pipe_closure)) > 1e-7 or free > 1e-7:
                raise ValueError('Finite carrier load family fails wrench/free-node boundary')
            if not recover:
                return {'pipeOnCarrierSelectedForcesN': [-v for v in carrier_force],
                        'terminalSupportWrenchesKN_KNmm': raw['supportWrenches'],
                        'pipeClosureN_Nm': pipe_closure, 'maximumFreeResidualNOrNmm': free}
            anchor_wrench = [0.0] * 6
            carrier_gravity = [0.0] * 6
            compatible = []
            anchor_demands = {}
            core_demands = {}
            for frame in frames:
                forces = [-v for v in carrier_force[frame.slice]]
                result = frame.solve(gravity=gravity, contact_force=forces)
                compatible.extend(sub(frame.projected(result), u[frame.slice]))
                anchor_demands[frame.name] = result['supportWrenches']
                core_demands[frame.name] = frame.core_wrenches(result)
                anchor_wrench = add(anchor_wrench, global_wrench(frame.m, result['supportWrenches']))
                frame.loads(gravity=gravity)
                carrier_gravity = add(carrier_gravity, global_wrench(frame.m, frame.m.loads))
            motion = recover_carrier_pipe_motion(q, elements, raw['displacements'], equivalent, gravity, pressure, temperature)
            fullclosure = add(add(add(physical_external, global_wrench(model, raw['supportWrenches'])), anchor_wrench), carrier_gravity)
            result = {**motion, 'pipeClosureN_Nm': pipe_closure, 'fullPipeCarrierClosureN_Nm': fullclosure, 'maximumFreeResidualNOrNmm': raw['maximumFreeResidualKNOrKNmm'] * 1000, 'carrierCompatibilityMm': max(map(abs, compatible)), 'pipeOnCarrierSelectedForcesN': [-v for v in carrier_force], 'anchorWrenchesKN_KNmm': anchor_demands, 'anchorCoreReferenceWrenchesN_Nm': core_demands, 'terminalSupportWrenchesKN_KNmm': raw['supportWrenches']}
            if max(max(map(abs, pipe_closure)), max(map(abs, fullclosure))) > 1e-07 or raw['maximumFreeResidualKNOrKNmm'] * 1000 > 1e-07 or max(map(abs, compatible)) > 1e-07:
                raise ValueError('Finite carrier solve fails wrench/free-node/compatibility boundary')
            return result
        thermal_terms = [(i, j, chord_id) for i, e in enumerate(elements) for j, chord_id in enumerate(e['chordIds'])]
        uniform = {(i, j): q['temperatureExcursionK'] for i, j, _ in thermal_terms}
        families = {'gravity': run(gravity=1.0), 'pressure': run(pressure=1.0),
                    'uniformThermal': run(temperature=uniform)}
        combined = run(gravity=1.0, pressure=1.0, temperature=uniform)
        influences = [run(temperature={(i, j): 1.0}, recover=False) for i, j, _ in thermal_terms]
        bounds = [q['temperatureExcursionK'] * math.fsum(abs(v['pipeOnCarrierSelectedForcesN'][axis]) for v in influences)
                  for axis in range(len(DOFs))]
        terminal_bounds = {name: [q['temperatureExcursionK'] * math.fsum(abs(v['terminalSupportWrenchesKN_KNmm'][name][axis]) for v in influences)
                                  * (1000 if axis < 3 else 1) for axis in range(6)]
                           for name in combined['terminalSupportWrenchesKN_KNmm']}
        # The same linear carrier responses used to condense its flexibility
        # transfer each copper-chord force influence to every actual reference
        # attachment. Unit columns contain receiver-on-carrier reactions to a
        # positive 1 N pipe-on-carrier force; there is no gravity in a column.
        anchor_influences = {}
        anchor_bounds = {}
        anchor_ranges = {}
        maximum_anchor_uniform_residual = 0.0
        for frame in frames:
            anchor_influences[frame.name] = {}
            anchor_bounds[frame.name] = {}
            anchor_ranges[frame.name] = {}
            for name, reference in families['gravity']['anchorCoreReferenceWrenchesN_Nm'][frame.name].items():
                columns = [v[name]['wrenchN_Nm'] for v in frame.anchor_core_unit_columns]
                components = [[math.fsum(column[axis] * force for column, force in
                                          zip(columns, influence['pipeOnCarrierSelectedForcesN'][frame.slice]))
                               for influence in influences] for axis in range(6)]
                bounds_at_anchor = [q['temperatureExcursionK'] * math.fsum(abs(v) for v in values) for values in components]
                baseline = [math.fsum(families[family]['anchorCoreReferenceWrenchesN_Nm'][frame.name][name]['wrenchN_Nm'][axis]
                                     for family in ['gravity', 'pressure']) for axis in range(6)]
                anchor_influences[frame.name][name] = components
                maximum_anchor_uniform_residual = max(maximum_anchor_uniform_residual,
                    *(abs(q['temperatureExcursionK'] * math.fsum(values) -
                          families['uniformThermal']['anchorCoreReferenceWrenchesN_Nm'][frame.name][name]['wrenchN_Nm'][axis])
                      for axis, values in enumerate(components)))
                anchor_bounds[frame.name][name] = {'referencePointMm': reference['referencePointMm'],
                                                  'componentBoundsN_Nm': bounds_at_anchor}
                anchor_ranges[frame.name][name] = {'referencePointMm': reference['referencePointMm'],
                                                   'gravityPressureWrenchN_Nm': baseline,
                                                   'minimumN_Nm': [a - b for a, b in zip(baseline, bounds_at_anchor)],
                                                   'maximumN_Nm': [a + b for a, b in zip(baseline, bounds_at_anchor)]}
        if maximum_anchor_uniform_residual > 1e-7:
            raise ValueError('Anchor-core thermal influence transfer fails uniform full-solve control')
        # Forces and moments have different units: choose and replay a separate
        # governing component in each family. Neither vector of maxima is an
        # attainable simultaneous six-component wrench.
        anchor_witnesses = []
        for kind, axes, unit in [('force', range(3), 'N'), ('moment', range(3, 6), 'Nm')]:
            candidates = [(row['componentBoundsN_Nm'][axis], frame, name, axis)
                          for frame, anchors in anchor_bounds.items() for name, row in anchors.items() for axis in axes]
            bound, frame, name, axis = max(candidates, key=lambda v: v[0])
            temperatures = [math.copysign(q['temperatureExcursionK'], value)
                            for value in anchor_influences[frame][name][axis]]
            pattern = {(i, j): value for (i, j, _), value in zip(thermal_terms, temperatures)}
            thermal_witness = run(temperature=pattern)
            loaded_witness = run(gravity=1.0, pressure=1.0, temperature=pattern)
            attained = thermal_witness['anchorCoreReferenceWrenchesN_Nm'][frame][name]['wrenchN_Nm'][axis]
            expected_loaded = anchor_ranges[frame][name]['gravityPressureWrenchN_Nm'][axis] + bound
            loaded = loaded_witness['anchorCoreReferenceWrenchesN_Nm'][frame][name]['wrenchN_Nm'][axis]
            if abs(attained - bound) > 1e-7 or abs(loaded - expected_loaded) > 1e-7:
                raise ValueError('Independent chord-temperature anchor-core attaining witness fails its component bound')
            anchor_witnesses.append({'kind': kind, 'frameId': frame, 'anchorId': name, 'componentIndex': axis,
                                     'unit': unit, 'bound': bound, 'attainingChordTemperaturesK': temperatures,
                                     'attainingThermalWitness': thermal_witness,
                                     'gravityPressurePlusAttainingWitness': loaded_witness})
        governing = max(range(len(bounds)), key=lambda i: bounds[i])
        # Each force bound has its own sign pattern. Replay one attaining pattern
        # through the complete solve/motion path, rather than only summing receipts.
        signed = {(i, j): math.copysign(q['temperatureExcursionK'], value['pipeOnCarrierSelectedForcesN'][governing])
                  for (i, j, _), value in zip(thermal_terms, influences)}
        witness = run(temperature=signed)
        if abs(witness['pipeOnCarrierSelectedForcesN'][governing] - bounds[governing]) > 1e-7:
            raise ValueError('Independent chord-temperature attaining witness fails its force bound')
        combined_witness = run(gravity=1.0, pressure=1.0, temperature=signed)
        rows[law] = {**combined, 'families': families,
                     'independentSignedChordThermal': {
                         'scope': 'Each represented copper chord independently ranges within plus/minus the authored excursion; steel temperature and reference plate movement remain zero. Separate component bounds are not one simultaneous wrench or an installed operating envelope.',
                         'excursionK': q['temperatureExcursionK'], 'chordIds': [key for _, _, key in thermal_terms],
                         'pipeOnCarrierSelectedForceComponentBoundsN': bounds,
                         'terminalSupportWrenchComponentBoundsN_Nm': terminal_bounds,
                         'anchorCoreReferenceWrenchComponentBoundsN_Nm': anchor_bounds,
                         'anchorCoreGravityPressureComponentRangesN_Nm': anchor_ranges,
                         'anchorCoreAttainingWitnesses': anchor_witnesses,
                         'maximumAnchorCoreUniformInfluenceResidualNOrNm': maximum_anchor_uniform_residual,
                         'anchorWrenchSense': 'receiver-on-carrier reaction; carrier-on-receiver demand is its negative at the same reference point',
                         'maximumInfluencePipeClosureNOrNm': max(abs(v) for r in influences for v in r['pipeClosureN_Nm']),
                         'maximumInfluenceFreeResidualNOrNmm': max(r['maximumFreeResidualNOrNmm'] for r in influences),
                         'governingSelectedDof': list(DOFs[governing]), 'governingBoundN': bounds[governing],
                         'attainingChordTemperaturesK': [signed[i, j] for i, j, _ in thermal_terms],
                         'attainingThermalWitness': witness, 'gravityPressurePlusAttainingWitness': combined_witness,
                         'thermalBoundsAreNotOneSimultaneousWrenchState': True,
                         'anchorEnvelopeComputed': True, 'anchorEnvelopeIsReferenceRestraintOnly': True,
                         'operatingEnvelopeAccepted': False}}
        geometry = [{'id': f.name, 'contacts': f.contacts, 'anchors': [{'id': n, 'pointMm': f.m.nodes[n]} for n, ax in f.m.fixed if ax == 0], 'knownRhsAndPlateMassKg': f.kg(), 'members': f.edges, 'plates': f.plates} for f in frames]
    answer = {'schema': 'had-plant-carrier-result/1', 'source': payload['source'], 'choice': choice, 'scope': 'Prospective finite-carrier comparison only. RC200 reference/core face rigid attachment laws unqualified; no actual anchor/joint/port/hanger/installed or deformed-clearance acceptance. Authored RHS sections use sharp-corner I/thin-wall J. Known stock only; collars, bolts, welds, actual shop cuts and thermal interfaces unresolved. Steel temperature0; separately recovered gravity, pressure, uniform copper temperature and independent signed chord-temperature force influences.', 'steelLaw': payload['steelLaw'], 'carrierLaw': material, 'knownRhsAndPlateMassKg': sum((f.kg() for f in frames)), 'guideDOFs': DOFs, 'supports': q['supports'], 'supportReceiverPointIsWrenchReferenceOnly': True, 'anchorMovementLaw': 'Rigid reference plates; actual RC and masonry movement/resistance unqualified', 'geometry': geometry, 'carrierNumericalVerification': {f.name: {'maximumFreeResidualNOrNmm': f.maximumFreeResidualNOrNmm, 'maximumClosureNOrNm': f.maximumClosureNOrNm} for f in frames}, 'cases': rows, 'actualAnchorsJointsAndGripQualified': False, 'installedClearanceAccepted': False, 'actualApparatusPortLawQualified': False, 'nativeHouseActionsAdopted': False, 'independentSegmentThermalEnvelopeComputed': True, 'loadFamily': 'separate gravity, uniform-source-pressure, uniform and independent signed chord copper-temperature comparisons; steel temperature0; reference attachment movements0'}
    if seized:
        answer['supportLawComparison'] = {
            'state': 'adverse-reference-G-Z-seizure',
            'guideId': 'G', 'additionalCoupledTranslationAxes': [2],
            'guideFixedToSpace': False,
            'scope': 'The existing G collar also couples Z to its finite carrier. The same physical stock, receiver and source loads remain. This is an adverse locked-translation comparison, not a friction, slip-force, actual seized-joint or anchor-capacity law.',
            'actualHardwareLawQualified': False, 'operatingAcceptance': False}
    return answer

if __name__ == '__main__':
    try:
        json.dump(solve_carrier_comparison(json.load(sys.stdin)), sys.stdout, allow_nan=False)
        sys.stdout.write('\n')
    except (ValueError, KeyError, TypeError, StopIteration) as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
