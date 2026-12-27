"""Check adjective stems and their attested surface forms with Audition."""
import csv
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
AU = os.environ.get("AU", "au")


class AdjectiveTests(unittest.TestCase):
    def test_adjective_forms(self):
        with (ROOT / "src/lexicon.csv").open(newline="") as f:
            entries = {row["id"]: row["translation"] for row in csv.DictReader(f)}
        self.assertEqual(entries["quiet"], "fash")
        self.assertEqual(entries["quick"], "nich")
        with tempfile.TemporaryDirectory() as tmp:
            work = Path(tmp)
            for name in ("lexicon.csv", "morphology.yaml"):
                shutil.copy(ROOT / "src" / name, work / name)
            (work / "sample.md.au").write_text("__quiet#ADJ#CAP! quick#ADJ#CAP! quick#ADJ__\n")
            subprocess.run([AU, "--targets", "transliteration"], cwd=work,
                           check=True, capture_output=True, text=True)
            self.assertEqual((work / "sample.md").read_text().strip(), "__Fashii! Nichii! nichii__")


if __name__ == "__main__":
    unittest.main()
