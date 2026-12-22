// Part of the page's main script: the build joins these files, in the order of src/index.html, into one classic <script>, so
// their top-level names are shared globals (S, V, act, busy, …). Keep that order when moving code between them.
/* ============ EVENTS ============ */
async function play(evs, cmd, from, r) {
  const st = cmd.id ? CARD[cmd.id] : null,
    me = run,
    dead = () => me !== run;
  for (let i = 0; i < evs.length; i++) {
    if (dead()) return;
    const e = evs[i];
    Snd.hear(evs, i, r);
    switch (e.t) {
      case 'HEAT': {
        const c = colTo('machine', e.to, 210);
        if (e.by === 'cold') {
          say(e.d < -1 ? `the cold takes ${-e.d}` : 'the cold takes one');
          await c;
        } else if (e.by === 'action' && e.from !== e.to) {
          puff();
        } else if (e.by === 'kindle' || e.by === 'sacrifice') await c;
        break;
      }
      case 'DRIFTED':
        V.warmth = e.to;
        await colTo('warmth', e.to, 220);
        ghosts(null);
        if (e.to <= 0 && e.from > 0) say('cold enough to freeze!');
        break;
      case 'MOVED':
        await walkGolem(e.from, e.to);
        break;
      case 'ROTATED':
        await turnRing(e.zone, e.dir, r.board, from);
        for (const c of e.locked) {
          say(`${MET[V.m[c]]} locked in the Crucible`);
          sparks(CP[c], 30, 8, '#fff');
        }
        break;
      case 'OPENED':
        V.open = 1;
        kick(0.6);
        await anim(300, (t) => {
          heartLit.setAttribute('fill', 'url(#ember)');
          blades(0.12 + 0.83 * back(t));
        });
        snow.removeAttribute('transform');
        hubOpen(1);
        HEART.forEach(drawCell);
        sparks([0, 0], 40, 14);
        say('the Crucible stands open');
        break;
      case 'PURGED': {
        outline(e.seal);
        await wait(120);
        clear(gMark);
        kick(0.9);
        $('tint').className = 'hot';
        const f = fire(
          gAir,
          e.burned.map((c) => CP[c]),
          640,
        );
        await wait(300);
        for (const c of e.burned) {
          V.e[c] = -1;
          drawCell(c);
        }
        await f;
        $('tint').className = '';
        say(e.heartHit.length ? 'burnt, and the Crucible with it' : `the ${cap(e.name)} burns`);
        r.hot = e.burned;
        break;
      }
      case 'GLOW': {
        const src = (r.hot || []).map((c) => CP[c]);
        await motes(src.length ? src : [SEAT[V.zone]], Math.max(6, e.amount));
        putGlow(e.glow);
        sparks([0, 0], 34, 8);
        say(`+${e.amount} Glow, ${e.glow} in the Crucible`);
        break;
      }
      case 'SPILLED': {
        await lift(st);
        const sf = shafts(st, e.cells, e.cols);
        await sf.run(330);
        await fill(e.cells.map((c, j) => [c, e.cols[j]]));
        sf.done();
        telegraph();
        say(`${ESS[e.cols[0]]} spilled`);
        break;
      }
      case 'DISSOLVED': {
        await lift(st);
        const c2 = st.st.cols,
          sf = shafts(st, e.cells, c2);
        await sf.run(260);
        sf.done();
        kick(1);
        const g = G(gAir),
          w = e.cells.map((c) => el('path', { d: hex(s * 0.86, 0, ...CP[c]), fill: '#fff1d2' }, g));
        await wait(90);
        flakes(e.cells, e.cols ? e.colours : e.cells.map(() => -1));
        for (const c of e.cells) {
          if (e.cols) V.e[c] = -1;
          if (e.mets) V.m[c] = -1;
          drawCell(c);
        }
        anim(420, (t) => {
          w.forEach((p) => {
            p.setAttribute('fill', t < 0.4 ? '#ffd9a0' : '#ff9a4a');
            p.setAttribute('opacity', 1 - t);
          });
          if (t === 1) g.remove();
        });
        r.hot = e.cells;
        say(`${words[e.cells.length]} matched`);
        await wait(240);
        break;
      }
      case 'GOLD':
        await stamp([[e.cell, 3]]);
        say('Gold!');
        break;
      case 'GILDED':
        await stamp(e.cells.map((c) => [c, 3]));
        say(`${words[e.cells.length]} turned to Gold`);
        break;
      case 'VEINED':
        await wait(120);
        for (const d of e.drops) await stamp([[d.cell, d.metal]]);
        say(e.drops.map((d) => MET[d.metal]).join(' and ') + ' fell in');
        break;
      case 'BURNED': {
        await lift(st);
        $('tint').className = 'hot';
        await burnCard(st);
        $('tint').className = '';
        await stamp(e.laid.filter((l) => l.metal >= 0).map((l) => [l.cell, l.metal]));
        r.hot = e.laid.map((l) => l.cell);
        say('that stone is gone for good');
        break;
      }
      case 'REVEALED':
        V.revealed[e.metal][e.essence] = 1;
        say(`${MET[e.metal]} ${['hates', 'minds', 'loves'][e.a]} ${ESS[e.essence].toLowerCase()}!`);
        note(e.metal, e.essence, e.a, true);
        await wait(110);
        break;
      case 'OUT': {
        const n = CARD[e.id];
        if (n) {
          V.stones[e.id].cycled = r.state.stones[e.id].cycled;
          tweenCard(n, gone(n), 240).then(() => dropCard(e.id));
          await wait(90);
        }
        break;
      }
      case 'PASSED':
        say('pushed out');
        break;
      case 'RESHUFFLED':
        say('the discard stirred back in');
        break;
      case 'PUSHED':
        rot = 0;
        await cardsTo(up(r.state), 240);
        say(e.back ? `pushed down: ${e.back === 1 ? 'the next' : 'the one after next'} comes up` : 'pushed: nothing to swap');
        break;
      case 'BOILED':
        await boilUp(e.offers, r.state, evs[i + 1]?.t === 'MISSED');
        break;
      case 'MISSED': {
        $('tint').className = 'cold';
        kick(-0.5);
        const a = e.from;
        await anim(620, (t) => putGlow(Math.round(mix(a, e.to, t))));
        sparks([0, 0], 40, 14, '#e8e0ee');
        say(`nothing fits! ${a - e.to} Glow boils off`);
        $('tint').className = '';
        break;
      }
      case 'PICKED': {
        const f = CARD[e.id].fit,
          o0 = CARD[e.id].p;
        rot = f ? f.rot : 0;
        dropCard(e.id);
        const n = card(e.id);
        putCard(n, o0);
        turnStone(n, rot * 60);
        for (const id of Object.keys(CARD))
          if (+id !== e.id) {
            const o = CARD[id];
            tweenCard(o, gone(o, 0), 260).then(() => dropCard(id));
          }
        await tweenCard(n, slotP(0), 260);
        await wait(60);
        $('pfaust').style.visibility = '';
        break;
      }
      case 'INSTILLED': {
        const b = [];
        while (evs[i] && ['INSTILLED', 'HEAT'].includes(evs[i].t) && !(evs[i].t === 'HEAT' && evs[i].by === 'cold'))
          b.push(evs[i++]);
        i--;
        await walkersAct(b, r);
        break;
      }
      case 'TURN':
        V.turn = e.turn;
        pips();
        telegraph();
        break;
      case 'SURFACED':
        rot = 0;
        await cardsTo(up(r.state), 240);
        break;
      case 'FROZE':
        V.resetting = 1;
        if (e.choice === 'empty') {
          say('froze nothing at all');
        }
        r.froze = e;
        break;
      case 'LIGHT':
        await radiate(e, r.froze);
        break;
      case 'KEPT':
        say('the stone goes to the Fluid');
        break;
      case 'EMPTIED':
        for (const c of e.cells) {
          V.e[c] = V.m[c] = -1;
          drawCell(c);
        }
        break;
      case 'RESET': {
        V.resets = e.resets;
        V.open = 0;
        putGlow(0);
        hubOpen(0);
        HEART.forEach(drawCell);
        pips();
        if (IR.firstChild) await anim(330, (t) => iris(WO, mix(150, 1150, t * t)));
        iris(WO, null);
        stage.classList.remove('dark');
        await colTo('warmth', 15, 360);
        break;
      }
      case 'WOKE':
        await wake(e.walker);
        break;
      case 'WALKERS_MOVED':
        say('they all move on one ring');
        break;
      case 'NIGHT_ENDED':
        if (scene.level !== undefined) break; // the campaign tells how a level ended
        globalThis.keepBest?.();
        await ending(e);
        break;
    }
  }
}
const puff = () => {
  const x = LAY[lay].wo;
  const g = G(cl),
    y = COL.machine.y(COL.machine.v);
  el('path', { d: flameD(30, 40, rng(handSeed++)), fill: '#ffb65c' }, g);
  anim(300, (t) => {
    g.setAttribute('transform', `translate(72 ${f1(y - 12 - 40 * t)}) scale(${1 - 0.5 * t})`);
    if (t === 1) g.remove();
  });
};
async function walkersAct(b, r) {
  clear(gTele);
  gTok.style.opacity = 1;
  try {
    // each walker hops, its colour floods the cell; a daimon tears the metal out unless she stands there
    await Promise.all(
      b.map(async (e, k) => {
        if (e.t === 'HEAT') return;
        await wait(
          b.slice(0, k).filter((x) => x.t !== 'HEAT').length * (b.filter((x) => x.t !== 'HEAT').length > 4 ? 60 : 120),
        );
        const w = V.walkers[e.walker],
          p0 = tokAt(w.at),
          p1 = tokAt(e.cell);
        w.ring = (e.cell / 6) | 0;
        w.at = e.cell;
        const st = w.daimon ? strike(e, w, e.cell, e.guarded) : null;
        if (st) await st;
        await anim(st ? 90 : 210, (t) =>
          putTok(
            e.walker,
            [mix(p0[0], p1[0], t), mix(p0[1], p1[1], t) - 16 * Math.sin(t * 3.14)],
            1 + 0.2 * Math.sin(t * 3.14),
          ),
        );
        if (e.clash) sparks(CP[e.cell], 18, 8, LIT[e.colour]);
        const strip = e.stripped !== null;
        if (strip) {
          const g = G(gAir),
            n = sign(g, e.stripped, 0, 0, 44, '#ff8a5a', 11);
          V.m[e.cell] = -1;
          say(`it tore the ${MET[e.stripped]} out!`);
          anim(460, (t) => {
            g.setAttribute(
              'transform',
              `translate(${f1(CP[e.cell][0] + 26 * t)} ${f1(CP[e.cell][1] - 34 * Math.sin(t * 2.2) + 150 * t * t)}) rotate(${130 * t})`,
            );
            if (t === 1) g.remove();
          });
        }
        await fill([[e.cell, e.colour]], 250);
        if (e.guarded) {
          golem.pose(0, 1.12);
          sparks(SEAT[w.ring], 36, 12, '#fff');
          say(`she guards the ${MET[V.m[e.cell]]}`);
          await wait(160);
          golem.pose();
        }
        if (st) await st.back;
      }),
    );
    const h = b.filter((x) => x.t === 'HEAT').at(-1);
    if (h) await colTo('machine', h.to, 160);
    r.state.walkers.forEach((w, i) => {
      V.walkers[i].ptr = w.ptr;
    });
    telegraph();
  } finally {
    gTok.style.opacity = 0;
  }
}
/* ---- the boil ---- */
const pickX = (i, n) => {
  const [x, y, k, dx] = LAY[lay].pick;
  return { x: x + (i - (n - 1) / 2) * dx - 100 * k, y: y - 138 * k, a: (i - (n - 1) / 2) * 2, k };
};
async function boilUp(ids, st, miss) {
  TURN.style.display = 'none';
  const old = Object.values(CARD);
  for (let f = 0; f < 1; f++)
    await anim(260, (t, q) =>
      old.forEach((n, i) => putCard(n, { ...n.p, x: n.p.x + (q % 2 ? 5 : -5), a: n.p.a + (q % 2 ? 1.6 : -1.6) })),
    );
  await Promise.all(old.map((n) => tweenCard(n, { ...n.p, y: LAY[lay].H + 60 }, 200)));
  Object.keys(CARD).forEach(dropCard);
  $('pfaust').style.visibility = 'hidden';
  kick(0.4);
  const ns = ids.map((id, i) => {
    V.stones[id] = st.stones[id];
    const n = card(id),
      p = pickX(i, ids.length);
    n.p = p;
    putCard(n, { ...p, y: LAY[lay].H + 40 });
    n.fit = Sim.fitAt(st, st.stones[id]);
    n.g.setAttribute('class', 'slide offer');
    if (n.fit) turnStone(n, n.fit.rot * 60);
    n.halo.setAttribute('opacity', n.fit ? 0.8 : 0.1);
    n.g.style.opacity = n.fit ? 1 : 0.72;
    return n;
  });
  await Promise.all(
    ns.map(async (n, i) => {
      await wait(i * 90);
      await tweenCard(n, pickX(i, ids.length), 330, back);
    }),
  );
  say(miss ? 'and none of them...' : `${words[ids.length]} ${ids.length > 1 ? 'stones come' : 'stone comes'} up`);
  ns.forEach((n, i) => {
    const t = el('text', { class: 'hand', x: 100, y: -13, 'font-size': 36, 'text-anchor': 'middle' }, n.g);
    t.textContent = n.fit ? `fits ${RINGS[n.fit.zone]}` : 'fits nowhere';
    drawnCap(n.g, 100, -58, i + 1);
    n.g.setAttribute('role', 'button');
    n.g.setAttribute('tabindex', 0);
    n.g.setAttribute('aria-label', `${cap(n.st.seal)}, ${ESS[n.st.cols[0]]}, ${MET[n.st.metals[0]]}, ${t.textContent}`);
    const on = (v) => {
      if (busy) return;
      clearInk();
      putCard(n, { ...pickX(i, ids.length), y: pickX(i, ids.length).y - (v ? 14 : 0) });
      if (v && n.fit) {
        outline(n.fit.cells);
        gDim.setAttribute('opacity', 0.4);
      }
    };
    n.g.onpointerenter = () => on(1);
    n.g.onpointerleave = () => on(0);
    n.g.onfocus = () => on(1);
    n.g.onblur = () => on(0);
    n.g.onclick = () => act({ type: 'pick', i });
    n.g.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        act({ type: 'pick', i });
      }
    };
  });
}
/* ---- the Freeze ---- */
let FZ = null;
async function freezeIris() {
  // closes on the heart, sets the seal into glass, then asks
  const q = Sim.freezeRange(S),
    b = Sim.bestSeal(S);
  preview(null);
  stage.classList.add('dark');
  ghosts(null);
  clear(gMark);
  $('tint').className = 'cold';
  Snd.play('freeze');
  kick(0.8);
  await anim(520, (t) => iris(WO, mix(1000, 150, 1 - (1 - t) ** 2)));
  thud(6);
  await wait(110);
  const g = (FZ = el('g', { transform: `translate(${WO[0]} ${WO[1]})` }));
  fx.insertBefore(g, IR);
  const c = el('g', { 'clip-path': 'url(#fzClip)' }, g);
  const cp = el('clipPath', { id: 'fzClip' }, g);
  el('path', { d: hex(138) }, cp);
  const bg = el('path', { d: hex(150), fill: '#f5f1f8', opacity: 0 }, g);
  g.insertBefore(bg, c);
  const gl = G(c);
  el('rect', { x: -150, y: -150, width: 300, height: 300, fill: '#eeeaf0' }, gl);
  const h = hexp(0, 0, 152, 30);
  SIX.forEach((i) => {
    const on = b.slots.includes(i),
      a = h[(i + 3) % 6],
      d = h[(i + 4) % 6];
    el(
      'path',
      {
        d: P([a, d, [0, 0]]),
        fill: on ? `url(#g${S.e[HEART[i]] + (two(HEART[i], S) ? 3 : 0)})` : '#97909c',
        opacity: on ? 0.93 : 0.6,
        stroke: '#0b070d',
        'stroke-width': 3,
      },
      gl,
    );
  });
  el('circle', { r: 74, fill: '#fff6e2', opacity: 0.78 }, gl);
  const who = G(c);
  sleeper(who, 0, 14, 0.98, '#0d0b0f', '#f2e6cf', 4);
  const cr = G(c),
    R = rng(5);
  for (let i = 0; i < 9; i++) {
    const a = R() * 6.28,
      p = [[150 * Math.cos(a), 150 * Math.sin(a)]];
    for (let k = 1; k < 5; k++)
      p.push([p[0][0] * (1 - k * 0.17) + (R() - 0.5) * 34, p[0][1] * (1 - k * 0.17) + (R() - 0.5) * 34]);
    el(
      'path',
      {
        d: 'M' + p.map((v) => f1(v[0]) + ' ' + f1(v[1])).join('L'),
        fill: 'none',
        stroke: '#fff',
        'stroke-width': 2.4,
        opacity: 0.8,
      },
      cr,
    );
  }
  for (const i of [0]) {
    const a = el('path', { d: hex(139), fill: 'none', stroke: '#0b070d', 'stroke-width': 9 }, g);
  }
  who.style.opacity = 0;
  await anim(380, (t) => {
    const k = mix(0.2, 1, back(t));
    g.setAttribute('transform', `translate(${WO[0]} ${WO[1]}) rotate(${60 * (1 - t)}) scale(${k})`);
  });
  await anim(420, (t) => {
    who.style.opacity = t;
    cr.style.opacity = 1 - 0.75 * t;
  });
  $('tint').className = '';
  const w = $('choice');
  w.querySelector('p').textContent = `${cap(b.seal)}. There is somebody in the glass.`;
  $('sac').lastChild.textContent = `${q.lo === q.hi ? q.lo : q.lo + ' to ' + q.hi} Radiance, +${b.pairs} heat`;
  const full = Sim.deckSize(S) >= Sim.K.CAP;
  $('keep').hidden = !Sim.learnt(S, 'keep');
  $('keep').disabled = full;
  $('keep').lastChild.textContent = full ? 'the Fluid is full' : 'a new stone' + (S.glow ? `, ${S.glow} Glow lost` : '');
  w.className = 'on';
  $('sac').focus({ preventScroll: true });
  const ch = await new Promise((ok) => {
    $('sac').onclick = () => ok('sacrifice');
    $('keep').onclick = () => ok('keep');
    w.cancel = () => ok(null);
  });
  w.className = '';
  if (!ch) {
    g.remove();
    FZ = null;
    return null;
  }
  if (ch === 'keep') {
    const to = [CO[0] + 100, CO[1] + 138];
    await anim(420, (t) =>
      g.setAttribute(
        'transform',
        `translate(${mix(WO[0], to[0], t * t)} ${mix(WO[1], to[1], t * t)}) scale(${mix(1, 0.2, t)})`,
      ),
    );
    g.remove();
    FZ = null;
    for (const i of b.slots) {
      V.e[HEART[i]] = V.m[HEART[i]] = -1;
      drawCell(HEART[i]);
    }
  }
  return ch;
}
async function radiate(e, b) {
  // the glass is thrown open: light runs up into the ribbon
  kick(1.6);
  const g = el('g', { style: 'mix-blend-mode:screen' }, fx),
    rx = parseFloat(getComputedStyle(rb).left),
    ry = parseFloat(getComputedStyle(rb).top),
    i0 = Math.floor(ribAt(e.from)),
    i1 = Math.min(14, Math.ceil(ribAt(e.to)) - 1);
  let sh = 0;
  const beams = (o) => {
    clear(g);
    for (let i = 0; i < 9; i++) {
      const a = (i * 40 * Math.PI) / 180 + sh * 0.09;
      el(
        'path',
        {
          d: P([
            [WO[0], WO[1]],
            [WO[0] + 1300 * Math.cos(a - 0.1), WO[1] + 1300 * Math.sin(a - 0.1)],
            [WO[0] + 1300 * Math.cos(a + 0.1), WO[1] + 1300 * Math.sin(a + 0.1)],
          ]),
          fill: '#ffd795',
          opacity: o,
        },
        g,
      );
    }
    for (let i = i0; i <= i1; i++) {
      const x = rx + HOLE[i].x,
        y = ry + HOLE[i].y;
      el(
        'path',
        {
          d: P([
            [WO[0] - 22, WO[1] - 60],
            [x - 12, y],
            [x + 12, y],
            [WO[0] + 22, WO[1] - 60],
          ]),
          fill: '#ffe2ae',
          opacity: o * 0.9,
        },
        g,
      );
    }
  };
  await anim(330, (t, f) => {
    sh = f;
    beams(0.5 * t);
    if (FZ) FZ.setAttribute('transform', `translate(${WO[0]} ${WO[1]}) scale(${1 + 0.12 * t})`);
  });
  if (FZ) {
    FZ.remove();
    FZ = null;
  }
  for (const c of b.cells) {
    V.e[c] = V.m[c] = -1;
    drawCell(c);
  }
  say(`${b.radiance} Radiance!`);
  const n = Math.max(1, i1 - i0 + 1);
  let last = i0 - 1,
    tier = e.tiers;
  await anim(Math.min(1250, 150 * n), (t, f) => {
    sh = f;
    beams(0.5 * (1 - t * 0.6));
    const v = mix(e.from, e.to, t);
    putLight(v);
    const at = Math.min(14, Math.floor(ribAt(v)));
    HOLE.forEach((h, i) => h.h.setAttribute('opacity', i === at ? 0.9 : i > at - 3 && i < at ? 0.4 : 0));
  });
  await anim(300, (t) => {
    beams(0.2 * (1 - t));
    HOLE.forEach((h, i) =>
      h.h.setAttribute('opacity', i % 5 === 4 && ribAt(e.to) >= i + 1 && ribAt(e.from) < i + 1 ? 1 - t : 0),
    );
    if (t === 1) g.remove();
  });
  if (e.now > e.tiers) say(['', 'a third of the bar!', 'two thirds of the bar!', 'the bar is full!'][e.now]);
  V.light = e.to;
}
/** a Sleeper tears: cut-in over its ring */
async function wake(i) {
  const w = V.walkers[i],
    c = W2(SEAT[w.ring]),
    col = LIT[w.col],
    g = el('g', {}, fx),
    cp = el('clipPath', { id: 'wkClip' }, g);
  el('circle', { r: 112 }, cp);
  el('circle', { r: 122, fill: '#09060b' }, g);
  const q = el('g', { 'clip-path': 'url(#wkClip)' }, g);
  el('circle', { r: 112, fill: 'url(#discLit)' }, q);
  const a = G(q),
    body = sleeper(a, 0, 26, 0.92),
    tear = G(q),
    eye = G(q);
  const at = (k) => g.setAttribute('transform', `translate(${c[0]} ${c[1]}) scale(${k})`);
  kick(0.3);
  await anim(230, (t) => at(mix(0.1, 1, back(t))));
  await wait(420);
  say('a Sleeper tears open');
  const J = [
    [-4, -78],
    [10, -40],
    [-12, -8],
    [12, 24],
    [-8, 60],
    [4, 118],
  ];
  $('tint').className = 'hot';
  await anim(460, (t, f) => {
    clear(tear);
    const o = 4 + 40 * t * t;
    a.setAttribute('transform', `translate(${f % 2 ? 2 : -2} 0)`);
    el(
      'path',
      {
        fill: col,
        d: P([
          ...J.map(([x, y]) => [x - o * (0.5 + Math.abs(y - 20) / -200 + 0.4), y]),
          ...J.slice()
            .reverse()
            .map(([x, y]) => [x + o * (0.5 + Math.abs(y - 20) / -200 + 0.4), y]),
        ]),
      },
      tear,
    );
    el(
      'path',
      {
        fill: '#fff3da',
        opacity: 0.85,
        d: P([
          ...J.map(([x, y]) => [x - o * 0.34, y]),
          ...J.slice()
            .reverse()
            .map(([x, y]) => [x + o * 0.34, y]),
        ]),
      },
      tear,
    );
  });
  clear(a);
  clear(tear);
  $('tint').className = '';
  await rise(G(q), 'PCY'[w.col] + MK[w.col]);
  w.daimon = 1;
  badge(i);
  hubs();
  pips();
  putTok(i, tokAt(w.at));
  await wait(90);
  $('tint').className = '';
  await anim(170, (t) => at(1 - 0.95 * t));
  g.remove();
}
async function ending(e) {
  clearInk();
  await anim(600, (t) => iris(W2(SEAT[V.zone]), mix(900, 0, t)));
  const x = $('end');
  x.querySelector('h3').textContent = e.met
    ? 'The dark holds off'
    : { stop: 'The Crucible has stopped', dawn: 'Dawn', resets: 'No Sleepers left to spend' }[e.end];
  x.querySelector('p').textContent =
    `${e.light.toLocaleString('en')} of ${Sim.barOf(S).toLocaleString('en')} Radiance given. ${e.met ? 'The horde stays outside.' : 'It was not enough.'}`;
  x.className = 'on';
  iris(WO, null);
}
