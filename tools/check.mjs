// Every rules gate, one line on success, the failing gates' output otherwise. `npm run check` (also part of `npm test`).
//   v7 traces on reference.mjs and on rules.js (II off, four Sleepers) · r12 and 0.9a traces on rules.js · fixtures ·
//   legality (blocked = legal, no crash) · edge cases (Freeze preview = outcome) · Corona preview = outcome ·
//   campaign (every level is won by its recorded line, on its chapter's terms) ·
//   with the bench built (gcc on PATH or WinLibs at C:/tools/winlibs/mingw64/bin, else skipped with a note):
//   seeds (C dusk = Sim.newNight, 200 nights a set) and bench rec= replay files of each set replayed.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), C = path.join(ROOT, 'test/conformance'), B = path.join(ROOT, 'bench');
const t0 = Date.now(), notes = [];
const run = (name, cmd, args, cwd, want) => new Promise((res) => {
  const p = spawn(cmd, args, { cwd }); let out = '';
  p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d));
  p.on('error', (e) => res({ name, ok: false, out: String(e) }));
  p.on('close', (code) => res({ name, ok: code === 0 && (!want || out.trim().split('\n').pop().startsWith(want)), out: out.trim() }));
});
const node = (name, args, want) => run(name, process.execPath, args, C, want);

// the bench binaries: build them when a compiler is there
const WL = 'C:/tools/winlibs/mingw64/bin', env = { ...process.env, PATH: (fs.existsSync(WL) ? WL + path.delimiter : '') + process.env.PATH };
const gcc = spawnSync('gcc', ['--version'], { env }).status === 0;
let bench = false;
if (gcc) {
  const mk = (out, src, o) => new Promise((res) => spawn('gcc', [o, '-march=native', '-ffast-math', '-o', out, src, '-lm'], { cwd: B, env }).on('close', (c) => res(c === 0)));
  const built = await Promise.all([mk('trace', 'trace.c', '-O2'), mk('bench', 'bench.c', '-O3')]);
  bench = built.every(Boolean); if (!bench) notes.push('bench did not build');
} else notes.push('no gcc: seeds and rec= files skipped');

const gates = [
  node('v7 reference', ['replay.mjs'], 'ok: 806 nights'),
  node('v7 rules.js', ['replay.mjs', 'adapter.mjs'], 'ok: 806 nights'),
  node('r12 rules.js', ['replay.mjs', 'adapter.mjs', 'traces-r12.json'], 'ok: 406 nights'),
  node('0.9a rules.js', ['replay.mjs', 'adapter.mjs', 'traces-0.9a.json'], 'ok: 406 nights'),
  node('fixtures', ['--test', '--test-reporter=dot', 'fixtures.test.mjs']),
  node('legality', ['legality.mjs'], 'legality: ok'),
  node('edge cases', ['edge-cases.mjs'], 'edge-cases: ok'),
  node('corona', ['corona-test.mjs'], 'corona: ok'),
  node('campaign', ['../campaign/levels.mjs'], 'campaign: ok'),
];
if (bench) {
  gates.push(node('seeds', ['seeds.mjs'], 'seeds: ok'));
  const dir = path.join(ROOT, 'test-output/nights');
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const exe = path.join(B, fs.existsSync(path.join(B, 'bench.exe')) ? 'bench.exe' : 'bench');
  gates.push((async () => {
    for (const r of ['r12', '0.9a']) {
      const x = await run('rec ' + r, exe, [`rules=${r}`, 'n=6', 'bots=6', 'vbar=850', 's0=500', `rec=${path.join(dir, r)}`, 'top=1', 'low=1'], B);
      if (!x.ok) return { ...x, name: 'rec= files' };
    }
    return { ...(await node('rec= files', ['replay-file.mjs', path.join(dir, 'r12'), path.join(dir, '0.9a')], 'ok: 8 files')), name: 'rec= files' };
  })());
}
const res = await Promise.all(gates), bad = res.filter((r) => !r.ok), s = ((Date.now() - t0) / 1000).toFixed(0);
if (!bad.length) console.log(`check: GREEN, ${res.length} gates (${res.map((r) => r.name).join(', ')}), ${s} s${notes.length ? ' · ' + notes.join('; ') : ''}`);
else {
  console.log(`check: RED, ${bad.length} of ${res.length} gates failed, ${s} s${notes.length ? ' · ' + notes.join('; ') : ''}`);
  for (const r of bad) console.log(`--- ${r.name}\n${r.out.split('\n').slice(-15).join('\n')}`);
}
process.exit(bad.length ? 1 : 0);
