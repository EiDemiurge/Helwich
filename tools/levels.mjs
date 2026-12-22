// Makes the campaign's levels: random boards on each chapter's terms, kept only if a search wins them, wins them no more
// once the chapter's own command is taken away, and a simulated beginner wins them about as often as the level's place asks.
//   node tools/levels.mjs                 every chapter, in parallel -> src/campaign/levels.js, test/campaign/solutions.json
//   node tools/levels.mjs <id>            chapters or single levels (burn,push:1), the others stay
// The search sees the coming lapides and the hidden table, as a player does who tries the same level again.
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Sim } from '../src/sim/load.mjs';
import { CHAPTERS, learntBy, loadLevels } from '../src/campaign/load.mjs';
import { sure, unseen } from '../src/campaign/fair.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'src/campaign/levels.js'), SOL = path.join(ROOT, 'test/campaign/solutions.json');
const KEPT = path.join(os.tmpdir(), 'helwich-levels.json'); // a failed run leaves what it found here, for the next run with an id
const CHAIN = [2, 4, 8], AXIS = [1, 5, 7], TRIAD = [3, 6], ALL = [1, 2, 3, 4, 5, 6, 7, 8];

/* Per level: turns, goal or bar (share of the best Radiance the search finds) and the least it may be, how full the board is, the columns, the
   lapides, len (commands of the shortest win). EASE: how often the beginner must and may win the 1st, 2nd, 3rd level of a chapter. */
