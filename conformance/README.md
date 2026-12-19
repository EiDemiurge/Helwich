# Helwich conformance

Checks that a backend follows Backend Spec v7 (and the rules sets built on it), number for number: the C bench plays nights, a JS implementation replays them, state for state.

| File | What |
|---|---|
| `traces.json` | v7, V2 rules: 806 nights, 6 with the full state after every command, 800 with a digest; 200 played by a planning bot, so big seals, kept stones and perfect Freezes are in. Frozen |
| `traces-r12.json` | v8, rules `r12` (the round 12 game): 406 nights, 6 full, 400 digest, 203 played by the planning bot. `bench/trace rules=r12 6 400 200` |
| `replay.mjs` | `node replay.mjs [module] [traces]` replays traces against a module (default `reference.mjs`, `traces.json`) |
| `replay-file.mjs` | `node replay-file.mjs FILE_OR_DIR… [module]` checks replay files from `bench rec=` step by step |
| `digest.mjs` | the digest (v7, v8) and the state view both replays compare |
| `reference.mjs` | a second implementation of spec v7, written from the spec's text only; V2 rules, four Sleepers. No events, no previews |
| `demo-rules-round12.mjs` | the round 12 game's rules engine `Sim`, byte-identical to the game page |
| `demo-adapter.mjs` | that `Sim` with II off and four Sleepers from the spec's dusk, so it replays `traces.json` |
| `r12-adapter.mjs` | that `Sim` as the game plays it (II on, three Sleepers), built from a trace's start state; strict `legalCommands` from spec § 6 |
| `fixtures.test.mjs` | the fixtures of spec § 13.1: `node --test fixtures.test.mjs` |
| `edge-cases.mjs`, `corona-test.mjs`, `panel-soak.py` | round 12 checks from check kit 2 (`check-kit2-README.md`) |

## Runs

    node replay.mjs                                    # ok: 806 nights, 41870 commands
    node replay.mjs demo-adapter.mjs                   # ok: 806 nights, 41870 commands
    node replay.mjs r12-adapter.mjs traces-r12.json    # ok: 406 nights, 24921 commands
    node replay-file.mjs ../bench/nights               # every file written by bench rec=

A module exports `legalCommands(s)`, `applyCommand(s, cmd)` (returning the state or `{state}`), and `newNight(seed)` and/or `fromStart(start)`. For v8 traces `fromStart` is used when present, else `newNight(seed)` must rebuild the start state. A module may export `rules` and `switches`; a file of other rules or switches is refused. `replay-file.mjs` picks the module by the file's rules (`r12` → `r12-adapter.mjs`, `v2` → `reference.mjs`) unless one is named.

## Trace format

**v7** (`traces.json`): `{version: 7, full: [{seed, table, start, steps: [{cmd, legal, offers, state}]}], digest: [{seed, d0, steps: [[cmd, legal, digest]]}]}`.

**v8** (`bench/trace`): `{version: 8, rules, switches, full: […], digest: […]}`. Every night, full or digest, is `{seed, bot, start, d0, steps}`: `bot` 1 when the planning bot played it, `start` the state at dusk plus the hidden `table` and every stone (`stones: [{id, seal, cols, metals}]`), `d0` its digest. Full steps are `{cmd, legal, offers, state}`, digest steps `[cmd, legal, digest]`. States add `t` (24, 1 where a II lies) and as many walkers as the rules have. The start state is there because the game's dusk draws from `Math.random`.

A step's `legal` is the number of legal commands before it (spec § 6); it must equal the module's count at every step.

## The digest

FNV-1a over whole integers (`h = imul(h ^ v, 16777619)`, start 2166136261, `v` as unsigned 32-bit), in this order:

1. `e` (24) · `m` (24)
2. **v8 only**: `t` (24): 1 where `t` is set **and** an essence lies there (`t && e >= 0`), else 0. A hex that loses its essence keeps a stale `t` in both engines; it never matters, so it isn't hashed
3. zone, machine, warmth, open, acts, sinceFreeze, turn, resets, boils, glow, light, end (0 none, 1 resets, 2 stop, 3 dawn)
4. **v8 only**: the number of walkers
5. per walker: ring, ptr, col, dir, daimon
6. front (0 if none) · length of draw, draw · length of discard, discard
7. revealed (4 × 3) · `cycled` of every stone by id · rng

v7 is the same without steps 2 and 4.

## Replay files

`bench rec=DIR` writes `{fmt: 1, rules, switches, seed, bot, light, start, steps: [{cmd, d, why?}]}`: `start` as in v8 traces, `cmd` a spec command, `d` the v8 digest after it, `why` the bot's reasons where it decided something (`bench/README.md`). `replay-file.mjs` checks that every command is legal, every digest equal and the light as recorded.

When the rules change, the traces are stale: rebuild them with `bench/trace` (`bench/README.md`). When the C bench and the game disagree, the game is right: fix the bench.
