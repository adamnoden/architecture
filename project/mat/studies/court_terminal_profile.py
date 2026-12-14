"""Opt-in X4450 terminal comparison. Never writes, renders or admits a result."""

from copy import deepcopy
import json
from pathlib import Path
import runpy

HERE = Path(__file__).resolve().parent
PROFILE = ('mat-court-terminal/1', 4450, 5, 1.5)


def replay_terminal(profile):
    """Return the native comparison with only the exposed tip changed."""
    if (type(profile) is not tuple or profile != PROFILE
            or tuple(map(type, profile)) != (str, int, int, float)):
        raise ValueError('Not the authored X4450 terminal trial')
    _, station, projection, fall = profile
    driver = runpy.run_path(str(HERE / 'floor-pour-boundary.py'))
    full = driver['produce']()
    base, tray = full['courtDampBreak'], full['courtWallTray']
    y = tray['sectionY_mm']
    inv = tray['invertAtOutletStationZ_mm']
    if (base.get('status') != 'comparison' or base.get('stationX_mm') != station
            or y[-1] - y[-2] != projection or base['sectionY_mm'] != y
            or inv != [300.25, 290.25, 280, 279.5]
            or sum(station in wing['weepX_mm'] for wing in tray['wingGeometry']) != 1):
        raise ValueError('Native tray source does not match X4450 terminal trial')
    candidate = deepcopy(tray)
    candidate['invertAtOutletStationZ_mm'][-1] = inv[-2] - fall
    config = json.loads((HERE / 'floor-pour-boundary.json').read_text())
    refs = config['sources']
    pinned = {key: driver['read_source'](refs[key])
              for key in ('HAD', 'ordinaryOuter', 'ordinaryWall', 'STRgrid', 'court')}
    result = driver['court_damp_break'](
        config['courtDampBreak'], candidate, refs, pinned,
        full['airAndCapillaryRegister']['proposedStraightPerimeter'],
        full['directShaftCorePaths'])
    if result.get('status') != 'comparison' or result.get('stationX_mm') != station:
        raise ValueError('Native courtyard dependencies no longer admit the terminal trial')
    return {'profile': profile, 'boundary': 'clearance-only',
            'nominal': base, 'comparison': result}
