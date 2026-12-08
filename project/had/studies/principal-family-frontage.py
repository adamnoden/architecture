"""Necessary width for the shared-bath crossing in the #1705 private annex."""
import ast
import hashlib
import json
import re
import subprocess
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]


def source(path, expected_blob):
    data = (ROOT / path).read_bytes()
    blob = hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()
    if blob != expected_blob:
        raise ValueError(f"Source changed: {path}. Reassess this comparison.")
    return json.loads(data)


@dataclass(frozen=True)
class Bounds:
    west: float
    south: float
    east: float
    north: float

    @classmethod
    def from_xywh(cls, xywh):
        x, y, width, depth = xywh
        return cls(x, y, x + width, y + depth)

    @property
    def width(self):
        return self.east - self.west


def archived_layout():
    commit = "936fc0ea94d50330b5f3946d119d44397c3140c2"
    path = "project/had/studies/dry-plant-shower/compare-layouts.py"
    blob = "44c953cc3efdcdf5d66656436032a170154f2f74"
    result = subprocess.run(["git", "rev-parse", "--verify", f"{commit}:{path}"],
                            cwd=ROOT, text=True, capture_output=True)
    if result.stdout.strip() != blob:
        raise ValueError(f"Archived candidate missing or changed. Fetch origin {commit} and retry.")
    text = subprocess.check_output(["git", "cat-file", "blob", blob], cwd=ROOT, text=True)

    # Read only the coordinate literals from the identified historical study.
    def literal(pattern):
        match = re.search(pattern, text, re.MULTILINE)
        if not match:
            raise ValueError(f"Archived coordinate was not found: {pattern}")
        return ast.literal_eval(match[1])

    cabinet = Bounds.from_xywh(literal(r"^ 'family_shallower_face_trial':rect\((\(.+?\))\),$"))
    divider = Bounds(*literal(r"^part=(\(.+?\))$"))
    tray = Bounds.from_xywh(literal(r"^tray=rect\((\(.+?\))\)$"))
    bath_route = literal(r"^familyBathRoute=(\[.+\])$")
    return cabinet, divider, tray, bath_route


def compare():
    model = source("project/had/studies/water-replan.json",
                   "089f0dac2f2e89272dc2ea85a10c2208f2fd797d")["model"]
    keys = source("project/ias/studies/family-shaft-keys.json",
                  "bb07efc6e30e22d88fa40175b8748bd2ea8c1624")
    pipe_schedule = source("project/mat/studies/whole-house-service-baseline.json",
                           "049161ebac29b24e0acc7d8085302fca906fe9d2")["plant"]
    furniture = model["upperFurniture"]
    services = model["architecturalServices"]
    cabinet = Bounds.from_xywh(furniture["family-service-cabinet"])
    opening = Bounds.from_xywh(services["plant"]["formedOpeningProposal"])
    bath = Bounds.from_xywh(furniture["family-bath1700"])
    east_wall = model["rooms"]["principalBath"]["eastFinishedFace"]
    spine = next(w for w in model["upperWalls"] if w["id"] == "wet-spine")
    room_door = next(d for d in model["protectedRoute"]["doors"] if d["id"] == "FAMILY-BATH")
    body = 2 * services["eastWaterJoin"]["operatorEntry"]["retainedBodyRadius"]

    thin_face, partition, tray, bath_route = archived_layout()

    # Every shared-room route from the west door to the bath crosses this
    # interval. Neither a diagonal approach nor a different sampled path
    # can evade its east-west diameter at the body's centre.
    solids = [cabinet, opening, thin_face, partition, tray]
    cut_south = max(s.south for s in solids)
    cut_north = min(s.north for s in solids)
    assert bath.north < cut_south < cut_north < room_door["rough"][0]
    assert bath_route[-1][1] < cut_south and cut_north < bath_route[0][1]
    assert spine["a"][0] == spine["b"][0]
    assert spine["a"][1] <= cut_south and cut_north <= spine["b"][1]
    assert all(end < cut_south or start > cut_north for start, end in spine["holes"])
    assert cabinet.west == thin_face.west == spine["finishedFaces"][1]
    assert partition.east == tray.west and tray.east <= east_wall
    assert model["sections"]["firstFFL"] == 3450
    assert model["sections"]["firstFloorRC"] == {"top": 3370, "bottom": 3170}

    east_travel = east_wall - tray.east
    assert east_travel < body
    furthest_wall = partition.west + east_travel
    gaps = {
        "nominal thin-face walking gap": partition.west - thin_face.east,
        "retained cabinet": partition.west - cabinet.east,
        "retained cabinet, tray flush east": furthest_wall - cabinet.east,
        "opening alone, tray flush east": furthest_wall - opening.east,
    }
    assert gaps["nominal thin-face walking gap"] >= body
    assert all(gap < body for name, gap in gaps.items() if name != "nominal thin-face walking gap")
    # A walkable closure over the floor would still leave the six risers.
    # At the soil axis there is too little room on EITHER side of that pipe,
    # even after taking the full east shift and removing every other obstacle.
    assert pipe_schedule["formedOpeningProposal"] == services["plant"]["formedOpeningProposal"]
    soil = next(s for s in pipe_schedule["proposedServices"] if s["id"] == "soil-comparator")
    axis_x, axis_y = soil["centre"]
    radius = soil["outerEnvelope"] / 2
    assert cut_south <= axis_y <= cut_north
    west_bypass = axis_x - radius - cabinet.west
    east_bypass = furthest_wall - (axis_x + radius)
    assert max(west_bypass, east_bypass) < body
    east_faces = {name for name, support in keys.items()
                  if any(key["faceXY"][0] == cabinet.east for key in support["keys"])}
    assert cabinet.west <= opening.west and opening.east <= cabinet.east
    assert cabinet.south <= opening.south and opening.north <= cabinet.north
    assert east_faces == {"H-flow", "H-return", "cold", "hot-return", "soil-comparator"}
    print(f"Common transverse cut Y{cut_south:g}–{cut_north:g}; body Ø{body:g} mm")
    for name, gap in gaps.items():
        print(f"{name}: {gap:g} mm, reserve {gap - body:+g} mm")
    print(f"Formed opening beyond proposed east face: {opening.east - thin_face.east:g} mm")
    print(f"Opening wider than face at every translation: {opening.width - thin_face.width:g} mm")
    print(f"Available east shift with tray and partition together: {east_travel:g} mm")
    print(f"At soil axis Y{axis_y:g}, zero cabinet/frame: west {west_bypass:g}, "
          f"east {east_bypass:g} mm; best reserve {max(west_bypass, east_bypass) - body:+g} mm")
    print(f"Selected east-face key releases: {', '.join(sorted(east_faces))}")


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("Enable assertions to run this comparison.")
    compare()
