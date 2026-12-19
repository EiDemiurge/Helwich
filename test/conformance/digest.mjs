// @ts-check
// The conformance digest (v7 and v8) and the state view the traces compare. Definition: test/conformance/README.md.
const END = [null, 'resets', 'stop', 'dawn'];
/** a II counts only where an essence lies (an emptied hex may keep a stale t) */
export const tII = (s) => s.e.map((e, i) => (s.t?.[i] && e >= 0 ? 1 : 0));
const cycled = (s) => Object.keys(s.stones).map(Number).sort((a, b) => a - b).map((id) => s.stones[id].cycled);

/** FNV-1a over whole integers, in this order; v8 adds t after m and the walker count before the walkers */
export function digest(s, v8 = true) {
  let h = 2166136261 >>> 0;
  const mix = (v) => { h = Math.imul(h ^ (v >>> 0), 16777619) >>> 0; };
  s.e.forEach(mix); s.m.forEach(mix); if (v8) tII(s).forEach(mix);
  [s.zone, s.machine, s.warmth, s.open, s.acts, s.sinceFreeze, s.turn, s.resets, s.boils, s.glow, s.light, END.indexOf(s.end)].forEach(mix);
  if (v8) mix(s.walkers.length);
  for (const w of s.walkers) [w.ring, w.ptr, w.col, w.dir, w.daimon].forEach(mix);
  mix(s.front ?? 0); mix(s.draw.length); s.draw.forEach(mix); mix(s.discard.length); s.discard.forEach(mix);
  s.revealed.flat().forEach(mix);
  cycled(s).forEach(mix);
  mix(s.rng); return h;
}
const keys = (v8) => ['e', 'm', ...(v8 ? ['t'] : []), 'zone', 'machine', 'warmth', 'open', 'acts', 'sinceFreeze', 'turn', 'resets', 'boils', 'glow', 'light', 'walkers', 'front', 'draw', 'discard', 'revealed', 'cycled', 'rng', 'end'];
const pick = (o, v8) => { const r = {}; for (const k of keys(v8)) r[k] = o[k]; return r; };
/** an engine state as the traces write it */
export const view = (s, v8 = true) => pick({ ...s, t: tII(s), walkers: s.walkers.map(({ ring, ptr, col, dir, daimon }) => ({ ring, ptr, col, dir, daimon })),
  front: s.front ?? 0, end: s.end ?? '', cycled: cycled(s) }, v8);
/** a trace's JSON state, the same keys */
export const view2 = (x, v8 = true) => pick(x, v8);
export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sorted = (o) => JSON.stringify(Object.entries(o ?? {}).sort());
/** why a module can't replay a file of these rules and switches, or null */
export const mismatch = (impl, rules, switches) => {
  if (impl.sets) return !impl.sets[rules] ? `the file is rules ${rules}, the module plays ${Object.keys(impl.sets).join(', ')}`
    : sorted(impl.sets[rules]) !== sorted(switches) ? `the file's switches ${JSON.stringify(switches)} aren't rules ${rules}: ${JSON.stringify(impl.sets[rules])}` : null;
  return impl.rules && impl.rules !== rules ? `the file is rules ${rules}, the module plays ${impl.rules}`
    : impl.switches && sorted(impl.switches) !== sorted(switches) ? `the file's switches ${JSON.stringify(switches)} aren't the module's ${JSON.stringify(impl.switches)}` : null;
};
/** the keys where two views differ, as lines */
export const diff = (got, want) => Object.keys(want).filter((k) => !same(got[k], want[k])).map((k) => `    ${k} expected ${JSON.stringify(want[k])} got ${JSON.stringify(got[k])}`);
