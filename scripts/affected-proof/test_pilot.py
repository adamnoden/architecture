"""Focused shadow refusal controls. Does not generate a receipt."""
from copy import deepcopy
from dataclasses import replace
import json
from pathlib import Path
import unittest
from types import SimpleNamespace
from unittest.mock import patch

import attest
import pilot


class PilotTests(unittest.TestCase):
    def test_current_inputs(self):
        for role, count in (("identity", 46), ("outward", 23)):
            self.assertEqual(len(pilot.snapshot(role)), count)

    def test_changed_bytes(self):
        with patch.dict(pilot.INPUTS["identity"], {"compiler/core/identity.ts": "0" * 64}):
            with self.assertRaises(ValueError):
                pilot.snapshot("identity")

    def test_only_durations_may_vary(self):
        raw = (pilot.HERE / "identity.tap").read_bytes().replace(b"TIME", b"0.123")
        pilot.check_stdout("identity", raw)
        for wrong in (raw + b"\n", raw[:-1], raw.replace(b"ok 3", b"not ok 3"),
                      raw.replace(b"0.123", b"NaN"), raw.replace(b"ok 2", b"ok 1"),
                      raw.replace(b"# skipped 0", b"# skipped 1"), raw.replace(b"canonical", b"renamed"),
                      raw.replace(b"ok 1", b"ok 1 # TODO"), raw.replace(b"# pass 4", b"# pass 3")):
            with self.subTest(wrong=wrong[:18]), self.assertRaises(ValueError):
                pilot.check_stdout("identity", wrong)
        for role in ("outward", "pages"):
            with self.assertRaises(ValueError):
                pilot.check_stdout(role, raw)

    def test_canonical_source(self):
        with patch.object(attest, "git", side_effect=["H tracked\0", "b"*40 + " " + "a"*40]):
            with self.assertRaisesRegex(ValueError, "synthetic parents"):
                attest.checkout("a"*40, "b"*40, "c"*40, 1, "feature", 1, 1)

    def test_live_ref(self):
        args = SimpleNamespace(pr=2, merge="c"*40, base="a"*40, head="b"*40, branch="feature")
        pull = dict(number=2, state="open", head=dict(sha=args.head, ref=args.branch),
                    base=dict(sha=args.base, ref="main"))
        ref = dict(ref="refs/pull/2/merge", object=dict(type="commit", sha=args.merge))
        routes = {"/pulls/2": pull, "/git/ref/pull/2/merge": ref}
        attest.check_live_pr(routes, "", args)
        for change in (dict(ref="refs/pull/3/merge"), dict(object=dict(type="tag", sha=args.merge)),
                       dict(object=dict(type="commit", sha=args.head))):
            with self.assertRaises(ValueError):
                attest.check_live_pr(routes | {"/git/ref/pull/2/merge": ref | change}, "", args)

    def test_hidden_index(self):
        for flag in ("h", "S", "s"):
            with patch.object(attest, "git", return_value=f"H tracked\0{flag} hidden\0"):
                with self.assertRaisesRegex(ValueError, "hidden index state"):
                    attest.checkout("a"*40, "b"*40, "c"*40, 1, "feature", 1, 1)

    def test_role_and_command(self):
        report = dict(schema="affected-proof-cold-shadow/1", decision="FULL_COLD", reuseAuthorized=False,
                      source={"event": "pull_request"}, machine="x86_64", roles={
                          "identity": {"projected": {}, "argv": pilot.COMMANDS["outward"]}, "outward": {}})
        for replacement in ({"roles": {}}, {"source": {"event": "push"}}, {"reuseAuthorized": True},
                            {"decision": "REUSE"}, {"roles": {"outward": {}}}, {}):
            with self.assertRaises(ValueError):
                attest.check_report(json.dumps(report | replacement).encode(), report["source"])

    def test_ledger_projection_and_readback(self):
        # Exact provider projection observed for PR #1909, run 52293783088
        # attempt 1. These are frozen fixtures, not a live origin authentication.
        cold = json.loads("{\"id\":161723488196,\"name\":\"Cold comparison\",\"completed_at\":\"2026-12-28T12:26:23Z\"}")
        ledger = json.loads("{\"id\":161726465762,\"run_id\":52293783088,\"run_attempt\":1,\"name\":\"Ledger 18049416825 ee6433e5b90bd45aaf4ec30891a57c5a1d1e96ab83dd699a1e920a2529903c01 bfb65dcf335e28fbc0ab0017e28dde4a8a15050b173db645ddc09f59bd7e84a4-128813\",\"status\":\"completed\",\"conclusion\":\"success\",\"head_sha\":\"3b650189060c2c63912daf4b30bbe842fffb9036\",\"head_branch\":\"work/pco-affected-proof-shadow-g2-20261228\",\"started_at\":\"2026-12-28T12:26:29Z\",\"completed_at\":\"2026-12-28T12:26:32Z\",\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1,\"started_at\":\"2026-12-28T12:26:30Z\",\"completed_at\":\"2026-12-28T12:26:30Z\"},{\"name\":\"Record shadow disposition\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2,\"started_at\":\"2026-12-28T12:26:30Z\",\"completed_at\":\"2026-12-28T12:26:30Z\"},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3,\"started_at\":\"2026-12-28T12:26:31Z\",\"completed_at\":\"2026-12-28T12:26:31Z\"}]}")
        policy = attest.provider.OriginPolicy(
            "adamnoden/architecture", 1400806405, 471509497,
            attest.WORKFLOW, attest.WORKFLOW, "pull_request", 52293783088, 1,
            "3b650189060c2c63912daf4b30bbe842fffb9036", "work/pco-affected-proof-shadow-g2-20261228", 1909,
            "42ac9c624f9f85db44b05ceceb2a8577c92170f0", cold["id"], cold["name"], "pilot",
            attest.STEPS, "Compare", "Upload")
        origin = dict(runStartedAt="2026-12-28T12:20:56Z", runUpdatedAt="2026-12-28T12:26:33Z",
                      jobCompletedAt=cold["completed_at"])
        root = "/repos/adamnoden/architecture"
        path = root + "/actions/runs/52293783088/attempts/1/jobs"
        numeric_path = root + "/actions/jobs/" + str(ledger["id"])
        with patch.object(attest.provider, "pages", return_value=[cold, ledger]):
            exact = attest.check_ledger({numeric_path: ledger}, root, path, ledger, policy, origin)
        self.assertEqual(exact["jobId"], ledger["id"])
        self.assertEqual(exact["jobName"], ledger["name"])
        self.assertEqual(exact["attemptProof"], "EXACT_ATTEMPT_ENDPOINT_PLUS_EXPLICIT_JOB_FIELD")

        # Provider can omit run_attempt; same exact-list membership and
        # strict-later chronology as cold must still accept the documented shape.
        missing_attempt = deepcopy(ledger)
        del missing_attempt["run_attempt"]
        with patch.object(attest.provider, "pages", return_value=[cold, missing_attempt]):
            result = attest.check_ledger({numeric_path: missing_attempt}, root, path,
                                         missing_attempt, policy, origin)
        self.assertEqual(result["attemptProof"], "EXACT_ATTEMPT_ENDPOINT_PLUS_STRICT_START")

        # Retry copies old successful jobs with a new ID and an explicit new
        # run_attempt field. The old times cannot be accepted as fresh.
        copied = deepcopy(ledger)
        copied.update(id=ledger["id"] + 1, run_attempt=2)
        with self.assertRaisesRegex(ValueError, "outside attempt chronology"):
            attest.ledger_projection(copied, replace(policy, attempt=2),
                origin | {"runStartedAt": "2026-12-28T12:27:00Z",
                          "runUpdatedAt": "2026-12-28T12:30:00Z"})

        # A valid in-attempt ledger still cannot predate the cold dependency.
        early = deepcopy(ledger)
        early["started_at"] = "2026-12-28T12:26:20Z"
        with self.assertRaisesRegex(ValueError, "before its cold dependency"):
            attest.ledger_projection(early, policy, origin)

        # Numeric metadata cannot be treated as a name-only readback.
        drift = deepcopy(ledger)
        drift["started_at"] = "2026-12-28T12:26:28Z"
        with patch.object(attest.provider, "pages", return_value=[cold, ledger]):
            with self.assertRaisesRegex(ValueError, "numeric ledger readback changed"):
                attest.check_ledger({numeric_path: drift}, root, path, ledger, policy, origin)

        stale_inventory = deepcopy(ledger)
        stale_inventory["started_at"] = "2026-12-28T12:26:28Z"
        with patch.object(attest.provider, "pages", return_value=[cold, stale_inventory]):
            with self.assertRaisesRegex(ValueError, "ledger attempt readback changed"):
                attest.check_ledger({numeric_path: ledger}, root, path, ledger, policy, origin)

        for key, value in (("head_branch", "wrong"), ("status", "in_progress"),
                           ("conclusion", "failure"), ("run_attempt", 2)):
            changed = deepcopy(ledger)
            changed[key] = value
            with self.subTest(key=key), self.assertRaises(ValueError):
                attest.ledger_projection(changed, policy, origin)
        changed = deepcopy(ledger)
        changed["steps"][1]["name"] = "unexpected step"
        with self.assertRaisesRegex(ValueError, "reviewed job steps"):
            attest.ledger_projection(changed, policy, origin)

    def test_projection_boundary(self):
        self.assertEqual(set(pilot.INPUTS), {"identity", "outward"})
        for role, inventory in pilot.INPUTS.items():
            for path in inventory:
                self.assertFalse(Path(path).is_absolute())
                self.assertFalse(set(Path(path).parts) & {".git", ".."})
                self.assertNotIn("proof-receipt", path)
                self.assertEqual(path.startswith("project/"), role == "outward")


if __name__ == "__main__":
    unittest.main()
