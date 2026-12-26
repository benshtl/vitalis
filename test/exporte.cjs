/* Nachgebaute Exportdateien für die Prüfungen: ZIP, Garmin, Strava, Apple Health, FIT, GPX, TCX. Alle Werte sind erfunden. */
const zlib = require('zlib');
const crcT = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
const crc = b => {
  let c = 0xffffffff;
  for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
/** files: { Name: Text oder Buffer }. o: { store: ohne Packen, zip64, lock, desc: Größen erst hinter den Daten } */
const zip = (files, o = {}) => {
  const out = [],
    dir = [];
  let at = 0;
  for (const [name, c] of Object.entries(files)) {
    const raw = Buffer.isBuffer(c) ? c : Buffer.from(c),
      z = o.store ? raw : zlib.deflateRawSync(raw),
      n = Buffer.from(name),
      flag = 0x800 | (o.lock ? 1 : 0) | (o.desc ? 8 : 0),
      h = Buffer.alloc(30),
      k = crc(raw);
    h.writeUInt32LE(0x04034b50, 0);
    h.writeUInt16LE(20, 4);
    h.writeUInt16LE(flag, 6);
    h.writeUInt16LE(o.store ? 0 : 8, 8);
    if (!o.desc) {
      h.writeUInt32LE(k, 14);
      h.writeUInt32LE(z.length, 18);
      h.writeUInt32LE(raw.length, 22);
    }
    h.writeUInt16LE(n.length, 26);
    const tail = o.desc ? Buffer.concat([Buffer.from([0x50, 0x4b, 7, 8]), Buffer.alloc(12)]) : Buffer.alloc(0);
    out.push(h, n, z, tail);
    const e = o.zip64 ? Buffer.alloc(28) : Buffer.alloc(0),
      d = Buffer.alloc(46);
    if (o.zip64) {
      e.writeUInt16LE(1, 0);
      e.writeUInt16LE(24, 2);
      e.writeBigUInt64LE(BigInt(raw.length), 4);
      e.writeBigUInt64LE(BigInt(z.length), 12);
      e.writeBigUInt64LE(BigInt(at), 20);
    }
    d.writeUInt32LE(0x02014b50, 0);
    d.writeUInt16LE(20, 4);
    d.writeUInt16LE(20, 6);
    d.writeUInt16LE(flag, 8);
    d.writeUInt16LE(o.store ? 0 : 8, 10);
    d.writeUInt32LE(k, 16);
    d.writeUInt32LE(o.zip64 ? 0xffffffff : z.length, 20);
    d.writeUInt32LE(o.zip64 ? 0xffffffff : raw.length, 24);
    d.writeUInt16LE(n.length, 28);
    d.writeUInt16LE(e.length, 30);
    d.writeUInt32LE(o.zip64 ? 0xffffffff : at, 42);
    dir.push(d, n, e);
    at += 30 + n.length + z.length + tail.length;
  }
  const D = Buffer.concat(dir),
    end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  const N = Object.keys(files).length;
  if (o.zip64) {
    const a = Buffer.alloc(56),
      l = Buffer.alloc(20);
    a.writeUInt32LE(0x06064b50, 0);
    a.writeBigUInt64LE(44n, 4);
    a.writeBigUInt64LE(BigInt(N), 24);
    a.writeBigUInt64LE(BigInt(N), 32);
    a.writeBigUInt64LE(BigInt(D.length), 40);
    a.writeBigUInt64LE(BigInt(at), 48);
    l.writeUInt32LE(0x07064b50, 0);
    l.writeBigUInt64LE(BigInt(at + D.length), 8);
    l.writeUInt32LE(1, 16);
    end.writeUInt16LE(0xffff, 8);
    end.writeUInt16LE(0xffff, 10);
    end.writeUInt32LE(0xffffffff, 12);
    end.writeUInt32LE(0xffffffff, 16);
    return Buffer.concat([...out, D, a, l, end]);
  }
  end.writeUInt16LE(N, 8);
  end.writeUInt16LE(N, 10);
  end.writeUInt32LE(D.length, 12);
  end.writeUInt32LE(at, 16);
  return Buffer.concat([...out, D, end]);
};

/* ---------- FIT: von Hand zusammengesetzt, unabhängig vom Leser ---------- */
const SIZE = { u8: 1, u16: 2, u32: 4, s32: 4 },
  BT = { u8: 0x02, u16: 0x84, u32: 0x86, s32: 0x85, en: 0x00 };
/** M: [[Nummer, [[Feld, Typ, Wert]]]]. big: Zahlen in umgekehrter Reihenfolge, dev: zusätzliche Entwicklerfelder */
const fit = (M, { big, dev } = {}) => {
  const B = [],
    put = (t, v) => {
      const n = SIZE[t] || 1,
        b = Buffer.alloc(n);
      if (n === 1) b.writeUInt8(v);
      else if (n === 2) big ? b.writeUInt16BE(v) : b.writeUInt16LE(v);
      else big ? b.writeUInt32BE(v >>> 0) : b.writeUInt32LE(v >>> 0);
      return b;
    };
  M.forEach(([no, F], i) => {
    const l = i % 16;
    B.push(Buffer.from([0x40 | l | (dev ? 0x20 : 0), 0, big ? 1 : 0]), big ? Buffer.from([no >> 8, no & 255]) : Buffer.from([no & 255, no >> 8]));
    B.push(Buffer.from([F.length, ...F.flatMap(f => [f[0], SIZE[f[1]] || 1, BT[f[1]]])]));
    if (dev) B.push(Buffer.from([1, 0, 3, 0]));
    B.push(Buffer.from([l]), ...F.map(f => put(f[1], f[2])));
    if (dev) B.push(Buffer.from([1, 2, 3]));
  });
  const D = Buffer.concat(B),
    h = Buffer.alloc(14);
  h[0] = 14;
  h[1] = 0x20;
  h.writeUInt16LE(21170, 2);
  h.writeUInt32LE(D.length, 4);
  h.write('.FIT', 8, 'latin1');
  return Buffer.concat([h, D, Buffer.alloc(2)]);
};
const FIT0 = 631065600,
  fitT = iso => Date.parse(iso) / 1000 - FIT0;
/** S: [{ at, sport, sub, sec, m, kcal, hr, top, w, up, rpe }], off: Ortszeit minus Weltzeit in Sekunden */
const fitFile = (S, { off = 3600, maker = 1, type = 4, ...o } = {}) =>
  fit(
    [
      [
        0,
        [
          [0, 'en', type],
          [1, 'u16', maker],
          [4, 'u32', fitT(S[0].at)],
        ],
      ],
      [
        20,
        [
          [253, 'u32', fitT(S[0].at)],
          [3, 'u8', 120],
        ],
      ],
      ...S.map(s => [
        18,
        [
          [253, 'u32', fitT(s.at) + s.sec],
          [2, 'u32', fitT(s.at)],
          [5, 'en', s.sport],
          [6, 'en', s.sub || 0],
          [7, 'u32', (s.sec + 60) * 1000],
          [8, 'u32', s.sec * 1000],
          [9, 'u32', s.m == null ? 0xffffffff : s.m * 100],
          [11, 'u16', s.kcal ?? 0xffff],
          [16, 'u8', s.hr ?? 255],
          [17, 'u8', s.top ?? 255],
          [20, 'u16', s.w ?? 0xffff],
          [22, 'u16', s.up ?? 0xffff],
          [193, 'u8', s.rpe ?? 255],
        ],
      ]),
      [
        34,
        [
          [253, 'u32', fitT(S.at(-1).at) + S.at(-1).sec],
          [5, 'u32', fitT(S.at(-1).at) + S.at(-1).sec + off],
        ],
      ],
    ],
    o,
  );

/* ---------- Garmin-Konto-Export ---------- */
const p2 = n => String(n).padStart(2, '0'),
  addD = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
/** A: [{ id, at (Ortszeit JJJJ-MM-TTTHH:MM), type, name, min, m, kcal, hr, top, up, w, rpe, parent }], off: Stunden Unterschied zur Weltzeit */
const garminActs = (A, off = 1) => [
  {
    summarizedActivitiesExport: A.map(a => ({
      activityId: a.id,
      name: a.name,
      activityType: a.type,
      startTimeLocal: Date.parse(a.at + ':00Z'),
      startTimeGmt: Date.parse(a.at + ':00Z') - off * 36e5,
      beginTimestamp: Date.parse(a.at + ':00Z') - off * 36e5,
      duration: a.min * 6e4,
      movingDuration: (a.mov ?? a.min) * 6e4,
      elapsedDuration: a.min * 6e4 + 9e4,
      ...(a.m != null && { distance: a.m * 100 }),
      ...(a.up != null && { elevationGain: a.up * 100 }),
      ...(a.kcal != null && { calories: a.kcal * 4.184 }),
      ...(a.hr != null && { avgHr: a.hr, maxHr: a.top }),
      ...(a.w != null && { avgPower: a.w }),
      ...(a.rpe != null && { workoutRpe: a.rpe * 10, workoutFeel: 50 }),
      ...(a.parent && { parentId: a.parent }),
    })),
  },
];
const night = (d, h, x = {}) => ({
  calendarDate: d,
  sleepStartTimestampGMT: addD(d, -1) + 'T21:30:00.0',
  sleepEndTimestampGMT: d + 'T05:30:00.0',
  deepSleepSeconds: Math.round(h * 3600 * 0.2),
  lightSleepSeconds: Math.round(h * 3600 * 0.55),
  remSleepSeconds: Math.round(h * 3600 * 0.25),
  awakeSleepSeconds: 900,
  averageRespiration: 13.6,
  sleepScores: { overallScore: x.score ?? 80 },
  ...x.more,
});
/** Vollständiger Export mit n Nächten bis zum Tag end */
const garminZip = ({ acts, end, n = 60, more = {}, o }) => {
  const N = Array.from({ length: n }, (_, i) => addD(end, i - n + 1)),
    F = 'DI_CONNECT/';
  return zip(
    {
      [F + 'DI-Connect-Fitness/anna@example.com_0_summarizedActivities.json']: JSON.stringify(garminActs(acts)),
      [F + 'DI-Connect-Wellness/2026_1_sleepData.json']: JSON.stringify(N.map((d, i) => night(d, 7 + (i % 4) * 0.25, { score: 70 + (i % 20) }))),
      [F + 'DI-Connect-Aggregator/UDSFile_2026.json']: JSON.stringify(
        N.map((d, i) => ({
          calendarDate: d,
          totalSteps: 8000,
          restingHeartRate: 50 + (i % 5),
          allDayStress: { aggregatorList: [{ type: 'TOTAL', averageStressLevel: 30 }] },
        })),
      ),
      [F + 'DI-Connect-Wellness/2026_1_healthStatusData.json']: JSON.stringify(
        N.slice(-40).map((d, i) => ({
          calendarDate: d,
          metrics: [
            { type: 'HRV', value: 55 + (i % 9), baselineLowerLimit: 50, baselineUpperLimit: 70 },
            { type: 'HR', value: 51 },
            { type: 'SKIN_TEMP_C' },
          ],
        })),
      ),
      [F + 'DI-Connect-Wellness/1_userBioMetrics.json']: JSON.stringify([
        { metaData: { calendarDate: N[2] + 'T00:00:00.0' }, weight: 68400, height: 171 },
        { metaData: { calendarDate: N[9] + 'T00:00:00.0' }, weight: 68400, vo2MaxRunning: 48 },
        { metaData: { calendarDate: N[20] + 'T00:00:00.0' }, weight: { weight: 67900, timestampGMT: 1 }, functionalThresholdPower: 210 },
      ]),
      [F + 'DI-Connect-Wellness/1_heartRateZones.json']: JSON.stringify([
        { sport: 'RUNNING', maxHeartRateUsed: 191 },
        { sport: 'DEFAULT', maxHeartRateUsed: 188, restingHeartRateUsed: 50 },
      ]),
      [F + 'DI-Connect-Fitness/anna@example.com_personalRecord.json']: JSON.stringify([
        {
          personalRecords: [
            { typeId: 3, value: 1394.2, current: true },
            { typeId: 4, value: 2950.5, current: true },
            { typeId: 4, value: 2800, current: false },
            { typeId: 12, value: 31000, current: true },
          ],
        },
      ]),
      [F + 'DI-Connect-User/user_profile.json']: JSON.stringify({ userName: 'anna', birthDate: '1992-03-02', gender: 'FEMALE' }),
      [F + 'DI-Connect-Uploaded-Files/UploadedFiles_0-_Part1.zip']: Buffer.from('PK\x03\x04 absichtlich kaputt'),
      ...more,
    },
    o,
  );
};

/* ---------- Strava-Archiv ---------- */
const HEN =
    'Activity ID,Activity Date,Activity Name,Activity Type,Activity Description,Elapsed Time,Distance,Max Heart Rate,Relative Effort,Commute,Activity Private Note,Activity Gear,Filename,Athlete Weight,Bike Weight,Elapsed Time,Moving Time,Distance,Max Speed,Average Speed,Elevation Gain,Elevation Loss,Elevation Low,Elevation High,Max Grade,Average Grade,Average Positive Grade,Average Negative Grade,Max Cadence,Average Cadence,Max Heart Rate,Average Heart Rate,Max Watts,Average Watts,Calories,Max Temperature,Average Temperature,Relative Effort,Total Work,Number of Runs,Uphill Time,Downhill Time,Other Time,Perceived Exertion',
  HDE =
    'Aktivitäts-ID,Aktivitätsdatum,Name der Aktivität,Aktivitätsart,Aktivitätsbeschreibung,Verstrichene Zeit,Distanz,Max. Herzfrequenz,Relative Leistung,Pendeln,Hinweis zur Privatsphäre für Aktivitäten,Aktivitätsausrüstung,Dateiname,Sportlergewicht,Fahrradgewicht,Verstrichene Zeit,Bewegungszeit,Distanz,Höchstgeschw.,Durchschnittliche Geschwindigkeit,Höhenzunahme,Höhenunterschied,Min. Höhe,Max. Höhe,Max. Steigung,Ø Steigung,Ø pos. Steigung,Ø neg. Steigung,Max. Trittfrequenz,Ø Trittfrequenz,Max. Herzfrequenz,Ø Herzfrequenz,Max. Watt,Ø Watt,Kalorien,Max. Temperatur,Ø Temperatur,Relative Leistung,Gesamtarbeit,Anzahl Läufe,Zeit bergauf,Zeit bergab,Andere Zeit,Empfundene Anstrengung',
  cell = x => (/[",\n]/.test(x) ? '"' + String(x).replace(/"/g, '""') + '"' : (x ?? ''));
/** A: [{ id, date (fertiger Text), name, type, el, mv, m, hr, top, up, w, kcal, re, pe, note }] */
const stravaCsv = (A, de) =>
  [
    de ? HDE : HEN,
    ...A.map(a => {
      const r = Array(44).fill('');
      Object.assign(r, {
        0: a.id,
        1: a.date,
        2: a.name,
        3: a.type,
        4: a.note || '',
        5: a.el,
        6: a.type === 'Swim' ? a.m : (a.m / 1000).toFixed(2),
        7: a.top ?? '',
        8: a.re ?? '',
        9: 'false',
        12: `activities/${a.id}.fit.gz`,
        15: a.el + '.0',
        16: a.mv + '.0',
        17: a.m + '.0999755859375',
        20: a.up ?? '',
        30: a.top ?? '',
        31: a.hr ?? '',
        33: a.w ?? '',
        34: a.kcal ?? '',
        37: a.re ?? '',
        43: a.pe ?? '',
      });
      return r.map(cell).join(',');
    }),
  ].join('\n') + '\n';
const stravaZip = (A, de, o) =>
  zip(
    {
      'export_1/activities.csv': stravaCsv(A, de),
      'export_1/profile.csv': 'Athlete ID\n1\n',
      'export_1/activities/1.fit.gz': Buffer.from([31, 139, 8, 0]),
      'export_1/media/a.jpg': Buffer.alloc(200, 7),
    },
    o,
  );

/* ---------- Apple Health ---------- */
const Q = 'HKQuantityTypeIdentifier',
  /* iOS schreibt Ortszeit mit Abstand zur Weltzeit */
  ap = (iso, off = 1) => new Date(Date.parse(iso) + off * 36e5).toISOString().slice(0, 19).replace('T', ' ') + ` +${p2(off)}00`,
  DTD =
    '<!DOCTYPE HealthData [\n<!-- HealthKit Export Version: 14 -->\n<!ELEMENT HealthData (ExportDate,Me,(Record|Correlation|Workout|ActivitySummary)*)>\n' +
    '<!ATTLIST Record type CDATA #REQUIRED>\n'.repeat(60) +
    ']>';
const rec = (type, src, iso, v, unit, end) =>
  ` <Record type="${type}" sourceName="${src}" sourceVersion="5.1" ${unit ? `unit="${unit}" ` : ''}creationDate="${ap(iso)}" startDate="${ap(iso)}" endDate="${ap(end || iso)}" value="${v}"/>\n`;
/** W: [{ type, src, at, min, km, kcal, hr, top, old }], S: Schlaf [{ src, from, to, v }], R: Ruhepuls [{ src, at, v }], G: Gewicht [{ at, kg, bf }], fill: Zahl unbeteiligter Pulswerte */
const appleXml = ({ W = [], S = [], R = [], G = [], fill = 0 }) => {
  const L = [];
  for (let i = 0; i < fill; i++)
    L.push(rec(Q + 'HeartRate', 'Connect', new Date(Date.UTC(2026, 10, 1) + i * 6e4).toISOString(), 60 + (i % 90), 'count/min'));
  const mid = [
    ...R.map(r => rec(Q + 'RestingHeartRate', r.src, r.at, r.v, 'count/min')),
    ...G.flatMap(g => [
      rec(Q + 'BodyMass', 'Connect', g.at, g.kg, 'kg'),
      ...(g.bf ? [rec(Q + 'BodyFatPercentage', 'Connect', g.at, g.bf, '%')] : []),
    ]),
    ...S.map(s => rec('HKCategoryTypeIdentifierSleepAnalysis', s.src, s.from, 'HKCategoryValueSleepAnalysis' + s.v, '', s.to)),
    ...W.map(w => {
      const e = new Date(Date.parse(w.at) + w.min * 6e4).toISOString(),
        h = `<Workout workoutActivityType="HKWorkoutActivityType${w.type}" duration="${w.min}" durationUnit="min" ${w.old ? `totalDistance="${w.km}" totalDistanceUnit="km" totalEnergyBurned="${w.kcal}" totalEnergyBurnedUnit="kcal" ` : ''}sourceName="${w.src}" sourceVersion="1" creationDate="${ap(e)}" startDate="${ap(w.at)}" endDate="${ap(e)}"`;
      if (w.old) return ` ${h}/>\n`;
      return ` ${h}>\n  <MetadataEntry key="HKIndoorWorkout" value="0"/>\n  <WorkoutEvent type="HKWorkoutEventTypeSegment" date="${ap(w.at)}" duration="3" durationUnit="min"/>\n${w.km ? `  <WorkoutStatistics type="${Q}Distance${w.type === 'Cycling' ? 'Cycling' : 'WalkingRunning'}" startDate="${ap(w.at)}" endDate="${ap(e)}" sum="${w.km}" unit="km"/>\n` : ''}${w.kcal ? `  <WorkoutStatistics type="${Q}ActiveEnergyBurned" startDate="${ap(w.at)}" endDate="${ap(e)}" sum="${w.kcal}" unit="kcal"/>\n` : ''}${w.hr ? `  <WorkoutStatistics type="${Q}HeartRate" startDate="${ap(w.at)}" endDate="${ap(e)}" average="${w.hr}" minimum="90" maximum="${w.top}" unit="count/min"/>\n` : ''} </Workout>\n`;
    }),
  ];
  /* Wichtiges zwischen Unwichtiges mischen, damit es über die Lesegrenzen fällt */
  const step = Math.max(1, Math.floor(L.length / (mid.length + 1)));
  mid.forEach((m, i) => L.splice((i + 1) * step + i, 0, m));
  return `<?xml version="1.0" encoding="UTF-8"?>\n${DTD}\n<HealthData locale="de_DE">\n <ExportDate value="${ap('2026-12-26T10:00:00Z')}"/>\n <Me HKCharacteristicTypeIdentifierBiologicalSex="HKBiologicalSexFemale"/>\n${L.join('')}</HealthData>\n`;
};
const appleZip = (x, o) =>
  zip(
    {
      'apple_health_export/Export.xml': appleXml(x),
      'apple_health_export/export_cda.xml': '<ClinicalDocument/>',
      'apple_health_export/workout-routes/route_2026-12-20_7.31am.gpx': '<gpx></gpx>',
    },
    o,
  );

/* ---------- GPX, TCX, Garmin-Listen ---------- */
const gpx = ({ at, min, mps = 3, name, type, hr, pause }) => {
  let x = `<?xml version="1.0"?>\n<gpx version="1.1" creator="Garmin Connect" xmlns:ns3="http://www.garmin.com/xmlschemas/TrackPointExtension/v1">\n<metadata><time>${at}</time></metadata>\n<trk><name>${name}</name>${type ? `<type>${type}</type>` : ''}<trkseg>\n`,
    lat = 10, // mitten im Atlantik
    t = Date.parse(at);
  for (let i = 0; i <= min * 12; i++) {
    if (pause && i === min * 6) t += 6e5;
    x += `<trkpt lat="${lat.toFixed(7)}" lon="-30.0000000"><ele>${(300 + 10 * Math.sin(i / 60)).toFixed(1)}</ele><time>${new Date(t).toISOString()}</time>${hr ? `<extensions><ns3:TrackPointExtension><ns3:hr>${hr + (i % 5) - 2}</ns3:hr></ns3:TrackPointExtension></extensions>` : ''}</trkpt>\n`;
    lat += (mps * 5) / 111195;
    t += 5000;
  }
  return x + '</trkseg></trk></gpx>';
};
const tcx = ({ at, laps, sport = 'Running' }) =>
  `<?xml version="1.0"?>\n<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2"><Activities><Activity Sport="${sport}"><Id>${at}</Id>${laps.map(l => `<Lap StartTime="${at}"><TotalTimeSeconds>${l.s}</TotalTimeSeconds><DistanceMeters>${l.m}</DistanceMeters><MaximumSpeed>4</MaximumSpeed><Calories>${l.c}</Calories><AverageHeartRateBpm><Value>${l.hr}</Value></AverageHeartRateBpm><MaximumHeartRateBpm><Value>${l.top}</Value></MaximumHeartRateBpm><Intensity>Active</Intensity><Track><Trackpoint><Time>${at}</Time><AltitudeMeters>300.0</AltitudeMeters><DistanceMeters>1.5</DistanceMeters></Trackpoint><Trackpoint><Time>${at}</Time><AltitudeMeters>${300 + l.up}.0</AltitudeMeters></Trackpoint></Track></Lap>`).join('')}</Activity></Activities></TrainingCenterDatabase>`;

module.exports = { zip, fit, fitFile, garminActs, garminZip, night, stravaCsv, stravaZip, appleXml, appleZip, gpx, tcx, addD };
