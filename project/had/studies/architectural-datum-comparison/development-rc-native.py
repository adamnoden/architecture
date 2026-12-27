"""Historical native geometry and cage comparisons, never a changed-state solve."""
import copy,json,sys,hashlib
from pathlib import Path
root=Path(__file__).resolve().parents[4]
sys.path.insert(0,str(root/'project/str/studies'))
from joined_rc_floor import load_joined_rc_floor_source,_source_geometry_guard
from north_portal_receiving import load_north_receiving_source,receiving_path_catalogue,portal_geometry
from continuous_rc_cage import reference_cage_case,cage_geometry
joined=load_joined_rc_floor_source(root)
_source_geometry_guard(joined)
slab=joined['floor']['successor']['values']['floor-portal-monolithic-drag']['geometry']['soffitAndOrdinarySlabTopZMm']
north=load_north_receiving_source(root)
h=north['parent']['retained']['values']['project/had/studies/water-replan.json']['model']
c=reference_cage_case()
g12=cage_geometry(c,h['insulatedPortal'])
g16=cage_geometry({**c,'barDiameterMm':16.},h['insulatedPortal'])
trial=copy.deepcopy(joined)
trial['floor']['successor']['values']['floor-portal-monolithic-drag']['geometry']['soffitAndOrdinarySlabTopZMm']=[3395,3595]
try: _source_geometry_guard(trial)
except ValueError as exc: refusal=str(exc)
else: raise RuntimeError('Changed RC datum unexpectedly admitted')
identity={**joined['identities'],**north['identities']}
for file in ('project/str/studies/continuous_rc_cage.py','project/had/studies/architectural-datum-comparison/development-rc-native.py'):
    identity[file]=hashlib.sha256((root/file).read_bytes()).hexdigest()
print(json.dumps({'identities':identity,'originalSlab':slab,'changedNativeRefusal':refusal,'ports':receiving_path_catalogue(north)['ports'],'piers':portal_geometry(north),'cageCase':c,'cageGeometry12':g12,'cageGeometry16':g16},sort_keys=True))
