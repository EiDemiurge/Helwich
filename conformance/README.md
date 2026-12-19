# Helwich V2 ⬩ conformance

Checks that a backend follows [[🕂 Helwich V2 - Backend Spec v7]], number for number.

| File | What |
|---|---|
| `traces.json` | 806 nights from the bench engine: 6 with the full state after every command, 800 with a digest. 200 of them are played by a planning bot, so big seals, kept stones and perfect Freezes are in |
| `replay.mjs` | `node replay.mjs` replays them against `reference.mjs`; `node replay.mjs ../../Toy/v7/src/sim/index.js` against yours (it needs `newNight`, `legalCommands`, `applyCommand`) |
| `fixtures.test.mjs` | the fixtures of §13.1 as code: `node --test fixtures.test.mjs` |
| `reference.mjs` | a second implementation, written from the spec's text only. It isn't the build: no events, no previews |

**The digest** is FNV-1a over whole integers (`h = imul(h ^ v, 16777619)`, start 2166136261), in this order: `e` (24) · `m` (24) · zone, machine, warmth, open, acts, sinceFreeze, turn, resets, boils, glow, light, end (0 none, 1 resets, 2 stop, 3 dawn) · per walker ring, ptr, col, dir, daimon · front (0 if none) · length of draw, draw · length of discard, discard · revealed (4 × 3) · `cycled` of every stone by id · rng.

A step in a digest night is `[command, number of legal commands before it, digest after it]`.

When the rules change, the traces are stale: rebuild them with `bench/trace` (see `bench/README.md`).
