// Part of the page's main script: the build joins these files, in the order of src/index.html, into one classic <script>, so
// their top-level names are shared globals (S, V, act, busy, …). Keep that order when moving code between them.
/* ============ SOUND ============ all of it is synthesised here, in D minor: the score and the effects share the key.
   Snd.play(name, delay, x)  one effect, `delay` seconds from now; the names are the keys of FX
   Snd.mood(x)               0 calm … 1 dread, or 'won' / 'lost' for an ending. Holds until another night loads; mood() follows the night again
   Snd.hear(events, i, r)    the event stream (events.js) tells what happens, as it is drawn
   Snd.levels, Snd.set({…})  { music, sounds, muted }, remembered
   Nothing sounds before the player's first click or key: browsers allow no audio earlier. Without AudioContext the game stays silent. */
const Snd = (() => {
  const VOICES = 10,
    AHEAD = 1,
    KEEP = 'helwich-sound';
  const clamp = (x) => Math.max(0, Math.min(1, x)),
    hz = (midi) => 440 * 2 ** ((midi - 69) / 12),
    any = (a, b) => a + Math.random() * (b - a);
  const levels = { music: 0.6, sounds: 0.8, muted: false };
  try {
    Object.assign(levels, JSON.parse(localStorage.getItem(KEEP) || '{}'));
  } catch {}

  /* ---- the desk: music and sounds, each with a send to one reverb, into a soft limiter ---- */
  let ctx = null,
    master,
    music,
    sounds,
    hiss,
    sleep = 0;
  const awake = () => ctx && !levels.muted && !document.hidden;
  function build() {
    ctx = new AudioContext();
    const n = ctx.sampleRate,
      noise = (secs, ch, draw) => {
        const b = ctx.createBuffer(ch, secs * n, n);
        for (let c = 0; c < ch; c++) draw(b.getChannelData(c));
        return b;
      };
    hiss = noise(2, 1, (d) => d.forEach((_, i) => (d[i] = any(-1, 1))));
    // a stone vault: 3.5 s, its highs die first
    const vault = noise(3.5, 2, (d) => {
      let low = 0;
      d.forEach((_, i) => {
        const t = i / n;
        low += (any(-1, 1) - low) * (0.08 + 0.6 * Math.exp(-2.5 * t));
        d[i] = low * Math.exp(-2 * t) * Math.min(1, t / 0.012);
      });
    });
    const limit = new WaveShaperNode(ctx, {
      // straight up to 0.6, then it bends: never past 0.9
      curve: Float32Array.from({ length: 2049 }, (_, i) => {
        const x = i / 1024 - 1,
          a = Math.abs(x);
        return Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.35 * Math.tanh((a - 0.6) / 0.35));
      }),
    });
    master = new GainNode(ctx, { gain: 0 });
    master.connect(limit).connect(ctx.destination);
    const room = new ConvolverNode(ctx, { buffer: vault });
    room.connect(master);
    const bus = (send) => {
      const g = new GainNode(ctx, { gain: 0 });
      g.connect(master);
      g.connect(new GainNode(ctx, { gain: send })).connect(room);
      return g;
    };
    music = bus(0.5);
    sounds = bus(0.25);
    mix();
    cue();
    setInterval(compose, 250);
  }
  const glide = (param, v, secs) => param.setTargetAtTime(v, ctx.currentTime, secs / 3);
  const mix = () => {
    glide(music.gain, levels.music ** 2, 0.1);
    glide(sounds.gain, levels.sounds ** 2, 0.1);
  };
  /** runs the clock only while somebody can hear it */
  function settle() {
    if (!ctx) return;
    clearTimeout(sleep);
    glide(master.gain, awake() ? 1 : 0, 0.05);
    if (awake()) ctx.resume();
    else sleep = setTimeout(() => ctx.suspend(), 150);
  }
  function set(o) {
    Object.assign(levels, o);
    try {
      localStorage.setItem(KEEP, JSON.stringify(levels));
    } catch {}
    if (ctx) mix();
    settle();
  }

  /* ---- voices: an output and the sources that feed it. An effect is one voice, the score another ---- */
  const voices = new Set();
  const voice = (out) => {
    const v = { out: new GainNode(ctx), src: new Set() };
    v.out.connect(out);
    return v;
  };
  function hush(v, secs) {
    glide(v.out.gain, 0, secs);
    for (const s of v.src) s.stop(ctx.currentTime + secs * 1.5);
  }
  /** source → [filter] → envelope → [pan] → voice. a attack, h hold, d decay to silence, g gain; cut a low-pass */
  function sound(v, src, t, { a = 0.004, h = 0, d = 0.4, g = 0.2, cut, pan, filter }) {
    const env = new GainNode(ctx, { gain: 0 }),
      end = t + a + h + d,
      f = filter ?? (cut && new BiquadFilterNode(ctx, { frequency: cut, Q: 0.4 }));
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(g, t + a);
    env.gain.setValueAtTime(g, t + a + h);
    env.gain.exponentialRampToValueAtTime(g / 1000, end);
    (f ? src.connect(f) : src).connect(env);
    (pan ? env.connect(new StereoPannerNode(ctx, { pan })) : env).connect(v.out);
    src.start(t, ...(src.buffer ? [any(0, 1.9)] : []));
    src.stop(end + 0.01);
    v.src.add(src);
    src.onended = () => {
      env.disconnect();
      v.src.delete(src);
      if (v.src.size || v === song) return;
      voices.delete(v);
      v.out.disconnect();
    };
  }
  /** a tone at a midi pitch, gliding to `to`; det in cents, vib a slow vibrato's depth in cents */
  function tone(v, t, midi, o = {}) {
    const osc = new OscillatorNode(ctx, { type: o.type ?? 'sine', frequency: hz(midi), detune: o.det ?? 0 });
    if (o.to) {
      osc.frequency.setValueAtTime(hz(midi), t);
      osc.frequency.exponentialRampToValueAtTime(hz(o.to), t + (o.a ?? 0) + (o.h ?? 0) + (o.d ?? 0.4) * 0.6);
    }
    if (o.vib) {
      const w = new OscillatorNode(ctx, { frequency: any(4.6, 5.4) }),
        depth = new GainNode(ctx, { gain: 0 });
      depth.gain.setValueAtTime(0, t);
      depth.gain.linearRampToValueAtTime(o.vib, t + 1.2);
      w.connect(depth).connect(osc.detune);
      w.start(t);
      w.stop(t + (o.a ?? 0) + (o.h ?? 0) + (o.d ?? 0.4) + 0.01);
    }
    sound(v, osc, t, o);
  }
  /** noise through a filter at f Hz, sliding to `to` */
  function air(v, t, f, o = {}) {
    const filter = new BiquadFilterNode(ctx, { type: o.type ?? 'bandpass', frequency: f, Q: o.q ?? 1 });
    if (o.to) {
      filter.frequency.setValueAtTime(f, t);
      filter.frequency.exponentialRampToValueAtTime(o.to, t + (o.a ?? 0) + (o.h ?? 0) + (o.d ?? 0.4) * 0.6);
    }
    sound(v, new AudioBufferSourceNode(ctx, { buffer: hiss, loop: true }), t, { ...o, filter });
  }
  /** struck things: partials as [ratio in semitones, gain, decay], the higher the shorter */
  const struck = (parts) => (v, t, midi, g = 0.2, o = {}) =>
    parts.forEach(([up, k, d]) => tone(v, t, midi + up, { ...o, g: g * k, d }));
  const box = struck([[0, 1, 1.9], [12.04, 0.3, 0.9], [24.1, 0.16, 0.35], [31.8, 0.07, 0.08]]),
    glass = struck([[0, 1, 2.8], [17.6, 0.35, 1.3], [29.2, 0.12, 0.5]]),
    metal = struck([[0, 0.7, 0.5], [17.6, 0.6, 0.35], [29.2, 0.45, 0.22], [37.7, 0.25, 0.1]]),
    bell = struck([[-12, 0.5, 4], [0, 1, 3], [3, 0.45, 2.2], [7, 0.3, 1.6], [12, 0.5, 1.4], [19.6, 0.2, 0.7]]);

  /* ---- the effects ---- */
  const run3 = (v, t, notes, step, play, g) => notes.forEach((m, i) => play(v, t + i * step, m, g));
  const FX = {
    click(v, t) {
      air(v, t, 1900, { d: 0.03, g: 0.5, q: 2 });
      tone(v, t, 81, { d: 0.05, g: 0.12 });
    },
    // clay: she lifts off, and lands
    move(v, t) {
      air(v, t, 420, { a: 0.03, d: 0.16, g: 0.3 });
      tone(v, t + 0.4, 45, { to: 33, d: 0.26, g: 0.55 });
      tone(v, t + 0.4, 57, { to: 45, d: 0.14, g: 0.35, type: 'triangle' });
      air(v, t + 0.4, 700, { type: 'lowpass', d: 0.16, g: 0.5 });
    },
    // a ring on its cogs
    rotate(v, t) {
      air(v, t, 170, { type: 'lowpass', a: 0.08, h: 0.22, d: 0.2, g: 0.6 });
      for (let i = 0; i < 5; i++) air(v, t + 0.03 + i * 0.085, 1500 + 130 * i, { d: 0.035, g: 1.2, q: 5 });
      tone(v, t + 0.46, 50, { to: 43, d: 0.18, g: 0.35, type: 'triangle' });
    },
    lock(v, t) {
      metal(v, t, 74, 0.22);
      metal(v, t + 0.07, 69, 0.18);
    },
    open(v, t) {
      air(v, t, 300, { to: 2600, a: 0.1, h: 0.1, d: 0.5, g: 0.22, q: 1.5 });
      run3(v, t, [50, 57, 62, 65, 69], 0.07, (v, t, m) => tone(v, t, m, { type: 'triangle', a: 0.03, d: 1.1, g: 0.13 }));
    },
    // the essence is poured: x its colour
    spill(v, t, x = 0) {
      const m = [62, 65, 69][x];
      air(v, t, 1300, { to: 380, a: 0.02, d: 0.42, g: 0.35, q: 0.8 });
      for (let i = 0; i < 5; i++) {
        const b = m + [0, 12, 7, 12, 0][i];
        tone(v, t + 0.04 + i * 0.065 + any(0, 0.02), b, { to: b + 5, d: 0.12, g: 0.25 });
      }
    },
    burn(v, t) {
      air(v, t, 260, { to: 900, type: 'lowpass', a: 0.15, h: 0.4, d: 0.6, g: 0.5 });
      tone(v, t, 38, { a: 0.2, h: 0.3, d: 0.6, g: 0.25, type: 'triangle' });
      for (let i = 0; i < 12; i++)
        air(v, t + any(0.05, 0.9), any(2200, 4200), { d: 0.03, g: any(0.15, 0.4), q: 3, pan: any(-0.5, 0.5) });
    },
    push(v, t) {
      air(v, t, 620, { to: 340, a: 0.05, d: 0.26, g: 0.7 });
      tone(v, t + 0.2, 43, { to: 36, d: 0.2, g: 0.4 });
      box(v, t + 0.26, 62, 0.14);
    },
    freeze(v, t) {
      tone(v, t, 50, { to: 26, a: 0.02, d: 1.3, g: 0.4 });
      air(v, t, 5200, { type: 'highpass', a: 0.45, d: 0.9, g: 0.05 });
      run3(v, t + 0.12, [98, 93, 89, 86, 81, 86], 0.09, glass, 0.07);
      for (let i = 0; i < 4; i++) air(v, t + 0.5 + any(0, 0.35), any(2500, 5000), { d: 0.04, g: 0.35, q: 4 });
    },
    purge(v, t) {
      air(v, t, 200, { to: 2200, type: 'lowpass', a: 0.12, h: 0.15, d: 0.8, g: 0.5 });
      tone(v, t, 45, { to: 26, d: 0.8, g: 0.5 });
      for (const m of [50, 57, 62, 65]) tone(v, t + 0.05, m, { type: 'sawtooth', a: 0.05, d: 0.9, g: 0.08, cut: 1100 });
    },
    // glass breaks into its chord: x hexes
    match(v, t, x = 3) {
      air(v, t, 3800, { type: 'highpass', d: 0.2, g: 0.12 });
      tone(v, t, 50, { d: 0.5, g: 0.28, type: 'triangle' });
      run3(v, t + 0.04, [69, 74, 77, 81, 86, 89].slice(0, Math.max(3, x)), 0.06, box, 0.12);
    },
    gold: (v, t) => run3(v, t, [74, 81, 86], 0.08, bell, 0.1),
    // a metal drops on its hex: x lead, iron, copper, gold
    metal(v, t, x = 0) {
      metal(v, t, [57, 62, 69, 74][x], 0.26);
      tone(v, t, 43, { to: 36, d: 0.12, g: 0.25 });
    },
    // a daimon tears a metal out
    tear(v, t) {
      air(v, t, 2400, { to: 500, d: 0.34, g: 0.45, q: 2.5 });
      for (const m of [69, 70]) tone(v, t, m, { to: m - 19, d: 0.45, g: 0.13, type: 'sawtooth', cut: 1800 });
      metal(v, t + 0.12, 63, 0.2);
    },
    guard(v, t) {
      metal(v, t, 57, 0.25);
      tone(v, t, 45, { to: 38, d: 0.25, g: 0.4 });
    },
    // a Sleeper hops: x its colour
    hop: (v, t, x = 0) => tone(v, t, [62, 65, 69][x], { type: 'triangle', to: [62, 65, 69][x] - 2, d: 0.2, g: 0.24 }),
    clash: (v, t) => air(v, t, 2600, { to: 1200, a: 0.01, d: 0.4, g: 0.4 }),
    // a Sleeper tears open: the breath, the growl, the blow
    wake(v, t) {
      air(v, t, 240, { to: 900, a: 0.6, d: 0.9, g: 0.35, q: 1.4 });
      for (const m of [38, 39, 45]) tone(v, t + 0.1, m, { type: 'sawtooth', a: 0.5, h: 0.3, d: 1, g: 0.13, cut: 700 });
      tone(v, t + 0.65, 45, { to: 26, d: 0.9, g: 0.5 });
      for (const m of [74, 75]) tone(v, t + 0.65, m, { to: m - 12, d: 0.8, g: 0.05, type: 'sawtooth', cut: 2200 });
    },
    glow: (v, t) => run3(v, t, [77, 81, 86], 0.09, glass, 0.08),
    // light runs up the ribbon: x how far, 0 to 1
    radiance(v, t, x = 0.5) {
      for (const m of [50, 57, 62, 69]) tone(v, t, m, { type: 'triangle', a: 0.35, h: 0.4, d: 1.4, g: 0.12 });
      air(v, t, 1200, { to: 6000, a: 0.4, d: 1.2, g: 0.07 });
      run3(v, t + 0.3, [62, 65, 69, 74, 77, 81, 86, 89, 93].slice(0, 4 + Math.round(5 * clamp(x))), 0.1, glass, 0.12);
    },
    tier: (v, t) => run3(v, t, [74, 81], 0.12, bell, 0.13),
    boil(v, t) {
      air(v, t, 260, { type: 'lowpass', a: 0.1, h: 0.3, d: 0.4, g: 0.35 });
      for (let i = 0; i < 9; i++) {
        const m = any(55, 70);
        tone(v, t + i * 0.07 + any(0, 0.05), m, { to: m + 7, d: 0.1, g: 0.3, pan: any(-0.4, 0.4) });
      }
    },
    pick(v, t) {
      glass(v, t, 81, 0.13);
      glass(v, t + 0.06, 86, 0.09);
    },
    miss(v, t) {
      air(v, t, 2400, { to: 400, a: 0.03, d: 0.7, g: 0.2 });
      run3(v, t, [69, 65, 62, 57], 0.12, (v, t, m) => tone(v, t, m, { to: m - 1, type: 'triangle', d: 0.4, g: 0.2 }));
    },
    // the quill, and what it found
    reveal(v, t) {
      for (let i = 0; i < 3; i++) air(v, t + i * 0.07, 3400 + 400 * i, { a: 0.01, d: 0.06, g: 0.16, q: 2 });
      glass(v, t + 0.2, 77, 0.09);
    },
    kindle(v, t) {
      air(v, t, 280, { to: 1800, type: 'lowpass', a: 0.12, d: 0.5, g: 0.7 });
      tone(v, t, 50, { to: 57, a: 0.05, d: 0.5, g: 0.2, type: 'triangle' });
    },
    keep(v, t) {
      glass(v, t, 74, 0.13);
      glass(v, t + 0.14, 69, 0.13);
    },
    // cold enough to freeze
    cold: (v, t) => [81, 88].forEach((m) => tone(v, t, m, { a: 0.3, h: 0.1, d: 1.3, g: 0.08 })),
    // the Machine is out of heat, or this turn would stop the Crucible
    warn(v, t) {
      for (const s of [0, 0.32]) for (const m of [50, 62, 63]) tone(v, t + s, m, { type: 'triangle', a: 0.01, d: 0.5, g: 0.18 });
    },
    toll: (v, t) => bell(v, t, 50, 0.26),
    win(v, t) {
      for (const m of [57, 61, 64]) tone(v, t, m, { type: 'triangle', a: 0.04, h: 0.2, d: 0.6, g: 0.11 });
      for (const m of [38, 50, 57, 62, 66]) tone(v, t + 0.6, m, { type: 'triangle', a: 0.05, h: 0.8, d: 2, g: 0.11 });
      run3(v, t + 0.6, [74, 78, 81, 86], 0.13, bell, 0.09);
    },
    loss(v, t) {
      run3(v, t, [62, 60, 58, 57], 0.32, (v, t, m) => tone(v, t, m, { type: 'triangle', a: 0.03, h: 0.1, d: 0.9, g: 0.26 }));
      bell(v, t + 1.28, 38, 0.32);
    },
    levelwin(v, t) {
      for (const m of [50, 57, 62, 66]) tone(v, t, m, { type: 'triangle', a: 0.02, h: 0.4, d: 1.6, g: 0.11 });
      run3(v, t, [69, 74, 78, 81, 86], 0.11, box, 0.13);
      bell(v, t + 0.55, 74, 0.12);
    },
    // a lock gives, and light comes through; no third, so it fits the minor and the major
    unlock(v, t) {
      for (const s of [0, 0.09]) air(v, t + s, 1700, { d: 0.04, g: 0.5, q: 4 });
      metal(v, t + 0.16, 57, 0.2);
      run3(v, t + 0.28, [69, 74, 81, 86], 0.09, glass, 0.12);
    },
  };
  /** the sounds that end a night turn the music with them */
  const ENDING = { win: 'won', levelwin: 'won', loss: 'lost' };
  let last = 0;
  function play(name, delay = 0, x) {
    const make = FX[name];
    if (!make) throw new Error('no sound ' + name);
    if (ENDING[name]) mood(ENDING[name]);
    if (!awake() || FAST) return;
    // reduced motion draws a turn's events all at once: then they sound one after the other
    last = RM ? Math.max(ctx.currentTime, last + 0.15) : ctx.currentTime + delay;
    if (voices.size >= VOICES) {
      const [old] = voices;
      voices.delete(old);
      hush(old, 0.05);
    }
    const v = voice(sounds);
    voices.add(v);
    make(v, last + 0.01, x);
  }

  /* ---- what the events sound like; delays follow the drawings in events.js ---- */
  const HEAR = {
    MOVED: () => play('move', 0.1),
    ROTATED(e) {
      play('rotate');
      if (e.locked.length) play('lock', 0.5);
    },
    OPENED: () => play('open'),
    PURGED: () => play('purge', 0.4),
    GLOW: () => play('glow', 0.3),
    SPILLED: (e) => play('spill', 0.15, e.cols[0]),
    DISSOLVED: (e) => play('match', 0.4, e.cells.length),
    GOLD: () => play('gold', 0.2),
    GILDED: () => play('gold', 0.2),
    VEINED: (e) => e.drops.forEach((d, i) => play('metal', 0.3 + 0.22 * i, d.metal)),
    BURNED(e) {
      play('burn', 0.13);
      const l = e.laid.find((l) => l.metal >= 0);
      if (l) play('metal', 1.25, l.metal);
    },
    REVEALED: () => play('reveal'),
    PASSED: () => play('push'),
    PUSHED: () => play('push'),
    BOILED: () => play('boil'),
    MISSED: () => play('miss'),
    PICKED: () => play('pick'),
    FROZE: (e) => e.choice === 'empty' && play('freeze'),
    KEPT: () => play('keep'),
    WOKE: () => play('wake'),
    HEAT(e) {
      if (e.by === 'kindle') play('kindle');
      if (e.from > 0 && e.to <= 0) play('warn', 0.2);
    },
    DRIFTED: (e) => e.from > 0 && e.to <= 0 && play('cold', 0.2),
    LIGHT(e) {
      play('radiance', 0, (e.to - e.from) / 800);
      if (e.now > e.tiers) play('tier', 1.4);
    },
    // walkers act together, one after the other; a daimon first strikes out
    INSTILLED(e, evs, i, r) {
      const n = evs.slice(i).findIndex((x) => !['INSTILLED', 'HEAT'].includes(x.t) || x.by === 'cold'),
        hops = evs.slice(i, n < 0 ? undefined : i + n).filter((x) => x.t === 'INSTILLED');
      hops.forEach((h, k) => {
        const at = k * (hops.length > 4 ? 0.06 : 0.12) + (r.state.walkers[h.walker].daimon ? 0.35 : 0.1);
        play(h.stripped !== null ? 'tear' : h.guarded ? 'guard' : h.clash ? 'clash' : 'hop', at, h.colour);
      });
    },
    TURN(e, evs, i, r) {
      if (r.state.phase === 'play' && Sim.forecast(r.state).stop) play('warn', 0.3);
      else if (e.turn / dawn(r.state) > 0.9) play('toll', 0.2);
    },
    NIGHT_ENDED: (e) => play(e.met ? 'win' : 'loss'),
  };
  const hear = (evs, i, r) => HEAR[evs[i].t]?.(evs[i], evs, i, r);

  /* ---- the score: a slow waltz in D minor. Four phrases of four chords, two bars each: the theme on a music box, its
     answer over a bowed line, the bow alone, the close. Danger brings the darker chords, a pulse and an ostinato ---- */
  // bass, then the pad's three notes, led by step
  const CHORD = {
      Dm: [38, 57, 62, 65],
      Bb: [34, 58, 62, 65],
      Gm: [43, 58, 62, 67],
      F: [41, 57, 60, 65],
      C: [36, 55, 60, 64],
      A: [33, 57, 61, 64],
      Eb: [39, 58, 63, 67],
      Edim: [40, 58, 64, 67],
      D: [38, 57, 62, 66],
      G: [43, 59, 62, 67],
      Em: [40, 59, 64, 67],
    },
    FORM = {
      calm: ['Dm Bb Gm A', 'Dm F Gm Dm', 'Bb F C Dm', 'Gm Dm A Dm'],
      dread: ['Dm Eb Dm A', 'Dm Gm Edim A', 'Bb Eb Gm A', 'Dm Eb A Dm'],
      won: ['D G A D', 'D Em G D', 'G D Em D', 'G D A D'],
      lost: ['Dm Gm Dm Dm', 'Bb Gm Dm Dm', 'Gm Dm Dm Dm', 'Bb Gm Dm Dm'],
    },
    MINOR = [2, 4, 5, 7, 9, 10, 0],
    MAJOR = [2, 4, 6, 7, 9, 11, 1];
  for (const k in FORM) FORM[k] = FORM[k].map((p) => p.split(' '));
  // [beat of the six, steps from the middle of the register]: a theme says one twice, then another, then rests on a long note
  const MOTIF = [
    [[0, 2], [1, 1], [2, 0], [3, 1], [4.5, -1]],
    [[0, 0], [1.5, 1], [2, 2], [3, 3], [5, 1]],
    [[0, 3], [2, 2], [3, 1], [5, 0]],
    [[0, 0], [1, 2], [3, 1], [4, 3]],
    [[0, 1], [3, 0], [4, -1], [5, 0]],
  ];
  let song = null,
    held = null,
    form = 'calm',
    step = 0,
    next = 0,
    theme = [0, 1];
  const dawn = (s) => s.dawn ?? Sim.K.DAWN;
  /** 0 calm … 1 the Crucible is about to stop */
  function danger() {
    if (S.phase === 'over') return 0;
    const stop = S.phase === 'play' && Sim.forecast(S).stop;
    return stop ? 1 : clamp(Math.max((S.turn / dawn(S) - 0.5) * 1.5, (3 - S.machine) / 6));
  }
  const feel = () => (held?.run === run ? held.x : danger());
  function mood(x) {
    if (typeof x === 'string' && !(x in FORM)) throw new Error('no mood ' + x);
    const same = held?.run === run && held.x === x;
    held = x === undefined ? null : { x, run };
    if (ctx && typeof x === 'string' && !same) cue();
  }
  /** cuts the score short and starts it afresh */
  function cue() {
    if (song) hush(song, 1.2);
    song = voice(music);
    step = 0;
    next = ctx.currentTime + 0.3;
  }
  function compose() {
    if (!awake()) return;
    const x = feel();
    if (typeof x !== 'string' && ['won', 'lost'].includes(form)) {
      form = 'calm';
      cue();
    }
    while (next < ctx.currentTime + AHEAD) {
      form = typeof x === 'string' ? x : x > 0.45 ? 'dread' : 'calm';
      next = chord(Math.max(next, ctx.currentTime), typeof x === 'string' ? 0 : x);
    }
  }
  /** the notes a tune may use over a chord: its own, and those of the scale no semitone away from them */
  function pool(c, lo, hi) {
    const own = c.map((m) => m % 12),
      scale = form === 'won' ? MAJOR : MINOR,
      ok = [...own, ...scale.filter((n) => !own.some((o) => [1, 11].includes((n - o + 12) % 12)))];
    return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter((m) => ok.includes(m % 12));
  }
  /** writes one chord, six beats, from t; returns when the next one starts */
  function chord(t, x) {
    const k = step % 4,
      phrase = (step >> 2) % 4,
      round = step >> 4,
      c = CHORD[FORM[form][phrase][k]],
      beat = 60 / (60 + 14 * x),
      len = 6 * beat,
      close = k === 3,
      lone = form === 'lost',
      v = song;
    if (step++ % 16 === 0) theme = theme.map((i) => (i + 1 + ((Math.random() * 2) | 0)) % MOTIF.length);
    // the bass, with an octave on top for small speakers, and a D that never leaves
    tone(v, t, c[0], { type: 'triangle', a: 0.5, h: len - 1.2, d: 1.8, g: 0.17 });
    tone(v, t, c[0] + 12, { a: 0.8, h: len - 1.6, d: 1.8, g: 0.1 });
    tone(v, t, 50, { a: 1.6, h: len - 2, d: 2.4, g: 0.045, det: 4 });
    // the pad: two bows to a note
    c.slice(1).forEach((m, i) =>
      [-6, 6].forEach((det) =>
        tone(v, t, m, {
          type: 'sawtooth',
          det,
          a: 1.7,
          h: len - 1.9,
          d: 2.6,
          g: 0.042 + 0.03 * x,
          cut: 650 + 900 * x,
          pan: (i - 1) * 0.5 + det / 40,
        }),
      ),
    );
    // the tune. Every third round the theme keeps quiet and only the bells answer
    const quiet = round % 3 === 2 && phrase < 2 && form !== 'won',
      ring = [box, glass][round % 2],
      hi = pool(c, 67, 88),
      mid = hi.findIndex((m) => m >= 74),
      say = (b, i, g) => ring(v, t + b * beat + any(0, 0.025), hi[mid + i], g * any(0.8, 1.1), { pan: any(-0.35, 0.35) });
    if (lone || quiet) {
      if (k % 2 === 0) glass(v, t + beat, hi[mid - (k ? 1 : 0)], 0.07);
    } else if (phrase !== 2) {
      if (close) say(0, hi.findIndex((m) => m >= 74 && m % 12 === c[1 + (phrase > 1 ? 1 : 0)] % 12) - mid, 0.14);
      else for (const [b, i] of MOTIF[theme[k === 2 ? 1 : 0]]) if (phrase < 3 || b % 2 === 0) say(b, i, 0.13);
    }
    // the bow: the answer's under-voice, then alone
    if ((phrase === 1 || phrase === 2) && !quiet) {
      const lo = pool(c, 57, 74),
        root = lo.findIndex((m) => m >= 62);
      (close ? [[0, 6, 0]] : [[0, 3, 1], [3, 3, k % 2 ? 0 : 2]]).forEach(([b, n, i]) =>
        [0, 7].forEach((det) =>
          tone(v, t + b * beat, lo[root + i], {
            type: 'sawtooth',
            det,
            vib: 9,
            a: 0.6,
            h: n * beat - 0.9,
            d: 1.1,
            g: phrase === 2 ? 0.065 : 0.04,
            cut: 1100,
            pan: 0.2,
          }),
        ),
      );
    }
    // the pulse and the ostinato come with the danger
    const pulse = clamp((x - 0.3) / 0.5),
      drive = clamp((x - 0.5) / 0.5);
    for (let b = 0; pulse && b < 6; b += 3)
      for (const [s, g] of [[0, 0.3], [0.38, 0.2]]) {
        tone(v, t + (b + s) * beat, 43, { to: 31, d: 0.35, g: g * pulse });
        tone(v, t + (b + s) * beat, 55, { to: 43, d: 0.12, g: g * 0.3 * pulse, type: 'triangle' });
      }
    for (let b = 0; drive && b < 6; b += 0.5)
      tone(v, t + b * beat, c[[1, 2, 3, 2, 3, 2][(b * 2) % 6]], {
        type: 'sawtooth',
        a: 0.02,
        d: 0.3,
        g: (b % 3 ? 0.08 : 0.12) * drive,
        cut: 900 + 600 * drive,
        pan: -0.25,
      });
    return t + len;
  }

  /* ---- the page ---- */
  function wake() {
    if (!globalThis.AudioContext) return;
    if (!ctx) build();
    settle();
  }
  for (const t of ['pointerdown', 'pointerup', 'keydown']) addEventListener(t, wake, true);
  document.addEventListener('visibilitychange', settle);
  addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() !== 'm' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!e.target.closest?.('select')) set({ muted: !levels.muted });
  });
  // the soft click of the page's buttons. The actions sound by their events, and undo is silent
  addEventListener(
    'click',
    (e) => {
      if (e.target.closest?.('button,select,input') && !e.target.closest('#pgolem,#pfaust')) play('click');
    },
    true,
  );
  return { play, mood, hear, levels, set };
})();
