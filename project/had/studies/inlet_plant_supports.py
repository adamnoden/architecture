"""Source-data adapter for the bounded Plant tube support comparison.

The caller supplies the current resolved paths, masses, valve ports and explicit
terminal/support laws. No house fixture, material default or historical reaction
is loaded here. FrameModel remains the shared global assembler/solver.
"""
import json
import math
import sys
from tube_route_condensation import (FrameModel, add, sub, cross, dot, finite,
                                     condense_tube_route, recover_tube_end_actions)


def coordinate_key(point):
    return tuple(round(float(v), 9) for v in point)


def global_wrench(model, rows, origin=(0., 0., 0.)):
    terms = [[] for _ in range(6)]
    for name, row in rows.items():
        moment = cross(sub(model.nodes[name], origin), row[:3])
        for j in range(3):
            terms[j].append(row[j] * 1000)  # shared frame uses kN and kNmm
            terms[j + 3].append(row[j + 3] + moment[j])  # kNmm = Nm
    return [math.fsum(row) for row in terms]


def make_graph(request):
    required = {'schema', 'source', 'paths', 'supports', 'valve', 'terminals',
                'pipe', 'pressureEndForceN', 'temperatureExcursionK'}
    required.add('terminalMovementsMmRad')
    if set(request) != required or request['schema'] != 'had-plant-support-request/1':
        raise ValueError('Explicit versioned Plant support request required')
    if not finite([request['pressureEndForceN'], request['temperatureExcursionK']]) or min(
            request['pressureEndForceN'], request['temperatureExcursionK']) < 0:
        raise ValueError('Nonnegative finite pressure/temperature comparisons required')
    valve = request['valve']
    if (set(valve) != {'pointMm', 'portPointsMm', 'knownKg'}
            or len(valve['pointMm']) != 3 or not finite(valve['pointMm'])
            or len(valve['portPointsMm']) != 2
            or any(len(p) != 3 or not finite(p) for p in valve['portPointsMm'])
            or not finite([valve['knownKg']]) or valve['knownKg'] <= 0):
        raise ValueError('Current valve master and both real port points required')
    supports = request['supports']
    if len(supports) != 3 or {s['id'] for s in supports} != {'F', 'G', 'H'}:
        raise ValueError('This comparison requires the three named support objects')
    for s in supports:
        if (set(s) != {'id', 'pointMm', 'axes', 'receiverPointMm'}
                or any(len(s[k]) != 3 or not finite(s[k]) for k in ['pointMm', 'receiverPointMm'])
                or not isinstance(s['axes'], list) or len(set(s['axes'])) != len(s['axes'])
                or any(type(axis) is not int or axis not in range(3) for axis in s['axes'])):
            raise ValueError('Finite translational support and receiver points required; rotations remain free')
    terminals = request['terminals']
    if set(terminals) != {'source', 'store', 'tree'} or any(
            len(p) != 3 or not finite(p) for p in terminals.values()):
        raise ValueError('All three source-bound endpoint cuts are required')
    movements = request['terminalMovementsMmRad']
    if set(movements) != set(terminals) or any(len(v) != 6 or not finite(v) for v in movements.values()):
        raise ValueError('Explicit six-component terminal movement comparisons required')
    named = {s['id']: s['pointMm'] for s in supports}
    named.update(terminals)
    named['valve'] = valve['pointMm']
    if len({coordinate_key(p) for p in named.values()}) != len(named):
        raise ValueError('Distinct named support/terminal/master points required')
    points, keys = {}, {}
    for name, p in named.items():
        points[name] = p
        keys[coordinate_key(p)] = name
    port_keys = {coordinate_key(p) for p in valve['portPointsMm']}
    if len(port_keys) != 2 or port_keys & set(keys):
        raise ValueError('Distinct real valve ports must differ from named master/support/terminal points')
    port_ends = {key: 0 for key in port_keys}

    def node(p):
        key = coordinate_key(p)
        if key in port_keys:
            return 'valve'
        if key not in keys:
            name = 'path-node/' + str(len(keys))
            keys[key], points[name] = name, p
        return keys[key]

    paths = request['paths']
    if not paths or len({p['id'] for p in paths}) != len(paths):
        raise ValueError('Unique source tube paths required')
    edges, located = [], set()
    for path in paths:
        if (set(path) != {'id', 'pointsMm', 'chordMassKg'} or not isinstance(path['id'], str)
                or not path['id'] or len(path['pointsMm']) < 2
                or len(path['chordMassKg']) != len(path['pointsMm']) - 1
                or not finite(path['chordMassKg']) or min(path['chordMassKg']) < 0
                or any(len(p) != 3 or not finite(p) for p in path['pointsMm'])):
            raise ValueError('Located source chords and explicit masses required')
        for k, point in enumerate(path['pointsMm']):
            key = coordinate_key(point)
            if key == coordinate_key(valve['pointMm']):
                raise ValueError('Tube attachment must use a real valve port, never the rigid master')
            if key in port_keys:
                if k not in (0, len(path['pointsMm']) - 1):
                    raise ValueError('A real valve port must be a raw path end')
                port_ends[key] += 1
        for k, (a, b, mass) in enumerate(zip(path['pointsMm'], path['pointsMm'][1:], path['chordMassKg'])):
            v = sub(b, a)
            length = math.hypot(*v)
            if length <= 0:
                raise ValueError('Zero-length source chord')
            split = [(0., a), (1., b)]
            for support in supports:
                t = dot(sub(support['pointMm'], a), v) / length ** 2
                candidate = add(a, [t * x for x in v])
                if -1e-9 <= t <= 1 + 1e-9 and math.dist(candidate, support['pointMm']) < 1e-7:
                    located.add(support['id'])
                    if 1e-9 < t < 1 - 1e-9:
                        split.append((t, support['pointMm']))
            split.sort(key=lambda row: row[0])
            for j, ((ta, pa), (tb, pb)) in enumerate(zip(split, split[1:])):
                edges.append({'id': path['id'] + '/' + str(k) + '/' + str(j),
                              'a': node(pa), 'b': node(pb), 'pa': pa, 'pb': pb,
                              'massKg': mass * (tb - ta)})
    if any(count != 1 for count in port_ends.values()):
        raise ValueError('Each real valve port must have exactly one incident tube path')
    if located != {'F', 'G', 'H'}:
        raise ValueError('A support is not on the current tube route')
    adjacency = {name: [] for name in points}
    for index, edge in enumerate(edges):
        adjacency[edge['a']].append(index)
        adjacency[edge['b']].append(index)
    if {name for name, links in adjacency.items() if len(links) == 1} != set(terminals) or len(adjacency['valve']) != 2:
        raise ValueError('Only the three actual terminal cuts may be leaves; the two-port valve must have degree two')
    if any(not links for links in adjacency.values()) or len(edges) != len(points) - 1:
        raise ValueError('This comparison requires one connected acyclic tube/valve graph')
    visited, todo = set(), [next(iter(points))]
    while todo:
        at = todo.pop()
        if at in visited:
            continue
        visited.add(at)
        for index in adjacency[at]:
            edge = edges[index]
            todo.append(edge['b'] if edge['a'] == at else edge['a'])
    if len(visited) != len(points):
        raise ValueError('Disconnected tube graph')
    core = {name for name, links in adjacency.items() if len(links) != 2} | set(named)
    chains, used = [], set()
    for start in points:
        if start not in core:
            continue
        for index in adjacency[start]:
            if index in used:
                continue
            chain, at = [], start
            while True:
                used.add(index)
                original = edges[index]
                if original['a'] == at:
                    edge, end = original, original['b']
                else:
                    edge = {**original, 'a': original['b'], 'b': original['a'],
                            'pa': original['pb'], 'pb': original['pa']}
                    end = original['a']
                chain.append(edge)
                if end in core:
                    break
                at = end
                index = next(i for i in adjacency[at] if i not in used)
            data = condense_tube_route([chain[0]['pa']] + [e['pb'] for e in chain],
                                       [e['massKg'] for e in chain], request['pipe'],
                                       request['pressureEndForceN'], points[start], points[end])
            chains.append({'id': 'tube/' + start + '/' + end, 'a': start, 'b': end,
                           'pointsMm': [chain[0]['pa'], chain[-1]['pb']],
                           'chordIds': [e['id'] for e in chain], **data})
    if len(used) != len(edges):
        raise ValueError('Source chords were lost during condensation')
    return {name: points[name] for name in points if name in core}, chains, len(edges)


