// @ts-check
/* Replays traces.json against an implementation of the V2 backend.
   node replay.mjs [path to a module exporting newNight, legalCommands, applyCommand] */
import { readFileSync } from 'node:fs';
const impl = await import(process.argv[2] ? new URL(process.argv[2], 'file://' + process.cwd() + '/') .href : './reference.mjs');
const step = (s, c) => { const r = impl.applyCommand(s, c); return r.state ?? r; };
const T = JSON.parse(readFileSync(new URL('./traces.json', import.meta.url), 'utf8'));
const END = [null, 'resets', 'stop', 'dawn'];

/** the digest: FNV-1a over whole integers, in this order */
export function digest(s) {
  let h = 2166136261 >>> 0;
  const mix = (v) => { h = Math.imul(h ^ (v >>> 0), 16777619) >>> 0; };
  s.e.forEach(mix); s.m.forEach(mix);
  [s.zone, s.machine, s.warmth, s.open, s.acts, s.sinceFreeze, s.turn, s.resets, s.boils, s.glow, s.light, END.indexOf(s.end)].forEach(mix);
  for (const w of s.walkers) [w.ring, w.ptr, w.col, w.dir, w.daimon].forEach(mix);
  mix(s.front ?? 0); mix(s.draw.length); s.draw.forEach(mix); mix(s.discard.length); s.discard.forEach(mix);
  s.revealed.flat().forEach(mix);
  Object.keys(s.stones).map(Number).sort((a, b) => a - b).forEach((id) => mix(s.stones[id].cycled));
  mix(s.rng); return h;
}
const view = (s) => ({ e: s.e, m: s.m, zone: s.zone, machine: s.machine, warmth: s.warmth, open: s.open, acts: s.acts, sinceFreeze: s.sinceFreeze, turn: s.turn, resets: s.resets, boils: s.boils, glow: s.glow, light: s.light,
  walkers: s.walkers, front: s.front ?? 0, draw: s.draw, discard: s.discard, revealed: s.revealed, cycled: Object.keys(s.stones).map(Number).sort((a, b) => a - b).map((id) => s.stones[id].cycled), rng: s.rng, end: s.end ?? '' });
let steps = 0, bad = 0;
function fail(msg, a, b) { if (bad++ < 5) { console.log('MISMATCH', msg); if (a) for (const k of Object.keys(a)) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) console.log('   ', k, 'expected', JSON.stringify(b[k]), 'got', JSON.stringify(a[k])); } }

for (const t of T.full) {
  let s = impl.newNight(t.seed);
  if (JSON.stringify(s.table) !== JSON.stringify(t.table)) fail(`seed ${t.seed} table`);
  if (JSON.stringify(view(s)) !== JSON.stringify(view2(t.start))) { fail(`seed ${t.seed} start`, view(s), t.start); continue; }
  for (const [i, x] of t.steps.entries()) {
    const n = impl.legalCommands(s).length; s = step(s, x.cmd); steps++;
    if (n !== x.legal) fail(`seed ${t.seed} step ${i} legal ${n} vs ${x.legal} before ${JSON.stringify(x.cmd)}`);
    if (JSON.stringify(s.offers ?? []) !== JSON.stringify(x.offers)) fail(`seed ${t.seed} step ${i} offers ${s.offers} vs ${x.offers}`);
    if (JSON.stringify(view(s)) !== JSON.stringify(view2(x.state))) { fail(`seed ${t.seed} step ${i} ${JSON.stringify(x.cmd)}`, view(s), x.state); break; }
  }
}
function view2(x) { const o = {}; for (const k of ['e', 'm', 'zone', 'machine', 'warmth', 'open', 'acts', 'sinceFreeze', 'turn', 'resets', 'boils', 'glow', 'light', 'walkers', 'front', 'draw', 'discard', 'revealed', 'cycled', 'rng', 'end']) o[k] = x[k]; return o; }
for (const t of T.digest) {
  let s = impl.newNight(t.seed);
  if (digest(s) !== t.d0) { fail(`seed ${t.seed} start digest`); continue; }
  for (const [i, [cmd, legal, d]] of t.steps.entries()) {
    const n = impl.legalCommands(s).length; s = step(s, cmd); steps++;
    if (n !== legal || digest(s) !== d) { fail(`seed ${t.seed} step ${i} ${JSON.stringify(cmd)} legal ${n}/${legal} digest ${digest(s)}/${d}`); break; }
  }
}
console.log(bad ? `${bad} mismatches in ${steps} steps` : `ok: ${T.full.length + T.digest.length} nights, ${steps} commands, every state equal`);
process.exit(bad ? 1 : 0);
