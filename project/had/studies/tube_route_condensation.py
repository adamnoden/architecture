"""Euler–Bernoulli flexibility of a represented tube path, in N and mm.

Every supplied straight chord is integrated; condensation removes internal DOFs,
not curve geometry. This is not an elbow, fitting or installed-material rating.
The existing frame and dense factor remain the global solver.
"""
import importlib.util
import math
from pathlib import Path
import runpy

_structural = Path(__file__).resolve().parents[2] / 'str' / 'studies'
_spec = importlib.util.spec_from_file_location(
    'plant_support_frame', _structural / 'joined_successor_kernel.py')
_frame = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_frame)
FrameModel = _frame.FrameModel
dot, cross, mm, transpose = _frame.dot, _frame.cross, _frame.mm, _frame.transpose
offset_matrix = _frame.offset_matrix
factor = runpy.run_path(str(_structural / 'structural-linear.py'))['factor']


def sub(a, b):
    return [x - y for x, y in zip(a, b)]


def add(a, b):
    return [x + y for x, y in zip(a, b)]


def finite(values):
    return all(isinstance(v, (float, int)) and not isinstance(v, bool)
               and math.isfinite(v) for v in values)


def condense_tube_route(points, masses_kg, pipe, pressure_end_force_n,
                        master_start=None, master_end=None):
    """Return two-master K and equivalent loads, retaining each thermal influence.

    Masses describe uniform gravity on each chord. Pressure is a uniform pA
    endpoint/tangent-change reference. Independent chord temperatures have their
    own equivalent load vectors; their later absolute-sum bounds are not one
    simultaneous load state. Loaded-model end actions are K*u - equivalentF;
    nominal wall tractions additionally restore the pressure cut completions.
    """
    required = {'areaMm2', 'inertiaMm4', 'torsionMm4', 'elasticModulusMpa',
                'shearModulusMpa', 'alphaPerK'}
    if (set(pipe) != required or not finite(pipe.values())
            or min(pipe.values()) <= 0 or len(points) < 2
            or len(masses_kg) != len(points) - 1
            or any(len(p) != 3 or not finite(p) for p in points)
            or not finite([*masses_kg, pressure_end_force_n])
            or min(masses_kg) < 0 or pressure_end_force_n < 0):
        raise ValueError('Explicit finite tube path, section, law and chord masses required')
    pa, pb = points[0], points[-1]
    masters = [pa if master_start is None else master_start,
               pb if master_end is None else master_end]
    if any(len(p) != 3 or not finite(p) for p in masters):
        raise ValueError('Finite master reference points required')
    chords = []
    for a, b, mass in zip(points, points[1:], masses_kg):
        delta = sub(b, a)
        length = math.hypot(*delta)
        if length <= 0:
            raise ValueError('Zero-length tube chord is unsupported')
        chords.append({'a': a, 'b': b, 'length': length,
                       't': [v / length for v in delta], 'mass': mass})
    E, G = pipe['elasticModulusMpa'], pipe['shearModulusMpa']
    A, I, J = pipe['areaMm2'], pipe['inertiaMm4'], pipe['torsionMm4']
    basis = [[float(i == j) for j in range(6)] for i in range(6)]
    pressure = [[0.] * 3 for _ in points]
    for k, chord in enumerate(chords):
        for j in range(3):
            pressure[k][j] -= pressure_end_force_n * chord['t'][j]
            pressure[k + 1][j] += pressure_end_force_n * chord['t'][j]

    def field(force, moment, tangent):
        return dot(force, tangent), moment, dot(moment, tangent)

    def energy(a, b):
        return (a[0] * b[0] / (E * A)
                + (dot(a[1], b[1]) - a[2] * b[2]) / (E * I)
                + a[2] * b[2] / (G * J))

    C, gravity_free, pressure_free = [[0.] * 6 for _ in range(6)], [0.] * 6, [0.] * 6
    for k, chord in enumerate(chords):
        for fraction, weight in [(0., 1 / 6), (.5, 4 / 6), (1., 1 / 6)]:
            x = add(chord['a'], [fraction * v for v in sub(chord['b'], chord['a'])])
            virtual = [field(f[:3], add(f[3:], cross(sub(pb, x), f[:3])), chord['t'])
                       for f in basis]
            for i in range(6):
                for j in range(6):
                    C[i][j] += chord['length'] * weight * energy(virtual[i], virtual[j])
            fp, mp, fg, mg = [0.] * 3, [0.] * 3, [0.] * 3, [0.] * 3
            # Left-limit internal fields: include the chord's downstream endpoint.
            for point, force in zip(points[k + 1:], pressure[k + 1:]):
                fp, mp = add(fp, force), add(mp, cross(sub(point, x), force))
            for index, downstream in enumerate(chords[k:], k):
                portion = 1 - fraction if index == k else 1.
                force = [0., 0., -downstream['mass'] * 9.81 * portion]
                start = x if index == k else downstream['a']
                centre = [(a + b) / 2 for a, b in zip(start, downstream['b'])]
                fg, mg = add(fg, force), add(mg, cross(sub(centre, x), force))
            for i in range(6):
                gravity_free[i] += chord['length'] * weight * energy(virtual[i], field(fg, mg, chord['t']))
                pressure_free[i] += chord['length'] * weight * energy(virtual[i], field(fp, mp, chord['t']))

    # Congruent force/moment scaling avoids a fictitious fine-mesh workaround.
    scale = [1., 1., 1., 1000., 1000., 1000.]
    scaled = [[v * scale[i] * scale[j] for j, v in enumerate(row)] for i, row in enumerate(C)]
    solve = factor(scaled)
    inv_scaled = transpose([solve(v) for v in basis])
    inv = [[v * scale[i] * scale[j] for j, v in enumerate(row)] for i, row in enumerate(inv_scaled)]
    inverse_error = max(abs(dot(C[i], [inv[k][j] for k in range(6)]) - float(i == j))
                        for i in range(6) for j in range(6))
    if inverse_error > 1e-7:
        raise ValueError('Tube flexibility inversion fails its numerical boundary')
    delta = sub(pb, pa)
    skew = [[0., -delta[2], delta[1]], [delta[2], 0., -delta[0]], [-delta[1], delta[0], 0.]]
    B = [[0.] * 12 for _ in range(6)]
    for i in range(3):
        B[i][i], B[i][6 + i], B[3 + i][3 + i], B[3 + i][9 + i] = -1., 1., -1., 1.
        for j in range(3):
            B[i][3 + j] = skew[i][j]
    T = [[0.] * 12 for _ in range(12)]
    for offset, point, master in [(0, pa, masters[0]), (6, pb, masters[1])]:
        block = offset_matrix(sub(point, master))
        for i in range(6):
            for j in range(6):
                T[offset + i][offset + j] = block[i][j]
    BT = mm(B, T)
    stiffness = mm(transpose(BT), mm(inv, BT))

    def equivalent(free, rigid_wrench):
        tip = [dot(row, free) for row in inv]
        physical = [dot(row, tip) for row in transpose(B)]
        for i, value in enumerate(rigid_wrench):
            physical[i] += value
        return [dot(row, physical) for row in transpose(T)]

    gravity_wrench, pressure_wrench = [0.] * 6, [0.] * 6
    for chord in chords:
        force = [0., 0., -chord['mass'] * 9.81]
        centre = [(a + b) / 2 for a, b in zip(chord['a'], chord['b'])]
        gravity_wrench = add(gravity_wrench, force + cross(sub(centre, pa), force))
    for point, force in zip(points, pressure):
        pressure_wrench = add(pressure_wrench, force + cross(sub(point, pa), force))
    thermal = [equivalent([pipe['alphaPerK'] * v for v in sub(c['b'], c['a'])] + [0.] * 3, [0.] * 6)
               for c in chords]
    return {'stiffnessN_Nmm': stiffness,
            'gravityEquivalentN_Nmm': equivalent(gravity_free, gravity_wrench),
            'pressureEquivalentN_Nmm': equivalent(pressure_free, pressure_wrench),
            'thermalEquivalentPerChordPerKelvinN_Nmm': thermal,
            'physicalEndPointsMm': [pa, pb], 'masterPointsMm': masters,
            'pressureCutCompletionAtEndsN': [pressure[0], pressure[-1]],
            'motionSource': {'pointsMm': points, 'chordMassKg': masses_kg,
                             'pipe': pipe, 'pressureVertexForcesN': pressure},
            'representedChordCount': len(chords),
            'representedLengthMm': math.fsum(c['length'] for c in chords),
            'representedMassKg': math.fsum(masses_kg),
            'flexibilityInverseResidual': inverse_error}