const EASE = [[0.25, 0.95], [0.08, 0.5], [0.03, 0.35]], NIGHT_EASE = [0.1, 0.02, 0];
const seal = (seal) => ({ goal: { seal } }), light = (bar, least) => ({ bar, least });
const NOTRIAD = [...CHAIN, ...AXIS]; // a Triad's power is Glow: not before its chapter
const SPEC = {
  spill: [
    { ...seal('chain'), turns: 1, fill: [2, 5], len: [1, 1], zones: [1, 3], deck: CHAIN },
    { ...seal('chain'), turns: 2, fill: [2, 6], len: [2, 2], zones: [1, 3], deck: NOTRIAD },
    { ...seal('chain'), turns: 3, fill: [3, 7], len: [3, 3], zones: [1, 3], deck: ALL },
  ],
  move: [
    { ...seal('chain'), turns: 1, fill: [3, 6], len: [2, 2], deck: CHAIN },
    { ...seal('triad'), turns: 2, fill: [4, 8], len: [3, 4], deck: ALL },
    { ...seal('corona'), turns: 4, fill: [6, 11], len: [4, 7], deck: CHAIN },
  ],
  rotate: [
    { ...seal('chain'), turns: 1, fill: [6, 10], len: [1, 2], deck: CHAIN },
    { ...seal('triad'), turns: 2, fill: [6, 11], len: [3, 4], deck: ALL },
    { ...seal('corona'), turns: 4, fill: [10, 15], len: [4, 8], ease: [0.01, 0.3], deck: CHAIN },
  ],
  push: [
    { ...seal('chain'), turns: 2, fill: [4, 9], len: [2, 4], ease: [0.12, 0.9], deck: ALL },
    { ...seal('triad'), turns: 3, fill: [5, 10], len: [3, 6], ease: [0.04, 0.45], deck: ALL },
  ],
  flames: [
    { ...seal('chain'), turns: 1, fill: [6, 11], len: [3, 4], machine: [2, 3], ease: [0.12, 0.9], deck: ALL },
    { ...seal('hexalpha'), turns: 3, fill: [11, 16], len: [4, 9], ease: [0.02, 0.4], machine: [3, 4], deck: ALL },
  ],
  freeze: [
    { ...light(0.8, 60), turns: 3, fill: [6, 10], len: [3, 8], machine: [2, 3], warmth: [2, 4], deck: ALL },
    { ...light(0.85, 70), turns: 4, fill: [6, 10], len: [4, 12], machine: [2, 4], warmth: [4, 6], deck: ALL },
    { ...light(0.85, 80), turns: 5, fill: [8, 12], len: [5, 16], machine: [3, 5], warmth: [5, 8], deck: ALL },
  ],
  burn: [
    { ...light(0.7, 80), turns: 3, fill: [7, 11], len: [3, 9], machine: [2, 3], warmth: [2, 4], deck: CHAIN },
    { ...light(0.75, 100), turns: 4, fill: [7, 11], len: [4, 12], machine: [2, 4], warmth: [3, 6], deck: NOTRIAD },
    { ...light(0.8, 130), turns: 5, fill: [8, 13], len: [5, 16], machine: [3, 5], warmth: [5, 8], metal: 2, deck: NOTRIAD },
  ],
  match: [
    { goal: { machine: 5 }, turns: 1, fill: [6, 10], len: [1, 2], machine: [0, 1], warmth: [9, 12], deck: CHAIN },
    { goal: { machine: 8 }, turns: 3, fill: [9, 14], len: [2, 8], machine: [0, 2], warmth: [9, 12], deck: NOTRIAD },
    { ...light(0.75, 100), turns: 6, fill: [9, 13], len: [5, 20], machine: [0, 1], warmth: [4, 7], metal: 2, ease: [0.02, 0.3], deck: NOTRIAD },
  ],
  purge: [
    { goal: { machine: 6 }, turns: 1, fill: [9, 14], len: [1, 4], machine: [1, 3], warmth: [9, 12], deck: NOTRIAD },
    { goal: { machine: 9 }, turns: 2, fill: [12, 17], len: [3, 9], machine: [0, 2], warmth: [9, 12], deck: NOTRIAD },
  ],
  glow: [
    { ...light(0.65, 100), turns: 3, fill: [10, 15], len: [3, 14], machine: [5, 6], warmth: [0, 2], ease: [0.12, 0.9], deck: ALL },
    { ...light(0.7, 150), turns: 5, fill: [11, 16], len: [4, 20], machine: [4, 6], warmth: [2, 5], metal: 2, ease: [0.05, 0.45], deck: ALL },
  ],
  open: [
    { ...light(0.75, 80), turns: 3, fill: [9, 14], len: [3, 12], machine: [1, 3], warmth: [-1, 2], metal: 5, ease: [0.1, 0.9], deck: ALL },
    { ...light(0.8, 220), turns: 3, fill: [10, 15], len: [4, 14], machine: [1, 4], warmth: [0, 3], metal: 6, ease: [0.01, 0.45], deck: ALL },
  ],
  keep: [
    { goal: { kept: 'chain' }, turns: 3, fill: [10, 15], len: [2, 8], machine: [2, 4], warmth: [0, 2], metal: 2, ease: [0.08, 0.95], deck: ALL },
    { goal: { kept: 'corona' }, turns: 5, fill: [10, 15], len: [4, 16], machine: [3, 5], warmth: [2, 5], metal: 3, ease: [0.03, 0.45], deck: ALL },
  ],
  second: [
    { ...seal('triad'), turns: 2, fill: [8, 13], len: [2, 7], hard: 4, machine: [2, 3], warmth: [9, 12], deck: ALL },
    { ...light(0.8, 150), turns: 5, fill: [9, 14], len: [4, 18], hard: 6, machine: [2, 4], warmth: [4, 7], metal: 3, deck: ALL },
  ],
  sleepers: [
    { ...light(0.65, 130), turns: 4, fill: [6, 10], len: [3, 16], walkers: 2, machine: [3, 4], warmth: [4, 6], metal: 2, deck: ALL },
    { ...light(0.75, 180), turns: 6, fill: [6, 10], len: [4, 24], walkers: 3, machine: [3, 5], warmth: [6, 9], metal: 2, deck: ALL },
  ],
  daimons: [
    { ...light(0.6, 180), turns: 4, fill: [8, 12], len: [3, 16], walkers: 2, awake: 1, machine: [3, 4], warmth: [3, 6], metal: 5, deck: ALL },
    { ...light(0.7, 250), turns: 9, fill: [8, 12], len: [4, 40], walkers: 3, awake: 1, machine: [4, 6], warmth: [5, 8], metal: 5, deck: ALL },
  ],
  notes: [
    { ...light(0.6, 200), turns: 6, fill: [8, 12], len: [3, 26], walkers: 2, awake: 1, machine: [3, 5], warmth: [4, 7], metal: 4, deck: ALL },
    { ...light(0.65, 300), turns: 10, fill: [8, 12], len: [4, 44], walkers: 3, awake: 1, machine: [4, 6], warmth: [5, 8], metal: 4, deck: ALL },
  ],
  night: [{ night: 500 }, { night: 1000 }, { night: 1500 }],
};
/* a chapter whose own word can be taken away again: the level must then be out of reach. Not Push: it brings up either of
   two stones, and where both win, waiting for them may win too. There a Push first must win for sure, and help a beginner */
