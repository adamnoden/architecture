"""Inspect the former pantry strip against its RC floor, ground core and services.

This is a local comparison of existing study branches. It never changes the
current design, accepts a bearing, or writes actions back to the house ledger.
"""
import hashlib
import json
import math
from pathlib import Path

PROJECT = Path(__file__).resolve().parents[2]
STUDIES = PROJECT / "str" / "studies"


def read(path):
    return json.loads(path.read_bytes())


def named(rows, key):
    return next(row for row in rows if row["id"] == key)


def overlap_area(a, b):
    return (max(0, min(a[2], b[2]) - max(a[0], b[0]))
            * max(0, min(a[3], b[3]) - max(a[1], b[1])))


def covered(rect, cells):
    return sum(overlap_area(rect, cell) for cell in cells)


def box_gap(a, b, radius_a, c, d, radius_b):
    """Distance of two closed swept boxes. Axial runs use square elbow reserves."""
    gaps = []
    for v, w, u, t, ra, rb in zip(a, b, c, d, radius_a, radius_b):
        gaps.append(max(0, min(v, w) - max(u, t) - ra - rb,
                        min(u, t) - max(v, w) - ra - rb))
    return math.hypot(*gaps)


def dry_route(house, power):
    """Plan and local crossover comparison only, with a trial 60 x 50 dry tray."""
    services = read(PROJECT / "mat" / "studies" / "whole-house-service-baseline.json")
    if power != named(services["otherDuties"], "cooking-power")["path"]:
        raise ValueError("HAD and MAT cooking-power paths differ")
    walls = house["groundWalls"]
    shift, half_width, half_height = 215, 30, 25
    crosses = {}
    for host in ("utility-north", "service-spine", "protected-east-cross", "rear-east"):
        row = next(r for r in services["wallCrossingEnquiries"]
                   if r["wall"] == host and r["level"] == 0)
        crosses[host] = row
    ux, uy, z = crosses["utility-north"]["point"]
    sx, sy, _ = crosses["service-spine"]["point"]
    _, cross_y, _ = crosses["protected-east-cross"]["point"]
    ax, ay, _ = crosses["rear-east"]["point"]
    if not all(row["point"][2] == z for row in crosses.values()):
        raise ValueError("Existing service crossings need a new vertical comparison")
    p = power[0]
    stop, end = power[1:]
    tray_x, gallery_x, trunk_y = ux + shift, ax + shift, sy + shift
    points = [p, [p[0], p[1], z], [tray_x, p[1], z], [tray_x, trunk_y, z],
              [gallery_x, trunk_y, z], [gallery_x, stop[1], z],
              [end[0], stop[1], z], [end[0], end[1], z], end]
    wet_trunks = [r for r in services["trunks"] if r["level"] == 0]
    def wet_clearance(route):
        return min(box_gap(a, b, [half_width, half_width, half_height], c, d,
                           [r["ordinaryBand"][0]/2]*2 + [r["ordinaryBand"][1]/2])
                   for r in wet_trunks for c, d in zip(r["selected3DProfile"], r["selected3DProfile"][1:])
                   for a, b in zip(route, route[1:]) if c != d and a != b)
    straight_gap = wet_clearance(points)
    elbow = next(r for r in services["wallCrossingEnquiries"]
                 if r["level"] == 0 and r["wall"] == "plant-intermediate-arch")
    wet_x = elbow["point"][0]
    # Drop locally under the existing plant pipe turn; keep both risers
    # beyond its complete sweep. The 250 and 200 are authored trial offsets.
    points[4:4] = [[wet_x+250, trunk_y, z], [wet_x+250, trunk_y, z-200],
                   [wet_x-250, trunk_y, z-200], [wet_x-250, trunk_y, z]]
    trial_crosses = [(tray_x, uy), (sx, trunk_y), (gallery_x, cross_y), (gallery_x, ay)]
    reserves = {}
    for (key, wet), (x, y) in zip(crosses.items(), trial_crosses):
        wall = named(walls, key)
        along = 0 if wall["a"][1] == wall["b"][1] else 1
        station = (x, y)[along]
        lo, hi = next((a, b) for a, b in wall["holes"] if a < station < b)
        reserves[key] = {
            "xyzMm": [x, y, z],
            "clearOfWetPacketAtCrossingMm": abs(station - wet["point"][along])
                - wet["requiredServiceTerritory"][0] / 2 - half_width,
            "rawJambMinMm": min(station - lo, hi - station) - half_width,
        }
    return {"centrelineMm": points, "trayZEnvelopeMm": [z-half_height, z+half_height],
            "unsteppedMinWetGapMm": straight_gap, "steppedMinWetGapMm": wet_clearance(points),
            "crossings": reserves}


