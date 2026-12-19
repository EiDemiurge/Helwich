// Part of the page's one module script: the build joins subtitles.js, player.js and port.js, in that order, into one
// <script type="module">. They use each other's names directly; there are no imports between them.
// @ts-nocheck
/* Plays the tutorial on the Laterna demo, without changing a line of it.
   Build:  node look/tutorial-mock.mjs        look/helwich-v2-laterna-demo.html + the script -> look/helwich-v2-tutorial.html
   The rest of this file runs in that page: the port between look/tutorial.mjs and the demo's globals (S, act, preview, load, ...).
   The real panel gets its own port with the same functions; script, player and subtitles stay as they are. */

if (typeof document === 'undefined') {
  const fs = await import('node:fs'),
    at = (p) => new URL(p, import.meta.url),
    read = (p) => fs.readFileSync(at(p), 'utf8'),
    md = read('../' + SCRIPT),
    { errors } = parse(md);
  if (errors.length) {
    console.log(errors.join('\n'));
    process.exit(1);
  }
  const blocks = md.match(/^```(?:board|lesson|set)[\s\S]*?^```$/gm).join('\n'),
    js = ['subtitles.mjs', 'tutorial.mjs', 'tutorial-mock.mjs']
      .map((f) => read(f).replace(/^import .*$/gm, ''))
      .join('\n');
  const html = read('helwich-v2-laterna-demo.html')
    .replace(/<title>.*?<\/title>/, '<title>Helwich tutorial, round 12</title>')
    .replace(
      /<meta name="claude:search" content="[^"]*">/,
      '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Alegreya+Sans:wght@500;700&display=swap"><meta name="claude:search" content="Playable tutorial and practice nights for Helwich, a dark gothic alchemy puzzle roguelike on five hexagon rings, in a purple night look: black paper and coloured glass over one lamp, a bulky clay golem, lion, tree and crow masks as Daimons, a lighthouse beam as progress bar. Silent old-film shots of a black sea play between lessons. A bar below swaps figure versions.">',
    )
    .replace(
      '</body>',
      () =>
        `<script type="text/plain" id="tutmd">${blocks}<\/script>\n<script type="module">\n${js.replace(/<\/script/g, '<\\/script')}\n<\/script></body>`,
    );
  fs.writeFileSync(at('helwich-v2-tutorial.html'), html);
  console.log('written: look/helwich-v2-tutorial.html,', Math.round(html.length / 1024), 'KB');
} else {
  /* ---------- page furniture ---------- */
  document.head.insertAdjacentHTML(
    'beforeend',
    `<style>
  #stage.tut,#stage.tut *{pointer-events:none!important}#stage.tut .tut-ok,#stage.tut .tut-ok *,#stage.tut #choice button:not(:disabled){pointer-events:auto!important}
  #tut{left:0;top:0;width:100%;height:100%;overflow:hidden}.dark #tut{display:none}#tut .cap{font:44px var(--scr);fill:#ffd9a8;paint-order:stroke;stroke:#130c18;stroke-width:9px;stroke-linejoin:round}#tut .cap.hint{font-size:31px;fill:#c9b79a}#tut.no .cap{fill:#ff9a6a}
  .num.p{fill:#fff0b8!important;color:#fff0b8}.num.n{fill:#ff8a4a!important;color:#ff8a4a}.num.z{fill:#fff!important;color:#fff}#feed u{text-decoration-thickness:1.5px;text-underline-offset:3px;text-decoration-color:#c98a3e}#choice button:disabled{opacity:.35}#blk{inset:0;background:#09060b;opacity:0;pointer-events:none;z-index:9}
  #strip>*{display:none!important}#strip>#tbar{display:flex!important;flex:1;align-items:center;gap:14px;flex-wrap:wrap}#tbar ol{display:flex;flex-wrap:wrap;gap:2px;list-style:none;margin:0;padding:0;flex:1 1 300px}@media(max-aspect-ratio:1/1){#strip #tbar ol{flex-basis:100%}#strip #tbar .go{flex:1 1 auto}}
  #strip #tbar ol button{border:0;border-bottom:3px solid #43384a;font:400 22px/1 var(--disp);color:var(--mute);min-height:44px;padding:6px 12px}#strip #tbar ol button.was{border-color:#8a6a3c}#strip #tbar ol button.on{color:var(--ink);border-color:var(--lamp)}
  #strip>#subs:not([hidden]){display:flex!important;flex:1 0 100%;align-items:center;justify-content:center;height:46px;margin:-2px 0 2px;text-align:center;text-wrap:balance;font:500 25px/1.2 'Alegreya Sans','Noto Sans','Segoe UI',Roboto,Arial,sans-serif;color:#f4ecdd}#subs p{margin:0;max-width:60em;padding:0 10px}#subs b{font-weight:700;white-space:pre}@media(max-width:760px){#strip>#subs:not([hidden]){font-size:19px;height:50px}#strip>#tbar{gap:8px}#tbar ol{flex:1 0 100%;flex-wrap:nowrap;overflow-x:auto}#tbar li{flex:none}#strip #tbar .go{font-size:16px;padding:6px 8px}#strip #tnext{min-width:76px;margin-left:auto}}
  #strip #tbar .go[aria-pressed=true]{background:#ece0cb;border-color:#ece0cb;color:#14110c}#strip #tbar .go{min-height:44px;font-size:20px;padding:6px 18px}#strip #tnext{background:var(--lamp);border-color:var(--lamp);color:#120b04;font-weight:700;min-width:104px}#strip #tnext:hover{background:#ffcb85}
  </style>`,
  );
  $('strip').insertAdjacentHTML(
    'beforeend',
    '<div id="subs" lang="ru" aria-live="polite" hidden></div><div id="tbar"><ol></ol><button class="go" id="tsub" lang="ru" aria-pressed="false">Субтитры</button><button class="go" id="tfilm" aria-pressed="false">Play as a film</button><button class="go" id="tskip">Skip</button><button class="go" id="tback">Back</button><button class="go" id="tnext">Next</button></div>',
  );
  const blk = document.createElement('div');
  blk.id = 'blk';
  stage.append(blk);
  const svg = el('svg', { id: 'tut', 'aria-live': 'polite' });
  stage.insertBefore(svg, $('choice'));
  el(
    'rect',
    { x: -9, y: -9, width: 1700, height: 1400, fill: '#fff' },
    el('mask', { id: 'tutm', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: 1700, height: 1400 }, svg),
  );
  const mask = svg.querySelector('mask'),
    holes = G(mask),
    dark = el('rect', { width: 1700, height: 1400, fill: '#0c0710', mask: 'url(#tutm)', opacity: 0 }, svg),
    ink = G(svg);
  let allowed = null,
    press1 = null,
    via = null,
    gain = {};
  stage.classList.add('tut');
  setInterval(() => {
    if (!RM) ink.classList.toggle('bb');
  }, 190);
  /* the demo's own words, hovers, undo and pins step back; its drawings stay */
  globalThis.notes = globalThis.pins = globalThis.hover = () => {};
  $('undo').onclick = null;
  const act0 = act,
    kind = (c) => c.type + (c.to ?? c.rot ?? c.dir ?? c.i ?? '');
  globalThis.act = (cmd, from) => {
    if (allowed && kind(cmd) === kind(allowed)) {
      via = from;
      return press1();
    }
    from?.mv?.done();
    if (CARD[S.front]) tweenCard(CARD[S.front], slotP(0), 200);
    svg.classList.add('no');
    setTimeout(() => svg.classList.remove('no'), 500);
  };
  const turn0 = turn;
  globalThis.turn = (d) => {
    if (allowed?.type !== 'turn' || busy) return;
    turn0(d);
    if (rot === allowed.rot) {
      const a = allowed;
      allowed = null;
      setTimeout(() => {
        allowed = a;
        press1();
      }, 480);
    }
  };
  const press0 = press;
  globalThis.press = (id) => (id === 'move' ? act(allowed ?? { type: 'move' }) : press0(id));
  const apply0 = Sim.apply;
  Sim.apply = (s, c) => {
    const r = apply0(s, c);
    gain = {};
    for (const e of r.events) {
      if (e.t === 'LIGHT') gain.gain = e.to - e.from;
      if (e.t === 'MISSED') gain.lost = e.from - e.to;
      if (e.t === 'VEINED') gain.fell = e.drops.length;
      if (e.t === 'HEAT' && ['dissolve', 'purge', 'kindle'].includes(e.by)) gain.heat = (gain.heat ?? 0) + e.d;
    }
    return r;
  };
  const script = parse($('tutmd').textContent),
    words = Object.keys(script.sets.lexicon)
      .sort((a, b) => b.length - a.length)
      .map((w) => w.replace(/(lv|[^aeiou])e$/, '$1(?:e|ing)')),
    LEX = new RegExp(`(\\b(?:${words.join('|')})(?:s|es|d|ed|ing)?\\b)`, 'i');
  const subs = subtitles($('subs'), { lines: script.sets.events_ru, names: script.sets.names_ru });
  /** Faust's feed: the same words underlined, numbers coloured by what they mean for him */
  const inked = (d) => {
    const t = d.textContent,
      bad = /takes|boils off|tore|wasted/.test(t),
      good = /^\+|Radiance!/.test(t);
    let first = true;
    d.replaceChildren();
    for (const x of t.split(/([+−]?\d[\d,]*)/))
      if (/\d/.test(x)) {
        const b = document.createElement('b');
        b.className = 'num ' + (bad ? 'n' : good && first ? 'p' : 'z');
        b.textContent = x;
        d.append(b);
        first = false;
      } else
        x.split(LEX).forEach((w, i) => {
          if (i % 2) {
            const u = document.createElement('u');
            u.textContent = w;
            d.append(u);
          } else d.append(w);
        });
  };
  new MutationObserver((l) =>
    l.forEach((r) => r.target === $('feed') && r.addedNodes.forEach((n) => inked(n))),
  ).observe($('feed'), { childList: true });
  const ghosts0 = ghosts;
  globalThis.ghosts = (f, dm) => {
    ghosts0(f, dm);
    COL.machine.say.style.setProperty('fill', dm > 0 ? '#fff0b8' : dm < 0 ? '#ff8a4a' : '', 'important');
  };
  /** events reach the subtitles when their animation starts: the demo's play gets them one beat at a time. BOILED looks ahead for MISSED, walkers move together */
  const play0 = globalThis.play;
  globalThis.play = async (evs, cmd, from, r) => {
    const me = run;
    for (let i = 0; i < evs.length; ) {
      let n = 1;
      if (evs[i].t === 'WALKERS_MOVED' && !r.state.walkers.length) {
        i++;
        continue;
      }
      if (evs[i].t === 'INSTILLED')
        while (evs[i + n] && (evs[i + n].t === 'INSTILLED' || (evs[i + n].t === 'HEAT' && evs[i + n].by !== 'cold')))
          n++;
      if (me !== run) return;
      const part = evs.slice(i, i + n);
      for (const e of part)
        subs.event(
          e.t === 'ROTATED' && e.locked.length
            ? { ...e, lockedMetal: r.board.m[e.locked[0]] }
            : e.guarded
              ? { ...e, metal: r.board.m[e.cell] }
              : e,
        );
      if (evs[i].t === 'BOILED' && evs[i + 1]?.t === 'MISSED') {
        const miss = evs[i + 1];
        await play0(
          [
            evs[i],
            {
              ...miss,
              get from() {
                subs.event(miss);
                return miss.from;
              },
            },
          ],
          cmd,
          from,
          r,
        );
        i += 2;
        continue;
      }
      await play0(part, cmd, from, r);
      i += n;
    }
  };
  SCENES.push({ id: 'tut', name: '', hint: '', show: { type: 'pass' }, rot: 0, state: null });
  const full = (c) => (c?.type === 'purge' && !c.cols.length ? { ...c, cols: bestPurge() ?? [] } : c);

  /* ---------- where things are, in stage pixels ---------- */
  const box = (...n) => {
    const o = stage.getBoundingClientRect(),
      b = n.filter(Boolean).map((x) => x.getBoundingClientRect()),
      l = Math.min(...b.map((r) => r.left)),
      t = Math.min(...b.map((r) => r.top));
    return {
      x: (l - o.left) / K1 - 8,
      y: (t - o.top) / K1 - 8,
      w: (Math.max(...b.map((r) => r.right)) - l) / K1 + 16,
      h: (Math.max(...b.map((r) => r.bottom)) - t) / K1 + 16,
    };
  };
  const disc = (p, r) => {
      const [x, y] = W2(p);
      return { x: x - r, y: y - r, w: 2 * r, h: 2 * r, d: circ(x, y, r) };
    },
    cell = (c) => {
      const [x, y] = W2(CP[c]);
      return { x: x - 44, y: y - 38, w: 88, h: 76, d: hex(s * 1.06, 0, x, y) };
    };
  const col = (k) => {
      const o = box(COL[k].bar, COL[k].bulb);
      const t = box(COL[k].name);
      return { x: o.x - 34, y: t.y, w: k === 'warmth' ? 150 : 112, h: o.y + o.h - t.y };
    },
    w0 = () => S.walkers.find((w) => w.daimon) ?? S.walkers[0];
  function where(t, cmd) {
    const [k, a] = t.split(':');
    switch (k) {
      case 'ribbon':
        return [box(HOLE[0].n, HOLE[14].n, ribT)];
      case 'heart':
        return [disc([0, 0], 122)];
      case 'golem':
        return [disc(SEAT[S.zone], 46)];
      case 'share':
      case 'ring':
        return [disc(SEAT[['north', 'east', 'south', 'west', 'heart'].indexOf(a)], 130)];
      case 'seal':
        return (Sim.bestSeal(S)?.slots ?? []).map((i) => cell(HEART[i]));
      case 'cells':
        return a.split(',').map((c) => cell(+c));
      case 'machine':
      case 'warmth':
        return [col(k)];
      case 'glow':
        return [box(glowT), disc([0, 0], 62)];
      case 'dawn':
        return [box($('pips').querySelector('small'))];
      case 'pips':
        return [box($('pips').querySelector('svg'), $('pips'))];
      case 'notes':
        return [box(nt)];
      case 'slide':
        return [box(CARD[S.front]?.g)];
      case 'deck':
        return [box(...Object.values(CARD).map((n) => n.g)), ...($('deck').offsetWidth ? [box($('deck'))] : [])];
      case 'offers':
        return [box(...S.offers.map((id) => CARD[id]?.g))];
      case 'walker':
        return [disc(SEAT[w0().ring], 46)];
      case 'eye':
        return [disc(SEAT[w0().ring], 40)];
      case 'next':
        return [cell(nextCell(w0()))];
      case 'control': {
        if (cmd.type === 'turn') return [{ ...box(CARD[S.front].g), ring: 1 }, disc(SEAT[S.zone], 130)];
        const z = disc(SEAT[S.zone], 130),
          b = cmd.type === 'rotate' ? B[cmd.dir > 0 ? 'cw' : 'ccw'] : B[cmd.type === 'move' ? 'move' : cmd.type];
        if (cmd.type === 'pick') {
          const n = CARD[S.offers[cmd.i]];
          return [box(n.g), ...(n.fit ? n.fit.cells.map(cell) : [])];
        }
        return [
          { ...box(b), ring: 1 },
          cmd.type === 'move' ? disc(SEAT[cmd.to], 130) : cmd.type === 'pass' ? col('warmth') : z,
          ...(['cycle', 'burn', 'pass'].includes(cmd.type) ? [box(CARD[S.front].g)] : []),
          ...(cmd.type === 'move' ? [disc(SEAT[S.zone], 46)] : []),
        ];
      }
    }
    return [];
  }
  const near = (b, h) => [
      Math.max(h.x, Math.min(b.x + b.w / 2, h.x + h.w)),
      Math.max(h.y, Math.min(b.y + b.h / 2, h.y + h.h)),
    ],
    over = (a, b, m = 0) =>
      Math.max(0, Math.min(a.x + a.w, b.x + b.w + m) - Math.max(a.x, b.x - m)) *
      Math.max(0, Math.min(a.y + a.h, b.y + b.h + m) - Math.max(a.y, b.y - m));
  const balanced = (t0, n) => {
    const t = t0;
    const k = wrap(t, n).length;
    while (n > 8 && wrap(t, n - 1).length === k) n--;
    return wrap(t, n);
  };
  /** the same command by mouse: a dot runs along the path the hand would take, again and again */
  function gesture(cmd) {
    const c = CARD[S.front] && box(CARD[S.front].g),
      m = c && [c.x + c.w / 2, c.y + c.h / 2],
      Z = W2(SEAT[S.zone]),
      b = cmd.type === 'move' && W2(SEAT[cmd.to]);
    const path = {
      cycle: () => {
        const d = Math.hypot(m[0] - Z[0], m[1] - Z[1]),
          q = [Z[0] + ((m[0] - Z[0]) / d) * 84, Z[1] + ((m[1] - Z[1]) / d) * 84];
        return [m, [(m[0] + q[0]) / 2 + 14, (m[1] + q[1]) / 2], q];
      },
      burn: () => [m, [(m[0] + Z[0]) / 2 + 14, (m[1] + Z[1]) / 2], Z],
      pass: () => [
        [m[0], m[1] - 50],
        [m[0] + 4, m[1] + 10],
        [m[0], m[1] + 70],
      ],
      rotate: () => arc(Z, 100, -60, -60 + 62 * cmd.dir),
      move: () => [Z, [(Z[0] + b[0]) / 2, (Z[1] + b[1]) / 2 - 10], b],
    }[cmd.type]?.();
    if (!path) return;
    if (['cycle', 'burn', 'pass'].includes(cmd.type)) scribble(ink, arrow(path, 18), { w: 5 });
    const d = G(ink);
    el('circle', { r: 15, fill: '#fff3da', opacity: 0.35 }, d);
    el('circle', { r: 8, fill: '#fff3da' }, d);
    let f = 0;
    clearInterval(dot);
    const step = () => {
      const t = Math.min(1, (f++ % 22) / 13),
        u = t * t * (3 - 2 * t) * (path.length - 1),
        i = Math.min(path.length - 2, u | 0),
        k = u - i;
      d.setAttribute(
        'transform',
        `translate(${f1(mix(path[i][0], path[i + 1][0], k))} ${f1(mix(path[i][1], path[i + 1][1], k))})`,
      );
      d.setAttribute('opacity', f % 22 > 18 ? 0.25 : 1);
    };
    step();
    if (!RM) dot = setInterval(step, 83);
  }
  /** she can be taken by the hand: a pale copy follows the pointer, she leaps when it is dropped on a seat */
  function herGrip() {
    const [x, y] = SEAT[S.zone],
      h = el('circle', { class: 'grab', cx: f1(x), cy: f1(y), r: 40 }, gHit);
    let g = null;
    const at = (e) => {
      const p = pt(e);
      return [(p[0] - WO[0]) / ZB(), (p[1] - WO[1]) / ZB()];
    };
    h.onpointerdown = (e) => {
      if (busy || e.button) return;
      e.stopPropagation();
      h.setPointerCapture(e.pointerId);
      g = golemDisc(gAir);
      g.g.setAttribute('opacity', 0.75);
      g.g.setAttribute('transform', `translate(${f1(x)} ${f1(y)}) scale(1.1)`);
    };
    h.onpointermove = (e) => {
      if (!g) return;
      const p = at(e);
      g.g.setAttribute('transform', `translate(${f1(p[0])} ${f1(p[1])}) scale(1.1)`);
    };
    h.onpointerup = h.onpointercancel = (e) => {
      if (!g) return;
      g.g.remove();
      g = null;
      const p = at(e),
        z = neighbours().find((q) => Math.hypot(SEAT[q][0] - p[0], SEAT[q][1] - p[1]) < 80);
      if (z !== undefined) act({ type: 'move', to: z });
    };
    return h;
  }
  /** the caption goes to the free spot nearest to what is lit */
  let turns = 0,
    dot = 0;
  function light(targets, say, cmd) {
    clearInterval(turns);
    clearInterval(dot);
    if (say) subs.caption(say.ru + (say.hintRu ? ` (${say.hintRu})` : ''));
    if (targets.includes('>')) {
      const gs = targets
        .join(' ')
        .split(' > ')
        .map((g) => g.split(' '));
      let k = 0;
      const show = () => lit(gs[k++ % gs.length], say, cmd, gs.flat());
      show();
      turns = setInterval(show, 750);
      return;
    }
    lit(targets, say, cmd, targets);
  }
  /** all = everything that will be lit in turn: the caption keeps clear of it and stays put */
  function lit(targets, say, cmd, all) {
    const text = say?.text;
    clear(holes);
    clear(ink);
    dark.setAttribute('opacity', 0);
    svg.setAttribute('aria-label', text ? plain(text) : '');
    if (!text || !targets.length) return;
    const H = all.flatMap((t) => where(t, cmd)),
      now = targets.flatMap((t) => where(t, cmd)),
      { W, H: T } = LAY[lay];
    now.forEach((h) =>
      el(
        'path',
        {
          d:
            h.d ??
            P([
              [h.x, h.y + 3],
              [h.x + h.w - 4, h.y],
              [h.x + h.w, h.y + h.h - 3],
              [h.x + 5, h.y + h.h],
            ]),
          fill: '#000',
        },
        holes,
      ),
    );
    dark.setAttribute('opacity', cmd ? 0.52 : 0.64);
    for (const t of targets)
      if (t.startsWith('share:')) {
        const z = ZONES.indexOf(t.slice(6));
        HEART.filter((c) => ((c / 6) | 0) === z).forEach((c) => {
          const [x, y] = W2(CP[c]);
          scribble(ink, [hexLoop(x, y, s * 0.96)], { w: 5 });
        });
      }
    const g = G(ink),
      L0 = balanced(text, lay === 'tall' ? 26 : 25),
      line = (t, y, c) => {
        const n = el('text', { class: 'cap ' + c, y }, g);
        for (const p of pieces(t))
          if (p.tone) el('tspan', { class: 'num ' + p.tone }, n).textContent = p.t;
          else
            p.t.split(LEX).forEach((w, i) => {
              if (w) el('tspan', i % 2 ? { class: 'lex' } : {}, n).textContent = w;
            });
        return n;
      };
    const rows = L0.map((t, i) => line(t, i * 42, ''));
    if (say.hint) line(say.hint, L0.length * 42 - 6, 'hint');
    for (const n of rows) {
      let i = 0;
      for (const q of n.children) {
        const k = q.textContent.length;
        if (q.classList.contains('lex')) {
          const a = n.getStartPositionOfChar(i),
            z = n.getEndPositionOfChar(i + k - 1);
          scribble(
            g,
            [
              [
                [a.x, a.y + 7],
                [(a.x + z.x) / 2, a.y + 8.5],
                [z.x, z.y + 6.5],
              ],
            ],
            { w: 2.6, j: 1, col: '#e0a052' },
          );
        }
        i += k;
      }
    }
    const m = g.getBBox(),
      main = H.find((h) => h.ring) ?? H[0],
      busyText = [nt, rb, cl, $('feed'), $('pips'), $('pgolem'), $('pfaust'), $('deck')].map((n) => box(n));
    let best = null;
    for (let y = 70; y < T - m.height - 12; y += 24)
      for (let x = lay === 'tall' ? 16 : 24; x < W - m.width - 20; x += 24) {
        const b = { x, y, w: m.width, h: m.height };
        if (H.some((h) => over(b, h, 18))) continue;
        const q = near(b, main),
          d = Math.hypot(q[0] - x - b.w / 2, q[1] - y - b.h / 2),
          e = d + busyText.reduce((a, n) => a + over(b, n) / 30, 0);
        if (!best || e < best.e) best = { e, b, q };
      }
    if (!best) best = { b: { x: 24, y: 70, w: m.width, h: m.height }, q: [main.x, main.y] };
    const { b, q } = best;
    g.setAttribute('transform', `translate(${f1(b.x - m.x)} ${f1(b.y - m.y)})`);
    const a = [Math.max(b.x - 6, Math.min(q[0], b.x + b.w + 6)), Math.max(b.y - 4, Math.min(q[1], b.y + b.h + 4))],
      L = Math.hypot(q[0] - a[0], q[1] - a[1]);
    if (L > 34 && targets === all) {
      const u = [(q[0] - a[0]) / L, (q[1] - a[1]) / L];
      scribble(
        ink,
        arrow(
          [
            [a[0] + u[0] * 12, a[1] + u[1] * 12],
            [(a[0] + q[0]) / 2 + u[1] * 12, (a[1] + q[1]) / 2 - u[0] * 12],
            [q[0] - u[0] * 4, q[1] - u[1] * 4],
          ],
          16,
        ),
      );
    }
    if (say.hint) gesture(cmd);
    for (const h of H)
      if (h.ring)
        scribble(
          ink,
          [
            [
              [h.x + 8, h.y + 2],
              [h.x + h.w / 2, h.y - 3],
              [h.x + h.w - 4, h.y + 4],
              [h.x + h.w + 2, h.y + h.h / 2],
              [h.x + h.w - 5, h.y + h.h - 2],
              [h.x + h.w / 2, h.y + h.h + 3],
              [h.x + 3, h.y + h.h - 4],
              [h.x - 2, h.y + h.h / 2],
              [h.x + 4, h.y],
              [h.x + 26, h.y - 4],
            ],
          ],
          { w: 4.4, j: 2.4 },
        );
  }

  /* ---------- the port ---------- */
  let first = true;
  const spinTo = async (to) => {
    if (rot === to) return;
    const n = CARD[S.front],
      a = rot * 60,
      d = (((to - rot + 9) % 6) - 3) * 60;
    await anim(130 * Math.abs(d / 60), (t) => turnStone(n, mix(a, a + d, out(t))));
    rot = to;
    turnStone(n, rot * 60);
    labels();
  };
  const port = {
    state: () => (S ? { s: Sim.clone(S), rot } : null),
    busy: () => busy,
    ready: (f) => {
      press1 = f;
    },
    /** never through the iris: on the heart that is the Freeze. A new scene: the lamp goes out and comes back. The same scene (soft): colour pours into the hexes that differ */
    async load(x, soft) {
      const { s: st, rot: r } = x.s ? x : { s: x, rot: 0 };
      st.flat = 1;
      light([], null);
      const q = run;
      if (soft && V) {
        busy = true;
        const ch = CP.map((_, c) => c).filter((c) => V.e[c] !== st.e[c] || V.m[c] !== st.m[c]);
        clear(gMark);
        ghosts(null);
        for (const c of ch)
          if (st.e[c] < 0 || V.m[c] !== st.m[c]) {
            if (st.e[c] < 0) V.e[c] = -1;
            V.m[c] = -1;
            drawCell(c);
          }
        if (V.zone !== st.zone) {
          HUB[V.zone] && (HUB[V.zone].style.opacity = 1);
          V.zone = st.zone;
          putGolem(SEAT[st.zone], 1);
          putZone(SEAT[st.zone], ZR(st.zone));
          hubOpen(V.open);
        }
        await globalThis.fill(
          ch.filter((c) => st.e[c] >= 0).map((c) => [c, st.e[c]]),
          320,
        );
        if (q !== run) return;
      } else if (!first) {
        await anim(170, (t) => {
          blk.style.opacity = t;
        });
        if (q !== run) return;
      }
      const sc = SCENES.at(-1);
      sc.state = st;
      sc.rot = r;
      load('tut');
      attract = 0;
      const me = run;
      if (S.phase === 'pick') {
        FAST = true;
        await boilUp(S.offers, S, false);
        FAST = false;
        stage.classList.add('busy');
      }
      if (!soft && !first) {
        kick(0.35);
        anim(260, (t) => {
          blk.style.opacity = 1 - t;
        });
      } else blk.style.opacity = 0;
      first = false;
      return me === run;
    },
    async act(c) {
      if (c.type === 'turn') {
        await spinTo(c.rot);
        return gain;
      }
      const cmd = full(c),
        from = via;
      via = null;
      clearInk();
      const me = run,
        t = setInterval(() => {
          if (me !== run) return clearInterval(t);
          if ($('choice').className) {
            $('keep').disabled = true;
          }
        }, 60);
      await act0(cmd, from);
      clearInterval(t);
      return gain;
    },
    /** Next during the question in the ice answers it */
    hurry() {
      if ($('choice').className) $('sac').click();
    },
    async preview(c) {
      const cmd = full(c);
      if (!cmd) {
        if (!busy) preview(null);
        return;
      }
      if (cmd.type === 'turn') return preview({ type: 'cycle', rot });
      if (['cycle', 'burn'].includes(cmd.type) && rot !== cmd.rot) {
        await wait(180);
        await spinTo(cmd.rot);
      }
      if (cmd.type === 'pick') CARD[S.offers[cmd.i]]?.g.onpointerenter();
      else {
        preview(cmd);
        if (cmd.type === 'rotate') await wait(230);
      }
    },
    only(c) {
      allowed = full(c);
      document.querySelectorAll('.tut-ok').forEach((n) => n.classList.remove('tut-ok'));
      if (!c) return;
      const t = c.type,
        ok = [
          t === 'rotate'
            ? B[c.dir > 0 ? 'cw' : 'ccw']
            : t === 'pick'
              ? CARD[S.offers[c.i]].g
              : t === 'turn'
                ? TURN
                : B[t],
          ...(['cycle', 'burn', 'pass', 'turn'].includes(t)
            ? [CARD[S.front]?.g]
            : t === 'rotate'
              ? [gHit.querySelector('.grab')]
              : t === 'move'
                ? [gHit.querySelectorAll('.seat')[neighbours().indexOf(c.to)], herGrip()]
                : []),
        ];
      ok.forEach((n) => n?.classList.add('tut-ok'));
    },
    light,
    facts() {
      const q = Sim.freezeRange(S),
        b = S.zone < 4 && S.phase === 'play' && bestPurge(),
        o = b && Sim.preview(S, { type: 'purge', cols: b });
      return {
        light: !q ? 0 : q.lo === q.hi ? q.lo : `${q.lo} to ${q.hi}`,
        glow: S.glow,
        odds: o?.miss?.percent,
        offers: S.offers.length,
        resets: S.resets,
        left: Sim.K.DAWN - S.turn + 1,
        dawn: Sim.K.DAWN,
        bar: Sim.K.BAR,
        freeze: 0,
        stop: Sim.K.STOP,
      };
    },
  };
  const bar = $('tbar').querySelector('ol');
  let over1 = false;
  bar.innerHTML = script.chapters.map((c, i) => `<li><button data-c="${i}">${c.title}</button></li>`).join('');
  const T = play(script, port, {
    at(i, list) {
      over1 = false;
      $('tskip').disabled = false;
      $('tnext').textContent = 'Next';
      $('tback').disabled = i < 2;
      [...bar.querySelectorAll('button')].forEach((b, k) => {
        if (k === list[i].ci && b.className !== 'on') b.scrollIntoView({ block: 'nearest', inline: 'center' });
        b.className = k < list[i].ci ? 'was' : k === list[i].ci ? 'on' : '';
      });
    },
    done() {
      over1 = true;
      $('tskip').disabled = true;
      blk.style.opacity = 0;
      light(['heart'], { text: 'The rest I will find out at the Machine.', ru: 'Остальное я узнаю у Машины.' });
      $('tnext').textContent = 'Again';
    },
  });
  const go = () => (over1 ? T.start() : busy ? port.hurry() : T.next());
  $('tsub').onclick = () => {
    const v = subs.show(!subs.on);
    $('tsub').setAttribute('aria-pressed', v);
    try {
      localStorage.helwichSubs = v ? '1' : '';
    } catch {}
    fit();
    stage.classList.contains('tut') && T.redraw();
  };
  try {
    if (localStorage.helwichSubs) {
      subs.show(true);
      $('tsub').setAttribute('aria-pressed', true);
    }
  } catch {}
  $('tnext').onclick = go;
  $('tback').onclick = () => T.back();
  $('tskip').onclick = () => {
    const sc = SCENES.at(-1);
    sc.state = Sim.clone(S);
    sc.rot = rot;
    load('tut');
    attract = 0;
    T.skip();
  };
  $('tfilm').onclick = () => {
    const on = T.film();
    $('tfilm').setAttribute('aria-pressed', on);
  };
  bar.onclick = (e) => {
    const b = e.target.closest('button');
    if (b) T.chapter(+b.dataset.c);
  };
  $('wrap').addEventListener('click', (e) => {
    if (e.target.closest('.tut-ok,#choice') || busy) return;
    if (allowed) act({ type: 'none' });
    else go();
  });
  addEventListener('keydown', (e) => {
    if (e.target.closest?.('button') && e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      go();
    } else if (e.key === 'ArrowLeft') T.back();
  });
  let rt = 0;
  addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => stage.classList.contains('tut') && T.redraw?.(), 150);
  });
  setInterval(() => {
    if ($('tfilm').getAttribute('aria-pressed') === 'true') port.hurry();
  }, 2600);
  globalThis.TUT = T;
  globalThis.SUBS = subs;
  /* SUBS.event({ type: 'WOKE' }) in the console tries a line */ document.fonts.ready.then(() => {
    fit();
    T.start();
  });
}
