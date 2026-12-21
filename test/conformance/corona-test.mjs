// @ts-check
/* Corona: the preview of a burned or dissolved stone's power promises what the outcome does. Under 0.9a a burned
   Corona gilds two of the metals it lays (coronagold); under r12 it veins, and the preview now counts only free hexes.
   Also printed: Gold's strength in the heart and the closed heart's drift. node corona-test.mjs [-v] */
import { Sim } from '../../src/sim/load.mjs';
const V = process.argv.includes('-v');
const st = (seal, cols, m) => ({ id: 9, seal, cols, metals: m, cycled: 0 });
const mk = (rules, stone, ringM) => { const s = Sim.make({ rules, zone: 0, machine: 5, warmth: 9, front: 9, draw: [1, 2, 3, 4, 5], discard: [], rng: 12345 }); s.stones[9] = stone; if (ringM) ringM.forEach((x, i) => { s.m[i] = x; }); return s; };
const got = (r) => { const g = r.events.find((e) => e.t === 'GILDED'), v = r.events.find((e) => e.t === 'VEINED'); return g ? g.cells.length : v ? v.drops.length : 0; };
let bad = 0, n = 0;
const N = -1, six = (x) => Array(6).fill(x);
for (const rules of ['r12', '0.9a'])
  for (const [name, stone, ring] of [
    ['Corona, 6 metals', st('corona', six(0), six(0)), null],
    ['Corona, 4 metals', st('corona', six(0), [0, 0, 0, 0, N, N]), null],
    ['Corona, no metal', st('corona', six(0), six(N)), null],
    ['Corona, Gold and Lead', st('corona', six(0), [3, 3, 0, 0, 0, 0]), null],
    ['Chain on a full ring', st('chain', [0, 0, 0], [0, 0, 0]), [N, N, N, 1, 1, 1]],
  ]) {
    const s = mk(rules, stone, ring), p = Sim.preview(s, { type: 'burn', rot: 0 }), r = Sim.apply(s, { type: 'burn', rot: 0 });
    n++; if (p.fx.amount !== got(r)) bad++;
    if (V || p.fx.amount !== got(r)) console.log(`${rules} burn ${name}: preview ${p.fx.kind} ${p.fx.amount}, outcome ${got(r)}`);
  }
if (V) {
  for (const g of [0, 1, 2, 3, 6]) for (const a of [1, 2]) { const s = Sim.make({ warmth: 0 }); Sim.HEART.forEach((c, i) => { s.e[c] = 0; s.m[c] = i < g ? 3 : 0; }); s.table = [[1, 1, 1], [1, 1, 1], [1, 1, 1], [a, a, a]]; console.log('Corona in the Heart,', g, 'Gold', ['', 'Mid', 'High'][a], 'rest Lead:', Sim.bestSeal(s).radiance); }
  for (const [M, H] of [[8, 5], [6, 5], [5, 5], [3, 9]]) { const s = Sim.make({ rules: 'r12', machine: M, warmth: H, front: 1, draw: [2, 3, 4, 5], turn: 1 }); const r = Sim.apply(s, { type: 'pass' }).state; console.log(`Machine ${M}, Heart ${H}, closed, Pass -> Machine ${r.machine}, Heart ${r.warmth}`); }
}
console.log(bad ? `corona: ${bad} of ${n} previews promise another power than the outcome` : `corona: ok, ${n} burns, preview = outcome`);
process.exit(bad ? 1 : 0);