def closed_section(span_m, seat_mm, cut_mm, soffit_mm, cable_z_mm, moment_knm, reaction_kn):
    # SCI P363, Celsius hot-finished SHS 150 x 150 x 8 dimensions/properties.
    side, mass_per_m, wel = 150, 35.1, 199e3
    depth = side
    length = (cut_mm + 2 * seat_mm) / 1000
    g = mass_per_m * 9.81 / 1000
    # All stock charged, including the 150 mm tails beyond the reaction axes.
    self_weight = g * length
    end_reaction = reaction_kn + 1.35 * self_weight / 2
    positive_moment_bound = moment_knm + 1.35 * g * span_m**2 / 8
    top = soffit_mm - 10  # proposed 10 mm bedding below slab
    underside = top - depth
    return {
        "trialCoreTopAtSeatsMm": underside - 10, "steelUndersideTopMm": [underside, top],
        "steelClearToInheritedCableCentreMm": underside - cable_z_mm,
        "weightKn": self_weight, "maxEndReactionKn": end_reaction,
        "positiveMomentBoundKnm": positive_moment_bound,
        "elasticBendingStressMPa": positive_moment_bound * 1e6 / wel,
        "grossSeatAverageMPa": end_reaction * 1000 / (seat_mm * side),
        "seatLimitForCompressionOnlyEccentricityMm": side / 2,
    }


