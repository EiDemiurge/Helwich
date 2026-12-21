# Helwich bench

The rules engine in C, seven bots that play it, and the tools around them: `bench` (measure), `trace` (conformance traces), `pbench.py` (all cores), `rec=` (replay files). Plain C, no libraries.

## Build

    gcc -O3 -march=native -ffast-math -o bench bench.c -lm
    gcc -O2 -march=native -ffast-math -o trace trace.c -lm

Any gcc or clang works. On Windows: WinLibs gcc at `C:/tools/winlibs/mingw64/bin` (not on PATH; prepend it, e.g. `export PATH=/c/tools/winlibs/mingw64/bin:$PATH` in Git Bash). Binaries are git-ignored. `pbench.py` needs Python 3; the replay checks in `../test/conformance` need Node 22.

| File | What |
|---|---|
| `engine.h` | the rules: state, every parameter (`PARAMS`), rules sets (`RULES`), dusk, verbs, Freeze |
| `bot.h` | the players: evaluation (`WT`), beam search over a turn's commands, Purge sampling |
| `jsonout.h` | state and commands as JSON, the v8 digest (shared by `trace` and `rec=`) |
| `bench.c` | plays nights, reports per bot; `out=` / `merge=` for `pbench.py`; `rec=` |
| `trace.c` | conformance traces |
| `pbench.py` | runs `bench` on all cores |

## Arguments

Every argument is `key=value`; they apply to `bench`, `trace` and `pbench.py` alike unless marked. An unknown key is an error (`bench` skips words without `=`).

### Rules sets

`rules=NAME` names a whole set of switches. It is applied first, wherever it stands; any switch given on the line overrides it. The report header and every JSON file say which set and which switches were in effect.

| Set | Switches | What |
|---|---|---|
| `v2` (default) | none | the V2 bench as tuned |
| `r12` | `two=1 walkers=3` | the round 12 game: II on, three Sleepers, the Golem starts on the empty ring |
| `0.9a` | `r12` + `safedis=1 duskess=3 norotempty=1 openfree=1 coronagold=1 push=1 freezeknown=1` | Turn Seed 0.9a, the game's rules now (`src/sim/rules.js` `Sim.RULES`) |

A new set is one line in `RULES` (`engine.h`), the same set in `Sim.RULES` (`src/sim/rules.js`) and its switches in `../test/conformance/adapter.mjs`.

**Seeds.** Night `seed` starts from `R = seed·2654435761 + 0x9e3779b9`, stirred 8 times. With three Sleepers the dusk draws in the game's order (draw pile, colours, rings, starts and ways, table, dusk essences), so `Sim.newNight(seed, rules)` makes the same night (checked: `../test/conformance/seeds.mjs`). Four Sleepers keep the V2 order.

### Bench only

| Key | Default | Meaning |
|---|---|---|
| `n` | 100 | nights per bot |
| `s0` | 1000 | first seed; nights use `s0 … s0+n−1`. Keep it to compare, change it to confirm. Seeds 1000–60000 were used for tuning |
| `bots` | 7 | bit mask: careful 1 · greedy 2 · judge 4 · novice 8 · learner 16 · blind 32 · oracle 64 |
| `vbar` | calibrated | the bots' value of a future Freeze. Without it, 16 learner nights (seeds 90000–90015, played twice) set it first; give `vbar=850` to compare runs |
| `verb` | | `verb=SEED`: print that night turn by turn for each bot in `bots`. Cells read colour then metal (`RL` Red Lead), `*` marks heart hexes |
| `tag` | | text for the report header |
| `fast` | | `fast=1`: shallower search for every bot (W 10, K 8, depth ≤ 2) |
| `depth`, `W`, `K` | 3, 14, 10 | search depth, beam width, prefixes kept, for careful, greedy and judge |
| `w0` … `w11` | `WT` in `bot.h` | the evaluation weights |
| `rec` | | `rec=DIR`: write replay files of chosen nights (below) |
| `top` | 3 | with `rec`: each bot's N best nights by light |
| `low` | 0 | with `rec`: `low=1` also writes the N worst |
| `out`, `merge` | | used by `pbench.py`: `out=FILE` saves raw totals, `merge=A,B,…` adds parts back up in seed order |

`DUMP=folder ./bench …` (environment) writes each bot's lights to `folder/<bot>.lights`.

