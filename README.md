# Fremen language workshop

A non-canon fan workshop on the Desert Chant. Content and its source limitations are documented in the site.

## Build

Install [Audition](https://github.com/benchristel/audition) (`au`) and [mdsite](https://github.com/benchristel/mdsite) (`npm install -g @benchristel/mdsite`). From the repository root, run `./build`. Audition compiles `src/*.md.au` into `src/*.md`, then mdsite generates the checked-in `docs/` site. Do not edit generated files directly. The template's `lexicon.csv` and `morphology.yaml` are retained because Audition requires them; their sample entry is not site content.

Serve `docs/` with any static HTTP server, for example `npx http-server docs -p 3000`. Links are relative so the site also works under a project subpath. GitHub Pages is not configured by this repository alone.
