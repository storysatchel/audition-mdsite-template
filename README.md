# Fremen language workshop

A non-canon fan workshop on the Desert Chant. Content and its source limitations are documented in the site.

## Pronunciation tests

The IPA target in `src/morphology.yaml` uses Audition's ordered `post` conversion rules, following the [Chakobsa pronunciation appendix](https://wiki.languageinvention.com/Appendix:Chakobsa_pronunciation). It is a broad, unstressed approximation: stress depends on historical forms; unwritten initial glottal stops and context-dependent realizations are not inferred. Apostrophes in `d’h`, `s’h`, and `t’h` disambiguate separate consonants rather than represent glottal stops. Other unrecognized spellings remain uninterpreted, not verified pronunciations. The dictionary gives [jila](https://wiki.languageinvention.com/Jila) as /ˈdʒila/; `hiyak` converts to /hijak/, with IPA `j` representing the English y sound.

Run `AU=/path/to/multi-target/au python3 -m unittest discover -s tests -v` with the same multi-target Audition version used by CI. The older upstream binary does not understand `--targets`.

## Experimental audio

Each IPA span offers the original ZONOS WebGPU voice and a smaller experimental Kokoro CPU/WASM option, intended to reduce loading time. Kokoro loads and generates audio in a dedicated worker; selecting another phrase during generation cancels the old worker and may require reloading the model. Kokoro 1.2.1 is loaded from jsDelivr; its q8 model (about 92 MB), tokenizer and voice are fetched from Hugging Face on first use. These hosts see the request; generated speech stays local. Browser caching may be evicted. Kokoro was not trained specifically for Chakobsa: supported IPA characters do not establish correct pronunciation, and its output has not been validated by a speaker. Unsupported symbols and overlong input produce an error rather than being silently dropped.

Run the optional real-model CPU benchmark with `kokoro-js@1.2.1` installed and `KOKORO_MODEL_DIR` pointing to a Transformers.js-compatible q8 Kokoro model directory: `KOKORO_MODEL_DIR=/path/to/model node tests/benchmark_kokoro.cjs`. It runs an English control and two direct-IPA generations; timings exclude downloads and are not browser timings. Unit tests: `node --test tests/*.mjs`.

## Build

Install [Audition](https://github.com/benchristel/audition) (`au`) and [mdsite](https://github.com/benchristel/mdsite) (`npm install -g @benchristel/mdsite`). From the repository root, run `./build`. Audition compiles `src/*.md.au` into `src/*.md`, then mdsite generates the checked-in `docs/` site. Do not edit generated files directly. The template's `lexicon.csv` and `morphology.yaml` are retained because Audition requires them; their sample entry is not site content.

Serve `docs/` with any static HTTP server, for example `npx http-server docs -p 3000`. Links are relative so the site also works under a project subpath. GitHub Pages is not configured by this repository alone.
