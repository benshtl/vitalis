/* Sicherungscode: Zusammenführen zweier Bestände, feste Fälle und viele zufällige Verläufe */
const V = require('./load.cjs')(
  [
    'core.js',
    'exercises.js',
    'foods.js',
    'recipes.js',
    'engine-time.js',
    'engine-plan.js',
    'engine-body.js',
    'engine-ill.js',
    'demo.js',
    'store.js',
    'transfer.js',
  ],
  '2026-12-24T10:00:00',
);
let bad = 0;
const T = (c, m, x) => {
    if (!c) bad++;
    console.log(c ? '✓' : '✗ FEHLER', m, c || x === undefined ? '' : JSON.stringify(x).slice(0, 400));
  },
  { D } = V,
  t = D.today();
const base = () => {
  const s = V.blank();
  Object.assign(s.profile, { name: 'T', birth: '1992-06-06', height: 178, weight: 75, sports: ['run'], level: 'mid' });
  s.profile.goals.primary = 'endurance';
  s.onboarded = true;
  for (let i = 0; i < 20; i++) {
    const ty = s.types.find(q => q.id === ['F', 'S', 'N', null][i % 4]);
    if (ty) s.cal.push(V.shiftEntry(ty, D.add(t, i)));
  }
  s.plan.start = D.mon(t);
  s.plan.sessions = V.generate(s, t, 4).sessions;
  s.log = [
    { id: 'l1', date: D.add(t, -2), start: '10:00', sport: 'run', dur: 40, load: 120, title: 'A' },
    { id: 'l2', date: D.add(t, -1), start: '18:00', sport: 'bike', dur: 60, load: 180, title: 'B' },
  ];
  s.food.days[t] = {
    items: [
      { id: 'i1', name: 'Haferflocken' },
      { id: 'i2', name: 'Banane' },
    ],
    water: 500,
  };
  s.rec[t] = { sleep: 7, src: 'user' };
  s.body = [{ id: 'b1', date: D.add(t, -3), w: 75 }];
  s.events = [{ id: 'e1', name: 'Lauf', type: 'half', date: D.add(t, 90), prio: 'A' }];
  return JSON.parse(JSON.stringify(s));
};
const K = ['profile', 'settings', 'types', 'events', 'cal', 'plan', 'log', 'food', 'lib', 'mealplan', 'shop', 'rec', 'body', 'ill'],
  cut = s => Object.fromEntries(K.map(k => [k, s[k]])),
  c = V.canon,
  copy = x => JSON.parse(JSON.stringify(x)),
  M = (a, b, o) => V.mergeParts(cut(a), cut(b), o && cut(o)),
  ids = L =>
    L.map(x => x.id)
      .sort()
      .join();
{
  const o = base(),
    a = copy(o),
    b = copy(o);
  T(c(M(a, b, o).r) === c(M(o, o, o).r), 'Gleich bleibt gleich');
}
{
  const o = base(),
    a = copy(o),
    b = copy(o);
  a.log.push({ id: 'l3', date: t, start: '09:00', sport: 'run', dur: 30, load: 90 });
  b.food.days[t].items = b.food.days[t].items.filter(i => i.id !== 'i2');
  b.log = b.log.filter(l => l.id !== 'l1');
  const r = M(a, b, o).r;
  T(ids(r.log) === 'l2,l3' && ids(r.food.days[t].items) === 'i1', 'Neues bleibt, Gelöschtes fehlt', [ids(r.log), ids(r.food.days[t].items)]);
}
{
  const o = base(),
    a = copy(o),
    b = copy(o);
  a.log[0].rpe = 7;
  b.log = b.log.filter(l => l.id !== 'l1');
  T(ids(M(a, b, o).r.log) === 'l1,l2', 'Hier geändert und dort gelöscht: bleibt');
}
{
  const o = base(),
    a = copy(o),
    b = copy(o),
    s = a.plan.sessions.find(x => x.status === 'planned'),
    q = b.plan.sessions.find(x => x.id === s.id);
  s.status = 'done';
  s.logId = 'l9';
  a.log.push({ id: 'l9', sessionId: s.id, date: s.date, start: '12:00', sport: s.sport, dur: s.dur, load: 1 });
  q.start = '05:55';
  const z = M(a, b, o).r.plan.sessions.find(x => x.id === s.id);
  T(z.status === 'done' && z.logId === 'l9' && z.start === '05:55', 'Dieselbe Einheit hier erledigt, dort verschoben', z);
}
{
  const o = base(),
    a = copy(o),
    b = copy(o);
  b.plan.sessions = V.generate({ ...V.blank(), ...b, onboarded: true }, t, 4).sessions.map((s, i) => ({ ...s, id: 'neu' + i }));
  const d = a.plan.sessions[0];
  d.status = 'done';
  d.logId = 'l1';
  const r = M(a, b, o).r;
  T(
    r.plan.sessions.filter(s => s.status === 'planned').every(s => s.id.startsWith('neu')) &&
      r.plan.sessions.some(s => s.id === d.id && s.status === 'done') &&
      r.plan.sessions.length === b.plan.sessions.length + 1,
    'Dort neu geplant, hier eine Einheit erledigt',
    r.plan.sessions.length,
  );
}
{
  const a = base(),
    b = base();
  a.plan.sessions.forEach((s, i) => (s.id = 'a' + i));
  b.plan.sessions.forEach((s, i) => (s.id = 'b' + i));
  a.cal.forEach((s, i) => (s.id = 'ca' + i));
  b.cal.forEach((s, i) => (s.id = 'cb' + i));
  a.events[0].id = 'ea';
  b.events[0].id = 'eb';
  a.plan.sessions[0].status = 'done';
  a.plan.sessions[0].logId = 'l1';
  a.mealplan[t] = { d: [{ id: 'm1', r: 'x' }] };
  b.mealplan[t] = { d: [{ id: 'm2', r: 'y' }] };
  a.log[1].id = 'andere';
  const { r, as } = M(a, b, null),
    dup = Object.keys(as).length;
  T(
    r.plan.sessions.filter(s => s.status === 'planned').every(s => s.id[0] === 'b') &&
      r.plan.sessions.some(s => s.id === 'a0') &&
      r.cal.every(e => e.id.startsWith('cb')) &&
      r.events.length === 1 &&
      r.mealplan[t].d.length === 1 &&
      r.mealplan[t].d[0].id === 'm2',
    'Getrennte Profile: Geplantes nur aus dem Code',
    [r.cal.length, r.events.length],
  );
  T(ids(r.log) === 'l1,l2' && dup === 1, 'Getrennte Profile: gleiches Training einmal', [ids(r.log), dup]);
}
{
  const o = base(),
    a = copy(o),
    b = copy(o),
    s = a.plan.sessions[2];
  Object.assign(s, { status: 'done', logId: 'x1' });
  a.log.push({ id: 'x1', sessionId: s.id, date: s.date, start: '07:00', sport: 'run', dur: 42, load: 100, rpe: 5, note: 'gut' });
  b.log.push({
    id: 'y1',
    sessionId: null,
    date: s.date,
    start: '07:04',
    sport: 'run',
    dur: 44,
    load: 110,
    dist: 8.1,
    hr: 150,
    src: 'strava',
    ext: 'strava:1',
  });
  const { r, as } = M(a, b, o),
    dup = Object.keys(as).length,
    l = r.log.find(x => x.id === 'y1'),
    q = r.plan.sessions.find(x => x.id === s.id);
  T(
    dup === 1 && !r.log.some(x => x.id === 'x1') && l.sessionId === s.id && l.note === 'gut' && l.dist === 8.1 && q.logId === 'y1',
    'Von Hand und aus Strava: ein Training mit allen Angaben',
    [l, q.logId],
  );
}
{
  const o = base(),
    a = copy(o),
    b = copy(o);
  a.body.push({ id: 'ba', date: t, w: 74.5 });
  b.body.push({ id: 'bb', date: t, bf: 14 });
  const r = M(a, b, o).r;
  T(r.body.length === 2 && r.body[1].w === 74.5 && r.body[1].bf === 14, 'Zwei Körperwerte an einem Tag');
}
{
  const o = base(),
    a = copy(o),
    b = copy(o),
    s = a.plan.sessions[1];
  Object.assign(o.plan.sessions[1], { status: 'done', logId: 'l1' });
  Object.assign(s, { status: 'done', logId: 'l1' });
  const q = b.plan.sessions[1];
  q.status = 'planned';
  delete q.logId;
  b.log = b.log.filter(l => l.id !== 'l1');
  const r = M(a, b, o).r;
  T(
    r.plan.sessions.find(x => x.id === s.id).status === 'planned' && !r.log.some(l => l.id === 'l1'),
    'Dort gelöschtes Training: Einheit wieder geplant',
  );
}
{
  const o = base(),
    a = copy(o),
    b = copy(o);
  a.settings.theme = 'light';
  b.settings.units.w = 'lb';
  a.profile.weight = 74;
  b.profile.weight = 73;
  a.profile.avail.hours = 8;
  const r = M(a, b, o).r;
  T(
    r.settings.theme === 'light' && r.settings.units.w === 'lb' && r.profile.weight === 73 && r.profile.avail.hours === 8,
    'Einstellungen einzeln, bei Widerspruch der Code',
  );
}
/* Zufall: getrennte Änderungen auf beiden Seiten, danach muss alles stimmen, gleich in welche Richtung übertragen wird */
let n = 0,
  f = 0;
