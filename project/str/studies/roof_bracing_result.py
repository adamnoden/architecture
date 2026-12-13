"""Explicit values from the native STR roof-bracing comparison.

The legacy study also supplies older joined studies and AST-based consumers.
Keep its recovery tables private to this adapter. Checks exchange only the
immutable materialised results of a solve.
"""
from dataclasses import dataclass
from hashlib import sha256
from pathlib import Path
from types import MappingProxyType
from collections.abc import Mapping
import math
import platform
import runpy
import struct
import sys


STUDIES = Path(__file__).resolve().parent
ROOT = STUDIES.parents[2]
ADAPTER = Path(__file__).resolve()
LOADED_ADAPTER_SHA256 = sha256(ADAPTER.read_bytes()).hexdigest()
BRACING = STUDIES / 'current-house-roof-bracing.py'
MEMBRANE = STUDIES / 'current-house-membrane.py'
SOURCE_PATHS = (
    ADAPTER, BRACING, MEMBRANE, STUDIES / 'structural-linear.py',
    STUDIES / 'current-house-welded-network.json',
    STUDIES / 'current-house-welded-heel.json',
    ROOT / 'project/had/studies/water-replan.json',
)
ROUTE_RECEIPT_SOURCES = tuple(path.relative_to(ROOT).as_posix() for path in (
    STUDIES / 'current-house-welded-network.json',
    STUDIES / 'current-house-welded-heel.json',
    MEMBRANE, BRACING,
))


def source_identity():
    sources = tuple((path.relative_to(ROOT).as_posix(), sha256(path.read_bytes()).hexdigest())
                    for path in SOURCE_PATHS)
    if sources[0][1] != LOADED_ADAPTER_SHA256:
        raise ValueError('roof bracing result adapter changed after import')
    return sources


def runtime_identity():
    # This result is invocation-local. Record the implementation actually
    # executing its floating-point operations, including assert mode.
    math_path = getattr(math, '__file__', None)
    math_identity = math.__spec__.origin if math_path is None else sha256(Path(math_path).read_bytes()).hexdigest()
    return (sys.version, sys.implementation.name, sys.flags.optimize, sys.byteorder,
            platform.system(), platform.machine(), platform.libc_ver(),
            sha256(Path(sys.executable).read_bytes()).hexdigest(), math_identity)


LOADED_RUNTIME = runtime_identity()


def freeze(value):
    if isinstance(value, dict):
        return MappingProxyType({key: freeze(item) for key, item in value.items()})
    if isinstance(value, (tuple, list)):
        return tuple(map(freeze, value))
    return value


@dataclass(frozen=True)
class SolveRequest:
    active_braces: bool
    interior_delivery: bool
    pitched_frame: bool
    upper_springs: tuple | None = None
    ring_plan_ei: float = 1.
    ridge_stiffness: float = 1.

    def __post_init__(self):
        if self.upper_springs is not None:
            springs = tuple((tuple(point), stiffness) for point, stiffness in self.upper_springs)
            object.__setattr__(self, 'upper_springs', springs)

    @property
    def exact_identity(self):
        def bits(value):
            return struct.pack('>d', value)

        springs = None if self.upper_springs is None else tuple(
            (tuple(map(bits, point)), bits(value)) for point, value in self.upper_springs
        )
        return (self.active_braces, self.interior_delivery, self.pitched_frame,
                springs, bits(self.ring_plan_ei), bits(self.ridge_stiffness))


NOMINAL_REQUESTS_BY_LEGACY_GROUP = tuple(
    (group, SolveRequest(braced, inside, pitched))
    for group, braced, pitched in
    (('actual', True, False), ('control', False, False), ('space', False, True))
    for inside in (False, True)
)


@dataclass(frozen=True)
class WindCase:
    run_identity: tuple
    wind: tuple[int, int]
    displacement: tuple[float, ...]
    member_forces: Mapping
    corner_reactions: Mapping
    roof_moment: tuple[float, float]
    floor_loads: Mapping
    outer_rafter_actions: Mapping
    vertical_loads: Mapping
    heel_couples: Mapping

    @property
    def identity(self):
        return self.run_identity, self.wind


@dataclass(frozen=True)
class BracingResult:
    sources: tuple
    runtime: tuple
    request: SolveRequest
    cases: tuple[WindCase, ...]

    @property
    def identity(self):
        return self.sources, self.runtime, self.request.exact_identity