def solve_request(request):
    points, elements, represented_chords = make_graph(request)
    uniform_temperature = request['temperatureExcursionK']
    thermal_terms = [(i, j, chord_id) for i, e in enumerate(elements)
                     for j, chord_id in enumerate(e['chordIds'])]
    results = {}
    maximum_closure = maximum_free = 0.
    for law in ['free', 'fixedXYZ', 'fixed6']:
        model = FrameModel()
        for name, p in points.items():
            model.node(name, p)
        for e in elements:
            model.members.append((e['id'], e['a'], e['b'],
                                  [[v / 1000 for v in row] for row in e['stiffnessN_Nmm']]))
        for s in request['supports']:
            for axis in s['axes']:
                model.fixed[s['id'], axis] = 0.
        if law != 'free':
            for name in request['terminals']:
                for axis in (range(3) if law == 'fixedXYZ' else range(6)):
                    model.fixed[name, axis] = 0.

        def run(gravity=0., pressure=0., temperature=None, movement_fraction=0.):
            nonlocal maximum_closure, maximum_free
            if law != 'free':
                for name in request['terminals']:
                    for axis in (range(3) if law == 'fixedXYZ' else range(6)):
                        model.fixed[name, axis] = movement_fraction * request['terminalMovementsMmRad'][name][axis]
            model.loads = {}
            if gravity:
                model.load('valve', [0., 0., -request['valve']['knownKg'] * 9.81 * gravity / 1000, 0., 0., 0.])
            equivalent = {}
            for i, e in enumerate(elements):
                f = [gravity * g + pressure * p for g, p in
                     zip(e['gravityEquivalentN_Nmm'], e['pressureEquivalentN_Nmm'])]
                for j, influence in enumerate(e['thermalEquivalentPerChordPerKelvinN_Nmm']):
                    t = 0. if temperature is None else temperature.get((i, j), 0.)
                    for k, value in enumerate(influence):
                        f[k] += t * value
                equivalent[e['id']] = f
                model.load(e['a'], [v / 1000 for v in f[:6]])
                model.load(e['b'], [v / 1000 for v in f[6:]])
            raw = model.solve()
            applied = global_wrench(model, model.loads)
            reactions = global_wrench(model, raw['supportWrenches'])
            residual = add(applied, reactions)
            free = raw['maximumFreeResidualKNOrKNmm'] * 1000
            maximum_closure = max(maximum_closure, *map(abs, residual))
            maximum_free = max(maximum_free, free)
            if max(map(abs, residual)) > 1e-7 or free > 1e-7:
                raise ValueError('Plant support solve fails its unchanged wrench/free-equilibrium boundary')
            supports = {name: [v * 1000 for v in row[:3]] + list(row[3:])
                        for name, row in raw['supportWrenches'].items()}
            member_ends = {}
            for e in elements:
                u = [*raw['displacements'][e['a']], *raw['displacements'][e['b']]]
                member_ends[e['id']] = []
                for name, end in zip([e['a'], e['b']], recover_tube_end_actions(e, u, equivalent[e['id']], pressure)):
                    row = {'nodeId': name, 'pointMm': end['pointMm'], 'pressureCutCompletionN': end['pressureCutCompletionN']}
                    for key in ['jointOnLoadedModelWrenchN_Nmm', 'jointOnNominalTubeWallWrenchN_Nmm']:
                        values = end[key]
                        row[key.replace('N_Nmm', 'N_Nm')] = values[:3] + [v / 1000 for v in values[3:]]
                    member_ends[e['id']].append(row)
            receiver = {}
            for s in request['supports']:
                w = supports[s['id']]
                moment = cross([v / 1000 for v in sub(s['pointMm'], s['receiverPointMm'])], w[:3])
                receiver[s['id']] = {'pointMm': s['receiverPointMm'],
                    'pipeOnReceiverWrenchN_Nm': [-v for v in w[:3]] + [-v - a for v, a in zip(w[3:], moment)]}
            return {'appliedWrenchAboutLocalOriginN_Nm': applied,
                    'equilibriumResidualN_Nm': residual, 'maximumFreeResidualNOrNmm': free,
                    'supportOnPipeWrenchesN_Nm': supports, 'pipeOnReceiver': receiver,
                    'memberEndActionComparisons': member_ends}

        uniform = {(i, j): uniform_temperature for i, j, _ in thermal_terms}
        families = {'gravity': run(gravity=1.), 'pressure': run(pressure=1.),
                    'uniformThermal': run(temperature=uniform),
                    'prescribedTerminalMovements': run(movement_fraction=1.),
                    'combinedUniform': run(gravity=1., pressure=1., temperature=uniform, movement_fraction=1.)}
        influences = [run(temperature={(i, j): 1.}) for i, j, _ in thermal_terms]
        bounds = {name: [uniform_temperature * math.fsum(abs(r['supportOnPipeWrenchesN_Nm'][name][axis])
                                                         for r in influences) for axis in range(6)]
                  for name in families['gravity']['supportOnPipeWrenchesN_Nm']}
        results[law] = {'terminalLaw': law,
                       'effectiveTerminalMovementsMmRad': {name: [v if law == 'fixed6' or (law == 'fixedXYZ' and axis < 3) else 0. for axis, v in enumerate(row)] for name, row in request['terminalMovementsMmRad'].items()},
                       'families': families,
                       'independentSignedChordThermalComponentBoundsN_Nm': bounds,
                       'thermalBoundsAreNotOneSimultaneousWrenchState': True}
    return {'schema': 'had-plant-support-result/1', 'source': request['source'],
            'choiceIsInstalledLaw': False, 'coordinateDatum': 'occupied-ground-FFL',
            'nodesMm': points, 'supports': request['supports'], 'pipe': request['pipe'],
            'pressureEndForceN': request['pressureEndForceN'],
            'temperatureExcursionK': uniform_temperature,
            'terminalMovementsMmRad': request['terminalMovementsMmRad'],
            'representedChordCountAfterSupportSplits': represented_chords,
            'condensedMemberCount': len(elements),
            'members': [{k: e[k] for k in ['id', 'a', 'b', 'pointsMm', 'representedChordCount',
                         'representedLengthMm', 'representedMassKg', 'flexibilityInverseResidual']}
                        for e in elements],
            'representedTubeAndValveMassKg': math.fsum(e['representedMassKg'] for e in elements) + request['valve']['knownKg'],
            'maximumClosureNOrNm': maximum_closure, 'maximumFreeResidualNOrNmm': maximum_free,
            'terminalLawComparisonsAreNotProvenActualBounds': True,
            'memberStressOrFittingResistanceAccepted': False,
            'actualComponentPortLoadsQualified': False,
            'endActionConvention': 'Loaded-model actions subtract all equivalent loads; nominal wall actions restore physical endpoint pressure completions. Neither is an actual port rating or individual collar moment.',
            'wallCutsCannotReplaceLoadedModelJointEquilibrium': True,
            'guideGripTravelAndReceiverQualified': False,
            'nativeHouseActionsAdopted': False, 'cases': results}


if __name__ == '__main__':
    try:
        result = solve_request(json.load(sys.stdin))
        json.dump(result, sys.stdout, allow_nan=False)
        sys.stdout.write('\n')
    except (ValueError, KeyError, TypeError) as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