def recover_tube_end_actions(element, displacements_mm_rad, equivalent_n_nmm, pressure_fraction):
    """Separate loaded-model actions from nominal wall tractions at real ports.

    Uniform pressure was completed by endpoint pA forces during assembly. Add
    those completions back for nominal wall actions, after recovering physical
    endpoints from rigid masters. Neither vector is an installed valve rating.
    The axial EB model excludes pressure hoop/Poisson strain.
    """
    if (len(displacements_mm_rad) != 12 or len(equivalent_n_nmm) != 12
            or not finite([*displacements_mm_rad, *equivalent_n_nmm, pressure_fraction])
            or pressure_fraction < 0):
        raise ValueError('Finite matching end-displacement/load vectors required')
    actions = sub([dot(row, displacements_mm_rad) for row in element['stiffnessN_Nmm']], equivalent_n_nmm)
    result = []
    for i, offset in enumerate([0, 6]):
        force, moment = actions[offset:offset + 3], actions[offset + 3:offset + 6]
        arm = sub(element['physicalEndPointsMm'][i], element['masterPointsMm'][i])
        at_port = sub(moment, cross(arm, force))
        completion = [pressure_fraction * v for v in element['pressureCutCompletionAtEndsN'][i]]
        result.append({'pointMm': element['physicalEndPointsMm'][i],
                       'jointOnLoadedModelWrenchN_Nmm': force + at_port,
                       'jointOnNominalTubeWallWrenchN_Nmm': add(force, completion) + at_port,
                       'pressureCutCompletionN': completion})
    return result
