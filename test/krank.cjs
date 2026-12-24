/* Krankheitspause: Verlauf, Plan, Wiedereinstieg, Rückweg. Läuft über viele Tage, Arten und Profile */
const load = require('./load.cjs');
let ok = 0,
  bad = 0;
const T = (c, m, x) => {
  if (c) ok++;
  else {
    bad++;
    if (bad < 40) console.log('✗', m, x === undefined ? '' : JSON.stringify(x).slice(0, 400));
  }
};
const files = ['core.js', 'exercises.js', 'foods.js', 'recipes.js', 'engine-time.js', 'engine-plan.js', 'engine-body.js', 'engine-ill.js', 'demo.js'];
const mk = (V, o = {}) => {
  const s = V.blank();
  Object.assign(s.profile, {
    name: 'T',
    birth: '1992-06-06',
    height: 178,
    weight: 75,
    sports: o.sports || ['run', 'bike', 'strength'],
    level: 'mid',
  });
  s.profile.goals.primary = o.goal || 'endurance';
  s.profile.avail.hours = o.h || 6;
  s.onboarded = true;
  s.mode = 'own';
  if (o.duty)
    for (let i = -3; i < 60; i++) {
      const ty = s.types.find(t => t.id === ['F', 'F', 'S', 'S', 'N', 'N', null, null][(i + 3) % 8]);
      if (ty) s.cal.push(V.shiftEntry(ty, V.D.add(V.D.today(), i)));
    }
  s.plan.start = V.D.mon(V.D.today());
  s.plan.sessions = V.generate(s, V.D.today(), 4).sessions;
  return s;
};
const apply = (st, P) => ({ ...st, ill: P.ill, plan: { ...st.plan, sessions: P.sessions, dropped: P.dropped } });
const check = (V, st, tag) => {
  const { D } = V,
    t = D.today(),
    by = {};
  for (const s of st.plan.sessions)
    if (s.status === 'planned' && s.date >= t && s.arch !== 'race') {
      const i = V.day(st, s.date),
        q = i.ill;
      (by[s.date] = by[s.date] || []).push(s);
      T(!q || q.phase === 'ramp', tag + ' Einheit in der Pause', [s.date, s.title]);
      if (i.fresh && s.src === 'auto') T(s.int !== 'hard' && !s.long, tag + ' zu viel in den ersten Tagen danach', [s.date, s.title]);
      if (q && q.phase === 'ramp') {
        T(s.int === 'easy' && s.dur <= q.max && s.dur >= 10, tag + ' Stufe überschritten', [s.date, s.title, s.dur, q]);
      }
      const c = V.conflict(st, s);
      T(!c || !c.hard, tag + ' Konflikt', [s.date, s.start, s.title, c]);
    }
  for (const d in by) {
    const i = V.day(st, d);
    if (i.ill || i.back) T(by[d].length === 1, tag + ' mehr als eine Einheit am Tag', d);
  }
  T(
    !V.replan(st, t, 40).length,
    tag + ' Umplanung offen',
    V.replan(st, t, 40)
      .map(x => x.reason)
      .slice(0, 2),
  );
  return by;
};
/* 1. Eckdaten */
{
  const V = load(files, '2026-12-24T10:00:00'),
    D = V.D,
    one = (k, t) => V.illness({ ill: [{ id: 'k', ...k }] }, t)[0].c;
  let c = one({ art: 'cold', since: '2026-12-24' }, '2026-12-24');
  T(c.phase === 'sick' && c.day === 1 && c.free === '2026-12-31' && c.start === '2027-01-02' && c.end === '2027-01-08', 'Erkältung, Vorschau', c);
  c = one({ art: 'cold', since: '2026-12-24' }, '2027-01-05');
  T(c.free === '2027-01-06' && c.start === '2027-01-08', 'Schätzung wandert mit', c);
  c = one({ art: 'cold', since: '2026-12-24', free: '2026-12-28' }, '2026-12-28');
  T(c.phase === 'wait' && c.start === '2026-12-30' && c.end === '2027-01-05', 'Zwei beschwerdefreie Tage', c);
  T(
    one({ art: 'cold', since: '2026-12-24', free: '2026-12-28' }, '2026-12-30').phase === 'ramp' &&
      one({ art: 'cold', since: '2026-12-24', free: '2026-12-28' }, '2027-01-05').phase === 'done',
    'Phasenwechsel',
  );
  c = one({ art: 'flu', since: '2026-12-24', free: '2026-12-27' }, '2026-12-28');
  T(c.start === '2027-01-07' && c.end === '2027-01-19' && c.phase === 'wait', 'Grippe: mindestens 14 Tage', c);
  c = one({ art: 'cough', since: '2026-12-24', free: '2026-12-26' }, '2026-12-26');
  T(c.start === '2026-12-31', 'Husten: mindestens 7 Tage', c);
  c = one({ art: 'gut', since: '2026-12-24', free: '2026-12-25' }, '2026-12-25');
  T(c.start === '2026-12-27' && c.end === '2026-12-31', 'Magen-Darm', c);
  c = one({ art: 'flu', since: '2026-12-24', free: '2026-12-30', end: '2026-12-30' }, '2026-12-30');
  T(c.phase === 'done' && c.start === '2026-12-30' && c.end === '2026-12-30', 'Vorzeitig beendet', c);
  const st = { ill: [{ id: 'k', art: 'cold', since: '2026-12-24', free: '2026-12-28' }] };
  T(
    D.range('2026-12-23', 21)
      .map(d => {
        const i = V.illOn(st, d);
        return !i ? '-' : i.phase === 'ramp' ? i.step : i.phase[0];
      })
      .join('') === '-ssssww112233bbbbbbb-',
    'Tagesfolge',
    D.range('2026-12-23', 21)
      .map(d => {
        const i = V.illOn(st, d);
        return !i ? '-' : i.phase === 'ramp' ? i.step : i.phase[0];
      })
      .join(''),
  );
  T(V.illOn({}, '2026-12-24') === null && V.illNow({ ill: undefined }) === null, 'Ohne Angaben keine Wirkung');
}
/* 2. Viele Tage, Arten und Profile */
const P = [
  { duty: 1 },
  { sports: ['run'], h: 4 },
  { sports: ['tri', 'swim', 'bike', 'run'], h: 9, duty: 1 },
  { sports: ['bodybuilding'], goal: 'muscle', h: 5 },
  { sports: ['strength'], goal: 'strength' },
  { sports: ['swim'], h: 4 },
  { sports: ['yoga'], goal: 'mobility', h: 3 },
  { sports: ['fitness', 'strength'], goal: 'health', h: 3 },
];
let n = 0,
  lone = 0;
