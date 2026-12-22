// The late additions, one classic <script> after the tutorial module: old films, the Look-at strip, the practice night,
// the Grimoire and the menu. It runs before the module (modules are deferred) and wraps its names in a block.
{
  const F = document.getElementById('film'),
    vid = F.querySelector('video'),
    NAMES = ['The fifth stone', 'Somebody', 'The late light', 'Very deep'];
  let tm = 0,
    night = false;
  const stop = () => {
    clearTimeout(tm);
    if (F.hidden) return;
    F.classList.add('out');
    tm = setTimeout(() => {
      F.hidden = true;
      vid.pause();
    }, 360);
  };
  const play = (i) => {
    clearTimeout(tm);
    vid.src = `film${i + 1}.mp4`;
    F.classList.remove('out');
    F.hidden = false;
    vid.play().catch(stop);
    tm = setTimeout(stop, 9500);
  };
  vid.onended = vid.onerror = stop;
  F.addEventListener('click', (e) => {
    e.stopPropagation();
    stop();
  });
  const GI = /* @art GI */ null,
    MI = /* @art MI */ null,
    GN = { A: 'Front', B: 'Arm raised', C: 'Three-quarter', D: 'Profile' },
    DN = [
      { '0': 'Dark Lion', '1': 'Feather mane', '2': 'Old king' },
      { '0': 'Drowned Huorn', '1': 'Wood', '2': 'Coral' },
      { '0': 'Vulture', '1': 'Bare skull', '2': 'Plumed' },
    ];
  const row = document.createElement('div');
  row.id = 'r9';
  row.innerHTML =
    `<div role="group" aria-label="Look at"><span>Look at</span><button data-g="B" style="padding:2px 12px 2px 4px;grid-auto-flow:column;gap:8px">${GI.B} Golem</button>${[0, 1, 2].map((e) => `<button data-e="${e}" data-v="${MK[e]}" style="padding:2px 12px 2px 4px;grid-auto-flow:column;gap:8px">${MI['PCY'[e] + MK[e]]} ${DN[e][0]}</button>`).join('')}<button data-ii="1" style="padding:2px 12px 2px 4px;grid-auto-flow:column;gap:8px"><svg viewBox="-42 -40 84 80" width="38" height="38" aria-hidden="true"><path d="${hex(40)}" fill="#0f0913"/><path d="${hex(36)}" fill="url(#g4)"/><use href="#tx1"/></svg> Second essences</button></div>` +
    `<select id="nsel" aria-label="Play a night"><option value="">Play a night…</option><option value="night">A whole night</option>${SCENES.filter(
      (s) => s.name,
    )
      .map((s) => `<option value="${s.id}">${s.name}</option>`)
      .join(
        '',
      )}</select><select id="fsel" aria-label="Old film"><option value="">Old film…</option>${NAMES.map((n, i) => `<option value="${i}">${n}</option>`).join('')}</select>`;
  document.getElementById('strip').appendChild(row);
  fit();
  let showing = 0;
  const show = async (key) => {
    const me = ++showing;
    let D = document.getElementById('dprev');
    D?.remove();
    D = document.createElement('div');
    D.id = 'dprev';
    D.innerHTML =
      '<svg viewBox="-125 -125 250 250" aria-hidden="true"><defs><clipPath id="dpc"><circle r="112"/></clipPath></defs><circle r="122" fill="#05030a"/></svg>';
    document.getElementById('wrap').appendChild(D);
    D.onclick = (e) => {
      e.stopPropagation();
      showing++;
      D.remove();
    };
    const q = el('g', { 'clip-path': 'url(#dpc)' }, D.firstChild),
      me2 = run;
    await rise(G(q), key);
    if (me !== showing || me2 !== run) {
      if (me === showing) D.remove();
      return;
    }
    await wait(500);
    if (me !== showing) return;
    const bg = G(q);
    el('rect', { x: -125, y: -125, width: 250, height: 250, fill: '#2c2138' }, bg);
    const e = 'PCY'.indexOf(key[0]);
    const hx2 = G(bg);
    el('path', { d: hex(44, 0, -48, 42), fill: '#0b0710' }, hx2);
    const gel = el('path', { d: hex(39, 0, -48, 42), fill: `url(#g${(e + 1) % 3})` }, hx2),
      met = sign(hx2, 0, -48, 42, 44, '#120a18', 10);
    const g = mask(bg, e, 34, -26, 118),
      slow = e === 1 ? 1.35 : 1,
      at = (u, k, p) => {
        pose(g, p);
        g.setAttribute(
          'transform',
          `translate(${f1(34 - 82 * u)} ${f1(-26 + 68 * u)}) scale(${(k * 0.59).toFixed(3)})`,
        );
      };
    for (let n = 0; n < 2; n++) {
      at(0, 1, 'rest');
      await wait(450);
      await anim(190 * slow, (t) => at(-0.2 * out(t), 1 + 0.06 * t, 'hit1'));
      await anim(150 * slow, (t) => at(mix(-0.2, 0.62, t * t), mix(1.06, 1.25, t), 'hit2'));
      gel.setAttribute('fill', `url(#g${e})`);
      met.setAttribute('opacity', 0);
      await anim(200 * slow, () => at(0.66, 1.25, 'hit3'));
      await anim(260 * slow, (t) => at(mix(0.66, 0, out(t)), mix(1.25, 1, t), t < 0.5 ? 'hit3' : 'rest'));
      await wait(350);
      if (me !== showing) return;
      gel.setAttribute('fill', `url(#g${(e + 1) % 3})`);
      met.setAttribute('opacity', 1);
    }
    if (me === showing) D.remove();
  };
  document.getElementById('strip').addEventListener(
    'click',
    (e) => {
      if (!e.target.closest('#r9 button')) {
        showing++;
        document.getElementById('dprev')?.remove();
      }
    },
    true,
  );
  const redraw = () => {
    golem.look();
    if (!busy) {
      telegraph();
      pips();
    }
  };
  const showII = async () => {
    const me = ++showing;
    document.getElementById('dprev')?.remove();
    const D = document.createElement('div');
    D.id = 'dprev';
    D.innerHTML =
      '<svg viewBox="-125 -125 250 250" aria-hidden="true"><circle r="122" fill="#05030a"/><circle r="112" fill="#2c2138"/></svg>';
    document.getElementById('wrap').appendChild(D);
    D.onclick = (e) => {
      e.stopPropagation();
      showing++;
      D.remove();
    };
    const at = [
        [0, -50],
        [-46, 30],
        [46, 30],
      ],
      H = at.map(([x, y], e) => {
        const g = el('g', { transform: `translate(${x} ${y}) scale(1.12)` }, D.firstChild);
        el('path', { d: hex(40), fill: '#0b0710' }, g);
        const p = el('path', { d: hex(36.1), fill: `url(#g${e})` }, g),
          u = el('use', { href: '#tx' + e, style: 'display:none' }, g),
          w = el('path', { d: hex(36.1), fill: '#fff6e0', opacity: 0 }, g);
        return { g, p, u, w };
      }),
      on = () => me === showing && D.isConnected,
      set = (i, q) => {
        H[i].p.setAttribute('fill', `url(#g${i + (q ? 3 : 0)})`);
        H[i].u.style.display = q ? '' : 'none';
      };
    for (let n = 0; n < 2 && on(); n++) {
      for (let i = 0; i < 3 && on(); i++) {
        await wait(420);
        await anim(150, (t) => H[i].w.setAttribute('opacity', f1(0.9 * t)));
        set(i, 1);
        await anim(260, (t) => H[i].w.setAttribute('opacity', f1(0.9 * (1 - t))));
      }
      await wait(2600);
      if (n < 1) for (let i = 0; i < 3; i++) set(i, 0);
    }
    if (on()) D.remove();
  };
  row.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.ii) return showII();
    if (b.dataset.g) showHer();
    else show('PCY'[+b.dataset.e] + b.dataset.v);
  };
  const showHer = async () => {
    const me = ++showing;
    document.getElementById('dprev')?.remove();
    const D = document.createElement('div');
    D.id = 'dprev';
    D.innerHTML = '<svg viewBox="-125 -125 250 250" aria-hidden="true"><circle r="122" fill="#05030a"/></svg>';
    document.getElementById('wrap').appendChild(D);
    D.onclick = (e) => {
      e.stopPropagation();
      showing++;
      D.remove();
    };
    const w = el('g', { transform: 'scale(3.05)' }, D.firstChild),
      G0 = golemDisc(w),
      still = () => me === showing && D.isConnected;
    for (const n of ['turn', 'glance', 'shrug', 'stone']) {
      if (!still()) return;
      await live(n, G0, still);
      await new Promise((r) => setTimeout(r, 450));
    }
    if (still()) D.remove();
  };
  // a practice night: the tutorial's layer steps aside until a lesson is chosen again
  const KEYS = ['SUBS', 'TUT', 'act', 'ghosts', 'hover', 'notes', 'pins', 'play', 'press', 'turn'],
    BASE = Object.fromEntries(KEYS.map((k) => [k, window[k]])),
    undo0 = document.getElementById('undo').onclick;
  let TUTF = null;
  const tutLayer = (on) => {
    if (on === !night) return;
    if (!TUTF) TUTF = Object.fromEntries(KEYS.map((k) => [k, window[k]]));
    Object.assign(window, on ? TUTF : BASE);
    document.getElementById('undo').onclick = on ? null : undo0;
    night = !on;
    stage.classList.toggle('tut', on);
    const l = document.getElementById('tut');
    if (l) l.style.display = on ? '' : 'none';
  };
  // a night: the rules' own dusk on a seed. The seed field comes later; for now a random 32-bit seed, or
  // globalThis.HELWICH_SEED when set (the screenshot test's fixed night)
  const dusk = () => Sim.newNight(globalThis.HELWICH_SEED ?? (Math.random() * 4294967296) >>> 0);
  SCENES.push({
    id: 'night',
    name: 'A whole night',
    hint: '',
    show: { type: 'pass' },
    rot: 0,
    get state() {
      return same && lastNight ? lastNight : (lastNight = Sim.clone(dusk()));
    },
  });
  // ---- the Grimoire: two pages. The menu: restart, tutorial, hints, best nights
  const Q = (id) => document.getElementById(id),
    mini = (seal, c) =>
      `<svg width="58" height="58" viewBox="-50 -50 100 100" aria-hidden="true">${[0, 1, 2, 3, 4, 5]
        .map((i) => {
          const [x, y] = ctr(...DIRS[i], 17),
            on = Sim.SHAPE[seal].includes(i);
          return `<path d="${hex(15.5, 0, x, y)}" fill="${on ? `url(#gn${c(i)})` : '#2d2630'}" stroke="#120a18" stroke-width="2.5"/>`;
        })
        .join('')}</svg>`,
    big = (e, q, m) =>
      `<svg width="66" height="62" viewBox="-42 -40 84 80" aria-hidden="true"><path d="${hex(40)}" fill="#0f0913"/><path d="${hex(36)}" fill="url(#g${e + (q ? 3 : 0)})"/>${q ? `<use href="#tx${e}"/>` : ''}</svg>`;
  const FXN = {
      opposite: ['Kindle', 'Machine +1', 'Machine +3'],
      trivium: ['Kindle, doubled', 'Machine +2', 'Machine +6'],
      chain: ['Vein', '2 metals', '3 metals'],
      corona: ['Vein, doubled', '4 metals', '6 metals'],
      triad: ['Gleam', '+4 Glow', '+8 Glow'],
      hexalpha: ['Gleam, doubled', '+8 Glow', '+16 Glow'],
    },
    COLS = {
      opposite: () => 0,
      chain: () => 1,
      triad: () => 2,
      corona: () => 0,
      hexalpha: (i) => (i % 2 ? 1 : 0),
      trivium: (i) => i % 3,
    };
  const overlay = (id, html) => {
    const o = Q(id);
    o.firstElementChild.innerHTML = `<button class="x" aria-label="Close">✕</button>` + html;
    o.classList.add('on');
    o.querySelector('.x').onclick = () => o.classList.remove('on');
    o.querySelector('.x').focus();
  };
  for (const id of ['book', 'menu']) {
    Q('wrap').appendChild(Q(id));
    Q(id).addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target === Q(id)) Q(id).classList.remove('on');
    });
  }
  addEventListener(
    'keydown',
    (e) => {
      const o = document.querySelector('.ov.on');
      if (!o) return;
      e.stopImmediatePropagation();
      if (e.key === 'Escape') o.classList.remove('on');
    },
    true,
  );
  Q('i-book').onclick = (e) => {
    e.stopPropagation();
    const url = Q('parchI').getAttribute('href');
    overlay(
      'book',
      `<section><h3>Seals</h3><table><tr><th></th><th>Frozen in the Heart</th><th>Its stone, Dissolved</th><th>Burned</th></tr>${Object.keys(
        Sim.SEAL,
      )
        .map(
          (k) =>
            `<tr><td>${mini(k, COLS[k])}</td><td>${cap(k)}<small>Glow ${Sim.SEAL[k][0]} × Refraction ${Sim.SEAL[k][1]}</small></td><td>${FXN[k][1]}<small>${FXN[k][0]}</small></td><td>${FXN[k][2]}</td></tr>`,
        )
        .join(
          '',
        )}</table></section><section><h3>Essences</h3>${[0, 1, 2].map((e) => `<div class="two">${big(e, 0)}${big(e, 1)}<p>${['<b>Purple</b>, then <b>Purple II</b>: obsidian', '<b>Cyan</b>, then <b>Cyan II</b>: opal', '<b>Yellow</b>, then <b>Yellow II</b>: quartz'][e]}</p></div>`).join('')}<p>The same colour on a hex again hardens it to II. A II throws every other colour off. For Seals and matches the two are one colour.</p><h4>Metals</h4><p><b>Lead</b> adds Glow. <b>Iron</b> adds Refraction. <b>Copper</b> adds Refraction for every two hexes of its colour. <b>Gold</b> multiplies the Radiance. How much depends on the colour: my Notes know.</p><h4>Radiance</h4><p>Glow × Refraction. Shut all cycle: +2 Refraction. A metal on every hex and nothing beside the Seal: +3. Each degree under 0: +1.</p></section>`,
    );
    Q('bookin')
      .querySelectorAll('section')
      .forEach((s) => (s.style.backgroundImage = `url(${url})`));
  };
  const best = () => {
      try {
        return JSON.parse(localStorage.getItem('helwich-best') || '[]');
      } catch {
        return [];
      }
    },
    keepBest = () => {
      if (!night || scene.id !== 'night') return;
      const b = [...best(), { r: S.light, f: S.resets, t: S.turn }].sort((x, y) => y.r - x.r).slice(0, 5);
      try {
        localStorage.setItem('helwich-best', JSON.stringify(b));
      } catch {}
    };
  globalThis.keepBest = keepBest;
  let lastNight = null,
    same = false;
  const setHints = (v) => {
    hintsOn = v;
    stage.classList.toggle('hints', v);
    Q('i-hint').setAttribute('aria-pressed', v);
    try {
      localStorage.setItem('helwich-hints', v ? 'on' : 'off');
    } catch {}
    if (S && V && !busy && S.phase === 'play') ghosts(Sim.forecast(S));
    else explain();
  };
  Q('i-hint').onclick = (e) => {
    e.stopPropagation();
    setHints(!hintsOn);
  };
  Q('i-hint').setAttribute('aria-pressed', hintsOn);
  // ---- full screen: the button or F. The stage refits whenever the strip under it changes height
  const full = () =>
    document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen({ navigationUI: 'hide' });
  Q('i-full').hidden = !document.fullscreenEnabled;
  Q('i-full').onclick = (e) => {
    e.stopPropagation();
    full();
    e.currentTarget.blur();
  };
  addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() !== 'f' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (document.fullscreenEnabled && !e.target.closest?.('select')) full();
  });
  new ResizeObserver(fit).observe(Q('strip'));
  Q('i-menu').onclick = (e) => {
    e.stopPropagation();
    const b = best();
    overlay(
      'menu',
      `<h3>Helwich</h3><button data-m="new">New night</button>${night && lastNight ? '<button data-m="same">Same night again</button>' : ''}<button data-m="tut">Tutorial</button><button data-m="hint">Faust explains: ${hintsOn ? 'on' : 'off'}</button><h4>Sound</h4>${['music', 'sounds'].map((k) => `<label>${cap(k)}<input type="range" data-v="${k}" min="0" max="1" step="0.05" value="${Snd.levels[k]}"></label>`).join('')}<button data-m="mute">Sound: ${Snd.levels.muted ? 'off' : 'on'}</button><h4>Best nights</h4>${b.length ? `<ol>${b.map((x) => `<li>${x.r.toLocaleString('en')} Radiance, ended on turn ${x.t}</li>`).join('')}</ol>` : '<p style="margin:0;color:var(--mute)">None finished yet.</p>'}`,
    );
  };
  Q('menuin').oninput = (e) => Snd.set({ [e.target.dataset.v]: +e.target.value });
  Q('menuin').onclick = (e) => {
    const m = e.target.closest('[data-m]')?.dataset.m;
    if (!m) return;
    if (m === 'hint') {
      setHints(!hintsOn);
      e.target.textContent = 'Faust explains: ' + (hintsOn ? 'on' : 'off');
      return;
    }
    if (m === 'mute') {
      Snd.set({ muted: !Snd.levels.muted });
      e.target.textContent = 'Sound: ' + (Snd.levels.muted ? 'off' : 'on');
      return;
    }
    Q('menu').classList.remove('on');
    if (m === 'tut') {
      if (night) document.querySelector('#tbar ol button').click();
      return;
    }
    same = m === 'same';
    if (!night) Q('tskip').click();
    else startNight();
    same = false;
  };
  const bar = () => document.getElementById('tbar'),
    remember = (v) => {
      try {
        localStorage.setItem('helwich-tutorial', v);
      } catch {}
    };
  /** leaves the tutorial for good and starts a night. Skip, and again for a new night */
  const startNight = (id = 'night') => {
    stop();
    tutLayer(false);
    load(id);
    attract = 0;
    bar().classList.add('off');
    const b = document.getElementById('tskip');
    b.disabled = false;
    b.textContent = 'New night';
    document.getElementById('nsel').value = id;
  };
  document.getElementById('nsel').onchange = (e) => {
    const v = e.target.value;
    if (!v) return;
    if (!night) document.getElementById('tskip').click();
    startNight(v);
  };
  document.getElementById('fsel').onchange = (e) => {
    const v = e.target.value;
    if (v !== '') play(+v);
    e.target.value = '';
  };
  stage.addEventListener('click', (e) => {
    if (night) e.stopPropagation();
  });
  document.getElementById('strip').addEventListener(
    'click',
    (e) => {
      if (night && e.target.closest('#tbar ol button')) {
        document.getElementById('nsel').value = '';
        bar().classList.remove('off');
        document.getElementById('tskip').textContent = 'Skip tutorial';
        remember('');
        tutLayer(true);
      } else if (night && e.target.closest('#tskip')) {
        e.stopPropagation();
        if (!busy || S.phase === 'over') startNight();
      } else if (night && e.target.closest('#tnext,#tback,#tfilm')) e.stopPropagation();
    },
    true,
  );
  // the tutorial's own handler runs first and stops its timers; then the night takes over
  document.getElementById('strip').addEventListener('click', (e) => {
    if (!night && e.isTrusted && e.target.closest('#tskip')) {
      remember('skipped');
      startNight();
    }
  });
  // between lessons, on the player's own Next only
  let cur = -1,
    byNext = 0;
  addEventListener(
    'click',
    (e) => {
      byNext = e.target.closest?.('#tnext,#wrap') ? performance.now() : 0;
    },
    true,
  );
  const look = () => {
    const sk = document.getElementById('tskip');
    if (!night && sk) {
      const over = document.getElementById('tnext').textContent === 'Again',
        w = over ? 'Start a night' : 'Skip tutorial';
      if (sk.textContent !== w) sk.textContent = w;
      if (sk.disabled) sk.disabled = false;
    }
    const L = [...document.querySelectorAll('#tbar ol button')],
      i = L.findIndex((b) => b.classList.contains('on'));
    if (i === cur || i < 0) return;
    const was = cur;
    cur = i;
    const w = { 2: 0, 4: 2, 5: 1, 6: 3 }[i];
    if (
      i === was + 1 &&
      w != null &&
      performance.now() - byNext < 1500 &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      play(w);
  };
  const wait4 = setInterval(() => {
    const b = document.getElementById('tbar');
    if (!b) return;
    clearInterval(wait4);
    new MutationObserver(look).observe(b, { subtree: true, attributes: true, childList: true });
    look();
    let was = '';
    try {
      was = localStorage.getItem('helwich-tutorial') || '';
    } catch {}
    if (was === 'skipped' || location.hash === '#night')
      setTimeout(() => {
        document.getElementById('tskip').click();
        startNight();
      }, 60);
  }, 120);
}
