# Helwich

A hex puzzle about an alchemist's night, played in the browser: five hexagon rings, a clay Golem, Daimons in masks, a Machine to keep warm until Dawn.

## Play

Online: https://eidemiurge.github.io/Helwich/ (built and published by `.github/workflows/pages.yml` on every push to `main`). Offline: `npm run build`, then open `dist/helwich.html`.

The game starts as a campaign: 41 levels in 17 chapters. A chapter adds one rule, and only what is learnt so far is on the panel and allowed by the rules; two or three levels have to be won before the next chapter opens. After the last one the whole nights are open (`#night` in the address goes straight there). How far you are is kept in the browser.

Keys, also shown on the buttons: Q and E turn the stone, W Spill or Match, S Push, B Burn, C Freeze (then 1 or 2 to answer), 1 to 4 pick a stone; arrows Move, A and D Rotate, O Open, P Purge, Z takes a move back; R tries a level again, L all levels, G Grimoire, H hints, F full screen, M mutes. Music and sounds have their own volumes in the menu (the gear); they start with your first click or key.

## Run

    npm install          # once: Playwright, for the tests only
    npm run build        # -> dist/helwich.html, one self-contained file (art, fonts, code inline); the films lie next to it
    npm run serve        # dev server on http://localhost:8080/ (port as argument), rebuilds from src/ on every reload

Open `dist/helwich.html` with a double-click; it needs no network.

## Test

    npm run check        # the rules gates, one line (about 20 s)
    npm test             # builds, then: rules gates, campaign, panel soak, screenshots (about a minute)

- **rules** (`tools/check.mjs`): `src/sim/rules.js` replays the recorded nights of `test/conformance/` state for state, legal counts included: 806 spec v7 nights (also on `reference.mjs`), round 12 and 0.9a bench nights; strict legality, Freeze and Corona previews equal their outcomes; with gcc, the same seed makes the same night in C and JS, and fresh `bench rec=` files replay.
- **soak**: 40 random nights through the real panel of `dist/helwich.html`; no page or console error, no stuck night, no network request.
- **campaign** (`test/campaign/`): in the rules gates, every level is won by its recorded line inside its own terms and never leaves the player without a command; then a new player wins all of them in the built page by keyboard, in order, with a lost level and a reload on the way.
- **screens**: 12 fixed views (campaign and night) with virtual time and a seeded `Math.random`, each shot twice and checked against `test/screens/baseline.json` (DOM hash, recorded in Chromium 1228 on macOS: another browser version may need its own; `UPDATE=1` after a deliberate change). Shots land in `test-output/`.

## Layout

| Path | What |
|---|---|
| `src/index.html` | the page shell; its `/* @include … */` lines name the files the build pastes in, in order |
| `src/sim/` | `rules.js`, the one rules engine (a plain script defining `Sim`); `load.mjs` loads it in Node |
| `src/ui/` | panel, board, meters, Notes, slides, controls, previews, effects, events, input, boot; `campaign.js` (level bar, cards, unlocking, level list), `extras.js` (films, night, Grimoire, menu); styles |
| `src/ui/audio.js` | the score and the sound effects, synthesised with Web Audio (no audio files): `Snd.play(name)`, `Snd.mood(x)`; the event stream in `events.js` drives it |
| `src/campaign/` | `chapters.js`, the ladder: what each chapter adds, shows and says; `levels.js`, the boards (made by `tools/levels.mjs`, not by hand) |
| `art/` | every drawing as SVG; `art.json` says which ones the page inlines and how |
| `art-src/` | the generators of the art and the old films (see its README) |
| `films/`, `fonts/` | the four old films; the page's fonts (OFL) |
| `tokens.json` | colours, places, sizes |
| `tools/` | `build.mjs`, `serve.mjs`, `check.mjs`; `levels.mjs` makes the levels: it searches random boards for ones that can be won, need the chapter's new command, can be planned from the stones on screen (`src/campaign/fair.mjs`), and are won by a simulated beginner about as often as they should be (`node tools/levels.mjs burn` redoes a chapter) |
| `test/` | the checks above; `test/conformance/`: recorded nights and the checks that replay them (see its README) |
| `bench/` | the rules in C and the bots that measure them (see its README) |

## Requirements

Node 20 or newer (22 used), npm. The tests use Playwright 1.58 with its Chromium (`npx playwright install chromium` if it isn't cached yet).
