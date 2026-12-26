/* Prüft das Einlesen von Garmin-, Strava- und Apple-Health-Dateien mit nachgebauten Exporten. Alle Werte sind erfunden. */
process.env.TZ = 'Europe/Berlin';
const X = require('./exporte.cjs'),
  V = require('./load.cjs')(['core.js', 'engine-file.js'], '2026-12-26T12:00:00');
let n = 0,
  bad = 0;
const ok = (c, m, x) => {
    n++;
    if (!c) {
      bad++;
      console.log('✗ FEHLER ' + m, x === undefined ? '' : JSON.stringify(x).slice(0, 700));
    }
  },
  eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m, { ist: a, soll: b }),
  file = (name, c, dir) => Object.assign(new Blob([c]), { name, ...(dir && { webkitRelativePath: dir }) }),
  read = (...F) => V.readFiles(F),
  near = (a, b, t) => Math.abs(a - b) <= t,
  st0 = () => ({ log: [], plan: { sessions: [] } }),
  logs = (r, max) => r.acts.map(a => V.fileLog(a, max)),
  pick = (o, k) => Object.fromEntries(k.map(x => [x, o && o[x]]));

const ACTS = [
  { id: 101, at: '2026-12-20T07:30', type: 'running', name: 'Musterstadt Laufen', min: 45, m: 8200, kcal: 560, hr: 142, top: 171, up: 64 },
  { id: 102, at: '2026-12-21T18:00', type: 'strength_training', name: 'Kraft', min: 60, kcal: 300, hr: 110, top: 150, rpe: 7 },
  { id: 103, at: '2026-12-22T17:00', type: 'indoor_cycling', name: '', min: 90, m: 38000, kcal: 700, hr: 135, top: 160, w: 170 },
  { id: 104, at: '2026-12-23T12:15', type: 'lap_swimming', name: 'Bahnschwimmen', min: 40, mov: 12, m: 1800, kcal: 380, hr: 128, top: 150 },
  { id: 200, at: '2026-08-16T09:00', type: 'multi_sport', name: 'Triathlon', min: 160, m: 51500, kcal: 2000 },
  { id: 201, at: '2026-08-16T09:00', type: 'open_water_swimming', name: 'Schwimmen', min: 28, m: 1500, parent: 200 },
  { id: 202, at: '2026-08-16T09:28', type: 'transition_v2', name: 'Wechsel', min: 3, parent: 200 },
  { id: 203, at: '2026-08-16T09:31', type: 'road_biking', name: 'Rad', min: 75, m: 40000, parent: 200 },
  { id: 204, at: '2026-08-16T10:49', type: 'running', name: 'Lauf', min: 50, m: 10000, parent: 200 },
  { id: 300, at: '2024-03-01T08:00', type: 'hiking', name: 'Wanderung', min: 200, m: 14000, up: 500 },
  { id: 301, at: '2026-12-19T21:00', type: 'meditation', name: 'Meditation', min: 10 },
];

