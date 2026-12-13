"""Challenge the candidate's explicit result independently of its receipts."""
from dataclasses import replace
import hashlib
import json
import math
from pathlib import Path
import runpy
import sys

base = Path(sys.argv[1]).resolve()
expected_digests = json.loads(Path(sys.argv[2]).read_bytes())
study = base / 'project/str/studies'
sys.path.insert(0, str(study))

import roof_bracing_result as result


def serial(value):
    return json.dumps(value, separators=(',', ':'), allow_nan=False).encode()


def sha(value):
    return hashlib.sha256(serial(value)).hexdigest()


def compare(label, runs):
    high = runs[0].request.pitched_frame
    rows = []
    vertical = []
    couples = []
    residual = 0.0
    identities = set()
    for run in runs:
        assert run.request.pitched_frame == high
        for case in run.cases:
            identities.add((run.identity, case.wind))
            rows.append([int(run.request.interior_delivery), case.wind, case.displacement,
                         sorted(case.member_forces.items()), sorted(case.corner_reactions.items()),
                         case.roof_moment, sorted(case.floor_loads.items())])
            if high:
                vertical.append(sorted(case.vertical_loads.items()))
                couples.append(sorted(case.heel_couples.items()))
                for axis in range(2):
                    balance = sum(load * point[axis] / 1000 for point, load in case.vertical_loads.items())
                    balance += sum(couple[axis] for couple in case.heel_couples.values())
                    residual = max(residual, abs(balance - case.roof_moment[axis]))
    assert len(identities) == len(rows), label
    assert sha(rows) == expected_digests[label]['cases'], label
    if high:
        assert expected_digests[label]['columns']['loads'] == sha(vertical), label
        assert expected_digests[label]['columns']['couples'] == sha(couples), label
        assert residual < .0001, (label, residual)
    print(f'{label}: {len(rows)} exact cases, complete identities, pitched moment residual {residual:.8g}')


def rejects_mutation(action, error, label):
    try:
        action()
    except error:
        print(label)
        return
    raise AssertionError(label)


solver = result.RoofBracingSolver()
nominal = solver.nominal
for i, label in enumerate(('actual', 'control', 'space')):
    compare(label, nominal.runs[2*i:2*i+2])

def demand_perturbations():
    geometry = nominal.geometry
    meta = {
        'allUpperRodsAndFloorCompliant': (10000, 10000, .65, .6),
        'allCompressionBearings': (250000, 250000, 1., 1.),
        'outerRodCourtBearing': (10000, 250000, .65, .6),
        'outerBearingCourtRod': (250000, 10000, .65, .6),
        'oppositeHalfLifted': (10000, 250000, .65, .6),
    }
    for name, (low, high, ring, ridge) in meta.items():
        springs = tuple(
            (q, low if (q[0] < 6000 if name == 'oppositeHalfLifted'
                        else min(q) == geometry.lower_axis or max(q) == geometry.upper_axis) else high)
            for q in sorted(geometry.upper_supports)
        )
        runs = tuple(solver.solve(result.SolveRequest(False, inside, True, springs, ring, ridge))
                     for inside in (False, True))
        compare(name, runs)
    control = nominal.runs[4]
    near = (
        ('near-spring', replace(control.request, upper_springs=((min(geometry.upper_supports), 40000.00001),))),
        ('near-ring', replace(control.request, ring_plan_ei=math.nextafter(1., 2.))),
        ('near-ridge', replace(control.request, ridge_stiffness=math.nextafter(1., 2.))),
    )
    near_runs = []
    for name, request in near:
        run = solver.solve(request)
        assert run.identity != control.identity
        assert run.cases is not control.cases
        compare(name, (run,))
        near_runs.append(run)
    assert len({r.identity for r in [control, *near_runs]}) == 4
    assert near_runs[0].cases[0].displacement != control.cases[0].displacement
    print('One near spring and one-ULP ring and ridge changes each execute distinct request')
    compare('space', nominal.runs[4:6])


demand_perturbations()
first = nominal.pitched[0]
point, axis = next(iter(first.floor_loads))
rejects_mutation(lambda: first.floor_loads.__setitem__((point, axis), 0), AttributeError,
                 'Consumer floor mapping cannot mutate original or later consumer')
action = next(iter(first.outer_rafter_actions.values()))
rejects_mutation(lambda: action[0][1][0].__setitem__(0, (0, 0)), AttributeError,
                 'Consumer nested rafter action cannot mutate original or later consumer')
rejects_mutation(lambda: nominal.geometry.welded_network['sections']['primary'].__setitem__('I', 0),
                 AttributeError, 'Consumer nested geometry cannot mutate original or later consumer')
compare('space', nominal.runs[4:6])

# Measure the floor equilibrium check itself with an explicit adversarial
# load rather than relying solely on receipt equality.
reactions = runpy.run_path(str(study / 'current-house-membrane-reactions.py'))
changed_floor = dict(first.floor_loads)
changed_floor[point, axis] += 2500.
bad_case = replace(first, floor_loads=changed_floor)
bad_run = replace(nominal.runs[4], cases=(bad_case, *nominal.runs[4].cases[1:]))
bad_nominal = replace(nominal, runs=(*nominal.runs[:4], bad_run, nominal.runs[5]))
try:
    reactions['check_membrane_reactions'](bad_nominal, 'check')
except AssertionError as error:
    assert isinstance(error.args[0], tuple) and error.args[0][0] >= .05 and error.args[0][1] == 0, error
    print(f'Corrupted floor case fails own equilibrium before receipt: {error.args[0]}')
else:
    raise AssertionError('Corrupted floor load passed equilibrium')
reactions['check_membrane_reactions'](nominal, 'check')

# Existing evidence must stop when any current transitive source changes.
source = study / 'structural-linear.py'
old = source.read_bytes()
try:
    source.write_bytes(old + b'\n')
    rejects_mutation(nominal.verify_sources, ValueError, 'Stale transitive method invalidates immutable result')
finally:
    source.write_bytes(old)
