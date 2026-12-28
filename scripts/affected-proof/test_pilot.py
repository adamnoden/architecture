"""Focused shadow refusal controls. Does not generate a receipt."""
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
