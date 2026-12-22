// Part of the page's main script: the build joins these files, in the order of src/index.html, into one classic <script>, so
// their top-level names are shared globals (S, V, act, busy, …). Keep that order when moving code between them.
/* ============ PREVIEWS ============ drawn over the golem's zone in Faust's hand; text never lands on the board */
let pv = null,
  peek = null,
  hoverT = 0,
  attract = 0;
const words = ['no', 'one', 'two', 'three', 'four', 'five', 'six'],
  SIDE = {
    wide: [
      [258, -246, [114, -196], [246, -258]],
      [262, -176, [208, -102], [250, -182]],
      [262, 118, [112, 212], [250, 124]],
      [-470, -186, [-236, -100], [-308, -170]],
      [262, -222, [104, -92], [250, -232]],
    ],
    tall: [0, 1, 2, 3, 4].map((z) => [
      136,
      232,
      [
        [118, -140],
        [236, 92],
        [112, 220],
        [-150, 120],
        [88, 88],
      ][z],
      [150, 206],
    ]),
  };
const wrap = (t, n) =>
  t.split(' ').reduce(
    (o, w) => {
      const l = o.length - 1;
      if (o[l] && (o[l] + ' ' + w).length > n) o.push(w);
      else o[l] = o[l] ? o[l] + ' ' + w : w;
      return o;
    },
    [''],
  );
