# Helwich check kit (18-12-2026)

Made while checking the round 12 demo against Backend Spec v7.

## check/   copy into V2/conformance/ (next to reference.mjs and traces.json)
- `node replay.mjs demo-adapter.mjs`   the spec's 806 nights on the demo's own rules. Expected: ok, 41870 commands. II is switched off and the spec's four Sleepers are used, since the traces don't know the new rules
- `demo-rules-round12.mjs`   the rules, cut out of the round 12 page unchanged
- `node edge-cases.mjs`   counts over the same nights: single offers, misses, useless rotations, Freezes where the preview named another seal
- `node corona-test.mjs`   burning a Corona, Gold strength, the closed Heart
- `python panel-soak.py <index.html> [chrome]`   40 random nights through the real panel (needs playwright)

## bench/   replaces engine.h, bot.h, bench.c in V2/bench/
New switches, all off by default; with all off the report equals the old bench (checked on 24 nights, 3 bots):
- `two=1` a second state per hex (II) · `twospill=1` only your Spills harden
- `walkers=3` three Sleepers, Golem on the empty ring
- `sprinkle=4` four tries at an extra essence at dusk, 2.3 land on average
- `safedis=1` only a Purge can miss · `boild=0` a Dissolve doesn't Boil (was there already)
- `openfree=1` the open Heart lets a ring's rotation carry its metals
- `hold=1` a closed Heart stands still while the Machine is as warm

Round 12 as it plays: `./bench n=250 bots=7 vbar=850 s0=200000 two=1 walkers=3`
Seed 0.9a, pick A: the same with `safedis=1 sprinkle=4`. Run on s0=200000 and 300000.
`trace.c` is unchanged and doesn't know the new state yet: rebuild it before making new traces.

### Added in the side chat, 18-12 22:45
- `push=1` a Pass swaps the front stone with one of the next two, at random
- `iiref=1` `iiglow=2` `iiheat=1` what a II gives: Refraction in the seal, Glow or heat whenever it is used up
- `burst=2` every Burn gives 2 more free golem actions next turn
- `burnrev=1` a Burn reveals the pairs on its stone · `mixmetal=1` starter stones with mixed metals, the same 21
- `nofxmatch=1` a Dissolve no longer fires the stone's power
Basis for all of them: `two=1 walkers=3 safedis=1 sprinkle=4`, s0=200000 and 300000.
