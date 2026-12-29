"""Linux resource observations for one isolated health worker body.

Call start before preflight and finish after final source checks in the same
process. Keep the ordinary child launch, deadlines and session RSS sampler.
This module neither starts nor waits for workers.
"""
from dataclasses import dataclass
import math
import os
import resource
import sys
import time


SCHEMA = 'health-worker-rusage/1'
LIMITS = (
    'Role body only. Excludes runner provisioning, queue and artifact upload.',
    'CPU delta covers this process and children accounted on wait, including '
    'descendants only when intervening parents propagate their wait accounting.',
    'Prior or concurrent children reaped in the interval can contribute. '
    'Detached or unreaped work may be absent.',
    'Linux ru_maxrss values are lifetime high-water marks in KiB, including '
    'earlier peaks. Largest accounted child and self are separate, never summed.',
    'No simultaneous process-tree peak, memory headroom, containment or speed attribution.',
)
CPU = ('selfUserSeconds', 'selfSystemSeconds', 'childrenUserSeconds', 'childrenSystemSeconds')
PEAKS = ('initialSelfMaxRssKiB', 'selfMaxRssKiB', 'initialMaxChildRssKiB', 'maxChildRssKiB')
FIELDS = {'schema', 'limits', 'elapsedSeconds', 'cpuSeconds', *CPU, *PEAKS}


def _need(ok, why):
    if not ok:
        raise ValueError(why)


@dataclass(frozen=True)
class _Sample:
    pid: int
    tick: int
    usage: tuple


def _usage():
    _need(sys.platform == 'linux', 'Linux getrusage required')
    values = []
    for who in (resource.RUSAGE_SELF, resource.RUSAGE_CHILDREN):
        r = resource.getrusage(who)
        _need(all(math.isfinite(v) and v >= 0 for v in (r.ru_utime, r.ru_stime))
              and type(r.ru_maxrss) is int and r.ru_maxrss >= 0, 'invalid kernel observation')
        values.append((r.ru_utime, r.ru_stime, r.ru_maxrss))
    return tuple(values)


def start():
    return _Sample(os.getpid(), time.monotonic_ns(), _usage())


def finish(value):
    _need(type(value) is _Sample and value.pid == os.getpid(), 'foreign resource sample')
    after = _usage()
    elapsed = (time.monotonic_ns() - value.tick) / 1_000_000_000
    _need(elapsed > 0, 'nonpositive elapsed time')
    deltas = [end[i] - begin[i] for begin, end in zip(value.usage, after, strict=True)
              for i in (0, 1)]
    report = dict(zip(CPU, deltas, strict=True))
    report.update(schema=SCHEMA, limits=list(LIMITS), elapsedSeconds=elapsed,
                  cpuSeconds=math.fsum(deltas),
                  initialSelfMaxRssKiB=value.usage[0][2], selfMaxRssKiB=after[0][2],
                  initialMaxChildRssKiB=value.usage[1][2], maxChildRssKiB=after[1][2])
    validate(report)
    return report


def validate(report):
    """Validate worker evidence, not the provider identity or admission."""
    _need(type(report) is dict and set(report) == FIELDS and report['schema'] == SCHEMA
          and report['limits'] == list(LIMITS), 'invalid resource fields or scope')
    # JSON-safe bounds for diagnostics. The existing runner owns all deadlines.
    _need(all(type(report[k]) in (float, int) and 0 <= report[k] < 2**53
              for k in (*CPU, 'elapsedSeconds', 'cpuSeconds')), 'invalid resource duration')
    _need(report['elapsedSeconds'] > 0 and
          report['cpuSeconds'] == math.fsum(report[k] for k in CPU), 'invalid elapsed or CPU sum')
    _need(all(type(report[k]) is int and 0 <= report[k] < 2**53 for k in PEAKS)
          and 0 < report['initialSelfMaxRssKiB'] <= report['selfMaxRssKiB']
          and report['initialMaxChildRssKiB'] <= report['maxChildRssKiB'], 'invalid RSS high-water marks')
    # Every measured role executes and waits for actual subprocesses. Zero CPU
    # or zero RSS for all children means the required accounting is unavailable.
    _need(report['childrenUserSeconds'] + report['childrenSystemSeconds'] > 0
          and report['maxChildRssKiB'] > 0, 'missing child accounting')
