import argparse
from hashlib import sha256
from html import escape
import json
from pathlib import Path
import subprocess


study_directory = Path(__file__).resolve().parent
repo_root = study_directory.parents[3]
parser = argparse.ArgumentParser()
parser.add_argument('--source', type=Path, default=repo_root, help='Source checkout')
parser.add_argument('--bundle', type=Path, help='Saved design snapshot or document containing its design')
parser.add_argument('--output', type=Path, default=study_directory)
parser.add_argument('--check', action='store_true', help='Verify the retained JSON and section')
args = parser.parse_args()
identities = {}


def source_bytes(path):
    raw = (args.source / path).read_bytes()
    identities[path] = sha256(raw).hexdigest()
    return raw


def read(path):
    return json.loads(source_bytes(path))


def item(rows, ident):
    return next(row for row in rows if row['id'] == ident)


def overlap(a, b):
    return max(0, min(a[1], b[1]) - max(a[0], b[0]))


def interval(row):
    return [row['centre'] - row['width'] / 2, row['centre'] + row['width'] / 2]


compiler_entry = 'scripts/compile-current-design.ts'
for path in (compiler_entry, 'compiler/reference-house/current-design/georgian-source.ts',
             'compiler/reference-house/georgian/layout-revision.ts'):
    source_bytes(path)
nominal = json.loads(subprocess.check_output(
    ['node', '--import', 'tsx', compiler_entry, '--read-georgian-source'], cwd=args.source))
if args.bundle:
    document = json.loads(args.bundle.read_text())
else:
    proof_path = 'project/had/studies/north-corridor/proof.ts'
    document = json.loads(subprocess.check_output(['node', '--import', 'tsx', proof_path, '--design'], cwd=args.source))
design = document.get('design', document)
assert design['schema'] == 'current-design/1' and design['source']['id'] == 'SPECIMEN-NORTH-CORRIDOR'
upper = design['storeys']['FIRST']['partitions']
cap_wall = item(upper, 'FIRST/north-corridor-east-cap')
hall_wall = item(upper, 'FIRST/north-corridor-wall')
cap_x, cap_south = cap_wall['from']
assert cap_wall['to'] == hall_wall['to'] == [cap_x, hall_wall['from'][1]]
cut = cap_wall['to'][1]
cap_width = item(design['assemblies'], design['assemblyRefs']['partition'])['depthMm']
assert cut > cap_south and cap_width > 0
occupied_entry = 'project/had/studies/current-house.mjs'
source_bytes(occupied_entry)
occupied_result = json.loads(subprocess.check_output(['node', occupied_entry], cwd=args.source))
assert occupied_result['id'] == 'HAD-SERVICES-02'
occupied = occupied_result['model']
grid = read('project/str/studies/current-house-grid.json')
floor = read('project/str/studies/physical-slab-join.json')
services = read('project/mat/studies/whole-house-service-baseline.json')
assert nominal['source']['id'] == 'RH-LAYOUT-REVISION-02'
nominal_ground = design['storeys']['GROUND']
cap = [cap_x - cap_width / 2, cap_x + cap_width / 2]
ground_at_cut = [wall['id'] for wall in nominal_ground['partitions']
                 if min(wall['from'][1], wall['to'][1]) <= cut <= max(wall['from'][1], wall['to'][1])]
kitchen = item(nominal_ground['rooms'], 'GROUND/G-KITCHEN')['boxes'][0]
spine = item(nominal_ground['partitions'], 'GROUND/service-spine')
pantry = item(nominal_ground['partitions'], 'GROUND/pantry-north')

west_upper = item(occupied['upperWalls'], 'rear-divider')
west_lower = item(occupied['groundWalls'], 'loggia-east-weather')
west_core = west_lower['structuralCore']
assert west_upper['structuralCore'] == west_core
west_axis = west_lower['a'][0]
assert west_lower['a'][1] <= cut <= west_lower['b'][1] and not west_lower['holes']
east_axis = floor['inner_axis_rectangle_mm'][2]
west_exterior_axis = floor['inner_axis_rectangle_mm'][0]
exterior_core_half = occupied['envelope'] - occupied['finishRewind']['dry']['total'] - west_exterior_axis
east_core = [east_axis - exterior_core_half, east_axis + exterior_core_half]
east_windows = [interval(row) for row in occupied['openings']['GROUND'] if row['wall'] == 'outer-east']
east_opening_at_cut = next((extent for extent in east_windows if extent[0] <= cut <= extent[1]), None)
nearest_opening = min(abs(cut - edge) for extent in east_windows for edge in extent)

slab_x = [floor['inner_axis_rectangle_mm'][0], east_axis]
slab_z = [occupied['sections']['firstFloorRC'][face] for face in ('bottom', 'top')]
floor_depth = item(nominal['assemblies'], nominal['assemblyRefs']['intermediate-floor'])['depthMm']
ceiling_z = nominal['storeys']['FIRST']['elevationMm'] - floor_depth
trunk = item(services['trunks'], 'ground-rear-east')
width, depth = trunk['ordinaryBand']
points = trunk['selected3DProfile']
segments = [(a, b) for a, b in zip(points, points[1:])
            if a[0] == b[0] and a[2] == b[2] and min(a[1], b[1]) < cut < max(a[1], b[1])]
