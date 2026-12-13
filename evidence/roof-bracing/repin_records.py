from copy import deepcopy
from hashlib import sha256
import json
from pathlib import Path
import subprocess

account = Path('project/ccr/studies/source-coverage.json')
plant = Path('project/had/studies/plant-exchange-operation/manifest.json')
water = Path('project/rwt/studies/failure-replay/proof-receipt.json')


def original(path):
    return subprocess.check_output(['git', 'show', 'HEAD:' + path.as_posix()])


def current_blob(path):
    return subprocess.check_output(['git', 'hash-object', path.as_posix()]).decode().strip()


def digest(data):
    return sha256(data).hexdigest()


def old_blob(path):
    data = original(path)
    from hashlib import sha1
    return sha1(b'blob ' + str(len(data)).encode() + b'\0' + data).hexdigest()


def update(record, replacements):
    raw = original(record).decode()
    assert record.read_text() == raw, record
    data = json.loads(raw)
    proposed = deepcopy(data)
    for path, old, new in replacements:
        obj = proposed
        for component in path[:-1]:
            obj = obj[component]
        assert obj[path[-1]] == old and old != new, (record, path)
        obj[path[-1]] = new
        assert raw.count(old) == 1, (record, path)
        raw = raw.replace(old, new, 1)
    assert json.loads(raw) == proposed, record
    return raw


plant_sources = [plant.with_name(f'{name}.document.json') for name in ('existing', 'wider', 'failing')]
water_sources = [water.with_name(f'{name}.json') for name in ('existing', 'higher-rims', 'low-rims')]
plant_updates = [(('files', str(path.name)), digest(original(path)), digest(path.read_bytes()))
                 for path in plant_sources]
water_updates = [(('sourceBlobs', account.as_posix()), old_blob(account), current_blob(account))]
water_updates += [(('cases', path.stem, 'documentSha256'), digest(original(path)), digest(path.read_bytes()))
                  for path in water_sources]
edited = {plant: update(plant, plant_updates), water: update(water, water_updates)}
for path, content in edited.items():
    path.write_text(content)
    print(path)
