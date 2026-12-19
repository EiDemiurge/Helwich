// Node port of test/conformance/panel-soak.py: 40 random nights through the real panel of the built page.
//   node test/panel/soak.mjs [page] [--online-ok]      default dist/helwich.html
// Fails on a page error, a console error, a view that differs from the state, a command that never settles (stuck),
// a night that doesn't end in 220 commands, or any request that isn't file:/data:/blob: (the build must work offline;
// --online-ok allows it, for the round 12 original that loads Google fonts). SOAK_SEED seeds Math.random, SOAK_NIGHTS.
// Also counted, not failed (known round 12 issues for the fix step): nowWrong = Faust's "(now N)" not the machine.
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const args = process.argv.slice(2), online = args.includes('--online-ok'), file = args.find((a) => !a.startsWith('--')) ?? 'dist/helwich.html';
const NIGHTS = +(process.env.SOAK_NIGHTS ?? 40), SEED = +(process.env.SOAK_SEED ?? 12), STEP_MS = 20000;
const t0 = Date.now(), browser = await chromium.launch();
const pg = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
const errs = [], net = [];
pg.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
pg.on('console', (m) => m.type() === 'error' && errs.push('console: ' + m.text()));
pg.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) net.push(r.url()); });
// seeded Math.random, so a failing run can be repeated with SOAK_SEED
await pg.addInitScript((s) => { let x = s >>> 0 || 1; Math.random = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }, SEED);
await pg.goto(pathToFileURL(path.resolve(file)).href + '#night', { waitUntil: 'domcontentloaded' });
await pg.waitForTimeout(2000);
const r = await pg.evaluate(async ({ NIGHTS, STEP_MS }) => {
  FAST = true;
  const out = { nights: 0, cmds: 0, nowWrong: 0, nowSeen: 0, sealLeak: 0, freezes: 0, ends: {}, ii: 0, ess: 0, offers1: 0, offers: 0, err: null, twoPurge: 0, unfinished: 0 };
  const rnd = (n) => (Math.random() * n) | 0;
  // a command that never settles is a stuck night
  const step = (p) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('stuck')), STEP_MS))]);
  try {
    for (let k = 0; k < NIGHTS; k++) {
      document.getElementById('nsel').value = 'night'; document.getElementById('nsel').onchange({ target: { value: 'night' } }); await new Promise((r) => setTimeout(r, 5)); out.nights++;
      for (let i = 0; i < 220 && S.phase !== 'over'; i++) {
        if (S.phase === 'pick') { out.offers++; if (S.offers.length === 1) out.offers1++; await step(act({ type: 'pick', i: rnd(S.offers.length) })); out.cmds++; continue; }
        const t = document.getElementById('hh').textContent.match(/\(now ([−\d]+)\)/); if (t && !pv) { out.nowSeen++; if (+t[1].replace('−', '-') !== S.machine) out.nowWrong++; }
        if (S.zone < 4 && Sim.purgeOptions(S, S.zone).length > 1) out.twoPurge++;
        const c = []; for (let z = 0; z < 5; z++) c.push({ type: 'move', to: z }); for (const d of [-1, 1]) c.push({ type: 'rotate', dir: d }); if (S.zone < 4) for (const o of Sim.purgeOptions(S, S.zone)) c.push({ type: 'purge', cols: o.cols }, { type: 'purge', cols: o.cols });
        for (let q = 0; q < 6; q++) c.push({ type: 'cycle', rot: q }); for (let q = 0; q < 2; q++) c.push({ type: 'burn', rot: q }); c.push({ type: 'pass' });
        if (S.zone === 4 && S.warmth <= 0) { const R = Sim.freezeRange(S); if (R) { const b = Sim.bestSeal(S); out.freezes++; if (R.best.seal + R.best.slots !== b.seal + b.slots) out.sealLeak++; c.length = 0; } c.push({ type: 'freeze', choice: R ? 'sacrifice' : 'empty' }); }
        else if (S.warmth <= 0 && S.machine > 0) c.push(...Array(12).fill({ type: 'move', to: 4 }));
        const ok = c.filter((x) => !Sim.blocked(S, x)); const x = ok[rnd(ok.length)];
        if (x.type === 'freeze' && x.choice !== 'empty') { const pr = act(x); for (let w = 0; w < 60; w++) { await new Promise((r) => setTimeout(r, 2)); if (document.getElementById('choice').className === 'on') { document.getElementById('sac').click(); break; } } await step(pr); }
        else await step(act(x));
        out.cmds++;
        if (JSON.stringify(V.e) !== JSON.stringify(S.e) || JSON.stringify(V.m) !== JSON.stringify(S.m)) { out.err = 'view differs after ' + x.type; return out; }
      }
      if (S.phase !== 'over') out.unfinished++;
      out.ends[S.end] = (out.ends[S.end] || 0) + 1; S.e.forEach((e, c) => { if (e >= 0) { out.ess++; if (S.t[c]) out.ii++; } });
    }
  } catch (e) { out.err = 'night ' + out.nights + ': ' + e.message; }
  return out;
}, { NIGHTS, STEP_MS });
await browser.close();
const fails = [...(r.err ? [r.err] : []), ...(r.unfinished ? [r.unfinished + ' nights did not end in 220 commands'] : []), ...errs, ...(online ? [] : net.map((u) => 'network: ' + u))];
console.log(`soak: ${r.nights} nights, ${r.cmds} commands, ends ${JSON.stringify(r.ends)}, ${r.freezes} freezes, seed ${SEED}, ${((Date.now() - t0) / 1000).toFixed(0)} s` + (fails.length ? '\n  ' + fails.slice(0, 8).join('\n  ') : ''));
if (process.env.SOAK_VERBOSE) console.log(JSON.stringify(r));
process.exit(fails.length ? 1 : 0);
