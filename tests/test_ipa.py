"""Integration tests against Audition's actual multi-target compiler."""
import csv
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
AU = os.environ.get("AU", "au")


class PronunciationTests(unittest.TestCase):
    def test_transliterations_compile_to_ipa(self):
        cases = {
            "go": ("Jila", "dʒila"),
            "them": ("hiyak", "hijak"),
            "upper": ("JAHKAZ", "dʒahkaz"),
            "digraphs": ("chadhthash", "tʃaðθaʃ"),
            "longs": ("aaiiuu", "aːiːuː"),
            "geminates": ("cchaddhasshattharra", "tʃːaðːaʃːaθːarːa"),
            "consonants": ("hakk", "hakː"),
            "separators": ("d’hat’has’ha", "dhathasha"),
            "glottal": ("ma’a", "maʔa"),
            "no_invented_digraphs": ("khaghazha", "khaghazha"),
            "mid_vowels": ("eeroo", "eeɾoo"),
        }
        with tempfile.TemporaryDirectory() as tmp:
            work = Path(tmp)
            shutil.copy(ROOT / "src/morphology.yaml", work / "morphology.yaml")
            with (work / "lexicon.csv").open("w", newline="") as f:
                writer = csv.writer(f)
                writer.writerow(["id", "translation", "notes", "generator"])
                writer.writerows((key, spelling, "", "") for key, (spelling, _) in cases.items())
            (work / "sample.md.au").write_text("\n".join(f"__{key}__" for key in cases))
            subprocess.run([AU, "--targets", "ipa"], cwd=work, check=True, capture_output=True, text=True)
            output = (work / "sample.md").read_text().splitlines()
            self.assertEqual(output, [f"__{ipa}__" for _, ipa in cases.values()])


if __name__ == "__main__":
    unittest.main()
