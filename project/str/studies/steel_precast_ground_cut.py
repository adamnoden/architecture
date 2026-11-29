"""Imposed live steel/precast loggia gravity cut on the existing reference grid.

No wall-transfer, diaphragm, roof compatibility, material or site acceptance.
Only the existing grid and work-dual point-load operators are reused; no RC
floor topology, plate stiffness, contact laws or historical force receipt enters.
"""
import hashlib
import json
import math
from pathlib import Path
import sys

from joined_successor_kernel import FrameModel, cross
from joined_successor_compatibility import _grid
from vertical_rc_floor import grid_member_geometry, grid_vertical_point_terms

ROOT = Path(__file__).resolve().parents[3]
GRID_PATH = 'project/str/studies/current-house-grid.json'


def _wrench(frame, rows):
    result = [0.] * 6
    for node, row in rows.items():
        arm = cross(frame.nodes[node], row[:3])
        result = [a + b for a, b in zip(result, [*row[:3], *[a + b for a, b in zip(arm, row[3:])]])]
    return result[:3] + [n / 1000 for n in result[3:]]


def compute_ground_cut(grid, settings, actions):
    if not isinstance(grid, dict) or len(grid.get('heads', [])) != 52 or len({h['id'] for h in grid['heads']}) != 52:
        raise ValueError('Exactly52 distinct source heads required')
    law = settings['gridLaw']
    fields = {'mode','elasticModulusMPa','poissonRatio','flexuralFactor','torsionFactor','shearAreaFactor'}
    if set(settings) != {'schema','gridLaw'} or settings['schema'] != 'str-steel-ground-cut-settings/1' or set(law) != fields:
        raise ValueError('Explicit versioned grid-cut settings required')
    if law['mode'] != 'authored-linear-comparison' or any(type(law[k]) not in (int,float) or not math.isfinite(law[k]) for k in fields-{'mode'}):
        raise ValueError('Finite authored grid law required')
    if law['elasticModulusMPa'] <= 0 or not 0 <= law['poissonRatio'] < .5 or any(not 0 < law[k] <= 1 for k in ('flexuralFactor','torsionFactor','shearAreaFactor')):
        raise ValueError('Unsupported grid law domain')
    if not actions or len({a['id'] for a in actions}) != len(actions):
        raise ValueError('Unique nonempty live loggia actions required')
    frame = FrameModel()
    _grid(frame, grid, law)
    model = {'model':frame,'grid':grid,'request':{'gridLaw':law}}
    members = grid_member_geometry(model)
    routes = []
    for a in actions:
        if set(a) != {'id','wallId','permanentKn','variableKn','atXYMm'} or a['wallId'] not in ('loggia-west-weather','loggia-east-weather') or len(a['atXYMm']) != 2 or any(type(v) not in (int,float) or not math.isfinite(v) for v in [*a['atXYMm'],a['permanentKn'],a['variableKn']]) or min(a['permanentKn'],a['variableKn']) < 0:
            raise ValueError('Finite downward live action required')
        route = grid_vertical_point_terms(model, members, [*a['atXYMm'],0.])
        if route is None or 'routeKind' in route or route['memberId'] not in members:
            raise ValueError('Action outside actual finite grid-beam receivers: '+a['id'])
        if route['unitWrenchResidualKN_KNmm'] > 1e-7:
            raise ValueError('Point-load work-dual mapping lost its actual origin')
        routes.append({'actionId':a['id'],**route})
    families = {}
    for family in ('permanentKn','variableKn'):
        frame.loads = {}
        origin = [0.] * 6
        for a,r in zip(actions,routes):
            p = a[family];x,y = a['atXYMm'];f = [0.,0.,-p]
            # A vertical force has identical global wrench at every height on
            # its line. This cut imposes demand, not physical wall compatibility.
            m = cross([x,y,0.],f)
            origin = [a+b for a,b in zip(origin,[*f,*[n/1000 for n in m]])]
            for node,terms in r['terms']:frame.load(node,[-p*n for n in terms])
        mapped = _wrench(frame,frame.loads)
        raw = frame.solve()
        if set(raw['supportWrenches']) != {h['id'] for h in grid['heads']}:
            raise ValueError('Ground solve lost a named ideal head')
        support = _wrench(frame,raw['supportWrenches'])
        mapped_residual = [a-b for a,b in zip(mapped,origin)]
        head_residual = [a+b for a,b in zip(support,origin)]
        if max(map(abs,[*mapped_residual,*head_residual])) > 1e-7:
            raise ValueError('Independent origin/mapped/head wrench closure failed')
        families[family] = {'appliedDownKn':-origin[2],'originWrenchKnKnm':origin,'mappedWrenchKnKnm':mapped,
            'mappingResidualKnKnm':mapped_residual,'headEquilibriumResidualKnKnm':head_residual,
            'maximumFreeResidualKnOrKnmm':raw['maximumFreeResidualKNOrKNmm'],
            'heads':[{'id':h['id'],'xyzMm':frame.nodes[h['id']],
                'supportWrenchKnKnm':raw['supportWrenches'][h['id']][:3]+[n/1000 for n in raw['supportWrenches'][h['id']][3:]],
                'displacementMmRad':raw['displacements'][h['id']]} for h in grid['heads']],
            'displacementsMmRad':raw['displacements'],
            'headContact':{'minimumVerticalSupportKn':min(v[2] for v in raw['supportWrenches'].values()),
                'upliftRequiredHeadIds':[h['id'] for h in grid['heads'] if raw['supportWrenches'][h['id']][2] < -1e-9],
                'classificationToleranceKn':1e-9,'translationsConstrainedBilaterally':True}}

    return {'schema':'str-steel-ground-cut-result/1','status':'imposed-loggia-cut-comparison','settings':settings,
        'actions':actions,'routes':routes,'nodeCount':len(frame.nodes),'physicalMemberCount':len(members),'headCount':52,
        'families':families,'headBoundary':'ideal-bilateral-pinned-translations-at52-heads',
        'receiverRule':'Existing work-dual point receiver: closest beam centreline among actual overlapping footprints, then member ID on ties. Overlap count remains visible; this is an imposed routing rule, not lower-wall load partition.',
        'scope':'Live located loggia wall-boundary gravity through unchanged reference grid and ideal pinned heads. Local gross-wall and roof challenges are retained. No lower-wall transfer, full house mass/stiffness/compatibility, diaphragm, material strength, soil or pile acceptance.',
        'installedAcceptance':False,'completeHouseProof':False,'physicalLowerWallTransferQualified':False}