function notes(lines, z = S.zone, arrowed = true) {
  // lines beside the board, an arrow back to the zone. On the right they stay clear of the Notes sheet
  const tight = lay === 'wide' && z !== 3,
    ns = [];
  const [x, y, a, b] = SIDE[lay][z];
  lines
    .filter(Boolean)
    .flatMap((t, i) => wrap(t, (i ? 23 : 18) - (tight ? 4 : 0)).map((u) => [u, i]))
    .forEach(([t, i], k) => {
      const n = el(
        'text',
        { class: 'hand', x, y: y + k * 30, 'font-size': i ? 28 : 35, transform: `rotate(-3 ${x} ${y})` },
        gInk,
      );
      n.textContent = t;
      ns.push([n, i ? 28 : 35]);
    });
  const wide = tight ? Math.max(...ns.map(([n]) => n.getBBox().width)) : 0;
  if (wide > 184) ns.forEach(([n, f]) => n.setAttribute('font-size', f1((f * 184) / wide)));
  if (arrowed && lay === 'wide')
    scribble(gInk, arrow([a, [(a[0] + b[0]) / 2 + (z === 3 ? -2 : 12), (a[1] + b[1]) / 2 + 14], b]));
}
function clearInk() {
  if (pv && pv.type === 'freeze') putLight(V.light);
  clear(gInk);
  clear(gMark);
  gInk.classList.remove('bb');
  $('fsay').textContent = '';
  gDim.setAttribute('opacity', 0.34);
  telegraphShow(1);
  for (const n of Object.values(CARD)) n.hintG && clear(n.hintG);
}
const telegraphShow = (o) => {
  gTele.style.opacity = o;
};
function unpeek(now) {
  const k = peek;
  if (!k) return;
  peek = null;
  if (now) {
    k.mv.done();
    return;
  }
  k.off = true;
  anim(130, (t) => k.mv.set(mix(k.a, 0, out(t)), 1 - t)).then(() => {
    k.mv.done();
  });
}
function preview(cmd) {
  clearInk();
  if (peek && !(cmd && cmd.type === 'rotate' && cmd.dir === peek.dir)) unpeek();
  pv = cmd;
  if (!cmd) return atRest();
  if (cmd.type === 'move' && cmd.to == null) {
    const w = Sim.blocked(S, { type: 'move', to: neighbours()[0] });
    if (w) return refuse(w);
    gDim.setAttribute('opacity', 0.4);
    neighbours().forEach((z) => scribble(gInk, [arc(SEAT[z], 36, -100, 268, 13)], { w: 4 }));
    notes(['where to?', !Sim.learnt(S, 'flames') ? '' : S.acts ? 'costs a flame' : 'the first step is free']);
    return ghosts(Sim.forecast(S));
  }
  const p = Sim.preview(S, cmd);
  if (p.why) return refuse(p.why);
  gDim.setAttribute('opacity', 0.4);
  const z = S.zone,
    st = S.front && S.stones[S.front],
    f = p.end || null;
  if (f) f.say = cmd.type !== 'move';
  ghosts(f, p.dm);
  const cost = !Sim.learnt(S, 'flames') ? '' : p.cost ? 'costs a flame' : 'free',
    cold =
      p.miss && cmd.type === 'purge'
        ? [`${p.miss.draw} come up:`, p.miss.percent === 0 ? 'one will surely fit' : `${p.miss.percent}% nothing fits`]
      : [];
  switch (cmd.type) {
    case 'cycle': {
      if (p.kind === 'spill') {
        const ups = (p.got || []).filter((q) => q === 'up').length,
          held = (p.got || []).filter((q) => q === 'held').length;
        p.cells.forEach((c, j) => {
          if (p.got?.[j] === 'held' || p.got?.[j] === 'same') {
            scribble(gInk, [hexLoop(...CP[c], s * 0.9)], { col: LIT[st.cols[j]], w: 2 });
            return;
          }
          scribble(gInk, [hatch(...CP[c], s * 0.74)], { col: LIT[st.cols[j]], w: 6, j: 2.4, op: 0.92 });
          scribble(gInk, [hexLoop(...CP[c], s * 0.9)], { col: LIT[st.cols[j]], w: 3 });
        });
        const hurt = p.cells.some((c) => Sim.isHeart(c) && S.e[c] >= 0 && S.e[c] !== st.cols[0]);
        notes([
          `${ESS[st.cols[0]]} runs in`,
          ups ? `${ups} will harden to II` : held || !Sim.learnt(S, 'match') ? '' : 'no match, just a spill',
          held ? `${held} II won’t take it` : '',
          hurt && !S.goal ? 'into the Crucible too?!' : '',
        ]);
      } else {
        outline(p.cells);
        const x = {
          kindle: `+${p.fx.amount} heat on top`,
          vein: `${p.fx.amount} metals fall in`,
          gleam: `+${p.fx.amount} Glow`,
          gold: `${p.fx.amount} metals turn to Gold`,
        }[p.fx.kind];
        notes([
          p.kind === 'double' ? 'Gold!!' : `these ${words[p.cells.length]} go!`,
          p.kind === 'double' ? 'colours and metals' : '',
          x,
          ...cold,
        ]);
        const n = CARD[S.front];
        if (lay === 'wide') {
          const t = el(
            'text',
            { class: 'hand', x: 262, y: 226, 'font-size': 30, transform: 'rotate(3 262 226)' },
            gInk,
          );
          t.textContent = 'same shape!';
          scribble(
            gInk,
            arrow(
              z === 1
                ? [
                    [212, 118],
                    [214, 190],
                    [176, 244],
                    [132, 270],
                  ]
                : [
                    [256, 222],
                    [214, 240],
                    [176, 256],
                    [132, 270],
                  ],
            ),
          );
        }
      }
      if (p.dg) $('fsay').textContent = `+${p.dg} Glow`;
      break;
    }
    case 'burn':
      p.cells.forEach((c, j) => {
        if (st.metals[j] >= 0) {
          const [x, y] = CP[c];
          el('path', { d: hex(s * 0.84, 0, x, y), fill: '#1a0d06', opacity: 0.5 }, gInk);
          sign(gInk, st.metals[j], x, y, 50, 'var(--hand)', 10);
          scribble(gInk, [hexLoop(x, y, s * 0.88)], { col: '#ff8a4a' });
        }
      });
      notes([
        `${MET[st.metals[0]]}, burnt in`,
        {
          kindle: `and +${p.fx.amount} heat!`,
          vein: `${p.fx.amount} more fall in`,
          gleam: `and ${p.fx.amount} Glow!`,
          gold: `${words[p.fx.amount]} of them turn to Gold!`,
        }[p.fx.kind],
        'and the stone is gone',
      ]);
      break;
    case 'pass':
      notes(
        Sim.RULES[S.rules]?.push
          ? ['push it down', 'it swaps with one of the next two', 'the turn ends']
          : ['not this one', 'let the turn go'],
        z,
        false,
      );
      break;
    case 'move': {
      const a = SEAT[z],
        b = SEAT[cmd.to],
        m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 44];
      const gg = golemDisc(gInk);
      gg.g.setAttribute('transform', `translate(${f1(b[0])} ${f1(b[1])})`);
      gg.g.setAttribute('opacity', 0.62);
      scribble(
        gInk,
        arrow([
          a[0] < b[0] ? [a[0] + 24, a[1] - 26] : [a[0] - 24, a[1] - 26],
          m,
          [b[0] + (a[0] < b[0] ? -22 : 22), b[1] - 36],
        ]),
      );
      scribble(gInk, [arc(b, ZR(cmd.to) - 2, -90, 275, 22)], { w: 4, j: 2.6 });
      const d = S.walkers.find((w) => w.daimon && w.ring === cmd.to && S.m[nextCell(w)] >= 0),
        l = S.walkers.find((w) => w.daimon && w.ring === z && S.m[nextCell(w)] >= 0);
      notes(
        [
          d ? `guard the ${MET[S.m[nextCell(d)]]}!` : cmd.to === 4 ? 'to the Crucible' : 'go here?',
          l ? `then the ${MET[S.m[nextCell(l)]]} is lost` : '',
          cost,
        ],
        cmd.to,
      );
      break;
    }
    case 'rotate': {
      telegraphShow(0.25);
      if (!peek) {
        const mv = mover(z, cmd.dir),
          k = (peek = { mv, dir: cmd.dir, a: 0 });
        anim(190, (t) => {
          if (!k.off && peek === k) {
            k.a = 60 * cmd.dir * out(t);
            mv.set(k.a, 1);
          }
        });
      }
      const c = SEAT[z];
      scribble(gInk, arrow(cmd.dir > 0 ? arc(c, 122, -62, 14) : arc(c, 122, -118, -194)), { w: 4.4 });
      const F = p.formed.find((q) => q.zone === 4) || p.formed[0],
        was = Sim.zoneSeals(S, 4)[0],
        now = Sim.zoneSeals(p.after, 4)[0],
        rk = (q) => (q ? ['corona', 'hexalpha', 'trivium', 'chain', 'triad', 'opposite'].indexOf(q.seal) : 9);
      if (F)
        F.c.slots
          .map((i) => Sim.cellAt(F.zone, i))
          .forEach((q) => scribble(gInk, [hexLoop(...CP[q], s * 0.95)], { w: 4.2 }));
      if (p.locked.length)
        for (const q of p.locked) scribble(gInk, [arc(CP[q], 30, -110, 262, 12)], { col: '#fff', w: 3.2 });
      notes([
        F ? `${cap(F.c.seal)}!` : rk(now) > rk(was) ? 'that breaks the Crucible!' : 'like so?',
        F && F.zone === 4 ? 'right in the Crucible' : '',
        p.locked.length
          ? `the ${MET[p.after.m[p.locked[0]]]} locks in`
          : z === 4 && !S.open
            ? 'the metals stay put'
            : '',
        cost,
      ]);
      break;
    }
    case 'open':
      scribble(gInk, [hexLoop(0, 0, s * 1.06)], { w: 5 });
      notes(['open it up?', 'it chases the machine', 'and its metals turn', cost]);
      break;
    case 'purge':
      outline(p.seal);
      p.burned.forEach((c) => {
        const [x, y] = CP[c];
        scribble(gInk, cross(x, y, 24), { col: p.heartHit.includes(c) ? '#ff6a3a' : '#ffe0b0', w: 5 });
      });
      notes([
        `burn the ${cap(p.name)}!`,
        `${words[p.pays]} hexes: +${p.pays * Sim.K.PURGE} heat`,
        p.dg ? `the Machine is hot: +${p.dg} Glow` : '',
        p.heartHit.length ? 'the Crucible bleeds too!' : '',
        ...cold,
      ]);
      break;
    case 'freeze': {
      const q = p.freeze;
      if (!q) {
        notes(['nothing in there to freeze!', 'a Sleeper wasted']);
        break;
      }
      q.best.slots
        .map((i) => HEART[i])
        .forEach((c) => scribble(gInk, [hexLoop(...CP[c], s * 0.95)], { col: '#ede5f2', w: 4.2 }));
      const a = Math.min(15, ribAt(S.light + q.lo)),
        b = Math.min(15, ribAt(S.light + q.hi));
      HOLE.forEach((h, i) => {
        if (i + 1 > ribAt(S.light) && i < b) h.n.setAttribute('opacity', i < a - 0.5 ? 0.62 : 0.3);
      });
      const r = !q.best.unknown && Sim.radiance(S, q.best, S.table);
      notes([
        `${cap(q.best.seal)}!`,
        r ? `${r.glow} Glow × ${r.refr} Refraction` : 'Glow × Refraction:',
        `${r && r.radiance !== r.glow * r.refr ? '× Gold: ' : r ? '= ' : ''}${q.lo === q.hi ? q.lo : q.lo + ' to ' + q.hi} Radiance`,
        q.best.unknown
          ? `${words[q.best.unknown]} ${q.best.unknown > 1 ? 'signs' : 'sign'} unknown`
          : 'I know every sign',
        S.warmth < 0 ? 'the cold makes it brighter' : '',
      ]);
      break;
    }
  }
}
/** a seal's name on screen (code ids stay: opposite, trivium) */
const SEALN = { opposite: 'Axis', trivium: 'Triaxis' },
  cap = (t) => SEALN[t] ?? t[0].toUpperCase() + t.slice(1),
  /** the rules' reasons speak of the heart; the screen calls it the Crucible */
  crucible = (t) => String(t).replace(/heart/g, 'Crucible').replace(/Heart/g, 'Crucible');
function refuse(t) {
  pv = { refused: 1 };
  notes([crucible(t)], S.zone, false);
  ghosts(Sim.forecast(S));
}
function hover(id, z) {
  clearTimeout(hoverT);
  if (busy || S.phase !== 'play') return;
  attract = 0;
  if (id && !rearm) return;
  hoverT = setTimeout(
    () => {
      if (busy || drag) return;
      if (!id) {
        if (!armed) preview(null);
        else preview({ type: 'move', to: null });
        return;
      }
      preview(id === 'move' ? { type: 'move', to: z ?? null } : CMD[id]());
    },
    id ? 60 : 90,
  );
}
function press(id) {
  if (busy) return;
  if (id === 'move') {
    armed = !armed;
    labels();
    preview(armed ? { type: 'move', to: null } : null);
    return;
  }
  act(CMD[id]());
}
setInterval(() => {
  if (!RM && gInk.firstChild) gInk.classList.toggle('bb');
}, 190);
