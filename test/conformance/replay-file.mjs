// @ts-check
/* Checks replay files (bench rec=, fmt 1) step by step: every command legal, every digest equal, the light as recorded.
   node replay-file.mjs FILE_OR_DIR... [module]
   module: default by the file's rules: r12, 0.9a -> ./adapter.mjs (the game's rules), v2 -> ./reference.mjs (rebuilt from the seed). */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { digest, view, view2, same, diff, mismatch } from './digest.mjs';
const args = process.argv.slice(2), mod = args.find((a) => a.endsWith('.mjs') || a.endsWith('.js'));
const files = args.filter((a) => a !== mod).flatMap((a) => (statSync(a).isDirectory() ? readdirSync(a).filter((f) => f.endsWith('.json')).sort().map((f) => join(a, f)) : [a]));
const BY_RULES = { r12: './adapter.mjs', '0.9a': './adapter.mjs', v2: './reference.mjs' };
const mods = {};
const load = async (rules) => (mods[rules] ??= await import(mod ? pathToFileURL(mod).href : BY_RULES[rules] ?? (() => { throw new Error(`no module for rules ${rules}; name one`); })()));
const key = (c) => JSON.stringify(Object.keys(c).sort().map((k) => [k, c[k]]));
let bad = 0, steps = 0;
for (const f of files) {
  const R = JSON.parse(readFileSync(f, 'utf8')), impl = await load(R.rules);
  const no = mismatch(impl, R.rules, R.switches); if (no) { console.log(`FAIL ${f}: ${no}`); bad++; continue; }
  let s = impl.fromStart ? impl.fromStart(R.start, R.rules) : impl.newNight(R.seed), err = null;
  if (!same(view(s), view2(R.start))) err = `start differs\n${diff(view(s), view2(R.start)).join('\n')}`;
  for (const [i, x] of (err ? [] : R.steps.entries())) {
    if (!impl.legalCommands(s).some((c) => key(c) === key(x.cmd))) { err = `step ${i} ${JSON.stringify(x.cmd)} is not legal`; break; }
    const r = impl.applyCommand(s, x.cmd); s = r.state ?? r; steps++;
    if (digest(s) !== x.d) { err = `step ${i} ${JSON.stringify(x.cmd)} digest ${digest(s)}, file ${x.d}`; break; }
  }
  if (!err && s.light !== R.light) err = `light ${s.light}, file ${R.light}`;
  if (!err && s.phase !== 'over' && !s.end) err = `the night isn't over after ${R.steps.length} steps`;
  if (err) { bad++; console.log(`FAIL ${f}: ${err}`); } else console.log(`ok ${f}: ${R.steps.length} steps, light ${R.light}, ${s.end}`);
}
console.log(bad ? `${bad} of ${files.length} files differ` : `ok: ${files.length} files, ${steps} commands, every digest equal`);
process.exit(bad ? 1 : 0);
