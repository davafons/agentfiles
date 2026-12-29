"""Check that install links each part, leaves what isn't ours alone, and that check finds drift."""
import importlib.machinery
import importlib.util
import json
import os
from pathlib import Path
import subprocess
import shutil
import tempfile
import unittest
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
loader = importlib.machinery.SourceFileLoader("agentfiles", str(ROOT / "bin/agentfiles"))
spec = importlib.util.spec_from_loader(loader.name, loader)
agentfiles = importlib.util.module_from_spec(spec)
loader.exec_module(agentfiles)

EVERY_PART = sorted({part for parts in agentfiles.PROFILES.values() for part in parts})


def target(path):
    return Path(os.readlink(path))


class Install(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.home = Path(temporary.name)

    def install(self, parts=EVERY_PART):
        with mock.patch("sys.stdout"):
            return agentfiles.install(self.home, parts)

    def test_every_source_of_every_profile_exists(self):
        for profile, parts in agentfiles.PROFILES.items():
            for target, source in agentfiles.plan(parts).items():
                self.assertTrue(source.exists(), f"{profile}: {target} -> {source}")

    def test_install_links_each_part_and_runs_twice(self):
        for _ in range(2):
            self.assertEqual(self.install(), 0)
        rules = ROOT / "rules/AGENTS.md"
        for path in (".agents/AGENTS.md", ".claude/CLAUDE.md", ".codex/AGENTS.md", ".gemini/AGENTS.md"):
            self.assertEqual(target(self.home / path), rules)
        for folder in agentfiles.SKILL_DIRS:
            for skill in ("write-copy", "write-microcopy"):
                self.assertEqual(target(self.home / folder / skill), ROOT / "skills" / skill)
        self.assertEqual(target(self.home / ".config/yuke/plugins/shell"), ROOT / "yuke/plugins/shell")
        self.assertEqual(target(self.home / ".mcporter/mcporter.json"), ROOT / "mcp/mcporter.json")
        self.assertEqual(target(self.home / "bin/karakeep-mcp"), ROOT / "mcp/karakeep-mcp")
        self.assertEqual(target(self.home / "bin/ccusage"), ROOT / "bin/ccusage")
        self.assertFalse((self.home / "bin/KARAKEEP.md").exists())
        self.assertFalse((self.home / ".config/yuke/README.md").exists())

    def test_install_keeps_a_file_of_the_user_and_links_the_rest(self):
        user_skill = self.home / ".claude/skills/write-copy"
        user_skill.mkdir(parents=True)
        (user_skill / "SKILL.md").write_text("mine")
        self.assertEqual(self.install(), 1)
        self.assertEqual((user_skill / "SKILL.md").read_text(), "mine")
        self.assertTrue((self.home / ".agents/skills/write-copy").is_symlink())

    def test_install_keeps_a_link_to_somewhere_else(self):
        elsewhere = self.home / "elsewhere.md"
        elsewhere.write_text("x")
        link = self.home / ".claude/CLAUDE.md"
        link.parent.mkdir(parents=True)
        link.symlink_to(elsewhere)
        self.assertEqual(self.install(["rules"]), 1)
        self.assertEqual(target(link), elsewhere)

    def test_install_replaces_links_and_folders_of_links_into_the_repository(self):
        old = self.home / ".claude/skills/write-copy"
        old.parent.mkdir(parents=True)
        old.symlink_to(ROOT / "agents/.agents/personal/skills/write-copy")  # an old layout's path
        plugin = self.home / ".config/yuke/plugins/shell"
        plugin.mkdir(parents=True)
        (plugin / "index.ts").symlink_to(ROOT / "yuke/.config/yuke/plugins/shell/index.ts")
        self.assertEqual(self.install(), 0)
        self.assertEqual(target(old), ROOT / "skills/write-copy")
        self.assertEqual(target(plugin), ROOT / "yuke/plugins/shell")

    def test_install_removes_links_into_the_repository_that_nothing_installs(self):
        gone = self.home / ".claude/agents/dav-agent.md"
        gone.parent.mkdir(parents=True)
        gone.symlink_to(ROOT / "davstack/agents/dav-agent.md")
        theirs = self.home / ".claude/agents/theirs.md"
        theirs.symlink_to(self.home / "missing.md")
        self.assertEqual(self.install(), 0)
        self.assertFalse(gone.is_symlink())
        self.assertTrue(theirs.is_symlink())

    def test_install_removes_the_links_of_a_part_the_profile_drops(self):
        self.install()
        self.install(["bin"])
        self.assertFalse((self.home / ".claude/CLAUDE.md").exists())
        self.assertFalse((self.home / ".gemini/AGENTS.md").is_symlink())
        self.assertTrue((self.home / "bin/ccusage").is_symlink())
        self.assertFalse((self.home / "bin/karakeep-mcp").exists())


class Check(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.home = Path(temporary.name)
        with mock.patch("sys.stdout"):
            agentfiles.install(self.home, EVERY_PART)
        codex = (ROOT / "codex/config.toml").read_text()
        (self.home / ".codex/config.toml").write_text(codex)
        for name in ("provider_problems", "missing_dependencies"):
            patch = mock.patch.object(agentfiles, name, lambda *args: [])
            patch.start()
            self.addCleanup(patch.stop)
        for name in ("credential_problems", "browser_problems"):
            patch = mock.patch.object(agentfiles, name, lambda *args: iter(()))
            patch.start()
            self.addCleanup(patch.stop)

    def check(self):
        return agentfiles.check(self.home, EVERY_PART)

    def test_a_fresh_install_passes(self):
        self.assertEqual(self.check(), [])

    def test_a_missing_link_fails(self):
        (self.home / ".claude/settings.json").unlink()
        self.assertTrue(any(".claude/settings.json is not a link" in line for line in self.check()))

    def test_a_dangling_link_of_someone_else_fails(self):
        (self.home / ".claude/skills/old").symlink_to(self.home / "gone")
        self.assertTrue(any(line.startswith("dangling link:") for line in self.check()))

    def test_codex_drift_fails(self):
        (self.home / ".codex/config.toml").write_text('model = "other"\n')
        self.assertTrue(any(line.startswith("codex model is 'other'") for line in self.check()))

    def test_a_server_in_mcporter_and_in_claude_fails(self):
        (self.home / ".claude.json").write_text(json.dumps({"mcpServers": {"karakeep": {}}}))
        self.assertIn("MCP server karakeep is in mcporter and in Claude Code: claude mcp remove karakeep -s user",
                      self.check())

    def test_a_secret_written_into_the_manifest_fails_but_a_variable_passes(self):
        servers = {"a": {"env": {"API_KEY": "literal"}}, "b": {"env": {"API_KEY": "${KEY}"}}}
        self.assertEqual(len(list(agentfiles.written_secrets(servers))), 1)


class Providers(unittest.TestCase):
    def test_a_missing_provider_skill_fails(self):
        with tempfile.TemporaryDirectory() as home, mock.patch("shutil.which", return_value="/bin/true"):
            problems = list(agentfiles.provider_problems(Path(home)))
        self.assertEqual(problems, [f"missing provider skill: {home}/.agents/skills/{p} (run make sync)"
                                    for p in agentfiles.PROVIDERS])


class Machine(unittest.TestCase):
    def test_a_missing_command_names_its_part_and_how_to_install_it(self):
        with mock.patch("shutil.which", lambda command: None if command == "jj" else "/bin/true"):
            self.assertEqual(list(agentfiles.missing_dependencies(["skills"])),
                             ["missing jj, which skills needs: make deps"])

    def test_the_browser_needs_the_extension_token(self):
        with tempfile.TemporaryDirectory() as home, mock.patch.object(agentfiles, "BRAVE", Path(home)):
            env = Path(home) / ".config/playwright-cli/env"
            env.parent.mkdir(parents=True)
            env.write_text("PLAYWRIGHT_MCP_EXTENSION_TOKEN=\n")
            self.assertEqual(len(list(agentfiles.browser_problems(Path(home)))), 1)
            env.write_text("PLAYWRIGHT_MCP_EXTENSION_TOKEN=abc\n")
            self.assertEqual(list(agentfiles.browser_problems(Path(home))), [])

    def test_on_linux_each_launcher_needs_a_credential_file_only_its_owner_reads(self):
        with tempfile.TemporaryDirectory() as home, mock.patch.object(agentfiles.sys, "platform", "linux"), \
                mock.patch.dict(os.environ, {"XDG_CONFIG_HOME": ""}):
            problems = list(agentfiles.credential_problems(Path(home)))
            self.assertIn(f"missing {home}/.config/grafana/api-key for grafana-mcp: "
                          "save the credential there with mode 600", problems)
            names = ["bing-webmaster", "grafana", "karakeep", "posthog", "umami"]
            self.assertEqual(len(problems), len(names))
            for name in names:
                file = Path(home) / ".config" / name / "api-key"
                file.parent.mkdir(parents=True)
                file.write_text("key")
                file.chmod(0o600)
            self.assertEqual(list(agentfiles.credential_problems(Path(home))), [])
            file.chmod(0o644)
            self.assertEqual(list(agentfiles.credential_problems(Path(home))),
                             [f"{file} for umami-mcp is readable by others: chmod 600 {file}"])


class Credential(unittest.TestCase):
    def read(self, config):
        return subprocess.run([ROOT / "mcp/mcp-credential", "grafana"], capture_output=True, text=True,
                              env={**os.environ, "XDG_CONFIG_HOME": config})

    def test_the_file_is_read_only_while_no_one_else_can_read_it(self):
        with tempfile.TemporaryDirectory() as config:
            file = Path(config) / "grafana/api-key"
            file.parent.mkdir()
            file.write_text("secret")
            file.chmod(0o600)
            self.assertEqual(self.read(config).stdout, "secret")
            file.chmod(0o644)
            result = self.read(config)
            self.assertEqual((result.returncode, result.stdout), (1, ""))
            self.assertIn("chmod 600", result.stderr)


class Ignored(unittest.TestCase):
    @unittest.skipUnless(shutil.which("git"), "Git is required for ignore checks")
    def test_credentials_and_generated_files_are_ignored(self):
        ignored = ["mcp/.env", "mcp/.env.local", "yuke/auth.json", "yuke/tsconfig.json",
                   "tests/__pycache__/fixture.pyc", "notes.tmp", "api.key"]
        visible = ["mcp/.env.example", "yuke/config.json", "claude/settings.json"]
        with tempfile.TemporaryDirectory() as directory:
            subprocess.run(["git", "init", "-q", directory], check=True)
            shutil.copyfile(ROOT / ".gitignore", Path(directory) / ".gitignore")
            result = subprocess.run(["git", "-C", directory, "check-ignore", "--stdin"],
                                    input="\n".join(ignored + visible) + "\n", capture_output=True, text=True)
        self.assertEqual(result.stdout.splitlines(), ignored)


if __name__ == "__main__":
    unittest.main()
