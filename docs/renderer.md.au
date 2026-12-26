# Dinlih script renderer

Type romanized Neo-Chakobsa below to render it in *Dinlih* (the official Chakobsa orthography font by David J. Peterson). This tool integrates the font and space-padding convention from [mixolydianmel/chakobsa-tools](https://github.com/mixolydianmel/chakobsa-tools).

<div class="preset-buttons" aria-label="Sample lines">
  <button type="button" class="outline secondary" data-line="Dimaalash rudhii, e lisnidh">Line 1: Dimaalash rudhii, e lisnidh</button>
  <button type="button" class="outline secondary" data-line="Belaaha rudhii al-dimbish">Line 3: Belaaha rudhii al-dimbish</button>
  <button type="button" class="outline secondary" data-line="Yuchaash al-gifthii, e lisnidh">Line 5: Yuchaash al-gifthii, e lisnidh</button>
  <button type="button" class="outline secondary" data-line="Dinlih Ruzam">Dinlih Ruzam</button>
  <button type="button" class="outline secondary" data-line="Sa fadla .">Sa fadla .</button>
</div>

<label for="romanized">Romanized Neo-Chakobsa</label>
<textarea id="romanized" rows="3" placeholder="Enter romanized Neo-Chakobsa...">Dimaalash rudhii, e lisnidh</textarea>

<p><strong>Dinlih output</strong></p>
<p id="rendered" class="dinlih dinlih-output" aria-live="polite"></p>

<script>
(function () {
  var input = document.getElementById("romanized");
  var output = document.getElementById("rendered");
  if (!input || !output) return;

  function render() {
    var text = (input.value + " ").replaceAll(" ", " \u00a0 ");
    output.textContent = text;
  }

  input.addEventListener("input", render);
  document.querySelectorAll(".preset-buttons button[data-line]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      input.value = btn.getAttribute("data-line") || "";
      render();
      input.focus();
    });
  });

  render();
})();
</script>

## Attribution and notes

- Font and renderer convention: [Chakobsa Tools](https://github.com/mixolydianmel/chakobsa-tools) by Melody, using David J. Peterson's official *Dinlih* font (`Chakobsa.ttf`).
- Note that the War Chant transliteration (`dimaalash`, `rudhii`, `al-dimbish`, etc.) uses a movie/poster romanization rather than strict DJP *Dinlih* input conventions, so rendered glyphs from raw poster text are exploratory — compare against the Petersons' plate on the [Source and interlinear](source.html) page.