const NEEDS = { move: 'move', rotate: 'rotate', freeze: 'freeze', burn: 'burn', match: 'match', purge: 'purge', glow: 'glow', open: 'open', keep: 'keep' };

/* ---------- chance ---------- */
let word = 1;
const rnd = () => { word ^= word << 13; word >>>= 0; word ^= word >>> 17; word ^= word << 5; word >>>= 0; return word / 4294967296; };
const int = (n) => Math.floor(rnd() * n), from = ([a, b]) => a + int(b - a + 1);
const mixed = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const has = (s, w) => s.only.includes(w);
function board(ch, spec) {
  const only = learntBy(ch), knows = (w) => only.includes(w);
  if (spec.night) { const s = Sim.newNight(int(4294967296)); s.bar = spec.night; return s; }
  const s = { rules: Sim.NEWEST, only, dawn: spec.turns, turn: 1, machine: from(spec.machine ?? [0, 0]), warmth: from(spec.warmth ?? [15, 15]), rng: 1 + int(4294967294), zone: spec.zones ? spec.zones[int(spec.zones.length)] : int(4) };
  if (!knows('freeze')) s.still = 1;
  if (!knows('second')) s.flat = 1;
  if (spec.goal) s.goal = spec.goal; else s.bar = Infinity;
  const e = Array(24).fill(-1), m = Array(24).fill(-1), t = Array(24).fill(0), cells = mixed([...e.keys()]), n = from(spec.fill);
  cells.slice(0, n).forEach((c, i) => { e[c] = int(3); if (i < (spec.hard ?? 0)) t[c] = 1; });
  mixed(cells.slice(0, n)).slice(0, spec.metal ?? 0).forEach((c) => (m[c] = [0, 0, 1, 1, 2, 2, 3][int(7)]));
  Object.assign(s, { e, m, t });
  const deck = mixed(spec.deck);
  while (deck.length < 5) deck.push(mixed(ALL.filter((x) => !deck.includes(x)))[0]);
  const full = Sim.make({}).stones;
  s.front = deck[0]; s.draw = deck.slice(1).reverse(); s.stones = Object.fromEntries(deck.map((id) => [id, full[id]]));
  if (knows('burn')) s.table = mixed([0, 1, 2, 3]).map(() => Sim.ROWS[int(Sim.ROWS.length)]);
  if (!knows('secrets')) s.revealed = [0, 1, 2, 3].map(() => [1, 1, 1]);
  const cols = mixed([0, 1, 2]), rings = mixed([0, 1, 2, 3]);
  s.walkers = rings.slice(0, spec.walkers ?? 0).map((ring, i) => {
    const w = Sim.WALK[ring], ptr = int(w.length), dir = int(2) ? 1 : -1, at = ring * 6 + w[(ptr - dir + w.length) % w.length];
    return { ring, ptr, col: cols[i], dir, daimon: i < (spec.awake ?? 0) ? 1 : 0, at };
  });
  if (spec.walkers) s.resets = s.walkers.filter((w) => !w.daimon).length; // a Freeze spends a Sleeper: as many as there are
  return Sim.make(s);
}

