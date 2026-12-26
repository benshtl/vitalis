/* VITALIS – Trainingsplanung: Leistungszonen, Einheiten-Bausteine, Periodisierung, Verteilung auf freie Zeitfenster, Umplanung */
(() => {
  const { D, F, clamp, hm, abs, sum, round } = V;

  /* ---------- Wettkampfarten ---------- */
  V.EVENTS = {
    ironman: {
      name: 'Ironman / Langdistanz',
      focus: 'tri',
      cat: 'full',
      dist: '3,8 / 180 / 42,2 km',
      legs: [3.8, 180, 42.195],
      t: 3,
      s: 7,
      b: 10,
      r: 3,
    },
    half70: {
      name: 'Mitteldistanz-Triathlon',
      focus: 'tri',
      cat: 'half',
      dist: '1,9 / 90 / 21,1 km',
      legs: [1.9, 90, 21.0975],
      t: 2,
      s: 5,
      b: 8,
      r: 2,
    },
    olympic: { name: 'Olympische Distanz', focus: 'tri', cat: 'oly', dist: '1,5 / 40 / 10 km', legs: [1.5, 40, 10], t: 1, s: 4, b: 6, r: 1 },
    sprint: { name: 'Sprint-Triathlon', focus: 'tri', cat: 'sprint', dist: '0,75 / 20 / 5 km', legs: [0.75, 20, 5], t: 1, s: 3, b: 5, r: 1 },
    marathon: { name: 'Marathon', focus: 'run', dist: '42,2 km', km: 42.195, t: 2, s: 6, b: 8, r: 2 },
    half: { name: 'Halbmarathon', focus: 'run', dist: '21,1 km', km: 21.0975, t: 1, s: 4, b: 6, r: 1 },
    run10: { name: 'Lauf bis 10 km', focus: 'run', dist: '10 km', km: 10, t: 1, s: 3, b: 5, r: 1 },
    hyrox: { name: 'HYROX', focus: 'hyrox', dist: '8 × 1 km + 8 Stationen', t: 1, s: 4, b: 6, r: 1 },
    bike: { name: 'Radrennen', focus: 'bike', dist: '', t: 1, s: 4, b: 6, r: 1 },
    swim: { name: 'Schwimmwettkampf', focus: 'swim', dist: '', t: 1, s: 4, b: 6, r: 1 },
    custom: { name: 'Individuelles Fitnessziel', focus: null, dist: '', t: 1, s: 3, b: 5, r: 1 },
  };
  V.PHASES = {
    base: { name: 'Grundlage', c: 'blue', why: 'Viel lockeres Training, Technik und Kraft. Die Basis für alles Weitere.' },
    build: { name: 'Aufbau', c: 'lime', why: 'Umfang und Schwellentraining steigen, dazu gezielte Intervalle.' },
    spec: { name: 'Wettkampfspezifisch', c: 'orange', why: 'Einheiten ähneln dem Wettkampf: Renntempo, Koppeltraining, Verpflegung testen.' },
    taper: { name: 'Tapering', c: 'ink', why: 'Umfang sinkt um rund 40 bis 60 Prozent, die Intensität bleibt kurz erhalten.' },
    recover: { name: 'Regeneration', c: 'grey', why: 'Nach dem Wettkampf nur locker, damit sich Sehnen und Muskeln erholen.' },
    general: { name: 'Aufbauzyklus', c: 'lime', why: 'Drei Belastungswochen, dann eine Entlastungswoche.' },
  };
  V.PRIO = { A: 'Hauptwettkampf', B: 'Vorbereitung', C: 'Trainingswettkampf' };

  /* ---------- Leistungsdaten und Zonen ---------- */
  V.perf = p => {
    const x = p.perf || {},
      run = x.run || {},
      bike = x.bike || {},
      swim = x.swim || {},
      L = { beginner: 0, mid: 1, adv: 2 }[p.level] ?? 0,
      w = p.weight || 72,
      est = {};
    const age = V.ageOf(p),
      hrMax = x.hrMax || (age ? Math.round(208 - 0.7 * age) : 185);
    est.hr = !x.hrMax;
    let thr = run.pb10
      ? (run.pb10 / 10) * 1.02
      : run.pb5
        ? (run.pb5 / 5) * 1.065
        : run.pbHM
          ? (run.pbHM / 21.0975) * 0.975
          : run.pbM
            ? (run.pbM / 42.195) * 0.935
            : run.pace
              ? run.pace / 1.22
              : null;
    est.run = !thr;
    if (!thr) thr = [425, 345, 285][L];
    let ftp = bike.ftp || null;
    est.bike = !ftp;
    if (!ftp) ftp = Math.round(w * [1.8, 2.4, 3.2][L]);
    let css = swim.t100 ? swim.t100 * 1.1 : null;
    est.swim = !css;
    if (!css) css = [155, 128, 105][L];
    return { hrMax, thr: Math.round(thr), ftp, css: Math.round(css), est, L, w };
  };
  V.ageOf = p => (p.birth ? D.age(p.birth) : p.age || null);
  V.ZN = ['', 'Regeneration', 'Grundlage', 'Tempo', 'Schwelle', 'VO₂max'];
  const HRZ = [0, [50, 70], [70, 80], [80, 87], [87, 93], [93, 100]],
    PWZ = [0, [40, 55], [56, 75], [76, 90], [91, 105], [106, 120]],
    PCZ = [0, [1.29, 1.42], [1.14, 1.29], [1.06, 1.13], [0.99, 1.05], [0.9, 0.97]],
    SWZ = [0, [15, 25], [8, 14], [4, 7], [-1, 3], [-6, -2]];
  V.zone = (p, sport, z) => {
    const q = V.perf(p),
      hr = [Math.round((q.hrMax * HRZ[z][0]) / 100), Math.round((q.hrMax * HRZ[z][1]) / 100)],
      o = { z, name: V.ZN[z], hr, hrText: `${hr[0]}–${hr[1]}${V.NB}bpm` };
    if (sport === 'bike') {
      o.v = PWZ[z].map(a => round((q.ftp * a) / 100, 5));
      o.text = `${o.v[0]}–${o.v[1]}${V.NB}W`;
    } else if (sport === 'swim') {
      o.v = SWZ[z].map(a => q.css + a);
      o.text = `${F.sec(o.v[0])}–${F.sec(o.v[1])} /100 m`;
    } else {
      const a = PCZ[z];
      o.v = [q.thr * a[0], q.thr * a[1]];
      const u = s => F.sec(V.U.set.d === 'mi' ? s * 1.609344 : s);
      o.text = `${u(o.v[0])}–${u(o.v[1])} /${V.U.dl}`;
    }
    return o;
  };
  V.zoneMid = (p, sport, z) => {
    const v = V.zone(p, sport, z).v;
    return (v[0] + v[1]) / 2;
  };

  /* ---------- Einheiten-Bausteine ----------
   int: easy | mod | hard, grp: Muskelgruppen-Block für Kraft, min/max in Minuten */
  const A = (sport, t, int, rpe, min, max, why, x = {}) => ({ sport, t, int, rpe, min, max, why, ...x });
  V.ARCH = {
    run_easy: A('run', 'Lockerer Dauerlauf', 'easy', 3, 25, 75, 'Baut Grundlagenausdauer auf und fördert die Erholung.'),
    run_long: A('run', 'Langer Lauf', 'mod', 4, 50, 160, 'Schlüsseleinheit für Ausdauer, Sehnen und Fettstoffwechsel.', { long: 1 }),
    run_tempo: A('run', 'Schwellenlauf', 'hard', 7, 40, 80, 'Hebt das Tempo, das du lange halten kannst.'),
    run_int: A('run', 'Intervalle', 'hard', 8, 40, 75, 'Verbessert die maximale Sauerstoffaufnahme.'),
    run_strides: A('run', 'Dauerlauf mit Steigerungen', 'easy', 4, 30, 65, 'Locker laufen, dazu kurze Steigerungen für die Technik.'),
    run_race: A('run', 'Lauf im Renntempo', 'mod', 6, 35, 90, 'Gewöhnt Kopf und Beine an das Wettkampftempo.'),
    bike_easy: A('bike', 'Lockere Radeinheit', 'easy', 3, 40, 120, 'Ruhiges Rollen in Zone 2, gelenkschonend.'),
    bike_long: A('bike', 'Lange Radeinheit', 'mod', 4, 75, 300, 'Schlüsseleinheit für die längste Teildisziplin.', { long: 1 }),
    bike_sweet: A('bike', 'Sweetspot-Intervalle', 'hard', 6, 45, 100, 'Viel Wirkung knapp unter der Schwelle bei überschaubarer Ermüdung.'),
    bike_vo2: A('bike', 'VO₂max-Intervalle Rad', 'hard', 8, 45, 80, 'Kurze, harte Abschnitte für die maximale Ausdauerleistung.'),
    bike_race: A('bike', 'Radeinheit im Renntempo', 'mod', 5, 70, 270, 'Lange Abschnitte mit Wettkampfleistung, Verpflegung mittesten.', { long: 1 }),
    swim_tech: A('swim', 'Schwimmtechnik', 'easy', 3, 30, 60, 'Wasserlage und Zugtechnik sparen mehr Zeit als reine Kraft.'),
    swim_css: A('swim', 'Schwimm-Intervalle', 'hard', 7, 40, 75, 'Intervalle an der Schwimmschwelle (CSS).'),
    swim_end: A('swim', 'Schwimmausdauer', 'mod', 5, 35, 75, 'Längere Abschnitte mit ruhigem, gleichmäßigem Zug.'),
    brick: A('brick', 'Koppeltraining Rad + Lauf', 'hard', 6, 60, 210, 'Der Wechsel vom Rad zum Laufen will geübt sein.', { long: 1 }),
    str_full: A('strength', 'Ganzkörperkraft', 'mod', 6, 35, 80, 'Grundübungen für den ganzen Körper.', { grp: 'full' }),
    str_upper: A('strength', 'Oberkörper', 'mod', 6, 40, 85, 'Drücken und Ziehen für Brust, Rücken und Schultern.', { grp: 'upper' }),
    str_lower: A('strength', 'Unterkörper', 'mod', 7, 40, 85, 'Beine und Gesäß mit schweren Grundübungen.', { grp: 'lower' }),
    str_push: A('strength', 'Push', 'mod', 6, 40, 80, 'Brust, Schultern und Trizeps.', { grp: 'push' }),
    str_pull: A('strength', 'Pull', 'mod', 6, 40, 80, 'Rücken und Bizeps.', { grp: 'pull' }),
    str_legs: A('strength', 'Beine', 'mod', 7, 40, 85, 'Oberschenkel, Gesäß und Waden.', { grp: 'lower' }),
    str_sq: A('strength', 'Kniebeuge schwer', 'hard', 8, 50, 100, 'Maximalkraft in der Kniebeuge plus Assistenz.', { grp: 'lower' }),
    str_bp: A('strength', 'Bankdrücken schwer', 'hard', 7, 50, 95, 'Maximalkraft im Bankdrücken plus Assistenz.', { grp: 'push' }),
    str_dl: A('strength', 'Kreuzheben schwer', 'hard', 8, 50, 100, 'Maximalkraft im Kreuzheben plus Rücken.', { grp: 'lower' }),
    str_core: A('strength', 'Rumpf und Stabilität', 'easy', 4, 20, 40, 'Kurze Einheit für Rumpf und Hüfte, schützt vor Überlastung.', {
      grp: 'core',
    }),
    hyrox_sim: A('hyrox', 'Laufen und Stationen', 'hard', 8, 45, 90, 'Lauf unter Vorermüdung, dem Wettkampf nachempfunden.'),
    hyrox_station: A('hyrox', 'Stationskraft', 'mod', 7, 40, 75, 'Kraftausdauer an den typischen Stationen.', { grp: 'full' }),
    hiit: A('hiit', 'HIIT-Zirkel', 'hard', 8, 18, 40, 'Hohe Intensität in kurzer Zeit.'),
    cardio: A('other', 'Lockeres Ausdauertraining', 'easy', 3, 25, 70, 'Zügiges Gehen, Crosstrainer oder Rad in ruhigem Tempo.'),
    cardio_int: A('other', 'Ausdauer-Intervalle', 'hard', 7, 35, 60, 'Zügige Abschnitte auf Crosstrainer, Rudergerät oder Ergometer.'),
    team: A('team', 'Teamsport', 'hard', 7, 60, 120, 'Training oder Spiel mit der Mannschaft.'),
    mob: A('mobility', 'Mobility', 'easy', 2, 10, 30, 'Beweglichkeit für Hüfte, Rücken und Schultern.'),
    race: A('race', 'Wettkampf', 'hard', 9, 20, 900, 'Dein Wettkampftag.'),
    test_run: A('run', 'Leistungstest Lauf', 'hard', 8, 40, 60, '30 Minuten gleichmäßig schnell, daraus berechnen sich deine Zonen.'),
  };
  V.arch = id => V.ARCH[id] || V.ARCH.cardio;
  V.INT = { easy: 'locker', mod: 'moderat', hard: 'intensiv' };

  /* ---------- Ablauf von Ausdauereinheiten: Blöcke { n, parts: [{ m Minuten, z Zone, t Text, d Meter }] } ---------- */
  const blk = (n, ...parts) => ({ n, parts }),
    pt = (m, z, t, d) => ({ m, z, t, ...(d ? { d } : {}) });
  const fillTo = (dur, wu, cd, work) => {
    const used = wu + cd + work;
    return { wu: wu + Math.max(0, dur - used) * 0.55, cd: cd + Math.max(0, dur - used) * 0.45 };
  };
  V.steps = (st, arch, dur) => {
    const q = V.perf(st.profile),
      rd = x => Math.max(1, Math.round(x));
    const ints = (on, off, z, lab, rest, wu0, cd0, cap) => {
      const n = clamp(Math.floor((dur - wu0 - cd0) / (on + off)), 2, cap),
        f = fillTo(dur, wu0, cd0, n * (on + off));
      return [blk(1, pt(rd(f.wu), 2, 'Aufwärmen')), blk(n, pt(on, z, lab), pt(off, 1, rest)), blk(1, pt(rd(f.cd), 1, 'Ausklang'))];
    };
    const sw = (m, z, t) => {
      const s = q.css + (SWZ[z][0] + SWZ[z][1]) / 2;
      return pt(Math.max(0.4, ((m / 100) * s) / 60), z, t, m);
    };
    switch (arch) {
      case 'run_easy':
      case 'bike_easy':
      case 'cardio':
        return [blk(1, pt(5, 1, 'Locker beginnen')), blk(1, pt(dur - 10, 2, 'Gleichmäßig, Gespräch möglich')), blk(1, pt(5, 1, 'Ausklang'))];
      case 'run_strides':
        return [
          blk(1, pt(dur - 14, 2, 'Lockerer Dauerlauf')),
          blk(6, pt(0.4, 5, '20–25 s Steigerung'), pt(1.2, 1, 'locker')),
          blk(1, pt(4.4, 1, 'Auslaufen')),
        ];
      case 'run_long':
        return [
          blk(1, pt(10, 1, 'Ruhig anlaufen')),
          blk(1, pt(dur - 25, 2, 'Lang und gleichmäßig')),
          blk(1, pt(15, 3, 'Letzte 15 min etwas zügiger')),
        ];
      case 'bike_long':
        return [
          blk(1, pt(15, 1, 'Einrollen')),
          blk(1, pt(dur - 45, 2, 'Gleichmäßig in Zone 2')),
          blk(2, pt(10, 3, 'Tempoabschnitt'), pt(5, 2, 'locker')),
        ];
      case 'run_tempo':
        return dur < 50 ? ints(6, 2, 4, 'Schwellentempo', 'traben', 10, 6, 4) : ints(dur >= 65 ? 10 : 8, 2, 4, 'Schwellentempo', 'traben', 14, 8, 5);
      case 'run_int':
        return ints(dur < 50 ? 2 : 3, 2, 5, dur < 50 ? '2 min schnell' : '3 min schnell', 'traben', 14, 8, 8);
      case 'run_race':
        return ints(dur > 60 ? 15 : 10, 3, 3, 'Renntempo', 'locker', 12, 8, 4);
      case 'bike_sweet':
        return ints(dur < 60 ? 10 : 15, 4, 4, 'Sweetspot, 88–93\u00a0% FTP', 'locker kurbeln', 12, 6, 4);
      case 'bike_vo2':
        return ints(3, 3, 5, '3 min hart', 'locker kurbeln', 14, 8, 7);
      case 'cardio_int':
        return ints(4, 3, 4, '4 min zügig', 'locker', 9, 5, 6);
      case 'bike_race':
        return ints(dur > 150 ? 35 : 20, 5, 3, 'Renntempo, 75–80\u00a0% FTP', 'locker', 20, 10, 5);
      case 'swim_tech': {
        const one = (q.css + 11) / 60,
          n = clamp(Math.round((dur - 6 * one - 3.6) / (one + 0.5)), 3, 20);
        return [
          blk(1, sw(200, 1, 'Einschwimmen')),
          blk(6, sw(50, 2, 'Technik: Abschlag, Faust, Seitlage'), pt(0.4, 1, 'Pause')),
          blk(n, sw(100, 2, 'Kraul mit langem Zug'), pt(0.5, 1, 'Pause')),
          blk(1, sw(100, 1, 'Ausschwimmen')),
        ];
      }
      case 'swim_css': {
        const n = clamp(Math.floor((dur - 14) / (q.css / 60 + 0.4)), 5, 18);
        return [
          blk(1, sw(300, 1, 'Einschwimmen')),
          blk(4, sw(25, 5, 'Antritt'), pt(0.4, 1, 'Pause')),
          blk(n, sw(100, 4, 'an der Schwelle'), pt(0.35, 1, '20 s Pause')),
          blk(1, sw(100, 1, 'Ausschwimmen')),
        ];
      }
      case 'swim_end': {
        const n = clamp(Math.floor((dur - 12) / ((4 * (q.css + 6)) / 60 + 0.6)), 2, 8);
        return [
          blk(1, sw(200, 1, 'Einschwimmen')),
          blk(n, sw(400, 2, 'ruhig durchschwimmen'), pt(0.6, 1, 'Pause')),
          blk(1, sw(100, 1, 'Ausschwimmen')),
        ];
      }
      case 'brick': {
        const r = clamp(round(dur * 0.25, 5), 15, 50),
          b = dur - r - 2;
        return [
          blk(1, pt(12, 1, 'Rad: einrollen')),
          blk(1, pt(b - 32, 2, 'Rad: Grundlage')),
          blk(1, pt(20, 3, 'Rad: Renntempo')),
          blk(1, pt(2, 1, 'Wechsel')),
          blk(1, pt(r, 3, 'Laufen: Renntempo')),
        ];
      }
      case 'hyrox_sim': {
        const G = V.gearOf(st.profile),
          any = (...x) => x.some(k => G.includes(k)),
          S = [
            any('erg') ? 'SkiErg 500 m' : any('band', 'cable') ? 'Zugübung im Stehen 40 Wdh.' : 'Mountain Climber 60 s',
            any('sled') ? 'Sled Push 50 m' : 'Ausfallschritte im Gehen 50 m',
            any('sled') ? 'Sled Pull 50 m' : any('dumbbell', 'kettlebell', 'barbell') ? 'Vorgebeugtes Rudern 30 Wdh.' : 'Kniebeugen 40 Wdh.',
            'Burpee Broad Jumps 40 m',
            any('erg') ? 'Rudern 500 m' : 'Burpees 20 Wdh.',
            any('dumbbell', 'kettlebell') ? 'Farmers Carry 200 m' : 'Zwei schwere Taschen tragen 200 m',
            any('dumbbell', 'kettlebell', 'ball') ? 'Ausfallschritte mit Gewicht 60 m' : 'Ausfallschritte 60 m',
            any('ball') ? 'Wall Balls 50 Wdh.' : any('dumbbell', 'barbell') ? 'Thruster 30 Wdh.' : 'Kniebeugen mit Sprung 30 Wdh.',
          ],
          n = clamp(Math.floor((dur - 14) / 8.5), 3, 8),
          per = Math.max(3, (dur - 14) / n - 3.5);
        return [
          blk(1, pt(9, 2, 'Aufwärmen')),
          ...Array.from({ length: n }, (_, i) => blk(1, pt(per, 3, 'Laufen 800–1000 m'), pt(3.5, 4, S[i]))),
          blk(1, pt(5, 1, 'Ausklang')),
        ];
      }
      case 'hiit': {
        const n = clamp(Math.floor((dur - 9) / 1), 8, 24),
          E = ['Burpees', 'Kniebeugen', 'Mountain Climber', 'Seilspringen (auch ohne Seil)'];
        return [
          blk(1, pt(5, 2, 'Aufwärmen')),
          blk(n, pt(0.67, 5, `40 s im Wechsel: ${E.join(', ')}`), pt(0.33, 1, '20 s Pause')),
          blk(1, pt(4, 1, 'Ausklang')),
        ];
      }
      case 'test_run':
        return [
          blk(1, pt(12, 2, 'Aufwärmen mit 3 Steigerungen')),
          blk(1, pt(30, 4, '30 min so schnell wie gleichmäßig möglich')),
          blk(1, pt(Math.max(5, dur - 42), 1, 'Auslaufen')),
        ];
      case 'team':
        return [blk(1, pt(15, 2, 'Aufwärmen')), blk(1, pt(dur - 25, 4, 'Training oder Spiel')), blk(1, pt(10, 1, 'Ausklang'))];
      default:
        return [blk(1, pt(dur, 2, V.arch(arch).t))];
    }
  };
  V.flat = steps => steps.flatMap(b => Array.from({ length: b.n }, () => b.parts).flat());
  V.stepsDur = steps => Math.round(sum(V.flat(steps), p => p.m));

  /* ---------- Krafteinheiten: Bewegungsmuster → Übung nach Ausrüstung und Niveau ---------- */
  const SLOT = {
    squat: [
      ['goblet', 'legpress', 'bandsquat', 'bwsquat'],
      ['squat', 'legpress', 'goblet', 'bandsquat', 'bwsquat'],
      ['squat', 'frontsquat', 'goblet', 'bandsquat', 'bwsquat'],
    ],
    squat2: [
      ['legpress', 'bandsquat', 'bwsquat', 'wallsit'],
      ['legpress', 'frontsquat', 'goblet', 'bandsquat', 'bwsquat', 'wallsit'],
      ['frontsquat', 'legpress', 'goblet', 'bandsquat', 'bwsquat', 'wallsit'],
    ],
    hinge: [
      ['rdl', 'swing', 'bandhinge', 'bridge'],
      ['rdl', 'deadlift', 'swing', 'bandhinge', 'slbridge', 'bridge'],
      ['deadlift', 'rdl', 'swing', 'bandhinge', 'slbridge', 'bridge'],
    ],
    hinge2: [
      ['hipthrust', 'bridge'],
      ['hipthrust', 'swing', 'slbridge', 'bridge'],
      ['hipthrust', 'rdl', 'slbridge', 'bridge'],
    ],
    lunge: [
      ['lunge', 'stepup', 'lungebw', 'bwsquat'],
      ['split', 'lunge', 'stepup', 'splitbw', 'lungebw', 'bwsquat'],
      ['split', 'stepup', 'lunge', 'splitbw', 'lungebw', 'bwsquat'],
    ],
    pushh: [
      ['benchdb', 'chestpress', 'floorpress', 'bandpress', 'pushup'],
      ['bench', 'benchdb', 'chestpress', 'floorpress', 'pushup'],
      ['bench', 'benchdb', 'floorpress', 'pushup'],
    ],
    pushh2: [
      ['chestpress', 'bandpress', 'pushup', 'pushclose'],
      ['incline', 'chestpress', 'bandpress', 'pushclose', 'pushup'],
      ['incline', 'benchdb', 'pushclose', 'bandpress', 'pushup'],
    ],
    pushv: [
      ['ohpdb', 'bandohp', 'kbpress', 'chairdip', 'pushup'],
      ['ohpdb', 'ohp', 'kbpress', 'bandohp', 'pike', 'pushup'],
      ['ohp', 'ohpdb', 'kbpress', 'pike', 'bandohp', 'pushup'],
    ],
    pullh: [
      ['rowcable', 'rowdb', 'rowfree', 'bandrow', 'invrow', 'tablerow', 'birddog'],
      ['rowdb', 'row', 'rowcable', 'rowfree', 'bandrow', 'invrow', 'tablerow', 'birddog'],
      ['row', 'rowcable', 'rowdb', 'rowfree', 'invrow', 'bandrow', 'tablerow', 'birddog'],
    ],
    pullv: [
      ['pulldown', 'bandpull', 'invrow', 'rowdb', 'rowfree', 'tablerow', 'superman', 'birddog'],
      ['pullup', 'pulldown', 'bandpull', 'invrow', 'rowdb', 'rowfree', 'tablerow', 'superman', 'birddog'],
      ['pullup', 'pulldown', 'bandpull', 'rowdb', 'rowfree', 'tablerow', 'superman', 'birddog'],
    ],
    delt: [
      ['lateral', 'bandlat', 'chairdip', 'pike', 'pushup'],
      ['lateral', 'bandlat', 'pike', 'pushup'],
      ['lateral', 'bandlat', 'pike', 'pushup'],
    ],
    rear: [
      ['facepull', 'revfly', 'superman', 'birddog'],
      ['facepull', 'revfly', 'superman', 'birddog'],
      ['facepull', 'revfly', 'superman', 'birddog'],
    ],
    bi: [
      ['curl', 'bandcurl', 'invrow', 'tablerow'],
      ['curl', 'hammer', 'bandcurl', 'invrow', 'tablerow'],
      ['hammer', 'curl', 'bandcurl', 'invrow', 'tablerow'],
    ],
    tri: [
      ['pushdown', 'dip', 'chairdip', 'pushup'],
      ['pushdown', 'skull', 'dip', 'pushclose', 'chairdip'],
      ['skull', 'pushdown', 'dip', 'pushclose', 'chairdip'],
    ],
    ham: [
      ['legcurl', 'bandhinge', 'bridge', 'revplank'],
      ['legcurl', 'rdl', 'bandhinge', 'slbridge', 'bridge', 'revplank'],
      ['legcurl', 'rdl', 'bandhinge', 'slbridge', 'bridge', 'revplank'],
    ],
    calf: [
      ['calf', 'calfbw'],
      ['calf', 'calfbw'],
      ['calf', 'calfbw'],
    ],
    quad: [
      ['legext', 'lunge', 'lungebw', 'wallsit', 'bwsquat'],
      ['legext', 'lunge', 'lungebw', 'wallsit', 'bwsquat'],
      ['legext', 'lunge', 'lungebw', 'wallsit', 'bwsquat'],
    ],
    fly: [
      ['fly', 'bandpress', 'pushclose', 'pushup'],
      ['fly', 'bandpress', 'pushclose', 'pushup'],
      ['fly', 'bandpress', 'pushclose', 'pushup'],
    ],
    core: [
      ['plank', 'deadbug'],
      ['pallof', 'plank'],
      ['legraise', 'pallof', 'plank'],
    ],
    core2: [
      ['deadbug', 'sideplank'],
      ['sideplank', 'deadbug'],
      ['sideplank', 'deadbug'],
    ],
    core3: [['birddog'], ['birddog'], ['birddog']],
    glute: [['bridge'], ['hipthrust', 'slbridge', 'bridge'], ['hipthrust', 'slbridge', 'bridge']],
    sled: [
      ['sledpush', 'stepup', 'lunge', 'lungebw', 'bwsquat'],
      ['sledpush', 'stepup', 'lunge', 'lungebw', 'bwsquat'],
      ['sledpush', 'stepup', 'lunge', 'lungebw', 'bwsquat'],
    ],
    carry: [
      ['carry', 'plank'],
      ['carry', 'plank'],
      ['carry', 'plank'],
    ],
    wall: [
      ['wallball', 'thruster', 'bwsquat'],
      ['wallball', 'thruster', 'bwsquat'],
      ['wallball', 'thruster', 'bwsquat'],
    ],
    erg: [
      ['rower', 'climber'],
      ['skierg', 'rower', 'climber'],
      ['skierg', 'rower', 'climber'],
    ],
    burp: [['burpee'], ['burpee'], ['burpee']],
  };
  const DAYS = {
    str_full: [
      ['squat', 'pushh', 'pullh', 'hinge2', 'core', 'pushv', 'calf'],
      ['hinge', 'pushv', 'pullv', 'lunge', 'core2', 'pushh2', 'calf'],
    ],
    str_upper: [
      ['pushh', 'pullh', 'pushv', 'pullv', 'delt', 'bi', 'tri'],
      ['pullv', 'pushh2', 'pullh', 'delt', 'rear', 'tri', 'bi'],
    ],
    str_lower: [
      ['squat', 'hinge', 'lunge', 'ham', 'calf', 'core'],
      ['hinge', 'squat2', 'glute', 'quad', 'calf', 'core2'],
    ],
    str_push: [
      ['pushh', 'pushv', 'pushh2', 'delt', 'tri', 'fly'],
      ['pushv', 'pushh2', 'fly', 'delt', 'tri'],
    ],
    str_pull: [
      ['pullv', 'pullh', 'rear', 'bi', 'core'],
      ['pullh', 'pullv', 'rear', 'bi', 'core2'],
    ],
    str_legs: [
      ['squat', 'hinge', 'lunge', 'ham', 'calf', 'core'],
      ['hinge', 'squat2', 'glute', 'quad', 'calf', 'core2'],
    ],
    str_sq: [
      ['squat', 'squat2', 'ham', 'core', 'calf'],
      ['squat', 'lunge', 'ham', 'core', 'calf'],
    ],
    str_bp: [
      ['pushh', 'pushh2', 'pullh', 'tri', 'delt'],
      ['pushh', 'pushv', 'pullv', 'tri', 'rear'],
    ],
    str_dl: [
      ['hinge', 'pullv', 'glute', 'pullh', 'core'],
      ['hinge', 'pullh', 'ham', 'pullv', 'core'],
    ],
    str_core: [
      ['core', 'core2', 'glute', 'calf', 'core3'],
      ['core2', 'core3', 'glute', 'lunge', 'core'],
    ],
    hyrox_station: [
      ['sled', 'wall', 'pullh', 'carry', 'burp', 'erg'],
      ['wall', 'lunge', 'erg', 'carry', 'burp', 'pullh'],
    ],
  };
  V.canDo = (ex, gear) => {
    const g = ex.gear;
    if (!g.length) return true;
    const S = new Set(gear),
      W = ['barbell', 'dumbbell', 'kettlebell'];
    if (g.includes('bench')) return S.has('bench') && g.filter(x => W.includes(x)).some(x => S.has(x));
    if (g.includes('box')) return S.has('box');
    return g.some(x => S.has(x));
  };
  V.strengthGoal = st => {
    const g = st.profile.goals || {},
      f = V.focus(st).id,
      all = [g.primary, ...(g.secondary || [])];
    return f === 'strength' || (all.includes('strength') && !all.includes('muscle') && !['tri', 'run', 'bike', 'swim'].includes(f))
      ? 'strength'
      : f === 'muscle'
        ? 'muscle'
        : ['tri', 'run', 'bike', 'swim', 'hyrox'].includes(f)
          ? 'support'
          : 'fitness';
  };
  const SCHEME = {
    strength: [
      [4, 4, 6, 2, 180],
      [3, 6, 10, 2, 100],
    ],
    muscle: [
      [4, 6, 10, 2, 120],
      [3, 10, 15, 1, 75],
    ],
    support: [
      [3, 5, 8, 3, 120],
      [3, 8, 12, 3, 60],
    ],
    fitness: [
      [3, 8, 12, 3, 90],
      [3, 10, 15, 3, 60],
    ],
  };
  V.strengthEx = (st, arch, dur, date, deload) => {
    const own = { beginner: 0, mid: 1, adv: 2 }[((st.profile.perf || {}).strength || {}).level],
      lvl = own ?? V.perf(st.profile).L,
      gear = V.gearOf(st.profile),
      sch = SCHEME[V.strengthGoal(st)];
    const v = Math.floor(D.num(D.mon(date)) / 7) % 2,
      slots = (DAYS[arch] || DAYS.str_full)[arch === 'str_full' ? (Math.floor(D.num(date) / 3) + v) % 2 : v],
      out = [],
      used = new Set();
    let left = dur - 7;
    const cond = arch === 'hyrox_station';
    slots.forEach((sl, i) => {
      const main = i < (arch === 'str_core' ? 0 : dur >= 55 ? 3 : 2),
        [sets0, lo, hi, rir, rest0] = sch[main ? 0 : 1],
        ex = SLOT[sl][lvl].map(id => V.EX[id]).find(x => !used.has(x.id) && V.canDo(x, gear));
      if (!ex) return;
      let sets = lvl === 0 ? Math.min(3, sets0) : sets0;
      if (deload) sets = Math.max(2, sets - 1);
      const rest = cond ? 60 : rest0,
        per = (ex.unit === 'r' ? 40 : 45) + rest,
        need = (sets * per) / 60;
      if (left < need * 0.6 && out.length >= 3) return;
      if (left < need) sets = Math.max(2, Math.floor((left * 60) / per));
      if (sets < 2 && out.length >= 2) return;
      used.add(ex.id);
      left -= (sets * per) / 60;
      out.push({
        id: ex.id,
        sets,
        lo: ex.unit === 's' ? 30 : ex.unit === 'm' ? 200 : cond ? 12 : lo,
        hi: ex.unit === 's' ? 45 : ex.unit === 'm' ? 400 : cond ? 20 : hi,
        rir: Math.min(5, rir + (deload ? 2 : 0)),
        rest,
      });
    });
    return out;
  };
  /** Inhalt einer Einheit: eigene Anpassungen haben Vorrang, sonst wird aus dem Baustein erzeugt */
  V.content = (st, s) => {
    const a = V.arch(s.arch);
    if (s.ex) return { ex: s.ex };
    if (s.steps) return { steps: s.steps };
    if (a.sport === 'strength' || s.arch === 'hyrox_station') return { ex: V.strengthEx(st, s.arch, s.dur, s.date, s.deload) };
    if (a.sport === 'mobility') return { routine: V.ROUTINES.find(r => r.id === (s.routine || (s.dur <= 8 ? 'mobrun' : 'mob10'))) };
    if (s.arch === 'race') return { race: true };
    return { steps: V.steps(st, s.arch, s.dur) };
  };

  /* ---------- Belastung und Energie ---------- */
  V.loadOf = (dur, rpe) => Math.round(dur * rpe);
  V.kcalOf = (sport, dur, rpe, kg, o = {}) => {
    const h = dur / 60;
    if (sport === 'run' && o.km) return Math.round(kg * o.km);
    if (sport === 'bike' && o.watts) return Math.round((o.watts * dur * 60) / 1000);
    const met =
      {
        run: 5 + rpe * 0.95,
        bike: 3.6 + rpe * 0.95,
        swim: 4.4 + rpe * 0.7,
        brick: 4.6 + rpe * 0.9,
        strength: 3 + rpe * 0.35,
        hiit: 7.5,
        hyrox: 8,
        team: 7,
        mobility: 2.4,
        race: 8.5,
        other: 3 + rpe * 0.6,
      }[sport] || 5;
    return Math.round((met - 1) * kg * h);
  };
  /** Geschätzte Distanz, damit geplante Einheiten Kilometer zeigen können */
  V.estKm = (st, s) => {
    const c = V.content(st, s);
    if (!c.steps) return null;
    let km = 0;
    const sp = V.arch(s.arch).sport,
      p = st.profile;
    for (const x of V.flat(c.steps)) {
      if (x.d) {
        km += x.d / 1000;
        continue;
      }
      if (sp === 'swim') continue;
      const bike = sp === 'bike' || (sp === 'brick' && /Rad/.test(x.t));
      km += bike ? (x.m / 60) * V.bikeSpeed(p, V.zoneMid(p, 'bike', x.z)) : (x.m * 60) / V.zoneMid(p, 'run', x.z);
    }
    return sp === 'run' || sp === 'bike' || sp === 'swim' || sp === 'brick' ? km : null;
  };
  /* Ebene Strecke, Rennrad: Leistung = Luft- + Rollwiderstand, nach Geschwindigkeit aufgelöst */
  V.bikeSpeed = (p, watts) => {
    const m = (p.weight || 72) + 10;
    let lo = 1,
      hi = 20;
    for (let i = 0; i < 30; i++) {
      const v = (lo + hi) / 2,
        w = (0.5 * 1.2 * 0.36 * v ** 3 + 0.006 * m * 9.81 * v) / 0.97;
      if (w > watts) hi = v;
      else lo = v;
    }
    return lo * 3.6;
  };

  /* ---------- Schwerpunkt und Makrozyklus ---------- */
  V.nextEvents = (st, from = D.today()) => (st.events || []).filter(e => e.date >= from && !e.done).sort(V.by(e => e.date));
  V.mainEvent = (st, from) => {
    const n = V.nextEvents(st, from);
    return n.find(e => e.prio === 'A') || n.find(e => e.prio === 'B') || n[0] || null;
  };
  V.focus = st => {
    const g = st.profile.goals || {},
      sp = st.profile.sports || [],
      ev = V.mainEvent(st),
      e = ev && V.EVENTS[ev.type];
    if (e && e.focus) return { id: e.focus, cat: e.cat || null, ev };
    const has = x => sp.includes(x),
      P = g.primary;
    if (P === 'muscle' || (has('bodybuilding') && P !== 'race')) return { id: 'muscle', ev };
    if (P === 'strength' || has('powerlifting')) return { id: 'strength', ev };
    if (P === 'endurance' || P === 'race') {
      if (has('tri')) return { id: 'tri', cat: 'oly', ev };
      if (has('hyrox')) return { id: 'hyrox', ev };
      for (const x of ['run', 'bike', 'swim']) if (has(x)) return { id: x, ev };
    }
    if (P === 'mobility') return { id: 'mobility', ev };
    return { id: 'fitness', ev };
  };
  V.FOCUS = {
    tri: 'Triathlon',
    run: 'Laufen',
    bike: 'Radfahren',
    swim: 'Schwimmen',
    hyrox: 'HYROX',
    muscle: 'Muskelaufbau',
    strength: 'Maximalkraft',
    fitness: 'Allgemeine Fitness',
    mobility: 'Beweglichkeit',
  };
  V.recentHours = (st, ref = D.today()) => {
    const a = D.add(ref, -28),
      l = st.log.filter(x => x.date >= a && x.date < ref);
    if (l.length) return sum(l, x => x.dur) / 60 / 4;
    /* Pause nach bekanntem Training: sehr kleiner Wert, der Plan beginnt dann am unteren Rand */
    return st.log.some(x => x.date >= D.add(ref, -365) && x.date < a) ? 0.1 : null;
  };
  /** Begründung für den Einstiegsumfang, leer ohne Trainingshistorie */
  V.baseText = st => {
    const h = st.plan.baseHours ?? V.recentHours(st);
    return h == null
      ? ''
      : h < 0.5
        ? 'In den letzten vier Wochen ist kaum Training erfasst, deshalb beginnt der Plan mit reduziertem Umfang.'
        : `Der Einstieg orientiert sich an deinem bisherigen Training, zuletzt etwa ${F.n(h, 1)} h pro Woche.`;
  };

  /** Wochenstruktur rückwärts vom Wettkampf: Grundlage → Aufbau → Spezifisch → Tapering → Wettkampf → Regeneration */
  V.macro = V.memo((profile, events, planStart, baseHours) => {
    const H = (profile.avail || {}).hours || 5,
      start = D.mon(planStart),
      As = (events || []).filter(e => e.prio === 'A' && !e.done && e.date >= start).sort(V.by(e => e.date)),
      wk = [];
    let cur = start,
      lvl = clamp(baseHours ? baseHours / H : [0.6, 0.72, 0.82][{ beginner: 0, mid: 1, adv: 2 }[profile.level] ?? 0], 0.45, 1),
      cyc = 0;
    const push = (phase, f, x = {}) => {
      const mon = cur,
        end = D.add(mon, 6),
        evs = (events || []).filter(e => e.date >= mon && e.date <= end && !e.done);
      if (evs.some(e => e.prio === 'B') && phase !== 'taper') f *= 0.8;
      wk.push({ mon, phase, hours: Math.max(1, round(H * f, 0.25)), evs, ...x });
      cur = D.add(cur, 7);
    };
    const loadWeek = (phase, nextTaper) => {
      const i = cyc++ % 4,
        de = i === 3 && !nextTaper;
      const f = lvl * (de ? 0.62 : [0.94, 1, 1.05, 1][i]);
      push(phase, f, { deload: de });
      if (!de) lvl = Math.min(1, lvl * 1.05);
    };
    if (!As.length) {
      const next = (events || []).filter(e => !e.done && e.date >= start).sort(V.by(e => e.date));
      const n = Math.max(16, next.length ? Math.ceil(D.diff(start, V.last(next).date) / 7) + 2 : 0);
      for (let i = 0; i < Math.min(40, n); i++) loadWeek('general', false);
      return wk;
    }
    for (const ev of As) {
      const T = V.EVENTS[ev.type] || V.EVENTS.custom,
        race = D.mon(ev.date),
        W = Math.round(D.diff(cur, race) / 7) + 1;
      if (W < 1) continue;
      let tp = Math.min(T.t, W),
        sp = T.s,
        bd = T.b,
        rest = W - tp;
      if (rest < sp + bd) {
        sp = Math.min(sp, Math.ceil(rest * 0.45));
        bd = rest - sp;
      }
      const bs = Math.max(0, rest - sp - bd);
      for (let i = 0; i < bs; i++) loadWeek('base', false);
      for (let i = 0; i < bd; i++) loadWeek('build', false);
      for (let i = 0; i < sp; i++) loadWeek('spec', i === sp - 1);
      const TF = { 1: [0.5], 2: [0.62, 0.42], 3: [0.72, 0.56, 0.4] }[tp] || [0.5];
      TF.forEach((f, i) => push('taper', f, { race: i === tp - 1 ? ev : null }));
      for (let i = 0; i < T.r; i++) push('recover', [0.35, 0.55, 0.7][i] || 0.7);
      cyc = 0;
      lvl = Math.max(0.6, lvl * 0.85);
    }
    for (let i = 0; i < 4; i++) loadWeek('general', false);
    return wk;
  });
  V.weeks = st => V.macro(st.profile, st.events, st.plan.start || D.mon(D.today()), st.plan.baseHours || null);
  V.weekInfo = (st, mon) => V.weeks(st).find(w => w.mon === D.mon(mon)) || null;

  /* ---------- Wochenbausteine je Schwerpunkt und Phase: [Baustein, Anteil, Priorität, Schlüsseleinheit] ---------- */
  const BP = {
    tri: {
      base: [
        ['bike_long', 0.24, 1, 1],
        ['run_long', 0.16, 1, 1],
        ['swim_tech', 0.11, 2],
        ['bike_sweet', 0.13, 2, 1],
        ['swim_end', 0.11, 3],
        ['str_full', 0.11, 3],
        ['run_tempo', 0.1, 4],
        ['run_easy', 0.09, 5],
        ['mob', 0.03, 6],
      ],
      build: [
        ['bike_long', 0.25, 1, 1],
        ['run_long', 0.17, 1, 1],
        ['swim_css', 0.11, 2, 1],
        ['run_tempo~run_int', 0.12, 2, 1],
        ['bike_sweet~bike_vo2', 0.13, 3, 1],
        ['swim_end', 0.1, 3],
        ['str_full', 0.08, 4],
        ['run_easy', 0.08, 5],
        ['mob', 0.03, 6],
      ],
      spec: [
        ['bike_race', 0.27, 1, 1],
        ['brick', 0.18, 1, 1],
        ['run_long', 0.16, 2, 1],
        ['swim_css', 0.11, 2],
        ['swim_end', 0.1, 3],
        ['run_race', 0.1, 3],
        ['str_core', 0.05, 5],
        ['bike_easy', 0.09, 5],
      ],
      taper: [
        ['bike_race', 0.26, 1],
        ['swim_css', 0.15, 2],
        ['run_race', 0.17, 2],
        ['swim_tech', 0.14, 3],
        ['run_easy', 0.14, 3],
        ['mob', 0.05, 5],
      ],
    },
    run: {
      base: [
        ['run_long', 0.3, 1, 1],
        ['run_tempo', 0.2, 2, 1],
        ['str_full', 0.17, 3],
        ['run_easy', 0.18, 3],
        ['run_strides', 0.17, 4],
        ['mob', 0.05, 6],
      ],
      build: [
        ['run_long', 0.3, 1, 1],
        ['run_int', 0.18, 2, 1],
        ['run_tempo', 0.18, 2, 1],
        ['run_easy', 0.17, 3],
        ['str_full', 0.12, 4],
        ['run_strides', 0.13, 5],
        ['mob', 0.04, 6],
      ],
      spec: [
        ['run_long', 0.32, 1, 1],
        ['run_race', 0.22, 1, 1],
        ['run_int', 0.16, 3],
        ['run_easy', 0.18, 3],
        ['str_core', 0.08, 5],
        ['mob', 0.04, 6],
      ],
      taper: [
        ['run_race', 0.3, 1],
        ['run_strides', 0.28, 2],
        ['run_easy', 0.3, 3],
        ['mob', 0.08, 5],
      ],
    },
    bike: {
      base: [
        ['bike_long', 0.42, 1, 1],
        ['bike_sweet', 0.2, 2, 1],
        ['str_full', 0.14, 3],
        ['bike_easy', 0.2, 4],
        ['mob', 0.04, 6],
      ],
      build: [
        ['bike_long', 0.42, 1, 1],
        ['bike_vo2', 0.17, 2, 1],
        ['bike_sweet', 0.18, 2, 1],
        ['bike_easy', 0.14, 4],
        ['str_full', 0.1, 4],
      ],
      spec: [
        ['bike_race', 0.42, 1, 1],
        ['bike_vo2', 0.17, 2, 1],
        ['bike_sweet', 0.17, 3],
        ['bike_easy', 0.18, 4],
        ['str_core', 0.06, 5],
      ],
      taper: [
        ['bike_race', 0.4, 1],
        ['bike_vo2', 0.25, 2],
        ['bike_easy', 0.3, 3],
      ],
    },
    swim: {
      base: [
        ['swim_end', 0.25, 1, 1],
        ['swim_tech', 0.2, 2],
        ['swim_css', 0.2, 2, 1],
        ['str_full', 0.2, 3],
        ['mob', 0.1, 5],
      ],
      build: [
        ['swim_css', 0.24, 1, 1],
        ['swim_end', 0.26, 1, 1],
        ['swim_tech', 0.18, 3],
        ['str_full', 0.18, 3],
        ['mob', 0.08, 5],
      ],
      spec: [
        ['swim_css', 0.27, 1, 1],
        ['swim_end', 0.27, 1, 1],
        ['swim_tech', 0.2, 3],
        ['str_core', 0.12, 4],
        ['mob', 0.08, 5],
      ],
      taper: [
        ['swim_css', 0.4, 1],
        ['swim_tech', 0.4, 2],
        ['mob', 0.1, 4],
      ],
    },
    hyrox: {
      base: [
        ['str_full', 0.2, 1, 1],
        ['run_tempo', 0.17, 1, 1],
        ['hyrox_station', 0.17, 2, 1],
        ['run_long', 0.2, 2],
        ['run_easy', 0.14, 4],
        ['mob', 0.05, 6],
      ],
      build: [
        ['hyrox_sim', 0.2, 1, 1],
        ['run_int', 0.16, 1, 1],
        ['str_full', 0.18, 2, 1],
        ['hyrox_station', 0.16, 3],
        ['run_long', 0.18, 3],
        ['run_easy', 0.1, 5],
      ],
      spec: [
        ['hyrox_sim', 0.25, 1, 1],
        ['run_int', 0.18, 1, 1],
        ['hyrox_station', 0.18, 2],
        ['str_full', 0.15, 3],
        ['run_easy', 0.16, 4],
        ['mob', 0.05, 6],
      ],
      taper: [
        ['hyrox_station', 0.32, 1],
        ['run_strides', 0.3, 2],
        ['run_easy', 0.25, 3],
        ['mob', 0.1, 5],
      ],
    },
    recover: [
      ['mob', 0.12, 1],
      ['swim_tech', 0.3, 2],
      ['bike_easy', 0.34, 2],
      ['run_easy', 0.24, 4],
    ],
  };
  const splitFor = (n, L) =>
    n <= 1
      ? ['str_full']
      : n === 2
        ? ['str_full', 'str_full']
        : n === 3
          ? L
            ? ['str_push', 'str_pull', 'str_legs']
            : ['str_full', 'str_full', 'str_full']
          : n === 4
            ? ['str_upper', 'str_lower', 'str_upper', 'str_lower']
            : n === 5
              ? ['str_push', 'str_pull', 'str_legs', 'str_upper', 'str_lower']
              : ['str_push', 'str_pull', 'str_legs', 'str_push', 'str_pull', 'str_legs'];
  /** Soll-Einheiten einer Woche, noch ohne Termin */
  V.blueprint = (st, wk) => {
    const f = V.focus(st),
      p = st.profile,
      L = V.perf(p).L,
      sp = p.sports || [],
      days = ((p.avail || {}).days || []).filter(d => d.on).length || 5,
      odd = Math.floor(D.num(wk.mon) / 7) % 2,
      maxDay = (p.avail || {}).maxDay || 90,
      H = wk.hours;
    let list,
      ph = wk.phase === 'general' ? 'build' : wk.phase;
    if (ph === 'recover')
      list = BP.recover
        .filter(x => x[0] !== 'swim_tech' || sp.includes('swim') || sp.includes('tri'))
        .filter(x => x[0] !== 'bike_easy' || sp.includes('bike') || sp.includes('tri'));
    else if (BP[f.id]) list = BP[f.id][ph] || BP[f.id].build;
    else if (f.id === 'muscle' || f.id === 'strength') {
      const fq = ((p.perf || {}).strength || {}).freq,
        past = Math.max(0, Math.round(D.diff(D.mon((st.plan || {}).start || wk.mon), wk.mon) / 7)),
        n = Math.min(clamp(Math.round(H / (L ? 1.15 : 1)), 2, Math.min(6, days)), fq == null ? 6 : Math.max(2, fq + 1 + Math.floor(past / 3))), // von der bisherigen Häufigkeit aus steigern
        S =
          f.id === 'strength' && V.gearOf(p).includes('barbell')
            ? ['str_sq', 'str_bp', 'str_dl', 'str_upper'].slice(0, clamp(n, 3, 4))
            : splitFor(n, L); // schwere Grundübungen brauchen die Langhantel
      list = S.map((a, i) => [a, 0.85 / S.length, i < 3 ? 1 : 2, i < 3 ? 1 : 0]);
      if (H > 4 && ['run', 'bike', 'swim'].some(x => sp.includes(x)))
        list.push([sp.includes('run') ? 'run_easy' : sp.includes('bike') ? 'bike_easy' : 'swim_tech', 0.12, 4]);
      list.push(['mob', 0.05, 6]);
    } else if (f.id === 'mobility')
      list = [
        ['mob', 0.12, 1, 1],
        ['mob', 0.12, 1],
        ['str_full', 0.25, 2],
        ['mob', 0.12, 3],
        ['cardio', 0.2, 3],
      ];
    else {
      const c = sp.includes('run') ? 'run_easy' : sp.includes('bike') ? 'bike_easy' : sp.includes('swim') ? 'swim_tech' : 'cardio';
      list = [
        ['str_full', 0.24, 1, 1],
        [c, 0.2, 1],
        ['str_full', 0.24, 2, 1],
        [sp.includes('bike') && c !== 'bike_easy' ? 'bike_easy' : c, 0.22, 3],
        ...(L && sp.includes('hiit') ? [['hiit', 0.12, 3]] : []),
        ['mob', 0.08, 4],
      ];
    }
    if (sp.includes('team') && ph !== 'recover') list = [['team', 0.22, 1, 1], ...list.filter(x => x[0] !== 'hiit' && x[0] !== 'run_int')];
    if (
      sp.includes('strength') &&
      ['tri', 'run', 'bike', 'swim'].includes(f.id) &&
      ['base', 'build'].includes(ph) &&
      ['muscle', 'strength'].some(x => ((p.goals || {}).secondary || []).includes(x))
    )
      list = list.map(x => (x[0] === 'str_full' ? [x[0], x[1] * 1.3, 2] : x));
    // Anzahl nach Wochenstunden, Dauer nach Anteil, in den Grenzen jedes Bausteins
    const n = clamp(Math.round(H / 0.95) + 1, 2, Math.min(list.length, days + 3)),
      pick = list
        .slice()
        .sort((a, b) => a[2] - b[2])
        .slice(0, n),
      tot = sum(pick, x => x[1]);
    const items = pick.map(([a, fr, pr, key]) => {
      const id = a.includes('~') ? a.split('~')[odd] : a,
        T = V.arch(id);
      let dur = round((H * 60 * fr) / tot, 5);
      dur = clamp(dur, T.min, Math.min(T.max, T.long ? maxDay : Math.min(maxDay, 90)));
      return {
        arch: id,
        dur,
        min: T.min,
        prio: pr,
        key: !!key,
        int: T.int,
        sport: T.sport,
        grp: T.grp,
        long: !!T.long,
        deload: !!wk.deload,
        phase: wk.phase,
      };
    });
    if (wk.deload || ph === 'taper')
      items.forEach(x => {
        if (x.int === 'hard' && x.prio > 2) {
          x.arch = x.sport === 'run' ? 'run_easy' : x.sport === 'bike' ? 'bike_easy' : x.arch;
          const T = V.arch(x.arch);
          x.int = T.int;
          x.dur = clamp(x.dur, T.min, T.max);
        }
      });
    return items;
  };

  /* Tageslicht, geschätzt für Mitteleuropa (51° N), relevant für Radeinheiten draußen */
  V.daylight = d => {
    const [y, mo, da] = d.split('-').map(Number),
      n = D.diff(`${y}-01-01`, d) + 1,
      B = (2 * Math.PI * (n - 81)) / 364,
      dec = ((23.44 * Math.PI) / 180) * Math.sin((2 * Math.PI * (284 + n)) / 365),
      H = ((Math.acos(clamp(-Math.tan((51 * Math.PI) / 180) * Math.tan(dec), -1, 1)) * 180) / Math.PI) * 4 + 4;
    const eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B),
      dst = new Date(y, 0, 1).getTimezoneOffset() - new Date(y, mo - 1, da).getTimezoneOffset(),
      noon = 738 - eot + Math.max(0, dst);
    return { rise: Math.round(noon - H), set: Math.round(noon + H) };
  };

  /* ---------- Verteilung auf freie Zeitfenster ---------- */
  const PREF = { morning: [330, 660], noon: [660, 840], afternoon: [840, 1080], evening: [1080, 1350] },
    ANCH = { morning: 420, noon: 720, afternoon: 960, evening: 1110 };
  const q15 = x => Math.ceil(x / 15) * 15;
  /** Bewertet jede mögliche Lage einer Einheit und liefert die beste mit Begründung */
  V.bestSlot = (st, it, days, others, opt = {}) => {
    const pref = (st.profile.avail || {}).prefer || [],
      indoor = ((st.profile.avail || {}).places || []).includes('indoor'),
      nowA = abs(D.today(), V.now().getHours() * 60 + V.now().getMinutes()),
      L = V.perf(st.profile).L,
      act = others.filter(s => s.status !== 'skipped' && s.id !== it.id);
    let best = null;
    const all = [];
    for (const d of days) {
      const info = V.day(st, d),
        same = act.filter(s => s.date === d),
        used = sum(same, s => s.dur);
      if (info.cap <= 0 || same.length >= 2 || same.some(s => s.arch === 'race')) continue;
      const ride = it.sport === 'bike' || it.sport === 'brick',
        K = opt.nokit ? null : V.kit(st, d), // Ausrüstung an diesem Tag, null ohne Angaben
        L2 = V.daylight(d),
        full = K && ride && !K.out ? Math.max(it.min, Math.min(it.dur, V.INDOOR)) : it.dur; // auf der Rolle ist nach zwei Stunden Schluss
      if (same.length && (info.ill || info.back)) continue; // im Wiedereinstieg und in der Woche danach höchstens eine Einheit am Tag
      if (info.fresh && (it.int === 'hard' || it.long)) continue; // die ersten drei Tage nach dem Wiedereinstieg ohne Intensives und Langes
      if (info.ill && (it.int !== 'easy' || it.long || (it.sport === 'strength' && info.ill.step < 3))) continue;
      if (it.int === 'hard' && (info.endsNight || same.some(s => s.long || s.int === 'hard'))) continue; // nie intensiv nach dem Nachtdienst oder neben langer/intensiver Einheit
      if (it.long && same.some(s => s.int === 'hard')) continue;
      const on = new Set(act.map(s => s.date));
      let streak = 1;
      for (let x = D.add(d, -1); on.has(x) && streak < 9; x = D.add(x, -1)) streak++;
      for (let x = D.add(d, 1); on.has(x) && streak < 9; x = D.add(x, 1)) streak++;
      const near = act.filter(s => Math.abs(D.diff(d, s.date)) === 1),
        wkS = new Set(act.filter(s => D.mon(s.date) === D.mon(d)).map(s => s.date)),
        offDays = D.range(D.mon(d), 7).filter(x => V.day(st, x).cap <= 0).length,
        /* Zwei lange Einheiten derselben Sportart brauchen Abstand, auch über den Wochenwechsel */
        tight = it.long ? sum(act, x => (x.long && x.sport === it.sport ? [0, 30, 30, 15][Math.abs(D.diff(d, x.date))] || 0 : 0)) : 0;
      for (const w of V.openWindows(st, d, act)) {
        if (w.kind === 'duty' && w.kinds.length && !w.kinds.includes(it.sport)) continue;
        const lim = Math.min(info.cap - used, w.kind === 'duty' ? w.max : 999, w.e - w.s);
        for (const k of it.min >= full ? [1] : [1, 0.85, 0.7, 0.55, 0.4]) {
          const dur = Math.max(it.min, round(full * k, 5));
          if (dur > lim) continue;
          const cand = new Set([q15(w.s)]);
          for (const x of pref) cand.add(abs(d, ANCH[x]));
          if (!pref.length) {
            cand.add(abs(d, 990));
            cand.add(abs(d, 540));
          }
          if (info.startsNight || info.late) cand.add(Math.max(q15(w.s), q15(w.s + 30)));
          if (opt.keep && opt.keep.date === d) cand.add(abs(d, hm(opt.keep.start)));
          if (K && ride && K.out) for (const x of [L2.rise - 15, L2.set - dur]) cand.add(q15(abs(d, x))); // früheste und späteste Fahrt bei Tageslicht
          for (const s of cand) {
            if (s < w.s || s + dur > w.e || (!opt.anytime && d === D.today() && s < nowA + 20)) continue;
            const m = s - abs(d, 0);
            if (it.sport === 'swim' && (m < 390 || m + dur > 1290)) continue;
            const at = K && V.where(K, it.sport, it.int, m, dur, w, L2);
            if (K && (!at || (it.dev && !K[it.dev]))) continue; // Gerät, Licht oder Wasser fehlt
            let sc = 100 - tight;
            const why = [],
              hard = it.int === 'hard';
            const cut = 1 - dur / full;
            sc -= cut * (it.key ? 70 : 55);
            if (cut > 0.05) why.push(`auf ${dur} min gekürzt, mehr gibt der Tag nicht her`);
            else if (full < it.dur) why.push('drinnen höchstens zwei Stunden am Stück');
            if (at && at.dim) why.push(`${V.LOC[at.loc][0]}, weil es dann dunkel ist`);
            if (at && it.long && at.loc !== 'out' && ride) sc -= 6; // lange Fahrten lieber draußen
            if (pref.length) sc += pref.some(x => m >= PREF[x][0] && m < PREF[x][1]) ? 9 : -4;
            if (info.endsNight) {
              sc -= hard ? 70 : it.int === 'mod' ? 19 : 5;
              if (!hard) why.push('nach dem Nachtdienst nur lockere Belastung');
            }
            if (info.startsNight) {
              sc -= hard ? 14 : 3;
              const gap = info.startsNight.sp.s - (s + dur);
              if (gap < 210) sc -= 14;
              else why.push('mit Abstand zum Nachtdienst');
            }
            if (info.early && hard) sc -= 5;
            if (info.late && m < 780) why.push('vor dem Spätdienst');
            const nh = near.filter(x => x.int === 'hard' || x.arch === 'race');
            if (hard) {
              sc -= nh.length * 32;
              if (!nh.length) why.push('Abstand zu anderen intensiven Einheiten');
            }
            if (s - w.s < 30 && w.e - s - dur > 60) sc -= 3;
            if (same.length) {
              sc -= same.some(x => x.long) || it.long ? 26 : 17;
              if (hard && same.some(x => x.int === 'hard')) sc -= 60;
              if ((hard && same.some(x => x.long)) || (it.long && same.some(x => x.int === 'hard'))) sc -= 34;
              if (same.some(x => x.sport === it.sport)) sc -= 50;
              if (it.sport === 'mobility' || same.some(x => x.sport === 'mobility')) sc += 11;
              if (it.sport === 'swim' || same.some(x => x.sport === 'swim')) sc += 5;
            }
            /* Beinkraft als Ersatz: nicht am Tag eines langen oder intensiven Laufs, nicht am Vortag und nicht direkt neben anderer Beinkraft */
            if (
              it.sub &&
              it.grp === 'lower' &&
              [...same, ...near].some(x =>
                x.sport === 'run' ? x.date >= d && (x.long || x.int === 'hard') : x.sport === 'strength' && ['full', 'lower'].includes(x.grp),
              )
            )
              sc -= 60;
            if (it.sub && it.sport === 'run' && near.some(x => x.sport === 'run')) sc -= 30; // Zusatzlauf möglichst mit einem lauffreien Tag Abstand
            for (const x of near) {
              if (x.sport === it.sport)
                sc -=
                  it.sport === 'run'
                    ? L
                      ? 11
                      : 26
                    : it.sport === 'strength'
                      ? x.grp && it.grp && (x.grp === it.grp || x.grp === 'full' || it.grp === 'full')
                        ? 40
                        : 3
                      : it.sport === 'bike'
                        ? 6
                        : 3;
              if ((it.grp === 'lower' || it.grp === 'full') && x.long && x.sport === 'run') sc -= 13;
              if ((x.grp === 'lower' || x.grp === 'full') && it.long && it.sport === 'run') sc -= 13;
              if (it.long && x.long) sc -= 9;
              if ((it.long && x.int === 'hard') || (hard && x.long)) sc -= 11;
            }
            if (it.long) {
              const free = w.e - w.s;
              sc += Math.min(14, (free - dur) / 25);
              if (m <= 660) sc += 7;
              if (info.free && !info.endsNight) {
                sc += 8;
                why.push('freier Tag mit genug Zeit');
              }
            }
            if (ride && (at ? at.dark : !indoor)) {
              if (m + dur > L2.set + 15 || m < L2.rise - 15) {
                sc -= it.long ? 26 : 15;
                why.push(`teils im Dunkeln (Sonnenuntergang ${V.mh(L2.set)}), Licht einplanen`);
              }
            }
            if (w.kind === 'duty') {
              sc += 14;
              why.push(`im ${w.name} möglich`);
            }
            if (w.oncall) {
              sc -= 18;
              why.push('Bereitschaft: jederzeit abbrechbar halten');
            }
            if (!wkS.has(d) && offDays === 0 && wkS.size >= 6) sc -= 60;
            if (!wkS.has(d) && offDays === 0 && wkS.size === 5 && it.prio >= 4) sc -= 18;
            if (!same.length && streak >= 6) sc -= 14 + 9 * (streak - 6);
            sc -= used / 12;
            if (opt.near) sc -= Math.abs(D.diff(opt.near, d)) * 5;
            if (opt.keep && opt.keep.date === d && s === abs(d, hm(opt.keep.start))) sc += 8; // Ersatz möglichst zur gewohnten Zeit
            if (opt.avoid && opt.avoid.includes(d)) sc -= 200;
            const r = { date: d, start: V.mh(s), dur, score: Math.round(sc), why: [...new Set(why)].slice(0, 3) };
            if (opt.all) all.push(r);
            if (!best || sc > best.raw) best = { ...r, raw: sc };
          }
        }
      }
    }
    if (opt.all) {
      const by = {};
      for (const r of all) if (!by[r.date] || r.score > by[r.date].score) by[r.date] = r;
      return Object.values(by).sort(V.by(r => -r.score));
    }
    return best;
  };
  V.toItem = s => {
    const T = V.arch(s.arch);
    return {
      id: s.id,
      arch: s.arch,
      dur: s.dur,
      min: Math.min(s.dur, T.min),
      prio: s.prio || 3,
      key: s.key,
      int: s.int || T.int,
      sport: s.sport || T.sport,
      grp: T.grp,
      long: !!T.long,
      ...(s.dev ? { dev: s.dev } : {}),
      ...(s.sub ? { sub: true } : {}),
    };
  };
  const mk = (it, b, src = 'auto') => {
    const T = V.arch(it.arch);
    return {
      id: V.uid('s'),
      date: b.date,
      start: b.start,
      dur: b.dur,
      sport: T.sport,
      arch: it.arch,
      title: T.t,
      int: it.int,
      rpe: T.rpe,
      key: !!it.key,
      prio: it.prio,
      grp: T.grp,
      long: !!T.long,
      deload: !!it.deload,
      phase: it.phase,
      status: 'planned',
      src,
      why: b.why,
    };
  };
  V.newSession = (arch, date, start, dur, src = 'user', x = {}) => {
    const T = V.arch(arch);
    return { ...mk({ arch, int: T.int, prio: 3 }, { date, start, dur, why: [] }, src), ...x };
  };

  const EASY = { run: 'run_easy', bike: 'bike_easy', swim: 'swim_tech', other: 'cardio' };
  const place = (st, items, days, fixed, opt) => {
    const out = [],
      dropped = [],
      fresh = days.some(d => V.day(st, d).fresh);
    /* Findet eine intensive Einheit keinen erholten Tag, wird daraus eine lockere. Direkt nach einer Krankheit gilt das auch für lange. */
    const easier = it => {
      const e = (it.int === 'hard' || (fresh && it.long)) && EASY[it.sport];
      if (!e) return false;
      const T = V.arch(e),
        n = { ...it, arch: e, int: T.int, grp: T.grp, long: false, key: false, prio: 3, min: T.min, dur: clamp(it.dur, T.min, Math.min(T.max, 50)) },
        b = V.bestSlot(st, n, days, [...fixed, ...out], opt);
      if (!b || b.score < 45) return false;
      out.push({
        ...mk(n, b),
        _it: n,
        _sc: b.score,
        _alt: [
          `statt ${V.arch(it.arch).t}, ${fresh ? 'nach der Krankheit vorerst nur locker' : 'für intensives Training fehlt diese Woche ein erholter Tag'}`,
        ],
      });
      return true;
    };
    /* Rad und Schwimmen: Ginge es mit passender Ausrüstung, fehlt nur ein Gerät, Tageslicht oder ein Bad */
    const gone = [],
      lacks = (it, ok) => {
        if (!st.profile.equip || !['bike', 'brick', 'swim'].includes(it.sport) || !days.length) return false;
        const b = V.bestSlot(st, it, days, [...fixed, ...out], { ...opt, nokit: true });
        return !!b && b.score > ok;
      };
    for (const it of items.slice().sort((a, b) => a.prio - b.prio || b.dur - a.dur)) {
      const b = V.bestSlot(st, it, days, [...fixed, ...out], opt),
        ok = it.key ? 12 : 34;
      if (b && b.score > ok) out.push({ ...mk(it, b), _it: it, _sc: b.score });
      else if (lacks(it, ok)) gone.push(it);
      else if (!easier(it))
        dropped.push({
          ...it,
          title: V.arch(it.arch).t,
          why: !b
            ? 'kein passendes freies Fenster'
            : b.score < 0
              ? 'nur direkt nach einer Nachtschicht oder neben anderen intensiven Einheiten möglich'
              : 'Erholung geht vor, der Tag wäre überladen',
        });
    }
    /* Ersatz erst, wenn alles andere liegt. Er bekommt die übrigen Fenster und richtet sich nach dem, was die Woche schon enthält. */
    for (const it of gone.sort(V.hotFirst)) {
      const T = V.arch(it.arch),
        c = V.kitCause(st, it.sport, days[0], null, it.dur),
        q = V.standIn(st, it, [...fixed, ...out], days, opt);
      if (q) out.push({ ...mk(q.it, q.b), ...q.x, _it: q.it, _sc: q.b.score, _alt: [`Ersatz für „${T.t}“: ${c.text}`, q.why] });
      else dropped.push({ ...it, title: T.t, why: c.text });
    }
    for (let r = 0; r < 2; r++)
      for (let i = 0; i < out.length; i++) {
        const s = out[i],
          b = V.bestSlot(st, s._it, days, [...fixed, ...out.filter(x => x !== s)], opt);
        if (b && b.score > s._sc + 2) out[i] = { ...s, date: b.date, start: b.start, dur: b.dur, why: b.why, _sc: b.score };
      }
    return { out: out.map(({ _it, _sc, _alt, ...s }) => (_alt ? { ...s, why: [..._alt, ...s.why].slice(0, 3) } : s)), dropped };
  };
  /** Plant ganze Wochen. Erledigte, eigene und feste Einheiten bleiben unverändert. */
  V.generate = (st, from = D.today(), weeks = 4, opt = {}) => {
    const keep = (st.plan.sessions || []).filter(s => s.date < from || s.status !== 'planned' || s.src === 'user' || s.arch === 'race'),
      res = [],
      dropped = [];
    for (const e of st.events || [])
      if (!e.done && e.date >= from && e.date <= D.add(D.mon(from), weeks * 7 - 1) && !keep.some(s => s.ev === e.id)) res.push(V.raceSession(e, st));
    for (let i = 0; i < weeks; i++) {
      const mon = D.add(D.mon(from), i * 7),
        base = V.weekInfo(st, mon);
      if (!base) continue;
      let wk = base,
        days = D.range(mon, 7).filter(d => d >= from);
      const info = days.map(d => V.day(st, d));
      if (info.some(x => x.ill)) {
        res.push(...V.rampPlan(st, days, [...keep, ...res]));
        days = days.filter((d, k) => !info[k].ill);
        if (!days.length) continue;
      }
      if (info.some(x => x.back)) wk = { ...wk, hours: Math.max(1, round(wk.hours * 0.7, 0.25)), deload: true };
      const inWk = [...keep, ...res].filter(s => D.mon(s.date) === mon && s.status !== 'skipped');
      let items = V.blueprint(st, wk);
      for (const s of inWk) {
        const a = s.sub ? s.sub.arch : s.arch, // eine Ersatzeinheit steht für das Original
          k = items.findIndex(x => x.arch === a),
          k2 = k >= 0 ? k : items.findIndex(x => x.sport === s.sport && s.status === 'done');
        if (k2 >= 0) items.splice(k2, 1);
      }
      if (days.length < 6)
        items = items
          .sort((a, b) => a.prio - b.prio)
          .slice(0, Math.max(1, Math.round((items.length * days.length) / 7) + (inWk.length && !info.some(x => x.ill) ? 1 : 0)));
      const race = inWk.find(s => s.arch === 'race');
      let dd = days;
      if (race) {
        const e = st.events.find(x => x.id === race.ev),
          cut = e && e.prio === 'A' ? 2 : e && e.prio === 'B' ? 2 : 1;
        dd = days.filter(d => D.diff(d, race.date) >= cut || D.diff(race.date, d) >= (e && e.prio === 'C' ? 1 : 3));
        items = items
          .filter(x => !(x.long && e.prio !== 'C'))
          .map(x => (D.diff(mon, race.date) >= 0 && e.prio !== 'C' && x.dur > 60 ? { ...x, dur: Math.max(x.min, 60) } : x));
      }
      const r = place(st, items, dd, [...keep, ...res], opt);
      res.push(...r.out);
      dropped.push(...r.dropped.map(x => ({ ...x, mon })));
    }
    return { sessions: [...keep, ...res].sort(V.by(s => s.date + s.start)), added: res, dropped };
  };
  V.raceSession = (e, st) => {
    const s = V.newSession('race', e.date, e.start || '09:00', Math.round((e.goal || V.predict(st, e).mid || 5400) / 60), 'auto', {
      title: e.name,
      ev: e.id,
      key: true,
      prio: 0,
    });
    return s;
  };

  /* ---------- Umplanung: liefert Vorschläge, ändert nichts selbst ---------- */
  V.replan = (st, from = D.today(), days = 14) => {
    const to = D.add(from, days - 1),
      list = st.plan.sessions.filter(s => s.status === 'planned' && s.date >= from && s.date <= to && s.arch !== 'race'),
      bad = list
        .map(s => ({ s, c: V.conflict(st, s) }))
        .filter(x => x.c)
        .sort((a, b) => (b.s.key ? 1 : 0) - (a.s.key ? 1 : 0) || (a.s.prio || 3) - (b.s.prio || 3));
    let work = st.plan.sessions.slice();
    const out = [];
    for (const { s, c } of bad.filter(x => !x.c.kit)) {
      const rest = work.filter(x => x.id !== s.id),
        mon = D.mon(s.date),
        dd = D.range(mon, 7).filter(d => d >= from),
        it = V.toItem(s),
        b = V.bestSlot(st, it, dd, rest, { near: s.date });
      if (b && b.score > (s.key ? 15 : 38)) {
        const n = { ...s, date: b.date, start: b.start, dur: b.dur, why: b.why };
        work = [...rest, n];
        out.push({
          a: 'move',
          id: s.id,
          title: s.title,
          from: { date: s.date, start: s.start, dur: s.dur },
          date: b.date,
          start: b.start,
          dur: b.dur,
          reason: `Die Einheit ${c.text}.`,
          why: b.why,
        });
      } else if (s.int === 'hard' && EASY[s.sport] && !c.hard && V.day(st, s.date).endsNight) {
        const T = V.arch(EASY[s.sport]),
          dur = clamp(s.dur, T.min, 45);
        work = [...rest, { ...s, arch: EASY[s.sport], int: T.int, dur }];
        out.push({
          a: 'swap',
          id: s.id,
          title: s.title,
          arch: EASY[s.sport],
          from: { date: s.date, start: s.start, dur: s.dur },
          dur,
          reason: `Die Einheit ${c.text}.`,
          why: ['Locker bewegen ist nach dem Ausschlafen in Ordnung, Intensives bringt nichts'],
        });
      } else {
        work = rest;
        out.push({
          a: 'drop',
          id: s.id,
          title: s.title,
          from: { date: s.date, start: s.start, dur: s.dur },
          reason: `Die Einheit ${c.text}.`,
          why: [
            s.key
              ? 'Kein vertretbarer Ersatztermin in dieser Woche, nächste Woche normal weitermachen'
              : 'Als Ergänzungseinheit verzichtbar, Erholung geht vor',
          ],
        });
      }
    }
    const kit = bad.filter(x => x.c.kit); // fehlt ein Gerät oder Tageslicht, gibt es Ersatz (engine-kit.js)
    return kit.length ? [...out, ...V.kitRepair(st, kit, from, work)] : out;
  };
  /** Ausgefallene Einheiten: nur Schlüsseleinheiten werden nachgeholt, und nur wenn es die Belastung zulässt */
  V.missed = (st, today = D.today()) =>
    st.plan.sessions
      .filter(s => s.status === 'planned' && s.date < today && s.date >= D.add(today, -5) && s.arch !== 'race' && !V.sickOn(st, s.date))
      .map(s => {
        if (s.key) {
          const b = V.bestSlot(
            st,
            V.toItem(s),
            D.range(today, 3),
            st.plan.sessions.filter(x => x.id !== s.id),
          );
          if (b && b.score > 55)
            return {
              a: 'move',
              id: s.id,
              title: s.title,
              from: { date: s.date, start: s.start, dur: s.dur },
              date: b.date,
              start: b.start,
              dur: b.dur,
              reason: 'Schlüsseleinheit ist ausgefallen.',
              why: ['Nachholen passt, ohne zwei harte Tage aneinanderzureihen', ...b.why].slice(0, 3),
            };
        }
        return {
          a: 'drop',
          id: s.id,
          title: s.title,
          from: { date: s.date, start: s.start, dur: s.dur },
          reason: s.key ? 'Schlüsseleinheit ist ausgefallen.' : 'Ergänzungseinheit ist ausgefallen.',
          why: [
            s.key
              ? 'In den nächsten Tagen steht bereits genug an, nicht zusätzlich draufpacken'
              : 'Einfach auslassen, eine verpasste lockere Einheit kostet keine Form',
          ],
        };
      });
  /** Einheiten eines Tages auf eine Zeitvorgabe bringen */
  V.fitTime = (st, date, minutes) => {
    const S = st.plan.sessions.filter(s => s.date === date && s.status === 'planned').sort((a, b) => (a.prio || 3) - (b.prio || 3));
    let left = minutes;
    const out = [];
    for (const s of S) {
      const T = V.arch(s.arch),
        f = { date: s.date, start: s.start, dur: s.dur };
      if (s.dur <= left) {
        left -= s.dur;
        continue;
      }
      if (left >= T.min) {
        out.push({
          a: 'update',
          id: s.id,
          title: s.title,
          from: f,
          dur: left,
          reason: `Du hast an dem Tag ${minutes} min.`,
          why: ['Kürzen erhält den Trainingsreiz besser als Ausfallen'],
        });
        left = 0;
        continue;
      }
      const b = V.bestSlot(
        st,
        V.toItem(s),
        D.range(D.mon(date), 7).filter(d => d >= D.today() && d !== date),
        st.plan.sessions.filter(x => x.id !== s.id),
        { near: date },
      );
      if (b && b.score > (s.key ? 20 : 45))
        out.push({
          a: 'move',
          id: s.id,
          title: s.title,
          from: f,
          date: b.date,
          start: b.start,
          dur: b.dur,
          reason: `${s.title} braucht mindestens ${T.min} min.`,
          why: b.why,
        });
      else if (left >= 10 && s.sport !== 'mobility')
        out.push({
          a: 'swap',
          id: s.id,
          title: s.title,
          from: f,
          arch: left >= 25 ? (s.sport === 'run' ? 'run_easy' : 'str_core') : 'mob',
          dur: Math.min(left, left >= 25 ? 40 : 15),
          reason: `Für „${s.title}“ reicht die Zeit nicht.`,
          why: ['Kurze Ersatzeinheit hält die Routine'],
        });
      else
        out.push({
          a: 'drop',
          id: s.id,
          title: s.title,
          from: f,
          reason: `Für „${s.title}“ reicht die Zeit nicht.`,
          why: ['Kein passender Ersatztermin'],
        });
      left = Math.max(0, left - 20);
    }
    return out;
  };

  /* ---------- Wettkampfprognose ---------- */
  V.predict = (st, e) => {
    const T = V.EVENTS[e.type] || {},
      p = st.profile,
      q = V.perf(p),
      riegel = (km, f = 1) => q.thr * 1.0 * (km * (km / (3600 / q.thr)) ** 0.06) * f;
    if (T.legs) {
      const [s, b, r] = T.legs,
        IF = { full: 0.7, half: 0.78, oly: 0.88, sprint: 0.92 }[T.cat],
        sw = s * 10 * (q.css + { full: 12, half: 9, oly: 5, sprint: 3 }[T.cat]),
        bk = (b / (V.bikeSpeed(p, q.ftp * IF) * 0.95)) * 3600,
        rn = riegel(r, { full: 1.16, half: 1.09, oly: 1.05, sprint: 1.04 }[T.cat]),
        tr = { full: 780, half: 480, oly: 270, sprint: 210 }[T.cat],
        mid = sw + bk + rn + tr;
      return {
        mid,
        lo: mid * 0.96,
        hi: mid * 1.06,
        legs: [
          ['Schwimmen', sw, F.sec(sw / s / 10) + ' /100 m'],
          ['Wechsel', tr, ''],
          ['Rad', bk, F.n(b / (bk / 3600), 1) + ' km/h'],
          ['Laufen', rn, F.sec(rn / r) + ' /km'],
        ],
        est: q.est.swim || q.est.bike || q.est.run,
      };
    }
    if (T.km) {
      const mid = riegel(T.km);
      return { mid, lo: mid * 0.98, hi: mid * 1.05, legs: [['Laufen', mid, F.sec(mid / T.km) + ' /km']], est: q.est.run };
    }
    if (e.type === 'hyrox') {
      const mid = 8 * q.thr * 1.12 + [2700, 2280, 1860][q.L] + 420;
      return {
        mid,
        lo: mid * 0.94,
        hi: mid * 1.08,
        legs: [
          ['Laufen 8 × 1 km', 8 * q.thr * 1.12, F.sec(q.thr * 1.12) + ' /km'],
          ['Stationen und Wechsel', [2700, 2280, 1860][q.L] + 420, ''],
        ],
        est: true,
      };
    }
    return { mid: null, legs: [] };
  };
  /** Phasen eines Wettkampfs für Zeitstrahl und Texte */
  V.phasesOf = (st, e) => {
    const T = V.EVENTS[e.type] || V.EVENTS.custom,
      r = D.mon(e.date),
      tS = D.add(r, -7 * (T.t - 1)),
      sS = D.add(tS, -7 * T.s),
      bS = D.add(sS, -7 * T.b);
    return [
      ['base', null, D.add(bS, -1)],
      ['build', bS, D.add(sS, -1)],
      ['spec', sS, D.add(tS, -1)],
      ['taper', tS, D.add(e.date, -1)],
      ['race', e.date, e.date],
      ['recover', D.add(e.date, 1), D.add(e.date, T.r * 7)],
    ];
  };
  V.phaseNow = (st, d = D.today()) => {
    const w = V.weekInfo(st, d);
    return w ? w.phase : 'general';
  };
})();
