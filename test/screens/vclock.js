// virtual time for screenshots: timers, frames, performance.now and Date only move when the test calls __advance(ms)
(() => {
  const T0 = 1797710400000, mc = new MessageChannel(), RealDate = Date, timers = new Map(), frames = new Map();
  let now = 0, seq = 0, rid = 0, frameTimer = 0;
  const add = (cb, ms, args, every) => { const id = ++seq, d = Math.max(0, +ms || 0); timers.set(id, { at: now + d, cb, args, every: every ? Math.max(1, d) : 0, seq: id }); return id; };
  window.setTimeout = (cb, ms, ...a) => add(cb, ms, a, false);
  window.setInterval = (cb, ms, ...a) => add(cb, ms, a, true);
  window.clearTimeout = window.clearInterval = (id) => { timers.delete(id); };
  const tick = () => { frameTimer = 0; const l = [...frames.values()]; frames.clear(); for (const cb of l) cb(now); };
  window.requestAnimationFrame = (cb) => { const id = ++rid; frames.set(id, cb); if (!frameTimer) frameTimer = add(tick, 16 - (now % 16), [], false); return id; };
  window.cancelAnimationFrame = (id) => { frames.delete(id); };
  performance.now = () => now;
  window.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(T0 + now); } static now() { return T0 + now; } };
  const flush = () => new Promise((r) => { mc.port1.onmessage = () => r(); mc.port2.postMessage(0); });
  window.__advance = async (ms) => {
    const end = now + ms;
    for (;;) {
      let t = null; for (const x of timers.values()) if (x.at <= end && (!t || x.at < t.at || (x.at === t.at && x.seq < t.seq))) t = x;
      if (!t) break;
      now = t.at; if (t.every) { t.at += t.every; t.seq = ++seq; } else timers.delete(t.seq);
      try { typeof t.cb === 'function' ? t.cb(...t.args) : (0, eval)(t.cb); } catch (e) { setTimeout(() => { throw e; }); }
      await flush();
    }
    now = end; await flush();
  };
})();