/* ---------- the search ---------- */
const HEART = Sim.HEART, PAT = { chain: [0, 1, 2], triad: [0, 2, 4], opposite: [0, 3] };
/** how near the heart is to a Seal, 0 … 1 */
function near(s, want) {
  const h = HEART.map((c) => s.e[c]); let best = 0;
  if (want === 'corona') for (const c of [0, 1, 2]) best = Math.max(best, h.filter((x) => x === c).length / 6);
  else if (want === 'hexalpha') { for (const a of [0, 1, 2]) for (const b of [0, 1, 2]) if (a !== b) best = Math.max(best, h.filter((x, i) => x === (i % 2 ? b : a)).length / 6); }
  else for (let r = 0; r < 6; r++) for (const c of [0, 1, 2]) best = Math.max(best, PAT[want].filter((i) => h[(i + r) % 6] === c).length / PAT[want].length);
  return best;
}
function promise(s) {
  if (s.phase === 'over') return s.light;
  let b = 0;
  for (const c of Sim.zoneSeals(s, 4)) b = Math.max(b, Sim.radiance(s, c, s.table).radiance);
  const left = Sim.dawnOf(s) - s.turn, late = Math.max(0, Math.ceil(s.warmth / 3) - left);
  const met = HEART.filter((c) => s.m[c] >= 0).length;
  return s.light + (s.resets ? b * (late ? 0.1 : 0.7) : 0) + 14 * Math.max(near(s, 'corona'), near(s, 'chain'), near(s, 'hexalpha')) + 3 * met + 2 * s.machine + 1.5 * s.glow - 2 * Math.max(0, s.warmth) + (s.zone === 4 && s.warmth <= 2 ? 6 : 0);
}
function score(s) {
  const g = s.goal;
  if (!g) return promise(s);
  if (g.seal) return near(s, g.seal) * 10 + s.machine * 0.1;
  if (g.machine) return s.machine * 3 + [0, 1, 2, 3].reduce((a, z) => a + Sim.zoneSeals(s, z).filter((c) => c.seal !== 'opposite').length, 0);
  return near(s, g.kept) * 10 - Math.max(0, s.warmth) + (s.zone === 4 ? 1 : 0) + s.machine * 0.1;
}
const key = (s) => JSON.stringify([s.e, s.m, s.t, s.zone, s.machine, s.warmth, s.front, s.draw, s.discard, s.offers, s.turn, s.acts > 0, s.open, s.glow, s.boils, s.light, s.resets, s.rng, s.walkers.map((w) => [w.ring, w.ptr, w.daimon])]);
/** beam search, one command a step. With a goal: the first win. Without: the most Radiance */
function search(s0, W, deep = 60) {
  let layer = [{ s: s0, path: null }], best = null, wide = 0;
  for (let d = 0; d < deep && layer.length; d++) {
    const next = new Map();
    for (const n of layer) for (const cmd of Sim.legal(n.s)) {
      const s = Sim.apply(n.s, cmd).state, x = { s, cmd, path: n };
      if (s.goal ? Sim.won(s) : s.light > (best?.s.light ?? 0)) { best = x; if (s.goal) return done(best, true); }
      if (s.phase === 'over') continue;
      const k = key(s); if (!next.has(k)) next.set(k, x);
    }
    layer = [...next.values()];
    if (layer.length > W) { wide = 1; for (const x of layer) x.v = score(x.s) + rnd() * 0.01; layer.sort((a, b) => b.v - a.v); layer.length = W; }
  }
  return done(best, !wide);
  function done(b, whole) { const path = []; for (let x = b; x?.cmd; x = x.path) path.unshift(x.cmd); return { path, light: b?.s.light ?? 0, found: !!b, whole }; }
}
/** the shortest line that reaches the bar, from a line that does: drop every command the win can spare */
function shorten(s0, path) {
  const wins = (p) => { let s = s0; for (const c of p) { if (Sim.blocked(s, c)) return false; s = Sim.apply(s, c).state; if (Sim.won(s)) return true; } return false; };
  for (let i = 0; i < path.length; ) { const p = path.filter((_, k) => k !== i); if (wins(p)) path = p; else i++; }
  let s = s0; for (let i = 0; i < path.length; i++) { s = Sim.apply(s, path[i]).state; if (Sim.won(s)) return path.slice(0, i + 1); }
  throw new Error('the line does not win');
}
/** a beginner: sees one command ahead, takes what looks best, and one time in four just tries something */
function beginner(s0, n) {
  let w = 0;
  for (let k = 0; k < n; k++) {
    let s = s0;
    for (let i = 0; i < 200 && s.phase !== 'over'; i++) {
      const l = Sim.legal(s); let c = l[int(l.length)];
      if (rnd() > 0.25) { let b = -Infinity; for (const x of l) { const v = score(Sim.apply(s, x).state) + rnd() * 2; if (v > b) { b = v; c = x; } } }
      s = Sim.apply(s, c).state;
      if (Sim.won(s)) { w++; break; }
    }
  }
  return w / n;
}

