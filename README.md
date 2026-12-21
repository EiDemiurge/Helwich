# Helwich

A hex puzzle about an alchemist's night, played in the browser: five hexagon rings, a clay Golem, Daimons in masks, a Machine to keep warm until Dawn. This is the round 12 demo split into source files; it plays exactly as the one-file original (tag `round-12`).


## Play

Online: https://eidemiurge.github.io/Helwich/ (built and published by `.github/workflows/pages.yml` on every push to `main`). Offline: `npm run build`, then open `dist/helwich.html`.

## Run

    npm install          # once: Playwright, for the tests only
    npm run build        # -> dist/helwich.html, one self-contained file (art, fonts, code inline); the films lie next to it
    npm run serve        # dev server on http://localhost:8080/ (port as argument), rebuilds from src/ on every reload

Open `dist/helwich.html` with a double-click; it needs no network.

## Test

    npm test             # builds, then: rules replay, panel soak, screenshots (about a minute)

- **rules**: `src/sim/rules.js` replays the 806 spec v7 nights and the round 12 bench nights of `test/conformance/` state for state (`test/conformance/adapter.mjs`).
- **soak**: 40 random nights through the real panel of `dist/helwich.html`; no page or console error, no stuck night, no network request.
- **screens**: 16 fixed views (tutorial steps, scenes, a night, Grimoire, menu) of the build against the `round-12` original, pixel-equal, with virtual time and a seeded `Math.random`. Shots land in `test-output/`.

## Layout

| Path | What |
|---|---|
| `src/index.html` | the page shell; its `/* @include … */` lines name the files the build pastes in, in order |
| `src/sim/` | `rules.js`, the one rules engine (a plain script defining `Sim`); `load.mjs` loads it in Node |
| `src/ui/` | panel, board, meters, Notes, slides, controls, previews, effects, events, input, boot; `extras.js` (films, Look-at strip, practice night, Grimoire, menu); styles |
| `src/tutorial/` | `tutorial.md` (the lessons) and the subtitles, player and port modules |
| `art/` | every drawing as SVG; `art.json` says which ones the page inlines and how |
| `art-src/` | the generators of the art and the old films (see its README) |
| `films/`, `fonts/` | the four old films; the page's fonts (OFL) |
| `tokens.json` | colours, places, sizes |
| `tools/` | `build.mjs`, `serve.mjs` |
| `test/` | the checks above; `test/conformance/`: recorded nights and the checks that replay them (see its README) |
| `bench/` | the rules in C and the bots that measure them (see its README) |

## Requirements

Node 20 or newer (22 used), npm. The tests use Playwright 1.58 with its Chromium (`npx playwright install chromium` if it isn't cached yet); the screenshot check fetches the original's Google fonts, so it needs the network.
