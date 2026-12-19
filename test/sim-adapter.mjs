// conformance/demo-adapter.mjs, but on the game's own rules (src/sim/rules.js) instead of the frozen round 12 copy:
// wraps Sim as a V2 backend for conformance/replay.mjs. Colour rule II switched off (flat), four Sleepers from the spec's dusk.
import * as ref from '../conformance/reference.mjs';
import { Sim } from '../src/sim/load.mjs';
export const newNight = (seed) => { const r = ref.newNight(seed); return Sim.make({ ...r, flat: 1, t: Array(24).fill(0), walkers: r.walkers }); };
const strip = (s) => { const q = s; for (const w of q.walkers) delete w.at; return q; };
export function legalCommands(s) {
  const c = []; if (s.phase === 'over') return c; if (s.phase === 'pick') return s.offers.map((_, i) => ({ type: 'pick', i }));
  for (let z = 0; z < 5; z++) c.push({ type: 'move', to: z }); for (const dir of [-1, 1]) c.push({ type: 'rotate', dir }); c.push({ type: 'open' });
  if (s.zone < 4) for (const o of Sim.purgeOptions(s, s.zone)) c.push({ type: 'purge', cols: o.cols });
  for (let rot = 0; rot < 6; rot++) c.push({ type: 'cycle', rot }, { type: 'burn', rot }); c.push({ type: 'pass' });
  for (const choice of Sim.bestSeal(s) ? ['sacrifice', 'keep'] : ['empty']) c.push({ type: 'freeze', choice });
  return c.filter((x) => !Sim.blocked(s, x));
}
export const applyCommand = (s, c) => { const r = Sim.apply(s, c); strip(r.state); return r; };
