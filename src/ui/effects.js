// Part of the page's main script: the build joins these files, in the order of src/index.html, into one classic <script>, so
// their top-level names are shared globals (S, V, act, busy, …). Keep that order when moving code between them.
/* ============ MOVERS ============ a ring lifted off the plate; it owns its end state */
function mover(z, dir) {
  const c0 = SEAT[z],
    cells = SIX.map((i) => Sim.cellAt(z, i)),
    sh = G(gMov),
    g = G(gMov),
    gm = G(gMovM);
  const it = cells.map((c) => {
    const a = G(g),
      b = el('path', { d: hex(s * 0.965), fill: '#0c0710', opacity: 0.5 }, sh);
    el('path', { d: hex(s * 0.965), fill: '#120d15' }, a);
    el('path', { d: hex(s * 0.86), fill: V.e[c] < 0 ? '#262129' : `url(#g${V.e[c] + (two(c) ? 3 : 0)})` }, a);
    if (two(c)) el('use', { href: '#tx' + V.e[c], transform: `rotate(${(c * 60) % 360})` }, a);
    const moves = V.m[c] >= 0 && (z === 4 ? V.open : !Sim.isHeart(c));
    let m = null;
    if (moves) {
      m = G(gm);
      if (two(c)) spot(m, 0, 0, V.e[c]);
      sign(m, V.m[c], 0, 0, 44, metCol(V.e[c], two(c)), 10.5);
      NODE[c].met.style.opacity = 0;
    }
    NODE[c].g.style.opacity = 0;
    return { c, a, b, m };
  });
  return {
    z,
    set(ang, lift = 0) {
      const k = 1 + 0.035 * lift;
      for (const i of it) {
        const p = spin(CP[i.c], c0, ang, k);
        i.a.setAttribute('transform', `translate(${f1(p[0])} ${f1(p[1])}) rotate(${f1(ang)}) scale(${k})`);
        i.b.setAttribute(
          'transform',
          `translate(${f1(p[0] + p[0] * 0.035 * lift + 3 * lift)} ${f1(p[1] + p[1] * 0.035 * lift + 9 * lift)}) rotate(${f1(ang)})`,
        );
        if (i.m) i.m.setAttribute('transform', `translate(${f1(p[0])} ${f1(p[1])})`);
      }
      PLATE[z].setAttribute('transform', `rotate(${f1(ang)} ${f1(c0[0])} ${f1(c0[1])})`);
      SHW[z]?.setAttribute('transform', `rotate(${f1(ang * 0.92)} ${f1(c0[0])} ${f1(c0[1])})`);
      if (S.zone === z) golem.pose(ang * 0.28 * (lift ? 1 : 0.5), 1 + 0.03 * lift);
    },
    done() {
      sh.remove();
      g.remove();
      gm.remove();
      PLATE[z].removeAttribute('transform');
      SHW[z]?.removeAttribute('transform');
      golem.pose();
      cells.forEach((c) => drawCell(c));
    },
  };
}
async function turnRing(z, dir, after, from) {
  // from: the peek or the drag that already carries part of the turn
  const mv = from ? from.mv : mover(z, dir),
    a0 = from ? from.a : 0;
  if (Math.abs(60 * dir - a0) > 2)
    await anim(Math.abs(60 * dir - a0) * 7, (t) => mv.set(mix(a0, 60 * dir, t * t * (3 - 2 * t)), 1));
  await anim(90, (t) => mv.set(60 * dir + dir * 3 * (1 - t), 1 - t));
  V.e = after.e.slice();
  V.m = after.m.slice();
  if (after.t) V.t = after.t.slice();
  mv.done();
  kick(0.25);
  thud(5);
  sparks(SEAT[z], ZR(z), 10);
}
/* ============ SMALL EFFECTS ============ flat paper, hard edges, few frames */
const fx = $('fx');
function thud(n) {
  const w = [0, n, -n * 0.6, n * 0.3, 0];
  return anim(260, (t, f) => {
    const d = t === 1 ? 0 : w[f % 5];
    for (const i of ['board', 'shade', 'top']) $(i).style.translate = d ? `0 ${d}px` : '';
  });
}
function sparks([x, y], r, n, col = '#ffd98f') {
  const g = G(gAir),
    R = rng(handSeed++),
    q = Array.from({ length: n }, (_, i) => ({ a: ((i + R()) / n) * 6.283, v: 14 + R() * 26, z: 2 + R() * 4 }));
  return anim(340, (t) => {
    clear(g);
    if (t < 1)
      el(
        'path',
        {
          fill: col,
          d: q
            .map((o) =>
              hex(o.z * (1 - t * 0.6), 30, x + Math.cos(o.a) * (r + o.v * t), y + Math.sin(o.a) * (r + o.v * t)),
            )
            .join(''),
        },
        g,
      );
    else g.remove();
  });
}
function blob(c, col, seed) {
  const g = el('g', { transform: `translate(${f1(NODE[c].x)} ${f1(NODE[c].y)})`, 'clip-path': 'url(#hexClip)' }, gMov),
    R = rng(seed),
    k = Array.from({ length: 15 }, () => 0.62 + R() * 0.6),
    p = el('path', { fill: `url(#g${col})` }, g),
    q = el('path', { fill: '#fff', opacity: 0.35 }, g);
  return {
    set(t) {
      const r = s * 1.75 * t,
        o = k.map((v, i) => [r * v * Math.cos((i / 15) * 6.283), r * v * Math.sin((i / 15) * 6.283)]);
      p.setAttribute('d', P(o));
      q.setAttribute('d', P(o.map((a) => [a[0] * 0.45, a[1] * 0.45])));
      q.setAttribute('opacity', 0.5 * (1 - t));
    },
    done() {
      g.remove();
    },
  };
}
async function fill(list, ms = 380) {
  const hard = [],
    off = [];
  const b = list
    .filter(([c, e]) => {
      if (V.flat || !V.t || V.e[c] < 0) return true;
      if (V.e[c] === e) {
        if (!V.t[c]) hard.push(c);
        return false;
      }
      if (V.t[c]) {
        off.push([c, e]);
        return false;
      }
      return true;
    })
    .map(([c, e], i) => ({ c, e, o: blob(c, e, i + handSeed++) }));
  for (const [c, e] of off) sparks(CP[c], 20, 7, LIT[e]);
  if (off.length) say(`${ESS[V.e[off[0][0]]]} II throws it off`);
  if (hard.length) harden(hard, ms);
  await anim(ms, (t) => b.forEach((x) => x.o.set(t)));
  b.forEach((x) => {
    Sim.layOn(V, x.c, x.e);
    x.o.done();
    drawCell(x.c);
  });
}
/** the same colour again: a flash, and the gel stands there as stone */
async function harden(cells, ms) {
  const g = G(gAir),
    w = cells.map((c) => el('path', { d: hex(s * 0.86, 0, ...CP[c]), fill: '#fff6e0', opacity: 0 }, g));
  say(`it hardens: ${ESS[V.e[cells[0]]]} II`);
  await anim(ms * 0.4, (t) => w.forEach((n) => n.setAttribute('opacity', f1(0.85 * t))));
  for (const c of cells) {
    Sim.layOn(V, c, V.e[c]);
    drawCell(c);
  }
  thud(3);
  await anim(ms * 0.6, (t) => w.forEach((n) => n.setAttribute('opacity', f1(0.85 * (1 - t)))));
  g.remove();
}
function flakes(cells, cols) {
  const g = G(gAir),
    R = rng(handSeed++),
    q = [];
  cells.forEach((c, j) => {
    for (let i = 0; i < 9; i++)
      q.push({
        x: CP[c][0] + (R() - 0.5) * 54,
        y: CP[c][1] + (R() - 0.5) * 48,
        vx: (R() - 0.5) * 70,
        vy: -30 - R() * 60,
        r: 3 + R() * 8,
        a: R() * 360,
        col: cols[j] >= 0 ? GEL[cols[j]] : '#17111b',
      });
  });
  return anim(620, (t) => {
    clear(g);
    if (t === 1) return g.remove();
    for (const f of q)
      el(
        'path',
        {
          fill: f.col,
          opacity: t > 0.75 ? 0.5 : 1,
          d: P(
            hexp(f.x + f.vx * t, f.y + f.vy * t + 330 * t * t, f.r * (1 - t * 0.4), f.a + t * 200).filter(
              (_, i) => i !== 2,
            ),
          ),
        },
        g,
      );
  });
}
const flameD = (w, h, R) => {
  const a = () => (R() - 0.5) * w * 0.3;
  return `M${f1(-w / 2)} 6C${f1(-w * 0.62)} ${f1(-h * 0.34)} ${f1(-w * 0.3 + a())} ${f1(-h * 0.42)} ${f1(-w * 0.34 + a())} ${f1(-h * 0.74)}C${f1(-w * 0.1)} ${f1(-h * 0.6)} ${f1(-w * 0.06)} ${f1(-h * 0.66)} ${f1(a())} ${f1(-h)}C${f1(w * 0.16)} ${f1(-h * 0.68)} ${f1(w * 0.2)} ${f1(-h * 0.56)} ${f1(w * 0.3 + a())} ${f1(-h * 0.8)}C${f1(w * 0.34)} ${f1(-h * 0.42)} ${f1(w * 0.64)} ${f1(-h * 0.3)} ${f1(w / 2)} 6Z`;
};
function fire(p, pts, ms, w = 62, h = 74) {
  const g = G(p),
    R = rng(handSeed++);
  return anim(ms, (t) => {
    clear(g);
    if (t === 1) return g.remove();
    const k = t < 0.2 ? t / 0.2 : t > 0.7 ? (1 - t) / 0.3 : 1;
    for (const [x, y] of pts) {
      const q = el('g', { transform: `translate(${f1(x)} ${f1(y + 24)})` }, g);
      [
        ['#cf5a1c', 1],
        ['#ff8a35', 0.72],
        ['#ffe3a6', 0.42],
      ].forEach(([c, z]) => el('path', { d: flameD(w * z, h * z * k, R), fill: c }, q));
    }
  });
}
function motes(from, n) {
  const g = G(gAir),
    R = rng(handSeed++),
    q = Array.from({ length: Math.min(n, 16) }, (_, i) => ({
      a: from[i % from.length],
      d: R() * 0.35,
      o: (R() - 0.5) * 70,
    }));
  return anim(560, (t) => {
    clear(g);
    if (t === 1) return g.remove();
    el(
      'path',
      {
        fill: '#ffe0a0',
        d:
          q
            .map((m) => {
              const u = Math.max(0, Math.min(1, (t - m.d) / 0.62)),
                v = u * u;
              return u >= 1 ? '' : hex(6 - 2 * u, 30, mix(m.a[0], 0, v) + m.o * Math.sin(u * 3.14), mix(m.a[1], 0, v));
            })
            .join('') || 'M0 0',
      },
      g,
    );
  });
}
/** the slide is projected: shafts of its own colour run from the lit cells to the ring */
function shafts(n, cells, cols) {
  const g = el('g', { style: 'mix-blend-mode:screen' }, fx),
    from = n.cells.map((c) => {
      const q = spin(cq(c.j), [0, 0], n.deg);
      return [n.p.x + (100 + q[0]) * n.p.k, n.p.y + (138 + q[1]) * n.p.k];
    });
  return {
    run: (ms) =>
      anim(ms, (t, f) => {
        clear(g);
        cells.forEach((c, j) => {
          const a = from[j],
            b = W2(CP[c]),
            u = Math.min(1, t * 2.2),
            e = [mix(a[0], b[0], u), mix(a[1], b[1], u)],
            d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
            nx = -(b[1] - a[1]) / d,
            ny = (b[0] - a[0]) / d,
            w = mix(12, 36, u);
          for (const [k, o] of [
            [1, 0.42],
            [0.45, 0.3],
          ])
            el(
              'path',
              {
                d: P([
                  [a[0] + nx * 14 * k, a[1] + ny * 14 * k],
                  [e[0] + nx * w * k, e[1] + ny * w * k],
                  [e[0] - nx * w * k, e[1] - ny * w * k],
                  [a[0] - nx * 14 * k, a[1] - ny * 14 * k],
                ]),
                fill: k === 1 ? GEL[cols[j]] : '#ffe9c8',
                opacity: f % 2 ? o : o * 0.7,
              },
              g,
            );
        });
      }),
    done: () => g.remove(),
  };
}
async function lift(n) {
  await tweenCard(n, { ...n.p, y: n.p.y - 26, a: 0 }, 130);
  n.halo.setAttribute('opacity', 1);
  kick(0.35);
}
function stamp(list) {
  const g = G(gAir),
    q = list.map(([c, m]) => {
      const k = G(g);
      sign(k, m, 0, 0, 44, '#fff3da', 12);
      return { c, k };
    });
  return anim(210, (t) => {
    q.forEach((o) =>
      o.k.setAttribute(
        'transform',
        `translate(${f1(CP[o.c][0])} ${f1(CP[o.c][1])}) scale(${f1(mix(2.4, 1, t * t) * 100) / 100})`,
      ),
    );
    if (t === 1) {
      list.forEach(([c, m]) => {
        V.m[c] = m;
        drawCell(c);
      });
      g.remove();
      thud(4);
    }
  });
}
/** a slide stuck in front of the lamp: it browns, then a hole runs through it */
async function burnCard(n) {
  n.g.setAttribute('class', 'slide next');
  TURN.style.display = 'none';
  const c = el('g', { 'clip-path': 'url(#slideClip)' }, n.fire),
    R = rng(handSeed++),
    k = Array.from({ length: 22 }, () => 0.7 + R() * 0.55),
    P0 = [96 + R() * 20, 120 + R() * 40],
    lv = [
      ['#2a0f06', 46],
      ['#cf5a1c', 26],
      ['#ffb04a', 13],
      ['#fff5dd', 0],
    ].map(([f]) => el('path', { fill: f }, c));
  await anim(760, (t, f) => {
    lv.forEach((p, i) => {
      const r = Math.max(0, 205 * t * t + [34, 20, 9, 0][i] * Math.min(1, t * 4) - 2);
      p.setAttribute(
        'd',
        P(
          k.map((v, j) => {
            const a = (j / 22) * 6.283,
              q = r * (v + (f % 2 ? 0.04 : -0.04) * (j % 2 ? 1 : -1));
            return [P0[0] + q * Math.cos(a), P0[1] + q * 1.2 * Math.sin(a)];
          }),
        ),
      );
    });
    kick(0.5);
  });
  fire(
    fx,
    [
      [n.p.x + 60, n.p.y + 160],
      [n.p.x + 110, n.p.y + 120],
      [n.p.x + 150, n.p.y + 180],
    ],
    340,
    110,
    150,
  );
  await anim(170, (t) => {
    n.g.style.opacity = 1 - t;
  });
  dropCard(n.id);
}
/** iris: the circular sharp cut-in */
const IR = G(fx);
function iris([x, y], r) {
  clear(IR);
  if (r === null) return;
  const { W, H } = LAY[lay];
  el('path', { 'fill-rule': 'evenodd', fill: '#09060b', d: `M0 0H${W}V${H}H0Z` + (r > 0 ? circ(x, y, r) : '') }, IR);
  if (r > 0 && r < 500)
    el(
      'path',
      {
        fill: 'none',
        stroke: '#382f3e',
        'stroke-width': 2.5,
        d: SIX.map((k) => {
          const a = (k * 60 * Math.PI) / 180,
            b = a + 0.95;
          return `M${f1(x + r * Math.cos(a))} ${f1(y + r * Math.sin(a))}L${f1(x + (r + 640) * Math.cos(b))} ${f1(y + (r + 640) * Math.sin(b))}`;
        }).join(''),
      },
      IR,
    );
}
/* ============ THE GOLEM WALKS ============ iris shuts on her, she hops, it opens again */
async function walkGolem(a, b) {
  const A = SEAT[a],
    Z = SEAT[b];
  living++;
  golem.look('D', Z[0] > A[0] ? -1 : 1);
  telegraphShow(0.3);
  await anim(130, (t) => {
    putZone(A, mix(ZR(a), 36, t));
    golem.pose(0, 1 + 0.1 * t);
  });
  const sh = el('ellipse', { rx: 26, ry: 10, fill: '#09060b', opacity: 0.45 });
  gAir.insertBefore(sh, null);
  if (a < 4) HUB[a].style.opacity = 1;
  else {
    V.zone = -1;
    hubOpen(V.open);
  }
  const d = Math.sign(Z[0] - A[0]) || (Z[1] > A[1] ? -1 : 1);
  await anim(400, (t) => {
    const x = mix(A[0], Z[0], t),
      y = mix(A[1], Z[1], t),
      h = Math.sin(t * Math.PI) * 58;
    sh.setAttribute('cx', f1(x));
    sh.setAttribute('cy', f1(y + 30));
    putGolem([x, y - h], 1 + 0.22 * Math.sin(t * Math.PI));
    golem.pose(d * 16 * Math.cos(t * Math.PI), 0.93);
    putZone([x, y - h], 36 + 8 * Math.sin(t * Math.PI));
  });
  sh.remove();
  if (b < 4) HUB[b].style.opacity = 0;
  putGolem(Z, 1);
  V.zone = b;
  golem.look();
  hubOpen(V.open);
  kick(0.22);
  thud(4);
  sparks(Z, 36, 9);
  await anim(230, (t) => {
    golem.pose(0, t < 1 ? 1.14 - 0.14 * t : 1);
    putZone(Z, mix(40, ZR(b), back(t)));
  });
  telegraph();
  telegraphShow(1);
}
