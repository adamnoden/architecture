import hashlib
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import access


class AccessTest(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)

    def test_real_transients_and_parent_listing(self):
        folder = self.root / "private-cache"
        folder.mkdir()
        secret = folder / os.fsdecode(b"private-\xff")
        secret.write_bytes(b"payload")
        transient = folder / "gone"
        with access.observe(self.root) as report:
            list(self.root.iterdir())
            list(folder.iterdir())
            secret.read_bytes()
            transient.write_bytes(b"gone")
            transient.unlink()
            (folder / "new").mkdir()
            (folder / "new" / "unobserved").write_bytes(b"now")
        access.validate(report)
        for path in (b".", b"private-cache", b"private-cache/private-\xff"):
            self.assertIn(hashlib.sha256(path).hexdigest(), report["reads"])
        self.assertIn(access.key("private-cache/gone"), report["writes"])
        self.assertEqual(report["gaps"], [access.key("private-cache/new")])
        self.assertNotIn("private-", json.dumps(report))
        self.assertNotIn("payload", json.dumps(report))

    def test_scope_and_tracked_writes(self):
        for name in (".git", "node_modules/library", "node_modules/.cache", "node_modules/.vite-temp"):
            directory = self.root / name
            directory.mkdir(parents=True)
            (directory / "test").write_text("read")
        tracked = self.root / "tracked"
        tracked.write_text("initial")
        with access.observe(self.root, {"tracked"}) as report:
            tracked.read_bytes()
            tracked.write_text("new")
            list((self.root / "node_modules").iterdir())
            for name in (".git", "node_modules/library", "node_modules/.cache", "node_modules/.vite-temp"):
                (self.root / name / "test").read_bytes()
        self.assertEqual(report["writes"], [access.key("tracked")])
        self.assertEqual(report["reads"], sorted(map(access.key, (
            "node_modules", "node_modules/.cache/test", "node_modules/.vite-temp/test"))))

    def test_invalidated_watch_fails_closed(self):
        folder = self.root / "private"
        folder.mkdir()
        with self.assertRaisesRegex(ValueError, "invalid checkout"):
            with access.observe(self.root) as report:
                folder.rmdir()
        self.assertEqual(report, {})

    def test_lost_and_corrupt_events(self):
        for wd, mask, size in ((-1, 0x4000, 0), (1, 0x8000, 0), (1, 0x2000, 0),
                               (2, 1, 0), (1, 0, 0), (1, 1, 16)):
            with self.assertRaises(ValueError):
                list(access._events(access.EVENT.pack(wd, mask, 0, size), {1: Path(".")}))
        overflow = access.EVENT.pack(-1, 0x4000, 0, 0)
        with patch.object(access.os, "read", return_value=overflow):
            with self.assertRaises(ValueError):
                with access.observe(self.root) as report:
                    pass
        self.assertFalse(report)

    def test_schema_refusals(self):
        with access.observe(self.root) as report:
            list(self.root.iterdir())
        token = access.key(".")
        for edit in (dict(reads=["raw"]), dict(raw="secret"), dict(events=True), dict(watches=0),
                     dict(reads=[token, token]), dict(gaps=[token]), dict(closure="COMPLETE")):
            with self.assertRaises(ValueError):
                access.validate(report | edit)

    def test_failure_does_not_publish(self):
        with self.assertRaises(RuntimeError):
            with access.observe(self.root) as report:
                raise RuntimeError()
        self.assertEqual(report, {})


if __name__ == "__main__":
    unittest.main()
