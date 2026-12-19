// The rules in src/sim/rules.js replay the recorded nights state for state, through test/conformance/replay.mjs and
// its adapter: the 806 spec v7 nights (II off, four Sleepers) and the round 12 bench nights (v8).
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RUNS = [
  [['test/conformance/adapter.mjs'], 'ok: 806 nights, 41870 commands, every state equal'],
  [['test/conformance/adapter.mjs', 'test/conformance/traces-r12.json'], 'ok: 406 nights (v8, rules r12), 24921 commands, every state equal'],
];
let bad = 0;
for (const [args, want] of RUNS) {
  let out;
  try { out = execFileSync(process.execPath, ['test/conformance/replay.mjs', ...args], { cwd: ROOT, encoding: 'utf8' }).trim(); } catch (e) { out = String(e.stdout || e.message).trim(); }
  const ok = out.split('\n').pop() === want;
  if (!ok) bad++;
  console.log(`rules: ${ok ? want : 'NOT EQUAL\n' + out.split('\n').slice(0, 12).join('\n')}`);
}
process.exit(bad ? 1 : 0);