function make(ch, li) {
  const id = CHAPTERS[ch].id, spec = SPEC[id][li], need = NEEDS[id], t0 = Date.now();
  for (let tries = 1; ; tries++) {
    if (Date.now() - t0 > 70000) throw new Error(`${id} ${li + 1}: nothing found in ${tries} boards`);
    const s = board(ch, spec);
    if (Sim.won(s)) continue;
    if (spec.night) {
      const ease = beginner(s, 40);
      if (ease < NIGHT_EASE[li]) continue;
      s.bar = Infinity; const r = search(s, 40, 170);
      if (r.light < spec.night * 1.25) continue;
      s.bar = spec.night; return { s, path: shorten(s, r.path), best: r.light, ease, tries };
    }
    const W = has(s, 'freeze') ? 60 : 200, [lo, hi] = spec.ease ?? EASE[li];
    if (spec.goal && !beginner(s, lo < 0.04 ? 40 : 15)) continue; // cheap to ask, and most boards fail here
    let r = search(s, W);
    if (!r.found) continue;
    if (id === 'push') {
      const t = Sim.apply(s, { type: 'pass' }).state, q = search(t, W);
      if (!q.found) continue;
      r = { ...q, path: [{ type: 'pass' }, ...q.path] };
    }
    if (!spec.goal) { s.bar = Math.floor((r.light * spec.bar) / 10) * 10; if (s.bar < spec.least) continue; }
    const path = id === 'push' ? r.path : shorten(s, r.path);
    if (path.length < spec.len[0] || path.length > spec.len[1]) continue;
    if (id === 'flames' && !path.some((c, i) => i && ['move', 'rotate'].includes(c.type) && ['move', 'rotate'].includes(path[i - 1].type))) continue;
    // a puzzle shows all it needs; from Match on the Fluid boils, and new stones are the game. No win hangs on a Push's luck
    if (!has(s, 'match') && unseen(s, path).length) continue;
    const find = (t) => { if (t.phase === 'over') return null; const q = search(t, W); return q.found && (t.goal || q.light >= t.bar) ? shorten(t, q.path) : null; };
    if (!sure(s, path, find)) continue;
    let proof = '';
    if (need) {
      const bare = { ...s, only: s.only.filter((x) => x !== need), bar: s.goal ? s.bar : Infinity }, q = search(bare, W * 2);
      if (s.goal ? q.found : q.light >= s.bar) continue;
      proof = q.whole ? 'proven' : 'searched';
    }
    const ease = beginner(s, 100);
    if (ease < lo || ease > hi) continue;
    if (id === 'push' && beginner({ ...s, only: s.only.filter((x) => x !== 'pass') }, 100) > ease / 2) continue;
    return { s, path, best: r.light, ease, tries, proof };
  }
}
/** only what differs from Sim.make's own state */
function slim(s) {
  const d = Sim.make({}), o = {};
  for (const k in s) if (JSON.stringify(s[k]) !== JSON.stringify(d[k]) && k !== 'only') o[k] = s[k];
  return o;
}

