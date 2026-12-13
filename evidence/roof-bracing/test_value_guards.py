"""Synthetic tests for V2 request and case identity. Runs no native solve."""

from importlib.util import module_from_spec, spec_from_file_location
from math import nextafter
from pathlib import Path
import sys
import unittest
from unittest.mock import patch


adapter = Path(sys.argv.pop(1)).resolve()
specification = spec_from_file_location('roof_bracing_guard_probe', adapter)
bracing = module_from_spec(specification)
sys.modules[specification.name] = bracing
specification.loader.exec_module(bracing)


class BracingValueGuards(unittest.TestCase):
    def test_request_detaches_input_and_keeps_nearby_spring_separate(self):
        spring_point = [332.5, 332.5]
        springs = [[spring_point, 40000.]]
        request = bracing.SolveRequest(False, False, True, springs)
        original_identity = request.exact_identity
        spring_point[0] = 11667.5
        springs[0][1] = 250000.
        springs.append([[11667.5, 11667.5], 10000.])

        self.assertEqual(request.exact_identity, original_identity)
        self.assertEqual(dict(request.upper_springs), {(332.5, 332.5): 40000.})
        neighbour = bracing.SolveRequest(False, False, True,
                                         [((332.5, 332.5), nextafter(40000., 50000.))])
        self.assertNotEqual(neighbour.exact_identity, original_identity)

    def test_materialisation_scopes_equal_wind_to_separate_work(self):
        external = bracing.SolveRequest(False, False, True)
        internal = bracing.SolveRequest(False, True, True)
        wind = (1, 0)
        point = (332.5, 332.5)
        materialised = []

        with patch.object(bracing.runpy, 'run_path', side_effect=AssertionError('native solve attempted')):
            for request in (external, internal):
                solver = object.__new__(bracing.RoofBracingSolver)
                solver.sources = (('synthetic-input', 'synthetic-digest'),)
                solver.runtime = bracing.LOADED_RUNTIME
                displacement = [1., 2.]
                reaction = [3., 4., 5., 6.]
                floor = {(point, 0): 5.}
                solver._legacy = {
                    'outerTerms': {},
                    'floorLoadCases': {id(displacement): floor},
                    'caseLoads': lambda row: ({point: 7.}, {point: [-8., 9.]}),
                }
                native = [(wind, displacement, {}, {point: reaction}, [0., 0.])]
                result = solver._materialise(request, native)
                case, = result.cases
                displacement[0] = 200.
                reaction[0] = 300.
                floor[point, 0] = 400.

                self.assertEqual(case.wind, wind)
                self.assertEqual(case.displacement, (1., 2.))
                self.assertEqual(case.corner_reactions[point], (3., 4., 5., 6.))
                self.assertEqual(case.floor_loads[point, 0], 5.)
                with self.assertRaises(TypeError):
                    case.floor_loads[point, 0] = 600.
                self.assertEqual(solver._legacy['floorLoadCases'], {})
                materialised.append((result, case))

        (exterior_result, exterior_case), (interior_result, interior_case) = materialised
        self.assertNotEqual(exterior_result.identity, interior_result.identity)
        self.assertEqual(exterior_case.identity, (exterior_result.identity, wind))
        self.assertEqual(interior_case.identity, (interior_result.identity, wind))
        self.assertNotEqual(exterior_case.identity, interior_case.identity)


if __name__ == '__main__':
    unittest.main()
