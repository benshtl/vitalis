/* VITALIS – Krankheitspause: Verlauf, Folgen für den Trainingsplan und Tipps.
   VITALIS stellt keine Diagnose. Die Pausen sind vorsichtig angesetzte Richtwerte auf Grundlage der Quellen am Ende dieser Datei:
   mindestens zwei bis drei beschwerdefreie Tage, nach Grippe mindestens 14 Tage Pause, danach behutsamer Aufbau über ein bis zwei Wochen.
   Die drei Stufen des Wiedereinstiegs (25, 40, 60 Minuten) und die Werte für Magen-Darm sind eigene Festlegungen. */
(() => {
  const { D } = V;
  /* typ: übliche Tage mit Beschwerden, nur für die Vorschau. free: beschwerdefreie Tage vor dem Einstieg.
     min: Mindestpause ab Krankheitsbeginn. ramp: Tage Wiedereinstieg. */
  V.ILL = {
    cold: {
      name: 'Erkältung',
      sub: 'Schnupfen, Halsschmerzen, leichter Husten',
      icon: 'thermo',
      typ: 7,
      free: 2,
      min: 0,
      ramp: 6,
      help: [
        'Ruh dich aus. Eine Erkältung klingt meist in ein bis zwei Wochen von allein ab.',
        'Nase zu: Abschwellendes Nasenspray hilft kurzfristig, aber höchstens eine Woche am Stück.',
        'Hals-, Kopf- oder Gliederschmerzen: Ibuprofen oder Paracetamol können lindern, nach Packungsbeilage.',
        'Husten: Präparate mit Efeu oder Thymian kannst du ausprobieren. Gut belegt ist ihre Wirkung nicht.',
        'Trink, so viel dir guttut. Warmer Tee ist für viele angenehm.',
      ],
      avoid: [
        'Die Erkältung beim Training ausschwitzen. Schon leichte Beschwerden sind ein Grund zu pausieren.',
        'Schmerzmittel nehmen, um trainieren zu können.',
        'Antibiotika auf eigene Faust. Gegen Erkältungsviren wirken sie nicht.',
        'Auf Vitamin C setzen. Ist die Erkältung schon da, zeigt es keinen Effekt.',
      ],
      doc: [
        'Hohes Fieber oder Beschwerden, die stark sind oder zunehmen',
        'Schmerzen in der Brust, Luftnot oder Probleme beim Atmen',
        'Starke Ohrenschmerzen mit Fieber oder anhaltend starke Halsschmerzen mit eitrigen Mandeln',
      ],
      food: ['nudelsuppe', 'dal', 'porridge'],
      src: ['herz', 'swiss', 'saar', 'erk', 'lind'],
    },
    cough: {
      name: 'Starker Husten',
      sub: 'Tief sitzend, zum Beispiel Bronchitis',
      icon: 'lungs',
      typ: 14,
      free: 3,
      min: 7,
      ramp: 8,
      help: [
        'Hab Geduld. Husten dauert bei Erwachsenen im Schnitt 18 Tage, manchmal mehrere Wochen.',
        'Meide trockene Luft und Rauch und halte den Rachen durch Trinken feucht.',
        'Präparate mit Efeu oder Thymian kannst du ausprobieren. Gut belegt ist ihre Wirkung nicht.',
        'Raubt dir trockener Reizhusten den Schlaf, kann ein Hustenstiller für die Nacht helfen, höchstens zwei Wochen lang. Bei Husten mit Schleim ist er nicht sinnvoll.',
      ],
      avoid: [
        'Trainieren, solange der Husten noch da ist.',
        'Rauch und kalte, trockene Luft.',
        'Antibiotika auf eigene Faust. Meist stecken Viren dahinter, dagegen wirken sie nicht.',
      ],
      doc: [
        'Blut im Schleim',
        'Atemnot oder pfeifende Geräusche beim Atmen',
        'Anhaltend hohes Fieber, Brustschmerzen oder Herzrasen',
        'Husten, der länger als acht Wochen dauert',
      ],
      food: ['nudelsuppe', 'dal', 'porridge'],
      src: ['herz', 'saar', 'hust', 'bron', 'brbe'],
    },
    flu: {
      name: 'Grippe, Corona oder Fieber',
      sub: 'Fieber, Gliederschmerzen, starkes Krankheitsgefühl',
      icon: 'virus',
      typ: 7,
      free: 3,
      min: 14,
      ramp: 12,
      help: [
        'Schon dich, bis die Beschwerden vorbei sind. Das Schlimmste ist meist nach etwa einer Woche überstanden.',
        'Trink mehr als sonst. Faustregel: etwa ein Liter zusätzlich je Grad Temperaturanstieg.',
        'Miss mindestens zweimal am Tag die Temperatur.',
        'Paracetamol oder Ibuprofen lindern Schmerzen und senken Fieber, nach Packungsbeilage. Schneller gesund wirst du davon nicht.',
        'Iss, was geht. Suppe liefert Flüssigkeit, Salz und Energie.',
      ],
      avoid: [
        'Fieber senken und dann trainieren. Mit Fieber oder Gliederschmerzen ist Sport tabu.',
        'Zu früh zurück. Nach einer Grippe sind mindestens 14 Tage Sportpause empfohlen.',
        'Antibiotika auf eigene Faust. Gegen Grippeviren wirken sie nicht.',
      ],
      doc: [
        'Atemnot, Brustschmerzen oder Herzrasen',
        'Anhaltend hohes Fieber',
        'Es wird nach einigen Tagen schlimmer statt besser',
        'Vorerkrankung, Schwangerschaft oder Alter ab 60: lieber früh nachfragen',
      ],
      food: ['nudelsuppe', 'porridge', 'dal'],
      src: ['herz', 'swiss', 'saar', 'grip', 'hust'],
    },
    gut: {
      name: 'Magen-Darm',
      sub: 'Übelkeit, Erbrechen, Durchfall',
      icon: 'drop',
      typ: 3,
      free: 2,
      min: 0,
      ramp: 4,
      help: [
        'Trinken ist das Wichtigste, am besten in kleinen Schlucken. Gesüßter Tee mit Salzgebäck ersetzt Flüssigkeit und Salze.',
        'Bei starkem Durchfall hilft eine Elektrolytlösung aus der Apotheke.',
        'Magst du wieder essen, fang mit Schonkost an: Reis, Banane oder Zwieback.',
        'Meist ist es nach wenigen Tagen vorbei.',
      ],
      avoid: [
        'Kaffee, Fruchtsaft, Softdrinks, Alkohol und Fettiges. Sie können den Darm zusätzlich reizen.',
        'Mittel gegen Durchfall, wenn du Fieber oder Blut im Stuhl hast.',
      ],
      doc: [
        'Schwindel oder Kreislaufprobleme, dann dringend',
        'Keine Besserung nach 48 Stunden',
        'Hohes Fieber, starke Schmerzen, Blut oder Schleim im Stuhl',
        'Zeichen von Flüssigkeitsmangel: starker Durst, dunkler Urin, Verwirrtheit',
      ],
      food: [],
      src: ['durch', 'noro', 'apo', 'herz'],
    },
  };
  V.ILL_SRC = {
    herz: ['Deutsche Herzstiftung, Prof. Scharhag: Sport nach Erkältung und Grippe', 'https://idw-online.de/de/attachmentdata97982'],
    swiss: [
      'Swiss Olympic: Stufenweise Rückkehr zum Sport, 2025',
      'https://www.swissolympic.ch/dam/jcr:30ff51bc-0d24-4f8d-852f-86646fa87490/SO_Return%20to%20sport%20nach%20Infektionen%20der%20Atemwege_DE_131125.pdf',
    ],
    saar: [
      'Universität des Saarlandes: Return to Sport nach Infektionen',
      'https://www.uni-saarland.de/fakultaet-hw/infektionen-leistungssport/return-to-sport.html',
    ],
    erk: ['gesundheitsinformation.de: Erkältung', 'https://www.gesundheitsinformation.de/erkaeltung.html'],
    lind: [
      'gesundheitsinformation.de: Schnupfen, Husten und Halsschmerzen lindern',
      'https://www.gesundheitsinformation.de/schnupfen-husten-und-halsschmerzen-lindern.html',
    ],
    hust: ['gesundheitsinformation.de: Husten', 'https://www.gesundheitsinformation.de/husten.html'],
    bron: ['gesundheitsinformation.de: Akute Bronchitis', 'https://www.gesundheitsinformation.de/akute-bronchitis.html'],
    brbe: [
      'gesundheitsinformation.de: Behandlung bei akuter Bronchitis',
      'https://www.gesundheitsinformation.de/behandlung-bei-akuter-bronchitis.html',
    ],
    grip: ['gesundheitsinformation.de: Grippe', 'https://www.gesundheitsinformation.de/grippe.html'],
    durch: ['gesundheitsinformation.de: Durchfall', 'https://www.gesundheitsinformation.de/durchfall.html'],
    noro: ['infektionsschutz.de: Noroviren', 'https://www.infektionsschutz.de/infektionen/erregersteckbriefe/noroviren/'],
    apo: [
      'apotheken.de: Was tun bei Magen-Darm-Grippe?',
      'https://apotheken.de/gesundheit/gesund-leben/impfungen-or-aerztliche-vorsorge/14006-was-tun-bei-magen-darm-grippe',
    ],
  };

  /* ---------- Verlauf ---------- */
  V.RAMP = [25, 40, 60]; // höchstens so viele Minuten je Einheit in Stufe 1, 2, 3, alles locker
  const later = (a, b) => (a > b ? a : b),
    sooner = (a, b) => (a < b ? a : b);
  /* k: { id, art, since, free: erster beschwerdefreier Tag, end: vorzeitig beendet, plan: Einstieg, für den der Trainingsplan zuletzt gebaut wurde,
          till: so weit war vor der Krankheit geplant }
     Ergebnis: Phase und Eckdaten. Ohne „beschwerdefrei“ ist alles ab free eine Schätzung, die mit jedem kranken Tag weiterwandert. */
  const course = (k, t) => {
    const T = V.ILL[k.art],
      open = !k.free,
      free = k.free || later(D.add(t, 1), D.add(k.since, T.typ));
    let start = later(D.add(free, T.free), D.add(k.since, T.min)),
      end = D.add(start, T.ramp);
    if (k.end) {
      start = sooner(k.end, start);
      end = sooner(k.end, end);
    }
    return {
      open,
      free,
      start,
      end,
      day: D.diff(k.since, t) + 1,
      phase: k.end && k.end <= t ? 'done' : open ? 'sick' : t < start ? 'wait' : t < end ? 'ramp' : 'done',
    };
  };
  const list = V.memo((ill, t) =>
    (ill || [])
      .filter(k => k && V.ILL[k.art] && D.valid(k.since))
      .map(k => ({ ...k, c: course(k, t) }))
      .sort(V.by(k => k.since, -1)),
  );
  /** Alle Einträge mit berechnetem Verlauf, neueste zuerst */
  V.illness = (st, t = D.today()) => list(st.ill, t);
  /** Laufende Krankheit einschließlich Wiedereinstieg, sonst null */
  V.illNow = (st, t = D.today()) => V.illness(st, t).find(k => k.c.phase !== 'done') || null;
  const RANK = { sick: 0, wait: 1, ramp: 2, back: 3 };
  /** Was gilt am Tag d? sick krank, wait beschwerdefrei abwarten, ramp Wiedereinstieg mit Stufe, back Woche danach mit weniger Umfang, n Tage seit dem Ende */
  V.illOn = (st, d) => {
    let r = null;
    for (const k of V.illness(st)) {
      const c = k.c;
      if (d < k.since || d >= D.add(c.end, 7)) continue;
      const step = 1 + Math.min(2, Math.floor((D.diff(c.start, d) / Math.max(1, D.diff(c.start, c.end))) * 3)),
        x =
          d >= c.end
            ? { phase: 'back', n: D.diff(c.end, d) }
            : d >= c.start
              ? { phase: 'ramp', step, max: V.RAMP[step - 1] }
              : d >= c.free
                ? { phase: 'wait' }
                : { phase: 'sick' };
      if (!r || RANK[x.phase] < RANK[r.phase]) r = { id: k.id, art: k.art, est: c.open && d > D.today(), ...x };
    }
    return r;
  };
  /** Tag ohne Training wegen Krankheit, auch das Abwarten danach */
  V.sickOn = (st, d) => ['sick', 'wait'].includes((V.illOn(st, d) || {}).phase);
  /** Kurztext für einen Tag im Kalender */
  V.illDay = i =>
    !i
      ? ''
      : i.phase === 'ramp'
        ? `Wiedereinstieg, Stufe ${i.step} von 3`
        : i.phase === 'wait'
          ? 'Abwarten nach der Krankheit'
          : i.est
            ? 'Voraussichtlich noch krank'
            : 'Krank, Trainingspause';
  /* Datumsangaben enden oft schon mit Punkt */
  const dot = s => s.replace(/\.?$/, '.');
  /** Datum, das nicht mitten im Zeilenumbruch zerfällt */
  V.wdn = d => V.F.wdm(d).replace(/ /g, '\u00a0');
  V.dot = dot;
  /** Stand in einem Satz */
  V.illLine = (st, k, t = D.today()) => {
    const c = k.c,
      n = D.diff(t, c.start);
    if (c.phase === 'sick') return dot(`Lockerer Start voraussichtlich ab ${V.wdn(c.start)}`);
    if (c.phase === 'wait') return `${dot('Beschwerdefrei seit ' + V.wdn(c.free))} ${n === 1 ? 'Morgen' : `In ${n} Tagen`} geht es locker los.`;
    const i = V.illOn(st, t) || {};
    return dot(`Stufe ${i.step || 1} von 3: höchstens ${i.max || V.RAMP[0]} Minuten, ganz locker. Normales Training wieder ab ${V.wdn(c.end)}`);
  };
  /** Tagesempfehlung, solange die Krankheit läuft */
  V.illAdvice = (st, d) => {
    const i = V.day(st, d).ill;
    if (!i) return null;
    const c = V.illness(st).find(k => k.id === i.id).c,
      n = D.diff(d, c.start);
    if (i.phase === 'sick')
      return { t: 'Heute nur erholen', x: 'Du bist krank gemeldet. Training macht Pause, bis du wieder beschwerdefrei bist.', tone: 'low' };
    if (i.phase === 'wait')
      return {
        t: 'Noch nicht trainieren',
        x: `Bleib noch ${n === 1 ? 'heute' : `${n} Tage`} beschwerdefrei, dann geht es locker los. Spazieren ist in Ordnung.`,
        tone: 'low',
      };
    return st.plan.sessions.some(s => s.date === d && s.status === 'planned')
      ? {
          t: 'Locker wieder anfangen',
          x: `Stufe ${i.step} von 3: höchstens ${i.max} Minuten, ganz locker. Prüf vorher deinen Ruhepuls.`,
          tone: 'mid',
        }
      : { t: 'Heute Pausentag', x: 'Ein Tag dazwischen zeigt dir, wie dein Körper das Training verträgt.', tone: 'mid' };
  };

  /* ---------- Folgen für den Trainingsplan ---------- */
  /** Lockere, kurze Einheiten für den Wiedereinstieg: jeden zweiten Tag eine, dazwischen zeigt sich die Verträglichkeit */
  V.rampPlan = (st, days, others) => {
    const k = V.illness(st).find(x => days.some(d => d >= x.c.start && d < x.c.end));
    if (!k) return [];
    const sp = st.profile.sports || [],
      f = V.focus(st).id,
      has = (...x) => x.some(y => sp.includes(y)),
      soft = [...(has('bike', 'tri') ? ['bike_easy'] : []), ...(has('run', 'tri', 'hyrox', 'team') ? ['run_easy'] : [])],
      base = f === 'mobility' ? ['mob', 'cardio'] : soft.length ? soft : ['cardio'],
      TITLE = { bike_easy: 'Locker radeln', run_easy: 'Locker laufen', cardio: 'Locker bewegen', mob: 'Sanfte Mobility', str_full: 'Leichte Kraft' },
      out = [];
    for (let j = 0; j < D.diff(k.c.start, k.c.end); j += 2) {
      const a = D.add(k.c.start, j),
        both = [a, D.add(a, 1)].filter(d => d < k.c.end),
        C = both.filter(d => days.includes(d));
      if (!C.length || [...others, ...out].some(s => s.ramp && both.includes(s.date) && s.status !== 'skipped')) continue;
      const step = V.illOn(st, C[0]).step || 1;
      let arch =
        step === 3 && (['muscle', 'strength'].includes(f) || (f === 'fitness' && has('strength'))) ? 'str_full' : base[(j / 2) % base.length];
      /* Fehlt für die Einheit ein Gerät oder Tageslicht, folgt die nächste passende. Gehen geht immer. */
      const O = st.profile.equip ? [arch, ...base, 'cardio'].filter((x, i, a) => a.indexOf(x) === i) : [arch];
      let b = null,
        T = null;
      for (const x of O) {
        T = V.arch(x);
        b = V.bestSlot(
          st,
          { arch: x, dur: Math.min(V.RAMP[step - 1], T.max), min: 15, prio: 1, key: false, int: 'easy', sport: T.sport, grp: T.grp, long: false },
          C,
          [...others, ...out],
        );
        if (b) {
          arch = x;
          break;
        }
      }
      if (!b) continue;
      const q = V.illOn(st, b.date).step || step;
      out.push(
        V.newSession(arch, b.date, b.start, b.dur, 'auto', {
          title: TITLE[arch] || T.t,
          int: 'easy',
          rpe: 2,
          deload: true,
          ramp: q,
          why: [`Wiedereinstieg nach der Krankheit, Stufe ${q} von 3`, `höchstens ${V.RAMP[q - 1]} min und ganz locker`],
        }),
      );
    }
    return out;
  };
  /** Was sich am Trainingsplan ändert, wenn die Krankheitsliste so aussieht. Speichert nichts.
      out: Einheiten, die bis zum Einstieg wegfallen. ramp: lockere Einheiten danach. next: erste normale Einheit. */
  V.illPlan = (st, ill, t = D.today()) => {
    const n = { ...st, ill },
      k = V.illNow(n, t),
      old = V.illNow(st, t),
      was = st.plan.sessions,
      auto = s => s.status === 'planned' && s.src !== 'user' && s.arch !== 'race' && s.date >= t,
      had = was.some(auto) || !!(old && old.plan);
    let S = was.map(s => {
        const i = s.arch === 'race' ? null : V.day(n, s.date).ill,
          off = !!i && (i.phase !== 'ramp' || s.int !== 'easy' || s.dur > i.max);
        if (s.status === 'planned' && off && (s.date < t || s.src === 'user')) return { ...s, status: 'skipped', skipWhy: 'Krank', ill: i.id };
        if (s.status === 'skipped' && s.ill && !off) {
          const { ill: _, skipWhy, ...r } = s;
          return { ...r, status: 'planned' };
        }
        return s;
      }),
      dropped = st.plan.dropped;
    const far = was.filter(auto).reduce((a, s) => later(a, s.date), t);
    if (had) {
      /* Die Krankheit verlängert den Plan bis nach dem Einstieg. Fällt sie weg, gilt wieder der vorherige Zeitraum. */
      const to = k ? later(far, D.add(k.c.end, 13)) : old && old.till ? sooner(far, later(old.till, D.add(D.mon(t), 27))) : far,
        g = V.generate({ ...n, plan: { ...st.plan, sessions: S } }, t, V.clamp(Math.ceil((D.diff(D.mon(t), to) + 1) / 7), 1, 12)),
        neu = new Set(g.added);
      /* Feste Kennungen: Baut ein zweites Gerät denselben Plan, entsteht beim Abgleich nichts doppelt */
      S = g.sessions.map(s =>
        neu.has(s) && s.arch !== 'race' ? { ...s, id: 'i' + V.hash([k ? k.id : t, s.date, s.arch, s.start].join('|')).toString(36) } : s,
      );
      dropped = g.dropped;
    }
    const left = new Set(S.filter(s => s.status === 'planned').map(s => s.id)),
      stop = k ? k.c.start : t;
    return {
      k,
      had,
      ill: k && had ? ill.map(x => (x.id === k.id ? { ...x, plan: k.c.start, till: x.till || far } : x)) : ill,
      sessions: S,
      dropped,
      out: was.filter(s => s.status === 'planned' && s.date >= t && s.date < stop && s.arch !== 'race' && !left.has(s.id)),
      ramp: k ? S.filter(s => s.ramp && s.status === 'planned' && s.date >= t) : [],
      next: S.find(s => s.status === 'planned' && s.arch !== 'race' && !s.ramp && s.date >= (k ? k.c.end : t)) || null,
    };
  };
  /** Ruhepuls von heute deutlich über dem eigenen Mittel: Zahl der Schläge, sonst 0 */
  V.pulseUp = (st, d = D.today()) => {
    const r = st.rec[d],
      b = r && r.rhr != null && V.base(st, 'rhr', d),
      n = b ? Math.round(r.rhr - b.m) : 0;
    return n >= 10 ? n : 0;
  };
})();
