// @ts-check
/* The fixtures of spec §13.1 as runnable checks against reference.mjs: node --test fixtures.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from './reference.mjs';
const MID = [0, 1, 2, 3].map(() => [1, 1, 1]);
const H = R.HEART;
/** an empty board at the start of a night */
function blank(o = {}) { const s = R.newNight(1); s.e.fill(-1); s.m.fill(-1); s.table = structuredClone(MID); s.walkers.forEach((w) => { w.daimon = 0; }); return Object.assign(s, { zone: 4, machine: 0, warmth: 0 }, o); }
function heart(s, cols, mets) { cols.forEach((c, i) => { s.e[H[i]] = c; }); mets.forEach((m, i) => { s.m[H[i]] = m; }); return s; }
const N = -1, all = (x) => Array(6).fill(x), rad = (s) => R.bestSeal(s).radiance;
/** put stone id in front, the rest in the draw pile */
function front(s, id) { s.draw = [1, 2, 3, 4, 5, 6, 7, 8].filter((x) => x !== id); s.discard = []; s.front = id; return s; }
const can = (s, c) => R.legalCommands(s).some((x) => JSON.stringify(x) === JSON.stringify(c));
const go = R.applyCommand;

test('F2 seals', () => {
  assert.equal(R.candidates(all(0)).length, 12); assert.equal(R.candidates(all(0))[0].seal, 'corona');
  assert.deepEqual(R.candidates([0, 1, 0, 1, 0, 1]).map((x) => x.seal), ['hexalpha', 'triad', 'triad']);
  assert.deepEqual(R.candidates([0, 1, 2, 0, 1, 2]).map((x) => x.seal), ['trivium', 'opposite', 'opposite', 'opposite']);
  assert.deepEqual(R.candidates([0, 0, 0, N, N, N]).map((x) => x.seal), ['chain']); assert.equal(R.candidates(all(N)).length, 0);
});
test('F3 Radiance, every cell Mid', () => {
  const c = () => heart(blank(), all(0), all(0));
  assert.equal(rad(c()), 406); assert.equal(rad(Object.assign(c(), { open: 1 })), 290); assert.equal(rad(Object.assign(c(), { warmth: -2 })), 522); assert.equal(rad(Object.assign(c(), { glow: 10 })), 476);
  assert.equal(rad(heart(blank(), [0, 1, 0, 1, 0, 1], all(1))), 816);
  assert.equal(rad(heart(blank(), [0, 1, 2, 0, 1, 2], [2, 2, 0, 0, 0, 0])), 702);
  assert.equal(rad(heart(blank(), [0, 0, 0, N, N, N], [0, 0, 0, N, N, N])), 168); assert.equal(rad(heart(blank(), [0, 0, 0, N, 1, N], [0, 0, 0, N, N, N])), 96);
  assert.equal(rad(heart(blank(), [0, N, N, 0, N, N], [1, N, N, 1, N, N])), 96);
});
test('F4 alignments', () => {
  const cu = (a) => { const s = heart(blank(), all(0), [2, 2, 2, N, N, N]); s.table[2][0] = a; return rad(s); };
  assert.deepEqual([cu(0), cu(1), cu(2)], [172, 559, 946]);
  const au = (a) => { const s = heart(blank(), [0, N, N, 0, N, N], [0, N, N, 3, N, N]); s.table[3][0] = a; return rad(s); };
  assert.deepEqual([au(0), au(1), au(2)], [84, 126, 168]);
  assert.equal(rad(heart(blank(), [0, N, N, 0, N, N], [3, N, N, 3, N, N])), 162);
});
test('F5 ties', () => { const b = R.bestSeal(heart(blank(), [0, 0, 0, N, 0, N], all(N))); assert.equal(b.seal, 'chain'); assert.equal(b.radiance, 60); });
test('F6 golem costs', () => {
  let s = blank({ zone: 0, machine: 6, warmth: 15 }); assert.ok(!can(s, { type: 'move', to: 2 })); s = go(s, { type: 'move', to: 1 }); assert.equal(s.machine, 6); s = go(s, { type: 'move', to: 4 }); assert.equal(s.machine, 5);
  s = blank({ zone: 0, machine: 0, warmth: 15 }); assert.ok(can(s, { type: 'move', to: 4 })); s = go(s, { type: 'move', to: 4 }); assert.equal(s.machine, 0); assert.ok(!can(s, { type: 'move', to: 1 }));
  s = blank({ zone: 4, machine: -3, warmth: 5, open: 1, acts: 1 }); assert.ok(can(s, { type: 'rotate', dir: 1 }));
});
test('F7 locked metals', () => {
  let s = blank({ zone: 1, machine: 9, warmth: 15 }); s.m[9] = 0; s = go(s, { type: 'rotate', dir: 1 }); assert.equal(s.m[10], 0); s = go(s, { type: 'rotate', dir: 1 }); assert.equal(s.m[10], 0);
  s.m[9] = 1; assert.ok(!can(s, { type: 'rotate', dir: 1 })); s = go(s, { type: 'rotate', dir: -1 }); assert.equal(s.m[8], 1); assert.equal(s.m[10], 0);
});
test('F8 Spill', () => { const s = go(front(blank({ zone: 0, machine: 6, warmth: 15 }), 2), { type: 'cycle', rot: 2 }); assert.deepEqual([2, 3, 4].map((i) => s.e[i]), [1, 1, 1]); assert.ok(s.m.every((x) => x < 0)); assert.equal(s.machine, 4); assert.equal(s.stones[2].cycled, 1); });
test('F9 Dissolve', () => {
  const b = (o) => { const s = front(blank({ zone: 0, machine: 5, warmth: 15, ...o }), 4); s.e[0] = s.e[1] = s.e[2] = 0; s.m[1] = 1; return s; };
  let s = go(b({}), { type: 'cycle', rot: 0 }); assert.equal(s.machine, 9); assert.equal(s.boils, 1); assert.equal(s.offers.length, 4); assert.equal(s.revealed[1][0], 1); assert.deepEqual([s.e[0], s.e[1], s.e[2]], [N, N, N]); assert.equal(s.m[1], 1);
  assert.equal(s.m.slice(0, 6).filter((x) => x >= 0).length, 3); assert.ok(s.glow === 6 || s.glow === 3);
  const d = b({}); d.m[0] = d.m[1] = d.m[2] = 0; s = go(d, { type: 'cycle', rot: 0 }); assert.equal(s.m[0], 3);
});
test('F10 Purge', () => {
  let s = blank({ zone: 0, machine: 5, warmth: 15 }); [0, 1, 2, 3].forEach((i) => { s.e[i] = 0; }); s.e[5] = 1; s.m[3] = 0; assert.deepEqual(R.purgeOptions(s, 0), [{ cols: [0], pays: 3 }]);
  s = go(s, { type: 'purge', cols: [0] }); assert.equal(s.machine, 8); assert.deepEqual(s.e.slice(0, 6), [N, N, N, N, N, 1]); assert.equal(s.m[3], 0); assert.equal(s.phase, 'pick'); assert.equal(s.pickEndsTurn, 0);
  s = blank({ zone: 0 }); s.e[0] = s.e[3] = 0; assert.deepEqual(R.purgeOptions(s, 0), []);
  s = blank({ zone: 0 }); [0, 1, 0, 1, 0, 1].forEach((c, i) => { s.e[i] = c; }); assert.deepEqual(R.purgeOptions(s, 0), [{ cols: [0, 1], pays: 6 }, { cols: [0], pays: 3 }, { cols: [1], pays: 3 }]);
});
test('F11 Boil and miss', () => {
  const b = (boils, glow, machine) => { const s = blank({ zone: 0, machine, warmth: 15, boils, glow }); [0, 1, 2].forEach((i) => { s.e[i] = 0; }); return go(s, { type: 'purge', cols: [0] }); };
  assert.deepEqual([0, 1, 2, 3, 7].map((x) => b(x, 0, 1).offers.length), [4, 3, 2, 1, 1]); assert.equal(b(0, 9, 1).glow, 4);
  assert.deepEqual([0, 1, 2, 3, 7].map((x) => b(x, 0, 5).glow), [3, 4, 6, 7, 7]);
});
test('F12 Burn', () => {
  let s = front(blank({ zone: 4, open: 1, machine: 2, warmth: 15 }), 5); s.m[H[0]] = 0; s.draw = [1, 2, 3]; s = go(s, { type: 'burn', rot: 0 }); assert.equal(s.m[H[0]], 1); assert.equal(s.m[H[3]], 1); assert.equal(s.machine, 3); assert.equal(R.deckSize(s), 3); assert.ok(!can(Object.assign(s, { zone: 0 }), { type: 'burn', rot: 0 }));
});
test('F13 the heart as a zone', () => { const s = front(blank({ machine: 3, warmth: 9 }), 1); assert.ok(!can(s, { type: 'cycle', rot: 0 })); assert.ok(!can(s, { type: 'freeze', choice: 'empty' })); assert.ok(can(s, { type: 'pass' })); s.open = 1; const t = go(s, { type: 'cycle', rot: 1 }); assert.equal(t.e[H[1]], 0); assert.equal(t.e[H[4]], 0); });
test('F14 cold and drift', () => {
  const t = (o) => go(front(blank({ zone: 0, turn: 1, ...o }), 1), { type: 'pass' }), v = (o) => { const s = t(o); return [s.machine, s.warmth, s.end]; };
  assert.deepEqual(v({ machine: 6, warmth: 15 }), [5, 12, null]); assert.deepEqual(v({ machine: 6, warmth: 6 }), [5, 5, null]); assert.deepEqual(v({ machine: 6, warmth: 5 }), [5, 4, null]);
  assert.deepEqual(v({ machine: 6, warmth: 15, sinceFreeze: 4 }), [4, 12, null]); assert.deepEqual(v({ machine: -3, warmth: 2 }), [-3, -1, null]); assert.deepEqual(v({ machine: -3, warmth: -1 }), [-3, -3, 'stop']);
  assert.deepEqual(v({ machine: -3, warmth: 1, open: 1 }), [-3, -2, null]); assert.deepEqual(v({ machine: 9, warmth: 3, open: 1 }), [8, 7, null]);
});
test('F15 walkers', () => {
  const b = (o, col, met, daimon) => { const s = front(blank({ zone: 4, machine: 0, warmth: 15, ...o }), 1); s.walkers = [{ ring: 0, ptr: 0, col: 0, dir: 1, daimon }]; s.e[0] = col; s.m[0] = met; const t = go(s, { type: 'pass' }); return [t.e[0], t.m[0], t.machine, t.walkers[0].ptr]; };
  assert.deepEqual(b({ turn: 1 }, 1, 0, 0), [1, 0, -1, 0]); assert.deepEqual(b({ turn: 2 }, 1, 0, 0), [0, 0, 0, 1]); assert.deepEqual(b({ turn: 2 }, 0, 0, 0), [0, 0, -1, 1]);
  assert.deepEqual(b({ turn: 1 }, 1, 0, 1), [0, N, 1, 1]); assert.deepEqual(b({ turn: 1, zone: 0 }, 1, 0, 1), [0, 0, 0, 1]);
});
test('F16 Freeze', () => {
  const b = () => { const s = front(heart(blank({ machine: -3, glow: 5, boils: 2, turn: 9 }), all(0), all(0)), 1); s.walkers.forEach((w, i) => { w.ring = i; }); return s; };
  let s = go(b(), { type: 'freeze', choice: 'sacrifice' }); assert.equal(s.light, 441); assert.equal(s.machine, 3); assert.deepEqual([s.resets, s.glow, s.boils, s.warmth, s.turn, s.front], [2, 0, 0, 15, 10, 1]); assert.deepEqual(s.walkers.map((w) => [w.ring, w.daimon]), [[1, 1], [2, 0], [3, 0], [0, 0]]); assert.equal(s.revealed[0][0], 1); assert.ok(H.every((c) => s.e[c] < 0));
  s = go(b(), { type: 'freeze', choice: 'keep' }); assert.equal(s.light, 0); assert.equal(s.machine, -3); assert.deepEqual(s.stones[9], { id: 9, seal: 'corona', cols: all(0), metals: all(0), cycled: 0 }); assert.deepEqual(s.discard, [9]);
  s = go(front(blank({ machine: 2 }), 1), { type: 'freeze', choice: 'empty' }); assert.equal(s.machine, 3); assert.equal(s.resets, 2);
});
test('F17 night end', () => {
  assert.equal(go(front(heart(blank({ resets: 1 }), all(0), all(0)), 1), { type: 'freeze', choice: 'sacrifice' }).end, 'resets'); assert.equal(go(front(blank({ turn: 27, warmth: 9 }), 1), { type: 'pass' }).end, 'dawn');
  const s = go(front(heart(blank({ turn: 27 }), all(0), all(0)), 1), { type: 'freeze', choice: 'sacrifice' }); assert.equal(s.end, 'dawn'); assert.equal(s.light, 406);
});
test('F21 determinism', () => { const run = () => { let s = R.newNight(7); for (let i = 0; i < 60 && s.phase !== 'over'; i++) { const l = R.legalCommands(s); s = go(s, l[(i * 7) % l.length]); } return JSON.stringify(s); }; assert.equal(run(), run()); });
/** odds of a miss and the Radiance range, as §10 defines them (the build does this inside preview) */
const C = (n, k) => { if (k > n) return 0; let r = 1; for (let i = 0; i < k; i++) r = r * (n - i) / (i + 1); return r; };
const odds = (deck, fits, draw) => Math.round(100 * C(deck - fits, draw) / C(deck, draw));
const ROWS = [...new Set([[0, 0, 2], [0, 1, 1], [0, 1, 2], [1, 1, 2], [0, 2, 2], [2, 2, 1]].flatMap(([a, b, c]) => [[a, b, c], [a, c, b], [b, a, c], [b, c, a], [c, a, b], [c, b, a]]).map(String))].map((r) => r.split(',').map(Number));
test('F18 odds', () => { assert.deepEqual([odds(8, 5, 4), odds(8, 2, 3), odds(8, 1, 1), odds(8, 0, 2)], [0, 36, 88, 100]); });
test('F19 range', () => {
  assert.equal(ROWS.length, 21); const s = heart(blank(), [0, 0, 0, N, N, N], [0, N, N, N, N, N]);
  const range = (known) => { const v = ROWS.filter((r) => known.every(([e, a]) => r[e] === a)).map((r) => { const t = structuredClone(MID); t[0] = r; return R.bestSeal(s, t).radiance; }); return [Math.min(...v), Math.max(...v)]; };
  assert.deepEqual(range([]), [64, 80]); assert.deepEqual(range([[1, 0], [2, 0]]), [80, 80]);
});
test('F1 geometry', () => { assert.deepEqual(H, [3, 11, 10, 12, 20, 19]); for (const [a, b, ok] of [[0, 2, 0], [1, 3, 0], [0, 1, 1], [3, 0, 1], [2, 4, 1], [4, 1, 1]]) assert.equal(can(blank({ zone: a, machine: 5, warmth: 9 }), { type: 'move', to: b }), !!ok); });
