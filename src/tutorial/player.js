// Part of the page's one module script: the build joins subtitles.js, player.js and port.js, in that order, into one
// <script type="module">. They use each other's names directly; there are no imports between them.
// @ts-check
/* Helwich V2 tutorial: reads the script, checks it, plays it. No packages.
   Check:    node look/tutorial.mjs ["<script.md>"]      every step runs on conformance/reference.mjs, the rules of Backend Spec v7
   In a page: play(parse(md), port)                      the port is the only thing that knows the mock, or later the real panel */

export const SCRIPT = '🕂 Helwich V2 - Tutorial Script.md';
const ZONES = ['north', 'east', 'south', 'west', 'heart'],
  ESS = ['purple', 'cyan', 'yellow'],
  MET = ['lead', 'iron', 'copper', 'gold'];
const HEART = [3, 11, 10, 12, 20, 19],
  WALK = [
    [0, 1, 2, 4, 5],
    [0, 1, 2, 3],
    [1, 2, 3, 4, 5],
    [0, 3, 4, 5],
  ],
  MAX = 58,
  MAX_RU = 64,
  FACTS = [
    'light',
    'glow',
    'gain',
    'lost',
    'heat',
    'odds',
    'offers',
    'resets',
    'left',
    'dawn',
    'bar',
    'freeze',
    'stop',
    'fell',
  ];
const TARGETS = [
  'eye',
  'ribbon',
  'heart',
  'seal',
  'ring',
  'share',
  'cells',
  'golem',
  'machine',
  'warmth',
  'glow',
  'dawn',
  'pips',
  'notes',
  'slide',
  'deck',
  'offers',
  'walker',
  'next',
];
/** words of ours, not the player's: they never reach a caption */
const META =
  /\b(opp|prc|opportunis\w*|precision|playstyle|style|mill|greed\w*|careful|strateg\w*|optimal|draft|boil count)\b/i;

