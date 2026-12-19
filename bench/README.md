# Helwich V2 ⬩ bench

The bots behind [[🕂 Helwich V2 - Bot Report]]. Plain C, no libraries.

    gcc -O3 -march=native -ffast-math -o bench bench.c -lm
    gcc -O2 -march=native -ffast-math -o trace trace.c -lm

On Windows: WinLibs gcc is unpacked at `C:/tools/winlibs/mingw64/bin` (not on PATH; prepend it). Binaries are git-ignored.

**Compare players** under any rule change (names and defaults: the `PARAMS` list in `engine.h`):

    ./bench n=250 bots=7 vbar=850 s0=100000                # V2 as it is
    ./bench n=250 bots=7 vbar=850 s0=100000 sealed=1       # one number changed
    ./bench n=300 bots=4 vbar=850 s0=100000 nopurge=1      # a verb taken away

- `bots` adds up: careful 1 · greedy 2 · judge 4 · novice 8 · learner 16 · blind judge 32 (never uses the table) · oracle 64 (knows it from the start).
- `n` nights, `s0` first seed. Keep `s0` the same to compare, change it to confirm. Seeds 1000 to 60000 were used for tuning.
- Verbs off: `nopurge noopen noburn nokeep nodis nospill noheartrot`.
- `DUMP=folder ./bench …` writes each night's light to a file.

**On all cores**: `python pbench.py` takes the same arguments plus `jobs=N` (default: cores − 1). It splits each bot's seeds into chunks, runs them side by side and adds them up (`bench out=` / `merge=`). The report is identical to `./bench`'s; only the time line is wall time.

    python pbench.py n=250 bots=7 vbar=850 s0=100000 sealed=1

**Watch a night**: `./bench verb=100012 bots=4 vbar=850`. Cells read colour then metal (`RL` Red Lead), `*` marks heart hexes.

**Rebuild the conformance traces** after a rule change: `./trace 6 800 200 > ../conformance/traces.json`, then `node ../conformance/replay.mjs`.

**On speed** (measured 16-12-26, Ryzen 5 3600X, 6 cores / 12 threads): one core plays about 4 nights a second per strong bot, so the 250-night, 3-bot run above takes 183 s with `./bench` and 27 s with `pbench.py` (6.8×, 11 jobs).

**On trust**: differences under 4% at 250 nights are noise. `bot.h` holds the players' judgement (`WT`); if a rule's value looks odd, suspect that first.

### Changelog
- **0.2** ⬩ 2026-12-16 ⬩ Runs on all cores: `pbench.py` with `bench out=` / `merge=`, reports unchanged; the standard what-if 183 s → 27 s; built with WinLibs gcc on Windows; binaries git-ignored ⬩ ([[🕂 Helwich bench parallel - plan|plan]])
- **0.1** ⬩ 2026-12-15 ⬩ The bench behind the V2 Bot Report: rules engine, 7 bots, measuring, conformance traces ⬩ ([[🕂 Helwich V2 - Bot Report|Bot Report]])
