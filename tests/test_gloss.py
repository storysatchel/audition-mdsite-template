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
            self.assertIn('<x-src>trail#PL#ALL#CAP</x-src>', output)
            self.assertNotIn('path_2', output)
            self.assertNotIn('<x-src>let_s_go#CAP</x-src>', output)


    def test_drink_dialogue_uses_correct_glosses(self):
        with tempfile.TemporaryDirectory() as tmp:
            work = Path(tmp)
            for name in ("lexicon.csv", "morphology.yaml", "part-two.md.au"):
                shutil.copy(ROOT / "src" / name, work / name)
            subprocess.run([AU, "-s"], cwd=work, check=True, capture_output=True, text=True)
            output = (work / "part-two.md").read_text()
            self.assertIn('<x-out>heshyaash<x-src>see_you</x-src>', output)
            self.assertIn('<x-out>zaiha<x-src>drink_z</x-src>', output)
            self.assertIn('<x-out>zaihaash<x-src>drink_z#2SG#IMPF</x-src>', output)
            self.assertIn('<x-out>Zaihaalaha<x-src>drink_5#CAP</x-src>', output)
            self.assertIn('<x-out>Zehla<x-src>drink_6#CAP</x-src>', output)
            self.assertIn('<x-out>uqnu<x-src>worm_piss_word_1</x-src>', output)
            self.assertIn('<x-out>noqaj<x-src>worm_piss_word_2</x-src>', output)
            self.assertNotIn('<x-out>heshyaash<x-src>drink', output)

    def test_gifi_dictionary_forms(self):
        with tempfile.TemporaryDirectory() as tmp:
            work = Path(tmp)
            for name in ("lexicon.csv", "morphology.yaml"):
                shutil.copy(ROOT / "src" / name, work / name)
            (work / "forms.md.au").write_text(
                "__trail__ __trail#PL__ __trail#ALL__ __trail#PL#ALL__\n"
            )
            subprocess.run([AU, "-s"], cwd=work, check=True, capture_output=True, text=True)
            output = (work / "forms.md").read_text()
            for gloss, form in (("trail", "gifi"), ("trail#PL", "gaifi"),
                                ("trail#ALL", "a-gif"), ("trail#PL#ALL", "a-gef")):
                self.assertIn(f'<x-out>{form}<x-src>{gloss}</x-src></x-out>', output)


if __name__ == "__main__":
    unittest.main()
