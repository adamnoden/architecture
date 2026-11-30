"""Exact small-displacement recovery on the represented Euler–Bernoulli chords.

No new stiffness solve: integrate section resultants from the solved physical
tip, then integrate rotations/displacements forward. Pressure endpoint forces
complete the loaded model exactly once. Thermal strain is added as eigenstrain.
Quartic Bernstein hulls bound the continuous represented route, not just nodes.
"""
import math
from tube_route_condensation import add, sub, cross, dot, finite, recover_tube_end_actions


def scale(v, factor):
    return [factor * x for x in v]


def norm(v):
    return math.hypot(*v)


def evaluate_power(coefficients, fraction):
    value = [0.] * 3
    for row in reversed(coefficients):
        value = add(scale(value, fraction), row)
    return value


def bernstein_controls(coefficients):
    """Power coefficients use the normalised chord coordinate xi in [0,1]."""
    degree = len(coefficients) - 1
    return [[math.fsum(math.comb(i, k) / math.comb(degree, k) * coefficients[k][axis]
                       for k in range(i + 1)) for axis in range(3)]
            for i in range(degree + 1)]


def recover_tube_route_motion(element, displacements_mm_rad, equivalent_n_nmm,
                              gravity_fraction, pressure_fraction, temperatures_k,
                              requested_cuts=()):
    source = element['motionSource']
    points, masses, pipe = source['pointsMm'], source['chordMassKg'], source['pipe']
    if (len(temperatures_k) != len(masses)
            or not finite([gravity_fraction, pressure_fraction, *temperatures_k])
            or min(gravity_fraction, pressure_fraction) < 0
            or any(set(c) != {'id', 'pointMm'} or not isinstance(c['id'], str)
                   or not c['id'] or len(c['pointMm']) != 3 or not finite(c['pointMm'])
                   for c in requested_cuts)
            or len({c['id'] for c in requested_cuts}) != len(requested_cuts)):
        raise ValueError('Matching finite chord temperatures, load fractions and physical cuts required')
    ends = recover_tube_end_actions(element, displacements_mm_rad, equivalent_n_nmm, pressure_fraction)
    pressure = [scale(p, pressure_fraction) for p in source['pressureVertexForcesN']]
    EA = pipe['elasticModulusMpa'] * pipe['areaMm2']
    EI = pipe['elasticModulusMpa'] * pipe['inertiaMm4']
    GJ = pipe['shearModulusMpa'] * pipe['torsionMm4']
    chords = []
    # The tip action is the loaded-model action, so include its pA completion.
    # Starting with nominal-wall action instead would require omitting that pA.
    tip = ends[1]['jointOnLoadedModelWrenchN_Nmm']
    downstream_f, downstream_m = add(tip[:3], pressure[-1]), tip[3:]
    for k in reversed(range(len(masses))):
        a, b = points[k:k + 2]
        length = math.dist(a, b)
        tangent = scale(sub(b, a), 1 / length)
        q = [0., 0., -masses[k] * 9.81 * gravity_fraction / length]
        f0 = add(downstream_f, scale(q, length))
        m0 = add(add(downstream_m, cross(sub(b, a), downstream_f)),
                 cross(scale(tangent, length / 2), scale(q, length)))
        chords.append({'length': length, 't': tangent, 'q': q, 'f0': f0, 'm0': m0})
        downstream_f, downstream_m = add(f0, pressure[k]), m0
    chords.reverse()
    root = ends[0]['jointOnLoadedModelWrenchN_Nmm']
    root_residual = add(root, downstream_f + downstream_m)
    if (norm(root_residual[:3]) > 1e-7 or norm(root_residual[3:]) > 1e-4):
        raise ValueError('Recovered tube section resultants fail loaded-model equilibrium')

    def physical_motion(offset, end_index):
        u, rotation = displacements_mm_rad[offset:offset + 3], displacements_mm_rad[offset + 3:offset + 6]
        arm = sub(element['physicalEndPointsMm'][end_index], element['masterPointsMm'][end_index])
        return add(u, cross(rotation, arm)), rotation

    u, rotation = physical_motion(0, 0)
    vertices, recovered, cuts = [u + rotation], [], {}
    for k, chord in enumerate(chords):
        length, t, q, f0, m0 = (chord[key] for key in ['length', 't', 'q', 'f0', 'm0'])

        def compliance(moment):
            parallel = scale(t, dot(moment, t))
            return add(scale(sub(moment, parallel), 1 / EI), scale(parallel, 1 / GJ))

        txf, txq = cross(t, f0), cross(t, q)
        # Coefficients below already include L**order: normalised xi=s/L.
        rotation_power = [rotation, scale(compliance(m0), length),
                          scale(compliance(txf), -length ** 2 / 2),
                          scale(compliance(txq), length ** 3 / 6)]
        strain = dot(f0, t) / EA + pipe['alphaPerK'] * temperatures_k[k]
        translation_power = [u, scale(add(cross(rotation, t), scale(t, strain)), length),
                             scale(add(cross(compliance(m0), t), scale(t, -dot(q, t) / EA)), length ** 2 / 2),
                             scale(cross(compliance(txf), t), -length ** 3 / 6),
                             scale(cross(compliance(txq), t), length ** 4 / 24)]
        translation_controls = bernstein_controls(translation_power)
        rotation_controls = bernstein_controls(rotation_power)
        recovered.append({'translationPowerMm': translation_power, 'rotationPowerRad': rotation_power,
                          'continuousTranslationUpperBoundMm': max(map(norm, translation_controls)),
                          'continuousRotationUpperBoundRad': max(map(norm, rotation_controls))})
        for cut in requested_cuts:
            fraction = dot(sub(cut['pointMm'], points[k]), t) / length
            projected = add(points[k], scale(t, fraction * length))
            if -1e-9 <= fraction <= 1 + 1e-9 and math.dist(projected, cut['pointMm']) < 1e-7:
                fraction = min(1., max(0., fraction))
                motion = evaluate_power(translation_power, fraction) + evaluate_power(rotation_power, fraction)
                if cut['id'] in cuts and norm(sub(cuts[cut['id']]['motionMmRad'], motion)) > 1e-7:
                    raise ValueError('Requested tube cut has incompatible recovered motions')
                cuts[cut['id']] = {'pointMm': cut['pointMm'], 'chordIndex': k, 'fraction': fraction,
                                   'motionMmRad': motion}
        u, rotation = evaluate_power(translation_power, 1.), evaluate_power(rotation_power, 1.)
        vertices.append(u + rotation)
    wanted_u, wanted_rotation = physical_motion(6, 1)
    compatibility = sub(u + rotation, wanted_u + wanted_rotation)
    if norm(compatibility[:3]) > 1e-7 or norm(compatibility[3:]) > 1e-9:
        raise ValueError('Recovered tube motion fails solved endpoint compatibility')
    return {'verticesMmRad': vertices, 'chords': recovered, 'requestedCuts': cuts,
            'endpointCompatibilityResidualMmRad': compatibility,
            'rootEquilibriumResidualN_Nmm': root_residual,
            'maximumVertexTranslationMm': max(norm(v[:3]) for v in vertices),
            'continuousTranslationUpperBoundMm': max(c['continuousTranslationUpperBoundMm'] for c in recovered),
            'continuousRotationUpperBoundRad': max(c['continuousRotationUpperBoundRad'] for c in recovered)}
