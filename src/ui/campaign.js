// The campaign: one new thing a chapter, a level won opens the next. One classic <script> block after extras.js. The
// ladder is campaign/chapters.js, the boards are campaign/levels.js; a level's terms live in its state (rules.js).
// Names here are consts: a function declared in a block would replace the page's global of that name (card, …).
{
  const Q = (id) => document.getElementById(id),
    PARTS = [...new Set(CHAPTERS.flatMap((c) => c.shows))],
    chapterOf = (i) => CHAPTERS.findIndex((c) => c.id === LEVELS[i].chapter),
    inChapter = (i) => LEVELS.flatMap((l, k) => (l.chapter === LEVELS[i].chapter ? [k] : [])),
    /** the old film before a chapter */
    FILMS = { freeze: 0, match: 2, glow: 1, daimons: 3 };
  /* ---- how far: the number of levels won, in order ---- */
  let won = 0,
    at = null;
  try {
    won = Math.min(LEVELS.length, +localStorage.getItem('helwich-won') || 0);
  } catch {}
  const keep = (n) => {
    won = Math.max(won, n);
    try {
      localStorage.setItem('helwich-won', won);
    } catch {}
  };
  /* ---- the bar under the stage ---- */
  const lbar = document.createElement('div');
  lbar.id = 'lbar';
  lbar.innerHTML =
    '<b></b><span id="ldots" aria-hidden="true"></span><p id="lgoal" aria-live="polite"></p><span id="lturn"></span><button id="lmap">Levels' +
    keycap('lmap') +
    '</button><button id="lagain">Try again' +
    keycap('lagain') +
    '</button>';
  Q('strip').prepend(lbar);
  /** what the rules leave open about a goal's Seal: the drawing shows one way of many */
  const ANY = {
    chain: 'any colour, any way round',
    triad: 'any colour, any way round',
    corona: 'any colour',
    hexalpha: 'any two colours',
  };
  const article = (seal) => (/^[aeiou]/i.test(cap(seal)) ? 'an ' : 'a ') + cap(seal),
    goalText = (s) =>
      s.goal?.seal
        ? `Make ${article(s.goal.seal)} in the Crucible, ${ANY[s.goal.seal]}`
        : s.goal?.machine
          ? `Bring the Machine to ${s.goal.machine} Heat`
          : s.goal?.kept
            ? `Freeze ${article(s.goal.kept)} and Keep it, ${ANY[s.goal.kept]}`
            : `Give ${Sim.barOf(s).toLocaleString('en')} Radiance`,
    sealArt = (s) => {
      const k = s.goal?.seal ?? s.goal?.kept;
      return k ? EXTRAS.mini(k) : '';
    };
  const tell = () => {
    const c = chapterOf(at),
      left = Sim.dawnOf(S) - S.turn;
    lbar.querySelector('b').textContent = `${c + 1}. ${CHAPTERS[c].title}`;
    Q('ldots').innerHTML = inChapter(at)
      .map((i) => `<i class="${i < won ? 'won' : ''}${i === at ? ' at' : ''}"></i>`)
      .join('');
    Q('lgoal').innerHTML = sealArt(S) + `<span>${goalText(S)}</span>`;
    Q('lturn').textContent = left > 0 ? `Turn ${S.turn} of ${Sim.dawnOf(S)}` : 'Last turn';
    Q('lturn').className = left > 0 ? '' : 'last';
  };
  /* ---- cards: a new chapter, a level won or lost ---- */
  const box = Q('card');
  Q('wrap').appendChild(box);
  /** buttons: [label, what it does]; the first one is lit and takes Enter */
  const card = (html, buttons) => {
    box.innerHTML = `<div>${html}<nav></nav></div>`;
    buttons.forEach(([label, go], i) => {
      const b = document.createElement('button');
      b.textContent = label;
      b.className = i ? '' : 'go';
      b.onclick = () => {
        box.classList.remove('on');
        go();
      };
      box.querySelector('nav').append(b);
    });
    box.classList.add('on');
    box.querySelector('.go').focus({ preventScroll: true });
  };
  const begin = (i) => {
    const c = chapterOf(i),
      first = inChapter(i)[0] === i;
    start(i);
    if (!first) return;
    if (FILMS[CHAPTERS[c].id] !== undefined && i === won && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      EXTRAS.film(FILMS[CHAPTERS[c].id]);
    card(`<small>Chapter ${c + 1} of ${CHAPTERS.length}</small><h3>${CHAPTERS[c].title}</h3><p>${CHAPTERS[c].text}</p>`, [
      ['Begin', () => start(i)],
    ]);
  };
  const start = (i) => {
    at = i;
    const c = chapterOf(i),
      l = LEVELS[i],
      // a level with a goal of its own has no use for the Radiance bar
      shown = shownBy(c).filter((p) => p !== 'light' || !l.state.goal);
    lbar.hidden = false;
    for (const p of PARTS) stage.classList.toggle('no-' + p, !shown.includes(p));
    load({ level: i, hint: '', show: l.show, rot: 0, state: { ...l.state, only: learntBy(c) } });
    tell();
  };
  /** back to a whole night: everything on the panel, no bar */
  const leave = () => {
    at = null;
    lbar.hidden = true;
    for (const p of PARTS) stage.classList.remove('no-' + p);
  };
  const next = () => (at + 1 < LEVELS.length ? begin(at + 1) : map());
  /** act.js calls this when a command is done and the board is at rest */
  globalThis.settled = () => {
    if (at === null) return;
    tell();
    if (Sim.won(S)) {
      const ch = inChapter(at),
        done = ch.at(-1) === at,
        fresh = at >= won;
      keep(at + 1);
      tell();
      busy = true;
      Snd.play(done && fresh ? 'unlock' : 'levelwin');
      const c = CHAPTERS[chapterOf(at)],
        all = at === LEVELS.length - 1;
      setTimeout(
        () =>
          card(
            all
              ? '<h3>The dark holds off</h3><p>You know everything Faust knows. The nights are yours now.</p>'
              : done
                ? `<h3>${c.title}: learnt</h3><p>Next: ${CHAPTERS[chapterOf(at + 1)].title}.</p>`
                : `<h3>Done</h3><p>${ch.length - 1 - ch.indexOf(at)} more to master ${c.title}.</p>`,
            all
              ? [
                  ['Play a night', () => EXTRAS.night()],
                  ['Levels', map],
                ]
              : [
                  [done ? 'Next chapter' : 'Next level', next],
                  ['Play it again', () => start(at)],
                ],
          ),
        FAST ? 0 : 650,
      );
    } else if (S.phase === 'over') {
      const why = {
        stop: 'The Crucible went below −2 and stopped.',
        dawn: `The turns ran out. ${goalText(S)}.`,
        resets: 'No Sleepers left to spend.',
      }[S.end];
      card(`<h3>Not yet</h3><p>${why}</p>`, [
        ['Try again', () => start(at)],
        ['Levels', map],
      ]);
    }
  };
  /* ---- all levels ---- */
  const map = () => {
    EXTRAS.overlay(
      'menu',
      `<h3>Levels</h3><ol id="levels">${CHAPTERS.map((c, k) => {
        const ls = LEVELS.flatMap((l, i) => (l.chapter === c.id ? [i] : [])),
          open = ls[0] <= won;
        return `<li class="${open ? '' : 'shut'}"><span>${k + 1}. ${open ? c.title : '…'}</span>${ls
          .map(
            (i, n) =>
              `<button data-l="${i}" class="${i < won ? 'won' : ''}" ${i > won ? 'disabled' : ''} aria-label="${open ? c.title : 'Locked'}, level ${n + 1}${i < won ? ', won' : ''}">${n + 1}</button>`,
          )
          .join('')}</li>`;
      }).join('')}</ol>`,
    );
    Q('levels').onclick = (e) => {
      const b = e.target.closest('[data-l]');
      if (!b) return;
      Q('menu').classList.remove('on');
      begin(+b.dataset.l);
    };
  };
  Q('lmap').onclick = map;
  const again = () => {
    if (at !== null && !document.querySelector('.ov.on')) start(at);
  };
  Q('lagain').onclick = again;
  globalThis.CAMPAIGN = {
    map,
    leave,
    begin,
    /** where the player left off */
    resume: () => begin(Math.min(won, LEVELS.length - 1)),
    get done() {
      return won >= LEVELS.length;
    },
    get at() {
      return at;
    },
  };
  document.fonts.ready.then(() => {
    fit();
    if (location.hash === '#night') EXTRAS.night();
    else CAMPAIGN.resume();
  });
}