assert len(segments) == 1 and segments[0][0][2] == trunk['axisZ']
pt = segments[0][0]
trunk_x = [pt[0] - width / 2, pt[0] + width / 2]
trunk_z = [pt[2] - depth / 2, pt[2] + depth / 2]


def girder_result(ident, seat, at):
    beam = grid['girders'][ident]
    assert beam['axis'] == 'y' and beam['extent'][0] < cut < beam['extent'][1]
    beam_x = [beam['datum'] - beam['width'] / 2, beam['datum'] + beam['width'] / 2]
    pair = [max((h for h in beam['heads'] if h['u'] < cut), key=lambda h: h['u']),
            min((h for h in beam['heads'] if h['u'] > cut), key=lambda h: h['u'])]
    assert all(item(grid['heads'], h['id'])['siteResistance'] is None for h in pair)
    return {'id': ident, 'x': beam_x, 'z': beam['z'], 'headPair': [[h['id'], h['u']] for h in pair],
            'seatProjectionOverlap': overlap(beam_x, seat), 'seatAxisOffset': at - beam['datum'],
            'nearAndFarHeadDistances': [cut - pair[0]['u'], pair[1]['u'] - cut], 'acceptedContact': None}


east_girder = girder_result('outer-E', east_core, east_axis)
west_girder = girder_result('loggia-E', west_core, west_axis)
# The 52 mm premise is the supplied adverse comparison for two H12 bars per face
# normal to this section at 50 mm outer cover. It is not an existing mat schedule.
adverse_cover, h12_two_layers = 50, 2 * 12
between_bars = slab_z[1] - slab_z[0] - 2 * (adverse_cover + h12_two_layers)
results = {'nominalComparisonSource': nominal['source']['id'], 'sourcesSha256': identities,
           'occupiedInputsGitBlobs': occupied_result['inputs'],
           'cutY': cut, 'state': 'held',
           'nominalCandidate': {'sourceId': design['source']['id'], 'capX': cap,
                                'capY': [cap_south, cut], 'capCoreAndResistance': None,
                                'capLineLoadPickup': None, 'groundKitchen': kitchen,
                                'lowerPartitionsAtCut': ground_at_cut,
                                'capSourceId': cap_wall['id'], 'collectorSourceId': hall_wall['id'],
                                'nearestSpineEndpoint': spine['to'], 'pantryNorthStart': pantry['from'],
                                'sameBasisNorthCorridorCollector': None,
                                'missing': 'Locate a nominal interior receiver with a continuous lower load path. Bind support along the full cap base, the load pickup connection to the collector, both finite end nodes and the full crossing section.'},
           'occupiedComparison': {'sourceId': occupied_result['id'], 'sameBasisAsNominalCandidate': False,
                                  'grossAxes': [west_axis, east_axis],
                                  'axisSpan': east_axis - west_axis, 'clearBetweenCoreFaces': east_core[0] - west_core[1],
                                  'westReceiver': {'coreX': west_core, 'wallY': [west_lower['a'][1], west_lower['b'][1]],
                                                   'planOverlapWithSlab': overlap(slab_x, west_core), 'below': west_girder},
                                  'eastReceiver': {'coreX': east_core, 'nearestWindowEdgeDistance': nearest_opening,
                                                   'openingAtCut': east_opening_at_cut,
                                                   'planOverlapWithSlab': 0 if east_opening_at_cut else overlap(slab_x, east_core),
                                                   'below': east_girder},
                                  'retainedConcreteZ': slab_z, 'steelInsertBetweenMatsAdverseComparison': between_bars,
                                  'steelInsertCoverAssumptionAdverse': adverse_cover,
                                  'steelInsertIsFormedOpening': False, 'actualBarPaths': None,
                                  'trunkX': trunk_x, 'trunkZ': trunk_z,
                                  'slabSoffitToTrunkTopNominal': slab_z[0] - trunk_z[1],
                                  'slabSoffitToCeilingNominal': slab_z[0] - ceiling_z,
                                  'missing': 'Actual longitudinal and transverse reinforcement paths through the two finite end nodes and combined declared signed actions; developed cap pickup, bar placement and trunk/ceiling coordination. The clear between mats is concrete, not an existing slot.'},
           'separateTimberComparison': {'nominalFinishDeckFramingServicesCeilingDepths': [20, 22, 238, 55, 15],
                                        'framingZ': [3170, 3408], 'assembly': None, 'finiteSeats': None,
                                        'missing': 'Bind an independent member/connection and prove combined end seats, diaphragm, enclosure and declared loads on the nominal geometry.'}}