The bots: **careful** never Purges; **greedy** craves heat and Glow; **judge** the reference player; **novice** one turn deep, noisy, no table; **learner** two turns deep, a little noisy; **blind** a judge that never uses the table; **oracle** a judge that knows the table from the start.

### Rule switches

Defaults are the V2 rules. Set by `rules=` or one by one.

| Key | Default | Meaning |
|---|---|---|
| `walkers` | 4 | Sleepers. 4: one per ring, colours from `cols3`. 3: three rings at random, colours 0 1 2 shuffled, the Golem starts on the empty ring |
| `two` | 0 | 1: an essence landing on its own colour hardens to II; a II throws other colours off |
| `twospill` | 0 | 1: as `two`, but only Spills harden |
| `sprinkle` | 0 | N tries at dusk to put a random essence on a random empty outer hex |
| `safedis` | 0 | 1: only a Purge's Boil can miss; a Dissolve still Boils and offers stones, but never halves the Glow |
| `boild` | 1 | 1: a Dissolve Boils (0: it doesn't) |
| `openfree` | 0 | 1: at the open heart a ring rotation carries the metals on its heart hexes (no collision) |
| `hold` | 0 | 1: a closed heart doesn't cool while the Machine is at least as warm |
| `closedmin` | 1 | a closed heart cools at least this much a turn |
| `push` | 0 | Pass becomes Push: 1 swaps the front stone with one of the next two at random (the next, if only one is left), 2 with the next; an empty draw is refilled from the discard first; free, always possible |
| `duskess` | 0 | exactly N essences of random colours at dusk, each on a random empty outer hex (after the Sleepers' first touch) |
| `norotempty` | 0 | 1: no rotation that carries nothing: a ring carries essences on all six hexes and metals off the heart hexes (with `openfree` at the open heart, its heart-hex metals too); the heart its essences, its metals while open |
| `coronagold` | 0 | 1: a burned Corona turns the first two non-Gold metals it lays (stone order) into Gold instead of veining |
| `freezeknown` | 0 | 1: the Freeze takes the seal the player can know is best (the game's preview order: highest Radiance the revealed pairs allow, then highest floor, then template order), paid by the table |
| `iiref` | 0 | Refraction per II in the frozen seal |
| `iiglow` | 0 | Glow per II in the frozen seal and whenever a II is used up |
| `iiheat` | 0 | heat whenever a II is used up, and per II in a sacrificed seal |
| `burst` | 0 | a Burn gives N more free golem actions next turn |
| `burnrev` | 0 | 1: a Burn reveals the pairs on its stone |
| `mixmetal` | 0 | 1: starter stones with mixed metals |
| `nofxmatch` | 0 | 1: a Dissolve doesn't fire the stone's power |

### Numbers

| Key | Default | Meaning |
|---|---|---|
| `start` | 6 | Machine at dusk |
| `warm` | 15 | heart warmth at dusk and after each Freeze |
| `cap`, `floorM` | 9, −3 | Machine limits |
| `resets` | 3 | Freezes a night |
| `dawn` | 27 | last turn |
| `thresh` | −2 | the heart stops below this; a fall from above 0 stops at it |
| `closedrate`, `openrate` | 3, 4 | most a closed heart cools / an open heart moves toward the Machine per turn |
| `coldstep` | 5 | cold per turn is 1 + one more every N turns since the last Freeze |
| `coldfree` | 0 | the first N turns after a Freeze bring no cold |
| `free` | 1 | free golem actions a turn; more cost 1 Machine each |
| `nav` | 1 | moves: 0 anywhere, 1 not to the opposite ring, 2 rings only through the heart |
| `atheart` | 1 | Freeze, heart rotation and Open only at the heart |
| `gstart` | 1 | 1: with four Sleepers the Golem starts on a random ring (0: at the heart) |
| `cols3` | 1 | four Sleepers' colours: 1 `[0,1,2,int(3)]` shuffled, 0 random (not all one) |
| `sleeprate` | 2 | Sleepers instil every N-th turn |
| `hot` | 5 | Machine at or above this makes work hot |
| `glowper`, `chain` | 2, 3 | hot work gives `glowper + min(boils, chain)` Glow per element |
| `dheat`, `pheat` | 2, 1 | heat per element dissolved / per hex a Purge pays |
| `cyclecost` | 1 | playing a stone costs this much Machine (when above 0) |
| `purgecost`, `minpurge` | 1, 3 | Purge action cost; smallest pay an option needs |
| `bite`, `biteheart`, `bitemetal` | 1, 1, 0 | a Purge burns every essence of its colours (0: only as many as it pays), heart hexes too, metals on outer hexes too |
| `spin`, `reroll` | 0, 0 | a Purge spins its ring at random / re-rolls the Sleepers on it |
| `misscost` | 1 | a miss: 1 halves the Glow, 2 empties it, 0 nothing |
| `d0` … `d3` | 4 3 2 1 | stones offered at Boil 1, 2, 3, 4+ |
| `deckfloor`, `deckcap` | 3, 12 | Burn needs more stones than `deckfloor`; Keep needs fewer than `deckcap` |
| `burnreplace` | 1 | a Burn's metals replace metals on heart hexes |
| `fxopp`, `fxoppb` | 1, 3 | Kindle heat (Dissolve, Burn) |
| `fxveinn`, `fxveinb` | 2, 3 | Vein metals (Dissolve, Burn) |
| `gleam`, `gleamb` | 4, 8 | Gleam Glow (Dissolve, Burn); 0 turns Gleam into Rime |
| `fxrime`, `fxrimeb` | 2, 4 | Rime: cools the heart (only with `gleam=0`) |
| `slag` | 0 | a Dissolve also veins N metals |
| `wl`, `wi`, `wc`, `wg` | 3, 2, 2, 1 | Vein odds of Lead, Iron, Copper, Gold |
| `gO rO gC rC gT rT gV rV gH rH gK rK` | 10 1 15 2 15 2 40 6 45 5 40 2 | Glow and Refraction of Opposite, Chain, Triad, Trivium, Hexalpha, Corona |
| `sealed` | 2 | Refraction for a Freeze with the heart closed all cycle |
| `deepmul` | 1 | Refraction per degree of warmth below 0 |
| `full`, `clean` | 3, 0 | Refraction for a perfect Freeze / for no stray hex |
| `pairglow`, `lead` | 1, 2 | Glow per pair; Lead's extra Glow × alignment |
| `copper` | 3 | Copper's Refraction × alignment × 0 n, 1 (n+1)/2, 2 kinds, 3 n/2 (n = hexes of its colour) |
| `hi`, `tabmul` | 2, 1 | value of a High alignment; 0 makes every alignment 1 |
| `sac`, `keepheat` | 1, 0 | heat per pair on Sacrifice / on Keep |
| `keepreset`, `keepmul` | 1, 0 | a Keep uses a reset; a Keep also pays this % of the Radiance |
| `openplay` | 1 | stones can be played at the open heart |
| `nopurge` | 0 | 1: no Purge (rules and bots) |
| `noopen noburn nokeep nodis nopass nospill noheartrot` | 0 | 1: the bots never use that verb (the rules still allow it) |
| `forcekeep` | 0 | 1: the bots Keep the first Freeze whenever they can |
| `draft hotmax glowlose decktype sleepall surge boilturn openglow nofreezeearly` | | accepted, no effect (old experiments) |

## Compare players

    ./bench n=250 bots=7 vbar=850 s0=100000                     # V2
    ./bench rules=r12 n=250 bots=7 vbar=850 s0=200000           # round 12
    ./bench rules=r12 safedis=1 n=250 bots=7 vbar=850 s0=200000 # one switch on top
    ./bench n=300 bots=4 vbar=850 s0=100000 nopurge=1           # a verb taken away

The header line names the rules set and every parameter that differs from the default.

## On all cores

    python pbench.py rules=r12 n=250 bots=7 vbar=850 s0=200000

Same arguments as `bench`, plus `jobs=N` (default: cores − 1). It splits each bot's seeds into chunks, runs them side by side and has `bench merge=` add them up. The report is identical to `./bench`'s; only the time line is wall time. `rec=` works here too: the merging process plays the chosen nights again.

## Replay files (`rec=`)

    ./bench rules=r12 n=100 bots=5 vbar=850 s0=200000 rec=nights top=3 low=1

After the report, each bot's `top` best nights by light (and with `low=1` its `top` worst) are played again and written as `DIR/<bot>-<seed>.json`. A night played again must give the same light, or bench stops.

    {"fmt":1, "rules":"r12", "switches":{"walkers":3,"two":1}, "seed":300005, "bot":"greedy", "light":5611,
     "start":{…state as in traces, with table and stones…},
     "steps":[
      {"cmd":{"type":"move","to":1}, "d":182061125, "why":{"turn":1, "value":2750, "plan":[{"type":"move","to":1},{"type":"rotate","dir":1},{"type":"move","to":2},{"type":"burn","rot":1}]}},
      …
      {"cmd":{"type":"freeze","choice":"sacrifice"}, "d":3905884135, "why":{"freeze":{"seal":"corona","glow":51,"refraction":13,"pairs":3,"perfect":0,"light":663}}},
      …]}

- `cmd` is a spec command (Backend Spec v7 § 6), `d` the v8 digest after it (`../test/conformance/README.md`).
- `why` is what the bot computed, only where it decided something:
  - first command of a turn's plan: `turn`, `value` (the bot's estimate of the night's final light) and `plan` (the commands it means to play this turn);
  - a pick after a Purge: `offers` (stone ids), `chosen` (index), and the new `value` and `plan`;
  - a pick after a Dissolve: `offers`, `chosen`, and `values` (the estimate for each offer);
  - a Freeze with a seal: `freeze: {seal, glow, refraction, pairs, perfect, light}`.
- Check files: `node ../test/conformance/replay-file.mjs nights` (every command legal, every digest equal, the light as recorded).

## Conformance traces (`trace`)

    ./trace rules=r12 6 400 200 > ../test/conformance/traces-r12.json
    ./trace rules=0.9a 6 400 200 > ../test/conformance/traces-0.9a.json
    node ../test/conformance/replay.mjs ../test/conformance/adapter.mjs ../test/conformance/traces-r12.json

Positional: full nights (the state after every command), digest nights (`[cmd, legal count, digest]` per step), and how many of the digest nights the planning bot plays (the last ones). Full nights alternate: even seeds by the bot, odd ones random legal play, as are the other digest nights. Seeds are 1, 2, 3, … Format v8: the header has `version`, `rules`, `switches`; every night carries its `start` state (with the hidden table and every stone) and `d0`, its digest. `../test/conformance/traces.json` is v7 (V2 rules) and stays as it is.

## Speed

Ryzen 5 3600X, 6 cores / 12 threads. One core plays about 4 nights a second per strong bot. `./bench n=250 bots=7`: 183 s, through `pbench.py` 27 s (16-12-26). `./bench n=24 bots=7`: 20 s, through `pbench.py` 4 s; `trace rules=r12 6 400 200`: 35 s, most of it the bot nights (19-12-26). `rec=` adds one night per file.

The bots' search uses floats, so a different compiler or flags can change a bot's choice in a few nights (12 of the 200 bot nights in `traces.json` play differently when built here, with the V2 bench's own sources too). The rules don't depend on it: random-play nights are identical.

## Trust

Differences under 4% at 250 nights are noise. `bot.h` holds the players' judgement (`WT`); if a rule's value looks odd, suspect that first. With every switch off, the report equals the V2 bench's (checked on 24 nights, 3 bots, against the `round-12` tag).

### Changelog
- **0.4** ⬩ 2026-12-21 ⬩ `rules=0.9a` with new switches `duskess`, `norotempty`, `coronagold`, `freezeknown`; the three-Sleeper dusk draws in the game's order (same seed, same night as `Sim.newNight`; r12 nights per seed differ from 0.3); traces 0.9a; checks moved to `../test/conformance`, all in `npm run check`
- **0.3** ⬩ 2026-12-19 ⬩ Rules sets (`rules=v2`, `rules=r12`) in the shared argument parsing; `trace` for any rules set, format v8 (start state in every night, `t`, walker count, digest v8); `rec=` / `top=` / `low=` replay files with the bots' reasons; this README as a CLI reference
- **0.2** ⬩ 2026-12-16 ⬩ Runs on all cores: `pbench.py` with `bench out=` / `merge=`, reports unchanged; the standard what-if 183 s → 27 s; built with WinLibs gcc on Windows; binaries git-ignored ⬩ ([[🕂 Helwich bench parallel - plan|plan]])
- **0.1** ⬩ 2026-12-15 ⬩ The bench behind the V2 Bot Report: rules engine, 7 bots, measuring, conformance traces ⬩ ([[🕂 Helwich V2 - Bot Report|Bot Report]])
