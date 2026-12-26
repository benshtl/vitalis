/* Ausrüstung: Zufallsprüfung vieler Profile. Prüft Tageslicht, Geräte, Ersatz, Grenzen, Vorschau und dass sich ohne Angaben nichts ändert.
   Vergleich mit einer älteren Fassung: ALT=/pfad/zu/src node test/geraete.cjs */
const fs = require('fs'),
  vm = require('vm'),
  path = require('path');
const NEU = path.join(__dirname, '../src'),
  FILES = [
    'core.js',
    'engine-time.js',
    'foods.js',
    'recipes.js',
    'exercises.js',
    'engine-plan.js',
    'engine-kit.js',
    'engine-body.js',
    'engine-ill.js',
    'demo.js',
  ];
const load = (root, now) => {
  const c = { console, Intl, Date, Math, JSON, structuredClone, setTimeout, clearTimeout, performance };
  c.window = c;
  c.globalThis = c;
  c.__now = now;
  vm.createContext(c);
  for (const f of FILES)
    if (fs.existsSync(path.join(root, 'js', f))) vm.runInContext(fs.readFileSync(path.join(root, 'js', f), 'utf8'), c, { filename: f });
  vm.runInContext('V.now=()=>new Date(__now)', c);
  return { V: c.V, set: n => (c.__now = n) };
};
const { V, set } = load(NEU, '2026-12-26T08:00:00'),
  { D, hm } = V;
let ok = 0,
  bad = 0;
const T = (c, m) => {
  if (c) ok++;
  else if (++bad < 40) console.log('✗', m);
};
const rnd = V.rng(4711),
  one = a => a[Math.floor(rnd() * a.length)],
  chance = p => rnd() < p,
  some = (a, p) => a.filter(() => chance(p));
