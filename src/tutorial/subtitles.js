// Part of the page's one module script: the build joins subtitles.js, player.js and port.js, in that order, into one
// <script type="module">. They use each other's names directly; there are no imports between them.
// @ts-check
/* Helwich subtitles: one line under the stage, for tutorial captions and game events alike. No packages, knows nothing about the board.
   const subs = subtitles(element, { lines, names });     both from the `set events_ru` and `set names_ru` blocks of the script note
   subs.caption(text)   show this now
   subs.event(event)    show the line for a backend event (Backend Spec § 11); an event without a line changes nothing
   subs.event({ type: 'MISSED', glowBefore: 54, glowAfter: 27 })   so a made-up event is enough to try a line */

/** marks put around a number by fill(): good, bad, neither */
export const MARK = { p: '', n: '', z: '', end: '' };
export const plain = (t) => t.replace(/[-]/g, '');
/** text -> [{ t, tone }]: the marked numbers on their own */
export const pieces = (t) =>
  t
    .split(/([-][^]*)/)
    .filter(Boolean)
    .map((x) => {
      const k = Object.keys(MARK).find((m) => m !== 'end' && x[0] === MARK[m]);
      return { t: plain(x), tone: k ?? null };
    });

const ALIAS = { GLOW_STORED: 'GLOW', GLEAMED: 'GLOW', KINDLED: 'HEAT.kindle' },
  GOOD = ['gain', 'amount', 'heat'],
  BAD = ['lost'],
  LOUD = ['MISSED', 'LIGHT', 'WOKE', 'GOLD', 'INSTILLED.stripped', 'INSTILLED.guarded', 'NIGHT_ENDED'];
/** which line, and what goes into it; the demo's field names and the spec's both work */
function read(e, names) {
  const t = e.type ?? e.t,
    at = (k, i) => (i == null ? undefined : names[k]?.[i]),
    ring = (c) => at('zones', c == null ? null : Math.floor(c / 6)),
    seal = (id) => at('seals', ['opposite', 'chain', 'triad', 'corona', 'hexalpha', 'trivium'].indexOf(id));
  const strip = e.stripped ?? null,
    v = {
      zone: at('zones', e.to ?? e.zone) ?? ring(e.cell),
      colour: at('colours', e.colour ?? e.cols?.[0] ?? e.essence),
      metal: at('metals', strip ?? e.metal),
      metals: e.drops?.map((d) => at('metals', d.metal)).join(', '),
      mood: at('moods', e.a ?? e.alignment),
      seal: seal(e.seal && typeof e.seal === 'string' ? e.seal : e.name),
      count: e.offers?.length ?? e.cells?.length,
      amount: e.amount,
      glow: e.glow ?? e.glowAfter,
      heat: e.d ?? e.heat,
      gain: e.choice === 'sacrifice' ? e.radiance : t === 'LIGHT' ? e.to - e.from : undefined,
      lost: t === 'MISSED' ? (e.from ?? e.glowBefore) - (e.to ?? e.glowAfter) : undefined,
    };
  let key = ALIAS[t] ?? t;
  if (t === 'HEAT') key += '.' + e.by;
  if (t === 'INSTILLED') key += strip !== null ? '.stripped' : e.guarded ? '.guarded' : '.plain';
  if (t === 'ROTATED' && e.lockedMetal != null) {
    key += '.locked';
    v.metal = at('metals', e.lockedMetal);
  }
  if (t === 'DRIFTED' && (e.to ?? e.warmthAfter) <= 0 && !(e.from <= 0)) key += '.cold';
  return { key, v };
}
/** @param {HTMLElement} box */
export function subtitles(box, { lines, names: raw }) {
  const names = Object.fromEntries(Object.entries(raw).map(([k, x]) => [k, x.split(/\s*,\s*/)]));
  const p = box.appendChild(document.createElement('p'));
  let since = 0,
    timer = 0,
    on = false,
    event = false;
  const draw = (t) => {
    since = Date.now();
    p.replaceChildren(
      ...pieces(t[0] ? t[0].toUpperCase() + t.slice(1) : t).map((q) => {
        const n = document.createElement(q.tone ? 'b' : 'span');
        if (q.tone) n.className = 'num ' + q.tone;
        n.textContent = q.t;
        return n;
      }),
    );
  };
  /** an event's line stays at least 0.9 s. Of several that come faster the last one wins, but those in LOUD always get their turn */
  const put = (t, now, ev) => {
    clearTimeout(timer);
    const left = event ? 900 - (Date.now() - since) : 0,
      go = () => {
        event = ev;
        draw(t);
      };
    if (now || left <= 0) go();
    else timer = setTimeout(go, left);
  };
  return {
    line(e) {
      const { key, v } = read(e, names),
        l = lines[key];
      if (!l) return null;
      let ok = true;
      const t = l.replace(/([+−]?)\{(\w+)\}/g, (_, sign, k) => {
        if (v[k] === undefined || v[k] === '') {
          ok = false;
          return '';
        }
        if (typeof v[k] !== 'number') return sign + v[k];
        return MARK[GOOD.includes(k) ? 'p' : BAD.includes(k) ? 'n' : 'z'] + sign + v[k].toLocaleString('ru') + MARK.end;
      });
      return ok ? t : null;
    },
    event(e) {
      const t = this.line(e);
      if (t) put(t, LOUD.includes(read(e, names).key), true);
    },
    caption(t) {
      if (t) put(t, false, false);
    },
    show(v) {
      on = v;
      box.hidden = !v;
      return on;
    },
    get on() {
      return on;
    },
  };
}