svg = ['<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="840" viewBox="0 0 1100 840">',
       '<rect width="1100" height="840" fill="#faf7f0"/><g font-family="sans-serif" fill="#21201d">']


def label(x, y, value, size=17):
    svg.append(f'<text x="{x}" y="{y}" font-size="{size}">{escape(value)}</text>')


def box(x, y, w, h, color, edge='#303030'):
    svg.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{color}" stroke="{edge}"/>')


def rule(x1, y1, x2, y2, color='#41413a', dashed=False):
    dash = ' stroke-dasharray="7 5"' if dashed else ''
    svg.append(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{color}" stroke-width="2"{dash}/>')


def xpx(x):
    return (x - 6950) * .185 + 60


def ypx(y):
    return 97 - (y - cut) * .081


label(45, 37, 'North corridor | east load path', 27)
label(45, 70, 'A. Nominal candidate and lower-plan readback', 20)
rule(45, ypx(cut), 1000, ypx(cut), '#9d4938', True)
rule(xpx(cap_x), ypx(cap_south), xpx(cap_x), ypx(cut), '#6f493f')
rule(xpx(pantry['from'][0]), ypx(pantry['from'][1]), xpx(pantry['to'][0]), ypx(pantry['to'][1]))
rule(xpx(spine['to'][0]), ypx(spine['to'][1]), xpx(spine['to'][0]), 210)
label(xpx(cap_x) + 10, 151, f'Cap X{cap_x:g}, {cut - cap_south:g} mm long')
label(45, ypx(cut) - 9, f'Cut at Y{cut:g}')
label(557, 185, f"Lower pantry wall begins at X{pantry['from'][0]:g} / Y{pantry['from'][1]:g}")
label(45, 230, ('No nominal internal masonry on this cut. ' if not ground_at_cut else 'Lower partition centrelines reach this cut. ')
      + 'Full cap pickup and same-basis seats are held.')

label(45, 285, 'B. Occupied RC comparison at same station | separate basis', 20)


def zpx(z):
    return 628 - z * .080


def outline_profile(x, zs, fill):
    box(xpx(x[0]), zpx(zs[1]), (x[1] - x[0]) * .185, (zs[1] - zs[0]) * .080, fill)


outline_profile([7200, east_axis], slab_z, '#ccd0cd')
outline_profile(west_core, [0, slab_z[0]], '#ccbca7')
if east_opening_at_cut is None:
    outline_profile(east_core, [0, slab_z[0]], '#ccbca7')
outline_profile(trunk_x, trunk_z, '#b5ced2')
outline_profile(west_girder['x'], west_girder['z'], '#c0c4c0')
outline_profile(east_girder['x'], east_girder['z'], '#c0c4c0')
rule(xpx(west_axis), zpx(3490), xpx(east_axis), zpx(3490), '#9d4938', True)
label(xpx(west_axis) + 55, zpx(3490) - 11, f'{east_axis - west_axis:g} mm axis span / {east_core[0] - west_core[1]:g} mm clear between cores')
rule(xpx(west_axis), zpx(ceiling_z), xpx(east_axis), zpx(ceiling_z), '#6b6b66', True)
label(236, 396, f'RC soffit +{slab_z[0]:g} / retained ceiling +{ceiling_z:g}')
label(xpx(trunk_x[0]) - 105, 432, f'Protected trunk X{trunk_x[0]:g}–{trunk_x[1]:g}')
label(xpx(trunk_x[0]) - 105, 455, f'+{trunk_z[0]:g}–{trunk_z[1]:g}, {slab_z[0] - trunk_z[1]:g} mm below RC soffit')
label(207, 474, 'Loggia east masonry')
label(207, 497, f'X{west_core[0]:g}–{west_core[1]:g}')
label(755, 474, 'Outer east masonry' if east_opening_at_cut is None else 'Outer east opening')
label(755, 497, f'X{east_core[0]:g}–{east_core[1]:g}')
label(25, 704, f"Loggia-E grid heads {' / '.join(h[0] for h in west_girder['headPair'])}. Wall-to-grid contact is held.")
label(580, 704, f"Outer-E grid heads {' / '.join(h[0] for h in east_girder['headPair'])}. End seat is held.")
label(255, 551, 'Intermediate wall-to-grid integration and site response unproved')
label(45, 754, f'RC comparison reserves {between_bars:g} mm between adverse mat surfaces. The zone is concrete. Actual bar paths are held.')
label(45, 780, 'The separate timber family reserves 238 mm of framing. Member, seats and connections are held.')
svg.extend(['</g>', '</svg>'])

for name, contents in {'east-section.json': json.dumps(results, indent=2) + '\n',
                       'east-section.svg': '\n'.join(svg) + '\n'}.items():
    path = args.output / name
    if args.check:
        if path.read_text() != contents:
            raise SystemExit(f'Stale east section output: {path}')
    else:
        args.output.mkdir(parents=True, exist_ok=True)
        path.write_text(contents)
