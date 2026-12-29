"""Checks for the generated portfolio pages and the exported robot trajectory."""
import json
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]


class PortfolioTest(unittest.TestCase):
    def test_recording_metrics(self):
        run = json.loads((ROOT / "src/data/physicalAI.json").read_text())
        data = run["rows"]
        self.assertEqual(len(data), 1202)
        self.assertEqual(len(run["start"]), 5)
        self.assertEqual(max(row[4] for row in data) < 0.001, True)
        window = [row for row in data if run["start"][4] <= row[0] <= run["end"]]
        self.assertEqual(len(window), 389)
        peak = max(window, key=lambda row: row[3])
        self.assertAlmostEqual(peak[3], 0.266, places=3)
        self.assertEqual(peak[0], 110.7)

    def test_credential_and_project_routes(self):
        for prefix in ("", "ja/", "zh/"):
            root = ROOT / "dist" / prefix
            with self.subTest(prefix=prefix):
                home = (root / "index.html").read_text()
                cv = (root / "cv/index.html").read_text()
                projects = (root / "projects/index.html").read_text()
                replay = (root / "physical-ai/index.html").read_text()
                for page in (home, cv):
                    self.assertIn("AWS Certified Solutions Architect", page)
                    self.assertIn("Physical AI 応用編1", page)
                for page in (home, cv, projects):
                    self.assertIn(f'href="/{prefix}physical-ai/"',page)
                self.assertIn("0.266", replay)
                self.assertIn('src="/physical-ai/run.mp4"', replay)
                self.assertIn("multilingual-vlm-unlearning-thesis-public", home)
                self.assertIn("Interview-Practice-Graduate-public", home)
                self.assertIn("OpenInterview-Coach", projects)
                self.assertIn(f'href="/{prefix}handwriting-layout/"', projects)
