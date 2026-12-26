/* VITALIS – Dateien aus Garmin, Strava, Apple Health und von Sportuhren lesen.
   Reine Rechenlogik ohne Oberfläche, alles läuft auf dem Gerät. Gelesen wird nur, was VITALIS braucht: Trainings, Nächte, HRV,
   Ruhepuls, Gewicht und Leistungswerte. Strecken, Fotos, Kontakte und Kontodaten bleiben unbeachtet.
   Eine Garmin-Sicherung kann mehrere Gigabyte groß sein. Deshalb wird nur das Inhaltsverzeichnis der ZIP-Datei geladen und danach
   gezielt jede benötigte Datei daraus. */
(() => {
  const { D } = V,
    fail = (code, more) => Object.assign(new Error(code), { code }, more);

  /* ---------- Werte prüfen und umrechnen ---------- */
  const num = x => {
      const n = typeof x === 'number' ? x : typeof x === 'string' && x.trim() ? Number(x) : NaN;
      return isFinite(n) ? n : null;
    },
    pos = x => {
      const n = num(x);
      return n != null && n > 0 ? n : null;
    },
    lim = (x, a, b) => (x != null && x >= a && x <= b ? x : null),
    rnd = x => (x == null ? null : Math.round(x)),
    dec = (x, n) => Math.round(x * 10 ** n) / 10 ** n,
    day = x => {
      const m = /^\d{4}-\d\d-\d\d/.exec(String(x ?? ''));
      return m && D.valid(m[0]) ? m[0] : null;
    },
    time = d => V.mh(d.getHours() * 60 + d.getMinutes());
  /** Zeitpunkt in ms → Datum und Uhrzeit am Ort des Geräts */
  const local = ms => {
    const d = new Date(ms);
    return isNaN(d) ? {} : { date: D.iso(d), start: time(d) };
  };
  /** Garmin legt die Ortszeit so ab, als wäre sie Weltzeit */
  const clock = ms => {
    const d = new Date(ms);
    if (isNaN(d)) return {};
    const s = d.toISOString();
    return { date: s.slice(0, 10), start: s.slice(11, 16) };
  };
  const only = o => Object.fromEntries(Object.entries(o).filter(e => e[1] != null));

  /* ---------- Sportarten in den Bezeichnungen der Dienste, deutsch und englisch. Die erste Zeile, die passt, gilt. ---------- */
  const KIND = [
    [/transition|wechselzone|meditat|breathwork|atem(übung|arbeit)|mind ?and ?body/, null], // kein Training
    [
      /ski|snow|schnee|langlauf|eislauf|ice ?skat|inline|skat|surf|kanu|kajak|kayak|canoe|paddl|paddel|ruder|rowing|golf|segel|sail|kite|motor|flug|fly|horse|reit|angel|fishing|jagd|hunt|tauch|div(e|ing)/,
      'other',
    ],
    [/swim|schwimm/, 'swim'],
    [/hiit|high ?intensity|hochintensiv|crossfit|intervalltraining/, 'hiit'],
    [/yoga|pilates|stretch|dehn|mobili|beweglich|flexib|cooldown|barre|tai ?chi/, 'mobility'],
    [/strength|weight|kraft|gewicht|hantel|functional|funktionell|core ?training/, 'strength'],
    [
      /soccer|football|fu(ß|ss)ball|basketball|volleyball|handball|hockey|tennis|badminton|squash|padel|pickleball|rac(quet|ket)|rugby|cricket|baseball|softball|lacrosse|team ?sport|mannschaft/,
      'team',
    ],
    [/walk|hik(e|ing)|gehen|spazier|wander|treppe|stair|ellip|crosstrainer|cardio/, 'other'],
    [/bik(e|ing)|cycl|\bride|rad|fahrt|velo|\bmtb|spinning|\bbmx/, 'bike'],
    [/run|lauf|jog|treadmill/, 'run'],
  ];
  const words = s =>
    String(s || '')
      .replace(/([a-zäöü])([A-ZÄÖÜ])/g, '$1 $2')
      .replace(/_/g, ' ')
      .toLowerCase()
      .trim();
  /** Bezeichnung → Sportart. null heißt: kein Training */
  V.sportOf = kind => {
    const w = words(kind),
      k = KIND.find(x => x[0].test(w));
    return k ? k[1] : 'other';
  };
  const NAMES = [
    [/nordic ?walk/, 'Nordic Walking'],
    [/hik(e|ing)|wander/, 'Wandern'],
    [/walk|gehen|spazier/, 'Gehen'],
    [/ruder|rowing/, 'Rudern'],
    [/ellip|crosstrainer/, 'Crosstrainer'],
    [/stair|treppe/, 'Treppensteigen'],
    [/langlauf|cross ?country ?ski|nordic ?ski/, 'Langlauf'],
    [/snowboard/, 'Snowboard'],
    [/ski|snow|schnee/, 'Ski'],
    [/skat|eislauf|inline/, 'Skaten'],
    [/climb|klett|boulder/, 'Klettern'],
    [/golf/, 'Golf'],
    [/danc|tanz/, 'Tanzen'],
    [/box|martial|kampf|kick/, 'Kampfsport'],
    [/paddl|paddel|kanu|kajak|kayak|canoe/, 'Paddeln'],
    [/multi ?sport|triathlon/, 'Multisport'],
    [/cardio|workout|training/, 'Cardio'],
  ];
  const nameOf = (kind, sport) => (sport === 'other' && (NAMES.find(x => x[0].test(words(kind))) || [])[1]) || V.sport(sport).long;

  /* ---------- Anstrengung von 1 bis 10. Fehlt die eigene Angabe, wird sie geschätzt und überall so gekennzeichnet. ---------- */
  const RE = [
      [0, 2],
      [25, 3],
      [50, 4],
      [75, 5],
      [100, 6],
      [135, 7],
      [175, 8],
      [220, 9],
    ],
    HR = [
      [0.5, 1.5],
      [0.57, 2],
      [0.64, 3],
      [0.77, 5],
      [0.86, 6.5],
      [0.95, 8.5],
      [1, 9.4],
    ],
    STD = { strength: 6, hiit: 8, mobility: 2, team: 7, run: 4, bike: 4, swim: 4, other: 3 },
    between = (T, x) => {
      const i = T.findIndex(q => q[0] > x);
      if (i === 0) return T[0][1];
      if (i < 0) return V.last(T)[1];
      const [a, b] = [T[i - 1], T[i]];
      return a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
    };
  /** Relative Effort von Strava je Stunde → Anstrengung */
  V.rpeFromEffort = h => Math.round(between(RE, h));
  /** Durchschnittspuls im Verhältnis zum Maximalpuls → Anstrengung, angelehnt an die Intensitätsstufen des ACSM */
  V.rpeFromHr = (hr, max) => Math.round(between(HR, hr / max));
  const archOf = (sp, dur, rpe) =>
    ({
      run: dur >= 75 ? 'run_long' : rpe >= 7 ? 'run_tempo' : 'run_easy',
      bike: dur >= 90 ? 'bike_long' : rpe >= 6 ? 'bike_sweet' : 'bike_easy',
      swim: rpe >= 7 ? 'swim_css' : dur >= 45 ? 'swim_end' : 'swim_tech',
      strength: 'str_full',
      hiit: 'hiit',
      mobility: 'mob',
      team: 'team',
    })[sp] || 'cardio';
  const ENDUR = ['run', 'bike', 'swim', 'other', 'team', 'hiit'],
    TRACK = ['run', 'bike', 'swim', 'other'],
    FAST = { run: 7, bike: 23, swim: 2.6, other: 60 }; // m/s im Schnitt, darüber stimmt die Einheit der Strecke nicht
  /** Gelesene Aktivität → Eintrag für den Trainingsverlauf. a: { src, ext, date, start, kind, title, sec, dist (m), elev (m), kcal, hr, watts, rpe, re } */
  V.fileLog = (a, hrMax) => {
    const sport = V.sportOf(a.kind),
      dur = Math.round((a.sec || 0) / 60),
      t = D.today();
    if (!sport || !a.ext || !D.valid(a.date) || a.date < '1980-01-01' || a.date > D.add(t, 1) || dur < 1 || dur > 1440) return null;
    const endur = ENDUR.includes(sport),
      hr = lim(rnd(num(a.hr)), 40, 230),
      own = lim(rnd(num(a.rpe)), 1, 10),
      re = pos(a.re);
    let rpe = own,
      est;
    if (rpe == null) {
      est = endur && re ? 're' : endur && hr && hrMax ? 'hr' : 'std';
      rpe = est === 're' ? V.rpeFromEffort(re / (a.sec / 3600)) : est === 'hr' ? V.rpeFromHr(hr, hrMax) : STD[sport];
      if (sport === 'hiit') rpe = Math.max(6, rpe);
    }
    const m = TRACK.includes(sport) ? pos(a.dist) : null,
      kcal = lim(rnd(pos(a.kcal)), 1, 20000);
    return {
      src: a.src,
      ext: a.ext,
      date: a.date,
      start: V.hm(a.start) == null ? undefined : a.start,
      sport,
      title:
        String(a.title || '')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 60) || nameOf(a.kind, sport),
      dur,
      dist: m && m / a.sec <= FAST[sport] ? dec(m / 1000, 2) || undefined : undefined,
      elev: sport !== 'swim' && TRACK.includes(sport) ? lim(rnd(pos(a.elev)), 1, 20000) || undefined : undefined,
      kcal: kcal || undefined,
      hr: hr || undefined,
      watts: sport === 'bike' ? lim(rnd(pos(a.watts)), 20, 700) || undefined : undefined,
      rpe,
      est,
      arch: archOf(sport, dur, rpe),
      by: a.by,
    };
  };

  /* ---------- Dasselbe Training aus mehreren Quellen ---------- */
  const RANK = { garmin: 0, strava: 1, datei: 2, apple: 3 },
    SURE = { re: 1, hr: 2, std: 3 },
    at = c => D.num(c.date) * 1440 + (V.hm(c.start) ?? 720),
    kin = (a, b) => a.sport === b.sport || a.sport === 'other' || b.sport === 'other',
    near = (a, b) => {
      if (!kin(a, b) || Math.abs(a.dur - b.dur) > Math.max(10, Math.max(a.dur, b.dur) * 0.25)) return false;
      if (!a.start || !b.start) return a.date === b.date;
      const x = Math.abs(at(a) - at(b));
      if (x <= 20) return true;
      /* Auf Reisen aufgezeichnet: volle Stunden Unterschied, sonst gleich */
      const r = Math.min(x % 60, 60 - (x % 60));
      return x <= 840 && r <= 2 && a.dist > 0 && b.dist > 0 && Math.abs(a.dist - b.dist) <= a.dist * 0.01 && Math.abs(a.dur - b.dur) <= 2;
    },
    around = (I, d) => [d, D.add(d, -1), D.add(d, 1)].flatMap(x => I[x] || []);
  /** Vorschau: neu, schon übernommen, ähnlich eingetragen oder passend zu einer geplanten Einheit. A: Einträge aus V.fileLog */
  V.cands = (st, A) => {
    const out = [],
      I = {},
      ext = new Set();
    for (const c of A.filter(Boolean).sort((a, b) => (RANK[a.src] ?? 9) - (RANK[b.src] ?? 9))) {
      if (ext.has(c.ext)) continue;
      ext.add(c.ext);
      const o = around(I, c.date).find(q => (q.src !== c.src || q.by !== c.by) && near(q, c));
      if (!o) {
        out.push(c);
        (I[c.date] = I[c.date] || []).push(c);
        continue;
      }
      /* Zusammenlegen: Die genauere Quelle gilt, die andere füllt Lücken */
      o.also = [...(o.also || []), c.ext];
      if ((SURE[c.est] || 0) < (SURE[o.est] || 0)) {
        o.rpe = c.rpe;
        o.est = c.est;
        o.arch = archOf(o.sport, o.dur, o.rpe);
      }
      for (const k of ['start', 'dist', 'elev', 'kcal', 'hr', 'watts']) if (o[k] == null && c[k] != null) o[k] = c[k];
    }
    const L = V.group(st.log, l => l.date),
      E = new Map(st.log.filter(l => l.ext).map(l => [l.ext, l])),
      P = V.group(
        st.plan.sessions.filter(s => s.status !== 'done' && s.arch !== 'race'),
        s => s.date,
      ),
      seen = new Set(),
      used = new Set();
    out.sort(V.by(c => c.date + (c.start || '')));
    for (const c of out) {
      const same = [c.ext, ...(c.also || [])].map(x => E.get(x)).find(Boolean);
      if (same) seen.add(same.id);
      if (same) c.has = same.src;
    }
    for (const c of out) {
      const twin = !c.has && around(L, c.date).find(l => l.ext && !seen.has(l.id) && near(l, c)),
        like =
          !c.has &&
          !twin &&
          (L[c.date] || []).find(l => !l.ext && !seen.has(l.id) && l.sport === c.sport && Math.abs(l.dur - c.dur) <= Math.max(10, c.dur * 0.25));
      if (twin || like) seen.add((twin || like).id);
      if (twin) c.has = twin.src;
      c.state = c.has ? 'done' : like ? 'like' : 'new';
      if (like) c.like = like.title;
      if (c.state !== 'new') continue;
      const s = (P[c.date] || []).filter(x => x.sport === c.sport && !used.has(x.id)).sort(V.by(x => Math.abs(x.dur - c.dur)))[0];
      if (s) {
        used.add(s.id);
        c.sid = s.id;
        c.plan = s.title;
      }
    }
    return out.reverse();
  };

  /* ---------- ZIP: Inhaltsverzeichnis lesen, Dateien einzeln entpacken ---------- */
  const view = async (b, a, n) => new DataView(await b.slice(a, a + n).arrayBuffer()),
    big = (v, p) => Number(v.getBigUint64(p, true)),
    text8 = (u, utf) => {
      try {
        return new TextDecoder('utf-8', { fatal: true }).decode(u);
      } catch {
        return new TextDecoder(utf ? 'utf-8' : 'windows-1252').decode(u);
      }
    };
  /** Liste der Dateien in einem ZIP-Archiv, auch über 4 GB (ZIP64) */
  V.zipList = async b => {
    const tail = Math.min(b.size, 65577),
      v = await view(b, b.size - tail, tail);
    let i = tail - 22;
    while (i >= 0 && v.getUint32(i, true) !== 0x06054b50) i--;
    if (i < 0) throw fail('zip');
    let len = v.getUint32(i + 12, true),
      from = v.getUint32(i + 16, true);
    if (v.getUint16(i + 10, true) === 0xffff || len === 0xffffffff || from === 0xffffffff) {
      if (i < 20 || v.getUint32(i - 20, true) !== 0x07064b50) throw fail('zip');
      const w = await view(b, big(v, i - 12), 56);
      if (w.byteLength < 56 || w.getUint32(0, true) !== 0x06064b50) throw fail('zip');
      len = big(w, 40);
      from = big(w, 48);
    }
    if (from + len > b.size) throw fail('zip');
    const c = await view(b, from, len),
      u = new Uint8Array(c.buffer),
      L = [];
    for (let p = 0; p + 46 <= len && c.getUint32(p, true) === 0x02014b50;) {
      const flag = c.getUint16(p + 8, true),
        nl = c.getUint16(p + 28, true),
        xl = c.getUint16(p + 30, true),
        e = {
          name: text8(u.subarray(p + 46, p + 46 + nl), flag & 0x800).replace(/\\/g, '/'),
          how: c.getUint16(p + 10, true),
          pack: c.getUint32(p + 20, true),
          size: c.getUint32(p + 24, true),
          at: c.getUint32(p + 42, true),
          lock: !!(flag & 1),
        };
      for (let q = p + 46 + nl, end = q + xl; q + 4 <= end; q += 4 + c.getUint16(q + 2, true))
        if (c.getUint16(q, true) === 1) {
          let r = q + 4;
          for (const k of ['size', 'pack', 'at'])
            if (e[k] === 0xffffffff && r + 8 <= end) {
              e[k] = big(c, r);
              r += 8;
            }
          break;
        }
      if (!/\/$|(^|\/)(__MACOSX\/|\._|\.DS_Store)/.test(e.name)) L.push(e);
      p += 46 + nl + xl + c.getUint16(p + 32, true);
    }
    return L;
  };
  const inflate = (b, how) => {
    if (typeof DecompressionStream === 'undefined') throw fail('old');
    try {
      return b.stream().pipeThrough(new DecompressionStream(how));
    } catch {
      throw fail('old');
    }
  };
  const zipRaw = async (b, e) => {
    if (e.lock) throw fail('lock');
    const h = await view(b, e.at, 30);
    if (h.byteLength < 30 || h.getUint32(0, true) !== 0x04034b50) throw fail('zip');
    const s = e.at + 30 + h.getUint16(26, true) + h.getUint16(28, true);
    return b.slice(s, s + e.pack);
  };
  /** Inhalt einer Datei aus dem Archiv als Blob. count: meldet gelesene Bytes */
  const zipBlob = async (b, e) => {
    const raw = await zipRaw(b, e);
    if (e.how === 0) return raw;
    if (e.how !== 8) throw fail('zip');
    return new Response(inflate(raw, 'deflate-raw')).blob();
  };

  /* ---------- FIT: Zusammenfassung aus der Originaldatei der Uhr ---------- */
  const WANT = { 0: [0, 1], 18: [2, 5, 6, 7, 8, 9, 11, 16, 17, 20, 22, 193], 34: [5, 253] },
    FIT0 = 631065600; // Sekunden von 1970 bis zum Beginn der FIT-Zeitrechnung
  const fitVal = (v, p, size, t, le) => {
    const no = (x, bad) => (x === bad ? null : x);
    if (t === 0 || t === 2 || t === 13) return no(v.getUint8(p), 255);
    if (t === 10) return no(v.getUint8(p), 0);
    if (t === 1) return no(v.getInt8(p), 127);
    if (size >= 2 && t === 3) return no(v.getInt16(p, le), 32767);
    if (size >= 2 && t === 4) return no(v.getUint16(p, le), 65535);
    if (size >= 2 && t === 11) return no(v.getUint16(p, le), 0);
    if (size >= 4 && t === 5) return no(v.getInt32(p, le), 2147483647);
    if (size >= 4 && t === 6) return no(v.getUint32(p, le), 4294967295);
    if (size >= 4 && t === 12) return no(v.getUint32(p, le), 0);
    if (size >= 4 && t === 8) return num(v.getFloat32(p, le));
    return null;
  };
  /** Benötigte Nachrichten einer FIT-Datei: [[Nummer, { Feld: Wert }]] */
  V.fitRead = buf => {
    const v = new DataView(buf),
      u = new Uint8Array(buf),
      out = [];
    for (let p = 0; p + 12 <= u.length;) {
      const h = u[p];
      if (h < 12 || String.fromCharCode(...u.subarray(p + 8, p + 12)) !== '.FIT') {
        if (p) break;
        throw fail('fit');
      }
      const end = Math.min(u.length, p + h + v.getUint32(p + 4, true)),
        defs = {};
      let q = p + h;
      while (q < end) {
        const b = u[q++];
        if (!(b & 0x80) && b & 0x40) {
          if (q + 5 > end) break;
          const le = u[q + 1] === 0,
            d = { no: v.getUint16(q + 2, le), le, F: [], dev: 0 },
            n = u[q + 4];
          q += 5;
          for (let i = 0; i < n; i++, q += 3) d.F.push([u[q], u[q + 1], u[q + 2] & 31]);
          if (b & 0x20) for (let i = u[q++]; i > 0; i--, q += 3) d.dev += u[q + 1];
          d.len = V.sum(d.F, f => f[1]) + d.dev;
          defs[b & 15] = d;
          continue;
        }
        const d = defs[b & 0x80 ? (b >> 5) & 3 : b & 15];
        if (!d) throw fail('fit');
        if (q + d.len > end) break; // abgeschnittene Datei: gelesen ist, was vollständig da ist
        const w = WANT[d.no];
        if (w) {
          const o = {};
          let r = q;
          for (const [id, size, t] of d.F) {
            if (w.includes(id)) o[id] = fitVal(v, r, size, t, d.le);
            r += size;
          }
          out.push([d.no, o]);
        }
        q += d.len;
      }
      p = end + 2;
    }
    return out;
  };
  const FITSPORT = {
      1: 'running',
      2: 'cycling',
      3: 'transition',
      4: 'cardio',
      5: 'swimming',
      6: 'basketball',
      7: 'soccer',
      8: 'tennis',
      10: 'training',
      11: 'walking',
      12: 'cross country skiing',
      13: 'alpine skiing',
      14: 'snowboarding',
      15: 'rowing',
      17: 'hiking',
      18: 'multi sport',
      19: 'paddling',
      21: 'cycling',
      30: 'inline skating',
      31: 'climbing',
      62: 'hiit',
    },
    FITSUB = { 14: 'rowing', 15: 'elliptical', 16: 'stair climbing', 20: 'strength training', 26: 'cardio', 43: 'yoga', 44: 'pilates', 70: 'hiit' };
  const fitActs = (buf, name) => {
    const M = V.fitRead(buf),
      id = (M.find(m => m[0] === 0) || [])[1] || {},
      S = M.filter(m => m[0] === 18).map(m => m[1]),
      ac = (M.find(m => m[0] === 34) || [])[1];
    if ((id[0] != null && id[0] !== 4) || !S.length) throw fail('noact');
    /* Unterschied zur Ortszeit steht in der Zusammenfassung am Dateiende */
    const off = ac && ac[5] && ac[253] ? Math.round((ac[5] - ac[253]) / 900) * 900 : null,
      src = id[1] === 1 ? 'garmin' : 'datei';
    return S.map(s => {
      const t = s[2] ? s[2] + FIT0 : null;
      return (
        t && {
          src,
          ext: `datei:${t}`,
          ...(off != null && Math.abs(off) <= 50400 ? clock((t + off) * 1000) : local(t * 1000)),
          kind: FITSUB[s[6]] || FITSPORT[s[5]] || 'training',
          sec: (s[8] || s[7] || 0) / 1000,
          dist: s[9] != null ? s[9] / 100 : null,
          elev: s[22],
          kcal: s[11],
          hr: s[16],
          top: s[17],
          watts: s[20],
          rpe: s[193] != null ? s[193] / 10 : null,
          title: S.length > 1 ? null : /[a-zäöü]{3}/i.test(name) && !/activity|aktivit/i.test(name) ? name.replace(/[_-]+/g, ' ') : null,
        }
      );
    }).filter(Boolean);
  };

  /* ---------- GPX und TCX ---------- */
  const plain = s =>
      String(s || '')
        .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
        .replace(/&(lt|gt|quot|apos|amp|#(\d+)|#x([\da-f]+));/gi, (m, k, d, h) =>
          d || h
            ? String.fromCodePoint(Math.min(0x10ffff, d ? +d : parseInt(h, 16)))
            : { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' }[k.toLowerCase()],
        )
        .trim(),
    tag = (x, k) => {
      const m = new RegExp(`<(?:\\w+:)?${k}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:\\w+:)?${k}>`, 'i').exec(x);
      return m ? plain(m[1]) : null;
    };
  /** Höhenmeter bergauf. Schwankungen unter drei Metern zählen nicht. */
  const climb = E => {
    let up = 0,
      ref = null;
    for (const e of E) {
      if (e == null) continue;
      if (ref == null || e < ref) ref = e;
      else if (e - ref >= 3) {
        up += e - ref;
        ref = e;
      }
    }
    return up;
  };
  const metres = (a, b) => {
    const r = Math.PI / 180,
      s = Math.sin(((b[0] - a[0]) * r) / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(((b[1] - a[1]) * r) / 2) ** 2;
    return 12742000 * Math.asin(Math.min(1, Math.sqrt(s)));
  };
  const gpxActs = x =>
    [...x.matchAll(/<trk\b[\s\S]*?<\/trk>/gi)].map(m => {
      const P = [...m[0].matchAll(/<trkpt\b([^>]*)>([\s\S]*?)<\/trkpt>/gi)].map(q => ({
          p: ['lat', 'lon'].map(k => +(new RegExp(`\\b${k}="([^"]+)"`).exec(q[1]) || [])[1]),
          t: Date.parse(tag(q[2], 'time')),
          e: num(tag(q[2], 'ele')),
          h: num(tag(q[2], 'hr')),
        })),
        T = P.filter(q => q.t),
        H = P.map(q => q.h).filter(h => h >= 30 && h <= 240),
        head = m[0].split(/<trkseg/i)[0],
        ty = tag(head, 'type');
      if (T.length < 2) return null;
      let dist = 0,
        sec = 0;
      for (let i = 1; i < T.length; i++) {
        const d = metres(T[i - 1].p, T[i].p),
          s = (T[i].t - T[i - 1].t) / 1000;
        if (!(s > 0) || !isFinite(d)) continue;
        /* Pausen zählen nicht zur Dauer */
        if (s <= 60 || d / s > 0.4) sec += s;
        dist += d;
      }
      return {
        src: 'datei',
        ext: `datei:${Math.round(T[0].t / 1000)}`,
        ...local(T[0].t),
        kind: { 1: 'ride', 9: 'run' }[ty] || ty || tag(head, 'name') || '',
        title: tag(head, 'name'),
        sec,
        dist,
        elev: climb(P.map(q => q.e)),
        hr: H.length ? V.avg(H) : null,
        top: H.length ? Math.max(...H) : null,
      };
    });
  const tcxActs = x =>
    [...x.matchAll(/<Activity\s+Sport="([^"]*)"[^>]*>([\s\S]*?)<\/Activity>/gi)].map(m => {
      const L = [...m[2].matchAll(/<Lap\b[^>]*>([\s\S]*?)<\/Lap>/gi)].map(q => {
          const h = q[1].split(/<Track\b/i)[0]; // Werte der Runde, nicht der einzelnen Messpunkte
          return {
            s: num(tag(h, 'TotalTimeSeconds')) || 0,
            d: num(tag(h, 'DistanceMeters')) || 0,
            c: num(tag(h, 'Calories')) || 0,
            a: num(tag(tag2(h, 'AverageHeartRateBpm'), 'Value')),
            m: num(tag(tag2(h, 'MaximumHeartRateBpm'), 'Value')),
          };
        }),
        t = Date.parse(tag(m[2], 'Id')),
        H = L.filter(q => q.a && q.s);
      if (!t || !L.length) return null;
      return {
        src: 'datei',
        ext: `datei:${Math.round(t / 1000)}`,
        ...local(t),
        kind: { biking: 'cycling', other: 'training' }[m[1].toLowerCase()] || m[1],
        sec: V.sum(L, q => q.s),
        dist: V.sum(L, q => q.d),
        kcal: V.sum(L, q => q.c),
        elev: climb([...m[2].matchAll(/<AltitudeMeters>([^<]+)</gi)].map(q => num(q[1]))),
        hr: H.length ? V.sum(H, q => q.a * q.s) / V.sum(H, q => q.s) : null,
        top: Math.max(0, ...L.map(q => q.m || 0)) || null,
      };
    });
  /* wie tag(), behält aber die Elemente darin */
  function tag2(x, k) {
    const m = new RegExp(`<${k}\\b[^>]*>([\\s\\S]*?)</${k}>`, 'i').exec(x);
    return m ? m[1] : '';
  }

  /* ---------- CSV ---------- */
  V.csvRows = s => {
    s = s.replace(/^\ufeff/, '');
    const head = s.slice(0, s.search(/[\r\n]|$/)).replace(/"[^"]*"/g, ''),
      sep = [',', ';', '\t'].map(c => [c, head.split(c).length]).sort((a, b) => b[1] - a[1])[0][0],
      R = [];
    let r = [],
      c = '',
      q = false;
    for (let i = 0; i < s.length; i++) {
      const x = s[i];
      if (q) {
        if (x !== '"') c += x;
        else if (s[i + 1] === '"') {
          c += '"';
          i++;
        } else q = false;
      } else if (x === '"') q = true;
      else if (x === sep) {
        r.push(c);
        c = '';
      } else if (x === '\n' || x === '\r') {
        if (x === '\r' && s[i + 1] === '\n') i++;
        r.push(c);
        if (r.length > 1 || r[0]) R.push(r);
        r = [];
        c = '';
      } else c += x;
    }
    r.push(c);
    if (r.length > 1 || r[0]) R.push(r);
    return R.map(x => x.map(y => y.trim()));
  };
  /** Zahlen mit Punkt oder Komma. Welches Zeichen das Dezimalzeichen ist, zeigen die eindeutigen Werte der ganzen Datei. */
  const reader = R => {
    let dot = 0,
      com = 0;
    for (const r of R.slice(1, 400))
      for (const c of r) {
        const m = /^-?\d{1,3}(?:[.,\s\u00a0]\d{3})*([.,])(\d{1,2}|\d{4,})$/.exec(c) || /^-?\d+([.,])(\d{1,2}|\d{4,})$/.exec(c);
        if (m) m[1] === '.' ? dot++ : com++;
      }
    const de = com > dot;
    return c => {
      const x = String(c ?? '').replace(/[\s\u00a0\u202f']/g, '');
      if (!/^-?[\d.,]*\d[\d.,]*$/.test(x)) return null;
      return num(de ? x.replace(/\./g, '').replace(',', '.') : x.replace(/,/g, ''));
    };
  };
  const secs = s => {
    const p = String(s || '')
      .replace(',', '.')
      .split(':')
      .map(Number);
    if (p.length < 2 || p.length > 4 || p.some(x => !isFinite(x))) return null;
    return p.reduce((a, x) => a * 60 + x, 0);
  };
  /* Monatsnamen in den Sprachen, in denen Strava ausliefert, an den ersten Buchstaben erkannt */
  const MON = [
    /^(jan|ene|gen|sty|led)/,
    /^(feb|f[eé]v|lut|[uú]no)/,
    /^(m[äa]r|mrz|mrt|maa|bře)/,
    /^(apr|avr|abr|kwi|dub)/,
    /^(mai|may|mei|mag|maj|kv[eě])/,
    /^(jun|juin|giu|cze|čvn|červen$)/,
    /^(jul|juil|lug|lip|čvc|července)/,
    /^(aug|ao[uû]|ago|sie|srp)/,
    /^(sep|set|wrz|z[aá]ř)/,
    /^(okt|oct|ott|out|pa[zź]|ř[ií]j)/,
    /^(nov|lis)/,
    /^(dez|dec|d[eé]c|dic|gru|pro)/,
  ];
  /** Datum aus der Strava-Liste, angegeben in Weltzeit, je nach Sprache verschieden geschrieben. mdy: Monat vor Tag */
  V.anyDate = (s, mdy) => {
    const x = String(s || '')
        .replace(/[\u202f\u00a0]/g, ' ')
        .toLowerCase(),
      t = /(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?\s*(a\.?m|p\.?m)?/.exec(
        x.replace(/^\D*\d{1,4}[-./]\d{1,2}[-./]\d{1,4}/, ' ').replace(/^.*?\d{4}/, ' '),
      ),
      hh = t ? (+t[1] % (t[4] ? 12 : 24)) + (t[4] && t[4][0] === 'p' ? 12 : 0) : 0,
      put = (y, m, d) => {
        const i = `${y}-${V.p2(m)}-${V.p2(d)}`;
        return D.valid(i) ? Date.UTC(y, m - 1, d, hh, t ? +t[2] : 0, t && t[3] ? +t[3] : 0) : null;
      };
    let m = /(\d{4})[-./](\d{1,2})[-./](\d{1,2})/.exec(x);
    if (m) return put(m[1], m[2], m[3]);
    m = /(\d{1,2})([-./])(\d{1,2})\2(\d{4})/.exec(x);
    if (m) return mdy && m[2] === '/' ? put(m[4], m[1], m[3]) : put(m[4], m[3], m[1]);
    m = /^\D*(\d{1,2})\.(\d{1,2})\.(\d{2})\b/.exec(x);
    if (m) return put('20' + m[3], m[2], m[1]);
    m = /(\d{1,2})\.?\s*(?:de\s+)?([a-zà-ž]{3,})\.?,?\s*(?:de\s+)?(\d{4})/.exec(x);
    const e = !m && /([a-zà-ž]{3,})\.?\s+(\d{1,2}),?\s+(\d{4})/.exec(x),
      i = MON.findIndex(r => r.test(m ? m[2] : e ? e[1] : ''));
    return i < 0 ? null : m ? put(m[3], i + 1, m[1]) : put(e[3], i + 1, e[2]);
  };
  const cols = (H, T) =>
    Object.fromEntries(
      Object.entries(T).map(([k, r]) => {
        const i = H.map((h, i) => (r.test(h) ? i : -1)).filter(i => i >= 0);
        return [k, i];
      }),
    );
  /** Strava-Archiv, activities.csv: Die Reihenfolge der Spalten ist in allen Sprachen gleich, nur die Überschriften sind übersetzt. */
  const stravaCsv = (R, out) => {
    const H = R[0].map(h => h.toLowerCase()),
      n = reader(R),
      full = H.length >= 38,
      en = /^activity id/.test(H[0]),
      C = cols(H, {
        kind: /^(activity type|aktivitätsart|aktivitätstyp)$/,
        name: /^(activity name|name der aktivität)$/,
        date: /^(activity date|aktivitätsdatum)$/,
        el: /^(elapsed time|verstrichene zeit)$/,
        mv: /^(moving time|bewegungszeit)$/,
        dist: /^(distance|distanz)$/,
        hr: /^(average heart rate|durchschnittliche herzfrequenz|ø herzfrequenz)$/,
        up: /^(elevation gain|höhenzunahme)$/,
        kcal: /^(calories|kalorien)$/,
        w: /^(average watts|durchschnittliche watt|ø watt)$/,
        re: /^(relative effort|relative leistung)$/,
        pe: /^(perceived exertion|empfundene anstrengung)$/,
      }),
      /* Feste Stelle, wenn die Tabelle vollständig ist, sonst die Überschrift */
      g = (r, i, k) => {
        const at = full ? i : V.last(C[k] || []);
        return at == null ? null : r[at];
      },
      Y = R.slice(1, 200).map(r => /^(\d{1,2})\/(\d{1,2})\//.exec(r[1] || '')),
      mdy = Y.some(m => m && +m[2] > 12) || (en && !Y.some(m => m && +m[1] > 12));
    for (const r of R.slice(1)) {
      if (!/^\d{3,}$/.test(r[0])) continue;
      const t = V.anyDate(g(r, 1, 'date'), mdy),
        sec = pos(n(g(r, 16, 'mv'))) || pos(n(g(r, 15, 'el'))) || pos(n(r[5])),
        kind = g(r, 3, 'kind'),
        m = full || C.dist.length > 1 ? pos(n(g(r, 17, 'dist'))) : null,
        /* Der vordere Block nennt Kilometer, nur beim Schwimmen Meter */
        km = pos(n(r[C.dist[0] ?? 6]));
      if (!t || !sec) {
        out.odd++;
        continue;
      }
      out.acts.push({
        src: 'strava',
        ext: 'strava:' + r[0],
        ...local(t),
        kind,
        title: g(r, 2, 'name'),
        sec,
        dist: m || (km && (km > 60 && V.sportOf(kind) === 'swim' ? km : km * 1000)),
        elev: n(g(r, 20, 'up')),
        kcal: n(g(r, 34, 'kcal')),
        hr: n(g(r, 31, 'hr')),
        top: full ? n(r[30]) : null,
        watts: n(g(r, 33, 'w')),
        re: n(g(r, 37, 're')) ?? n(r[8]),
        rpe: n(g(r, 43, 'pe')),
      });
    }
  };
  /** Liste der Aktivitäten von der Garmin-Connect-Webseite. Zeiten sind Ortszeit, Strecken je nach Sportart in Kilometern oder Metern. */
  const garminCsv = (R, out) => {
    const H = R[0].map(h => h.toLowerCase().replace(/\u00ae/g, '')),
      n = reader(R),
      C = cols(H, {
        name: /^(title|titel|bezeichnung)$/,
        dist: /^(distance|distanz|strecke)/,
        kcal: /^(calories|kalorien)/,
        t: /^(time|zeit|dauer)$/,
        mv: /^(moving time|zeit in bewegung|bewegungszeit|in bewegung)/,
        hr: /^(avg\.? hr|avg\.? heart rate|(ø|durchschn\S*|mittlere) ?(hf|herzfrequenz))/,
        top: /^(max\.? hr|max\S* ?(hf|herzfrequenz))/,
        up: /^(total ascent|elev\S* gain|anstieg|gesamtanstieg|aufstieg|höhenmeter|positiver)/,
        w: /^(avg\.? power|(ø|durchschn\S*) ?leistung)/,
      }),
      g = (r, k, i) => r[C[k][0] ?? i];
    for (const r of R.slice(1)) {
      const m = /^(\d{4}-\d\d-\d\d)[ T](\d\d:\d\d)/.exec(r[1] || ''),
        sec = secs(g(r, 'mv')) || secs(g(r, 't', 6)),
        kind = r[0],
        sport = V.sportOf(kind);
      if (!m || !D.valid(m[1]) || !sec) {
        out.odd++;
        continue;
      }
      let d = pos(n(g(r, 'dist', 4)));
      if (d) {
        const v = (d * 1000) / sec;
        d = v > (FAST[sport] || 60) ? d : d * 1000; // Bahn und Becken stehen in Metern in der Liste
      }
      out.acts.push({
        src: 'garmin',
        ext: `garmin:${m[1]}T${m[2]}`,
        date: m[1],
        start: m[2],
        kind,
        title: g(r, 'name', 3),
        sec,
        dist: d,
        elev: n(g(r, 'up')),
        kcal: n(g(r, 'kcal', 5)),
        hr: n(g(r, 'hr', 7)),
        top: n(g(r, 'top', 8)),
        watts: n(g(r, 'w')),
      });
    }
  };
  /** Schlafbericht von der Garmin-Connect-Webseite: eine Zeile je Nacht */
  const garminNights = (R, out) => {
    const H = R[0].map(h => h.toLowerCase()),
      C = cols(H, {
        score: /^(score|wert|punkte)$/,
        rhr: /^(resting heart rate|ruheherzfrequenz|ruhepuls|herzfrequenz in ruhe)/,
        resp: /^(respiration|atmung|atemfrequenz)/,
        hrv: /^(hrv|hfv)/,
        dur: /^(duration|dauer)$/,
      }),
      n = reader(R);
    for (const r of R.slice(1)) {
      const d = day(r[0]);
      if (!d) continue;
      const g = k => (C[k][0] == null ? null : r[C[k][0]]),
        t = /(\d+)\s*(?:h|std)\D*(?:(\d+)\s*m)?/i.exec(g('dur') || '');
      night(out, d, 'garmin', {
        sleep: t ? +t[1] + (+t[2] || 0) / 60 : null,
        quality: n(g('score')),
        rhr: n(g('rhr')),
        resp: n(g('resp')),
        hrv: n(String(g('hrv') || '').replace(/\s*ms$/i, '')),
      });
    }
  };

  /* ---------- Tageswerte sammeln ---------- */
  /** Nur plausible Werte zählen, der Rest bleibt leer und wird nie geschätzt */
  function night(out, d, src, x) {
    const v = only({
      sleep: lim(x.sleep, 1, 16) == null ? null : dec(x.sleep, 2),
      quality: lim(rnd(x.quality), 1, 100),
      hrv: lim(rnd(x.hrv), 5, 250),
      rhr: lim(rnd(x.rhr), 25, 130),
      resp: lim(x.resp, 6, 40) == null ? null : dec(x.resp, 1),
    });
    if (v.sleep) Object.assign(v, only({ deep: lim(rnd(x.deep), 0, 960), rem: lim(rnd(x.rem), 0, 960), awake: lim(rnd(x.awake), 0, 960) }));
    if (d < '2000-01-01' || d > D.add(D.today(), 1) || !Object.keys(v).length) return;
    const o = out.days[d];
    out.days[d] = !o ? { ...v, src } : (RANK[src] ?? 9) <= (RANK[o.src] ?? 9) ? { ...o, ...v, src } : { ...v, ...o };
  }
  const weigh = (out, d, src, w, bf) => {
    w = lim(num(w), 30, 260);
    if (!d || !w || d < '2000-01-01' || d > D.add(D.today(), 1) || out.body.some(b => b.date === d)) return;
    out.body.push({ date: d, w: dec(w, 1), ...only({ bf: lim(num(bf), 3, 65) && dec(bf, 1) }), src });
  };

  /* ---------- Garmin-Konto-Export: JSON-Dateien ---------- */
  const list = j => (Array.isArray(j) ? j : j && typeof j === 'object' ? [j] : []).filter(x => x && typeof x === 'object');
  const GARMIN = {
    act: (j, out) => {
      const L = list(j).flatMap(x => (Array.isArray(x.summarizedActivitiesExport) ? x.summarizedActivitiesExport : x.activityId ? [x] : []));
      for (const a of L) {
        const ty = a.activityType,
          ms = pos(a.startTimeLocal),
          gmt = pos(a.startTimeGmt) || pos(a.beginTimestamp),
          sec = (pos(a.movingDuration) || pos(a.duration) || pos(a.elapsedDuration) || 0) / 1000,
          whole = (pos(a.duration) || 0) / 1000;
        if (!a.activityId || !(ms || gmt)) {
          out.odd++;
          continue;
        }
        out.acts.push({
          src: 'garmin',
          id: a.activityId,
          up: a.parentId || a.parent || null,
          ext: 'garmin:' + a.activityId,
          ...(ms ? clock(ms) : local(gmt)),
          kind: (ty && typeof ty === 'object' ? ty.typeKey : ty) || a.sportType || '',
          title: a.name || a.activityName,
          /* Bewegungszeit fehlt bei manchen Sportarten oder ist dort viel zu kurz */
          sec: whole && sec < whole * 0.5 ? whole : sec || whole,
          dist: num(a.distance) != null ? a.distance / 100 : null,
          elev: num(a.elevationGain) != null ? a.elevationGain / 100 : null,
          kcal: num(a.calories) != null ? a.calories / 4.184 : null, // im Export in Kilojoule
          hr: a.avgHr,
          top: a.maxHr,
          watts: a.avgPower,
          rpe: num(a.workoutRpe) ? a.workoutRpe / 10 : null,
        });
      }
    },
    sleep: (j, out) => {
      for (const r of list(j)) {
        const d = day(r.calendarDate),
          s = ['deepSleepSeconds', 'lightSleepSeconds', 'remSleepSeconds'].map(k => num(r[k]) || 0),
          h = V.sum(s) / 3600;
        if (!d || !h) continue;
        /* Je Tag eine Hauptnacht, die längste. Weitere Einträge sind Nickerchen. */
        if (out.main[d] >= h) continue;
        out.main[d] = h;
        const q = r.sleepScores || {};
        night(out, d, 'garmin', {
          sleep: h,
          quality: num(q.overallScore ?? (q.overall && q.overall.value)),
          resp: num(r.averageRespiration),
          deep: s[0] / 60,
          rem: s[2] / 60,
          awake: (num(r.awakeSleepSeconds) || 0) / 60,
        });
      }
    },
    uds: (j, out) => {
      for (const r of list(j)) {
        const c = r.calendarDate,
          t = c && typeof c === 'object' ? V.anyDate(c.date, true) : null,
          d = t ? new Date(t).toISOString().slice(0, 10) : day(c);
        if (d) night(out, d, 'garmin', { rhr: num(r.restingHeartRate) || num(r.currentDayRestingHeartRate) });
      }
    },
    health: (j, out) => {
      for (const r of list(j)) {
        const d = day(r.calendarDate),
          m = k => num(((Array.isArray(r.metrics) ? r.metrics : []).find(x => x && x.type === k) || {}).value);
        if (d) night(out, d, 'garmin', { hrv: m('HRV'), resp: (out.days[d] || {}).resp ? null : m('RESPIRATION') });
      }
    },
    bio: (j, out) => {
      let last = null;
      const L = list(j)
        .map(r => {
          const w = r.weight;
          return {
            d: day((r.metaData || {}).calendarDate) || day(r.calendarDate),
            g: pos(w && typeof w === 'object' ? w.weight : w),
            ftp: pos(r.functionalThresholdPower),
          };
        })
        .filter(x => x.d)
        .sort(V.by(x => x.d));
      for (const x of L) {
        if (x.ftp && lim(x.ftp, 50, 550)) out.hints.ftp = { v: rnd(x.ftp), s: 'in Garmin hinterlegt' };
        /* Garmin wiederholt das alte Gewicht, wenn sich ein anderer Körperwert ändert */
        if (!x.g || x.g === last) continue;
        last = x.g;
        weigh(out, x.d, 'garmin', x.g / 1000);
      }
    },
    hr: (j, out) => {
      const L = list(j),
        z = L.find(x => x.sport === 'DEFAULT') || L[0],
        m = z && lim(pos(z.maxHeartRateUsed), 120, 225);
      if (m) out.hints.hrMax = { v: rnd(m), s: 'in Garmin hinterlegt' };
    },
    pow: (j, out) => {
      const z = list(j).find(x => /cycl|bik/i.test(x.sport || '') && lim(pos(x.functionalThresholdPower), 50, 550));
      if (z) out.hints.ftp = { v: rnd(z.functionalThresholdPower), s: 'in Garmin hinterlegt' };
    },
    pr: (j, out) => {
      const T = [
        ['pbHM', /half/i, 5, 3400, 18000],
        ['pbM', /marathon/i, 6, 7100, 32000],
        ['pb10', /\b10 ?k/i, 4, 1500, 9000],
        ['pb5', /\b5 ?k/i, 3, 720, 4200],
      ];
      for (const r of list(j).flatMap(x => (Array.isArray(x.personalRecords) ? x.personalRecords : [x]))) {
        const s = String(r.personalRecordType || r.prTypeLabelKey || ''),
          v = pos(r.value),
          t = !/bik|cycl|ride|swim/i.test(s) && T.find(x => (s ? x[1].test(s) : r.typeId === x[2] && x[2] < 5));
        if (!t || !v || r.current === false) continue;
        const q = lim(v, t[3], t[4]) || lim(v / 1000, t[3], t[4]);
        if (q && !((out.hints[t[0]] || {}).v <= q)) out.hints[t[0]] = { v: rnd(q), s: 'Rekord in Garmin' };
      }
    },
  };
  const garminRole = n => {
    const b = n.split('/').pop().toLowerCase();
    if (!/\.json$/.test(b)) return null;
    return ([
      ['act', /summarizedactivities/],
      ['sleep', /sleepdata/],
      ['uds', /^udsfile/],
      ['health', /healthstatusdata/],
      ['bio', /userbiometrics/],
      ['hr', /heartratezones/],
      ['pow', /powerzones/],
      ['pr', /personalrecord/],
    ].find(x => x[1].test(b)) || [])[0];
  };
  /* Einzeln ausgewählte JSON-Datei mit anderem Namen: am Inhalt erkennen */
  const jsonRole = j => {
    const x = list(j)[0] || {};
    return x.summarizedActivitiesExport || (x.activityId && x.activityType)
      ? 'act'
      : x.sleepStartTimestampGMT
        ? 'sleep'
        : x.allDayStress || x.restingHeartRate || x.currentDayRestingHeartRate
          ? 'uds'
          : Array.isArray(x.metrics)
            ? 'health'
            : x.metaData && (x.weight || x.height)
              ? 'bio'
              : x.maxHeartRateUsed
                ? 'hr'
                : x.personalRecords
                  ? 'pr'
                  : null;
  };

  /* ---------- Apple Health: export.xml, oft über ein Gigabyte groß und deshalb Stück für Stück gelesen ---------- */
  const attr = (t, k) => {
      const i = t.indexOf(` ${k}="`);
      return i < 0 ? null : t.slice(i + k.length + 3, t.indexOf('"', i + k.length + 3));
    },
    stamp = s => {
      const m = /^(\d{4}-\d\d-\d\d) (\d\d:\d\d:\d\d) ?([+-]\d\d):?(\d\d)/.exec(s || '');
      return m ? Date.parse(`${m[1]}T${m[2]}${m[3]}:${m[4]}`) : NaN;
    },
    KG = { kg: 1, g: 0.001, lb: 0.45359237, st: 6.35029318 },
    M = { km: 1000, m: 1, mi: 1609.344, yd: 0.9144, ft: 0.3048 },
    KC = { kcal: 1, Cal: 1, kJ: 1 / 4.184 },
    to = (T, v, u) => (num(v) != null && T[u] ? num(v) * T[u] : null),
    fromWatch = s => /connect|garmin/i.test(s || '');
  const Q = 'HKQuantityTypeIdentifier';
  const appleWorkout = (x, out) => {
    const head = x.slice(0, x.indexOf('>') + 1),
      s = stamp(attr(head, 'startDate')),
      e = stamp(attr(head, 'endDate')),
      kind = (attr(head, 'workoutActivityType') || '').replace('HKWorkoutActivityType', ''),
      ST = [...x.matchAll(/<WorkoutStatistics [^>]*>/g)].map(m => m[0]),
      stat = k => ST.find(t => (attr(t, 'type') || '').startsWith(Q + k)),
      di = stat('Distance'),
      en = stat('ActiveEnergyBurned'),
      hr = ST.find(t => attr(t, 'type') === Q + 'HeartRate');
    if (!s) return;
    const u = attr(head, 'durationUnit'),
      t = num(attr(head, 'duration')),
      sec = t ? t * ({ s: 1, sec: 1, min: 60, hr: 3600 }[u] || 60) : (e - s) / 1000;
    out.acts.push({
      src: 'apple',
      by: plain(attr(head, 'sourceName')),
      ext: `apple:${Math.round(s / 1000)}`,
      ...local(s),
      kind,
      sec,
      dist: di ? to(M, attr(di, 'sum'), attr(di, 'unit')) : to(M, attr(head, 'totalDistance'), attr(head, 'totalDistanceUnit')),
      kcal: en ? to(KC, attr(en, 'sum'), attr(en, 'unit')) : to(KC, attr(head, 'totalEnergyBurned'), attr(head, 'totalEnergyBurnedUnit')),
      hr: hr ? num(attr(hr, 'average')) : null,
      top: hr ? num(attr(hr, 'maximum')) : null,
    });
  };
  const RECORDS = [
    [
      `<Record type="${Q}RestingHeartRate"`,
      (t, A) => {
        const d = local(stamp(attr(t, 'startDate'))).date,
          w = fromWatch(attr(t, 'sourceName'));
        if (d && (w || !(A.rhr[d] || {}).w)) A.rhr[d] = { v: num(attr(t, 'value')), w };
      },
    ],
    [
      `<Record type="${Q}BodyMass"`,
      (t, A) => {
        const s = stamp(attr(t, 'startDate')),
          w = to(KG, attr(t, 'value'), attr(t, 'unit'));
        if (s && w) A.w.push([s, w]);
      },
    ],
    [
      `<Record type="${Q}BodyFatPercentage"`,
      (t, A) => {
        const d = local(stamp(attr(t, 'startDate'))).date,
          v = num(attr(t, 'value'));
        if (d && v) A.bf[d] = v <= 1 ? v * 100 : v;
      },
    ],
    [
      '<Record type="HKCategoryTypeIdentifierSleepAnalysis"',
      (t, A) => {
        const v = (attr(t, 'value') || '').replace('HKCategoryValueSleepAnalysis', ''),
          s = stamp(attr(t, 'startDate')),
          e = stamp(attr(t, 'endDate'));
        if (e > s && /^(Asleep|Awake)/.test(v)) A.sleep.push({ by: attr(t, 'sourceName') || '', s, e, v });
      },
    ],
  ];
  /* Länge der Vereinigung von Zeitabschnitten in Minuten */
  const cover = L => {
    let n = 0,
      end = -Infinity;
    for (const x of L.slice().sort((a, b) => a.s - b.s)) {
      if (x.e <= end) continue;
      n += x.e - Math.max(x.s, end);
      end = x.e;
    }
    return n / 6e4;
  };
  const appleNights = (A, out) => {
    const best = {};
    for (const S of Object.values(V.group(A.sleep, x => x.by))) {
      S.sort((a, b) => a.s - b.s);
      const N = [];
      for (const x of S) {
        const l = V.last(N);
        if (l && x.s - l.e <= 36e5) {
          l.L.push(x);
          l.e = Math.max(l.e, x.e);
        } else N.push({ L: [x], e: x.e });
      }
      for (const n of N) {
        const z = n.L.filter(x => x.v.startsWith('Asleep')),
          m = cover(z),
          d = local(n.e).date,
          k = v => cover(n.L.filter(x => x.v === v)),
          st = z.some(x => /Deep|REM/.test(x.v)),
          b = best[d];
        /* Zwei Geräte in derselben Nacht: lieber das mit Schlafphasen, sonst die längere Aufzeichnung */
        if (m < 60 || (b && (b.st !== st ? b.st : b.sleep * 60 >= m))) continue;
        best[d] = { sleep: m / 60, st, ...(st ? { deep: k('AsleepDeep'), rem: k('AsleepREM'), awake: k('Awake') } : {}) };
      }
    }
    for (const [d, x] of Object.entries(best)) night(out, d, 'apple', x);
    for (const [d, x] of Object.entries(A.rhr)) night(out, d, 'apple', { rhr: x.v });
    for (const [s, w] of A.w.sort((a, b) => a[0] - b[0])) {
      const d = local(s).date;
      weigh(out, d, 'apple', w, A.bf[d]);
    }
  };
  const closed = (b, i) => {
    const e = b.indexOf('>', i);
    return e >= 0 && (b[e - 1] === '/' || b.indexOf('</Workout>', e) >= 0);
  };
  const appleRead = async (stream, out, tick) => {
    const r = stream.getReader(),
      td = new TextDecoder(),
      A = { rhr: {}, w: [], bf: {}, sleep: [] };
    let buf = '',
      first = true;
    for (;;) {
      const { done, value } = await r.read();
      buf += done ? td.decode() : td.decode(value, { stream: true });
      if (!done && buf.length < 1 << 20) continue;
      if (first && !/<HealthData[\s>]/.test(buf.slice(0, 1 << 18))) {
        r.cancel().catch(() => {});
        throw fail('unknown');
      }
      first = false;
      /* Angefangene Einträge am Ende warten auf das nächste Stück */
      let cut = buf.length;
      if (!done) {
        const l = buf.lastIndexOf('<'),
          w = buf.lastIndexOf('<Workout ');
        if (buf.indexOf('>', l) < 0) cut = l;
        if (w >= 0 && !closed(buf, w)) cut = Math.min(cut, w);
      }
      for (const [k, f] of RECORDS)
        for (let i = buf.indexOf(k); i >= 0 && i < cut; i = buf.indexOf(k, i + k.length)) f(buf.slice(i, buf.indexOf('>', i) + 1), A);
      for (let i = buf.indexOf('<Workout '); i >= 0 && i < cut;) {
        const e = buf.indexOf('>', i),
          z = buf[e - 1] === '/' ? e + 1 : buf.indexOf('</Workout>', e) + 10;
        if (e < 0 || z < 10) break;
        appleWorkout(buf.slice(i, z), out);
        i = buf.indexOf('<Workout ', z);
      }
      buf = buf.slice(cut);
      if (done) break;
      await tick(out);
    }
    appleNights(A, out);
  };

  /* ---------- Einlesen ---------- */
  const decode = async b => {
    const u = new Uint8Array(await b.arrayBuffer());
    if (u[0] === 0xff && u[1] === 0xfe) return new TextDecoder('utf-16le').decode(u);
    if (u[0] === 0xfe && u[1] === 0xff) return new TextDecoder('utf-16be').decode(u);
    return text8(u);
  };
  const base = n => n.split('/').pop(),
    MAXTEXT = 3e8;
  /** Eine einzelne Datei am Inhalt erkennen und lesen. open(): Blob mit dem Inhalt */
  const one = async (name, b, out, X, depth) => {
    const h = new Uint8Array(await b.slice(0, 16).arrayBuffer()),
      sig = String.fromCharCode(...h);
    if (!h.length) throw fail('empty');
    if (sig.startsWith('PK\x03\x04') || sig.startsWith('PK\x05\x06')) {
      if (depth > 1) throw fail('unknown');
      return archive(
        (await V.zipList(b)).map(e => ({ name: e.name, size: e.pack, open: () => zipBlob(b, e), raw: () => zipRaw(b, e), how: e.how })),
        out,
        X,
        depth + 1,
        name,
      );
    }
    if (h[0] === 0x1f && h[1] === 0x8b) return one(name.replace(/\.gz$/i, ''), await new Response(inflate(b, 'gzip')).blob(), out, X, depth);
    if (sig.slice(8, 12) === '.FIT') {
      out.kinds.add('fit');
      const A = fitActs(await b.arrayBuffer(), base(name).replace(/\.\w+$/, ''));
      out.acts.push(...A);
      return;
    }
    const start = (await decode(b.slice(0, 3000))).replace(/^\ufeff/, '').trimStart();
    if (start.includes('\0')) throw fail('unknown'); // Bild, Video oder anderes ohne Text
    if (start.startsWith('<')) {
      if (/<HealthData[\s>]|<!DOCTYPE HealthData/.test(start)) {
        out.kinds.add('apple');
        return appleRead(b.stream(), out, X.tick);
      }
      const x = b.size < MAXTEXT ? await decode(b) : '',
        A = /<gpx[\s>]/i.test(x.slice(0, 5000)) ? gpxActs(x) : /<TrainingCenterDatabase[\s>]/i.test(x.slice(0, 5000)) ? tcxActs(x) : null;
      if (!A) throw fail('unknown');
      if (!A.some(Boolean)) throw fail('noact');
      out.kinds.add('track');
      out.acts.push(...A.filter(Boolean));
      return;
    }
    if (/^[[{]/.test(start)) {
      let j;
      try {
        j = JSON.parse(await decode(b));
      } catch {
        throw fail('broken');
      }
      if (j && j.app === 'VITALIS') throw fail('vitalis');
      const r = garminRole(name) || jsonRole(j);
      if (!r) throw fail('unknown');
      out.kinds.add('garmin');
      return GARMIN[r](j, out);
    }
    if (start.startsWith('VITALIS1.')) throw fail('code');
    if (/\.(csv|txt|tsv)$/i.test(name) || /^[^\n]{4,2000}[,;\t]/.test(start)) {
      if (b.size > MAXTEXT) throw fail('unknown');
      return table(V.csvRows(await decode(b)), out);
    }
    throw fail('unknown');
  };
  const table = (R, out) => {
    if (R.length < 2) throw fail(R.length ? 'empty' : 'unknown');
    const H = R[0].map(x => x.toLowerCase()),
      r = R[1];
    if (/^(activity id|aktivitäts-id)$/.test(H[0]) || (H.length >= 38 && /^\d{6,}$/.test(r[0]) && V.anyDate(r[1]))) {
      out.kinds.add('strava');
      return stravaCsv(R, out);
    }
    if (/^\d{4}-\d\d-\d\d[ T]\d\d:\d\d/.test(r[1] || '') && r.some(c => /^\d{1,2}:\d\d(:\d\d)?/.test(c))) {
      out.kinds.add('garminlist');
      return garminCsv(R, out);
    }
    if (day(r[0]) && H.some(h => /score|wert|punkte/.test(h)) && r.some(c => /\d+\s*(h|std)/i.test(c))) {
      out.kinds.add('garmin');
      return garminNights(R, out);
    }
    throw fail('unknown');
  };
  /** Mehrere Dateien, die zusammengehören: ein ZIP-Archiv, ein Ordner oder lose ausgewählte Dateien. L: [{ name, size, open }] */
  const archive = async (L, out, X, depth, title) => {
    const G = L.map(e => ({ ...e, role: garminRole(e.name) })).filter(e => e.role),
      ac = L.find(e => /^activities\.csv$/i.test(base(e.name))),
      ap = L.filter(e => /\.xml$/i.test(e.name) && !/_cda\.xml$/i.test(e.name)),
      /* Ein Strava-Archiv nennt in activities.csv schon alles, die einzelnen Dateien dazu braucht es nicht */
      strava = ac && L.some(e => /(^|\/)(activities\/|profile\.csv|bikes\.csv|shoes\.csv)/i.test(e.name)),
      o = ['act', 'sleep', 'uds', 'health', 'bio', 'hr', 'pow', 'pr'],
      noise = /(^|\/)(workout-routes|electrocardiograms)\/|_cda\.xml$/i;
    G.sort((a, b) => o.indexOf(a.role) - o.indexOf(b.role));
    if (G.length) out.kinds.add('garmin');
    else if (depth && L.some(e => /(^|\/)di_connect\//i.test(e.name))) throw fail('nodata');
    let T;
    if (depth === 0)
      /* Lose Dateien und Ordner: alles Bekannte, aus einem Ordner nur, was zählt */
      T = [
        ...G,
        ...L.filter(
          e =>
            !garminRole(e.name) &&
            (!e.name.includes('/') ||
              (/\.(fit|gpx|tcx|csv|xml|zip)(\.gz)?$/i.test(e.name) &&
                !noise.test(e.name) &&
                !(G.length && /di[-_]connect/i.test(e.name)) &&
                (!strava || e === ac || !e.name.startsWith(ac.name.slice(0, -base(ac.name).length))))),
        ),
      ];
    else if (G.length) T = G;
    else if (strava) T = [ac];
    else if (
      ap.length &&
      /health/i.test(
        L.map(e => e.name)
          .join(' ')
          .slice(0, 4000),
      )
    )
      T = ap;
    else T = L.filter(e => /\.(fit|gpx|tcx|csv|json|xml|zip)(\.gz)?$/i.test(e.name) && !noise.test(e.name));
    if (!T.length) throw fail('unknown');
    const all = V.sum(T, e => e.size) || 1;
    let done = 0,
      ok = 0,
      er = null;
    for (const e of T) {
      X.step({ name: title || base(e.name), p: done / all });
      await X.tick(out);
      try {
        if (e.role) {
          let j;
          try {
            j = JSON.parse(await decode(await e.open()));
          } catch (x) {
            throw x && x.code ? x : fail('broken');
          }
          GARMIN[e.role](j, out);
        } else if (/\.xml$/i.test(e.name) && e.raw) {
          /* Nicht erst ganz entpacken: Die Datei kann größer sein als der freie Speicher */
          const raw = await e.raw(),
            from = done;
          let n = 0;
          const seen = raw.stream().pipeThrough(
            new TransformStream({
              transform(c, k) {
                n += c.length;
                X.step({ name: title || base(e.name), p: (from + n) / all });
                k.enqueue(c);
              },
            }),
          );
          if (typeof DecompressionStream === 'undefined') throw fail('old');
          await appleRead(e.how === 0 ? seen : seen.pipeThrough(new DecompressionStream('deflate-raw')), out, X.tick);
          out.kinds.add('apple');
        } else await one(e.name, await e.open(), out, X, depth);
        ok++;
      } catch (x) {
        if (x && x.code === 'aborted') throw x;
        er = er || x;
        if (depth === 0) out.er.push({ name: base(e.name), code: (x && x.code) || 'broken' });
        else out.bad++;
      }
      done += e.size;
    }
    if (!ok && depth) throw er || fail('unknown');
  };
  /** Dateien lesen. files: File-Objekte, o: { on: Fortschritt, signal }.
      Liefert { acts, days, body, hints, kinds, er: [{ name, code }], odd: unlesbare Einträge, bad: unlesbare Dateien im Archiv } */
  V.readFiles = async (files, o = {}) => {
    const out = { acts: [], days: {}, body: [], hints: {}, kinds: new Set(), er: [], odd: 0, bad: 0, main: {} };
    let last = Date.now();
    const X = {
      step: s => o.on && o.on(s),
      /* Der Oberfläche regelmäßig Zeit geben und Abbruch beachten */
      tick: async x => {
        if (o.signal && o.signal.aborted) throw fail('aborted');
        if (Date.now() - last < 40) return;
        if (o.on) o.on({ n: x.acts.length, d: Object.keys(x.days).length });
        await new Promise(r => setTimeout(r));
        last = Date.now();
        if (o.signal && o.signal.aborted) throw fail('aborted');
      },
    };
    await archive(
      [...files].map(f => ({ name: f.webkitRelativePath || f.name || 'Datei', size: f.size, open: async () => f })),
      out,
      X,
      0,
    );
    /* Triathlon: Die Teilstrecken zählen, nicht zusätzlich das Ganze */
    const legs = new Set(out.acts.filter(a => a.up).map(a => String(a.up)));
    out.acts = out.acts.filter(a => !(a.src === 'garmin' && a.id && legs.has(String(a.id))));
    /* Höchster Puls der letzten zwölf Monate. Der dritthöchste Wert, weil einzelne Spitzen oft Messfehler sind. */
    const tops = out.acts
      .filter(a => a.date >= D.add(D.today(), -365) && lim(num(a.top), 120, 225))
      .map(a => +a.top)
      .sort((a, b) => b - a);
    if (!out.hints.hrMax && tops.length >= 10) out.hints.hrMax = { v: Math.round(tops[2]), s: 'gemessen in den letzten 12 Monaten', est: 1 };
    delete out.main;
    return out;
  };

  /* ---------- Leistungswerte ---------- */
  const med = a => {
    const s = a.slice().sort((x, y) => x - y);
    return s.length ? s[Math.floor(s.length / 2)] : null;
  };
  /** Üblicher Umfang und Tempo der letzten acht Wochen. X: Einträge aus V.fileLog */
  V.usual = X => {
    const from = D.add(D.today(), -56),
      Y = X.filter(c => c && c.date >= from),
      R = Y.filter(c => c.sport === 'run' && c.dist >= 2),
      B = Y.filter(c => c.sport === 'bike' && c.dist >= 5),
      W = Y.filter(c => c.sport === 'swim' && c.dist),
      easy = R.filter(c => c.rpe <= 6),
      P = [],
      put = (g, k, t, v, s) => P.push({ g, k, t, v, s });
    if (R.length >= 3) put('run', 'km', 'Laufumfang pro Woche', V.round(V.sum(R, c => c.dist) / 8, 1), 'Schnitt der letzten 8 Wochen');
    if (easy.length >= 3)
      put('run', 'pace', 'Lockeres Lauftempo', Math.round(med(easy.map(c => (c.dur * 60) / c.dist))), 'Mitte deiner ruhigen Läufe, 8 Wochen');
    if (B.length >= 3) put('bike', 'speed', 'Übliches Radtempo', V.round(med(B.map(c => c.dist / (c.dur / 60))), 0.5), 'Mitte der letzten 8 Wochen');
    if (W.length >= 3) put('swim', 'dist', 'Übliche Schwimmstrecke', V.round(med(W.map(c => c.dist * 1000)), 50), 'Mitte der letzten 8 Wochen');
    return P;
  };
})();
