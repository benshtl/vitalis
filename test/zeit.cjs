/* Datum, Dienste, Schlafenszeiten und Trainingsfenster */
const V = require('./load.cjs')(['core.js', 'engine-time.js'], '2026-12-23T20:30:00');
const { D } = V;
let ok = 0,
  bad = 0;
const eq = (a, b, m) => {
  const A = JSON.stringify(a),
    B = JSON.stringify(b);
  if (A === B) ok++;
  else {
    bad++;
    console.log('FAIL', m, A, '!=', B);
  }
};
eq(D.today(), '2026-12-23', 'today');
eq(D.dow('2026-12-23'), 2, 'Mi');
eq(D.week('2026-12-23'), 52, 'KW');
eq(D.week('2027-01-01'), 53, 'KW Neujahr');
eq(D.week('2027-01-04'), 1, 'KW1');
eq(D.add('2026-03-28', 2), '2026-03-30', 'DST');
eq(D.addMonths('2026-01-31', 1), '2026-02-28', 'Monat');
eq(D.daysIn('2028-02-10'), 29, 'Schaltjahr');
const types = V.defaultTypes();
const prof = {
  sleep: { need: 8, bed: '22:30', wake: '06:30' },
  commute: 30,
  avail: { maxDay: 120, days: Array.from({ length: 7 }, () => ({ on: true, flex: true, m: 60 })) },
};
const wk = ['F', 'S', 'N', 'N', 'X', 'F', 'X'];
const mon = '2026-12-21';
const cal = wk.map((id, i) =>
  V.shiftEntry(
    types.find(t => t.id === id),
    D.add(mon, i),
  ),
);
const st = { types, profile: prof, cal };
for (let i = 0; i < 8; i++) {
  const d = D.add(mon, i),
    x = V.day(st, d);
  console.log(
    V.DAY2[D.dow(d)],
    V.dutyText(x).padEnd(40),
    'Schlaf',
    V.mh(x.sleepIn.s) + '-' + V.mh(x.sleepIn.e),
    x.sleepIn.kind,
    '| Fenster',
    V.winText(x),
    '| nap',
    x.nap ? V.mh(x.nap.s) : '-',
    'cap',
    x.cap,
    'open',
    x.openMin,
  );
}
const n = cal[2];
eq(V.crossesMidnight(n), true, 'Nacht über Mitternacht');
const sp = V.span(n);
eq(D.from(Math.floor(sp.e / 1440)), '2026-12-24', 'Ende Folgetag');
eq(V.mh(sp.e), '06:00', 'Ende Uhrzeit');
// Konflikte
const S = (date, start, dur, int = 'easy', sport = 'run') => ({ id: 's', date, start, dur, int, sport, status: 'planned' });
eq(!!V.conflict(st, S('2026-12-24', '05:30', 45)), true, 'Training während Nachtdienst am Folgetag');
eq(V.conflict(st, S('2026-12-24', '09:00', 45)).hard, true, 'Training im Tagschlaf');
console.log(V.conflict(st, S('2026-12-24', '09:00', 45)).text, '|', V.conflict(st, S('2026-12-24', '05:30', 45)).text);
eq(V.conflict(st, S('2026-12-24', '16:00', 45)), null, 'Training nach Schlaf ok');
eq(V.conflict(st, S('2026-12-25', '15:00', 45, 'hard')).hard, false, 'hart nach Nacht = weich');
// Bens Zeiten
const t2 = V.clone(types);
t2[0].start = '06:00';
t2[0].end = '15:00';
t2[0].sport = 60;
t2[0].sportKinds = ['run'];
t2[1].start = '12:00';
t2[1].end = '00:00';
t2[2].start = '17:15';
t2[2].end = '03:45';
const A = ['F', 'F', 'F', 'X', 'N', 'N', 'X'],
  B = ['X', 'S', 'S', 'S', 'X', 'X', 'X'];
const st2 = { types: t2, profile: prof, cal: V.expandPattern([...A, ...B], mon, 2, t2) };
for (let i = 0; i < 14; i++) {
  const d = D.add(mon, i),
    x = V.day(st2, d);
  console.log(
    V.DAY2[D.dow(d)],
    V.dutyText(x).padEnd(40),
    'Schlaf',
    V.mh(x.sleepIn.s) + '-' + V.mh(x.sleepIn.e),
    x.sleepIn.kind,
    '|',
    x.windows.map(w => w.kind[0] + V.mh(w.s) + '-' + V.mh(w.e)).join(' '),
  );
}
// ICS
const list = V.parseICS(V.sampleICS());
const en = V.icsToEntries(list, types);
en.forEach(e => console.log(e.date, e.title.padEnd(24), e.st || 'privat', e.start, e.end, e.conf.toFixed(2), e.why));
eq(en.length, 8, 'ICS Anzahl');
eq(en.filter(e => e.ok).length, 0, 'nichts blind bestätigt');
eq(V.crossesMidnight(en[2]), true, 'ICS Nacht');
const rr = V.parseICS(
  'BEGIN:VCALENDAR\nBEGIN:VEVENT\nSUMMARY:Lauftreff\nDTSTART:20261222T180000\nDTEND:20261222T190000\nRRULE:FREQ=WEEKLY;COUNT=3;BYDAY=TU,TH\nEND:VEVENT\nBEGIN:VEVENT\nSUMMARY:Langer Titel der\n  gefaltet ist\nDTSTART:20261231T220000Z\nDURATION:PT8H\nEND:VEVENT\nEND:VCALENDAR',
);
console.log(rr);
eq(rr.length, 4, 'RRULE');
console.log(
  V.parseRoster('Mo Früh, Di 14-22 Spät, Mi N, Do 22:00–06:00 Nacht, Fr frei, 26.12. Tagdienst, Quatsch', mon, types).map(e =>
    e.bad ? '?? ' + e.text : `${e.date} ${e.st} ${e.start}-${e.end} ${e.conf}`,
  ),
);
console.log(
  V.classify('Nacht', { start: '06:00' }, types),
  V.classify('S', { start: '14:00' }, types),
  V.classify('Spätdienst F', {}, types),
  V.classify('Yoga mit Nina', { start: '18:00' }, types),
  V.classify('Schicht Werk 2', { start: '21:45' }, types),
);
let threw = false;
try {
  V.parseICS('hallo');
} catch (e) {
  threw = e.message;
}
console.log(threw);
console.log('ok', ok, 'bad', bad);
process.exit(bad ? 1 : 0);
