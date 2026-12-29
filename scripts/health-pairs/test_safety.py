"""Small local refusal controls; no checkout or provider access."""
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

import safety


class ParkingSafety(unittest.TestCase):
    def setUp(self):
        workspace = TemporaryDirectory()
        self.addCleanup(workspace.cleanup)
        self.root = Path(workspace.name).resolve() / 'checkout'
        self.initial = [self.root / name for name in (
            '.vitepress/dist', 'node_modules/.cache', 'public/drawing-gallery')]
        self.prefix = self.initial + [self.root / 'project/str/studies/__pycache__']
        for path in self.initial:
            path.mkdir(parents=True)
        self.prefix[-1].parent.mkdir(parents=True)

    def test_exact_initial_and_prefix(self):
        safety.verify(self.root, self.initial[::-1])
        self.prefix[-1].mkdir()
        safety.verify(self.root, self.prefix)
        with self.assertRaises(ValueError):
            safety.verify(self.root, self.initial)

    def test_inventory(self):
        for paths in ([], self.initial[1:], self.initial * 2, self.prefix,
                      self.initial + [self.root.parent / 'private'],
                      self.initial + [self.root / 'other/../public/drawing-gallery']):
            with self.subTest(paths=paths), self.assertRaises(ValueError):
                safety.verify(self.root, paths)

    def test_near_names_and_unknowns_are_not_moved(self):
        for name in ('.vitepress/dist-old', '.vitepress/cache', '.vitepress/dist/child',
                     'node_modules/.cache2', 'node_modules/.vite', 'node_modules/.vite-temp',
                     'public/drawing-gallery.old', 'project/str/studies/__pycache__2',
                     'publication/dist', 'untracked'):
            path = self.root / name
            path.mkdir(parents=True)
            with self.subTest(name=name), self.assertRaises(ValueError):
                safety.verify(self.root, self.initial + [path])
            self.assertTrue(path.is_dir())

    def test_regular_files_and_symlinks(self):
        self.prefix[-1].mkdir()
        for path in self.prefix:
            path.rmdir()
            path.write_bytes(b'unchanged')
            with self.subTest(path=path), self.assertRaises(ValueError):
                safety.verify(self.root, self.prefix)
            self.assertEqual(path.read_bytes(), b'unchanged')
            path.unlink()
            for target in (self.root, self.root / 'absent'):
                path.symlink_to(target)
                with self.subTest(path=path, target=target), self.assertRaises(ValueError):
                    safety.verify(self.root, self.prefix)
                path.unlink()
            path.mkdir()

    def test_intermediate_and_checkout_symlink(self):
        outside = self.root.parent / 'outside'
        (self.root / 'public').rename(outside)
        (self.root / 'public').symlink_to(outside)
        with self.assertRaises(ValueError):
            safety.verify(self.root, self.initial)
        (self.root / 'public').unlink()
        outside.rename(self.root / 'public')
        alias = self.root.parent / 'alias'
        alias.symlink_to(self.root)
        with self.assertRaises(ValueError):
            safety.verify(alias, [alias / path.relative_to(self.root) for path in self.initial])


if __name__ == '__main__':
    unittest.main()
