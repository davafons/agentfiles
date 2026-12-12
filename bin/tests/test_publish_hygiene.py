"""Check profile packages, credential exclusions, and Stow publication boundaries."""
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]


class PublishHygiene(unittest.TestCase):
    def test_every_profile_package_exists(self):
        for profile in sorted((ROOT / "profiles").glob("*.mk")):
            line = next(line for line in profile.read_text().splitlines()
                        if line.startswith("PROFILE_PACKAGES :="))
            for package in line.split(":=", 1)[1].split():
                self.assertTrue((ROOT / package).is_dir(), f"{profile.name}: {package}")

    @unittest.skipUnless(shutil.which("git"), "Git is required for ignore checks")
    def test_credentials_and_generated_files_are_ignored(self):
        ignored = [
            "yuke-rust/.config/yuke-rust/monid.key",
            "yuke-rust/.config/yuke-rust/tsconfig.json",
            "yuke-rust/.config/yuke-rust/.env",
            "yuke-rust/.config/yuke-rust/.env.local",
            "hermes/config.local.yaml",
            "claude/.claude/history.jsonl",
            "bin/tests/__pycache__/fixture.pyc",
            "fxwald1le1.tmp",
        ]
        visible = ["yuke-rust/.config/yuke-rust/.env.example", "yuke-rust/.config/yuke-rust/config.json",
                   "yuke-rust/.config/yuke-rust/providers.json", "claude/.claude/settings.json"]
        with tempfile.TemporaryDirectory(prefix="agentfiles-ignore-tests-") as directory:
            subprocess.run(["git", "init", "-q", directory], check=True)
            shutil.copyfile(ROOT / ".gitignore", Path(directory) / ".gitignore")
            result = subprocess.run(
                ["git", "-C", directory, "check-ignore", "--stdin"],
                input="\n".join(ignored + visible) + "\n", capture_output=True, text=True,
                check=True,
            )
            self.assertEqual(result.stdout.splitlines(), ignored)

    @unittest.skipUnless(shutil.which("stow"), "GNU Stow is required")
    def test_yuke_rust_stow_plan_links_only_the_profile(self):
        output = self.stow_plan("yuke-rust")
        self.assertIn("LINK: .config/yuke-rust/config.json =>", output)
        self.assertIn("LINK: .config/yuke-rust/providers.json =>", output)
        self.assertIn("LINK: .config/yuke-rust/plugins/vim/plugin.json =>", output)
        for private in ("tests/", "scripts/", "state/", "skills/", "docs/", "biome.json"):
            self.assertNotIn(f"LINK: {private}", output)
        self.assertNotIn("__pycache__", output)
        for document in (ROOT / "yuke-rust").glob("*.md"):
            self.assertNotIn(f"LINK: {document.name} =>", output)

    @unittest.skipUnless(shutil.which("stow"), "GNU Stow is required")
    def test_yuke_stow_plan_links_only_the_profile(self):
        output = self.stow_plan("yuke")
        for name in ("config.json", "providers.json", "plugins.lock", "SYSTEM.md"):
            self.assertIn(f"LINK: .config/yuke/{name} =>", output)
        for name in ("README.md", ".config/yuke/auth.json", ".config/yuke/tsconfig.json"):
            self.assertNotIn(f"LINK: {name} =>", output)

    @unittest.skipUnless(shutil.which("stow"), "GNU Stow is required")
    def test_agents_stow_plan_links_the_rules_and_not_the_skill_sources(self):
        output = self.stow_plan("agents")
        self.assertIn("LINK: .agents/AGENTS.md =>", output)
        self.assertIn("LINK: .mcporter/mcporter.json =>", output)
        for private in (".agents/davstack", ".agents/personal"):
            self.assertNotIn(f"LINK: {private}", output)

    def stow_plan(self, package):
        """The dry-run output of linking `package` into an empty home, which must stay empty."""
        with tempfile.TemporaryDirectory(prefix="agentfiles-stow-tests-") as home:
            result = subprocess.run(
                ["stow", "--no-folding", "-n", "-v", "-d", str(ROOT), "-t", home, package],
                capture_output=True, text=True, check=True,
            )
            self.assertEqual(list(Path(home).iterdir()), [])
            return result.stdout + result.stderr


if __name__ == "__main__":
    unittest.main()
