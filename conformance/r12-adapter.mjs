// The round 12 game's rules (demo-rules-round12.mjs, II on, three Sleepers) as a backend for replay.mjs and replay-file.mjs.
// The game's dusk uses Math.random, so a night is built from the start state a v8 trace or a replay file carries.
// legalCommands is strict, written from Backend Spec v7 § 6 (not from Sim.blocked), and applyCommand refuses anything else.
const { Sim } = await import('./demo-rules-round12.mjs');
export const rules = 'r12', switches = { walkers: 3, two: 1 };   // = bench rules=r12 (engine.h RULES)
const ids = (a) => a.filter((x) => x > 0);
/** a night from a trace's start state (bench JSON: ids 1.., front 0 = none) */
export function fromStart(st) {
  const stones = {};
  if (st.stones) for (const q of st.stones) stones[q.id] = { id: q.id, seal: q.seal, cols: q.cols.slice(), metals: q.metals.slice(), cycled: 0 };
  const s = Sim.make({ e: st.e.slice(), m: st.m.slice(), t: st.t.slice(), zone: st.zone, machine: st.machine, warmth: st.warmth, open: st.open, acts: st.acts,
    sinceFreeze: st.sinceFreeze, turn: st.turn, resets: st.resets, boils: st.boils, glow: st.glow, light: st.light,
    walkers: st.walkers.map(({ ring, ptr, col, dir, daimon }) => ({ ring, ptr, col, dir, daimon })),
    front: st.front || null, draw: ids(st.draw), discard: ids(st.discard), table: st.table.map((r) => r.slice()), revealed: st.revealed.map((r) => r.slice()), rng: st.rng,
    end: st.end || null, phase: st.end ? 'over' : 'play', ...(st.stones ? { stones } : {}) });
  st.cycled.forEach((c, i) => { if (s.stones[i + 1]) s.stones[i + 1].cycled = c; });
  s.nextId = Math.max(...Object.keys(s.stones).map(Number)) + 1;
  return s;
}
export const newNight = () => { throw new Error('r12: the game\'s dusk is random; build a night with fromStart(start) from a v8 trace'); };
/** a ring rotation is illegal when a moving metal would land on a heart hex that holds one (§ 7.2) */
function collides(s, ring, dir) {
  for (let i = 0; i < 6; i++) { const a = ring * 6 + i, b = ring * 6 + ((i + dir + 6) % 6); if (s.m[a] >= 0 && !Sim.isHeart(a) && Sim.isHeart(b) && s.m[b] >= 0) return true; }
  return false;
}
/** every legal command, Backend Spec v7 § 6 */
export function legalCommands(s) {
  if (s.phase === 'over') return [];
  if (s.phase === 'pick') return s.offers.map((_, i) => ({ type: 'pick', i }));
  const c = [], heart = s.zone === 4, act = Sim.canAct(s), deck = Sim.deckSize(s);
  if (act) for (let to = 0; to < 5; to++) if (Sim.adjacent(s.zone, to)) c.push({ type: 'move', to });
  for (const dir of [-1, 1]) if (heart ? act || s.open : act && !collides(s, s.zone, dir)) c.push({ type: 'rotate', dir });
  if (heart && !s.open && act) c.push({ type: 'open' });
  if (!heart && act) for (const o of Sim.purgeOptions(s, s.zone)) c.push({ type: 'purge', cols: o.cols });
  if (!heart || s.open) { for (let rot = 0; rot < 6; rot++) c.push({ type: 'cycle', rot }); if (deck > Sim.K.BURN_FLOOR) for (let rot = 0; rot < 6; rot++) c.push({ type: 'burn', rot }); }
  c.push({ type: 'pass' });
  if (heart && s.warmth <= 0) { if (Sim.bestSeal(s)) { c.push({ type: 'freeze', choice: 'sacrifice' }); if (deck < Sim.K.CAP) c.push({ type: 'freeze', choice: 'keep' }); } else c.push({ type: 'freeze', choice: 'empty' }); }
  return c;
}
const key = (c) => JSON.stringify(Object.keys(c).sort().map((k) => [k, c[k]]));
export function applyCommand(s, cmd) {
  if (!legalCommands(s).some((x) => key(x) === key(cmd))) throw new Error('ILLEGAL_COMMAND ' + JSON.stringify(cmd));
  const r = Sim.apply(s, cmd); for (const w of r.state.walkers) delete w.at; return r;
}