@dataclass(frozen=True)
class RoofGeometry:
    welded_network: Mapping
    heel: Mapping
    radial_pairs: tuple
    braces: tuple
    nodes: tuple
    upper_supports: tuple
    lower_axis: float
    upper_axis: float
    ring_z: float
    heel_z: float
    crown_z: float
    seat_offset: float
    joint_spring: float
    joint_compliance: float
    brace_tube_weight: float
    planar_dofs: Mapping
    ring_dofs: Mapping
    crown_dofs: Mapping
    ridge_dofs: Mapping


@dataclass(frozen=True)
class NominalBracing:
    geometry: RoofGeometry
    runs: tuple[BracingResult, ...]

    @property
    def braced(self):
        return self.runs[0].cases + self.runs[1].cases

    @property
    def control(self):
        return self.runs[2].cases + self.runs[3].cases

    @property
    def pitched(self):
        return self.runs[4].cases + self.runs[5].cases

    def verify_sources(self):
        sources = source_identity()
        expected = tuple((sources, LOADED_RUNTIME, request.exact_identity)
                         for _, request in NOMINAL_REQUESTS_BY_LEGACY_GROUP)
        if tuple(run.identity for run in self.runs) != expected:
            raise ValueError('roof bracing inputs or runtime changed since solve')


class RoofBracingSolver:
    """Adapt legacy solves inside a scope owned by one solver.

    The native ordered six solves run on load. Later custom solves are local
    to this object. No callable or table from the native namespace is passed
    to a consumer.
    """

    def __init__(self):
        if sys.flags.optimize:
            raise RuntimeError('roof bracing proof requires Python assertions')
        self.sources = source_identity()
        self.runtime = LOADED_RUNTIME
        self._legacy = runpy.run_path(str(BRACING))
        p = self._legacy
        geometry = RoofGeometry(
            freeze(p['w']), freeze(p['heel']), tuple(p['radials']), tuple(p['braces']),
            tuple(p['nodes']), tuple(p['upperSupports']), p['A'], p['B'], p['rr'],
            p['zheel'], p['zhigh'], p['seatZ'], p['jointSpring'], p['sideCompliance'],
            p['tubeG'], freeze({(point, axis): p['dof'](point, axis)
                                for point in p['nodes'] for axis in range(3)}),
            freeze({(point, axis): p['vDO'](point, axis)
                    for point in p['nodes'] for axis in range(3)}),
            freeze({(point, axis): p['highD'](point, axis)
                    for point in p['highNodes'] for axis in range(4)}),
            freeze({(a, b, end): p['phiD'](a, b, end)
                    for a, b in p['ridgePairs'] for end in range(2)}),
        )
        runs = []
        for group, request in NOMINAL_REQUESTS_BY_LEGACY_GROUP:
            native = p[group]
            midway, remainder = divmod(len(native), 2)
            if not midway or remainder:
                raise ValueError(f'roof bracing wind programmes changed in {group}')
            rows = native[midway:] if request.interior_delivery else native[:midway]
            runs.append(self._materialise(request, rows))
        self.nominal = NominalBracing(geometry, tuple(runs))
        self.nominal.verify_sources()

    def solve(self, request):
        return self.solve_all((request,))[0]

    def solve_all(self, requests):
        self.nominal.verify_sources()
        legacy = self._legacy
        native = []
        for request in requests:
            springs = None if request.upper_springs is None else dict(request.upper_springs)
            rows = legacy['state'](request.active_braces, request.interior_delivery,
                                   request.pitched_frame, springs, request.ring_plan_ei,
                                   request.ridge_stiffness)
            native.append((request, rows))
        results = tuple(self._materialise(request, rows) for request, rows in native)
        self.nominal.verify_sources()
        return results

    def _materialise(self, request, native):
        p = self._legacy
        run_identity = self.sources, self.runtime, request.exact_identity
        members = {key: tuple((tag, freeze(terms), matrix) for tag, terms, matrix in data)
                   for key, data in p['outerTerms'].items()} if request.pitched_frame else {}
        cases = []
        for row in native:
            wind, displacement, forces, corners, moment = row
            if request.pitched_frame:
                # Decode the native recovery while the displacement object is
                # still owned by this solve. The exported case has its own
                # stable wind identity and no dependence on Python object IDs.
                floor = p['floorLoadCases'].pop(id(displacement))
                actions = {key: tuple((tag, terms, tuple(values)) for tag, terms, values
                                      in p['localForces'](displacement, data))
                           for key, data in members.items()}
                vertical, couples = p['caseLoads'](row)
            else:
                floor, actions, vertical, couples = {}, {}, {}, {}
            cases.append(WindCase(run_identity, wind, tuple(displacement), freeze(forces), freeze(corners),
                                  tuple(moment), freeze(floor), MappingProxyType(actions),
                                  freeze(vertical), freeze(couples)))
        return BracingResult(self.sources, self.runtime, request, tuple(cases))