for (let k = 0; k < 400; k++) {
  const rnd = V.rng(k + 1),
    pick = L => L[Math.floor(rnd() * L.length)],
    o = base(),
    S = [copy(o), copy(o)],
    used = new Set(),
    add = [],
    gone = [];
  S.forEach((s, w) => {
    for (let i = 0; i < 8; i++) {
      const x = rnd();
      if (x < 0.25) {
        const id = 'n' + w + i + k;
        s.log.push({ id, date: D.add(t, -5 - i - w * 9), start: '08:00', sport: 'run', dur: 30, load: 60 });
        add.push(['log', id]);
      } else if (x < 0.4) {
        const q = pick(o.plan.sessions);
        if (used.has(q.id)) continue;
        used.add(q.id);
        s.plan.sessions = s.plan.sessions.filter(y => y.id !== q.id);
        gone.push(['ses', q.id]);
      } else if (x < 0.6) {
        const q = pick(o.plan.sessions);
        if (used.has(q.id)) continue;
        used.add(q.id);
        s.plan.sessions.find(y => y.id === q.id).start = '0' + (i % 9) + ':30';
        add.push(['ses', q.id]);
      } else if (x < 0.75) {
        const id = 'f' + w + i + k;
        s.food.days[t].items.push({ id, name: id });
        add.push(['food', id]);
      } else if (x < 0.85) {
        const q = pick(o.cal);
        if (used.has(q.id)) continue;
        used.add(q.id);
        s.cal = s.cal.filter(y => y.id !== q.id);
        gone.push(['cal', q.id]);
      } else {
        const d = D.add(t, -20 - i - 10 * w);
        s.rec[d] = { sleep: 6 + rnd(), src: 'user' };
        add.push(['rec', d]);
      }
    }
  });
  const r1 = M(S[0], S[1], o).r,
    r2 = M(S[1], S[0], o).r,
    get = r => ({
      log: r.log.map(x => x.id),
      ses: r.plan.sessions.map(x => x.id),
      food: r.food.days[t].items.map(x => x.id),
      cal: r.cal.map(x => x.id),
      rec: Object.keys(r.rec),
    }),
    g = get(r1),
    srt = r =>
      c({
        ...r,
        cal: [...r.cal].sort(V.by(x => x.id)),
        log: [...r.log].sort(V.by(x => x.id)),
        plan: { ...r.plan, sessions: [...r.plan.sessions].sort(V.by(x => x.id)) },
        food: { days: { [t]: { ...r.food.days[t], items: [...r.food.days[t].items].sort(V.by(x => x.id)) } } },
      });
  n++;
  const good =
    add.every(([k2, id]) => g[k2].includes(id)) &&
    gone.every(([k2, id]) => !g[k2].includes(id)) &&
    Object.values(g).every(L => new Set(L).size === L.length) &&
    srt(r1) === srt(r2) &&
    c(M(r1, S[1], S[1]).r) === c(M(r1, r1, r1).r);
  if (!good) {
    f++;
    if (f < 4)
      T(false, 'Zufallsverlauf ' + k, [
        add.filter(([k2, id]) => !g[k2].includes(id)),
        gone.filter(([k2, id]) => g[k2].includes(id)),
        srt(r1) === srt(r2),
      ]);
  }
}
T(!f, `${n} zufällige Verläufe, ${f} falsch`);
console.log(bad ? bad + ' Fehler' : 'Zusammenführen bestanden');
process.exit(bad ? 1 : 0);
