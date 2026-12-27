"""Regression tests for source-grounded dialogue glosses."""
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
AU = os.environ.get("AU", "au")


class DialogueGlossTests(unittest.TestCase):
    def test_a_gef_is_plural_allative_path_in_all_targets(self):
        with tempfile.TemporaryDirectory() as tmp:
            work = Path(tmp)
            for name in ("lexicon.csv", "morphology.yaml", "part-one.md.au"):
                shutil.copy(ROOT / "src" / name, work / name)
            subprocess.run(
                [AU, "-s", "--targets", "transliteration,ipa,dinlih"],
                cwd=work, check=True, capture_output=True, text=True,
            )
            output = (work / "part-one.md").read_text()
            self.assertIn('<span class="au-target au-transliteration">A-gef</span>', output)
            self.assertIn('<span class="au-target au-ipa">a-gef</span>', output)
            self.assertIn('<span class="au-target au-dinlih">a-gef</span>', output)
            self.assertIn('<x-src>path_2#PL#ALL#CAP</x-src>', output)
            self.assertNotIn('<x-src>let_s_go#CAP</x-src>', output)


if __name__ == "__main__":
    unittest.main()