/* ---------- the script ---------- */
/** "cycle 3" -> a backend command (Backend Spec § 6). purge burns the seal that pays most unless colours are named */
function command(w) {
  const [t, a] = w,
    z = ZONES.indexOf(a);
  if (t === 'move' && z >= 0) return { type: 'move', to: z };
  if (t === 'rotate' && /^c?cw$/.test(a)) return { type: 'rotate', dir: a === 'cw' ? 1 : -1 };
  if ((t === 'cycle' || t === 'burn') && /^[0-5]$/.test(a)) return { type: t, rot: +a };
  if (t === 'turn' && /^[0-5]$/.test(a)) return { type: 'turn', rot: +a };
  if (t === 'pick' && /^[1-4]$/.test(a)) return { type: 'pick', i: +a - 1 };
  if (t === 'freeze' && /^(sacrifice|keep|empty)$/.test(a)) return { type: 'freeze', choice: a };
  if (t === 'purge') return { type: 'purge', cols: w.slice(1).map((c) => ESS.indexOf(c)) };
  return t === 'open' || t === 'pass' ? { type: t } : null;
}
const BASE = () => ({
  v: 7,
  seed: 0,
  phase: 'play',
  end: null,
  turn: 1,
  resets: 3,
  light: 0,
  e: Array(24).fill(-1),
  m: Array(24).fill(-1),
  zone: 0,
  machine: 6,
  warmth: 15,
  open: 0,
  acts: 0,
  sinceFreeze: 0,
  boils: 0,
  glow: 0,
  walkers: [],
  stones: {},
  nextId: 9,
  draw: [],
  discard: [],
  front: null,
  offers: [],
  pickEndsTurn: 0,
  table: [0, 1, 2, 3].map(() => [1, 1, 1]),
  revealed: [0, 1, 2, 3].map(() => [0, 0, 0]),
  rng: 1,
});
function boardLine(s, k, a, err) {
  const z = ZONES.indexOf(k);
  if (z >= 0 && z < 4) {
    if (a.length !== 6) return err(`${k} needs six hexes`);
    a.forEach((h, i) => {
      s.e[z * 6 + i] = 'pcy'.indexOf(h[0]);
      s.m[z * 6 + i] = 'LICG'.indexOf(h[1]);
    });
    return;
  }
  if (['turn', 'resets', 'light', 'machine', 'warmth', 'glow', 'boils', 'rng', 'sinceFreeze', 'front'].includes(k)) {
    s[k] = +a[0];
    return;
  }
  if (k === 'stands') s.zone = ZONES.indexOf(a[0]);
  else if (k === 'draw' || k === 'discard') s[k] = a.map(Number);
  else if (k === 'sleeper' || k === 'daimon') {
    const ring = ZONES.indexOf(a[1]),
      at = +a[2],
      ptr = WALK[ring]?.indexOf(+a[3]);
    if (!(ptr >= 0)) return err(`${k}: <colour> <ring> <slot it stands on> <slot it goes to>`);
    s.walkers.push({
      ring,
      ptr,
      col: ESS.indexOf(a[0]),
      dir: a[4] === 'ccw' ? -1 : 1,
      daimon: k === 'daimon' ? 1 : 0,
      at: ring * 6 + at,
    });
  } else if (k === 'table') s.table[MET.indexOf(a[0])] = a.slice(1).map((x) => ['low', 'mid', 'high'].indexOf(x));
  else if (k === 'known')
    a.forEach((p) => {
      const [m, e] = p.split('-');
      s.revealed[MET.indexOf(m)][ESS.indexOf(e)] = 1;
    });
  else if (k === 'stone') {
    const shape = { opposite: 2, chain: 3, triad: 3 }[a[1]];
    s.stones[a[0]] = {
      id: +a[0],
      seal: a[1],
      cols: Array(shape).fill(ESS.indexOf(a[2])),
      metals: Array(shape).fill(MET.indexOf(a[3])),
      cycled: 0,
    };
  } else err(`no board line called ${k}`);
}
/** @returns {{ boards: Record<string, any>, chapters: { title: string, steps: any[] }[], errors: string[] }} */
export function parse(md) {
  const boards = {},
    chapters = [],
    errors = [],
    sets = {};
  let mode = '',
    name = '';
  md.split(/\r?\n/).forEach((raw, i) => {
    const err = (t) => errors.push(`line ${i + 1}: ${t}`),
      f = raw.match(/^```(\w*)\s*(.*)$/);
    if (f) {
      if (mode) {
        mode = '';
        return;
      }
      mode = f[1] || 'other';
      name = f[2].trim();
      if (mode === 'board') {
        const [n, , from] = name.split(/\s+/);
        name = n;
        boards[n] = structuredClone(boards[from || 'all'] || BASE());
      }
      if (mode === 'lesson') chapters.push({ title: name, steps: [] });
      if (mode === 'set') sets[name] = {};
      return;
    }
    if (mode !== 'board' && mode !== 'lesson' && mode !== 'set') return;
    const line = raw
      .replace(/\s+#.*$/, '')
      .replace(/^#.*$/, '')
      .trim();
    if (!line) return;
    if (mode === 'board') {
      const [k, ...a] = line.split(/\s+/);
      boardLine(boards[name], k, a, err);
      return;
    }
    if (mode === 'set') {
      const m = line.match(/^(\S+)\s+"?(.*?)"?$/);
      if (m) sets[name][m[1]] = m[2];
      return;
    }
    const [text = '', hint = ''] = [...line.matchAll(/"([^"]*)"/g)].map((m) => m[1]),
      [kind, ...w] = line
        .replace(/"[^"]*"/g, '')
        .trim()
        .split(/\s+/),
      keys = [...(text + hint).matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
    for (const k of keys) if (!FACTS.includes(k)) err(`nothing fills {${k}}`);
    if (/\d/.test(text.replace(/\{[^}]*\}/g, ''))) err('a number typed by hand: use {light}, {gain}, {odds}, ...');
    if (kind === 'ru') {
      const st = chapters.at(-1).steps.at(-1);
      if (!st?.text) return err('ru belongs under a line with a caption');
      if (text.length > MAX_RU) err(`Russian line over ${MAX_RU} characters`);
      if (
        [...st.text.matchAll(/\{(\w+)\}/g)]
          .map((m) => m[1])
          .sort()
          .join() !== keys.sort().join()
      )
        err('the Russian line shows other numbers than the English one');
      if (!!hint !== !!st.hint) err('the second text is there in one language only');
      st.ru = text;
      st.hintRu = hint;
      return;
    }
    const st = { kind, text, hint, line: i + 1 };
    if (kind === 'board') st.board = w[0];
    else if (kind === 'look') {
      st.at = w;
      for (const t of w) if (t !== '>' && !TARGETS.includes(t.split(':')[0])) err(`nothing called ${t} to look at`);
      if (!text) err('look needs a caption');
    } else if (['show', 'you', 'auto'].includes(kind)) {
      st.cmd = command(w);
      if (!st.cmd) err(`can't read the command "${w.join(' ')}"`);
    } else if (kind === 'expect') st.want = Object.fromEntries(w.map((x) => x.split('=')));
    else if (kind !== 'mark' && kind !== 'back') err(`no step called ${kind}`);
    if (text.length > MAX) err(`caption over ${MAX} characters`);
    if (META.test(text)) err(`"${text.match(META)[0]}" is our word, not the player's`);
    chapters.at(-1).steps.push(st);
  });
  for (const c of chapters)
    for (const st of c.steps) {
      if (st.text && !st.ru) errors.push(`line ${st.line}: no Russian line`);
      if (st.kind === 'board' && !boards[st.board]) errors.push(`line ${st.line}: no board called ${st.board}`);
    }
  return { boards, chapters, errors, sets };
}
/** fills {light} and friends from the backend's facts, so a caption can't disagree with the rules, and marks each number: good, bad or neither */
export function fill(t, facts, tone = {}, ru = false) {
  return t.replace(/\{(\w+)\}(%?)/g, (_, k, pc) => {
    const v = facts[k];
    if (v === undefined) return '…';
    const m = MARK[tone[k] ?? 'z'],
      txt =
        typeof v === 'number' ? v.toLocaleString(ru ? 'ru' : 'en').replace('-', '−') : ru ? v.replace(' to ', '–') : v;
    return txt.replace(/[−\d][\d,.\u00a0\u202f]*/g, (n) => m + n + pc + MARK.end);
  });
}
const num = (v) => (typeof v === 'number' ? v : +String(v).replace(/,/g, '').match(/\d+/)?.[0]);
/** light and glow are judged against the last time he saw them, the rest by what they are */
function tones(f, seen) {
  const by = (k) => (seen[k] === undefined || num(f[k]) === seen[k] ? 'z' : num(f[k]) > seen[k] ? 'p' : 'n');
  return {
    light: by('light'),
    glow: by('glow'),
    gain: 'p',
    heat: 'p',
    lost: 'n',
    stop: 'n',
    odds: f.odds >= 50 ? 'n' : f.odds < 25 ? 'p' : 'z',
  };
}

