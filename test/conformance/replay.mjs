// @ts-check
/* Replays conformance traces (format v7 or v8) against an implementation of the backend.
   node replay.mjs [module] [traces file]
   module: exports legalCommands, applyCommand and newNight(seed) and/or fromStart(start, rules); default ./reference.mjs.
   traces: default ./traces.json (v7, 806 nights). A v8 night carries its start state: fromStart(start) builds it when the
   module has it, else newNight(seed) must reproduce it. A module may say what it plays: `rules` and `switches`, or `sets`
   (rules set -> switches); a file of other rules or switches is refused. */
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { digest, view, view2, same, diff, mismatch } from './digest.mjs';
const args = process.argv.slice(2), file = args.find((a) => a.endsWith('.json')), mod = args.find((a) => !a.endsWith('.json'));
const impl = await import(mod ? pathToFileURL(mod).href : './reference.mjs');
const step = (s, c) => { const r = impl.applyCommand(s, c); return r.state ?? r; };
const T = JSON.parse(readFileSync(file ?? new URL('./traces.json', import.meta.url), 'utf8'));
const V8 = T.version >= 8;
let steps = 0, bad = 0;
function fail(msg, a, b) { if (bad++ < 5) { console.log('MISMATCH', msg); if (a) console.log(diff(a, b).join('\n')); } }
const why = V8 && mismatch(impl, T.rules, T.switches); if (why) { console.log(why); process.exit(1); }
const begin = (t) => (V8 && impl.fromStart ? impl.fromStart(t.start, T.rules) : impl.newNight(t.seed));

for (const t of T.full) {
  let s = begin(t); const table = V8 ? t.start.table : t.table;
  if (!same(s.table, table)) fail(`seed ${t.seed} table`);
  if (!same(view(s, V8), view2(t.start, V8))) { fail(`seed ${t.seed} start`, view(s, V8), view2(t.start, V8)); continue; }
  for (const [i, x] of t.steps.entries()) {
    const n = impl.legalCommands(s).length; s = step(s, x.cmd); steps++;
    if (n !== x.legal) fail(`seed ${t.seed} step ${i} legal ${n} vs ${x.legal} before ${JSON.stringify(x.cmd)}`);
    if (!same(s.offers ?? [], x.offers)) fail(`seed ${t.seed} step ${i} offers ${s.offers} vs ${x.offers}`);
    if (!same(view(s, V8), view2(x.state, V8))) { fail(`seed ${t.seed} step ${i} ${JSON.stringify(x.cmd)}`, view(s, V8), view2(x.state, V8)); break; }
  }
}
for (const t of T.digest) {
  let s = begin(t);
  if (digest(s, V8) !== t.d0) { fail(`seed ${t.seed} start digest`, V8 ? view(s) : undefined, V8 ? view2(t.start) : undefined); continue; }
  for (const [i, [cmd, legal, d]] of t.steps.entries()) {
    const n = impl.legalCommands(s).length; s = step(s, cmd); steps++;
    if (n !== legal || digest(s, V8) !== d) { fail(`seed ${t.seed} step ${i} ${JSON.stringify(cmd)} legal ${n}/${legal} digest ${digest(s, V8)}/${d}`); break; }
  }
}
console.log(bad ? `${bad} mismatches in ${steps} steps` : `ok: ${T.full.length + T.digest.length} nights${V8 ? ` (v8, rules ${T.rules})` : ''}, ${steps} commands, every state equal`);
process.exit(bad ? 1 : 0);
