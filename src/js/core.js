/* VITALIS – Kern: Namensraum, Datum, Zeit, Zahlen, Einheiten.
   Alle Dateien sind klassische Skripte und hängen ihre Bausteine an window.V. */
window.V = window.V || {};
(() => {
  const V = window.V;
  V.VERSION = '1.5';

  /* ---------- Zwei Fassungen ----------
     VITALIS läuft als Artifact in Claude und als eigenständige Web-App. Die Web-App setzt VITALIS_WEB vor allen anderen Skripten.
     Ohne Claude gibt es dort weder KI-Coach noch den direkten Abruf aus Strava, und gespeichert wird nur auf dem Gerät. */
  V.WEB = !!window.VITALIS_WEB;
  V.CLAUDE_URL = 'https://claude.ai/artifact/Ltni7fJdCvLXEBySniFFE9';
  V.WEB_URL = 'https://benshtl.github.io/vitalis/';

  /* ---------- Allgemein ---------- */
  V.now = () => new Date();
  V.uid = (p = 'x') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  V.clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  V.round = (x, step = 1) => Math.round(x / step) * step;
  V.sum = (a, f = x => x) => a.reduce((s, x) => s + (f(x) || 0), 0);
  V.avg = (a, f = x => x) => {
    const v = a.map(f).filter(x => x != null && isFinite(x));
    return v.length ? V.sum(v) / v.length : null;
  };
  V.sd = a => {
    const m = V.avg(a);
    return a.length > 1 ? Math.sqrt(V.sum(a, x => (x - m) ** 2) / (a.length - 1)) : null;
  };
  V.last = a => a[a.length - 1];
  V.clone = x => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
  V.num = v => {
    const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(',', '.'));
    return isFinite(n) ? n : null;
  };
  V.group = (a, f) =>
    a.reduce((m, x) => {
      const k = f(x);
      (m[k] = m[k] || []).push(x);
      return m;
    }, {});
  V.by =
    (f, dir = 1) =>
    (a, b) => {
      const x = f(a),
        y = f(b);
      return x < y ? -dir : x > y ? dir : 0;
    };

  /* Reproduzierbarer Zufall (Demo-Daten, Essensplan-Varianten) */
  V.rng = seed => {
    let t = seed >>> 0;
    return () => {
      t += 0x6d2b79f5;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  };
  V.hash = s => {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  };
  V.gauss = r => Math.sqrt(-2 * Math.log(1 - r() || 1e-9)) * Math.cos(2 * Math.PI * r());

  /* Merkt sich das letzte Ergebnis, solange die Argumente identisch bleiben */
  V.memo = fn => {
    let la, lr;
    return (...a) => {
      if (la && la.length === a.length && la.every((x, i) => x === a[i])) return lr;
      la = a;
      lr = fn(...a);
      return lr;
    };
  };

  /* ---------- Datum: 'JJJJ-MM-TT', gerechnet über UTC-Tage (keine Sommerzeit-Fehler) ---------- */
  /* Geschütztes Leerzeichen: Zahl und Einheit bleiben in einer Zeile */
  const NB = (V.NB = '\u00a0');
  const p2 = (V.p2 = n => String(n).padStart(2, '0'));
  const D = (V.D = {
    iso: d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()),
    today: () => D.iso(V.now()),
    num: s => {
      const [y, m, d] = s.split('-').map(Number);
      return Math.round(Date.UTC(y, m - 1, d) / 864e5);
    },
    from: n => {
      const d = new Date(n * 864e5);
      return d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1) + '-' + p2(d.getUTCDate());
    },
    add: (s, n) => D.from(D.num(s) + n),
    diff: (a, b) => D.num(b) - D.num(a),
    dow: s => (D.num(s) + 3) % 7, // 0 = Montag
    mon: s => D.add(s, -D.dow(s)),
    range: (a, n) => Array.from({ length: n }, (_, i) => D.add(a, i)),
    week: s => {
      const th = D.num(s) - D.dow(s) + 3,
        y = +D.from(th).slice(0, 4);
      return 1 + Math.floor((th - D.num(y + '-01-01')) / 7);
    },
    addMonths: (s, n) => {
      const [y, m, d] = s.split('-').map(Number);
      const t = new Date(Date.UTC(y, m - 1 + n, 1));
      const max = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
      return t.getUTCFullYear() + '-' + p2(t.getUTCMonth() + 1) + '-' + p2(Math.min(d, max));
    },
    first: s => s.slice(0, 8) + '01',
    daysIn: s => {
      const [y, m] = s.split('-').map(Number);
      return new Date(Date.UTC(y, m, 0)).getUTCDate();
    },
    valid: s => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && D.from(D.num(s)) === s,
    age: (b, ref) => {
      const r = ref || D.today();
      let a = +r.slice(0, 4) - +b.slice(0, 4);
      if (r.slice(5) < b.slice(5)) a--;
      return a;
    },
  });
  V.DAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
  V.DAY2 = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  V.MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  V.MON3 = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'];

  /* ---------- Uhrzeit: Minuten seit Mitternacht; "absolut" = Tagesnummer × 1440 + Minuten ---------- */
  V.hm = s => {
    const m = /^(\d{1,2}):(\d{2})$/.exec(s || '');
    return m ? +m[1] * 60 + +m[2] : null;
  };
  V.mh = m => {
    m = ((Math.round(m) % 1440) + 1440) % 1440;
    return p2(Math.floor(m / 60)) + ':' + p2(m % 60);
  };
  V.abs = (date, min) => D.num(date) * 1440 + min;
  V.absDate = a => D.from(Math.floor(a / 1440));
  V.absTime = a => V.mh(a);

  /* ---------- Anzeige ---------- */
  const nf = {};
  const F = (V.F = {
    n: (x, d = 0) => {
      if (x == null || !isFinite(x)) return '–';
      const k = d;
      nf[k] = nf[k] || new Intl.NumberFormat('de-DE', { minimumFractionDigits: 0, maximumFractionDigits: d });
      return nf[k].format(Math.abs(x) < 0.5 * 10 ** -d ? 0 : x);
    },
    fix: (x, d = 1) => (x == null || !isFinite(x) ? '–' : x.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d })),
    sign: (x, d = 0) => (x == null ? '–' : Math.abs(x) < 0.5 * 10 ** -d ? '±0' : (x > 0 ? '+' : x < 0 ? '−' : '±') + F.n(Math.abs(x), d)),
    date: s => {
      const [y, m, d] = s.split('-').map(Number);
      return `${d}. ${V.MONTHS[m - 1]} ${y}`;
    },
    dm: s => {
      const [, m, d] = s.split('-').map(Number);
      return `${d}. ${V.MON3[m - 1]}`;
    },
    dml: s => {
      const [, m, d] = s.split('-').map(Number);
      return `${d}. ${V.MONTHS[m - 1]}`;
    },
    wd: s => V.DAY2[D.dow(s)],
    wdl: s => V.DAYS[D.dow(s)],
    wdm: s => `${V.DAY2[D.dow(s)]}, ${F.dm(s)}`,
    rel: (s, t = D.today()) => {
      const n = D.diff(t, s);
      return n === 0 ? 'Heute' : n === 1 ? 'Morgen' : n === -1 ? 'Gestern' : n > 1 && n < 7 ? V.DAYS[D.dow(s)] : F.wdm(s);
    },
    dur: m => {
      if (m == null) return '–';
      m = Math.round(m);
      return m < 60 ? `${m}${NB}min` : `${Math.floor(m / 60)}:${p2(m % 60)}${NB}h`;
    },
    hrs: m => F.n(m / 60, 1) + NB + 'h',
    sec: s => {
      if (s == null || !isFinite(s)) return '–';
      s = Math.round(s);
      const h = Math.floor(s / 3600),
        m = Math.floor((s % 3600) / 60),
        r = s % 60;
      return h ? `${h}:${p2(m)}:${p2(r)}` : `${m}:${p2(r)}`;
    },
    /** Zeitpunkt in ms als „heute, 14:05 Uhr“ */
    when: t => {
      const d = new Date(t),
        i = D.iso(d);
      return `${i === D.today() ? 'heute' : F.wdm(i)}, ${V.mh(d.getHours() * 60 + d.getMinutes())} Uhr`;
    },
    hsec: s => {
      if (s == null) return '–';
      const h = Math.floor(s / 3600),
        m = Math.round((s % 3600) / 60);
      return `${h}:${p2(m)}${NB}h`;
    },
    span: (a, b) => `${V.mh(a)}–${V.mh(b)}`,
  });
  /* Zeiteingaben wie "1:49:30", "5:12" oder "45" (Minuten) in Sekunden */
  V.parseTime = (s, bare = 'min') => {
    s = String(s || '')
      .trim()
      .replace(',', ':')
      .replace('.', ':');
    if (!s) return null;
    const p = s.split(':').map(Number);
    if (p.some(x => !isFinite(x) || x < 0)) return null;
    if (p.length === 1) return bare === 'min' ? p[0] * 60 : p[0];
    if (p.length === 2) return bare === 'h' ? p[0] * 3600 + p[1] * 60 : p[0] * 60 + p[1];
    if (p.length === 3) return p[0] * 3600 + p[1] * 60 + p[2];
    return null;
  };

  /* ---------- Einheiten (metrisch gespeichert, je nach Einstellung angezeigt) ---------- */
  const U = (V.U = {
    set: { w: 'kg', d: 'km', e: 'kcal' },
    w: kg => (kg == null ? null : U.set.w === 'lb' ? kg * 2.20462 : kg),
    wIn: x => (x == null ? null : U.set.w === 'lb' ? x / 2.20462 : x),
    get wl() {
      return U.set.w === 'lb' ? 'lb' : 'kg';
    },
    d: km => (km == null ? null : U.set.d === 'mi' ? km / 1.609344 : km),
    dIn: x => (x == null ? null : U.set.d === 'mi' ? x * 1.609344 : x),
    get dl() {
      return U.set.d === 'mi' ? 'mi' : 'km';
    },
    e: kc => (kc == null ? null : U.set.e === 'kJ' ? kc * 4.184 : kc),
    eIn: x => (x == null ? null : U.set.e === 'kJ' ? x / 4.184 : x),
    get el() {
      return U.set.e;
    },
    kg: (kg, d = 1) => F.n(U.w(kg), d) + NB + U.wl,
    km: (km, d = 1) => F.n(U.d(km), d) + NB + U.dl,
    kcal: k => F.n(V.round(U.e(k), 1)) + NB + U.el,
    pace: s => (s == null || !isFinite(s) ? '–' : F.sec(U.set.d === 'mi' ? s * 1.609344 : s) + ' /' + U.dl),
    speed: k => F.n(U.d(k), 1) + NB + U.dl + '/h',
  });

  /* ---------- Sportarten: ein Verzeichnis für Icon, Name, Farbe ---------- */
  V.SPORTS = {
    strength: { name: 'Kraft', long: 'Krafttraining', icon: 'strength', c: 'ink' },
    run: { name: 'Laufen', long: 'Laufen', icon: 'run', c: 'lime' },
    bike: { name: 'Rad', long: 'Radfahren', icon: 'bike', c: 'orange' },
    swim: { name: 'Schwimmen', long: 'Schwimmen', icon: 'swim', c: 'blue' },
    brick: { name: 'Koppel', long: 'Koppeltraining', icon: 'repeat', c: 'orange' },
    hiit: { name: 'HIIT', long: 'HIIT', icon: 'hiit', c: 'lime' },
    hyrox: { name: 'HYROX', long: 'HYROX-Training', icon: 'bolt', c: 'lime' },
    mobility: { name: 'Mobility', long: 'Mobility', icon: 'mobility', c: 'grey' },
    team: { name: 'Teamsport', long: 'Teamsport', icon: 'team', c: 'blue' },
    race: { name: 'Wettkampf', long: 'Wettkampf', icon: 'trophy', c: 'lime' },
    other: { name: 'Aktivität', long: 'Sonstige Aktivität', icon: 'other', c: 'grey' },
  };
  V.sport = id => V.SPORTS[id] || V.SPORTS.other;
  /* Auswahl im Profil → welche Trainingsarten daraus geplant werden */
  V.SPORT_CHOICES = [
    ['strength', 'Krafttraining', 'strength'],
    ['bodybuilding', 'Bodybuilding', 'body'],
    ['powerlifting', 'Powerlifting', 'weight'],
    ['run', 'Laufen', 'run'],
    ['bike', 'Radfahren', 'bike'],
    ['swim', 'Schwimmen', 'swim'],
    ['tri', 'Triathlon', 'medal'],
    ['hyrox', 'HYROX', 'bolt'],
    ['hiit', 'HIIT', 'flame'],
    ['mobility', 'Mobility', 'mobility'],
    ['team', 'Teamsport', 'team'],
    ['other', 'Sonstige Aktivitäten', 'other'],
  ];
  V.GOALS = [
    ['muscle', 'Muskelaufbau', 'strength'],
    ['fatloss', 'Fettabbau', 'flame'],
    ['lose', 'Gewicht reduzieren', 'tdown'],
    ['keep', 'Gewicht halten', 'scale'],
    ['strength', 'Kraft steigern', 'weight'],
    ['endurance', 'Ausdauer verbessern', 'pulse'],
    ['fitness', 'Allgemeine Fitness', 'activity'],
    ['health', 'Gesundheit verbessern', 'heart'],
    ['mobility', 'Beweglichkeit verbessern', 'mobility'],
    ['race', 'Wettkampfvorbereitung', 'trophy'],
  ];
  V.goalName = id => (V.GOALS.find(g => g[0] === id) || [, 'Allgemeine Fitness'])[1];

  /* ---------- Text sicher als HTML (nur für selbst erzeugte SVG-Strings nötig) ---------- */
  V.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
})();
