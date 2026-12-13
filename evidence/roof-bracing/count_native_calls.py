"""Count real roof builds and RHS solves while running a native command."""

import builtins
import collections
import json
from pathlib import Path
import runpy
import sys
import types


monitor = sys.monitoring
tool_id = monitor.PROFILER_ID
monitor.use_tool_id(tool_id, 'native roof bracing call census')
start_event = monitor.events.PY_START
counts = collections.Counter()
requests = []
watched_functions = {
    'current-house-roof-bracing.py': {'state', 'build'},
    'structural-linear.py': {'factor', 'solve'},
}


def enter(code, offset):
    frame = sys._getframe(1)
    caller = Path(frame.f_back.f_code.co_filename).name if frame.f_back else ''
    counts[Path(code.co_filename).name, code.co_name, caller] += 1
    if code.co_name == 'state':
        values = frame.f_locals
        requests.append({
            'active': values['active'], 'inside': values['inside'], 'roofspace': values['roofspace'],
            'springsAt': sorted((values['springsAt'] or {}).items()),
            'ringPlanEI': values['ringPlanEI'], 'ridgeStiff': values['ridgeStiff'],
        })


monitor.register_callback(tool_id, start_event, enter)
original_compile = builtins.compile


def select(code, functions):
    if code.co_name in functions:
        monitor.set_local_events(tool_id, code, start_event)
    for child in code.co_consts:
        if isinstance(child, types.CodeType):
            select(child, functions)


def monitored_compile(source, filename, mode, *args, **kwargs):
    compiled = original_compile(source, filename, mode, *args, **kwargs)
    functions = watched_functions.get(Path(filename).name) if isinstance(filename, str) else None
    if functions and isinstance(compiled, types.CodeType):
        select(compiled, functions)
    return compiled


builtins.compile = monitored_compile
script = Path(sys.argv[1]).resolve()
sys.path.insert(0, str(script.parent))
sys.argv[:] = [str(script), *sys.argv[2:]]
try:
    runpy.run_path(str(script), run_name='__main__')
finally:
    print(json.dumps({
        'counts': [[*key, count] for key, count in sorted(counts.items())],
        'requests': requests,
    }, sort_keys=True), file=sys.stderr)
    builtins.compile = original_compile
