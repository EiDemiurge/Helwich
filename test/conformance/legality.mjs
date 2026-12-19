// @ts-check
/* Legality: Sim.blocked lets exactly the commands of Sim.legal through, and nothing crashes. Walks the recorded nights
   (v7 and every v8 traces file given or found) and at every state tries the legal list plus wrong commands: values out of
   range, wrong types, a pick out of turn, Purges of colours that make no seal, the wrong Freeze choice, no stone.
   A blocked command must get a reason (preview: {why}, apply: ILLEGAL_COMMAND); a legal one must preview and apply.
   node legality.mjs [traces...] */
import { readFileSync, existsSync } from 'node:fs';
import * as A from './adapter.mjs';
const { Sim } = A;
const here = (f) => new URL(f, import.meta.url);
const files = process.argv.slice(2).length ? process.argv.slice(2) : ['traces.json', 'traces-r12.json', 'traces-0.9a.json'].map((f) => here(f)).filter((u) => existsSync(u));
const key = (c) => JSON.stringify(c && typeof c === 'object' ? Object.keys(c).sort().map((k) => [k, c[k]]) : c);
const WRONG = [null, 7, {}, { type: 'dance' }, { type: 'move' }, { type: 'move', to: 5 }, { type: 'move', to: -1 }, { type: 'move', to: 1.5 }, { type: 'move', to: '1' },
  { type: 'rotate' }, { type: 'rotate', dir: 2 }, { type: 'rotate', dir: 0 }, { type: 'purge' }, { type: 'purge', cols: [] }, { type: 'purge', cols: [0, 1, 2] },
  { type: 'purge', cols: [0] }, { type: 'purge', cols: [1] }, { type: 'purge', cols: [2] }, { type: 'purge', cols: [0, 1] }, { type: 'purge', cols: '0' }, { type: 'purge', cols: [7] },
  { type: 'cycle' }, { type: 'cycle', rot: 6 }, { type: 'cycle', rot: -1 }, { type: 'burn', rot: 6 }, { type: 'burn' }, { type: 'pick' }, { type: 'pick', i: -1 }, { type: 'pick', i: 0 }, { type: 'pick', i: 1 },
  { type: 'pick', i: 3 }, { type: 'pick', i: 9 }, { type: 'freeze' }, { type: 'freeze', choice: 'sacrifice' }, { type: 'freeze', choice: 'keep' }, { type: 'freeze', choice: 'empty' }, { type: 'freeze', choice: 'x' }];
let states = 0, tried = 0, bad = 0;
const fail = (m) => { if (bad++ < 8) console.log('FAIL', m); };
function probe(s, where) {
  states++;
  const L = Sim.legal(s), keys = new Set(L.map(key));
  for (const c of [...L, ...WRONG]) {
    tried++;
    let why;
    try { why = Sim.blocked(s, c); } catch (e) { fail(`${where} blocked(${JSON.stringify(c)}) threw ${e.message}`); continue; }
    if (!why !== keys.has(key(c))) { fail(`${where} ${JSON.stringify(c)}: blocked says ${JSON.stringify(why)}, legal ${keys.has(key(c))}`); continue; }
    try { const p = Sim.preview(s, c); if (why && !p.why) fail(`${where} preview of blocked ${JSON.stringify(c)} has no why`); } catch (e) { fail(`${where} preview(${JSON.stringify(c)}) threw ${e.message}`); }
    try { Sim.apply(s, c); if (why) fail(`${where} apply of blocked ${JSON.stringify(c)} passed`); } catch (e) { if (!why || !/^ILLEGAL_COMMAND/.test(e.message)) fail(`${where} apply(${JSON.stringify(c)}) threw ${e.message}`); }
  }
  // no stone in front: cycle and burn are blocked, not a crash
  if (s.phase === 'play' && s.front) { const q = Sim.clone(s); q.draw.push(q.front); q.front = null; for (const c of [{ type: 'cycle', rot: 0 }, { type: 'burn', rot: 0 }]) if (!Sim.blocked(q, c)) fail(`${where} ${c.type} without a stone passes`); }
}
for (const f of files) {
  const T = JSON.parse(readFileSync(f, 'utf8')), V8 = T.version >= 8;
  const begin = (t) => (V8 ? A.fromStart(t.start, T.rules) : A.newNight(t.seed));
  for (const t of T.full) { let s = begin(t); probe(s, `${t.seed} start`); for (const [i, x] of t.steps.entries()) { s = A.applyCommand(s, x.cmd).state; probe(s, `${t.seed}:${i}`); } }
  for (const t of T.digest.slice(0, 60)) { let s = begin(t); for (const [i, [cmd]] of t.steps.entries()) { if (i % 3 === 0) probe(s, `${t.seed}:${i}`); s = A.applyCommand(s, cmd).state; } }
}
console.log(bad ? `legality: ${bad} failures in ${tried} commands` : `legality: ok, ${states} states, ${tried} commands, blocked = legal, nothing crashed`);
process.exit(bad ? 1 : 0);