(async () => {
  /* ---------- Garmin-Konto-Export ---------- */
  for (const [t, o] of [
    ['gepackt', {}],
    ['ungepackt', { store: true }],
    ['ZIP64', { zip64: true }],
    ['Größen hinter den Daten', { desc: true }],
  ]) {
    const r = await read(file('garmin.zip', X.garminZip({ acts: ACTS, end: '2026-12-26', o })));
    eq([r.er.length, r.odd, r.bad], [0, 0, 0], `Garmin ${t}: alles lesbar`);
    eq([...r.kinds], ['garmin'], `Garmin ${t}: erkannt`);
    eq(r.acts.length, 10, `Garmin ${t}: Triathlon zählt über die Teilstrecken`);
    eq([Object.keys(r.days).length, r.body.length], [60, 2], `Garmin ${t}: Nächte und Gewicht`);
  }
  const g = await read(file('garmin.zip', X.garminZip({ acts: ACTS, end: '2026-12-26' })));
  const L = logs(g, 188),
    by = id => L.find(l => l && l.ext === 'garmin:' + id);
  eq(L.filter(Boolean).length, 8, 'Wechselzone und Meditation sind kein Training');
  eq(
    pick(by(101), ['date', 'start', 'sport', 'title', 'dur', 'dist', 'elev', 'kcal', 'hr', 'rpe', 'est', 'arch']),
    {
      date: '2026-12-20',
      start: '07:30',
      sport: 'run',
      title: 'Musterstadt Laufen',
      dur: 45,
      dist: 8.2,
      elev: 64,
      kcal: 560,
      hr: 142,
      rpe: 5,
      est: 'hr',
      arch: 'run_easy',
    },
    'Lauf: Einheiten, Ortszeit und Anstrengung aus dem Puls',
  );
  eq(
    pick(by(102), ['sport', 'rpe', 'est', 'dist']),
    { sport: 'strength', rpe: 7, est: undefined, dist: undefined },
    'Eigene Anstrengung aus Garmin gilt',
  );
  eq(
    pick(by(103), ['sport', 'title', 'watts', 'arch']),
    { sport: 'bike', title: 'Radfahren', watts: 170, arch: 'bike_long' },
    'Rad mit Leistung, ohne Namen',
  );
  eq(pick(by(104), ['sport', 'dur', 'dist']), { sport: 'swim', dur: 40, dist: 1.8 }, 'Zu kurze Bewegungszeit wird nicht übernommen');
  eq(pick(by(300), ['sport', 'title', 'elev']), { sport: 'other', title: 'Wanderung', elev: 500 }, 'Wandern');
  eq(
    g.days['2026-12-26'],
    { sleep: 7.75, quality: 89, resp: 13.6, deep: 93, rem: 116, awake: 15, src: 'garmin', rhr: 54, hrv: 58 },
    'Nacht mit allen Werten',
  );
  ok(!('hrv' in g.days[X.addD('2026-12-26', -59)]), 'Fehlende HRV bleibt leer');
  eq(
    g.body.map(b => b.w),
    [68.4, 67.9],
    'Wiederholtes Gewicht zählt einmal',
  );
  eq([g.hints.hrMax.v, g.hints.ftp.v, g.hints.pb5.v, g.hints.pb10.v], [188, 210, 1394, 2951], 'Maximalpuls, FTP und Rekorde');
  /* Nickerchen, alter Datumsaufbau, kaputte Datei im Archiv */
  const F = 'DI_CONNECT/',
    odd = await read(
      file(
        'x.zip',
        X.zip({
          [F + 'a_sleepData.json']: JSON.stringify([
            X.night('2026-12-01', 1.5, { score: 40 }),
            X.night('2026-12-01', 7, { score: 82 }),
            { calendarDate: '2026-12-02' },
          ]),
          [F + 'UDSFile_a.json']: JSON.stringify([
            { calendarDate: { date: 'Sep 2, 2026 12:00:00 AM' }, restingHeartRate: 49 },
            { calendarDate: '2026-12-01', restingHeartRate: 0, currentDayRestingHeartRate: 51 },
            { calendarDate: '2026-12-03', restingHeartRate: 9 },
          ]),
          [F + 'b_sleepData.json']: '{kaputt',
          [F + '0_summarizedActivities.json']: JSON.stringify([
            {
              activityId: 7,
              activityType: { typeKey: 'trail_running' },
              name: 'Trail',
              startTimeGmt: Date.parse('2026-07-01T05:00:00Z'),
              duration: 36e5,
              distance: 1e6,
            },
            { name: 'ohne alles' },
          ]),
        }),
      ),
    );
  eq(
    [odd.days['2026-12-01'].sleep, odd.days['2026-12-01'].quality, odd.days['2026-12-01'].rhr],
    [7, 82, 51],
    'Längste Schlafphase des Tages ist die Nacht',
  );
  eq(
    [odd.days['2026-09-02'], odd.days['2026-12-02'], odd.days['2026-12-03']],
    [{ rhr: 49, src: 'garmin' }, undefined, undefined],
    'Altes Datum lesbar, Unplausibles bleibt leer',
  );
  eq([odd.bad, odd.er.length, odd.acts.length], [1, 0, 1], 'Kaputte Datei im Archiv wird gezählt, der Rest gelesen');
  eq(
    pick(V.fileLog(odd.acts[0]), ['date', 'start', 'sport', 'dist']),
    { date: '2026-07-01', start: '07:00', sport: 'run', dist: 10 },
    'Startzeit aus der Weltzeit, Sommerzeit',
  );

  /* ---------- Strava ---------- */
  const S = [
    {
      id: '9001',
      date: 'Dec 20, 2026, 6:31:10 AM',
      name: 'Morgenlauf, "locker"',
      type: 'Run',
      note: 'Zeile 1\nZeile 2, mit Komma',
      el: 2800,
      mv: 2700,
      m: 8210,
      hr: 143,
      top: 172,
      up: 60,
      kcal: 555,
      re: 41,
    },
    {
      id: '9002',
      date: 'Dec 24, 2026, 1:05:00\u202fPM',
      name: 'Rad',
      type: 'Virtual Ride',
      el: 3700,
      mv: 3600,
      m: 31000,
      hr: 138,
      top: 160,
      w: 181,
      re: 60,
      pe: 6,
    },
    { id: '9003', date: 'Jul 3, 2026, 4:00:00 PM', name: 'Krafttraining', type: 'Weight Training', el: 3000, mv: 3000, m: 0, hr: 105 },
    { id: '9004', date: 'Jul 4, 2026, 12:10:00 AM', name: 'Bad', type: 'Swim', el: 1900, mv: 1800, m: 1500 },
    { id: '9005', date: 'irgendwann', name: '?', type: 'Run', el: 100, mv: 100, m: 100 },
  ];
  const s = await read(file('export_1.zip', X.stravaZip(S))),
    SL = logs(s, 188),
    sb = id => SL.find(l => l && l.ext === 'strava:' + id);
  eq([[...s.kinds], s.acts.length, s.odd, s.er.length], [['strava'], 4, 1, 0], 'Strava-Archiv erkannt, unlesbares Datum gezählt');
  eq(
    pick(sb('9001'), ['date', 'start', 'sport', 'title', 'dur', 'dist', 'elev', 'kcal', 'hr', 'rpe', 'est']),
    {
      date: '2026-12-20',
      start: '07:31',
      sport: 'run',
      title: 'Morgenlauf, "locker"',
      dur: 45,
      dist: 8.21,
      elev: 60,
      kcal: 555,
      hr: 143,
      rpe: 4,
      est: 're',
    },
    'Strava: Weltzeit in Ortszeit, Anführungszeichen und Zeilenumbrüche',
  );
  eq(
    pick(sb('9002'), ['start', 'sport', 'watts', 'rpe', 'est']),
    { start: '14:05', sport: 'bike', watts: 181, rpe: 6, est: undefined },
    'Eigene Anstrengung aus Strava gilt',
  );
  eq(
    pick(sb('9004'), ['date', 'start', 'sport', 'dist']),
    { date: '2026-07-04', start: '02:10', sport: 'swim', dist: 1.5 },
    'Schwimmen in Metern, Sommerzeit',
  );
  for (const [d, f] of [
    ['20.12.2026, 06:31:10', 'mit Punkten'],
    ['20. Dez. 2026, 06:31:10', 'mit Monatsname'],
    ['20.12.26, 06:31', 'mit zweistelligem Jahr'],
    ['2026-12-20 06:31:10', 'nach ISO'],
  ]) {
    const r = await read(
      file(
        'activities.csv',
        X.stravaCsv(
          [
            { ...S[0], date: d, type: 'Lauf' },
            { ...S[1], date: d, type: 'Virtuelle Radfahrt' },
            { ...S[2], date: d, type: 'Krafttraining' },
          ],
          true,
        ),
      ),
    );
    eq(
      logs(r, 188).map(l => l && [l.sport, l.date, l.start, l.dist]),
      [
        ['run', '2026-12-20', '07:31', 8.21],
        ['bike', '2026-12-20', '07:31', 31],
        ['strength', '2026-12-20', '07:31', undefined],
      ].map(x => JSON.parse(JSON.stringify(x)).map((y, i) => (i === 3 && y === null ? undefined : y))),
      'Strava auf Deutsch, Datum ' + f,
    );
  }
  const small =
    'Activity ID,Activity Date,Activity Name,Activity Type,Activity Description,Elapsed Time,Distance,Commute,Activity Gear,Filename\n77001,"Dec 1, 2018, 7:00:00 AM",Alt,Run,,1800,5.01,false,,activities/1.gpx\n77002,"Dec 2, 2018, 7:00:00 AM",Alt,Swim,,1800,1200,false,,\n';
  eq(
    logs(await read(file('activities.csv', small))).map(l => [l.sport, l.dur, l.dist]),
    [
      ['run', 30, 5.01],
      ['swim', 30, 1.2],
    ],
    'Älteres Strava-Archiv mit wenigen Spalten',
  );

  /* ---------- Garmin-Listen ---------- */
  const list =
      'Activity Type,Date,Favorite,Title,Distance,Calories,Time,Avg HR,Max HR,Aerobic TE,Avg Pace,Total Ascent,Moving Time\nRunning,2026-12-20 07:30:05,false,Musterstadt Laufen,8.20,"1,060",00:45:12,142,171,3.1,5:30,64,00:44:58\nLap Swimming,2026-12-23 12:15:00,false,Bad,"1,800",380,00:40:00,128,150,2.0,--,--,--\nTrack Running,2026-12-10 18:00:00,false,Bahn,"5,000",380,00:25:00,--,--,2.0,--,--,--\n',
    de =
      '\ufeffAktivitätstyp;Datum;Favorit;Titel;Distanz;Kalorien;Zeit;Ø Herzfrequenz;Max. Herzfrequenz;Aerober TE;Ø Pace;Anstieg gesamt;Zeit in Bewegung\nLaufen;2026-12-20 07:30:05;false;Musterstadt Laufen;8,20;1.060;00:45:12;142;171;3,1;5:30;64;00:44:58\nSchwimmbadschwimmen;2026-12-23 12:15:00;false;Bad;1.800;380;00:40:00;128;150;2,0;--;--;--\nBahnlaufen;2026-12-10 18:00:00;false;Bahn;5.000;380;00:25:00;--;--;2,0;--;--;--\n',
    soll = [
      ['run', '07:30', 45, 8.2, 1060, 142, 64],
      ['swim', '12:15', 40, 1.8, 380, 128, undefined],
      ['run', '18:00', 25, 5, 380, undefined, undefined],
    ];
  for (const [t, c] of [
    ['englisch', list],
    ['deutsch', de],
  ])
    eq(
      logs(await read(file('Activities.csv', c)), 188).map(l => [l.sport, l.start, l.dur, l.dist, l.kcal, l.hr, l.elev]),
      soll,
      'Garmin-Liste ' + t,
    );
  const sl = await read(
    file(
      'Schlaf.csv',
      'Sleep Score 4 Weeks,Score,Resting Heart Rate,Body Battery,Pulse Ox,Respiration,Skin Temp Change,HRV Status,Quality,Duration,Sleep Need,Bedtime,Wake Time\n2026-12-25,84,50,71,--,13.5,--,58,Good,8h 12min,8h 0min,10:40 PM,7:01 AM\n2026-12-24,--,--,--,--,--,--,--,--,--,--,--,--\n',
    ),
  );
  eq(
    sl.days,
    { '2026-12-25': { sleep: 8.2, quality: 84, hrv: 58, rhr: 50, resp: 13.5, src: 'garmin' } },
    'Schlafbericht als Liste, leere Nacht bleibt leer',
  );

  /* ---------- FIT, GPX, TCX ---------- */
  for (const [t, o] of [
    ['', {}],
    [' mit umgekehrter Zahlenfolge', { big: true }],
    [' mit Entwicklerfeldern', { dev: true }],
  ]) {
    const r = await read(
      file(
        '12345_ACTIVITY.fit',
        X.fitFile([{ at: '2026-12-20T06:30:05Z', sport: 1, sec: 2700, m: 8200, kcal: 560, hr: 142, top: 171, up: 64, rpe: 50 }], o),
      ),
    );
    eq(
      pick(logs(r)[0], ['src', 'date', 'start', 'sport', 'dur', 'dist', 'elev', 'kcal', 'hr', 'rpe', 'est']),
      { src: 'garmin', date: '2026-12-20', start: '07:30', sport: 'run', dur: 45, dist: 8.2, elev: 64, kcal: 560, hr: 142, rpe: 5, est: undefined },
      'FIT' + t,
    );
  }
  const tri = await read(
    file(
      'tri.zip',
      X.zip({
        'a.fit': X.fitFile(
          [
            { at: '2026-08-16T07:00:00Z', sport: 5, sub: 18, sec: 1700, m: 1500 },
            { at: '2026-08-16T07:29:00Z', sport: 3, sec: 120, m: 100 },
            { at: '2026-08-16T07:31:00Z', sport: 2, sec: 4500, m: 40000, w: 200 },
          ],
          { off: 7200 },
        ),
      }),
    ),
  );
  eq(
    logs(tri).map(l => l && [l.sport, l.start, l.dist, l.watts]),
    [['swim', '09:00', 1.5, undefined], null, ['bike', '09:31', 40, 200]],
    'FIT mit mehreren Teilstrecken im ZIP',
  );
  eq(
    logs(await read(file('k.fit', X.fitFile([{ at: '2026-12-20T16:00:00Z', sport: 10, sub: 20, sec: 3600 }], { maker: 32 }))))[0].src,
    'datei',
    'FIT einer anderen Marke',
  );
  eq(
    logs(await read(file('k.fit', X.fitFile([{ at: '2026-12-20T16:00:00Z', sport: 10, sub: 20, sec: 3600 }]))))[0].sport,
    'strength',
    'Kraft als Unterart',
  );
  const gz = require('zlib').gzipSync(X.fitFile([{ at: '2026-12-20T16:00:00Z', sport: 1, sec: 3600, m: 1e4 }]));
  eq(logs(await read(file('a.fit.gz', gz)))[0].dist, 10, 'FIT gepackt');
  const gp = logs(
    await read(
      file('a.gpx', X.gpx({ at: '2026-12-20T06:30:00Z', min: 40, mps: 3, name: 'Runde &amp; zurück', type: 'running', hr: 140, pause: true })),
    ),
    188,
  )[0];
  ok(
    gp &&
      near(gp.dist, 7.2, 0.03) &&
      near(gp.dur, 40, 1) &&
      gp.sport === 'run' &&
      gp.title === 'Runde & zurück' &&
      gp.hr === 140 &&
      gp.elev > 20 &&
      gp.start === '07:30',
    'GPX: Strecke, Pause abgezogen, Puls, Höhenmeter',
    gp,
  );
  const tc = logs(
    await read(
      file(
        'a.tcx',
        X.tcx({
          at: '2026-12-20T06:30:00.000Z',
          laps: [
            { s: 1200, m: 4000, c: 250, hr: 130, top: 150, up: 10 },
            { s: 1200, m: 4400, c: 300, hr: 150, top: 170, up: 20 },
          ],
        }),
      ),
    ),
    188,
  )[0];
  eq(
    pick(tc, ['sport', 'dur', 'dist', 'kcal', 'hr', 'elev']),
    { sport: 'run', dur: 40, dist: 8.4, kcal: 550, hr: 140, elev: 30 },
    'TCX: Runden zusammengezählt',
  );

  /* ---------- Apple Health ---------- */
  const A = {
    W: [
      { type: 'Running', src: 'Connect', at: '2026-12-20T06:30:00Z', min: 45, km: 8.2, kcal: 560, hr: 141.7, top: 171 },
      { type: 'Running', src: 'Strava', at: '2026-12-20T06:30:10Z', min: 45, km: 8.21, kcal: 550 },
      { type: 'TraditionalStrengthTraining', src: 'Connect', at: '2026-12-21T17:00:00Z', min: 60, kcal: 300 },
      { type: 'Cycling', src: 'Zwift &amp; Co', at: '2016-06-27T06:30:00Z', min: 60, km: 30, kcal: 600, old: true },
      { type: 'Walking', src: 'Connect', at: '2026-12-22T11:00:00Z', min: 30, km: 2.5 },
    ],
    S: [
      { src: 'Connect', from: '2026-12-24T21:30:00Z', to: '2026-12-25T05:30:00Z', v: 'AsleepUnspecified' },
      { src: 'Watch', from: '2026-12-24T21:40:00Z', to: '2026-12-25T00:40:00Z', v: 'AsleepCore' },
      { src: 'Watch', from: '2026-12-25T00:40:00Z', to: '2026-12-25T01:40:00Z', v: 'AsleepDeep' },
      { src: 'Watch', from: '2026-12-25T01:40:00Z', to: '2026-12-25T01:50:00Z', v: 'Awake' },
      { src: 'Watch', from: '2026-12-25T01:50:00Z', to: '2026-12-25T05:20:00Z', v: 'AsleepREM' },
      { src: 'iPhone', from: '2026-12-24T21:00:00Z', to: '2026-12-25T06:30:00Z', v: 'InBed' },
      { src: 'Connect', from: '2026-12-23T21:30:00Z', to: '2026-12-24T05:00:00Z', v: 'AsleepUnspecified' },
      { src: 'Connect', from: '2026-12-24T12:30:00Z', to: '2026-12-24T13:50:00Z', v: 'AsleepUnspecified' },
    ],
    R: [
      { src: 'Watch', at: '2026-12-24T23:30:00Z', v: 58 },
      { src: 'Connect', at: '2026-12-25T11:00:00Z', v: 51 },
    ],
    G: [
      { at: '2026-12-25T06:00:00Z', kg: 68.35, bf: 0.224 },
      { at: '2026-12-25T19:00:00Z', kg: 69.2 },
    ],
  };
  let t0 = Date.now();
  for (const [t, f] of [
    ['klein', file('Export.zip', X.appleZip(A))],
    ['über mehrere Lesegrenzen', file('Export.zip', X.appleZip({ ...A, fill: 30000 }))],
    ['ausgepackt', file('Export.xml', X.appleXml({ ...A, fill: 30000 }))],
  ]) {
    const r = await read(f);
    eq([[...r.kinds], r.acts.length, r.er.length], [['apple'], 5, 0], `Apple Health ${t}: erkannt`);
    const c = V.cands(st0(), logs(r, 188));
    eq(
      c.map(l => [l.sport, l.title, l.date, l.start, l.dur, l.dist, l.kcal, l.hr]),
      [
        ['other', 'Gehen', '2026-12-22', '12:00', 30, 2.5, undefined, undefined],
        ['strength', 'Krafttraining', '2026-12-21', '18:00', 60, undefined, 300, undefined],
        ['run', 'Laufen', '2026-12-20', '07:30', 45, 8.2, 560, 142],
        ['bike', 'Radfahren', '2016-06-27', '08:30', 60, 30, 600, undefined],
      ],
      `Apple Health ${t}: Trainings, doppelte zusammengelegt`,
    );
    eq(
      r.days,
      { '2026-12-24': { sleep: 7.5, src: 'apple' }, '2026-12-25': { sleep: 7.5, deep: 60, rem: 210, awake: 10, src: 'apple', rhr: 51 } },
      `Apple Health ${t}: Nächte und Ruhepuls`,
    );
    eq(r.body, [{ date: '2026-12-25', w: 68.4, bf: 22.4, src: 'apple' }], `Apple Health ${t}: erstes Gewicht des Tages`);
  }

  /* ---------- Zusammenführen ---------- */
  const both = await read(
    file('garmin.zip', X.garminZip({ acts: ACTS, end: '2026-12-26' })),
    file('export_1.zip', X.stravaZip(S)),
    file('Export.zip', X.appleZip(A)),
  );
  eq([[...both.kinds], both.er.length], [['garmin', 'strava', 'apple'], 0], 'Drei Quellen auf einmal');
  eq([both.days['2026-12-25'].src, both.days['2026-12-25'].sleep, both.body.length], ['garmin', 7.5, 3], 'Garmin geht vor Apple Health');
  const st = st0();
  st.log = [
    { id: 'a', date: '2026-12-20', start: '07:31', sport: 'run', dur: 45, title: 'Lauf', ext: 'strava:9001', src: 'strava' },
    { id: 'b', date: '2026-12-22', start: '18:35', sport: 'bike', dur: 85, title: 'Rolle am Abend', src: 'user' },
    { id: 'c', date: '2026-12-23', start: '12:14', sport: 'swim', dur: 41, title: 'Bad', ext: 'datei:1', src: 'datei' },
  ];
  st.plan.sessions = [
    { id: 'p', date: '2026-12-24', start: '14:00', sport: 'bike', arch: 'bike_easy', dur: 60, status: 'planned', title: 'Locker Rad' },
    { id: 'q', date: '2026-12-21', start: '17:00', sport: 'run', arch: 'run_easy', dur: 60, status: 'planned', title: 'Lauf' },
  ];
  const C = V.cands(st, logs(both, 188)),
    f = (d, sp) => C.filter(c => c.date === d && c.sport === sp).map(c => pick(c, ['ext', 'state', 'has', 'like', 'plan', 'also']));
  eq(
    f('2026-12-20', 'run'),
    [
      {
        ext: 'garmin:101',
        state: 'done',
        has: 'strava',
        like: undefined,
        plan: undefined,
        also: ['strava:9001', 'apple:1797748200', 'apple:1797748210'],
      },
    ].map(x => ({ ...x, also: C.find(c => c.ext === 'garmin:101').also })),
    'Schon aus Strava da, kommt aus Garmin nicht doppelt',
  );
  ok(C.find(c => c.ext === 'garmin:101').also.length === 3, 'Drei weitere Quellen zusammengelegt', C.find(c => c.ext === 'garmin:101').also);
  eq(
    f('2026-12-22', 'bike'),
    [{ ext: 'garmin:103', state: 'like', has: undefined, like: 'Rolle am Abend', plan: undefined, also: undefined }],
    'Selbst Eingetragenes wird erkannt',
  );
  eq(
    f('2026-12-23', 'swim').map(x => [x.state, x.has]),
    [['done', 'datei']],
    'Einzeldatei und Export sind dasselbe Training',
  );
  eq(
    f('2026-12-24', 'bike').map(x => [x.state, x.plan]),
    [['new', 'Locker Rad']],
    'Passt zur geplanten Einheit',
  );
  eq(
    f('2026-12-21', 'strength').map(x => [x.state, x.plan]),
    [['new', undefined]],
    'Andere Sportart passt nicht zum Plan',
  );
  eq(new Set(C.map(c => c.ext)).size, C.length, 'Keine Kennung doppelt');
  ok(
    C.every((c, i) => !i || c.date <= C[i - 1].date),
    'Neueste zuerst',
  );
  /* Zwei kurze Läufe derselben Quelle hintereinander sind zwei Trainings */
  const two = await read(
    file(
      'g.zip',
      X.garminZip({
        n: 1,
        end: '2026-12-20',
        acts: [
          { id: 1, at: '2026-12-20T07:00', type: 'running', min: 12, m: 2000 },
          { id: 2, at: '2026-12-20T07:14', type: 'running', min: 12, m: 2000 },
        ],
      }),
    ),
  );
  eq(V.cands(st0(), logs(two)).length, 2, 'Zwei kurze Läufe hintereinander bleiben zwei');
  /* Auf Reisen: Garmin kennt die Ortszeit, Strava nur die Weltzeit */
  const trip = [
    { src: 'garmin', ext: 'garmin:1', date: '2026-10-05', start: '07:00', kind: 'running', sec: 3000, dist: 10000 },
    { src: 'strava', ext: 'strava:1', date: '2026-10-05', start: '13:00', kind: 'Run', sec: 3000, dist: 10020 },
    { src: 'strava', ext: 'strava:2', date: '2026-10-05', start: '18:00', kind: 'Run', sec: 3000, dist: 8000 },
  ];
  eq(
    V.cands(
      st0(),
      trip.map(a => V.fileLog(a)),
    ).map(c => c.ext),
    ['strava:2', 'garmin:1'],
    'Aufzeichnung in anderer Zeitzone wird nicht doppelt',
  );

  /* ---------- Was nicht geht, wird benannt ---------- */
  const err = async (name, c) => (await read(file(name, c))).er.map(e => e.code)[0];
  eq(await err('a.pdf', '%PDF-1.7\n%âãÏÓ\n1 0 obj'), 'unknown', 'PDF');
  eq(await err('a.jpg', Buffer.from([255, 216, 255, 224, 0, 16, 74, 70, 73, 70, 0, 1, 44, 44, 44, 10])), 'unknown', 'Bild');
  eq(await err('leer.csv', ''), 'empty', 'Leere Datei');
  eq(await err('v.json', JSON.stringify({ app: 'VITALIS', docs: {} })), 'vitalis', 'VITALIS-Sicherung');
  eq(await err('code.txt', 'VITALIS1.abcdef'), 'code', 'Sicherungscode');
  eq(await err('zu.zip', X.garminZip({ acts: ACTS, end: '2026-12-26' }).subarray(0, 4000)), 'zip', 'Abgebrochener Download');
  eq(await err('geheim.zip', X.stravaZip(S, false, { lock: true })), 'lock', 'ZIP mit Passwort');
  eq(await err('fotos.zip', X.zip({ 'a.jpg': 'x', 'b.txt': 'y' })), 'unknown', 'ZIP ohne Passendes');
  eq(await err('leer.zip', X.zip({ 'DI_CONNECT/DI-Connect-User/user.json': '{}' })), 'nodata', 'Garmin-Export ohne Trainingsdaten');
  eq(await err('w.fit', X.fitFile([{ at: '2026-12-20T06:30:05Z', sport: 1, sec: 1 }], { type: 32 })), 'noact', 'FIT ohne Aktivität');
  eq(await err('r.gpx', '<?xml version="1.0"?><gpx version="1.1"><rte><rtept lat="1" lon="1"/></rte></gpx>'), 'noact', 'GPX nur mit Route');
  const mix = await read(file('Activities.csv', list), file('a.pdf', '%PDF-1.7\n'));
  eq([mix.acts.length, mix.er], [3, [{ name: 'a.pdf', code: 'unknown' }]], 'Eine unpassende Datei hält die anderen nicht auf');
  /* Ordner statt ZIP, wie ihn Safari am Mac von selbst auspackt */
  const dir = await read(
    file('activities.csv', X.stravaCsv(S), 'export_1/activities.csv'),
    file('1.gpx', X.gpx({ at: '2026-12-01T06:30:00Z', min: 5, name: 'x', type: 'running' }), 'export_1/activities/1.gpx'),
    file('a.jpg', 'x', 'export_1/media/a.jpg'),
  );
  eq([dir.acts.length, dir.er.length], [4, 0], 'Ausgepacktes Strava-Archiv als Ordner');
  const gd = await read(
    file(
      '0_summarizedActivities.json',
      JSON.stringify(X.garminActs(ACTS.slice(0, 2))),
      'garmin/DI_CONNECT/DI-Connect-Fitness/0_summarizedActivities.json',
    ),
    file('user.json', '{}', 'garmin/DI_CONNECT/DI-Connect-User/user.json'),
    file('UploadedFiles.zip', 'x', 'garmin/DI_CONNECT/DI-Connect-Uploaded-Files/UploadedFiles.zip'),
  );
  eq([gd.acts.length, gd.er.length], [2, 0], 'Ausgepackter Garmin-Export als Ordner');
  /* Abbrechen */
  const c = new AbortController();
  c.abort();
  eq(
    await V.readFiles([file('a.zip', X.garminZip({ acts: ACTS, end: '2026-12-26' }))], { signal: c.signal }).then(
      () => 'fertig',
      e => e.code,
    ),
    'aborted',
    'Abbruch',
  );

  /* ---------- Einzelheiten ---------- */
  const da = (x, m) => {
    const t = V.anyDate(x, m);
    return t && new Date(t).toISOString().slice(0, 16);
  };
  for (const [x, m, y] of [
    ['Nov 29, 2026, 1:37:25 PM', 0, '2026-11-29T13:37'],
    ['Nov 29, 2026, 12:07:25 AM', 0, '2026-11-29T00:07'],
    ['29 nov 2026 13:37:25', 0, '2026-11-29T13:37'],
    ['29.11.2026, 13:37:25', 0, '2026-11-29T13:37'],
    ['1. März 2026 um 07:05:00', 0, '2026-03-01T07:05'],
    ['1. Mai 2026, 07:05', 0, '2026-05-01T07:05'],
    ['16 okt. 2023 09:57:56', 0, '2023-10-16T09:57'],
    ['3/4/2026 07:05', 1, '2026-03-04T07:05'],
    ['3/4/2026 07:05', 0, '2026-04-03T07:05'],
    ['31.02.2026', 0, null],
    ['', 0, null],
  ])
    eq(da(x, m), y, `Datum „${x}“`);
  for (const [k, sp] of Object.entries({
    Skilanglauf: 'other',
    Eislauf: 'other',
    Lauf: 'run',
    Laufband: 'run',
    Traillauf: 'run',
    'Mountainbike-Fahrt': 'bike',
    'E-Bike-Fahrt': 'bike',
    EBikeRide: 'bike',
    Handcycle: 'bike',
    Velomobile: 'bike',
    Spaziergang: 'other',
    Motorradfahren: 'other',
    indoor_rowing: 'other',
    Workout: 'other',
    HighIntensityIntervalTraining: 'hiit',
    Crossfit: 'hiit',
    FunctionalStrengthTraining: 'strength',
    CoreTraining: 'strength',
    Yoga: 'mobility',
    Fußball: 'team',
    Tischtennis: 'team',
    Schwimmen: 'swim',
    OpenWaterSwimming: 'swim',
    '': 'other',
  }))
    eq(V.sportOf(k), sp, `Sportart „${k}“`);
  eq(
    [0.4, 0.57, 0.7, 0.8, 0.9, 1.1].map(x => V.rpeFromHr(x * 200, 200)),
    [2, 2, 4, 6, 7, 9],
    'Anstrengung aus dem Puls steigt stetig',
  );
  eq([10, 60, 150, 400].map(V.rpeFromEffort), [2, 4, 7, 9], 'Anstrengung aus dem Relative Effort');
  const U = V.usual(
    ['2026-12-01', '2026-12-05', '2026-12-09', '2026-12-13'].map((d, i) =>
      V.fileLog({ src: 'garmin', ext: 'garmin:' + i, date: d, start: '08:00', kind: 'running', sec: 3000, dist: 10000 - i * 100, hr: 130 }, 190),
    ),
  );
  eq(
    U.map(x => [x.k, x.v]),
    [
      ['km', 5],
      ['pace', 306],
    ],
    'Üblicher Umfang und Tempo',
    U,
  );
  console.log(bad ? `${bad} von ${n} FEHLER` : `ALLES BESTANDEN (${n} Prüfungen)`);
  process.exit(bad ? 1 : 0);
})().catch(e => {
  console.log('ABBRUCH', e.stack.slice(0, 900));
  process.exit(1);
});
