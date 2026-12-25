/* VITALIS – Leerer Datenbestand und Demo-Profil.
   Das Demo-Profil ist frei erfunden und wird aus einem festen Startwert berechnet, immer passend zum heutigen Datum.
   Es liegt getrennt von eigenen Daten und wird nie mit ihnen gemischt. */
(() => {
  const { D, clamp, round, gauss } = V;

  /**
   * Datenmodell. Alle Bereiche arbeiten auf einem gemeinsamen Zustand (V.st), Datumswerte sind 'JJJJ-MM-TT', Uhrzeiten 'HH:MM'.
   * @typedef {{id:string,date:string,start:string,dur:number,sport:string,arch:string,title:string,int:'easy'|'mod'|'hard',rpe:number,key:boolean,prio:number,status:'planned'|'done'|'skipped',src:'auto'|'user'|'demo',why:string[],logId?:string,ev?:string,ex?:Exercise[],steps?:Step[]}} Session  geplante Einheit
   * @typedef {{id:string,sessionId:?string,date:string,start:string,dur:number,sport:string,arch:string,title:string,rpe:number,load:number,kcal:number,dist?:number,hr?:number,watts?:number,elev?:number,vol?:number,ex?:{id:string,sets:{w:number,r:number,rir:number}[]}[]}} Log  absolviertes Training, dist in km
   * @typedef {{id:string,date:string,type:'shift'|'private',st:?string,title:string,allDay:boolean,start:?string,end:?string,ok:boolean,conf?:number,why?:string}} Entry  Kalendereintrag, ok=false wartet auf Bestätigung
   * @typedef {{id:string,name:string,type:string,date:string,place:string,dist:string,goal:?number,level:string,prio:'A'|'B'|'C',done?:boolean,result?:number}} Race  Zielzeit und Ergebnis in Sekunden
   * @typedef {{sleep:number,quality:number,rhr?:number,hrv?:number,resp?:number,sore:number,fatigue:number,stress:number,deep?:number,rem?:number,awake?:number}} Recovery  Schlaf in Stunden, Phasen in Minuten, Skalen 1 bis 5
   * @typedef {{id:string,meal:'b'|'l'|'d'|'s',kind:'food'|'recipe'|'quick'|'sum',ref?:string,g?:number,x?:number,name:string,n:Nutrients}} FoodItem  Tagebucheintrag
   */
  V.blank = () => ({
    v: 1,
    mode: 'own',
    onboarded: false,
    pid: null, // Kennung des Profils, verbindet beide Fassungen beim Übertragen
    profile: {
      name: '',
      birth: null,
      sex: null,
      height: null,
      weight: null,
      bodyfat: null,
      girth: {},
      activity: 'mid',
      level: 'beginner',
      job: '',
      goals: { primary: null, secondary: [], weeks: 12, targets: {}, start: {} },
      sports: [],
      perf: { hrMax: null, run: {}, bike: {}, swim: {}, strength: { gear: ['dumbbell', 'bench'] } },
      avail: {
        hours: 5,
        maxDay: 90,
        days: Array.from({ length: 7 }, (_, i) => ({ on: i !== 6, flex: false, m: 60 })),
        prefer: [],
        irregular: false,
        shift: false,
        places: [],
        notes: '',
      },
      sleep: { need: 8, bed: '22:30', wake: '06:30' },
      commute: 30,
      diet: { style: 'omni', lowcarb: false, allergies: [], dislikes: [], meals: 4 },
      targets: { on: false },
    },
    settings: {
      scheme: 'lime', // Farbschema: lime oder ivory
      theme: 'dark', // Helligkeit im Schema „Lime“: dark, light oder auto
      detail: 'auto',
      units: { w: 'kg', d: 'km', e: 'kcal' },
      hints: { training: true, nutrition: true, water: true, recovery: true, sleep: true, shift: true, event: true },
      lang: 'de',
      ai: true,
    },
    types: V.defaultTypes(),
    cal: [],
    events: [],
    plan: { start: null, baseHours: null, sessions: [], dropped: [] },
    log: [],
    food: { days: {} },
    lib: { foods: [], recipes: [], sets: [], templates: [], plans: [], fav: [], ean: {} },
    mealplan: {},
    shop: { checked: {}, extra: [], pantry: {} },
    rec: {},
    body: [],
    ill: [],
    chat: [],
    live: null,
    ui: { dismissed: {} },
  });

  V.demo = (today = D.today(), hour = V.now().getHours()) => {
    const s = V.blank(),
      R = V.rng(20260),
      g = (m, sd) => m + gauss(R) * sd,
      mon = D.mon(today);
    s.mode = 'demo';
    s.onboarded = true;
    s.profile = {
      ...s.profile,
      name: 'Mara',
      full: 'Mara Lindner',
      birth: `${+today.slice(0, 4) - 32}-04-18`,
      sex: 'w',
      height: 171,
      weight: 66.8,
      bodyfat: null,
      girth: {},
      activity: 'mid',
      level: 'mid',
      job: 'Notfallsanitäterin im Dreischichtdienst',
      goals: { primary: 'race', secondary: ['endurance', 'strength', 'keep'], weeks: 26, targets: { squat: 85 }, start: { weight: 66.8 } },
      sports: ['tri', 'run', 'bike', 'swim', 'strength', 'mobility'],
      perf: {
        hrMax: 186,
        run: { km: 28, pace: 362, pb5: 1448, pb10: 2992, pbHM: 6660 },
        bike: { ftp: 198, speed: 27, dur: 90 },
        swim: { level: 'mid', t100: 113, dist: 1800 },
        strength: {
          level: 'mid',
          freq: 1,
          squat: 74,
          bench: 47,
          dead: 88,
          gear: ['barbell', 'dumbbell', 'kettlebell', 'bench', 'cable', 'machine', 'pullbar', 'box', 'band', 'roller'],
        },
      },
      avail: {
        hours: 8,
        maxDay: 180,
        days: [60, 75, 75, 60, 120, 90, 180].map((m, i) => ({ on: true, flex: i === 6, m })),
        prefer: ['morning', 'afternoon'],
        irregular: true,
        shift: true,
        places: ['gym', 'pool', 'outdoor', 'home', 'indoor'],
        notes: '',
      },
      sleep: { need: 7.75, bed: '22:30', wake: '06:30' },
      commute: 25,
      diet: { style: 'pesc', lowcarb: false, allergies: [], dislikes: [], meals: 4 },
      targets: { on: false },
    };
    /* Wettkämpfe: realistische Freiwasser-Saison */
    const sunday = (y, m, n) => {
      const f = `${y}-${V.p2(m)}-01`;
      return D.add(f, ((6 - D.dow(f) + 7) % 7) + 7 * (n - 1));
    };
    let y = +today.slice(0, 4),
      A = sunday(y, 6, 2);
    if (D.diff(today, A) < 90) A = sunday(y, 8, 4);
    if (D.diff(today, A) < 90) A = sunday(y + 1, 6, 2);
    s.events = [
      {
        id: 'evA',
        name: 'Seenland-Triathlon',
        type: 'half70',
        date: A,
        place: 'Seenland (fiktiv)',
        dist: '1,9 / 90 / 21,1 km',
        goal: 20400,
        level: 'Erste Mitteldistanz',
        prio: 'A',
      },
      {
        id: 'evB',
        name: 'Frühjahrslauf',
        type: 'half',
        date: D.add(A, -70),
        place: 'Stadtpark (fiktiv)',
        dist: '21,1 km',
        goal: 6480,
        level: 'Bestzeit 1:51 h',
        prio: 'B',
      },
      {
        id: 'evC',
        name: 'Stadtsee-Sprint',
        type: 'sprint',
        date: D.add(A, -28),
        place: 'Stadtsee (fiktiv)',
        dist: '0,75 / 20 / 5 km',
        goal: 4920,
        level: 'Generalprobe',
        prio: 'C',
      },
    ].filter(e => e.date > today);
    /* Dienstplan: aktuelle Woche wie im Briefing, danach im Vier-Wochen-Wechsel */
    const W = [
      ['F', 'S', 'N', 'N', 'X', 'F', 'X'],
      ['X', 'F', 'F', 'S', 'S', 'X', 'X'],
      ['S', 'S', 'X', 'N', 'N', 'X', 'X'],
      ['F', 'F', 'F', 'X', 'X', 'S', 'S'],
    ];
    for (let w = -5; w < 8; w++)
      s.cal.push(
        ...W[((w % 4) + 4) % 4].map((id, i) => ({
          ...V.shiftEntry(
            s.types.find(t => t.id === id),
            D.add(mon, w * 7 + i),
            'demo',
          ),
          id: `dc${w}_${i}`,
        })),
      );
    const priv = (off, title, a, b) =>
      s.cal.push({ id: 'dp' + off, date: D.add(mon, off), type: 'private', st: null, title, allDay: false, start: a, end: b, ok: true, src: 'demo' });
    priv(4, 'Abendessen mit Freunden', '18:30', '22:00');
    priv(7, 'Physiotherapie', '10:00', '10:45');
    priv(12, 'Geburtstag Paul', '15:00', '19:00');
    priv(-3, 'Friseur', '11:00', '12:00');
    const wt = d => {
      const t = clamp(D.diff(d, today) / 400, 0, 1);
      return 64.1 + 2.7 * t ** 1.1;
    };
    /* Trainingshistorie über 57 Wochen mit Fortschritt, Lücken und einer Krankheitswoche */
    const logs = [],
      add = l =>
        logs.push({
          id: 'dl' + logs.length,
          src: 'demo',
          ...l,
          load: V.loadOf(l.dur, l.rpe),
          kcal: V.kcalOf(l.sport, l.dur, l.rpe, wt(l.date), { km: l.dist, watts: l.watts }),
        });
    const lift = (id, w, n, r, rir) => ({
      id,
      sets: Array.from({ length: n }, (_, i) => ({
        w: w ? round(w, 2.5) : 0,
        r: Math.max(3, r - (i === n - 1 && R() > 0.5 ? 1 : 0)),
        rir: Math.max(0, rir - (i === n - 1 ? 1 : 0)),
        done: true,
      })),
    });
    const vol = ex => Math.round(V.sum(ex, e => V.sum(e.sets, x => x.w * x.r)));
    const str = (d, p, v, start) => {
      const q = p + g(0, 0.02);
      const ex = v
        ? [
            lift('squat', 45 + 19 * q, 3, 6, 2),
            lift('bench', 29 + 12 * q, 3, 7, 2),
            lift('rowdb', 14 + 8 * q, 3, 10, 2),
            lift('hipthrust', 55 + 34 * q, 3, 9, 3),
            lift('plank', 0, 3, 40 + Math.round(35 * q), 2),
          ]
        : [
            lift('rdl', 45 + 24 * q, 3, 8, 3),
            lift('ohpdb', 8 + 6 * q, 3, 9, 2),
            lift('pulldown', 30 + 15 * q, 3, 9, 2),
            lift('split', 8 + 9 * q, 3, 8, 2),
            lift('sideplank', 0, 3, 30 + Math.round(25 * q), 2),
          ];
      add({ date: d, start, sport: 'strength', arch: 'str_full', title: 'Ganzkörperkraft', dur: Math.round(g(58, 5)), rpe: 6, ex, vol: vol(ex) });
    };
    const run = (d, kind, p, start) => {
      const T = {
          easy: [38 + 14 * p, 392 - 34 * p, 146, 3, 'Lockerer Dauerlauf', 'run_easy'],
          tempo: [48 + 8 * p, 366 - 38 * p, 161, 7, 'Schwellenlauf', 'run_tempo'],
          long: [62 + 42 * p, 402 - 34 * p, 149, 4, 'Langer Lauf', 'run_long'],
          int: [48, 372 - 36 * p, 164, 8, 'Intervalle', 'run_int'],
        }[kind],
        dur = Math.round(g(T[0], 4)),
        pace = g(T[1], 5);
      add({
        date: d,
        start,
        sport: 'run',
        arch: T[5],
        title: T[4],
        dur,
        rpe: clamp(Math.round(g(T[3], 0.6)), 2, 9),
        dist: round((dur * 60) / pace, 0.01),
        hr: Math.round(g(T[2] - 4 * p, 2.5)),
        elev: Math.round(Math.abs(g(60, 40))),
      });
    };
    const bike = (d, kind, p, start) => {
      const T = {
          easy: [62 + 14 * p, 108 + 22 * p, 3, 'Lockere Ausfahrt', 'bike_easy'],
          sweet: [66 + 8 * p, 136 + 30 * p, 6, 'Sweetspot-Intervalle', 'bike_sweet'],
          long: [100 + 62 * p, 114 + 24 * p, 4, 'Lange Radeinheit', 'bike_long'],
        }[kind],
        dur = Math.round(g(T[0], 7)),
        watts = Math.round(g(T[1], 5));
      add({
        date: d,
        start,
        sport: 'bike',
        arch: T[4],
        title: T[3],
        dur,
        rpe: T[2],
        watts,
        dist: round((V.bikeSpeed({ weight: 65 }, watts) * 0.93 * dur) / 60, 0.1),
        hr: Math.round(g(kind === 'sweet' ? 152 : 136, 3)),
        elev: Math.round(Math.abs(g(kind === 'long' ? 520 : 210, 110))),
      });
    };
    const swim = (d, kind, p, start) => {
      const dur = Math.round(g(42 + 8 * p, 3)),
        pace = (kind === 'css' ? 143 - 17 * p : 158 - 20 * p) + g(0, 2);
      add({
        date: d,
        start,
        sport: 'swim',
        arch: kind === 'css' ? 'swim_css' : 'swim_tech',
        title: kind === 'css' ? 'Schwimm-Intervalle' : 'Schwimmtechnik',
        dur,
        rpe: kind === 'css' ? 7 : 3,
        dist: round((dur * 60 * 0.76) / pace / 10, 0.05),
        hr: Math.round(g(136, 3)),
      });
    };
    for (let w = -57; w < 0; w++) {
      const m = D.add(mon, w * 7),
        p = (57 + w) / 57,
        dl = w % 4 === 0,
        sick = w === -40,
        off = w === -24 || w === -23,
        ok = q => !sick && R() < (off ? 0.35 : q);
      if (sick) continue;
      if (ok(0.9)) run(D.add(m, 1), w % 2 ? 'tempo' : 'easy', p, '17:15');
      if (ok(0.86)) str(D.add(m, 2), p, w % 2 !== 0, '16:30');
      if (w > -34 && ok(0.86)) swim(D.add(m, 3), w % 3 ? 'tech' : 'css', p, '07:30');
      if (w === -18) {
        const dur = 84;
        add({ date: D.add(m, 6), start: '09:30', sport: 'race', arch: 'race', title: 'Sprint-Triathlon (Demo)', dur, rpe: 9, dist: 25.8, hr: 169 });
        continue;
      }
      if (w === -26) {
        add({
          date: D.add(m, 6),
          start: '10:00',
          sport: 'run',
          arch: 'run_race',
          title: '10-km-Lauf, Bestzeit (Demo)',
          dur: 49.87,
          rpe: 9,
          dist: 10,
          hr: 172,
          elev: 40,
        });
        continue;
      }
      if (w === -11) {
        add({
          date: D.add(m, 5),
          start: '09:30',
          sport: 'run',
          arch: 'run_race',
          title: '5-km-Test, Bestzeit (Demo)',
          dur: 24.13,
          rpe: 9,
          dist: 5,
          hr: 174,
          elev: 15,
        });
        continue;
      }
      if (!dl && ok(0.92)) bike(D.add(m, 5), 'long', p, '10:00');
      if (ok(0.93)) run(D.add(m, 6), 'long', dl ? p * 0.5 : p, '09:15');
      if (p > 0.35 && ok(0.75)) run(D.add(m, 4), 'easy', p, '15:30');
      if (p > 0.55 && ok(0.8)) bike(D.add(m, 0), w % 2 ? 'sweet' : 'easy', p, '16:00');
      if (p > 0.7 && !dl && ok(0.7)) swim(D.add(m, 5), 'css', p, '08:00');
    }
    s.log = logs.sort(V.by(l => l.date + l.start));
    s.plan.start = D.add(mon, -56);
    s.plan.baseHours = 5.6;
    for (const l of s.log)
      if (l.date >= s.plan.start)
        s.plan.sessions.push({
          ...V.newSession(l.arch, l.date, l.start, l.dur, 'demo'),
          id: 'ds' + l.id,
          title: l.title,
          status: 'done',
          logId: l.id,
        });
    for (const [k, off, a] of [
      [0, -9, 'run_easy'],
      [1, -23, 'swim_tech'],
      [2, -38, 'str_full'],
    ])
      s.plan.sessions.push({ ...V.newSession(a, D.add(today, off), '17:00', 45, 'demo'), id: 'dk' + k, status: 'skipped' });
    /* Schlaf und Regeneration, an Nachtdienste und Belastung gekoppelt */
    const loads = V.dayLoads(s.log),
      night = d => {
        const e = s.cal.find(c => c.date === D.add(d, -1) && c.st === 'N');
        return !!e;
      };
    for (let i = -400; i <= 0; i++) {
      const d = D.add(today, i),
        p = (400 + i) / 400,
        n = i > -36 ? night(d) : R() < 0.13,
        y1 = loads[D.add(d, -1)] || 0,
        y2 = loads[D.add(d, -2)] || 0,
        tired = clamp((y1 + y2 * 0.5) / 700, 0, 1.2);
      if (R() < 0.03 && i < -2) continue;
      const sl = clamp(n ? g(5.7, 0.5) : g(7.45, 0.55), 4.2, 9.2),
        r = {
          sleep: round(sl, 0.05),
          quality: Math.round(clamp(n ? g(58, 7) : g(77, 8), 30, 96)),
          rhr: Math.round(clamp(g(53.5 - 4 * p, 1.2) + (n ? 2.5 : 0) + tired * 1.6, 43, 66)),
          hrv: Math.round(clamp(g(57 + 7 * p, 4.2) * (n ? 0.9 : 1) * (1 - tired * 0.07), 30, 95)),
          resp: round(clamp(g(14.1, 0.35), 12, 17), 0.1),
          sore: clamp(Math.round(1 + tired * 1.9 + R()), 1, 5),
          fatigue: clamp(Math.round(1 + tired * 1.3 + (n ? 1.3 : 0) + R()), 1, 5),
          stress: clamp(Math.round(g(2 + (n ? 0.6 : 0), 0.7)), 1, 5),
          src: 'demo',
        };
      if (i > -31) {
        r.deep = Math.round(sl * 60 * clamp(g(0.19, 0.025), 0.1, 0.27));
        r.rem = Math.round(sl * 60 * clamp(g(0.22, 0.03), 0.12, 0.3));
        r.awake = Math.round(clamp(g(n ? 34 : 21, 7), 5, 60));
      }
      s.rec[d] = r;
    }
    /* Körperdaten */
    for (let i = -398; i <= 0; i += 3) {
      const d = D.add(today, i),
        b = { id: 'db' + -i, date: d, w: round(wt(d) + g(0, 0.28), 0.1), src: 'demo' };
      if (i % 28 === -398 % 28 || i > -3) {
        const t = -i / 400;
        b.bf = round(22.9 + 2.6 * t + g(0, 0.2), 0.1);
        b.waist = round(72.5 + 3.4 * t + g(0, 0.3), 0.5);
        b.hip = round(96 + 2.2 * t + g(0, 0.3), 0.5);
        b.thigh = round(55.5 + 1 * t + g(0, 0.2), 0.5);
        b.arm = round(27.8 - 0.7 * t + g(0, 0.1), 0.5);
      }
      s.body.push(b);
    }
    /* Plan ab Montag dieser Woche; vergangene Tage gelten als erledigt */
    const gen = V.generate(s, mon, 4, { anytime: true });
    s.plan.sessions = gen.sessions;
    s.plan.dropped = gen.dropped;
    const past = s.plan.sessions.filter(x => x.date >= mon && x.date < today && x.status === 'planned'),
      miss = past.length >= 3 ? past.filter(x => !x.key)[0] : null;
    for (const x of past)
      if (x !== miss) {
        const p = 1,
          pr = s.profile,
          n = logs.length;
        if (x.sport === 'strength') {
          str(x.date, 0.99, D.dow(x.date) % 2 === 0, x.start);
        } else if (x.sport === 'run') run(x.date, x.arch === 'run_long' ? 'long' : x.int === 'hard' ? 'tempo' : 'easy', p, x.start);
        else if (x.sport === 'bike') bike(x.date, x.long ? 'long' : x.int === 'hard' ? 'sweet' : 'easy', p, x.start);
        else if (x.sport === 'swim') swim(x.date, x.int === 'hard' ? 'css' : 'tech', p, x.start);
        else add({ date: x.date, start: x.start, sport: x.sport, arch: x.arch, title: x.title, dur: x.dur, rpe: x.rpe });
        void pr;
        const l = logs[n];
        Object.assign(l, { dur: x.dur, title: x.title, arch: x.arch, sessionId: x.id });
        if (l.dist && l.sport === 'run') l.dist = round((l.dur * 60) / 358, 0.01);
        if (l.dist && l.sport === 'bike') l.dist = round((27 * l.dur) / 60, 0.1);
        l.load = V.loadOf(l.dur, l.rpe);
        l.kcal = V.kcalOf(l.sport, l.dur, l.rpe, 64.1, { km: l.dist, watts: l.watts });
        x.status = 'done';
        x.logId = l.id;
      }
    s.log = logs.slice().sort(V.by(l => l.date + l.start));
    /* Ernährung: ältere Tage als Tagessumme, die letzten zehn Tage mit einzelnen Mahlzeiten */
    for (let i = -130; i < -10; i++) {
      if (R() < 0.07) continue;
      const d = D.add(today, i),
        tr = V.sum(
          s.log.filter(l => l.date === d),
          l => l.kcal,
        ),
        k = Math.round(g(1960 + tr * 0.82, 130)),
        p = g(104, 9),
        f = (k * 0.29) / 9;
      s.food.days[d] = {
        water: round(clamp(g(2300 + tr * 0.6, 300), 1200, 4200), 50),
        items: [
          {
            id: 'df' + i,
            meal: 'l',
            kind: 'sum',
            name: 'Tagessumme (Demo)',
            n: {
              ...V.nSum([]),
              kcal: k,
              p: Math.round(p),
              c: Math.round((k - p * 4 - f * 9) / 4),
              f: Math.round(f),
              fi: Math.round(g(33, 5)),
              fe: 13,
              ca: 1050,
              mg: 410,
              k: 3900,
              zn: 10,
              vc: 130,
              vd: 4,
              b12: 4,
            },
          },
        ],
      };
    }
    const eat = (d, plan, upto) => {
      const it = [];
      for (const sl of ['b', 'l', 's', 'd'])
        for (const e of (plan[d] || {})[sl] || []) {
          if (upto && !upto.includes(sl)) continue;
          const r = V.RECIPE[e.r];
          it.push({ id: 'di' + d + sl, meal: sl, kind: 'recipe', ref: r.id, x: e.x, name: r.name, n: V.nScale(r.n, e.x) });
          e.done = true;
        }
      return it;
    };
    const p0 = V.planMeals(s, D.add(today, -10), 10, 3) || {};
    for (let i = -10; i < 0; i++) {
      const d = D.add(today, i);
      s.food.days[d] = { water: round(clamp(g(2500, 300), 1500, 3800), 50), items: eat(d, p0) };
    }
    const p1 = V.planMeals(s, today, 14 - D.dow(today), 5) || {};
    for (const d of D.range(mon, D.dow(today))) s.mealplan[d] = p0[d] || {};
    Object.assign(s.mealplan, p1);
    s.food.days[today] = {
      water: hour < 9 ? 250 : hour < 13 ? 750 : hour < 18 ? 1250 : 1750,
      items: eat(today, p1, hour < 9 ? [] : hour < 13 ? ['b'] : hour < 17 ? ['b', 'l'] : ['b', 'l', 's']),
    };
    s.shop.pantry = { hafer: 400, reis: 300, linsenr: 150, honig: 200, chia: 120, tk: 0 };
    delete s.shop.pantry.tk;
    s.shop.extra = [{ id: 'dx1', name: 'Magnesium-Mineralwasser', done: false }];
    s.lib.fav = ['skyrbowl', 'linsenbowl', 'lachs'];
    s.profile.weight = 64.1;
    s.demoDate = today;
    return s;
  };
})();
