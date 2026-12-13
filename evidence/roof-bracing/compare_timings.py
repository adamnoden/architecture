"""Time the ordinary roof-bracing CLI block against an explicit candidate."""

import argparse
import hashlib
import json
import os
from pathlib import Path
import platform
import resource
import statistics
import subprocess
import sys
import time


STUDIES = Path('project/str/studies')
DIRECT = ('current-house-roof-route.py', 'current-house-roof-stiffness.py',
          'current-house-membrane-reactions.py')
INPUTS = (
    Path('project/had/studies/water-replan.json'),
    *(STUDIES / name for name in ('current-house-roof-bracing.py', 'current-house-membrane.py',
                                  'structural-linear.py', 'current-house-welded-network.json',
                                  'current-house-welded-heel.json')),
    *(STUDIES / Path(name).with_suffix('.json') for name in DIRECT),
)
PYTHON_SCOPE = tuple(STUDIES / name for name in
                     (*DIRECT, 'roof_bracing_check.py', 'roof_bracing_result.py'))


def measure(root, scripts, env, label, round_number):
    load_start = os.getloadavg()
    wall_start = time.perf_counter()
    cpu_start = child_cpu()
    checks = []
    stdout = hashlib.sha256()
    for script in scripts:
        check_wall_start = time.perf_counter()
        check_cpu_start = child_cpu()
        command = [sys.executable, str(STUDIES / script), '--check']
        result = subprocess.run(command, cwd=root, env=env, capture_output=True, check=True)
        stdout.update(result.stdout)
        check = {'script': script, 'wall_seconds': time.perf_counter() - check_wall_start,
                 'child_cpu_seconds': child_cpu() - check_cpu_start,
                 'stdout_sha256': hashlib.sha256(result.stdout).hexdigest(),
                 'stderr_sha256': hashlib.sha256(result.stderr).hexdigest()}
        checks.append(check)
        print(json.dumps({'check_progress': True, 'method': label, 'round': round_number, **check}), flush=True)
    return {'wall_seconds': time.perf_counter() - wall_start, 'child_cpu_seconds': child_cpu() - cpu_start,
            'load_start': load_start, 'load_end': os.getloadavg(), 'stdout_sha256': stdout.hexdigest(),
            'checks': checks}


def child_cpu():
    usage = resource.getrusage(resource.RUSAGE_CHILDREN)
    return usage.ru_utime + usage.ru_stime


def git(root, *args):
    return subprocess.check_output(['git', '-C', root, *args], text=True).strip()


def untracked_source_hashes(root):
    files = git(root, 'ls-files', '--others', '--exclude-standard', '-z', '--', str(STUDIES)).split('\0')
    return {file: hashlib.sha256((root / file).read_bytes()).hexdigest()
            for file in files if file.endswith('.py')}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('baseline', type=Path)
    parser.add_argument('candidate', type=Path)
    parser.add_argument('--candidate-script', action='append',
                        help='Script basename in project/str/studies; repeat if checks stay separate')
    parser.add_argument('--candidate-source-commit',
                        help='Expected full commit when the candidate is a verified file overlay')
    parser.add_argument('--rounds', type=int, default=3)
    parser.add_argument('--cpu', type=int, default=0)
    parser.add_argument('--no-warmup', action='store_true')
    parser.add_argument('--candidate-first', action='store_true')
    args = parser.parse_args()
    if args.rounds < 1:
        parser.error('rounds must be positive')
    os.sched_setaffinity(0, {args.cpu})
    os.environ.update(OPENBLAS_NUM_THREADS='1', OMP_NUM_THREADS='1')
    import numpy
    import scipy
    methods = {'baseline': (args.baseline, DIRECT),
               'candidate': (args.candidate, tuple(args.candidate_script or DIRECT))}
    def identity(label, root):
        file_overlay = label == 'candidate' and args.candidate_source_commit is not None
        original_commit = args.candidate_source_commit if file_overlay else git(root, 'rev-parse', 'HEAD')
        return {'head': original_commit,
                'file_sha256': {str(file): hashlib.sha256((root / file).read_bytes()).hexdigest()
                                for file in (*INPUTS, *PYTHON_SCOPE) if (root / file).exists()},
                'untracked_source_sha256': None if file_overlay else untracked_source_hashes(root)}
    start_identities = {label: identity(label, root) for label, (root, _) in methods.items()}
    print(json.dumps({'environment': {'platform': platform.platform(), 'cpu': args.cpu,
                                      'load_average': os.getloadavg(), 'python': sys.version,
                                      'numpy': numpy.__version__, 'scipy': scipy.__version__,
                                      'blas_threads': 1, 'omp_threads': 1},
                      'identities': start_identities}), flush=True)
    records = {label: [] for label in methods}
    for round_number in range(int(args.no_warmup), args.rounds + 1):
        baseline_first = round_number % 2 != int(args.candidate_first)
        labels = tuple(methods) if baseline_first else tuple(reversed(methods))
        for label in labels:
            try:
                summary = measure(*methods[label], os.environ, label, round_number)
            except subprocess.CalledProcessError as error:
                sys.stdout.buffer.write(error.stdout)
                sys.stderr.buffer.write(error.stderr)
                return error.returncode
            print(json.dumps({'round': round_number, 'warmup': round_number == 0, 'method': label, **summary}), flush=True)
            if round_number:
                records[label].append(summary)
    end_identities = {label: identity(label, root) for label, (root, _) in methods.items()}
    if start_identities != end_identities:
        print(json.dumps({'source_changed_during_runs': end_identities}), flush=True)
        return 1
    for label, record in records.items():
        print(json.dumps({'method': label, **{
            field: {'samples': [row[field] for row in record],
                    'median': statistics.median(row[field] for row in record)}
            for field in ('wall_seconds', 'child_cpu_seconds')}}), flush=True)
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