/* ---------- the player ---------- */
/** port, what a panel must offer:
    load(state, soft): soft = the same scene goes on, so only the hexes change · state() · act(cmd) -> { gain, lost, heat, fell } · preview(cmd | null) · only(cmd | null): the one command the player may give ·
    light(targets, say, cmd): say = { text, hint, ru, hintRu } with marked numbers, or null · busy() · ready(next): call next when the player gives the command ·
    facts(): the rest of FACTS, from the backend's query and preview. A command of type "turn" is the player turning the lapis; the backend never sees it */
export function play({ boards, chapters }, port, ui) {
  const list = chapters.flatMap((c, ci) => c.steps.filter((s) => s.kind !== 'expect').map((s) => ({ ...s, ci }))),
    snaps = [];
  let i = -1,
    marked = null,
    live = 0,
    seen = {},
    cur = null,
    film = false,
    timer = 0,
    last = {};
  const stop = (s) => s.kind === 'look' || s.kind === 'show' || s.kind === 'you';
  async function go(to) {
    const me = ++live;
    clearTimeout(timer);
    for (i = to; i < list.length; i++) {
      const s = list[i];
      snaps[i] ??= { state: port.state(), marked, last: { ...last }, seen: { ...seen } };
      ui.at(i, list, film);
      port.only(null);
      port.preview(null);
      const say = () => {
        const f = { ...last, ...port.facts() },
          tone = tones(f, seen);
        for (const k of ['light', 'glow']) if (s.text.includes(`{${k}}`)) seen[k] = num(f[k]);
        cur = { text: fill(s.text, f, tone), hint: s.hint, ru: fill(s.ru, f, tone, true), hintRu: s.hintRu };
        port.light(s.at || (s.cmd ? ['control'] : []), cur, s.cmd);
      };
      if (s.kind === 'board') {
        seen = {};
        await port.load(boards[s.board], list[i - 1]?.ci === s.ci && list[i - 1]?.kind === 'look');
        if (me !== live) return;
        continue;
      }
      if (s.kind === 'mark') {
        marked = port.state();
        continue;
      }
      if (s.kind === 'back') {
        await port.load(marked);
        if (me !== live) return;
        continue;
      }
      if (s.kind === 'auto') {
        port.light([], null);
        await wait(250);
        if (me !== live) return;
        await run(s.cmd, me);
        if (me !== live) return;
        continue;
      }
      if (s.cmd) {
        port.light([], null);
        await port.preview(s.cmd);
      }
      if (me !== live) return;
      say();
      if (s.kind === 'you') port.only(s.cmd);
      if (film) timer = setTimeout(next, 1500 + s.text.length * 48);
      return;
    }
    i = list.length - 1;
    ui.done();
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  async function run(cmd, me) {
    port.only(null);
    port.light([], null);
    const f = await port.act(cmd);
    if (me === live) last = { ...last, ...f };
  }
  /** the player used the lit control, or pressed Next and let it be done for him */
  async function next() {
    const s = list[i];
    if (!s || !stop(s) || port.busy()) return;
    clearTimeout(timer);
    const me = ++live;
    if (s.kind === 'you') {
      await run(s.cmd, me);
      if (me !== live) return;
    }
    go(i + 1);
  }
  async function jump(to) {
    live++;
    const n = snaps[to];
    if (!n) return;
    marked = n.marked;
    last = { ...n.last };
    seen = { ...n.seen };
    if (n.state) await port.load(n.state);
    go(to);
  }
  function back() {
    let k = i - 1;
    while (k > 0 && !stop(list[k])) k--;
    if (k >= 0) jump(k);
  }
  async function chapter(c) {
    snaps.length = 0;
    const me = ++live;
    last = {};
    seen = {};
    const to = list.findIndex((s) => s.ci === c);
    let st = null,
      rt = 0,
      mk = null;
    if (c && list[to].kind !== 'board' && typeof Sim !== 'undefined') {
      for (let k = 0; k < to; k++) {
        const s = list[k];
        if (s.kind === 'board') {
          const x = boards[s.board];
          st = Sim.clone(x.s ?? x);
          rt = x.s ? (x.rot ?? 0) : 0;
        } else if (s.kind === 'mark') mk = { s: Sim.clone(st), rot: rt };
        else if (s.kind === 'back') {
          st = Sim.clone(mk.s);
          rt = mk.rot;
        } else if ((s.kind === 'auto' || s.kind === 'you') && s.cmd) {
          if (s.cmd.type === 'turn') {
            rt = s.cmd.rot;
            continue;
          }
          const cm = { ...s.cmd };
          if (cm.type === 'purge' && !cm.cols?.length)
            cm.cols = Sim.purgeOptions(st, st.zone).sort((a, b) => b.pays - a.pays)[0]?.cols ?? [];
          st = Sim.apply(st, cm).state;
          rt = 0;
        }
      }
      marked = mk;
      await port.load({ s: st, rot: rt });
      if (me !== live) return;
    }
    go(to);
  }
  /** after a resize: the caption finds its place again */
  const redraw = () => {
    const s = list[i];
    if (s && stop(s) && !port.busy()) port.light(s.at || ['control'], cur, s.cmd);
  };
  port.ready(next);
  return {
    next,
    back,
    chapter,
    redraw,
    where: () => ({ i, n: list.length, step: list[i] }),
    film(v) {
      film = v ?? !film;
      clearTimeout(timer);
      if (film && !port.busy()) timer = setTimeout(next, 700);
      return film;
    },
    start: () => chapter(0),
    /** skip: stops everything and calls ui.done(true). The game remembers it and starts the night */
    skip() {
      live++;
      clearTimeout(timer);
      film = false;
      port.only(null);
      port.light([], null);
      i = list.length - 1;
      ui.done(true);
    },
  };
}

/* ---------- the check ---------- */
if (typeof process !== 'undefined' && process.argv[1]?.endsWith('tutorial.mjs')) {
  const { readFileSync } = await import('node:fs'),
    R = await import('../conformance/reference.mjs'),
    { boards, chapters, errors } = parse(
      readFileSync(process.argv[2] || new URL('../' + SCRIPT, import.meta.url), 'utf8'),
    ),
    name = (c) =>
      c.type +
      ' ' +
      (c.to !== undefined
        ? ZONES[c.to]
        : (c.rot ??
          c.choice ??
          (c.cols ? c.cols.map((x) => ESS[x]).join('+') : (c.dir ?? (c.i !== undefined ? c.i + 1 : '')))));
  let s = null,
    marked = null,
    words = 0,
    stops = 0,
    gain = 0;
  const seen = () => {
    const b = R.bestSeal(s),
      lo = {
        machine: s.machine,
        warmth: s.warmth,
        glow: s.glow,
        light: s.light,
        zone: ZONES[s.zone],
        phase: s.phase,
        turn: s.turn,
        boils: s.boils,
        seal: b?.seal ?? 'none',
        worth: b?.radiance ?? 0,
        gain,
      };
    return lo;
  };
  for (const c of chapters) {
    console.log(`\n${c.title}`);
    for (const st of c.steps) {
      const at = `line ${st.line}: `;
      if (st.text) {
        words += st.text.split(/\s+/).length;
        stops++;
      }
      try {
        if (st.kind === 'board') s = structuredClone(boards[st.board]);
        else if (st.kind === 'mark') marked = structuredClone(s);
        else if (st.kind === 'back') s = structuredClone(marked);
        else if (st.cmd?.type === 'turn') {
          if (s.phase !== 'play' || !s.front) errors.push(at + 'no lapis to turn here');
        } else if (st.cmd) {
          if (st.cmd.type === 'purge' && !st.cmd.cols.length)
            st.cmd.cols = R.purgeOptions(s, s.zone).sort((a, b) => b.pays - a.pays)[0]?.cols ?? [];
          if (!R.legalCommands(s).some((l) => JSON.stringify(l) === JSON.stringify(st.cmd))) {
            errors.push(at + `${name(st.cmd)} isn't allowed here`);
            continue;
          }
          if (st.kind !== 'show') {
            const l = s.light;
            s = R.applyCommand(s, st.cmd);
            gain = s.light - l;
          }
        } else if (st.kind === 'expect') {
          const v = seen();
          for (const k in st.want) {
            const [m, e] = k.split('-');
            if (e)
              v[k] = s.revealed[MET.indexOf(m)][ESS.indexOf(e)]
                ? ['low', 'mid', 'high'][s.table[MET.indexOf(m)][ESS.indexOf(e)]]
                : 'unknown';
          }
          for (const k in st.want)
            if (String(v[k]) !== st.want[k]) errors.push(at + `${k} is ${v[k]}, not ${st.want[k]}`);
        }
      } catch (e) {
        errors.push(at + e.message);
        continue;
      }
      if (st.cmd || st.kind === 'board') {
        const v = seen();
        console.log(
          `  ${String(st.line).padStart(3)} ${(st.kind + ' ' + (st.cmd ? name(st.cmd) : st.board)).padEnd(24)} machine ${v.machine}, heart ${v.warmth}, ${v.zone}, ${v.seal} ${v.worth}${v.glow ? `, Glow ${v.glow}` : ''}, light ${v.light}${s.offers.length ? `, offers ${s.offers}` : ''}`,
        );
      }
    }
  }
  console.log(`\n${chapters.length} lessons, ${stops} captions, ${words} words`);
  console.log(errors.length ? errors.join('\n') : 'ok');
  process.exit(errors.length ? 1 : 0);
}