const GEAR = Object.keys(V.GEAR);
const person = (W, day) => {
  const s = W.blank(),
    sp = one([
      ['tri', 'run', 'bike', 'swim', 'strength'],
      ['tri'],
      ['run'],
      ['run', 'strength'],
      ['bike'],
      ['bike', 'strength'],
      ['swim'],
      ['bike', 'swim'],
      ['strength', 'bike'],
      ['hyrox', 'run'],
      ['strength', 'run', 'bike'],
    ]),
    shift = chance(0.6);
  Object.assign(s.profile, {
    name: 'T',
    birth: '1994-04-04',
    sex: one(['m', 'w']),
    height: 178,
    weight: 74,
    level: one(['beginner', 'mid', 'adv']),
    sports: sp,
    goals: {
      primary: one(['race', 'endurance', 'muscle', 'fatloss', 'strength', 'health']),
      secondary: some(['strength', 'muscle', 'endurance'], 0.3),
      weeks: 20,
      targets: {},
      start: {},
    },
    commute: one([10, 30, 50]),
  });
  s.profile.perf.strength = { gear: some(GEAR, one([0, 0.3, 0.7, 1])) };
  s.profile.perf.swim = { level: one(['beginner', 'mid', 'adv']) };
  s.profile.avail = {
    ...s.profile.avail,
    hours: one([3, 4, 6, 8, 11]),
    maxDay: one([60, 90, 150, 240]),
    days: Array.from({ length: 7 }, () => ({ on: chance(0.85), flex: chance(0.4), m: one([45, 60, 90, 150]) })),
    prefer: some(['morning', 'noon', 'afternoon', 'evening'], 0.3),
    places: some(['gym', 'pool', 'outdoor', 'home', 'indoor'], 0.5),
    shift,
    irregular: shift,
  };
  if (!s.profile.avail.days.some(d => d.on)) s.profile.avail.days[2].on = true;
  if (chance(0.6) && (sp.includes('tri') || sp.includes('bike') || sp.includes('run')))
    s.events = [
      {
        id: 'e1',
        name: 'Rennen',
        type: sp.includes('tri')
          ? one(['half70', 'olympic', 'sprint', 'ironman'])
          : sp.includes('bike')
            ? 'bike'
            : one(['marathon', 'half', 'run10']),
        date: W.D.add(day, one([20, 45, 90, 160, 240])),
        prio: 'A',
      },
    ];
  if (shift) {
    if (chance(0.4)) {
      const x = one(s.types.filter(t => t.kind !== 'dutysport' && t.start));
      x.sport = one([45, 60, 90]);
      x.sportKinds = one([[], ['run', 'strength'], ['bike'], ['swim', 'run']]);
    }
    s.cal = W.expandPattern(
      one([
        ['F', 'F', 'F', 'X', 'N', 'N', 'X', 'X', 'S', 'S', 'S', 'X', 'X', 'X'],
        ['F', 'F', 'S', 'S', 'N', 'N', 'X', 'X'],
        ['T', 'T', 'X', 'X', 'N', 'N', 'X', 'X'],
      ]),
      W.D.mon(day),
      5,
      s.types,
    );
  }
  s.plan.start = W.D.mon(day);
  if (chance(0.5))
    for (let i = 1; i < 28; i += one([2, 3]))
      s.log.push({
        id: 'l' + i,
        date: W.D.add(day, -i),
        start: '10:00',
        sport: one(['run', 'run', 'bike', 'strength']),
        dur: one([30, 45, 60, 80]),
        rpe: 4,
        load: 200,
        title: 'x',
      });
  s.log.reverse();
  return s;
};
const equip = day => {
  const v = () => one([true, true, false, false, D.add(day, one([3, 9, 16, 24]))]);
  return {
    bike: v(),
    trainer: v(),
    ergo: v(),
    tread: v(),
    cross: v(),
    pool: v(),
    season: one([null, null, { from: 3, to: 10 }, { from: 4, to: 9 }, { from: 11, to: 2 }]),
    light: chance(0.2),
  };
};
const RIDE = ['bike', 'brick'];
/* Eigene, vom Programm unabhängige Prüfung, ob eine Einheit möglich ist */
const there = (e, k, d) => e[k] === true || (typeof e[k] === 'string' && e[k] <= d);
const season = (s, d) => {
  if (!s) return true;
  const m = +d.slice(5, 7);
  for (let x = s.from; ; x = (x % 12) + 1) {
    if (x === m) return true;
    if (x === s.to) return false;
  }
};
const fits = (st, s) => {
  const e = st.profile.equip,
    m = hm(s.start),
    L = V.daylight(s.date),
    win = V.day(st, s.date).windows.find(w => w.kind === 'duty' && V.abs(s.date, m) >= w.s - 1 && V.abs(s.date, m) + s.dur <= w.e + 1),
    named = win && win.kinds.includes(s.sport === 'brick' ? 'bike' : s.sport);
  if (s.dev) return s.dev === 'erg' ? V.gearOf(st.profile).includes('erg') : there(e, s.dev, s.date);
  if (named) return true;
  if (s.sport === 'swim') return there(e, 'pool', s.date);
  if (!RIDE.includes(s.sport)) return true;
  const light = m >= L.rise - 15 && m + s.dur <= L.set + 15,
    out = there(e, 'bike', s.date) && season(e.season, s.date) && (light || e.light) && !win,
    box = ((there(e, 'trainer', s.date) && !win) || there(e, 'ergo', s.date)) && s.dur <= 120;
  return out || box;
};
const overlaps = S => {
  const by = V.group(
    S.filter(s => s.status === 'planned'),
    s => s.date,
  );
  return Object.values(by).some(l => l.length > 2 || l.sort(V.by(s => s.start)).some((s, i) => i && hm(s.start) < hm(l[i - 1].start) + l[i - 1].dur));
};
/* Wie V.act.apply in store.js, für die Prüfung ohne Browser */
const apply = (S, list) => {
  let o = S.map(s => ({ ...s }));
  for (const x of list) {
    const s = o.find(q => q.id === x.id);
    if (x.a === 'drop') o = o.filter(q => q !== s);
    else if (x.a === 'move') Object.assign(s, { date: x.date, start: x.start, dur: x.dur });
    else if (x.a === 'update') s.ex = x.ex;
    else {
      const t = V.arch(x.arch);
      for (const k of ['sub', 'dev', 'ex', 'steps']) delete s[k];
      Object.assign(
        s,
        {
          arch: x.arch,
          sport: t.sport,
          title: x.name || t.t,
          int: t.int,
          grp: t.grp,
          long: !!t.long,
          dur: x.dur,
          date: x.date,
          start: x.start,
          key: x.key,
          prio: x.prio,
        },
        x.sub ? { sub: x.sub } : {},
        x.dev ? { dev: x.dev } : {},
      );
    }
  }
  return o.sort(V.by(s => s.date + s.start));
};
const strip = S => JSON.stringify(S.map(({ id, title, ...s }) => s));

