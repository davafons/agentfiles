from datetime import datetime, timezone
import importlib.machinery
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest


loader = importlib.machinery.SourceFileLoader("ccusage", str(Path(__file__).parents[1] / "bin/ccusage"))
spec = importlib.util.spec_from_loader(loader.name, loader)
ccusage = importlib.util.module_from_spec(spec)
loader.exec_module(ccusage)


class CcusageTests(unittest.TestCase):
    def test_export_counts_forks_once_and_leaves_bridge_to_claude(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            direct = {"kind": "settings", "model": {"provider": "openai-codex", "model": "configured"}}
            bridge = {"kind": "settings", "model": {"provider": "claude-bridge", "model": "opus"}}
            answer = {"kind": "commit", "at": 1797120000123, "commit": {"answer": {
                "usage": {"input": 100, "cacheRead": 70, "cacheWrite": 20, "output": 30},
                "origin": {"model": "actual"},
            }}}
            for name, settings in (("original", direct), ("fork", direct), ("bridge", bridge)):
                log = root / "sessions" / name / "events.jsonl"
                log.parent.mkdir(parents=True)
                log.write_text("".join(f"{json.dumps(row)}\n" for row in (settings, answer)))
            incomplete = dict(answer, commit={"answer": {"usage": {"output": 1}}})
            with (root / "sessions/original/events.jsonl").open("a") as stream:
                stream.write(json.dumps(incomplete) + "\n")

            output = root / "export"
            self.assertEqual(ccusage.export_yuke(root / "sessions", output), 1)
            [export] = list(output.glob("*.jsonl"))
            header, message = map(json.loads, export.read_text().splitlines())
            self.assertEqual(header["type"], "session")
            self.assertTrue(message["timestamp"].endswith(".123Z"))
            observed = datetime.fromisoformat(message["timestamp"].replace("Z", "+00:00"))
            self.assertEqual(observed, datetime.fromtimestamp(answer["at"] / 1000, timezone.utc))
            self.assertEqual(message["message"]["model"], "actual")
            self.assertEqual(message["message"]["usage"],
                             {"input": 10, "output": 30, "cacheRead": 70, "cacheWrite": 20, "totalTokens": 130})
