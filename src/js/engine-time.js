/* VITALIS – Zeitlogik: Dienstarten, Diensterkennung, Schlafzeiten, freie Trainingsfenster, ICS.
   Grundsatz: gerechnet wird mit absoluten Minuten, nicht mit Kalendertagen. Ein Nachtdienst
   22:00–06:00 endet deshalb korrekt am Folgetag und verschiebt Schlaf und Trainingsfenster. */
(() => {
  const { D, hm, abs, clamp } = V;

  /* ---------- Dienstarten ---------- */
  V.KINDS = {
    early: { name: 'Frühdienst', l: 'F' },
    late: { name: 'Spätdienst', l: 'S' },
    night: { name: 'Nachtdienst', l: 'N' },
    day: { name: 'Tagdienst', l: 'T' },
    oncall: { name: 'Bereitschaft', l: 'B' },
    free: { name: 'Frei', l: '–' },
    vacation: { name: 'Urlaub', l: 'U' },
    dutysport: { name: 'Dienstsport', l: 'DS' },
  };
  V.defaultTypes = () => [
    {
      id: 'F',
      name: 'Frühdienst',
      kind: 'early',
      start: '06:00',
      end: '14:00',
      terms: ['Früh', 'Frühdienst', 'Frühschicht', 'F', 'FD'],
      sport: 0,
      sportKinds: [],
    },
    {
      id: 'S',
      name: 'Spätdienst',
      kind: 'late',
      start: '14:00',
      end: '22:00',
      terms: ['Spät', 'Spätdienst', 'Spätschicht', 'S', 'SD'],
      sport: 0,
      sportKinds: [],
    },
    {
      id: 'N',
      name: 'Nachtdienst',
      kind: 'night',
      start: '22:00',
      end: '06:00',
      terms: ['Nacht', 'Nachtdienst', 'Nachtschicht', 'N', 'ND'],
      sport: 0,
      sportKinds: [],
    },
    {
      id: 'T',
      name: 'Tagdienst',
      kind: 'day',
      start: '08:00',
      end: '16:30',
      terms: ['Tagdienst', 'Tagschicht', 'Büro', 'T', 'TD'],
      sport: 0,
      sportKinds: [],
    },
    {
      id: 'B',
      name: 'Bereitschaft',
      kind: 'oncall',
      start: '08:00',
      end: '20:00',
      terms: ['Bereitschaft', 'Rufbereitschaft', 'Rufdienst', 'B', 'RB'],
      sport: 0,
      sportKinds: [],
    },
    { id: 'X', name: 'Frei', kind: 'free', start: null, end: null, terms: ['Frei', 'Dienstfrei', 'Ruhetag', 'X'], sport: 0, sportKinds: [] },
    { id: 'U', name: 'Urlaub', kind: 'vacation', start: null, end: null, terms: ['Urlaub', 'Erholungsurlaub', 'U', 'EU'], sport: 0, sportKinds: [] },
    { id: 'DS', name: 'Dienstsport', kind: 'dutysport', start: '10:00', end: '11:30', terms: ['Dienstsport', 'DS'], sport: 0, sportKinds: [] },
  ];
  V.kindOf = (types, id) => (types.find(t => t.id === id) || {}).kind || 'day';
  const isWork = k => k !== 'free' && k !== 'vacation' && k !== 'dutysport';
  V.isWork = isWork;

  /** Anzeigename eines Dienstes: eigener Titel aus dem Kalender, sonst Name der Dienstart */
  V.shiftName = s => s.lbl || (s.t && s.t.name) || s.title || 'Dienst';

  /* Beginn und Ende in absoluten Minuten. Ende ≤ Beginn bedeutet: endet am Folgetag. */
  V.span = e => {
    if (e.allDay || !e.start || !e.end) return null;
    const s = abs(e.date, hm(e.start));
    let x = abs(e.date, hm(e.end));
    if (x <= s) x += 1440;
    return { s, e: x };
  };
  V.crossesMidnight = e => {
    const sp = V.span(e);
    return !!sp && sp.e > abs(e.date, 1440);
  };

  /* ---------- Diensterkennung mit Begründung ---------- */
  const norm = s =>
    String(s || '')
      .toLowerCase()
      .replace(/[.,;:!()[\]/|–-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  const plausible = (kind, start) => {
    const m = hm(start);
    if (m == null) return null;
    if (kind === 'early') return m >= 240 && m <= 540;
    if (kind === 'late') return m >= 660 && m <= 1020;
    if (kind === 'night') return m >= 1000 || m <= 120;
    if (kind === 'day') return m >= 360 && m <= 660;
    return null;
  };
  /** Ordnet einen Termin einer Dienstart zu. Ergebnis enthält Sicherheit (0–1) und eine lesbare Begründung. */
  V.classify = (title, slot, types) => {
    const t = norm(title),
      words = t.split(' ');
    let best = null;
    for (const ty of types)
      for (const raw of ty.terms) {
        const term = norm(raw);
        if (!term) continue;
        let conf = 0,
          how = '';
        if (t === term) {
          conf = term.length <= 2 ? 0.8 : 0.95;
          how = `Titel entspricht deinem Begriff „${raw}“`;
        } else if (term.length > 2 && (' ' + t + ' ').includes(' ' + term + ' ')) {
          conf = 0.88;
          how = `Titel enthält „${raw}“`;
        } else if (term.length > 3 && t.includes(term)) {
          conf = 0.75;
          how = `Titel enthält „${raw}“ als Wortteil`;
        } else if (term.length <= 2 && words.length > 1 && words.includes(term)) {
          conf = 0.55;
          how = `Kürzel „${raw}“ kommt im Titel vor`;
        }
        if (conf && (!best || conf > best.conf + 0.001 || (Math.abs(conf - best.conf) < 0.001 && term.length > best.len)))
          best = { type: ty.id, kind: ty.kind, conf, why: how, len: term.length };
      }
    if (best && slot && slot.start) {
      const ok = plausible(best.kind, slot.start);
      if (ok === true) {
        best.conf = Math.min(0.98, best.conf + 0.08);
        best.why += `, Beginn ${slot.start} Uhr passt dazu`;
      }
      if (ok === false) {
        best.conf = Math.max(0.3, best.conf - 0.3);
        best.why += `, aber Beginn ${slot.start} Uhr ist dafür ungewöhnlich`;
      }
    }
    if (!best && slot && slot.start && /dienst|schicht|arbeit|work|shift/.test(t)) {
      const kinds = ['night', 'late', 'early', 'day'].filter(k => plausible(k, slot.start));
      const ty = types.find(x => x.kind === kinds[0]);
      if (ty)
        best = { type: ty.id, kind: ty.kind, conf: 0.5, why: `Titel klingt nach Arbeit, Dienstart nur aus Beginn ${slot.start} Uhr abgeleitet` };
    }
    return best
      ? { type: best.type, conf: best.conf, why: best.why }
      : { type: null, conf: 0.6, why: 'Kein Dienstbegriff gefunden, daher als privater Termin vorgeschlagen' };
  };

  /* ---------- ICS-Import ---------- */
  const icsTime = (v, params) => {
    let m = /^(\d{4})(\d{2})(\d{2})$/.exec(v);
    if (m) return { date: `${m[1]}-${m[2]}-${m[3]}`, time: null };
    m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/.exec(v);
    if (!m) return null;
    if (m[7]) {
      const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]));
      return { date: D.iso(d), time: V.p2(d.getHours()) + ':' + V.p2(d.getMinutes()) };
    }
    return { date: `${m[1]}-${m[2]}-${m[3]}`, time: `${m[4]}:${m[5]}` };
  };
  V.parseICS = (text, from = D.add(D.today(), -14), to = D.add(D.today(), 200)) => {
    const lines = String(text)
      .replace(/\r\n/g, '\n')
      .replace(/\n[ \t]/g, '')
      .split('\n');
    if (!lines.some(l => /^BEGIN:VCALENDAR/i.test(l.trim()))) throw new Error('Das ist keine ICS-Kalenderdatei (BEGIN:VCALENDAR fehlt).');
    const evs = [];
    let cur = null;
    for (const l of lines) {
      const t = l.trim();
      if (/^BEGIN:VEVENT/i.test(t)) cur = { ex: [] };
      else if (/^END:VEVENT/i.test(t)) {
        if (cur && cur.s && cur.status !== 'CANCELLED') evs.push(cur);
        cur = null;
      } else if (cur) {
        const i = t.indexOf(':');
        if (i < 0) continue;
        const [name] = t.slice(0, i).split(';'),
          val = t.slice(i + 1),
          N = name.toUpperCase();
        if (N === 'SUMMARY')
          cur.title = val
            .replace(/\\n/gi, ' ')
            .replace(/\\([,;\\])/g, '$1')
            .trim();
        else if (N === 'DTSTART') cur.s = icsTime(val);
        else if (N === 'DTEND') cur.e = icsTime(val);
        else if (N === 'DURATION') {
          const m = /P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?/.exec(val);
          if (m) cur.dur = (+m[1] || 0) * 1440 + (+m[2] || 0) * 60 + (+m[3] || 0);
        } else if (N === 'RRULE') cur.rule = Object.fromEntries(val.split(';').map(x => x.split('=')));
        else if (N === 'EXDATE')
          val.split(',').forEach(v => {
            const x = icsTime(v);
            if (x) cur.ex.push(x.date);
          });
        else if (N === 'STATUS') cur.status = val.toUpperCase();
      }
    }
    const out = [];
    const put = (ev, date) => {
      if (date < from || date > to || ev.ex.includes(date)) return;
      if (!ev.s.time) {
        // ganztägig, auch mehrtägig (DTEND ist exklusiv)
        const n = ev.e ? Math.max(1, D.diff(ev.s.date, ev.e.date)) : 1;
        for (let i = 0; i < n; i++) out.push({ title: ev.title || 'Ohne Titel', date: D.add(date, i), allDay: true, start: null, end: null });
        return;
      }
      const s = abs(ev.s.date, hm(ev.s.time));
      let e = ev.e && ev.e.time ? abs(ev.e.date, hm(ev.e.time)) : s + (ev.dur || 60);
      if (e <= s) e = s + 60;
      out.push({ title: ev.title || 'Ohne Titel', date, allDay: false, start: ev.s.time, end: V.mh(e), long: e - s > 1440 });
    };
    for (const ev of evs) {
      if (!ev.rule) {
        put(ev, ev.s.date);
        continue;
      }
      const r = ev.rule,
        step = Math.max(1, +r.INTERVAL || 1),
        until = r.UNTIL ? (icsTime(r.UNTIL) || {}).date : null,
        cnt = +r.COUNT || Infinity;
      const wd = { MO: 0, TU: 1, WE: 2, TH: 3, FR: 4, SA: 5, SU: 6 };
      const days = r.BYDAY ? r.BYDAY.split(',').map(x => wd[x.slice(-2)]) : null;
      let n = 0;
      for (let d = ev.s.date, i = 0; d <= to && (!until || d <= until) && n < cnt && i < 1500; d = D.add(d, 1), i++) {
        const wk = Math.floor(D.diff(D.mon(ev.s.date), d) / 7);
        const hit =
          r.FREQ === 'DAILY'
            ? i % step === 0
            : r.FREQ === 'WEEKLY'
              ? wk % step === 0 && (days ? days.includes(D.dow(d)) : D.dow(d) === D.dow(ev.s.date))
              : r.FREQ === 'MONTHLY'
                ? d.slice(8) === ev.s.date.slice(8)
                : d === ev.s.date;
        if (hit) {
          n++;
          put(ev, d);
        }
      }
    }
    return out.sort(V.by(x => x.date + (x.start || '')));
  };
  /** Erkannte Termine als unbestätigte Vorschläge für den Kalender */
  V.icsToEntries = (list, types) =>
    list.map(x => {
      const c = V.classify(x.title, x, types),
        ty = types.find(t => t.id === c.type);
      return {
        id: V.uid('c'),
        date: x.date,
        type: ty ? 'shift' : 'private',
        st: ty ? ty.id : null,
        title: x.title,
        allDay: x.allDay,
        start: x.start || (ty && ty.start) || null,
        end: x.end || (ty && ty.end) || null,
        ok: false,
        src: 'ics',
        conf: c.conf,
        why: c.why,
      };
    });
  V.sampleICS = () => {
    const m = D.mon(D.add(D.today(), 7)),
      c = s => s.replace(/-/g, ''),
      ev = (t, d, a, d2, b) => `BEGIN:VEVENT\nSUMMARY:${t}\nDTSTART:${c(d)}T${a}00\nDTEND:${c(d2)}T${b}00\nEND:VEVENT`;
    return [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      ev('Früh', m, '0600', m, '1400'),
      ev('SD', D.add(m, 1), '1400', D.add(m, 1), '2200'),
      ev('Nachtdienst', D.add(m, 2), '2200', D.add(m, 3), '0600'),
      ev('N', D.add(m, 3), '2200', D.add(m, 4), '0600'),
      ev('Zahnarzt', D.add(m, 4), '1500', D.add(m, 4), '1545'),
      ev('Frühdienst Vertretung', D.add(m, 5), '0600', D.add(m, 5), '1400'),
      `BEGIN:VEVENT\nSUMMARY:Urlaub\nDTSTART;VALUE=DATE:${c(D.add(m, 7))}\nDTEND;VALUE=DATE:${c(D.add(m, 9))}\nEND:VEVENT`,
      'END:VCALENDAR',
    ].join('\n');
  };

  /* ---------- Freitext wie "Mo Früh, Di 14-22 Spät, Mi N" ---------- */
  V.parseRoster = (text, monday, types) => {
    const out = [],
      wd = { mo: 0, di: 1, mi: 2, do: 3, fr: 4, sa: 5, so: 6 };
    for (const part of String(text).split(/[\n,;]+/)) {
      const s = part.trim();
      if (!s) continue;
      let date = null,
        rest = s;
      let m = /^(\d{1,2})\.(\d{1,2})\.?(\d{2,4})?\s*:?\s*(.+)$/.exec(s);
      if (m) {
        const y = m[3] ? (m[3].length === 2 ? '20' + m[3] : m[3]) : monday.slice(0, 4);
        date = `${y}-${V.p2(m[2])}-${V.p2(m[1])}`;
        if (!m[3] && D.valid(date) && D.diff(D.today(), date) < -60) date = `${+y + 1}-${V.p2(m[2])}-${V.p2(m[1])}`;
        rest = m[4];
      } else if ((m = /^(mo|di|mi|do|fr|sa|so)[a-zäöü]*\.?\s*:?\s+(.+)$/i.exec(s))) {
        date = D.add(monday, wd[m[1].toLowerCase()]);
        rest = m[2];
      }
      if (!date || !D.valid(date)) {
        out.push({ bad: true, text: s });
        continue;
      }
      const tm = /(\d{1,2})(?::(\d{2}))?\s*(?:-|–|bis)\s*(\d{1,2})(?::(\d{2}))?/.exec(rest);
      const slot = tm ? { start: V.p2(tm[1]) + ':' + (tm[2] || '00'), end: V.p2(tm[3] % 24) + ':' + (tm[4] || '00') } : {};
      const name =
        rest
          .replace(tm ? tm[0] : '', '')
          .replace(/uhr/i, '')
          .trim() || 'Dienst';
      const c = V.classify(name, slot, types),
        ty = types.find(t => t.id === c.type);
      out.push({
        id: V.uid('c'),
        date,
        type: ty ? 'shift' : 'private',
        st: ty ? ty.id : null,
        title: ty ? ty.name : name,
        allDay: !(slot.start || (ty && ty.start)),
        start: slot.start || (ty && ty.start) || null,
        end: slot.end || (ty && ty.end) || null,
        ok: false,
        src: 'text',
        conf: c.conf,
        why: c.why,
      });
    }
    return out;
  };
  /** Wiederkehrendes Muster (beliebig viele Wochen) auf einen Zeitraum ausrollen */
  V.expandPattern = (cells, start, weeks, types) => {
    const out = [];
    for (let i = 0; i < weeks * 7; i++) {
      const id = cells[i % cells.length],
        ty = types.find(t => t.id === id);
      if (!ty) continue;
      out.push(V.shiftEntry(ty, D.add(start, i), 'pattern'));
    }
    return out;
  };
  V.shiftEntry = (ty, date, src = 'manual') => ({
    id: V.uid('c'),
    date,
    type: 'shift',
    st: ty.id,
    title: ty.name,
    allDay: !ty.start,
    start: ty.start,
    end: ty.end,
    ok: true,
    src,
  });

  /* ---------- Tagesbild: Dienst, Schlaf, freie Fenster ---------- */
  const sub = (free, s, e) =>
    free.flatMap(f =>
      e <= f.s || s >= f.e
        ? [f]
        : [
            { s: f.s, e: s },
            { s: e, e: f.e },
          ].filter(x => x.e - x.s > 0),
    );

  const timeCtx = V.memo((cal, types, profile, ill, today) => {
    const by = {};
    for (const e of cal || []) if (e.ok !== false) (by[e.date] = by[e.date] || []).push(e);
    return { by, types, p: profile || {}, days: new Map(), sleeps: new Map() };
  });
  const shiftsOn = (c, d) =>
    (c.by[d] || [])
      .filter(e => e.type === 'shift')
      .map(e => {
        const t = c.types.find(x => x.id === e.st) || {};
        return { ...e, kind: t.kind || 'day', t, sp: V.span(e) };
      });
  const privOn = (c, d) => (c.by[d] || []).filter(e => e.type === 'private').map(e => ({ ...e, sp: V.span(e) }));

  /* Hauptschlaf, der am Tag d endet */
  const mainSleep = (c, d) => {
    if (c.sleeps.has(d)) return c.sleeps.get(d);
    const sl = c.p.sleep || {},
      need = (sl.need || 8) * 60,
      bed = hm(sl.bed || '22:30'),
      wake = hm(sl.wake || '06:30'),
      com = c.p.commute ?? 30,
      y = D.add(d, -1);
    const wy = shiftsOn(c, y).filter(s => isWork(s.kind) && s.kind !== 'oncall' && s.sp),
      wt = shiftsOn(c, d).filter(s => isWork(s.kind) && s.kind !== 'oncall' && s.sp);
    let r;
    const night = wy.find(s => s.sp.e > abs(d, 150));
    if (night) {
      const s = night.sp.e + com + 30,
        nx = wt
          .map(x => x.sp.s)
          .filter(x => x > s)
          .sort((a, b) => a - b)[0];
      let e = s + clamp(need - 60, 330, 450);
      if (nx) e = Math.max(s + 180, Math.min(e, nx - com - 60));
      r = { s, e, kind: 'post' };
    } else {
      const bedA = bed < 720 ? abs(d, bed) : abs(y, bed);
      const ends = [
          ...wy.map(s => s.sp.e + com),
          ...privOn(c, y)
            .filter(p => p.sp)
            .map(p => p.sp.e),
        ],
        lastEnd = ends.length ? Math.max(...ends) : 0;
      let b = Math.max(bedA, lastEnd ? lastEnd + 40 : 0);
      const first = wt
          .map(x => x.sp.s)
          .filter(x => x < abs(d, 720))
          .sort((a, z) => a - z)[0],
        limit = first ? first - com - 45 : Infinity;
      let w = Math.max(abs(d, wake), Math.min(b + need, abs(d, wake) + Math.max(0, b - bedA)));
      if (w > limit) {
        w = limit;
        b = Math.min(b, Math.max(lastEnd ? lastEnd + 30 : abs(y, 1170), w - need));
      }
      r = { s: b, e: w, kind: 'night' };
    }
    c.sleeps.set(d, r);
    return r;
  };

  /** Alles, was die Planung über einen Tag wissen muss. */
  V.day = (st, d) => {
    const c = timeCtx(st.cal, st.types, st.profile, st.ill, D.today());
    if (c.days.has(d)) return c.days.get(d);
    const y = D.add(d, -1),
      com = c.p.commute ?? 30,
      av = c.p.avail || {},
      tpl = (av.days || [])[D.dow(d)] || { on: true, flex: true, m: 60 };
    const today = shiftsOn(c, d),
      prev = shiftsOn(c, y),
      priv = privOn(c, d);
    const work = today.filter(s => isWork(s.kind) && s.sp),
      hard = work.filter(s => s.kind !== 'oncall');
    const over = prev.filter(s => s.sp && s.sp.e > abs(d, 0) && isWork(s.kind) && s.kind !== 'oncall');
    const endsNight = over.find(s => s.sp.e > abs(d, 150)) || null;
    const startsNight = hard.find(s => s.sp.e > abs(d, 1440 + 120)) || null;
    const sIn = mainSleep(c, d),
      sOut = mainSleep(c, D.add(d, 1));
    const vacation = today.some(s => s.kind === 'vacation'),
      free = !work.length && !vacation;
    let win = [{ s: abs(d, 330), e: abs(d, 1350) }];
    win = sub(win, sIn.s, sIn.e + (sIn.kind === 'post' ? 50 : 30));
    win = sub(win, sOut.s - 45, sOut.e);
    for (const s of [...hard, ...over]) win = sub(win, s.sp.s - com - 40, s.sp.e + com + 20);
    for (const p of priv) if (p.sp) win = sub(win, p.sp.s - 15, p.sp.e + 15);
    const oncall = today.find(s => s.kind === 'oncall') || null;
    win = win
      .filter(w => w.e - w.s >= 25)
      .map(w => ({ ...w, kind: 'free', oncall: !!(oncall && oncall.sp && w.s < oncall.sp.e && w.e > oncall.sp.s) }));
    for (const s of today) {
      if (s.kind === 'dutysport' && s.sp)
        win.push({ s: s.sp.s, e: s.sp.e, kind: 'duty', max: s.sp.e - s.sp.s, kinds: s.t.sportKinds || [], name: s.t.name || 'Dienstsport' });
      if (s.sp && s.t.sport > 0 && isWork(s.kind))
        win.push({
          s: s.sp.s + 120,
          e: Math.min(s.sp.s + 120 + s.t.sport + 60, s.sp.e - 45),
          kind: 'duty',
          max: s.t.sport,
          kinds: s.t.sportKinds || [],
          name: 'Dienstsport im ' + s.t.name,
        });
    }
    win.sort((a, b) => a.s - b.s);
    let nap = null;
    if (startsNight && !endsNight) {
      const e = startsNight.sp.s - com - 45;
      nap = { s: e - 90, e };
    }
    /* Krankheit: kein Training, im Wiedereinstieg nur kurz und locker (engine-ill.js) */
    const il = V.illOn ? V.illOn(st, d) : null,
      ill = il && il.phase !== 'back' ? il : null,
      own = !tpl.on ? 0 : tpl.flex ? av.maxDay || 90 : tpl.m,
      cap = !ill ? own : ill.phase === 'ramp' ? Math.min(own, ill.max) : 0;
    const r = {
      date: d,
      shifts: today,
      over,
      endsNight,
      startsNight,
      priv,
      sleepIn: sIn,
      sleepOut: sOut,
      windows: win,
      nap,
      cap,
      off: !tpl.on,
      ill,
      back: !!il && il.phase === 'back',
      fresh: !!il && il.phase === 'back' && il.n < 3,
      vacation,
      free,
      oncall,
      early: hard.some(s => s.kind === 'early'),
      late: hard.some(s => s.kind === 'late'),
      work: hard,
      openMin: Math.min(
        cap,
        V.sum(
          win.filter(w => w.kind === 'free'),
          w => w.e - w.s,
        ) +
          V.sum(
            win.filter(w => w.kind === 'duty'),
            w => w.max,
          ),
      ),
    };
    c.days.set(d, r);
    return r;
  };
  V.rel = (a, d) => a - abs(d, 0);
  /** Kurzbeschreibung des Diensttages */
  V.dutyText = info => {
    const a = info.shifts.filter(s => s.kind !== 'dutysport').map(s => (s.sp ? `${V.shiftName(s)} ${s.start}–${s.end}` : V.shiftName(s)));
    if (info.endsNight && !a.length) return `Frei nach Nachtdienst (bis ${info.endsNight.end})`;
    return a.length ? a.join(', ') : 'Frei';
  };
  /* Freie Fenster, heute nur noch der verbleibende Teil */
  V.winLeft = info => {
    const n = V.now(),
      a = info.date === D.today() ? Math.ceil((n.getHours() * 60 + n.getMinutes()) / 5) * 5 + abs(info.date, 0) : -1;
    return info.windows.map(w => (w.s < a ? { ...w, s: a } : w)).filter(w => w.e - w.s > 0);
  };
  V.openLeft = info =>
    Math.min(
      info.cap,
      V.sum(V.winLeft(info), w => (w.kind === 'free' ? w.e - w.s : Math.min(w.max, w.e - w.s))),
    );
  V.winText = (info, min = 25) => {
    const w = V.winLeft(info).filter(x => x.kind === 'free' && x.e - x.s >= min);
    return w.length ? w.map(x => `${V.mh(x.s)}–${V.mh(x.e)}`).join(', ') : info.date === D.today() ? 'heute keines mehr' : 'kein freies Fenster';
  };

  /** Passt eine geplante Einheit in den Tag? Liefert null oder { hard, text }. */
  V.conflict = (st, s) => {
    if (s.status !== 'planned' || !s.start) return null;
    const i = V.day(st, s.date),
      a = abs(s.date, hm(s.start)),
      b = a + s.dur,
      hit = (x, y) => a < y && b > x,
      kit = () => (V.kitIssue ? V.kitIssue(st, s) : null); // Ausrüstung und Tageslicht, siehe engine-kit.js
    if (i.ill && i.ill.phase !== 'ramp') return { hard: true, ill: true, text: 'liegt in deiner Krankheitspause' };
    if (i.ill && s.arch !== 'race' && (s.int !== 'easy' || s.dur > i.ill.max))
      return { hard: true, ill: true, text: `ist für Stufe ${i.ill.step} des Wiedereinstiegs zu viel (höchstens ${i.ill.max} min, ganz locker)` };
    if (i.windows.some(w => w.kind === 'duty' && a >= w.s - 1 && b <= w.e + 1 && (!w.kinds.length || w.kinds.includes(s.sport)))) return kit();
    for (const w of [...i.work, ...i.over])
      if (hit(w.sp.s, w.sp.e))
        return {
          hard: true,
          text: `überschneidet sich mit ${V.shiftName(w)} ${w.start}–${w.end}${V.crossesMidnight(w) ? ' (endet am Folgetag)' : ''}`,
        };
    const sl = i.sleepIn,
      so = i.sleepOut;
    if (hit(sl.s, sl.e))
      return {
        hard: true,
        text:
          sl.kind === 'post'
            ? `liegt in deiner Schlafzeit nach dem Nachtdienst (bis ca. ${V.mh(sl.e)})`
            : `liegt vor dem Aufstehen (ca. ${V.mh(sl.e)})`,
      };
    if (hit(so.s, so.e)) return { hard: true, text: `liegt in deiner Schlafzeit (ab ca. ${V.mh(so.s)})` };
    for (const p of i.priv) if (p.sp && hit(p.sp.s, p.sp.e)) return { hard: true, text: `überschneidet sich mit „${p.title}“ ${p.start}–${p.end}` };
    const com = st.profile.commute ?? 30;
    for (const w of [...i.work, ...i.over])
      if (hit(w.sp.s - com, w.sp.e + com)) return { hard: false, text: `ist mit ${com} min Arbeitsweg zu knapp am ${V.shiftName(w)}` };
    if (i.endsNight && s.int === 'hard') return { hard: false, text: 'ist eine harte Einheit direkt nach einem Nachtdienst' };
    return kit();
  };
  /** Fenster, in das die Einheit (Beginn a, Dauer dur) hineinpasst, abzüglich anderer Einheiten desselben Tages */
  V.openWindows = (st, d, sessions = [], skipId) => {
    let w = V.day(st, d).windows.map(x => ({ ...x }));
    for (const s of sessions)
      if (s.date === d && s.id !== skipId && s.status !== 'skipped' && s.start) {
        const a = abs(d, hm(s.start));
        w = w.flatMap(x => sub([x], a - 20, a + s.dur + 20).map(y => ({ ...x, ...y }))).filter(x => x.e - x.s >= 20);
      }
    return w;
  };
})();