const N = +process.env.N || 260,
  days = ['2026-12-26', '2027-01-20', '2027-02-24', '2027-04-14', '2027-06-20', '2027-09-22', '2027-10-27', '2027-11-24'];
const st0 = { sub: 0, dev: 0, move: 0, swap: 0, drop: 0, back: 0, back2: 0, ex: 0, box: 0, out: 0, lost: 0, rest: 0 };
let mins = [0, 0];
for (let i = 0; i < N; i++) {
  const day = days[i % days.length];
  set(day + 'T08:00:00');
  const s = person(V, day),
    raw = V.generate(s, day, 4);
  s.plan.sessions = raw.sessions;
  T(
    raw.sessions.every(x => !x.sub && !x.dev),
    'ohne Angaben gibt es keinen Ersatz',
  );
  T(!raw.sessions.some(x => (V.conflict(s, x) || {}).kit), 'ohne Angaben keine Ausrüstungshinweise');
  const e = equip(day),
    st = { ...s, profile: { ...s.profile, equip: e } },
    who = `${i} ${day} ${s.profile.sports} ${JSON.stringify(e)}`;
  /* 1. Neuer Plan */
  const g = V.generate(st, day, 4),
    P = { ...st, plan: { ...st.plan, sessions: g.sessions } };
  for (const x of g.sessions) {
    T(fits(P, x), `Einheit passt nicht: ${x.date} ${x.start} ${x.dur} ${x.arch} ${x.dev || ''} | ${who}`);
    T(x.arch === 'race' || !V.conflict(P, x), `Konflikt ${x.date} ${x.start} ${x.arch}: ${(V.conflict(P, x) || {}).text} | ${who}`);
    if (x.sub) st0.sub++;
    if (x.dev) st0.dev++;
    const l = V.locOf(P, x);
    if (['trainer', 'ergo'].includes(l)) (st0.box++, T(x.dur <= 120, 'drinnen länger als zwei Stunden'));
    if (l === 'out') st0.out++;
    if (RIDE.includes(x.sport)) T(!!l, 'Radeinheit ohne Ort ' + who);
    T(
      (x.why || []).length <= 3 && (x.why || []).every(w => typeof w === 'string' && !/undefined|null|NaN/.test(w)),
      'Begründung ' + JSON.stringify(x.why),
    );
  }
  T(!overlaps(g.sessions), 'Überschneidung ' + who);
  const far = Math.max(0, ...st.log.filter(l => l.sport === 'run' && l.date >= D.add(day, -30)).map(l => l.dur));
  for (const [, W] of Object.entries(V.group(g.sessions, x => D.mon(x.date)))) {
    const add = W.filter(x => x.sub && x.sport === 'run');
    T(add.length <= 1, 'mehr als ein Zusatzlauf ' + who);
    T(W.filter(x => x.sub && x.grp === 'lower').length <= 1, 'mehr als einmal Beinkraft als Ersatz ' + who);
    T(
      W.filter(x => x.sub && x.sport === 'swim').length === 0 || W.filter(x => x.sport === 'swim').length <= 3,
      'mehr als drei Schwimmeinheiten ' + who,
    );
    T(
      W.filter(x => x.sport === 'strength' && x.arch !== 'str_core' && x.sub).length === 0 ||
        W.filter(x => x.sport === 'strength' && x.arch !== 'str_core').length <= 2,
      'zu viel Kraft ' + who,
    );
    for (const x of add) {
      st0.zl = (st0.zl || 0) + 1;
      if (g.sessions.some(y => y !== x && y.sport === 'run' && Math.abs(D.diff(x.date, y.date)) <= 1)) st0.zn = (st0.zn || 0) + 1;
      const own = Math.max(0, ...W.filter(y => y.sport === 'run' && y !== x).map(y => y.dur));
      T(x.dur <= Math.max(25, far, own), `Zusatzlauf zu lang ${x.dur} ${far} ${own} ${who}`);
    }
    for (const x of W.filter(y => y.sub && y.grp === 'lower')) {
      st0.legs = (st0.legs || 0) + 1;
      if (
        g.sessions.some(
          y =>
            ((y.date === x.date || y.date === D.add(x.date, 1)) && y.sport === 'run' && (y.long || y.int === 'hard')) ||
            (y !== x && Math.abs(D.diff(x.date, y.date)) <= 1 && y.sport === 'strength' && ['full', 'lower'].includes(y.grp)),
        )
      )
        st0.vor = (st0.vor || 0) + 1;
    }
    for (const x of W.filter(y => y.sub))
      T(!['taper', 'recover'].includes(x.phase) || !(x.sport === 'strength' && x.arch !== 'str_core'), 'Kraft im Tapering ' + who);
  }
  mins[0] += V.sum(raw.added, x => x.dur);
  mins[1] += V.sum(g.added, x => x.dur);
  /* 2. Bestehender Plan mit Vorschau */
  const r = V.kitPlan(s, st.profile);
  T(new Set(r.list.map(x => x.id)).size === r.list.length, 'doppelte Vorschläge');
  for (const x of r.list) {
    st0[x.a]++;
    T(x.reason && !/undefined|null|NaN|\.\./.test(x.reason + (x.why || []).join()), 'Text ' + JSON.stringify(x));
    if (x.a !== 'drop' && x.a !== 'update') T(D.mon(x.date) === D.mon(x.from.date) && x.date >= day, 'Vorschlag verlässt die Woche');
  }
  const S1 = apply(s.plan.sessions, r.list),
    st1 = { ...st, plan: { ...st.plan, sessions: S1 } };
  const now = hm('8:00');
  for (const x of S1.filter(y => y.status === 'planned' && (y.date > day || hm(y.start) > now)))
    T(fits(st1, x), `nach Vorschau unpassend: ${x.date} ${x.start} ${x.arch} ${who}`);
  T(!overlaps(S1), 'Überschneidung nach Vorschau ' + who);
  T(
    Math.abs(
      V.sum(
        S1.filter(y => y.arch !== 'race'),
        x => x.dur,
      ) -
        V.sum(
          s.plan.sessions.filter(y => y.arch !== 'race'),
          x => x.dur,
        ) -
        (r.min[1] - r.min[0]),
    ) < 1,
    'Minuten stimmen nicht ' + who,
  );
  T(V.kitPlan(st1, st.profile).list.filter(x => !x.back).length === 0, 'zweite Vorschau nicht leer ' + who);
  T(V.replan(st1, day, 28).filter(x => x.kit && !x.back).length === 0, 'Umplanung meldet noch etwas ' + who);
  /* 3. Alles wieder da: Originale kommen zurück */
  const all = { bike: true, trainer: true, ergo: true, tread: true, cross: true, pool: true, season: null, light: false },
    b = V.kitPlan(st1, { ...st1.profile, equip: all }),
    S2 = apply(S1, b.list),
    n1 = S1.filter(x => x.sub).length;
  T(
    b.list.every(x => x.back),
    'mit voller Ausrüstung nur Rückkehr zum Original ' + who + JSON.stringify(b.list.filter(x => !x.back)),
  );
  st0.back += b.list.length;
  st0.back2 += n1;
  T(!overlaps(S2), 'Überschneidung nach Rückkehr ' + who);
  T(
    S2.every(x => fits({ ...st1, profile: { ...st1.profile, equip: all } }, x)),
    'Rückkehr passt nicht ' + who,
  );
  /* 4. Andere Kraftgeräte */
  const g2 = some(GEAR, one([0, 0.3])),
    q = V.kitPlan(P, { ...P.profile, perf: { ...P.profile.perf, strength: { gear: g2 } } });
  st0.ex += q.ex.length;
  for (const [x, y] of q.ex) T(V.EX[x] && (!y || V.canDo(V.EX[y], g2)), 'Übung passt nicht zu den Geräten');
  /* Texte */
  for (const x of V.kitSum(st, st.profile)) T(x.t && x.x && !/undefined|null|NaN|\.\./.test(x.t + x.x), 'Übersicht ' + JSON.stringify(x));
  T(!/undefined|null|NaN/.test(V.kitText(st.profile) + V.kitAI(st) + V.kitMiss(st.profile)), 'Kurztexte');
  st0.rest += g.dropped.length;
}
T((st0.vor || 0) <= (st0.legs || 0) * 0.03, `Beinkraft ungünstig gelegt: ${st0.vor} von ${st0.legs}`);
console.log(`Zusatzläufe ${st0.zl}, davon an Nachbartagen anderer Läufe ${st0.zn || 0}`);
console.log(`Beinkraft als Ersatz ${st0.legs}, davon ungünstig neben hartem Lauf oder anderer Beinkraft ${st0.vor || 0}`);
console.log(
  `Ersatz ${st0.sub}, davon an Geräten ${st0.dev}; Rad draußen ${st0.out}, drinnen ${st0.box}; Vorschau: verschoben ${st0.move}, getauscht ${st0.swap}, entfallen ${st0.drop}; zurück ${st0.back} von ${st0.back2}; Übungen ${st0.ex}; nicht eingeplant ${st0.rest}; Umfang ${Math.round((mins[1] / mins[0]) * 100)} %`,
);

