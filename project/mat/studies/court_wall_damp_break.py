"""Replay the south courtyard tray clearance independently of damp-proof qualification."""

from math import isclose


def _case(tray, stack, trial):
    base, historical_top = tray['outerMineralBandComparedZ_mm']
    band_top = base if stack else historical_top
    layers = []
    for material, thickness in stack:
        upper = band_top + thickness + trial.get('layerRise_mm', {}).get(material, 0)
        assert upper > band_top, material
        layers.append({'material': material, 'z_mm': [band_top, upper]})
        band_top = upper
    band_top += trial['bandRise_mm']

    offset = -trial['spoutSetDown_mm']
    gauge = tray['trial']['gauge_mm'] + trial.get('gaugeRise_mm', 0)
    invert = [z + offset for z in tray['invertAtOutletStationZ_mm']]
    stop_gap = min(row['dripClearOfStop_mm'] for row in tray['jambReturn']['westAndEast']) - offset
    face, tip = invert[-2:]
    face_gap = face - gauge - band_top
    tip_gap = tip - gauge - band_top
    governing = min(face_gap, tip_gap) if trial['finishCanReachTip'] else face_gap
    status = 'contact' if isclose(governing, 0, abs_tol=1e-9) else 'overlap' if governing < 0 else 'open'
    return {
        'invertZ_mm': invert,
        'backTurnTopZ_mm': tray['backTurnTopZ_mm'] + offset,
        'backUpstandFromRearInvert_mm': tray['backTurnTopZ_mm'] + offset - invert[0],
        'gauge_mm': gauge,
        'bandZ_mm': [base, band_top],
        'layers': layers,
        'faceGap_mm': face_gap,
        'tipGap_mm': tip_gap,
        'governingGap_mm': governing,
        'jambDripClearOfStop_mm': stop_gap,
        'status': status,
        'stress': trial,
    }


def _blocking_dependencies(current, pinned):
    """Keep the bounded case empty when its authored placement or topology is superseded."""
    old, new = pinned['HAD']['model'], current['HAD']['model']
    def court_openings(model):
        return [row for row in model['archOpeningRegister']['GROUND'] if row['wall'] == 'court-south']

    return [label for label, actual, expected in [
        ('court plan', new['court'], old['court']),
        ('room-face offset', new['envelope'], old['envelope']),
        ('ground RC', new['sections']['groundFloorRC'], old['sections']['groundFloorRC']),
        ('inner floor join', new['northNormalRoute']['floorJoin'], old['northNormalRoute']['floorJoin']),
        ('court landing', [new['sections']['waterLevels'][key] for key in ('southLandingStart', 'landingRun', 'landingDrop')],
         [old['sections']['waterLevels'][key] for key in ('southLandingStart', 'landingRun', 'landingDrop')]),
        ('retained threshold', new['southCourtThresholdReference'], old['southCourtThresholdReference']),
        ('located first-wet control', new['firstWetReference'], old['firstWetReference']),
        ('south courtyard openings', court_openings(new), court_openings(old)),
        ('ordinary wall and finish', current['ordinaryOuter']['occurrence']['ordinaryPerpendicularLayers_mm'],
         pinned['ordinaryOuter']['occurrence']['ordinaryPerpendicularLayers_mm']),
        ('inner bonded band', current['ordinaryWall']['bondedMineralBase'], pinned['ordinaryWall']['bondedMineralBase']),
        ('court-S beam', current['STRgrid']['girders']['court-S'], pinned['STRgrid']['girders']['court-S']),
        ('local jamb controls', current['court']['wholePanLowerReveal'], pinned['court']['wholePanLowerReveal']),
    ] if actual != expected]


