// @ts-check
/* Seeds: the same seed makes the same night in the game and in the bench. Runs bench/trace for N random nights of a
   rules set and compares each night's start state (table and stones included) with Sim.newNight(seed, rules).
   node seeds.mjs [rules] [N]       default: every rules set of the adapter, 200 nights each. Needs bench/trace built. */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { view, view2, same, diff } from './digest.mjs';
import { Sim, sets } from './adapter.mjs';
const BIN = ['trace.exe', 'trace'].map((f) => fileURLToPath(new URL('../../bench/' + f, import.meta.url))).find(existsSync);
if (!BIN) { console.log('seeds: no bench/trace binary (build it: bench/README.md)'); process.exit(2); }
const args = process.argv.slice(2), N = Number(args.find((a) => /^\d+$/.test(a)) ?? 200), only = args.find((a) => !/^\d+$/.test(a));
let bad = 0, n = 0;
for (const rules of only ? [only] : Object.keys(sets)) {
  const T = JSON.parse(execFileSync(BIN, [`rules=${rules}`, '0', String(N), '0'], { encoding: 'utf8', maxBuffer: 1 << 28 }));
  for (const t of T.digest) {
    const s = Sim.newNight(t.seed, rules), got = { ...view(s), table: s.table, stones: Object.values(s.stones).map(({ id, seal, cols, metals }) => ({ id, seal, cols, metals })) },
      want = { ...view2(t.start), table: t.start.table, stones: t.start.stones };
    n++;
    if (!same(got, want) && bad++ < 3) console.log(`seed ${t.seed} rules ${rules}: start differs\n${diff(got, want).join('\n')}`);
  }
}
console.log(bad ? `seeds: ${bad} of ${n} nights differ` : `seeds: ok, ${n} nights, C and JS dusk equal`);
process.exit(bad ? 1 : 0);
