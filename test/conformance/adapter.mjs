// The game's rules (src/sim/rules.js) as a backend for replay.mjs and replay-file.mjs. Two ways in:
//   v7 (traces.json, V2 rules): newNight(seed) = the spec's dusk (reference.mjs), four Sleepers, colour rule II off (flat).
//   v8 (bench traces, replay files): fromStart(start, rules) = the night a trace carries, under the trace's rules set.
// The legal commands are the game's own strict list (Sim.legal), and applyCommand refuses anything else.
import * as ref from './reference.mjs';
import { Sim } from '../../src/sim/load.mjs';
export { Sim };
/** the bench switches of each rules set the game knows (engine.h RULES); a file of other switches is refused */
export const sets = {
  r12: { walkers: 3, two: 1 },
  '0.9a': { walkers: 3, two: 1, safedis: 1, duskess: 3, norotempty: 1, openfree: 1, coronagold: 1, push: 1, freezeknown: 1 },
};
const strip = (s) => { for (const w of s.walkers) delete w.at; return s; };
/** v7: the spec's night, II off, four Sleepers, round 12 rules */
export const newNight = (seed) => { const r = ref.newNight(seed); return Sim.make({ ...r, rules: 'r12', flat: 1, t: Array(24).fill(0), walkers: r.walkers }); };
const ids = (a) => a.filter((x) => x > 0);
/** v8: a night from a trace's start state (bench JSON: ids 1.., front 0 = none) */
export function fromStart(st, rules) {
  if (!Sim.RULES[rules]) throw new Error(`the game has no rules set ${rules}`);
  const stones = {};
  if (st.stones) for (const q of st.stones) stones[q.id] = { id: q.id, seal: q.seal, cols: q.cols.slice(), metals: q.metals.slice(), cycled: 0 };
  const s = Sim.make({ rules, e: st.e.slice(), m: st.m.slice(), t: st.t.slice(), zone: st.zone, machine: st.machine, warmth: st.warmth, open: st.open, acts: st.acts,
    sinceFreeze: st.sinceFreeze, turn: st.turn, resets: st.resets, boils: st.boils, glow: st.glow, light: st.light,
    walkers: st.walkers.map(({ ring, ptr, col, dir, daimon }) => ({ ring, ptr, col, dir, daimon })),
    front: st.front || null, draw: ids(st.draw), discard: ids(st.discard), table: st.table.map((r) => r.slice()), revealed: st.revealed.map((r) => r.slice()), rng: st.rng,
    end: st.end || null, phase: st.end ? 'over' : 'play', ...(st.stones ? { stones } : {}) });
  st.cycled.forEach((c, i) => { if (s.stones[i + 1]) s.stones[i + 1].cycled = c; });
  s.nextId = Math.max(...Object.keys(s.stones).map(Number)) + 1;
  return s;
}
export const legalCommands = (s) => Sim.legal(s);
const key = (c) => JSON.stringify(Object.keys(c).sort().map((k) => [k, c[k]]));
export function applyCommand(s, cmd) {
  if (!Sim.legal(s).some((x) => key(x) === key(cmd))) throw new Error('ILLEGAL_COMMAND ' + JSON.stringify(cmd));
  const r = Sim.apply(s, cmd); strip(r.state); return r;
}
