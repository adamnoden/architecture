#!/usr/bin/env python3
"""Narrow exact-input regression for the optional outlet-tip comparison."""

from copy import deepcopy
from hashlib import sha1
import json
from pathlib import Path
import runpy

from court_wall_damp_break_plate import damp_break_plate
from court_wall_tray import compare_court_tray
from court_terminal_profile import PROFILE, replay_terminal

HERE = Path(__file__).resolve().parent


def legacy(name, data, expected):
    old = (HERE / name).read_bytes()
    assert data == old, name
    assert sha1(f'blob {len(old)}\0'.encode() + old).hexdigest() == expected, name


def receipt(obj):
    return (json.dumps(obj, indent=2, ensure_ascii=False) + '\n').encode()


def main():
    driver = runpy.run_path(str(HERE / 'floor-pour-boundary.py'))
    native = driver['produce']()
    control = native.pop('courtDampBreak')
    legacy('floor-pour-boundary.results.json', receipt(native), '5fba79b85589e03cc53fe224420ae5340b65c8b5')
    legacy('court-wall-damp-break.results.json', receipt(control), '2eb277eab0dba88142b220afe21664df4eaaa596')
    legacy('court-wall-damp-break.svg', damp_break_plate(control).encode(), '67b5cc77ffa9b036ed7fc8547ff116490beb5654')

    for forged in (('mat-court-terminal/1', 4451, 5, 1.5),
                   ('mat-court-terminal/1', 4450, 6, 1.5),
                   ('other/1', 4450, 5, 1.5)):
        try:
            replay_terminal(forged)
        except ValueError:
            pass
        else:
            raise AssertionError('Unrecognised terminal profile accepted')

    result = replay_terminal(PROFILE)
    assert result['nominal'] == control
    assert result['boundary'] == 'clearance-only'
    case = result['comparison']
    assert case['cases']['candidate']['invertZ_mm'] == [300.25, 290.25, 280, 278.5]
    assert case['cases']['candidate']['faceGap_mm'] == 28.5
    assert case['cases']['layerSensitivity']['tipGap_mm'] == 10
    z = case['cases']['candidate']['invertZ_mm']
    assert z[-2] - z[-1] - 0.5 == 1
    for key in ('retainedJamb', 'inner', 'opening', 'qualification', 'perpendComparison'):
        assert case[key] == control[key], key

    config = json.loads((HERE / 'floor-pour-boundary.json').read_text())
    pinned = {key: driver['read_source'](source) for key, source in config['sources'].items()}
    naive = deepcopy(config['courtWallTray'])
    naive['spoutRunPerRise'] = PROFILE[2] / PROFILE[3]
    # Naive shared slope hits the same tip but moves the native root/rear,
    # and the unmodified tray producer rejects the consequent jamb clash.
    try:
        compare_court_tray(naive, pinned)
    except AssertionError as rejected:
        trace = rejected.__traceback__
        while trace.tb_next:
            trace = trace.tb_next
        assert trace.tb_frame.f_code is compare_court_tray.__code__
        frame = trace.tb_frame.f_locals
        assert [frame[key] for key in ('rear', 'root', 'face', 'tip')] == [320.75, 310.75, 280, 278.5]
        assert min(row['dripClearOfStop_mm'] for row in frame['returns']) == -10.25
    else:
        raise AssertionError('Coupled native slope change did not reject')
    assert receipt(driver['produce']()['courtDampBreak']) == receipt(control)
    print('Exact default receipts; local terminal profile isolated from through-leaf fall.')


if __name__ == '__main__':
    main()
