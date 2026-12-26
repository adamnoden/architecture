"""Replay the historical joined RC geometry guard on real loaded source."""
from pathlib import Path
import sys, json, copy
root=Path(__file__).resolve().parents[4]
sys.path.insert(0,str(root/'project/str/studies'))
from joined_rc_floor import load_joined_rc_floor_source, _source_geometry_guard
source=load_joined_rc_floor_source(root)
original=source['floor']['successor']['values']['floor-portal-monolithic-drag']['geometry']['soffitAndOrdinarySlabTopZMm']
_source_geometry_guard(source)
trials=[]
for ffl in [3650,3675,3700,3770]:
    modified=copy.deepcopy(source)
    slab=[ffl-280,ffl-80]
    modified['floor']['successor']['values']['floor-portal-monolithic-drag']['geometry']['soffitAndOrdinarySlabTopZMm']=slab
    try:
        _source_geometry_guard(modified)
    except ValueError as exc:
        trials.append(dict(first=ffl,slab=slab,refusal=str(exc)))
    else:
        raise RuntimeError('Expected frozen native datum guard to refuse altered RC geometry')
print(json.dumps(dict(original=original,baselineGuard='passed',trials=trials,identities=source['identities']),sort_keys=True))
