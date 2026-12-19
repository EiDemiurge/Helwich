// The rules in src/sim/rules.js replay the spec v7 traces exactly like the frozen round 12 copy
// (conformance/demo-rules-round12.mjs): 806 nights through conformance/replay.mjs, with test/sim-adapter.mjs.
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), WANT = 'ok: 806 nights, 41870 commands, every state equal';
let out;
try { out = execFileSync(process.execPath, ['conformance/replay.mjs', 'test/sim-adapter.mjs'], { cwd: ROOT, encoding: 'utf8' }).trim(); } catch (e) { out = String(e.stdout || e.message).trim(); }
const ok = out.split('\n').pop() === WANT;
console.log(`rules: ${ok ? WANT : 'NOT EQUAL\n' + out.split('\n').slice(0, 12).join('\n')}`);
process.exit(ok ? 0 : 1);
