/* VITALIS – Bewegungsfiguren (Übungsbilder) und Muskelkarte als SVG.
   Die Figur wird aus Gelenkzielen berechnet; zwischen Start- und Endpose wird interpoliert.
   So entsteht für jede Übung ein Bild und eine Animation ohne externe Dateien. */
(() => {
  const R = Math.PI / 180,
    dir = a => [Math.cos(a * R), Math.sin(a * R)],
    add = (p, q, k = 1) => [p[0] + q[0] * k, p[1] + q[1] * k];
  const L = { T: 27, U: 16, F: 15, G: 24, S: 23, O: 8 },
    f1 = n => Math.round(n * 10) / 10;
  const lerp = (a, b, t) => a + (b - a) * t,
    mix = (a, b, t) => (a == null ? b : b == null ? a : Array.isArray(a) ? a.map((x, i) => lerp(x, b[i], t)) : lerp(a, b, t));

  /* Zwei-Gelenk-Kette: findet Ellbogen bzw. Knie zwischen Ansatz p und Ziel q */
  const ik = (p, q, l1, l2, bend) => {
    let dx = q[0] - p[0],
      dy = q[1] - p[1],
      d = Math.hypot(dx, dy) || 0.01;
    const max = (l1 + l2) * 0.998;
    if (d > max) {
      q = [p[0] + (dx / d) * max, p[1] + (dy / d) * max];
      dx = q[0] - p[0];
      dy = q[1] - p[1];
      d = max;
    }
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d),
      h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    return { j: [p[0] + (dx / d) * a - ((bend * dy) / d) * h, p[1] + (dy / d) * a + ((bend * dx) / d) * h], q };
  };
  const line = (a, b, w, c, x = '') =>
    `<line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${x}/>`;
  const dot = (p, r, c, x = '') => `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${r}" fill="${c}" ${x}/>`;
  const rect = (x, y, w, h, r, c, x2 = '') => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${r}" fill="${c}" ${x2}/>`;
  const C = { near: 'var(--fig)', far: 'var(--fig2)', hot: 'var(--lime)', gear: 'var(--gear)', gear2: 'var(--gear2)' };

  const SEG = {
    biceps: 'U',
    triceps: 'U',
    forearms: 'F',
    delts: 'D',
    traps: 'N',
    chest: 'C',
    back: 'B',
    abs: 'A',
    obliques: 'A',
    lowback: 'W',
    glutes: 'H',
    hips: 'H',
    quads: 'G',
    hams: 'G',
    calves: 'S',
  };

  const load = (kind, p, ang = 0) => {
    if (kind === 'bar') return dot(p, 9.5, C.gear) + dot(p, 6.6, C.gear2) + dot(p, 1.8, C.gear);
    if (kind === 'plate') return dot(p, 12, C.gear) + dot(p, 8.6, C.gear2) + dot(p, 2, C.gear);
    if (kind === 'db')
      return (
        rect(p[0] - 8, p[1] - 1.4, 16, 2.8, 1, C.gear) +
        rect(p[0] - 9, p[1] - 4.4, 5, 8.8, 1.6, C.gear) +
        rect(p[0] + 4, p[1] - 4.4, 5, 8.8, 1.6, C.gear)
      );
    if (kind === 'kb')
      return (
        `<path d="M${f1(p[0] - 3.6)} ${f1(p[1] + 5)}v-3.4a3.6 3.6 0 0 1 7.2 0v3.4" fill="none" stroke="${C.gear}" stroke-width="2"/>` +
        dot([p[0], p[1] + 9], 6, C.gear)
      );
    if (kind === 'ball') return dot(add(p, [3, -3]), 8, C.gear);
    if (kind === 'grip') return rect(p[0] - 1.6, p[1] - 4, 3.2, 8, 1.5, C.gear);
    if (kind === 'stick') return dot(p, 2.6, C.gear);
    return '';
  };
  const prop = (p, hand, foot, foot2) => {
    const k = p[0],
      a = p.slice(1),
      g = C.gear2,
      G = C.gear;
    if (k === 'bench')
      return (
        rect(a[0], a[2] - 1, a[1] - a[0], 5, 2.5, G) + rect(a[0] + 6, a[2] + 4, 3, 102 - a[2], 1, g) + rect(a[1] - 9, a[2] + 4, 3, 102 - a[2], 1, g)
      );
    if (k === 'seat') return line([a[0], a[1]], [a[2], a[3]], 5, G);
    if (k === 'box') return rect(a[0], a[1], a[2], a[3], 3, g) + rect(a[0], a[1], a[2], 3, 1.5, G);
    if (k === 'dot') return dot(a, 3, G);
    if (k === 'post') return line([a[0], a[1] + 2], [a[0], 106], 2.6, g) + line([a[0] - 6, a[1] + 2], [a[0] + 6, a[1] + 2], 3.4, G);
    if (k === 'cable') return line([a[0], Math.min(6, a[1])], [a[0], 106], 2.6, g) + dot(a, 2.6, G) + line(a, hand, 1, G);
    if (k === 'band') return dot(a, 2.4, G) + line(a, hand, 2.2, G); // Widerstandsband ab einem festen Punkt
    if (k === 'fband') return line(foot, hand, 2.2, G); // Band unter den Füßen
    if (k === 'table') return rect(a[0], a[2], a[1] - a[0], 4.5, 1.5, G) + rect(a[0] + 4, a[2] + 4, 3, 102 - a[2], 1, g);
    if (k === 'wall') return rect(a[0], 6, 4, 100, 1, g);
    if (k === 'line') return line([a[0], a[1]], [a[2], a[3]], 2.6, g);
    if (k === 'roller') return dot(a, 7.5, g) + dot(a, 4, G);
    if (k === 'plate') {
      const n = dir(140);
      return (
        line(add(add(foot, [5, -3]), dir(50), 13), add(add(foot, [5, -3]), dir(50), -13), 4, G) + line(add(foot, [6, -4]), add(foot, n, -26), 2.4, g)
      );
    }
    if (k === 'plate2') return line([a[0], a[1]], [a[0] + 4, 102], 3, G);
    if (k === 'rail') return line([14, 100], [106, 100], 2.6, g) + dot([104, 86], 11, g) + dot([104, 86], 4, G);
    if (k === 'sled') return rect(84, 97, 30, 4, 2, G) + line([88, 97], [88, 62], 3, G) + rect(94, 84, 16, 13, 2, g);
    if (k === 'rope')
      return `<path d="M${f1(hand[0])} ${f1(hand[1])}C${f1(hand[0] + 34)} ${f1(hand[1] + 62)} ${f1(hand[0] - 54)} ${f1(hand[1] + 62)} ${f1(hand[0] - 18)} ${f1(hand[1])}" fill="none" stroke="${G}" stroke-width="1.6"/>`;
    return '';
  };

  const side = (P, t, hot) => {
    const a = P.a,
      b = P.b,
      k = key => mix(a[key], b[key], t);
    const pick = key => a[key] ?? b[key];
    const hip = k('h'),
      T = k('t'),
      up = dir(T),
      sh = add(hip, up, L.T),
      neck = add(hip, up, L.T + 3),
      head = add(neck, dir(a.n == null && b.n == null ? T : lerp(a.n ?? a.t, b.n ?? b.t, t)), 9.5);
    const hd =
      a.sh && b.sh
        ? add(sh, mix(a.sh, b.sh, t))
        : (() => {
            // gemischte Angaben: Ziele beider Posen in Weltkoordinaten mischen
            const w = q => q.hd || add(add(q.h, dir(q.t), L.T), q.sh || [0, 31]);
            return mix(w(a), w(b), t);
          })();
    const c = s => (hot.has(s) ? C.hot : C.near);
    const e = lerp(pick('e') ?? 1, b.e ?? pick('e') ?? 1, t) >= 0 ? 1 : -1;
    const arm = pick('fore') ? { j: [hd[0] - 15, hd[1] - 1], q: [hd[0], hd[1] - 1] } : ik(sh, hd, L.U, L.F, e);
    const leg = ik(hip, k('ft'), L.G, L.S, -(pick('k') ?? 1));
    const fo = lerp(a.fo ?? 0, b.fo ?? 0, t);
    let out = '';
    for (const p of P.p || []) if (p[0] !== 'rope') out += prop(p, arm.q, leg.q);
    // ferne Seite
    const ft2 = a.ft2 ? k('ft2') : null,
      hd2 = pick('hd2') ? mix(a.hd2 ?? hd, b.hd2 ?? hd, t) : null;
    if (ft2) {
      const l2 = ik(hip, ft2, L.G, L.S, -(pick('k2') ?? 1)),
        f2 = lerp(a.fo2 ?? 0, b.fo2 ?? 0, t);
      out += line(hip, l2.j, 8.4, C.far) + line(l2.j, l2.q, 6.6, C.far) + line(l2.q, add(l2.q, dir(f2), L.O), 4.6, C.far);
    }
    if (hd2) {
      const m2 = ik(sh, hd2, L.U, L.F, e);
      out += line(sh, m2.j, 6, C.far) + line(m2.j, m2.q, 5, C.far);
    }
    // Rumpf: gerade oder für Katze-Kuh gewölbt
    const curve = P.curve ? lerp(a.c || 0, b.c || 0, t) : 0,
      m = [(hip[0] + neck[0]) / 2, (hip[1] + neck[1]) / 2];
    const torso = (w, col) =>
      curve
        ? `<path d="M${f1(hip[0])} ${f1(hip[1])}Q${f1(m[0])} ${f1(m[1] - curve * 1.7)} ${f1(neck[0])} ${f1(neck[1])}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`
        : line(hip, add(hip, up, L.T - 0.5), w, col);
    const front = [-up[1], up[0]];
    out += torso(12.5, C.near);
    const mark = (s0, s1, off, col) => line(add(add(hip, up, s0), front, off), add(add(hip, up, s1), front, off), 4.2, col);
    // Vorderseite liegt beim Blick nach rechts rechts vom Rumpf; in Rückenlage oben
    if (!curve) {
      if (hot.has('C')) out += mark(17, 24, 3.4, C.hot);
      if (hot.has('B')) out += mark(10, 23, -3.4, C.hot);
      if (hot.has('A')) out += mark(3, 13, 3.4, C.hot);
      if (hot.has('W')) out += mark(2, 10, -3.4, C.hot);
    } else if (hot.has('W')) out += torso(4, C.hot);
    if (hot.has('N')) out += line(sh, neck, 5, C.hot);
    out += dot(head, 6.8, C.near);
    // nahe Seite
    out += line(leg.j, leg.q, 7, c('S')) + line(leg.q, add(leg.q, dir(fo), L.O), 5, C.near) + line(hip, leg.j, 9.4, c('G'));
    if (hot.has('H')) out += dot(hip, 5.4, C.hot);
    if (P.loadAt === 'hip') out += load(P.load, add(hip, [0, -7]));
    const armS = line(sh, arm.j, 6.4, c('U')) + line(arm.j, arm.q, 5.2, c('F')) + (hot.has('D') ? dot(sh, 4.6, C.hot) : '');
    const ld = P.load && P.loadAt !== 'hip' ? load(P.load, arm.q) : '';
    out += P.load === 'bar' || P.load === 'plate' ? ld + armS : armS + ld;
    for (const p of P.p || []) if (p[0] === 'rope') out += prop(p, arm.q);
    if (pick('pad')) out += dot(add(leg.q, [3, -6]), 4, C.gear);
    return out;
  };
  const frontView = (P, t, hot) => {
    const a = P.a,
      b = P.b,
      y = lerp(a.y || 0, b.y || 0, t),
      s = mix(a.s, b.s, t),
      sit = a.sit,
      sy = 31 + y,
      hy = 58 + y,
      legK = lerp(a.leg || 1, b.leg || 1, t);
    const c = x => (hot.has(x) ? C.hot : C.near);
    let out = '',
      hands = [];
    const arms = [1, -1].map(m => {
      const S = [60 + m * 10.5, sy],
        q = [S[0] + m * s[0], sy + s[1]],
        r = ik(S, q, L.U, L.F, s[1] > -4 ? -m : m * (P.p && P.p[0][0] === 'bar' ? -1 : -1));
      hands.push(r.q);
      return { S, ...r };
    });
    for (const p of P.p || []) {
      if (p[0] === 'bar')
        out += line([14, p[1]], [106, p[1]], 3.4, C.gear) + line([18, p[1]], [18, 106], 2.4, C.gear2) + line([102, p[1]], [102, 106], 2.4, C.gear2);
      if (p[0] === 'pbar')
        out += line([60, 4], [60, hands[0][1]], 1, C.gear) + line([hands[1][0] - 8, hands[0][1]], [hands[0][0] + 8, hands[0][1]], 3, C.gear);
      if (p[0] === 'fseat') out += rect(44, 74 + y, 32, 5, 2.5, C.gear) + rect(58, 79 + y, 4, 27 - y, 1, C.gear2);
      if (p[0] === 'fband') for (const m of [1, -1]) out += line([60 + m * 9, 104], hands[m > 0 ? 0 : 1], 2.2, C.gear);
      if (p[0] === 'cables')
        out +=
          line([10, 14], hands[1], 1, C.gear) +
          line([110, 14], hands[0], 1, C.gear) +
          line([10, 8], [10, 106], 2.6, C.gear2) +
          line([110, 8], [110, 106], 2.6, C.gear2);
    }
    for (const m of [1, -1]) {
      const h = [60 + m * 5.4, hy];
      if (sit) out += line(h, [60 + m * 10, hy + 9], 9, c('G')) + line([60 + m * 10, hy + 9], [60 + m * 11, 102], 7, c('S'));
      else {
        const kn = [60 + m * 7.4, hy + 23 * legK],
          an = [60 + m * 8.2, hy + 45 * legK];
        out += line(h, kn, 9.2, c('G')) + line(kn, an, 7, c('S')) + line(an, [an[0] + m * 3, an[1] + 2], 5, C.near);
      }
    }
    out += `<path d="M${60 - 10.5} ${f1(sy)}L${60 + 10.5} ${f1(sy)}L${60 + 5.5} ${f1(hy)}L${60 - 5.5} ${f1(hy)}Z" fill="${C.near}" stroke="${C.near}" stroke-width="7" stroke-linejoin="round"/>`;
    if (hot.has('C')) out += rect(49.6, sy - 0.5, 9.4, 9, 4, C.hot) + rect(61, sy - 0.5, 9.4, 9, 4, C.hot);
    if (hot.has('B'))
      out += `<path d="M50 ${f1(sy + 1)}L58.6 ${f1(sy + 4)}L58.6 ${f1(sy + 20)}Z" fill="${C.hot}" stroke="${C.hot}" stroke-width="2" stroke-linejoin="round"/><path d="M70 ${f1(sy + 1)}L61.4 ${f1(sy + 4)}L61.4 ${f1(sy + 20)}Z" fill="${C.hot}" stroke="${C.hot}" stroke-width="2" stroke-linejoin="round"/>`;
    if (hot.has('A')) out += rect(56, sy + 11, 8, 14, 3, C.hot);
    out += dot([60, sy - 13], 7, C.near);
    for (const r of arms) {
      out += line(r.S, r.j, 6.4, c('U')) + line(r.j, r.q, 5.2, c('F'));
      if (hot.has('D')) out += dot(r.S, 4.8, C.hot);
      if (P.load && P.load !== 'none') out += load(P.load, r.q);
    }
    return out;
  };
  /** SVG-Inhalt einer Übung bei Bewegungsanteil t (0 = Start, 1 = Endposition) */
  V.figure = (ex, t = 0) => {
    const P0 = V.POSES[ex.pose] || V.POSES.bwsquat,
      P = ex.tool && P0.load && P0.load !== 'none' ? { ...P0, load: ex.tool } : P0;
    const hot = new Set(ex.m1.map(m => SEG[m]));
    return line([8, 107.5], [112, 107.5], 1.2, C.gear2) + (P.view === 'front' ? frontView(P, t, hot) : side(P, t, hot));
  };

  /* ---------- Muskelkarte: Vorder- und Rückseite, je rechte Hälfte gezeichnet und gespiegelt ---------- */
  const BODY = {
    base: 'M50 5c5.6 0 9 4 9 9.6 0 4.6-1.6 8.4-4 10.8v4.2c2 2 6.4 3 10.6 4.6 6 2.2 8.8 6.2 9.6 12.2l2.6 18 4.4 17.4c1 4 2.6 6.4 2.4 9.6-.2 3-2 5-3.6 4.6-2-.4-3-3-3.8-6.400l-6.800-20.400-4.600-16.600c-.6 7-2.400 13-2.600 19.600-.2 5 1.200 8.600 2.200 13.400 1.800 8.600 2 17.200.6 26.200-.8 5-1.800 8.400-1.600 12.600.2 5.400 1.800 10 1 17-.8 7-2.800 13.600-3.400 20.400-.2 3 1.800 6.400 1.800 8.600 0 1.600-1.400 2.200-3.600 2.200h-5c-2.200 0-3-1-2.800-3.200.4-3.400.6-6 .2-10.400-.6-7-2.200-13.200-2.200-20 0-5 .8-8.400.4-13.400-.6-8.200-1.400-15.400-1.400-24.400Z',
    front: {
      traps: 'M54.600 27.400c1.600 2.400 5 3.800 9.400 5.200-3.200.6-6.200 1-9.400.6Z',
      delts: 'M66 34.200c5.200 1.400 8 5.200 8.600 11.200-1.600 1.400-3.600 1.800-5.200.8-1.400-3.800-3-7.600-6.200-10.200Z',
      chest: 'M50.800 36.200c4-1.600 8.200-1.400 11.600.4 3 2.400 4.600 5.600 5.200 9.400-2 3.800-6 5.800-10.400 5.600-2.800-.2-5-1-6.400-2.400Z',
      biceps: 'M70 48.200c2 .4 3.600 0 5-1.200l2 13.400c-1.200 1.800-2.800 2.200-4.400 1.200Z',
      forearms: 'M73.200 63.600c1.600.6 3 .2 4.200-1l4 15.800c-.8 1-1.600 1.200-2.600.8Z',
      abs: 'M50.800 52.400c1.800.8 3.800 1.200 5.600 1.200.8 7 .6 14.800-1.200 22.400-1.200 3.200-2.800 5.400-4.400 6.600Z',
      obliques:
        'M58.200 53.400c2.600-.4 5-1.400 6.800-2.800-.8 7-2.200 12.200-2.200 17.400 0 2.400.4 4.600.8 6.600-2 1.200-4.400 2.200-6.600 3.200 1.600-8 2-16.400 1.200-24.400Z',
      hips: 'M64 77c.8 2.800 1.400 5 1.800 8-3.600-1-7-2.600-10-4.600 3.200-.8 5.800-2 8.200-3.400Z',
      quads:
        'M54.600 83c4 2.200 8 3.600 11.600 4.200.8 9 .4 17.200-1.200 25.400-1 4-3 6.400-5.400 6.400-2.600 0-4-2.400-4.800-6.800-1.200-9.600-1.400-19.600-.2-29.200Z',
      calves: 'M57.600 126c2.200 1.400 5 1.400 7 0 .8 8-.8 16-2.800 24.200-.6 1.600-2 1.600-2.400 0-1.400-8-2.400-16.200-1.800-24.200Z',
    },
    back: {
      traps: 'M50.800 26.800c1.600.8 3 1.200 4 1.200 1.800 2.400 5.600 4 10 5.600-4 3.400-9.200 7.600-14 17Z',
      delts:
        'M66.400 34.400c5 1.600 7.600 5.200 8.200 11-2 1.800-4.600 1.600-6.400.2-2.400-2.400-5-5-7.600-6.600 1.600-1.600 3.600-3.200 5.800-4.600Z',
      back: 'M59.400 40.600c3 1.800 5.800 4.200 8 7-.4 6.800-2.600 13.200-3.400 19.600-4.600-1.400-9.200-4.600-13.200-9.200v-4.600c2.400-5 5.200-9.200 8.600-12.800Z',
      triceps: 'M69.800 48c1.800.6 3.600.2 5-1l2 13.600c-1.400 1.400-3 1.600-4.400.4Z',
      forearms: 'M73 63.400c1.600.8 3.200.4 4.400-.8l4 15.800c-.8 1-1.600 1.200-2.600.8Z',
      lowback: 'M50.800 61.400c3.800 3.600 8 6.200 12.800 7.600-.2 2.600 0 5 .6 7.200-4.400-1.200-9-.6-13.400 1.800Z',
      glutes: 'M50.800 80c4-2.600 9-3 13.600-1.600 1.400 4.600 2.200 9 2 13.400-3.400 4-10.600 4.600-15.600 1.400Z',
      hams: 'M53.600 95.800c4.400 1.400 9.200.8 12.600-1.600.2 7.200-.4 14-1.800 20.600-.8 4-2.600 6-4.800 6-2.400 0-3.800-2-4.600-6-.8-6.200-1.400-12.400-1.400-19Z',
      calves:
        'M57 122.600c2.400 1 5.200.8 7.400-.4 1.600 6.800 1.400 12.600-.4 18-1.600 2.400-4.200 2.400-5.600 0-1.600-5.800-2-11.600-1.400-17.600Z',
    },
  };
  /** vals: { muskel: 0–1 } – Deckkraft der Hervorhebung; ohne Wert neutral */
  V.bodyMap = (vals, view = 'front') => {
    const half = Object.entries(BODY[view])
      .map(([m, d]) => {
        const v = vals[m];
        return `<path d="${d}" fill="${v > 0 ? 'var(--c-lime)' : 'var(--mus)'}" ${v > 0 ? `fill-opacity="${f1(0.25 + 0.75 * Math.min(1, v))}"` : ''} data-m="${m}"/>`;
      })
      .join('');
    const g = `<path d="${BODY.base}" fill="var(--fig2)"/>${half}`;
    return `<g>${g}</g><g transform="translate(100 0) scale(-1 1)">${g}</g>`;
  };
})();
