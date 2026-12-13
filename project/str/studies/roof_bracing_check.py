"""Check the three STR roof-bracing receipts in their ordinary order."""
from pathlib import Path
import runpy

from roof_bracing_result import RoofBracingSolver


def check():
    studies = Path(__file__).resolve().parent
    solver = RoofBracingSolver()
    nominal = solver.nominal
    route = runpy.run_path(str(studies / 'current-house-roof-route.py'))
    route['check_route'](nominal, 'check')
    stiffness = runpy.run_path(str(studies / 'current-house-roof-stiffness.py'))
    stiffness['check_stiffness'](solver, 'check')
    membrane = runpy.run_path(str(studies / 'current-house-membrane-reactions.py'))
    membrane['check_membrane_reactions'](nominal, 'check')


if __name__ == '__main__':
    check()
