/* VITALIS – Ausrüstung: welche Geräte wann da sind, wo eine Einheit stattfinden kann und was sie ersetzt, wenn etwas fehlt.
   Ausdauergeräte stehen in profile.equip, Kraftgeräte weiter in perf.strength.gear.
   Ohne profile.equip hat noch niemand ausgewählt, dann plant VITALIS wie vorher: V.kit() liefert null.
   Hier wird nichts gespeichert. Änderungen am Plan sind Vorschläge, die in kit.js bestätigt werden. */
(() => {
  const { D, F, clamp, hm, abs, sum, round } = V;

  /* Ausdauergeräte. t: Name, s: was der Plan damit macht */
  V.KIT = {
    bike: { t: 'Rad für draußen', s: 'Ausfahrten bei Tageslicht' },
    trainer: { t: 'Rollentrainer', s: 'Radfahren zu jeder Uhrzeit' },
    ergo: { t: 'Ergometer', s: 'Auch Spinning oder im Studio' },
    pool: { t: 'Schwimmbad', s: 'Alle Schwimmeinheiten' },
    tread: { t: 'Laufband', s: 'Tempoläufe im Dunkeln' },
    cross: { t: 'Crosstrainer', s: 'Ersatz, wenn das Rad fehlt' },
    erg: { t: 'Rudergerät', s: 'Ersatz, auch SkiErg' }, // liegt bei den Kraftgeräten
  };
  /** Drinnen höchstens so lange am Stück, in Minuten */
  V.INDOOR = 120;
  V.GEAR_STD = ['barbell', 'dumbbell', 'bench', 'cable', 'machine', 'pullbar'];
  /** Kraftgeräte eines Profils. Ohne Angabe gilt eine übliche Studioausstattung */
  V.gearOf = p => ((p.perf || {}).strength || {}).gear || V.GEAR_STD;

  const has = (e, k, d) => e[k] === true || (typeof e[k] === 'string' && e[k] <= d),
    later = (e, k, d) => (typeof e[k] === 'string' && e[k] > d ? e[k] : null),
    inSeason = (s, d) => {
      if (!s) return true;
      const m = +d.slice(5, 7);
      return s.from <= s.to ? m >= s.from && m <= s.to : m >= s.from || m <= s.to;
    };
  /** Was an diesem Tag zur Verfügung steht. out: Rad draußen in der eigenen Saison. null: keine Angaben */
  V.kit = (st, d) => {
    const e = st.profile.equip;
    if (!e) return null;
    return {
      out: has(e, 'bike', d) && inSeason(e.season, d),
      light: !!e.light,
      trainer: has(e, 'trainer', d),
      ergo: has(e, 'ergo', d),
      pool: has(e, 'pool', d),
      tread: has(e, 'tread', d),
      cross: has(e, 'cross', d),
      erg: V.gearOf(st.profile).includes('erg'),
    };
  };
  /** Vorbelegung aus den bisherigen Angaben, wird erst nach Bestätigung gespeichert */
  V.kitGuess = p => {
    const sp = p.sports || [],
      pl = (p.avail || {}).places || [],
      any = (...x) => x.some(k => sp.includes(k)),
      ride = any('bike', 'tri');
    return {
      bike: ride,
      trainer: ride && pl.includes('indoor'),
      ergo: false,
      pool: any('swim', 'tri') || pl.includes('pool'),
      tread: false,
      cross: false,
      season: null,
      light: false,
    };
  };

  /* ---------- Wo und wann ---------- */
  const RIDE = ['bike', 'brick'],
    lit = (L, m, dur) => m >= L.rise - 15 && m + dur <= L.set + 15;
  /** Ort einer Einheit zu dieser Zeit, null: geht dann nicht. K = V.kit(), m = Minuten ab 0 Uhr, w = freies Fenster, L = V.daylight() */
  V.where = (K, sport, int, m, dur, w, L) => {
    const duty = !!w && w.kind === 'duty',
      named = duty && (w.kinds || []).includes(sport === 'brick' ? 'bike' : sport);
    if (sport === 'swim') return K.pool || named ? { loc: 'pool' } : null;
    if (RIDE.includes(sport)) {
      if (named) return { loc: 'duty' };
      const day = lit(L, m, dur);
      if (K.out && day && !duty) return { loc: 'out' };
      const box = K.trainer && !duty ? 'trainer' : K.ergo ? 'ergo' : null;
      if (box && dur <= V.INDOOR) return { loc: box, dim: K.out && !day };
      return K.out && K.light && !duty ? { loc: 'out', dark: true } : null;
    }
    if (sport === 'run' && int === 'hard' && K.tread && !duty && !lit(L, m, dur)) return { loc: 'tread', dim: true };
    return { loc: null };
  };
  V.LOC = {
    out: ['draußen', 'sun'],
    trainer: ['auf der Rolle', 'home'],
    ergo: ['auf dem Ergometer', 'gauge'],
    duty: ['im Dienst', 'work'],
    tread: ['auf dem Laufband', 'run'],
  };
  const dutyWin = (st, s) => {
    const a = abs(s.date, hm(s.start));
    return V.day(st, s.date).windows.find(w => w.kind === 'duty' && a >= w.s - 1 && a + s.dur <= w.e + 1);
  };
  /** Ort einer geplanten Einheit, immer passend zu Uhrzeit und Ausrüstung von jetzt */
  V.locOf = (st, s) => {
    const K = s.status === 'planned' && s.start ? V.kit(st, s.date) : null;
    if (!K || !['bike', 'brick', 'run'].includes(s.sport)) return null;
    const r = V.where(K, s.sport, s.int, hm(s.start), s.dur, dutyWin(st, s), V.daylight(s.date));
    return r && r.loc;
  };
  V.locText = (st, s) => {
    const l = V.LOC[V.locOf(st, s)];
    return l ? l[0] : '';
  };
  /** Auf Rolle und Ergometer hat eine Streckenschätzung keinen Sinn */
  V.isBox = (st, s) => ['trainer', 'ergo', 'duty'].includes(V.locOf(st, s)) && s.sport !== 'run';

  /* ---------- Warum etwas nicht geht ---------- */
  /** text steht nach einem Doppelpunkt, short hinter dem Titel. m = null: für die ganze Woche statt für eine Uhrzeit */
  const cause = (st, sport, d, m, dur, dev) => {
    const e = st.profile.equip || {},
      K = V.kit(st, d) || {};
    if (dev) return { text: `das Gerät ${V.KIT[dev].t} fehlt`, short: `${V.KIT[dev].t} fehlt` };
    if (sport === 'swim') {
      const p = later(e, 'pool', d);
      return p
        ? { text: `ins Schwimmbad kannst du erst ab ${F.dml(p)}`, short: `Schwimmbad erst ab ${F.dm(p)}` }
        : { text: 'ein Schwimmbad fehlt', short: 'Schwimmbad fehlt' };
    }
    const box = K.trainer || K.ergo,
      soon = [
        ['trainer', 'die Rolle'],
        ['ergo', 'das Ergometer'],
      ]
        .map(([k, n]) => [later(e, k, d), n])
        .filter(x => x[0])
        .sort(V.by(x => x[0]))[0],
      no = box
        ? 'drinnen sind höchstens zwei Stunden vorgesehen'
        : soon
          ? `${soon[1]} hast du erst ab ${F.dml(soon[0])}`
          : 'Rolle und Ergometer fehlen';
    if (K.out)
      return m == null
        ? { text: `bei Tageslicht ist kein gutes Fenster frei, ${no}`, short: 'zu wenig Tageslicht' }
        : { text: `um diese Zeit ist es dunkel, ${no}`, short: 'zu dunkel für draußen' };
    if (box) return { text: no, short: 'zu lang für drinnen' };
    const b = later(e, 'bike', d);
    if (b) return { text: `das Rad hast du erst ab ${F.dml(b)}, ${no}`, short: `Rad erst ab ${F.dm(b)}` };
    if (has(e, 'bike', d) && e.season) {
      const M = V.MONTHS[e.season.from - 1];
      return { text: `draußen fährst du erst ab ${M}, ${no}`, short: `draußen erst ab ${M}` };
    }
    return soon ? { text: no, short: `Gerät erst ab ${F.dm(soon[0])}` } : { text: 'Rad, Rolle und Ergometer fehlen', short: 'Rad fehlt' };
  };
  V.kitCause = cause;
  /* Hat die Zeit der Einheit schon begonnen? Dann ist nichts mehr zu planen. */
  const begun = s => {
    const n = V.now(),
      t = D.iso(n);
    return s.date < t || (s.date === t && hm(s.start || '0:00') <= n.getHours() * 60 + n.getMinutes());
  };
  /** Was einer geplanten Einheit fehlt, sonst null. Selbst angelegte und bewusst behaltene Einheiten bleiben außen vor.
      all: auch vom Plan stammende Einheiten prüfen, die die Person angepasst hat */
  V.kitIssue = (st, s, all) => {
    if (!st.profile.equip || !s.start || s.arch === 'race' || s.kitOk) return null;
    if (s.src === 'user' && !(all && s.phase)) return null;
    if (begun(s)) return null;
    const K = V.kit(st, s.date),
      m = hm(s.start),
      dev = s.dev && !K[s.dev] ? s.dev : null;
    if (!dev) {
      if (s.sport !== 'swim' && !RIDE.includes(s.sport)) return null;
      if (V.where(K, s.sport, s.int, m, s.dur, dutyWin(st, s), V.daylight(s.date))) return null;
    }
    const c = cause(st, s.sport, s.date, m, s.dur, dev);
    return { hard: false, kit: true, dev, why: c.text, short: c.short, text: `passt nicht zu deiner Ausrüstung: ${c.text}` };
  };

  /* ---------- Ersatz ----------
     Reihenfolge nach Nutzen: Geräte mit ähnlicher Belastung, dann Laufen, Beinkraft und Schwimmen. Laufen überträgt sich am ehesten aufs Rad,
     Schwimmen kaum. Zusatzläufe bleiben kurz, weil vor allem einzelne ungewohnt lange Läufe überlasten. Quellen: profile.js, „Ausrüstung“. */
  const standIns = (st, s, W, days) => {
    const p = st.profile,
      sp = p.sports || [],
      any = (...x) => x.some(k => sp.includes(k)),
      K = days.map(d => V.kit(st, d)).filter(Boolean),
      kit = k => K.some(x => x[k]),
      n = f => W.filter(f).length,
      L = V.perf(p).L,
      T = V.arch(s.arch),
      runs = n(x => x.sport === 'run' || x.sport === 'brick'),
      lifts = n(x => x.sport === 'strength' && x.arch !== 'str_core'),
      swims = n(x => x.sport === 'swim'),
      rides = n(x => RIDE.includes(x.sport)),
      soft = s.phase === 'taper' || s.phase === 'recover',
      hot = T.int === 'hard' && !soft && !s.deload,
      dev = kit('cross') ? 'cross' : kit('erg') ? 'erg' : null,
      on = dev === 'cross' ? 'dem Crosstrainer' : 'dem Rudergerät',
      add = n(x => x.sub && x.sport === 'run') < 1, // höchstens ein Zusatzlauf pro Woche
      far = Math.max(
        0,
        ...W.filter(x => x.sport === 'run').map(x => x.dur),
        ...st.log.filter(x => x.sport === 'run' && x.date >= D.add(days[0], -30)).map(x => x.dur),
      ),
      it = (arch, dur, lo, hi, why, x = {}) => ({ arch, dur: clamp(round(dur, 5), lo, hi), min: lo, why, ...x });
    /* Wiedereinstieg nach Krankheit: gleiche Dauer, nur locker */
    if (s.ramp)
      return [
        any('run', 'tri', 'hyrox') && it('run_easy', s.dur, 15, s.dur, 'locker laufen statt Rad', { title: 'Locker laufen' }),
        it('cardio', s.dur, 15, s.dur, 'geht ohne Gerät', { title: 'Locker bewegen' }),
      ].filter(Boolean);
    const C = {
        dev:
          dev &&
          n(x => x.dev) < 3 &&
          (hot
            ? it('cardio_int', s.dur, 35, 60, 'fordert Beine und Kreislauf ähnlich wie Intervalle auf dem Rad', {
                dev,
                title: `Intervalle auf ${on}`,
              })
            : it('cardio', s.dur, 25, 70, 'hält die Ausdauer und schont die Gelenke', { dev, title: `Locker auf ${on}` })),
        tempo:
          any('run', 'tri') &&
          L > 0 &&
          add &&
          runs < 3 &&
          far >= 40 &&
          !n(x => x.int === 'hard') &&
          it('run_tempo', far, 40, 45, 'hält den intensiven Reiz, Laufen überträgt sich am ehesten aufs Rad'),
        run:
          any('run', 'tri', 'hyrox') &&
          add &&
          (!far || far >= 25) &&
          runs < (L ? 3 : 2) &&
          it('run_easy', Math.min(s.dur, 40, far ? far * 0.8 : 25), 25, 40, 'kurzer Zusatzlauf statt eines längeren, das schont Sehnen und Gelenke'),
        legs: !soft && lifts < 2 && !n(x => x.sub && x.grp === 'lower') && it('str_legs', s.dur, 40, 50, 'Beinkraft hilft dir später auf dem Rad'),
        swim:
          any('swim', 'tri') &&
          kit('pool') &&
          swims < 3 &&
          it(
            soft || n(x => x.arch === 'swim_end') ? 'swim_tech' : 'swim_end',
            s.dur * 0.6,
            35,
            50,
            'bringt deine Technik voran, ersetzt das Rad aber nur zum Teil',
          ),
        walk:
          n(x => x.arch === 'cardio') < 2 &&
          it('cardio', s.dur * 0.7, 30, 60, 'geht ohne Gerät und hält den Kreislauf in Schwung', { title: 'Zügiges Gehen' }),
        ride:
          any('bike', 'tri') &&
          (kit('out') || kit('trainer') || kit('ergo')) &&
          rides < 3 &&
          it('bike_easy', s.dur, 40, 60, 'hält die Ausdauer, solange du nicht ins Wasser kannst'),
        upper: !soft && lifts < 2 && it('str_upper', s.dur, 40, 45, 'kräftigt die Zugmuskeln, das Wasser ersetzt es nicht'),
        core: !n(x => x.arch === 'str_core') && it('str_core', s.dur, 20, 30, 'ein stabiler Rumpf hilft der Wasserlage'),
        race:
          !soft &&
          any('run', 'tri') &&
          add &&
          runs < 3 &&
          far >= 35 &&
          it('run_race', Math.min(s.dur * 0.4, far), 35, 50, 'der Laufteil bleibt, nur der Wechsel vom Rad fehlt'),
      },
      weak = ((p.perf || {}).swim || {}).level === 'beginner';
    return (
      T.sport === 'swim'
        ? ['upper', 'ride', runs < 2 && 'run', 'core']
        : T.sport === 'brick'
          ? ['race', 'dev', 'legs', 'swim', 'run']
          : hot
            ? ['dev', 'tempo', 'legs', 'run', 'swim']
            : ['dev', runs < 2 && 'run', (weak || swims < 2) && 'swim', 'legs', 'swim', 'run', 'walk']
    )
      .map(k => k && C[k])
      .filter((x, i, a) => x && a.indexOf(x) === i);
  };
  /** Bester Ersatz mit Termin, null wenn die Woche keinen sinnvollen hergibt. s: Einheit oder Baustein, der ausfällt */
  V.standIn = (st, s, others, days, opt = {}) => {
    if (!days.length) return null;
    const mon = D.mon(days[0]),
      o = s.sub ? { ...s, ...s.sub } : s,
      R = others.filter(x => x.id !== s.id || !s.id);
    for (const c of standIns(
      st,
      o,
      R.filter(x => D.mon(x.date) === mon && x.status !== 'skipped'),
      days,
    )) {
      const T = V.arch(c.arch),
        it = {
          arch: c.arch,
          dur: c.dur,
          min: c.min,
          prio: 3,
          key: false,
          int: T.int,
          sport: T.sport,
          grp: T.grp,
          long: false,
          deload: !!s.deload,
          phase: s.phase,
          sub: true,
          ...(c.dev ? { dev: c.dev } : {}),
        },
        b = V.bestSlot(st, it, days, R, opt);
      if (b && b.score > 34)
        return {
          it,
          b,
          why: c.why,
          x: {
            title: c.title || T.t,
            ...(c.dev ? { dev: c.dev } : {}),
            sub: { arch: o.arch, dur: o.dur, key: !!o.key, prio: o.prio || 3 },
          },
        };
    }
    return null;
  };

  /* ---------- Bestehenden Plan prüfen ---------- */
  const cap = t => t[0].toUpperCase() + t.slice(1),
    put = b => ({ date: b.date, start: b.start, dur: b.dur }),
    hotFirst = (a, b) => (V.arch(b.arch).int === 'hard' ? 1 : 0) - (V.arch(a.arch).int === 'hard' ? 1 : 0);
  V.hotFirst = hotFirst;
  /** Vorschläge für Einheiten, denen etwas fehlt: anderer Termin, sonst Ersatz am selben Platz, sonst weglassen.
      Intensives bekommt zuerst Ersatz, damit der Reiz erhalten bleibt. bad: aus V.kitBad(), work: Einheiten im Plan */
  V.kitRepair = (st, bad, from, work) => {
    const lost = bad.filter(x => x.c.kit),
      ids = new Set(lost.map(x => x.s.id)),
      days = s => D.range(D.mon(s.date), 7).filter(d => d >= from),
      base = s => ({ id: s.id, title: s.title, from: { date: s.date, start: s.start, dur: s.dur }, kit: true }),
      out = [],
      open = [];
    work = work.filter(x => !ids.has(x.id));
    for (const { s, c } of lost) {
      const b = c.dev ? null : V.bestSlot(st, V.toItem(s), days(s), work, { near: s.date });
      if (b && b.score > (s.key ? 15 : 38)) {
        work = [...work, { ...s, ...put(b) }];
        out.push({ ...base(s), ...put(b), a: 'move', reason: cap(c.why) + '.', why: b.why });
      } else open.push({ s, c });
    }
    for (const { s, c } of open.sort((a, b) => hotFirst(a.s.sub || a.s, b.s.sub || b.s) || (a.s.date < b.s.date ? -1 : 1))) {
      const q = V.standIn(st, s, work, days(s), { near: s.date, keep: s }),
        x = { ...base(s), reason: cap(c.why) + '.' };
      if (q) {
        work = [...work, { ...s, ...put(q.b), ...q.x, arch: q.it.arch, sport: q.it.sport, int: q.it.int, grp: q.it.grp, long: false, key: false }];
        out.push({
          ...x,
          ...put(q.b),
          a: 'swap',
          arch: q.it.arch,
          name: q.x.title,
          dev: q.x.dev,
          sub: { ...q.x.sub, ...(s.sub ? {} : { date: s.date, start: s.start }) }, // der alte Platz hilft bei der Rückkehr
          key: false,
          prio: 3,
          src: 'auto',
          why: [q.why],
          note: `Ersatz für „${V.arch((s.sub || s).arch).t}“: ${c.why}`,
        });
      } else
        out.push({
          ...x,
          a: 'drop',
          del: s.src !== 'user',
          why: ['Diese Woche passt kein sinnvoller Ersatz, etwas weniger Umfang ist in Ordnung'],
        });
    }
    /* Ersatz, dessen Original jetzt wieder geht */
    for (const { s } of bad.filter(x => x.c.back).sort((a, b) => a.s.sub.prio - b.s.sub.prio || (a.s.date < b.s.date ? -1 : 1))) {
      const o = s.sub,
        T = V.arch(o.arch),
        rest = work.filter(x => x.id !== s.id),
        b = V.bestSlot(st, V.toItem({ ...s, dev: null, sub: null, ...o, int: T.int, sport: T.sport }), days(s), rest, {
          near: o.date || s.date,
          keep: o.date ? o : s,
        });
      if (!b || b.score <= (o.key ? 15 : 38)) continue;
      work = [...rest, { ...s, ...put(b), arch: o.arch, sport: T.sport, int: T.int, grp: T.grp, long: !!T.long, key: o.key }];
      out.push({
        ...base(s),
        ...put(b),
        a: 'swap',
        arch: o.arch,
        name: T.t,
        back: true,
        key: o.key,
        prio: o.prio,
        src: 'auto',
        reason: 'Das geht jetzt mit deiner Ausrüstung.',
        why: b.why,
      });
    }
    return out.sort(V.by(x => x.from.date + x.from.start));
  };
  /** Einheiten, denen etwas fehlt, und Ersatzeinheiten, deren Original wieder möglich sein könnte */
  V.kitBad = (st, list) =>
    list.flatMap(s => {
      const c = V.kitIssue(st, s, true);
      return c ? [{ s, c }] : s.sub && s.src !== 'user' ? [{ s, c: { back: true } }] : [];
    });

  /* Übung mit gleichem Muster, die mit diesen Geräten geht */
  const altEx = (id, gear, not) => {
    const e = V.ex(id),
      same = x => x.m1.filter(m => e.m1.includes(m)).length;
    return Object.values(V.EX)
      .filter(x => x.pat === e.pat && x.pat !== 'mob' && !not.includes(x.id) && V.canDo(x, gear) && same(x))
      .sort((a, b) => same(b) - same(a) || Math.abs(a.lvl - e.lvl) - Math.abs(b.lvl - e.lvl))[0];
  };
  /** Folgen einer anderen Ausrüstung für den Plan ab jetzt. profile: Profil mit der neuen Auswahl. Speichert nichts.
      list: Vorschläge, own: selbst angelegte Einheiten, denen etwas fehlt, ex: getauschte Übungen, min: Minuten vorher und nachher */
  V.kitPlan = (st, profile) => {
    const n = { ...st, profile },
      t = D.today(),
      S = st.plan.sessions.filter(s => s.status === 'planned' && s.arch !== 'race' && !begun(s)),
      end = S.reduce((a, s) => (s.date > a ? s.date : a), t),
      list = V.kitRepair(
        n,
        V.kitBad(n, S).sort((a, b) => (b.s.key ? 1 : 0) - (a.s.key ? 1 : 0) || (a.s.prio || 3) - (b.s.prio || 3)),
        t,
        st.plan.sessions,
      ),
      hit = new Set(list.map(x => x.id)),
      g0 = V.gearOf(st.profile),
      g1 = V.gearOf(profile),
      lost = id => V.canDo(V.ex(id), g0) && !V.canDo(V.ex(id), g1),
      ex = new Map();
    for (const s of S) {
      if (hit.has(s.id) || !(s.sport === 'strength' || s.arch === 'hyrox_station')) continue;
      if (s.ex) {
        /* Von Hand zusammengestellt: nur Übungen tauschen, die nicht mehr gehen */
        if (!s.ex.some(e => lost(e.id))) continue;
        const used = s.ex.map(e => e.id),
          tx = [],
          neu = s.ex.map(e => {
            const a = lost(e.id) && altEx(e.id, g1, used);
            if (!a) {
              if (lost(e.id)) tx.push(`${V.exName(e.id)} entfällt`);
              return lost(e.id) ? null : e;
            }
            used.push(a.id);
            tx.push(`${a.name} statt ${V.exName(e.id)}`);
            return { ...e, id: a.id };
          });
        list.push({
          a: 'update',
          ti: 'Übungen tauschen',
          kit: true,
          id: s.id,
          title: s.title,
          from: { date: s.date, start: s.start, dur: s.dur },
          ex: neu.filter(Boolean),
          reason: `${tx.join(', ')}.`,
          why: [],
        });
      } else {
        const a = V.content(st, s).ex.map(e => e.id),
          b = V.content(n, s).ex.map(e => e.id),
          b1 = b.filter(x => !a.includes(x));
        for (const x of a.filter(q => !b.includes(q))) {
          const i = b1.findIndex(y => V.ex(y).pat === V.ex(x).pat),
            y = i >= 0 ? b1.splice(i, 1)[0] : null;
          if (!ex.has(x) || (!ex.get(x) && y)) ex.set(x, y);
        }
      }
    }
    return {
      list,
      own: S.filter(s => !hit.has(s.id) && s.src === 'user' && !s.phase && !s.kitOk && V.kitIssue(n, { ...s, src: 'auto' })),
      ex: [...ex],
      min: [sum(S, s => s.dur), sum(S, s => s.dur) + sum(list, x => (x.a === 'drop' ? 0 : x.dur || x.from.dur) - x.from.dur)],
      weeks: Math.max(1, Math.round((D.diff(D.mon(t), end) + 1) / 7)),
    };
  };

  /* ---------- Texte ---------- */
  const mon = (s, k) => V.MON3[s[k] - 1],
    span = s => (s ? `${mon(s, 'from')} bis ${mon(s, 'to')}` : 'ganzjährig');
  V.kitSpan = span;
  /** Kurzfassung für Zeilen in Listen */
  V.kitText = p => {
    const e = p.equip;
    if (!e) return 'Rad, Rolle, Schwimmbad, Hanteln: Dein Plan richtet sich danach';
    const d = D.today(),
      o = Object.keys(V.KIT)
        .filter(k => k !== 'erg' && e[k])
        .map(
          k =>
            V.KIT[k].t.replace(' für draußen', '') + (k === 'bike' && e.season ? ` (${span(e.season)})` : later(e, k, d) ? ` ab ${F.dm(e[k])}` : ''),
        ),
      g = V.gearOf(p).length;
    if (g) o.push(g === 1 ? '1 Kraftgerät' : `${g} Kraftgeräte`);
    return o.join(', ') || 'Ohne Geräte, nur Körpergewicht und Laufen';
  };
  /** Hinweis für die Saisonansicht: Welche Bausteine dieser Woche fallen mangels Gerät ganz aus? */
  V.kitOff = (st, mo, items) => {
    if (!st.profile.equip) return '';
    const K = D.range(mo, 7).map(d => V.kit(st, d)),
      no = [
        items.some(x => RIDE.includes(x.sport)) && !K.some(k => k.out || k.trainer || k.ergo) && 'Rad',
        items.some(x => x.sport === 'swim') && !K.some(k => k.pool) && 'Schwimmen',
      ].filter(Boolean);
    return no.length ? ` ${no.join(' und ')} ${no.length > 1 ? 'werden' : 'wird'} in dieser Woche ersetzt, weil die Ausrüstung fehlt.` : '';
  };
  /** Fehlt zu einer gewählten Sportart das Gerät? Text oder leer */
  V.kitMiss = p => {
    const e = p.equip,
      sp = p.sports || [],
      any = (...x) => x.some(k => sp.includes(k)),
      no = e
        ? [any('bike', 'tri') && !e.bike && !e.trainer && !e.ergo && 'ein Rad', any('swim', 'tri') && !e.pool && 'ein Schwimmbad'].filter(Boolean)
        : [];
    return no.length ? `Für deine Sportarten ${no.length > 1 ? 'fehlen' : 'fehlt'} ${no.join(' und ')}` : '';
  };
  /** Eine Zeile für den Coach */
  V.kitAI = st => {
    const p = st.profile,
      e = p.equip,
      d = D.today(),
      K = Object.keys(V.KIT).filter(k => k !== 'erg'),
      G = V.gearOf(p),
      L = V.daylight(d);
    if (!e) return '';
    const on = K.filter(k => has(e, k, d)).map(
        k => V.KIT[k].t + (k === 'bike' ? ` (${span(e.season)}, ${e.light ? 'auch im Dunkeln mit Licht' : 'nur bei Tageslicht'})` : ''),
      ),
      soon = K.filter(k => later(e, k, d)).map(k => `${V.KIT[k].t} ab ${e[k]}`),
      no = K.filter(k => !e[k]).map(k => V.KIT[k].t);
    return `AUSRÜSTUNG: vorhanden ${on.join(', ') || 'keine Ausdauergeräte'}${soon.length ? `; kommt noch: ${soon.join(', ')}` : ''}${no.length ? `; fehlt: ${no.join(', ')}` : ''}. Kraftgeräte: ${G.map(g => V.GEAR[g]).join(', ') || 'keine, nur Körpergewicht'}. Tageslicht heute etwa ${V.mh(L.rise)}–${V.mh(L.set)} Uhr.`;
  };
  /** Was die Auswahl für den Plan heißt, eine Zeile je Bereich: { icon, t, x, warn } */
  V.kitSum = (st, p) => {
    const n = { ...st, profile: p },
      d = D.today(),
      e = p.equip || {},
      K = V.kit(n, d) || {},
      sp = p.sports || [],
      any = (...x) => x.some(k => sp.includes(k)),
      f = V.focus(n).id,
      box = K.trainer ? 'auf der Rolle' : K.ergo ? 'auf dem Ergometer' : '',
      L = V.daylight(d),
      day = `zurzeit etwa ${V.mh(round(L.rise, 5))} bis ${V.mh(round(L.set, 5))} Uhr`,
      o = [],
      G = V.gearOf(p),
      E = Object.values(V.EX).filter(x => x.pat !== 'mob'),
      can = E.filter(x => V.canDo(x, G)).length,
      sub = [
        K.cross && 'Crosstrainer',
        K.erg && 'Rudergerät',
        any('run', 'tri', 'hyrox') && 'kurze Läufe',
        'Beinkraft',
        any('swim', 'tri') && K.pool && 'Schwimmen',
      ]
        .filter(Boolean)
        .slice(0, 3),
      und = l => (l.length > 1 ? `${l.slice(0, -1).join(', ')} und ${V.last(l)}` : l[0]);
    if (any('bike', 'tri') || f === 'bike') {
      /* Erster Tag, an dem es wieder geht: am Monatsersten der Monat, sonst das Datum */
      const first = f => {
          const x = D.range(d, 400).find(q => f(V.kit(n, q)));
          return x && (x.slice(8) === '01' && e.season ? V.MONTHS[+x.slice(5, 7) - 1] : F.dml(x));
        },
        next = K.out ? null : box ? first(k => k.out) : first(k => k.out || k.trainer || k.ergo);
      o.push({
        icon: 'bike',
        t: 'Radfahren',
        x: K.out
          ? box
            ? `Bei Tageslicht draußen, sonst ${box}.`
            : K.light
              ? `Draußen, möglichst bei Tageslicht (${day}).`
              : `Nur draußen bei Tageslicht, ${day}. Was dort nicht passt, wird ersetzt.`
          : box
            ? `Drinnen ${box}, höchstens zwei Stunden am Stück.${next ? ` Draußen wieder ab ${next}.` : ''}`
            : `${next ? `Pause bis ${next}` : 'Nicht im Plan'}. Dafür ${und(sub)}.`,
        off: !K.out && !box,
      });
    }
    if (any('swim', 'tri') || f === 'swim')
      o.push({ icon: 'swim', t: 'Schwimmen', x: K.pool ? 'Wie geplant im Schwimmbad.' : 'Nicht im Plan. Dafür Zugkraft und Rumpf.', off: !K.pool });
    if (any('run', 'tri', 'hyrox') || f === 'run')
      o.push({ icon: 'run', t: 'Laufen', x: K.tread ? 'Draußen, Tempoläufe im Dunkeln auf dem Laufband.' : 'Draußen, auch im Dunkeln.' });
    o.push({
      icon: 'strength',
      t: 'Kraft',
      x: `${can} von ${E.length} Übungen sind möglich.${G.length ? '' : ' Es bleibt beim eigenen Körpergewicht.'}`,
    });
    const w = V.kitWarn(n);
    if (w) o.push({ icon: 'trophy', t: w.t, x: w.x, warn: true });
    return o;
  };
  /** Fehlt für den Hauptwettkampf noch zu Beginn der Aufbauphase ein Rad oder Schwimmbad? */
  V.kitWarn = st => {
    const ev = V.mainEvent(st),
      f = ev && (V.EVENTS[ev.type] || {}).focus;
    if (!st.profile.equip || !['tri', 'bike', 'swim'].includes(f)) return null;
    const bs = V.phasesOf(st, ev)[1][1],
      d = bs > D.today() ? bs : D.today(),
      K = V.kit(st, d),
      no = [f !== 'swim' && !K.out && !K.trainer && !K.ergo && 'ein Rad', f !== 'bike' && !K.pool && 'ein Schwimmbad'].filter(Boolean);
    return no.length
      ? {
          t: ev.name,
          x: `${d === bs ? `Am ${F.dml(bs)} beginnt der gezielte Aufbau` : 'Der gezielte Aufbau läuft schon'}. Dafür ${no.length > 1 ? 'fehlen' : 'fehlt'} dir ${no.join(' und ')}, der Ersatz reicht für diese Strecke nicht aus.`,
        }
      : null;
  };
})();