def compare_damp_break(control, tray, pinned, current, section, concrete_paths):
    """Return located geometry, sensitivities and explicit unresolved interfaces."""
    try:
        changed = _blocking_dependencies(current, pinned)
    except KeyError as missing:
        return {'status': 'withdrawn', 'reason': f'Missing current source field {missing}.'}
    if changed:
        return {'status': 'withdrawn', 'reason': 'Rebind changed placement: ' + ', '.join(changed) + '.'}

    wings = tray['wingGeometry']
    station = section['stationAlongWall_mm']
    wing = next((row for row in wings if station in row['weepX_mm']), None)
    if wing is None:
        return {'status': 'withdrawn', 'reason': f'The straight wall cut X{station:g} no longer meets a tray outlet.'}

    model = current['HAD']['model']
    opening = next(row for row in model['archOpeningRegister']['GROUND']
                   if row['id'] == 'grand-court-entry-south')
    centre, half = opening['centre'], opening['width'] / 2
    opening_x = [centre - half, centre + half]
    slab = model['sections']['groundFloorRC']
    landing = model['sections']['waterLevels']
    rear, root, face, _ = tray['sectionY_mm']
    _, drain, glass = current['ordinaryOuter']['occurrence']['ordinaryPerpendicularLayers_mm'][:3]
    core = section['coreNormalBounds_mm']
    room_finish = face - model['envelope']

    cases = {}
    for key, trial in control['replays'].items():
        stack = control['slateBandLayers_mm'] if trial['slateBand'] else []
        cases[key] = _case(tray, stack, trial)

    local_cores = [row['shaft'] for row in concrete_paths
                   if row['coreXYWH_mm'][0] <= station <= row['coreXYWH_mm'][0] + row['coreXYWH_mm'][2]
                   and row['coreXYWH_mm'][1] <= face
                   and row['coreXYWH_mm'][1] + row['coreXYWH_mm'][3] >= room_finish]
    clear_width, _ = tray['trial']['spoutClearWidthHeight_mm']
    gauge = tray['trial']['gauge_mm']
    aperture = control['perpendComparison']
    outside_width = clear_width + 2 * gauge
    formed_width = aperture['formedWidth_mm']
    eccentricity = aperture['eccentricity_mm']
    cavity_inner = face - drain[2]
    blocked_length = control['mortarBypassReplay']['projectionFromOuterLeaf_mm']
    drain_gap_remaining = root - cavity_inner - blocked_length

    return {
        'status': 'comparison',
        'stationX_mm': station,
        'sourceWingX_mm': wing['wingX_mm'],
        'sameWingOutletsX_mm': wing['weepX_mm'],
        'sectionY_mm': tray['sectionY_mm'],
        'outerLeafY_mm': [root, face],
        'cavityY_mm': [cavity_inner, root],
        'glassY_mm': [rear, face - glass[1]],
        'coreY_mm': core,
        'beamY_mm': section['beamNormalBounds_mm'],
        'wallFinishY_mm': room_finish,
        'groundSlabZ_mm': [slab['bottom'], slab['top']],
        'backTurnTopZ_mm': tray['backTurnTopZ_mm'],
        'landingZ_mm': tray['landingZ_mm'],
        'landingRun_mm': landing['landingRun'],
        'landingDrop_mm': landing['landingDrop'],
        'spoutClearWidthHeight_mm': tray['trial']['spoutClearWidthHeight_mm'],
        'perpendComparison': {
            'spoutOutsideWidthBeforeBendsOrWeld_mm': outside_width,
            'ordinaryWidth_mm': aperture['ordinaryWidth_mm'],
            'ordinaryCentredSideGap_mm': (aperture['ordinaryWidth_mm'] - outside_width) / 2,
            'formedWidth_mm': formed_width,
            'eccentricity_mm': eccentricity,
            'formedMinimumSideGap_mm': (formed_width - outside_width) / 2 - eccentricity,
            'formedMinimumSideGapWithGaugeStress_mm': (
                (formed_width - clear_width) / 2 - cases['layerSensitivity']['gauge_mm'] - eccentricity
            ),
        },
        'opening': {
            'id': opening['id'], 'x_mm': opening_x,
            'geometricEntryZ_mm': model['firstWetReference']['southDoorGeometricUnbackedEntry'],
            'qualifiedFirstSusceptibleZ_mm': model['firstWetReference']['qualifiedFirstSusceptibleZ'],
        },
        'retainedJamb': {
            'minRetainedDripClearOfStop_mm': min(row['dripClearOfStop_mm'] for row in tray['jambReturn']['westAndEast']),
            'wingSaddleRise_mm': wing['localSaddleRise_mm'],
            'wingSaddleRiseAfter4mmDifferential_mm': wing['localSaddleRise_mm'] - tray['jambReturn']['relativeChallenge_mm'],
            'adoptedByThisComparison': False,
        },
        'deliberateMortarBypass': {
            'projectionFromOuterLeaf_mm': blocked_length,
            'remainingDrainedGap_mm': drain_gap_remaining,
            'contactsInnerCavityBoundary': drain_gap_remaining <= 0,
            'scope': 'A synthetic mortar obstruction reaching the inner cavity boundary defeats separation. Transfer into the inner core is unqualified.',
        },
        'inner': {
            'material': 'bonded brick comparator',
            'bandZ_mm': model['northNormalRoute']['floorJoin']['innerDpc'],
            'headerY_mm': section['centredHeaderNormalBounds_mm'],
            'roomFinishY_mm': room_finish,
            'localConcreteCoreIds': local_cores,
            'separateConcreteCoreIds': [row['shaft'] for row in concrete_paths if row['shaft'] not in local_cores],
            'concreteSourceRole': 'Historical pile-to-core paths in the pinned floor-pour comparison. No current complete material connectivity is inferred.',
            'qualified': False,
        },
        'cases': cases,
        'qualification': control['qualification'],
    }


def formed_perpend_applicability(result):
    """Local signed clearance only; does not qualify the formed joint."""
    perpend = result['perpendComparison']
    gap = perpend['formedMinimumSideGapWithGaugeStress_mm']
    return {
        'formedWidth_mm': perpend['formedWidth_mm'],
        'governingGap_mm': gap,
        'state': 'clearance-only' if gap > 0 else 'withheld',
        'diagnostic': None if gap > 0 else 'MAT_COURT_PERPEND_CLEARANCE_NONPOSITIVE',
    }
