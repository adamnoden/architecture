"""Printable transverse section and face details from the MAT damp-break replay."""
from html import escape


INK = '#243633'
SECONDARY = '#45544e'
RULE = '#bfc6ba'
WATER = '#006678'
FAULT = '#a03e29'
BRICK = '#eaddcb'
BED = '#d2c1ab'
SLATE = '#40515b'
GLASS = '#eee9da'


def elevation(z):
    return f'{z:+g}' if z else '0'


def damp_break_plate(result, *, perpend_applicability=None):
    """All physical geometry and written dimensions come from one result."""
    svg = [
        '<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297" role="img" aria-labelledby="title desc">',
        '<title id="title">South courtyard wall damp break</title>',
        '<desc id="desc">An A3 section and two full-size details comparing the south-court tray and outer damp break at a formed weep.</desc>',
        '<defs>',
        '<pattern id="concrete" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="#e3e6e3"/><path d="M0 5 5 0" stroke="#b6c0b9" stroke-width=".18"/></pattern>',
        f'<marker id="water" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0 6 3 0 6Z" fill="{WATER}"/></marker>',
        '</defs>',
        '<rect width="420" height="297" fill="#fff"/>',
        f'<g font-family="Liberation Sans, Arial, sans-serif" fill="{INK}">',
    ]

    def label(x, y, words, size=3.4, *, fill=INK, align='start', bold=False):
        weight = 'bold' if bold else 'normal'
        svg.append(f'<text x="{x:g}" y="{y:g}" font-size="{size:g}" text-anchor="{align}" '
                   f'font-weight="{weight}" fill="{fill}">{escape(words)}</text>')

    def path(points, stroke=INK, width=.28, *, dash=None, arrow=False, fill='none'):
        coords = ' '.join(f'{x:g},{y:g}' for x, y in points)
        dash_attr = f' stroke-dasharray="{dash}"' if dash else ''
        marker = ' marker-end="url(#water)"' if arrow else ''
        svg.append(f'<polyline points="{coords}" stroke="{stroke}" stroke-width="{width:g}" '
                   f'fill="{fill}" stroke-linejoin="round"{dash_attr}{marker}/>')

    def rectangle(left, top, right, bottom, fill, stroke=INK, width=.22):
        svg.append(f'<rect x="{left:g}" y="{top:g}" width="{right-left:g}" height="{bottom-top:g}" '
                   f'fill="{fill}" stroke="{stroke}" stroke-width="{width:g}"/>')

    def vertical_dimension(x, start, end, guide, colour=SECONDARY):
        path([(guide, start), (x + 1.1, start)], colour, .19)
        path([(guide, end), (x + 1.1, end)], colour, .19)
        path([(x, start), (x, end)], colour, .19)
        for y in (start, end):
            path([(x - .8, y + .8), (x + .8, y - .8)], colour, .24)

    def hatch(yp, zp, y_lo, y_hi, z_lo, z_hi, fill):
        rectangle(yp(y_lo), zp(z_hi), yp(y_hi), zp(z_lo), fill)

    def band(yp, zp, low, high, case):
        z_low, z_high = case['bandZ_mm']
        hatch(yp, zp, low, high, z_low, z_high, BRICK)
        for layer in case['layers']:
            z_low, z_high = layer['z_mm']
            material = layer['material'].lower()
            fill = SLATE if 'slate' in material else BED if 'bed' in material or 'mortar' in material else BRICK
            hatch(yp, zp, low, high, z_low, z_high, fill)

    def metal(yp, zp, y_stations, case):
        z_stations = case['invertZ_mm']
        thickness = case['gauge_mm']
        upper = [(yp(y), zp(z)) for y, z in zip(y_stations, z_stations)]
        lower = [(yp(y), zp(z - thickness)) for y, z in zip(y_stations, z_stations)]
        path([*upper, *reversed(lower), upper[0]], WATER, .18, fill=WATER)

    def scale_bar(x, y, scale):
        size = 50 / scale
        rectangle(x, y, x + size, y + 1.1, INK)
        rectangle(x + size, y, x + 2 * size, y + 1.1, '#fff')
        for length in (0, 50, 100):
            label(x + length / scale, y + 5.4, str(length), 2.7, align='middle')
        label(x + 100 / scale + 4, y + 5.4, 'mm', 2.7)

    if result['status'] == 'withdrawn':
        label(14, 29, 'South courtyard wall damp break', 8.5, bold=True)
        label(14, 42, 'Section withdrawn after the input geometry changed.', 4, bold=True)
        label(14, 51, result['reason'])
        return '\n'.join([*svg, '</g>', '</svg>', ''])

    cases = result['cases']
    candidate = cases['candidate']
    rear, root, face, tip = result['sectionY_mm']
    cavity_back, _ = result['cavityY_mm']
    core_inner, _ = result['coreY_mm']
    beam_inner, beam_outer = result['beamY_mm']
    header_inner, header_outer = result['inner']['headerY_mm']
    room_finish = result['inner']['roomFinishY_mm']
    inner_low, inner_high = result['inner']['bandZ_mm']
    landing = result['landingZ_mm']
    back_turn = result['backTurnTopZ_mm']
    clear_width, clear_height = result['spoutClearWidthHeight_mm']

    label(14, 19, 'OVID’S HOUSE', 3.3, bold=True)
    label(406, 19, 'REFERENCE HOUSE / MATERIAL STUDY', 3.1, align='end')
    label(14, 34, 'South courtyard wall damp break', 8.5, bold=True)
    label(14, 43, f"Cut at X{result['stationX_mm']:g} through the west tray wing. Elevations in mm relative to FFL 0.")
    path([(14, 51), (406, 51)], RULE)
    label(14, 60, 'A  TRANSVERSE SECTION', 3.9, bold=True)
    label(198, 60, 'B  LOWERED BAND', 3.9, bold=True)
    label(306, 60, 'C  OVERLAP CONTROL', 3.9, bold=True)
    label(14, 67, '1:5 at A3', 3, fill=SECONDARY)
    label(198, 67, '1:1 at A3', 3, fill=SECONDARY)
    label(306, 67, '1:1 at A3', 3, fill=SECONDARY)

    # Cut through the fixed assembly. The top and bottom of the drawing crop
    # the wall and concrete; they do not define the assembly's extent.
    yp = lambda y: 26 + (y - beam_inner) / 5
    zp = lambda z: 175 - z / 5
    z_top = back_turn + 30
    z_bottom = inner_low - 32
    _, band_high = candidate['bandZ_mm']
    _, slab_top = result['groundSlabZ_mm']
    hatch(yp, zp, beam_inner, beam_outer, z_bottom, slab_top, 'url(#concrete)')
    hatch(yp, zp, core_inner, rear, inner_low, z_top, BRICK)
    hatch(yp, zp, rear, cavity_back, inner_low, z_top, GLASS)
    hatch(yp, zp, root, face, inner_low, z_top, BRICK)
    hatch(yp, zp, header_inner, header_outer, inner_low, inner_high, BED)
    band(yp, zp, root, face, candidate)
    _, root_invert, face_invert, _ = candidate['invertZ_mm']
    mouth = [(yp(root), zp(root_invert + clear_height)),
             (yp(face), zp(face_invert + clear_height)),
             (yp(face), zp(band_high)),
             (yp(root), zp(band_high))]
    path([*mouth, mouth[0]], 'none', fill='#fff')
    path(mouth[:2], SECONDARY, .20, dash='1.3 .75')
    path([(yp(room_finish), zp(z_top)), (yp(room_finish), zp(0))], width=.55)
    path([(yp(beam_inner - 18), zp(0)), (yp(room_finish), zp(0))])
    landing_run = result['landingRun_mm']
    landing_drop = result['landingDrop_mm']
    drawn_landing_run = min(landing_run, 144)
    drawn_landing_end = landing - landing_drop * drawn_landing_run / landing_run
    path([(yp(face), zp(landing)), (yp(face + drawn_landing_run), zp(drawn_landing_end))], width=.55)
    path([(yp(rear), zp(back_turn)), (yp(rear), zp(candidate['invertZ_mm'][0]))], WATER, .44)
    metal(yp, zp, (rear, root, face, tip), candidate)
    path([(yp(cavity_back + 24), zp(back_turn - 31)), (yp(cavity_back + 24), zp(candidate['invertZ_mm'][1] + 16))],
         WATER, .45, dash='1.4 1.0', arrow=True)
    path([(yp(tip + 2), zp(candidate['invertZ_mm'][-1] - 8)), (yp(tip + 54), zp(landing + 18))],
         WATER, .45, dash='1.4 1.0', arrow=True)
    label(20, 128, 'ROOM', 3.1, bold=True)
    label(150, 128, 'COURT', 3.1, bold=True)
    landing_grade = landing_run / landing_drop if landing_drop else None
    grade_text = f' · 1:{landing_grade:g}' if landing_grade else ''
    label(143, zp(landing) - 2, f'Landing {elevation(landing)}{grade_text}', 3, fill=SECONDARY)
    label(143, zp(landing) + 10, f'Y{face:g} / Z{elevation(landing)}', 3, fill=FAULT)
    label(143, zp(landing) + 15, 'Wall meets landing', 3, fill=FAULT)
    path([(141, zp(landing) + 9), (yp(face), zp(landing))], FAULT, .24, dash='1.2 .8')
    path([(yp(root) - 3, zp(slab_top) + 2), (yp(rear) + 3, zp(slab_top) + 2)],
         FAULT, .32, dash='1.2 .8')
    label(149, 204, 'Potential wet path', 2.9, fill=FAULT)
    label(149, 209, 'at RC and lower wall', 2.9, fill=FAULT)
    path([(146, 207), (yp(root) - 3, zp(slab_top) + 2)], FAULT, .24, dash='1.2 .8')
    label(22, zp(0) - 2, 'FFL 0', 3, fill=SECONDARY)
    path([(54, 76), (yp(rear) - 2, 76), (yp(rear), zp(back_turn))], SECONDARY, .2)
    label(15, 77, f'{elevation(back_turn)} tray back turn', 3.1)
    label(16, 201, 'Bonded-brick comparator', 3.1, bold=True)
    label(16, 206, f'{elevation(inner_low)} to {elevation(inner_high)}', 3, fill=SECONDARY)
    path([(59, 200), (yp(header_inner), zp((inner_low + inner_high) / 2))], SECONDARY, .2)
    label(22, 221, 'Shared RC below the wall', 3.1)
    path([(63, 220), (75, 220), (75, zp(slab_top) + 4)], SECONDARY, .2)
    label(155, 146, 'Open discharge', 3, fill=WATER)
    outside = result['perpendComparison']['spoutOutsideWidthBeforeBendsOrWeld_mm']
    label(155, 151, f'{clear_width:g} × {clear_height:g} mm clear', 3, fill=WATER)
    label(155, 156, f'{outside:g} mm outer width', 2.85, fill=WATER)
    label(151, 115, 'B', 3.6, bold=True)
    path([(149, 116), (yp(face) + 2, zp(band_high))], SECONDARY, .24)
    label(112, 74, f'{root-cavity_back:g} mm drained cavity', 3, align='middle')
    path([(yp(cavity_back) + .8, 76), (yp(root) - .8, 76)], SECONDARY, .22)
    bypass = result['deliberateMortarBypass']
    if bypass['contactsInnerCavityBoundary']:
        bypass_left = root - bypass['projectionFromOuterLeaf_mm']
        bridge_y = 88
        path([(yp(bypass_left), bridge_y), (yp(root), bridge_y)], FAULT, .65, dash='1.2 .65')
        path([(yp(root) + 1, bridge_y), (150, bridge_y)], FAULT, .22, dash='1.2 .65')
        label(152, bridge_y, f'{bypass["projectionFromOuterLeaf_mm"]:g} mm mortar bridge', 2.85, fill=FAULT)
        label(152, bridge_y + 5, 'Failure replay · level indicative', 2.7, fill=FAULT)
    scale_bar(162, 66, 5)

    # Full-size, identically cropped local sections make the millimetre-scale
    # collision legible without exaggerating material geometry.
    top_cut = max(case['invertZ_mm'][2] for case in cases.values()) + 8
    slate_layers = [layer['z_mm'] for layer in candidate['layers'] if layer['material'] == 'slate']
    bottom_cut = min([layer[0] for layer in slate_layers] + [candidate['bandZ_mm'][1]]) - 4

    def face_detail(left, case, colour, blocked):
        outside = 13
        yp = lambda y: left + 35 + (y - face)
        zp = lambda z: 78 + top_cut - z
        z_band_low, z_band_high = case['bandZ_mm']
        face_invert = case['invertZ_mm'][2]
        start_y = face - 35
        z_start = face_invert + (case['invertZ_mm'][1] - face_invert) * (face - start_y) / (face - root)
        cropped_case = {**case, 'invertZ_mm': [z_start, face_invert, case['invertZ_mm'][-1]]}
        hatch(yp, zp, start_y, face, max(z_band_low, bottom_cut), z_band_high, BED)
        for layer in case['layers']:
            low, high = layer['z_mm']
            if high > bottom_cut:
                fill = SLATE if 'slate' in layer['material'].lower() else BED
                hatch(yp, zp, start_y, face, max(low, bottom_cut), high, fill)
        metal(yp, zp, (start_y, face, tip), cropped_case)
        path([(yp(face), zp(z_band_high)), (yp(face + outside), zp(z_band_high))], colour, .24)
        underside = face_invert - case['gauge_mm']
        if blocked:
            contact_y = max(start_y, face - (z_band_high - underside) / ((z_start - face_invert) / (face - start_y)))
            path([(yp(contact_y), zp(z_band_high)), (yp(face), zp(underside)),
                  (yp(face), zp(z_band_high)), (yp(contact_y), zp(z_band_high))], FAULT, .2, fill=FAULT)
            path([(yp(face - 14), zp(face_invert + 2)), (yp(face - 1), zp(face_invert + 1))],
                 FAULT, .45, dash='1.2 1')
        else:
            path([(yp(face - 12), zp(face_invert + 2)), (yp(tip + 2), zp(case['invertZ_mm'][-1] + 1)),
                  (yp(tip + 5), zp(case['invertZ_mm'][-1] - 6))], WATER, .45, arrow=True)
            vertical_dimension(yp(face + outside), zp(underside), zp(z_band_high), yp(face + 5), colour)
        label(left + 52, 84, f'{elevation(face_invert)} invert', 3.2, fill=colour, bold=True)
        label(left + 52, 91, f'{case["gauge_mm"]:g} mm metal', 3.1)
        label(left + 52, 98, f'{elevation(z_band_high)} band top', 3.1)
        outcome = f'{-case["faceGap_mm"]:g} mm overlap' if blocked else f'{case["faceGap_mm"]:g} mm clear'
        label(left + 52, 108, outcome, 3.5, fill=colour, bold=True)
        label(left + 52, 115, 'at wall face', 3, fill=SECONDARY)
        path([(left + 51, 107), (yp(face + outside), zp((z_band_high + underside) / 2))], colour, .22)

    face_detail(198, candidate, WATER, False)
    face_detail(306, cases['overlap'], FAULT, True)
    if slate_layers:
        label(250, 133, 'Slate trial', 3.1, bold=True)
        for row, (low, high) in enumerate(reversed(slate_layers)):
            label(250, 140 + row * 6, f'{elevation(low)} to {elevation(high)}', 3)
            y = 78 + top_cut - (low + high) / 2
            path([(248, 139 + row * 6), (236, y), (233, y)], SECONDARY, .19)
    scale_bar(198, 169, 1)
    label(406, 174.4, 'Print at actual size.', 2.9, fill=SECONDARY, align='end')

    path([(198, 180), (406, 180)], RULE)
    label(198, 187, 'OUTLET CLEARANCES', 3.3, bold=True)
    label(335, 187, 'Face invert', 3.1, align='end')
    label(361, 187, 'Band top', 3.1, align='end')
    label(383, 187, 'Face gap', 3.1, align='end')
    label(406, 187, 'Min. gap', 3.1, align='end')
    rows = [
        ('Baseline comparison', cases['baseline']),
        ('Lowered-band comparison', candidate),
        ('Lowered band under adverse set-out', cases['adverse']),
        ('Lowered band with thicker layers and metal', cases['layerSensitivity']),
        ('Face contact control', cases['contact']),
        ('Tip contact control', cases['tipContact']),
        ('Overlap control (C)', cases['overlap']),
    ]
    for row, (name, case) in enumerate(rows):
        y = 193 + row * 5.4
        gap = case['faceGap_mm']
        minimum = case['governingGap_mm']
        label(198, y, name, 3)
        label(335, y, elevation(case['invertZ_mm'][2]), 3, align='end')
        label(361, y, elevation(case['bandZ_mm'][1]), 3, align='end')
        label(383, y, f'{gap:g} mm', 3, align='end', fill=FAULT if gap <= 0 else INK)
        label(406, y, f'{minimum:g} mm', 3, align='end', fill=FAULT if minimum <= 0 else INK)

    path([(14, 232), (406, 232)], RULE)
    label(14, 241, 'DRAINAGE', 3.3, bold=True)
    label(151, 241, 'REPAIR FROM THE COURT', 3.3, bold=True)
    label(287, 241, 'DAMP BREAK QUALIFICATION', 3.3, bold=True)
    notes = [
        (14, ['Cavity water falls through the formed spout',
              'and lands on the exposed court. Keep the',
              'outlet and its free drip clear of mortar.']),
        (151, ['Clean the mouth from the court. An optional',
               'lift-out finish would need a dry seat and',
               'clear lift path over the retained falling base.']),
        (287, ['Verify slate laps, bedding and load transfer.',
               'The wall/landing contact has no proven failure level.',
               'Embedded tray and bedding renewal need wall access.']),
    ]
    for x, lines in notes:
        for row, words in enumerate(lines):
            label(x, 248 + row * 5, words, 3.15, fill=SECONDARY)
    if perpend_applicability is not None:
        detail = perpend_applicability
        gap = detail['governingGap_mm']
        width = detail['formedWidth_mm']
        state = detail['state']
        label(14, 263, f'Formed opening {width:g} mm · governing side gap {gap:+g} mm · {state}',
              3.15, fill=FAULT if state == 'withheld' else SECONDARY)
    path([(14, 267), (406, 267)], RULE)
    label(14, 276, 'Pre-site comparison · court wall tray / floor-pour replay', 3.15, fill=SECONDARY)
    label(406, 276, 'A3    420 × 297 mm', 3.15, align='end', fill=SECONDARY)
    svg.extend(['</g>', '</svg>', ''])
    return '\n'.join(svg)
