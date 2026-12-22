// npm test: the rules gates (tools/check.mjs), the campaign played through, the panel soak and the screenshots, one after the other, one line each (on the built page: run `npm run build` first,
// which `npm test` does). Exit code 1 if any fails.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), t0 = Date.now();
const runs = ['tools/check.mjs', 'test/campaign/play.mjs', 'test/panel/soak.mjs', 'test/screens/screens.mjs'].map((f) => {
  const r = spawnSync(process.execPath, [f], { cwd: ROOT, encoding: 'utf8' });
  process.stdout.write(r.stdout); if (r.status) process.stdout.write(r.stderr);
  return r.status === 0;
});
const n = runs.filter(Boolean).length;
console.log(`${n === runs.length ? 'GREEN' : 'RED'}: ${n}/${runs.length} checks, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
process.exit(n === runs.length ? 0 : 1);
