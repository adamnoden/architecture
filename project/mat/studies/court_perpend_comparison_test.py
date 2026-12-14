#!/usr/bin/env python3
"""Focused MAT courtyard perpend comparison; never writes or publishes a result."""
import copy
from hashlib import sha1
import json
from pathlib import Path
import runpy
from xml.etree import ElementTree

from court_wall_damp_break import formed_perpend_applicability
from court_wall_damp_break_plate import damp_break_plate

HERE = Path(__file__).resolve().parent
DRIVER = runpy.run_path(str(HERE / 'floor-pour-boundary.py'))


def receipt(value):
    return (json.dumps(value, indent=2, ensure_ascii=False) + '\n').encode()


def legacy_check(name, produced, blob):
    frozen = (HERE / name).read_bytes()
    assert produced == frozen, name
    assert sha1(f'blob {len(frozen)}\0'.encode() + frozen).hexdigest() == blob, name


def main():
    full = DRIVER['produce']()
    baseline = full.pop('courtDampBreak')
    legacy_check('floor-pour-boundary.results.json', receipt(full), '5fba79b85589e03cc53fe224420ae5340b65c8b5')
    legacy_check('court-wall-damp-break.results.json', receipt(baseline), '2eb277eab0dba88142b220afe21664df4eaaa596')
    legacy_check('court-wall-damp-break.svg', damp_break_plate(baseline).encode(), '67b5cc77ffa9b036ed7fc8547ff116490beb5654')
    config = json.loads((HERE / 'floor-pour-boundary.json').read_text())
    refs = config['sources']
    keys = ('HAD', 'ordinaryOuter', 'ordinaryWall', 'STRgrid', 'court')
    pinned = {key: DRIVER['read_source'](refs[key]) for key in keys}

    def replay(width):
        case = copy.deepcopy(config['courtDampBreak'])
        case['perpendComparison']['formedWidth_mm'] = width
        case = json.loads(json.dumps(case))
        return DRIVER['court_damp_break'](
            case, full['courtWallTray'], refs, pinned,
            full['airAndCapillaryRegister']['proposedStraightPerimeter'], full['directShaftCorePaths'])

    plates = set()
    for width, nominal, gap, state in [
        (18, 0.0, -0.5, 'withheld'),
        (20, 1.0, 0.5, 'clearance-only'),
        (22, 2.0, 1.5, 'clearance-only'),
    ]:
        result = replay(width)
        assert result['status'] == 'comparison'
        assert result['cases']['candidate']['faceGap_mm'] == 28.5
        assert {k: v for k, v in result.items() if k != 'perpendComparison'} == {
            k: v for k, v in baseline.items() if k != 'perpendComparison'}
        assert result['perpendComparison']['formedMinimumSideGap_mm'] == nominal
        detail = formed_perpend_applicability(result)
        assert detail == {
            'formedWidth_mm': width, 'governingGap_mm': gap, 'state': state,
            'diagnostic': 'MAT_COURT_PERPEND_CLEARANCE_NONPOSITIVE' if gap <= 0 else None}
        assert damp_break_plate(result) == damp_break_plate(baseline)
        svg = damp_break_plate(result, perpend_applicability=detail)
        root = ElementTree.fromstring(svg)
        assert root.attrib['viewBox'] == '0 0 420 297'
        text = {element.text for element in root.iter('{http://www.w3.org/2000/svg}text')}
        assert f'Formed opening {width:g} mm · governing side gap {gap:+g} mm · {state}' in text
        plates.add(svg)
    assert len(plates) == 3
    assert receipt(replay(20)) == receipt(baseline)
    print('Courtyard formed perpend: exact legacy files and three local comparison plates verified.')


if __name__ == '__main__':
    main()