/* Krafteinheiten: Jede Ausstattung ergibt genug Übungen, alle davon machbar */
let min = 99;
for (const gear of [
  [],
  ['band'],
  ['dumbbell'],
  ['kettlebell'],
  ['pullbar'],
  ['dumbbell', 'band'],
  ['barbell'],
  ...Array.from({ length: 40 }, () => some(GEAR, 0.4)),
])
  for (const level of ['beginner', 'mid', 'adv'])
    for (const a of ['str_full', 'str_upper', 'str_lower', 'str_push', 'str_pull', 'str_legs', 'str_core', 'hyrox_station'])
      for (const d of ['2027-01-04', '2027-01-12']) {
        const s = V.blank();
        s.profile.level = level;
        s.profile.perf.strength = { gear };
        const L = V.strengthEx(s, a, 55, d, false);
        min = Math.min(min, L.length);
        T(L.length >= 4, `nur ${L.length} Übungen: ${a} ${level} [${gear}] ${L.map(x => x.id)}`);
        T(
          L.every(x => V.canDo(V.EX[x.id], gear)),
          `Übung ohne Gerät: ${a} [${gear}]`,
        );
        T(new Set(L.map(x => x.id)).size === L.length, 'Übung doppelt');
      }
console.log('Krafteinheiten: mindestens', min, 'Übungen');