/** the command a chapter's first level shows by itself: the chapter's own, if it is allowed at once */
function demo(ch, li, path, s) {
  const id = CHAPTERS[ch].id, t = { spill: 'cycle', push: 'pass', match: 'cycle' }[id] ?? id, c = path.find((x) => x.type === t);
  if (li || !c || Sim.blocked(s, c)) return null;
  return t === 'move' || t === 'rotate' ? c : { type: t };
}

const [, , arg, part] = process.argv;
if (part === '--part') {
  const [id, li] = arg.split(':'), ch = CHAPTERS.findIndex((c) => c.id === id);
  word = (Math.imul(ch * 16 + +li + 1, 2654435761) + 0x9e3779b9) >>> 0;
  const r = make(ch, +li);
  console.log(JSON.stringify({ chapter: id, show: demo(ch, +li, r.path, r.s), state: slim(r.s), path: r.path, note: { best: r.best, ease: r.ease, tries: r.tries, need: r.proof } }));
} else {
  const jobs = CHAPTERS.flatMap((c) => SPEC[c.id].map((_, i) => `${c.id}:${i}`)), out = {}, todo = jobs.filter((j) => !arg || arg.split(',').some((a) => j === a || j.startsWith(a + ':'))), failed = [];
  if (arg && fs.existsSync(KEPT)) Object.assign(out, JSON.parse(fs.readFileSync(KEPT, 'utf8')));
  else if (arg) { const L = loadLevels(), S = JSON.parse(fs.readFileSync(SOL, 'utf8')); jobs.forEach((j, i) => (out[j] = { ...L[i], path: S[i].path, note: S[i].note })); }
  const self = fileURLToPath(import.meta.url);
  const one = async () => { for (let j; (j = todo.shift()); ) await new Promise((ok) => execFile(process.execPath, [self, j, '--part'], { maxBuffer: 1 << 26 }, (err, so, se) => {
    if (err) { failed.push(j); console.log(j.padEnd(12), 'FAILED', se.split('\n').find((l) => l.startsWith('Error'))); return ok(); }
    const r = (out[j] = JSON.parse(so)), s = r.state;
    console.log(j.padEnd(12), JSON.stringify(s.goal ?? { light: s.bar }), `turns ${s.dawn ?? 27}, win in ${r.path.length}, beginner ${Math.round(100 * r.note.ease)}%, boards ${r.note.tries}${r.note.need ? ', needed: ' + r.note.need : ''}`); ok();
  })); };
  await Promise.all(Array.from({ length: Math.max(1, os.cpus().length - 3) }, one));
  if (failed.length) { console.log('failed:', failed.join(' ')); fs.writeFileSync(KEPT, JSON.stringify(out)); process.exit(1); }
  const L = jobs.map((j) => out[j]);
  fs.writeFileSync(OUT, `// Made by tools/levels.mjs: change the terms there, not the boards here. Every level's win is in test/campaign/solutions.json.\nconst LEVELS = [\n${L.map((l) => '  ' + JSON.stringify({ chapter: l.chapter, show: l.show, state: l.state }) + ',').join('\n')}\n];\n`);
  fs.writeFileSync(SOL, `[\n${L.map((l) => JSON.stringify({ path: l.path, note: l.note })).join(',\n')}\n]\n`);
  fs.rmSync(KEPT, { force: true });
  console.log(`${L.length} levels`);
}