def _identities(paths):
    return {p:hashlib.sha256((ROOT/p).read_bytes()).hexdigest() for p in paths}


def main():
    request = json.load(sys.stdin)
    if set(request) != {'schema','sourceSHA256','settings','actions','liveCaseDigest'} or request['schema'] != 'str-steel-ground-cut-request/1':
        raise ValueError('Versioned live cut request required')
    expected = request['sourceSHA256']
    actual_imports = {str(Path(m.__file__).resolve().relative_to(ROOT)) for m in list(sys.modules.values())
        if getattr(m,'__file__',None) and Path(m.__file__).resolve().is_relative_to(ROOT/'project/str/studies') and Path(m.__file__).suffix=='.py'}
    required = actual_imports | {GRID_PATH,'project/str/studies/structural-linear.py'}
    if set(expected) != required or expected != _identities(required):
        raise ValueError('Complete actual imported method/grid source identities required')
    result = compute_ground_cut(json.loads((ROOT/GRID_PATH).read_text()),request['settings'],request['actions'])
    if expected != _identities(required):raise ValueError('Ground cut source changed during solve')
    print(json.dumps({'schema':'str-steel-ground-cut-response/1','liveCaseDigest':request['liveCaseDigest'],
        'sourceSHA256':expected,'result':result},separators=(',',':')))


if __name__ == '__main__':
    main()