for (let k = 0; k < 24; k++) {
  const day = new Date(Date.UTC(2026, 11, 24 + k * 3)).toISOString().slice(0, 10),
    V = load(files, day + 'T0' + (6 + (k % 3)) + ':10:00'),
    { D } = V,
    o = P[k % P.length],
    st = mk(V, o),
    t = D.today();
  if (!st.plan.sessions.some(s => s.status === 'planned')) {
    console.log('kein Plan', o);
    continue;
  }
  for (const art of ['cold', 'cough', 'flu', 'gut']) {
    n++;
    const tag = `${day} ${art} ${k % P.length}`,
      back = k % 4,
      P1 = V.illPlan(st, [{ id: 'k1', art, since: D.add(t, -back), free: null, end: null }]),
      s1 = apply(st, P1);
    T(P1.had && P1.ill[0].plan === P1.k.c.start, tag + ' Vorschau ohne Einstieg');
    check(V, s1, tag + ' krank');
    T(
      P1.ramp.length >= Math.floor(V.ILL[art].ramp / 2) - 1 && P1.ramp.length >= 1,
      tag + ' zu wenige Einheiten im Einstieg',
      P1.ramp.map(s => s.date),
    );
    T(P1.next && P1.next.date >= P1.k.c.end, tag + ' kein normales Training danach', P1.next && P1.next.date);
    T(!V.missed(s1).length, tag + ' Krankheitstage gelten als verpasst');
    const same = V.illPlan(s1, s1.ill);
    T(
      JSON.stringify(same.sessions.map(s => s.id).sort()) === JSON.stringify(s1.plan.sessions.map(s => s.id).sort()),
      tag + ' zweiter Aufbau weicht ab',
    );
    const P2 = V.illPlan(
        s1,
        s1.ill.map(x => ({ ...x, free: t })),
      ),
      s2 = apply(s1, P2);
    check(V, s2, tag + ' beschwerdefrei');
    T(P2.k ? P2.k.c.start <= P1.k.c.start : true, tag + ' früher zurück');
    const P3 = V.illPlan(
        s2,
        s2.ill.map(x => ({ ...x, free: x.free || t, end: t })),
      ),
      s3 = apply(s2, P3);
    T(!P3.k && P3.next, tag + ' nach dem Beenden kein Plan');
    check(V, s3, tag + ' beendet');
    const wk = d =>
      V.sum(
        s3.plan.sessions.filter(s => s.status === 'planned' && s.date >= d && s.date < D.add(d, 7)),
        s => s.dur,
      );
    const P4 = V.illPlan(s2, []),
      s4 = apply(s2, P4);
    T(
      !s4.plan.sessions.some(s => s.ill || s.ramp) && !P4.k && P4.next,
      tag + ' Löschen lässt Reste',
      s4.plan.sessions.filter(s => s.ill || s.ramp).map(s => s.date),
    );
    check(V, s4, tag + ' gelöscht');
    const w0 = V.sum(
        st.plan.sessions.filter(s => s.status === 'planned' && s.date >= D.add(t, 7) && s.date < D.add(t, 14)),
        s => s.dur,
      ),
      b = P1.k.c.end,
      w1 = V.sum(
        P1.sessions.filter(s => s.status === 'planned' && s.date >= b && s.date < D.add(b, 7)),
        s => s.dur,
      );
    if (w1 > w0 * 1.15 && w0 > 60) {
      lone++;
      if (lone < 4) console.log('  Hinweis: Woche danach', w1, 'statt', w0, tag);
    }
  }
}
/* 3. Eigene Einheiten, vergangene Tage, Werte */
{
  const V = load(files, '2026-12-28T09:00:00'),
    { D } = V,
    st = mk(V, { duty: 1 });
  const u1 = V.newSession('run_tempo', '2026-12-30', '17:00', 50),
    u2 = V.newSession('run_easy', '2027-01-20', '17:00', 40),
    old = V.newSession('run_int', '2026-12-27', '10:00', 45, 'auto');
  st.plan.sessions.push(u1, u2, old);
  const P1 = V.illPlan(st, [{ id: 'k', art: 'cold', since: '2026-12-26', free: null, end: null }]),
    s1 = apply(st, P1),
    g = id => s1.plan.sessions.find(s => s.id === id);
  T(
    g(u1.id).status === 'skipped' && g(u1.id).ill === 'k' && g(old.id).status === 'skipped' && g(u2.id).status === 'planned',
    'Eigene und vergangene Einheiten',
    [g(u1.id), g(old.id)],
  );
  T(
    P1.out.some(s => s.id === u1.id),
    'Weggefallene Einheiten werden genannt',
  );
  T(V.consistency(s1, '2026-12-26', '2026-12-31').pl === 0, 'Krankheit senkt die Konstanz nicht');
  const s2 = apply(s1, V.illPlan(s1, []));
  T(
    s2.plan.sessions.find(s => s.id === u1.id).status === 'planned' && !('ill' in s2.plan.sessions.find(s => s.id === u1.id)),
    'Eigene Einheit kommt zurück',
  );
  s1.rec['2026-12-28'] = { sleep: 8, quality: 95, sore: 1, fatigue: 1, stress: 1 };
  const R = V.readiness(s1, '2026-12-28');
  T(R.score <= 35 && /krank gemeldet/.test(R.note), 'Gute Werte überdecken die Krankheit nicht', R.score);
  T(V.dayAdvice(s1).t === 'Heute nur erholen', 'Tagesempfehlung');
  const lose = { ...s1, profile: { ...s1.profile, goals: { ...s1.profile.goals, primary: 'lose' } } };
  T(V.targets(lose).adj === 0 && V.targets({ ...lose, ill: [] }).adj < 0, 'Kein Kaloriendefizit, solange krank', [
    V.targets(lose).adj,
    V.targets({ ...lose, ill: [] }).adj,
  ]);
  T(
    !V.hints(s1).some(h => ['rest', 'easy', 'key', 'easier', 'missed', 'log', 'protein'].includes(h.id)),
    'Keine Trainingshinweise',
    V.hints(s1).map(h => h.id),
  );
  for (let i = 1; i <= 14; i++) st.rec[D.add('2026-12-28', -i)] = { rhr: 50 + (i % 3) };
  st.rec['2026-12-28'] = { rhr: 63, sleep: 7 };
  T(V.pulseUp(st) === 12 && V.hints(st).some(h => h.id === 'pulse' && h.act.go === 'ill'), 'Erhöhter Ruhepuls', V.pulseUp(st));
  st.rec['2026-12-28'].rhr = 58;
  T(V.pulseUp(st) === 0, 'Kleine Abweichung bleibt ohne Hinweis');
  const none = { ...st, plan: { ...st.plan, sessions: [] } },
    P5 = V.illPlan(none, [{ id: 'k', art: 'flu', since: '2026-12-28', free: null, end: null }]);
  T(!P5.had && !P5.sessions.length && !P5.ill[0].plan, 'Ohne Plan wird keiner erfunden');
  T(V.conflict(s1, { ...u1, status: 'planned', date: '2026-12-29' }).ill === true, 'Neue Einheit in der Pause meldet Konflikt');
}
console.log(`${n} Fälle, ok ${ok}, bad ${bad}${lone ? `, Woche danach zu voll in ${lone}` : ''}`);
process.exit(bad ? 1 : 0);
