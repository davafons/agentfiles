"""Tests for bin/lc-wiki path validation, local operations and SSH command construction."""
import importlib.machinery
import importlib.util
import io
import os
from pathlib import Path
import tempfile
import unittest
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
loader = importlib.machinery.SourceFileLoader("lc_wiki", str(ROOT / "bin/lc-wiki"))
spec = importlib.util.spec_from_loader(loader.name, loader)
lc_wiki = importlib.util.module_from_spec(spec)
loader.exec_module(lc_wiki)


class NormalizeRel(unittest.TestCase):
    def test_appends_md_by_default(self):
        self.assertEqual(lc_wiki.normalize_rel("Brands/wariwari"), "Brands/wariwari.md")
        self.assertEqual(lc_wiki.normalize_rel("Brands/wariwari.md"), "Brands/wariwari.md")
        self.assertEqual(lc_wiki.normalize_rel("Assets/logo.png"), "Assets/logo.png")
        self.assertEqual(lc_wiki.normalize_rel("Brands", default_md=False), "Brands")

    def test_rejects_traversal_and_hidden_paths(self):
        for bad in ("", " ", "/etc/passwd", "../secret", "a/../b", ".git/config", "a\\b", "a\x00b"):
            with self.subTest(bad=bad):
                with self.assertRaises(ValueError):
                    lc_wiki.normalize_rel(bad)


class LocalOperations(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.wiki = Path(tmp.name)
        env = mock.patch.dict(os.environ, {"LC_WIKI_LOCAL_DIR": str(self.wiki)}, clear=False)
        env.start()
        self.addCleanup(env.stop)

    def test_write_read_ls_search_rm(self):
        payload = b"# wariwari\n\nYouTube @wariwarijp\n"
        with mock.patch("sys.stdin", mock.Mock(buffer=io.BytesIO(payload))):
            self.assertEqual(lc_wiki.main(["write", "Brands/wariwari"]), 0)

        # --create-only refuses overwrite
        with mock.patch("sys.stdin", mock.Mock(buffer=io.BytesIO(b"nope"))), mock.patch("sys.stderr"):
            self.assertEqual(lc_wiki.main(["write", "Brands/wariwari", "--create-only"]), 1)

        # ls shows the page and skips hidden / _plug files
        (self.wiki / ".silverbullet.db").write_text("db")
        (self.wiki / "_plug").mkdir()
        (self.wiki / "_plug/test.js").write_text("js")

        out = io.StringIO()
        with mock.patch("sys.stdout", out):
            self.assertEqual(lc_wiki.main(["ls"]), 0)
        self.assertEqual(out.getvalue().strip(), "Brands/wariwari.md")

        # search matches case-insensitively
        out = io.StringIO()
        with mock.patch("sys.stdout", out):
            self.assertEqual(lc_wiki.main(["search", "WARIWARIJP"]), 0)
        self.assertEqual(out.getvalue().strip(), "Brands/wariwari.md:3:YouTube @wariwarijp")

        # read returns exact bytes
        buf = io.BytesIO()
        with mock.patch("sys.stdout", mock.Mock(buffer=buf)):
            self.assertEqual(lc_wiki.main(["read", "Brands/wariwari"]), 0)
        self.assertEqual(buf.getvalue(), payload)

        # rm deletes the page
        self.assertEqual(lc_wiki.main(["rm", "Brands/wariwari"]), 0)
        self.assertFalse((self.wiki / "Brands/wariwari.md").exists())


class SshCommand(unittest.TestCase):
    def test_builds_batch_ssh_command(self):
        with mock.patch.dict(os.environ, {"LC_WIKI_HOST": "silver", "LC_WIKI_ROOT": "/srv/wiki"}, clear=False):
            cmd = lc_wiki.build_ssh_command("read", ["Brands/wariwari.md"])
        self.assertEqual(cmd[:6], ["ssh", "-o", "BatchMode=yes", "-o", "ConnectTimeout=10", "silver"])
        self.assertIn("Brands/wariwari.md", cmd[6])
        self.assertIn("/srv/wiki", cmd[6])


if __name__ == "__main__":
    unittest.main()