def review():
    occupied = PROJECT / "had" / "studies" / "water-replan.json"
    house = read(occupied)["model"]
    vertical = read(STUDIES / "vertical-rc-floor-proof.json")
    transfers = read(STUDIES / "current-house-wall-transfers.json")
    digest = hashlib.sha256(occupied.read_bytes()).hexdigest()
    if digest != vertical["sourceSHA256"]["project/had/studies/water-replan.json"] or digest != transfers["source"]["sha256"]:
        raise ValueError("Occupied wall revision differs from the retained RC branch")
    owner = named(transfers["wallRows"], "rear-east-principal")
    transfer, = owner["transfers"]
    wall = named(house["groundWalls"], "rear-east")
    upper = named(house["upperWalls"], owner["id"])
    x0, x1 = transfer["unsupportedInterval"]
    y = wall["a"][1]
    if [x0, x1] not in wall["holes"] or upper["a"][1] != y:
        raise ValueError("No coincident source cut and upper wall")
    proof = vertical["baseline"]
    cells = proof["plate"]["cellsXYMm"]
    core_lo, core_hi = wall["structuralCore"]
    core_width = core_hi - core_lo
    seat = transfer["seatEach"]
    strip_width = transfer["slabStripWidth"]
    strip = [x0, y - strip_width / 2, x1, y + strip_width / 2]
    slim = [x0 - seat, core_lo, x1 + seat, core_hi]
    end_seats = [[x0 - seat, core_lo, x0, core_hi], [x1, core_lo, x1 + seat, core_hi]]
    rear_cores = [r["rectangleXYMm"] for r in proof["normalCoreGeometry"] if r["sourceWallId"] == wall["id"]]
    # A transverse section at each core edge must have a continuous plate.
    # The full rectangular area below also tests for any intervening void.
    plate_edge = max(r[2] for r in cells if r[1] <= y < r[3])
    east_tail = [x1, core_lo, plate_edge, core_hi]
    if covered(east_tail, cells) != overlap_area(east_tail, east_tail):
        raise ValueError("Discontinuous east anchor territory")
    previous_cut = max(b for a, b in wall["holes"] if b < x0)
    west_tail = [previous_cut, core_lo, x0, core_hi]
    if covered(west_tail, cells) != overlap_area(west_tail, west_tail):
        raise ValueError("Discontinuous west anchor territory")

    fields = read(STUDIES / "open-loggia-support.json")["floor_fields"]
    north = named(fields, "NE")
    south = named(fields, "east-strip")
    if (north["direction"] != "NS" or south["direction"] != "EW"
            or north["rectangle"][1] != y or south["rectangle"][3] != y
            or not all(r["rectangle"][0] <= x0 and x1 <= r["rectangle"][2] for r in (north, south))):
        raise ValueError("One-way field orientation or support boundary changed")
    tributary = north["axis_span"] / 2000
    floor_g, floor_q = north["G"] * tributary, north["Q"] * tributary
    L = (x1 - x0 + seat) / 1000  # two finite bearings, trial resultants at mid-seat
    factored_floor = 1.35 * floor_g + 1.5 * floor_q
    uniform = 1.35 * transfer["Gwall"] + factored_floor
    # Adverse vertical reallocation of this upper wall's entire gross stock.
    # Replaces the UDL in this separate case. Upper-door thrust is still absent.
    point = 1.35 * owner["grossUpperWallG"]
    M = factored_floor * L**2 / 8 + point * L / 4
    V = factored_floor * L / 2 + point
    steel = transfer["chosen"]
    As, d = steel["As"], steel["d"]
    if steel["steel"] != "4H12 each TOP/BOTTOM" or steel["h"] != 200:
        raise ValueError("The reference bar and slab material assumptions need review")
    fyd, fcd, bond, dia, cover = 500 / 1.15, 17, 2.1, 12, 25
    neutral = As * fyd / (0.8 * core_width * fcd)
    mr = As * fyd * (d - 0.4 * neutral) / 1e6
    stress = 1.25 * V * 1000 / As  # existing occupied-interface comparator
    reduced = max(10 * dia, 100, dia * stress / (4 * bond))
    rho = min(0.02, As / (core_width * d))
    size = min(2, 1 + math.sqrt(200 / d))
    shear_strength = max(0.12 * size * (100 * rho * 30)**(1 / 3),
                         0.035 * size**1.5 * math.sqrt(30))
    power = named(house["servicesInterface"]["otherServiceDuties"], "cooking-power")["path"]
    a, b = power[:2]
    if a[0] != b[0] or a[2] != b[2] or not a[1] < y < b[1] or not x0 < a[0] < x1:
        raise ValueError("Inherited power crossing changed: re-evaluate the actual path")
    weather = [named(house["groundWalls"], key) for key in ("plant-north", "east-passage-north-weather")]
    if not all(w["a"][0] < a[0] < w["b"][0] and a[1] < w["a"][1] < b[1] for w in weather):
        raise ValueError("Inherited weather crossing changed")
    return {
        "cutMm": [x0, x1], "yMm": y, "upperCutMm": upper["holes"],
        "floorZMm": house["sections"]["firstFloorRC"],
        "closedSectionTrial": closed_section(L, seat, x1-x0, house["sections"]["firstFloorRC"]["bottom"],
                                              a[2], M, V),
        "seatsMm": end_seats, "seatCoreAreasMm2": [covered(r, rear_cores) for r in end_seats],
        "seatPlateAreasMm2": [covered(r, cells) for r in end_seats],
        "stripAreaMm2": overlap_area(strip, strip), "stripKnownPlateMm2": covered(strip, cells),
        "slimAreaMm2": overlap_area(slim, slim), "slimKnownPlateMm2": covered(slim, cells),
        "tributaryM": tributary, "floorGQKnPerM": [floor_g, floor_q],
        "uniformMomentShear": [uniform * L**2 / 8, uniform * L / 2],
        "stockChallengeMomentShear": [M, V], "slimMRkNm": mr,
        "slimNeutralDepthRatio": neutral / d, "slimVRdcKn": shear_strength * core_width * d / 1000,
        "endStressMPa": stress, "reducedLengthMm": reduced,
        "fullYieldLengthMm": dia * fyd / (4 * bond),
        "straightAvailableWestEastMm": [x0 - previous_cut - cover, plate_edge - x1 - cover],
        "inheritedCableCrossingMm": [a[0], y, a[2]],
        "weatherAxesYMm": [w["a"][1] for w in weather],
        "indoorCrossoverTrial": dry_route(house, power),
        "outdoorCrossingMm": weather[1]["finishedFaces"][0] - weather[0]["finishedFaces"][1],
    }


if __name__ == "__main__":
    print(json.dumps(review(), indent=2))