/* Wiedereinstieg nach Krankheit ohne Rad: Es bleibt bei einer Einheit an jedem zweiten Tag */
{
  set('2026-12-26T08:00:00');
  const s = V.blank();
  Object.assign(s.profile, {
    sports: ['tri', 'bike'],
    level: 'mid',
    equip: { bike: false, trainer: false, ergo: false, pool: true, tread: false, cross: false, season: null, light: false },
  });
  s.plan.start = '2026-12-21';
  s.ill = [{ id: 'i1', art: 'cold', since: '2026-12-20', free: '2026-12-23', w: [], plan: '2026-12-26' }];
  const g = V.generate(s, '2026-12-26', 3),
    R = g.sessions.filter(x => x.ramp);
  T(R.length === 0 || R.every(x => !RIDE.includes(x.sport)), 'Wiedereinstieg mit Rad trotz fehlendem Rad');
  console.log('Wiedereinstieg:', R.map(x => x.title).join(', ') || 'keine Rampe');
}

/* Ohne Angaben genau wie vorher */
if (process.env.ALT) {
  const A = load(process.env.ALT, '2026-12-26T08:00:00');
  let same = 0;
  for (let i = 0; i < 160; i++) {
    const day = days[i % days.length],
      a = person(V, day),
      c = JSON.parse(JSON.stringify(a));
    set(day + 'T08:00:00');
    A.set(day + 'T08:00:00');
    c.profile.perf.strength.gear = a.profile.perf.strength.gear = [...new Set([...a.profile.perf.strength.gear, 'barbell'])]; // ohne Langhantel teilt der Plan jetzt anders auf
    const x = strip(V.generate(a, day, 4).sessions),
      y = strip(A.V.generate(c, day, 4).sessions);
    T(x === y, `ohne Angaben anders als vorher ${i} ${a.profile.sports}`);
    if (x === y) same++;
  }
  console.log('unverändert ohne Angaben:', same, 'von 160');
}
console.log(`ok ${ok}, bad ${bad}`);
process.exit(bad ? 1 : 0);
