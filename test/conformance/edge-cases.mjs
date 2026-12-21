// @ts-check
/* Edge cases over recorded nights. The check: the Freeze preview (Sim.freezeRange) names the seal the Freeze then takes
   (its FROZE event), at every Freeze with a seal, under the newest rules: on the 0.9a traces as played, and on the 806
   spec v7 nights with each Freeze state put under 0.9a. Round 12 chose by the hidden table; its count is shown, not checked.
   Also counted, for the record: single offers, misses, rotations of an empty ring.
   node edge-cases.mjs */
import { readFileSync, existsSync } from 'node:fs';
import * as A from './adapter.mjs';
const { Sim } = A;
const here = (f) => new URL(f, import.meta.url);
const NEW = Sim.NEWEST;
const took = (s, cmd) => Sim.apply(s, cmd).events.find((e) => e.t === 'FROZE');
const same = (p, e) => p.seal === e.seal && String(p.slots) === String(e.slots);
const c = { freezes: 0, mismatchNew: 0, mismatchR12: 0, offers: 0, single: 0, misses: 0, rot: 0, emptyRot: 0 };
function look(s, cmd) {
  if (cmd.type === 'freeze' && cmd.choice !== 'empty') {
    c.freezes++;
    if (s.rules !== NEW) { if (!same(Sim.freezeRange(s).best, took(s, cmd))) c.mismatchR12++; s = { ...Sim.clone(s), rules: NEW }; }
    if (!same(Sim.freezeRange(s).best, took(s, cmd))) c.mismatchNew++;
  }
  if (cmd.type === 'rotate' && s.zone < 4) { c.rot++; if (Sim.SIX.every((i) => s.e[s.zone * 6 + i] < 0 && s.m[s.zone * 6 + i] < 0)) c.emptyRot++; }
  if (s.phase === 'pick') { c.offers++; if (s.offers.length === 1) c.single++; }
}
function walk(T) {
  const V8 = T.version >= 8;
  for (const t of [...T.full, ...T.digest]) {
    let s = V8 ? A.fromStart(t.start, T.rules) : A.newNight(t.seed);
    for (const x of t.steps) {
      const cmd = x.cmd ?? x[0];
      look(s, cmd);
      const r = A.applyCommand(s, cmd);
      c.misses += r.events.filter((e) => e.t === 'MISSED').length;
      s = r.state;
    }
  }
}
walk(JSON.parse(readFileSync(here('traces.json'), 'utf8')));
const f09 = here(`traces-${NEW}.json`);
if (existsSync(f09)) walk(JSON.parse(readFileSync(f09, 'utf8')));
const ok = c.mismatchNew === 0;
console.log(`edge-cases: ${ok ? 'ok' : 'FAIL'}, ${c.freezes} Freezes, preview = outcome ${c.freezes - c.mismatchNew}/${c.freezes} under ${NEW} (round 12 rule on v7 nights: ${c.mismatchR12} differ); ` +
  `offers ${c.offers} (${c.single} single), misses ${c.misses}, rotations ${c.rot} (${c.emptyRot} of an empty ring)`);
process.exit(ok ? 0 : 1);
