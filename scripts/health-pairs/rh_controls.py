"""Execute every original four-role control against the current reviewed roster."""
from pathlib import Path
import runpy
import sys
import paired_health as pilot

here = Path('scripts/rh-four').resolve()
sys.path.insert(0, str(here))
# Keep the original workflow and its exact pinned hash under test.
pilot.cold.WORKFLOW = '.github/workflows/shadow-rh-four.yml'
import readback
if Path(readback.__file__).resolve() != here/'readback.py':
    raise RuntimeError('foreign ledger controls')
runpy.run_path(str(here/'test_run.py'), run_name='__main__')
