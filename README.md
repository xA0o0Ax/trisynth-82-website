# TriSynth-82

Interactive companion site for the HTBAA 2026 final project: a rigidly
linked, trifunctional monomeric pyrophosphatase–TdT biocatalyst for
solid-phase enzymatic DNA synthesis.

Static site, no build step. Open `index.html` over HTTP (ES modules will
not load over `file://`):

    python -m http.server 8080

## Structure

- `index.html` — all page content
- `assets/css/site.css` — styles
- `assets/js/scene.js` — Three.js scenes (background field; interactive molecule viewer)
- `assets/js/app.js` — scroll reveals, counters, charts, pyrophosphate channel simulation
- `netlify.toml` — publish directory and cache headers

Three.js is loaded from a CDN via an import map; there are no local
dependencies and nothing to install.

## Status

The project is a design proposal with one completed in silico validation.
No protein has been expressed and no enzymatic activity has been measured.
Figures labelled *projection* on the site are first-principles estimates.
Full documentation: https://pages.htgaa.org/2026b/zarias-arman-aelius-saadatkhah/final-project/
