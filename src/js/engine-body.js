/* VITALIS – Readiness, Belastung, Ernährungsziele, Essensplan, Einkauf, Rekorde, Prognosen, Tageshinweise.
   Jede Funktion liefert neben dem Ergebnis auch die Begründung, damit die Oberfläche sie zeigen kann. */
(() => {
  const { D, F, sum, avg, sd, clamp, round } = V;

  /* ---------- Körpergewicht und Belastung ---------- */
  V.weightAt = (st, d = D.today()) => {
    let r = null;
    for (const b of st.body) if (b.w && b.date <= d && (!r || b.date >= r.date)) r = b;
    return r ? r.w : st.profile.weight || 72;
  };
  V.bodyLast = (st, k) => {
    let r = null;
    for (const b of st.body) if (b[k] != null && (!r || b.date >= r.date)) r = b;
    return r ? r[k] : null;
  };
  V.dayLoads = V.memo(log => {
    const m = {};
    for (const l of log) m[l.date] = (m[l.date] || 0) + (l.load || 0);
    return m;
  });
  V.loadSum = (st, to, n) => {
    const m = V.dayLoads(st.log);
    let s = 0;
    for (let i = 0; i < n; i++) s += m[D.add(to, -i)] || 0;
    return s;
  };
  /* incl: Fenster endet heute (Anzeige). Für die Readiness am Morgen zählt nur, was bis gestern war. */
  V.loadState = (st, d = D.today(), incl) => {
    const y = incl ? d : D.add(d, -1),
      first = st.log.reduce((a, l) => (l.date < a ? l.date : a), d),
      hist = D.diff(first, d),
      acute = V.loadSum(st, y, 7),
      chronic = hist >= 14 ? (V.loadSum(st, y, 28) / Math.min(28, hist)) * 7 : null,
      ratio = chronic > 60 ? acute / chronic : null;
    return {
      acute,
      chronic,
      ratio,
      hist,
      text:
        ratio == null
          ? 'Noch zu wenig Trainingshistorie'
          : ratio < 0.8
            ? 'weniger als üblich'
            : ratio <= 1.2
              ? 'im üblichen Rahmen'
              : ratio <= 1.45
                ? 'höher als üblich'
                : 'deutlich höher als üblich',
    };
  };
  /** Fitness (42 Tage), Ermüdung (7 Tage) und Form als gleitende Mittel */
  V.formCurve = V.memo((log, to) => {
    const m = V.dayLoads(log),
      first = log.reduce((a, l) => (l.date < a ? l.date : a), to),
      n = D.diff(first, to) + 1,
      out = [];
    let c = 0,
      a = 0;
    for (let i = 0; i < n; i++) {
      const d = D.add(first, i),
        x = m[d] || 0,
        f = c - a;
      c += (x - c) / 42;
      a += (x - a) / 7;
      out.push({ date: d, fit: c / 7, fat: a / 7, form: f / 7, load: x });
    }
    return out;
  });

  /* ---------- Readiness ---------- */
  V.base = (st, key, d, n = 28) => {
    const v = [];
    for (let i = 1; i <= n; i++) {
      const r = st.rec[D.add(d, -i)];
      if (r && r[key] != null) v.push(r[key]);
    }
    return v.length >= 7 ? { m: avg(v), sd: sd(v), n: v.length, last7: avg(v.slice(0, 7)) } : null;
  };
  /** Übernommene Nacht, zu der die eigene Einschätzung noch fehlt */
  V.halfDay = r => !!r && !!(V.SRC || {})[r.src] && r.fatigue == null && r.sore == null;
  V.READY = [
    [78, 'Sehr gut erholt', 'go'],
    [64, 'Bereit', 'ok'],
    [50, 'Mit Augenmaß', 'easy'],
    [0, 'Erholung zuerst', 'rest'],
  ];
  V.readiness = (st, d = D.today()) => {
    const r = st.rec[d],
      fs = [],
      miss = [],
      need = (st.profile.sleep || {}).need || 8;
    if (!r) return { score: null, factors: [], miss: ['Check-in'], conf: 0 };
    const add = (id, name, w, s, val, text) => fs.push({ id, name, w, s: Math.round(clamp(s, 5, 99)), val, text });
    if (r.sleep != null) {
      const def = Math.max(0, (need - r.sleep) / need);
      add(
        'sleep',
        'Schlafdauer',
        0.24,
        98 - def * 160,
        F.dur(r.sleep * 60),
        def < 0.04 ? `Dein Bedarf von ${F.n(need, 1)} h ist gedeckt` : `${F.dur((need - r.sleep) * 60)} unter deinem Bedarf von ${F.n(need, 1)} h`,
      );
    } else miss.push('Schlafdauer');
    if (r.quality != null)
      add(
        'quality',
        'Schlafqualität',
        0.1,
        r.quality,
        r.quality + ' %',
        r.quality >= 75 ? 'Erholsam' : r.quality >= 55 ? 'Durchschnittlich' : 'Unruhig',
      );
    else miss.push('Schlafqualität');
    if (r.hrv != null) {
      const b = V.base(st, 'hrv', d);
      if (b) {
        const x = 0.5 * r.hrv + 0.5 * b.last7,
          z = (Math.log(x) - Math.log(b.m)) / Math.max(0.045, b.sd / b.m);
        add(
          'hrv',
          'HRV',
          0.2,
          74 + z * 22,
          F.n(r.hrv) + ' ms',
          `Dein Normalbereich ${F.n(b.m - b.sd)}–${F.n(b.m + b.sd)} ms, gewertet mit 7-Tage-Mittel`,
        );
      } else miss.push('HRV-Baseline (ab 7 Messungen)');
    } else miss.push('HRV');
    if (r.rhr != null) {
      const b = V.base(st, 'rhr', d);
      if (b) {
        const z = (b.m - r.rhr) / Math.max(1.6, b.sd);
        add('rhr', 'Ruhepuls', 0.14, 76 + z * 15, F.n(r.rhr) + ' bpm', `Dein Mittel liegt bei ${F.n(b.m)} bpm`);
      } else miss.push('Ruhepuls-Baseline (ab 7 Messungen)');
    } else miss.push('Ruhepuls');
    const L = V.loadState(st, d);
    if (L.ratio != null) {
      const x = L.ratio,
        s = x < 0.8 ? 90 : x <= 1.15 ? 84 : x <= 1.6 ? 84 - (x - 1.15) * 110 : 32;
      add('load', 'Trainingsbelastung', 0.16, s, F.n(x * 100) + ' %', `Letzte 7 Tage im Vergleich zu deinem 4-Wochen-Schnitt: ${L.text}`);
    } else miss.push('Belastungsvergleich (ab 14 Tagen)');
    const subj = [
      ['sore', 'Muskelkater', 0.06],
      ['fatigue', 'Erschöpfung', 0.06],
      ['stress', 'Stress', 0.04],
    ];
    for (const [k, n, w] of subj)
      if (r[k] != null) add(k, n, w, 100 - (r[k] - 1) * 21, `${r[k]} von 5`, ['kaum spürbar', 'leicht', 'mittel', 'deutlich', 'stark'][r[k] - 1]);
      else miss.push(n);
    if (!fs.length) return { score: null, factors: [], miss, conf: 0 };
    const W = sum(fs, f => f.w);
    let score = sum(fs, f => f.w * f.s) / W,
      note = null;
    const hr = fs.find(f => f.id === 'hrv'),
      rest = fs.filter(f => f.id !== 'hrv');
    if (hr && hr.s < 50 && rest.length >= 3 && rest.every(f => f.s >= 60)) {
      const o = sum(rest, f => f.w * f.s) / sum(rest, f => f.w);
      score = Math.max(score, o - 7);
      note = 'Nur die HRV weicht ab, alle anderen Werte sind normal. Ein einzelner HRV-Wert ist kein Grund, dein Training zu streichen.';
    }
    /* Sehr kurze Nacht oder starke Erschöpfung: gute Einzelwerte dürfen das nicht überdecken */
    const short = r.sleep != null && (r.sleep < 5 || need - r.sleep >= 2.5),
      spent = r.fatigue >= 5 || r.sore >= 5;
    if ((short || spent) && score > 61) {
      score = 61;
      note = short
        ? 'Nach einer so kurzen Nacht begrenzt der Schlaf den Gesamtwert, auch wenn andere Messwerte gut aussehen.'
        : 'Du fühlst dich stark erschöpft. Dein Körpergefühl begrenzt deshalb den Gesamtwert.';
    }
    const il = V.illOn(st, d),
      lim = !il || il.phase === 'back' ? 100 : il.phase === 'ramp' ? 63 : 35;
    if (score > lim) {
      score = lim;
      note =
        il.phase === 'ramp'
          ? 'Im Wiedereinstieg nach der Krankheit bleibt der Gesamtwert begrenzt, damit du dich langsam steigerst.'
          : 'Du bist krank gemeldet. Deshalb steht Erholung an erster Stelle, auch wenn einzelne Werte gut aussehen.';
    }
    score = Math.round(score);
    const S = V.READY.find(x => score >= x[0]);
    return {
      score,
      label: S[1],
      level: S[2],
      factors: fs.sort(V.by(f => -f.w)),
      miss,
      conf: Math.round(W * 100),
      note,
      weak: fs.filter(f => f.s < 58).sort(V.by(f => f.s)),
    };
  };
  /** Empfehlung für den Tag aus Readiness, Dienst und Plan */
  /** Heute geplant, aber die Zeit ist vorbei und es bleibt kein Fenster mehr, das für die Einheit reicht */
  V.gone = (st, s, now = V.now()) => {
    if (s.status !== 'planned' || s.date !== D.iso(now) || (st.live && st.live.sid === s.id)) return false;
    if (now.getHours() * 60 + now.getMinutes() < V.hm(s.start) + s.dur) return false;
    return s.arch === 'race' || V.openLeft(V.day(st, s.date)) < s.dur * 0.7;
  };
  V.dayAdvice = (st, d = D.today()) => {
    const R = V.readiness(st, d),
      i = V.day(st, d),
      P = st.plan.sessions.filter(s => s.date === d && s.status === 'planned'),
      S = P.filter(s => !V.gone(st, s)),
      hard = S.find(s => s.int === 'hard');
    if (i.ill) return V.illAdvice(st, d);
    if (R.score == null)
      return { t: 'Noch keine Werte für heute', x: 'Ein kurzer Check-in genügt, dann schätzt VITALIS deine Tagesform ein.', tone: 'none' };
    if (!P.length && st.log.some(l => l.date === d && l.sport !== 'mobility'))
      return { t: 'Dein Training für heute ist erledigt', x: 'Jetzt zählen Essen, Trinken und Schlaf.', tone: 'good' };
    const w = R.weak
      .slice(0, 2)
      .map(f => f.name)
      .join(' und ');
    if (R.level === 'rest')
      return {
        t: 'Heute steht Erholung an erster Stelle',
        x: `${w || 'Mehrere Werte'} ${R.weak.length > 1 ? 'liegen' : 'liegt'} unter deinem Normalbereich. ${S.length ? 'Verkürze oder verschiebe die geplante Einheit.' : 'Lockere Bewegung ist in Ordnung.'}`,
        tone: 'low',
        easier: S[0],
      };
    if (R.level === 'easy')
      return {
        t: hard ? 'Lieber locker statt intensiv' : 'Locker trainieren passt',
        x: `${w ? w + (R.weak.length > 1 ? ' sind' : ' ist') + ' heute schwächer. ' : ''}${hard ? 'Die intensive Einheit bringt an einem besseren Tag mehr.' : 'Halte die Belastung im geplanten Rahmen.'}`,
        tone: 'mid',
        easier: hard,
      };
    if (P.length && !S.length)
      return {
        t: 'Dein Training von heute ist noch offen',
        x:
          P.length > 1
            ? 'Für deine Einheiten bleibt heute kein passendes Fenster mehr.'
            : `Für „${P[0].title}“ bleibt heute kein passendes Fenster mehr.`,
        tone: 'mid',
      };
    if (i.endsNight)
      return {
        t:
          d === D.today() && V.now().getHours() * 60 + V.now().getMinutes() > V.rel(i.sleepIn.e, d)
            ? 'Heute nur locker bewegen'
            : 'Erst schlafen, dann locker bewegen',
        x: 'Nach dem Nachtdienst ist dein Rhythmus verschoben. Intensive Reize warten, bis du wieder normal geschlafen hast.',
        tone: 'mid',
        easier: hard,
      };
    return {
      t: hard ? 'Bereit für die intensive Einheit' : S.length ? 'Alles bereit für dein Training' : 'Erholt, aber heute ist Pause geplant',
      x:
        S.length && R.weak.length
          ? `Insgesamt passt es, nur ${w} ${R.weak.length > 1 ? 'fallen' : 'fällt'} heute ab.`
          : hard
            ? 'Schlaf, Puls und Belastung passen zusammen.'
            : S.length
              ? 'Deine Werte liegen im normalen Bereich.'
              : 'Pausen machen das Training erst wirksam.',
      tone: 'good',
    };
  };

  /* ---------- Ernährungsziele ---------- */
  V.bmr = (p, w) => {
    const a = V.ageOf(p) || 35,
      h = p.height || 172,
      c = p.sex === 'm' ? 5 : p.sex === 'w' ? -161 : -78;
    return 10 * w + 6.25 * h - 5 * a + c;
  };
  V.NEAT = {
    low: [1.3, 'überwiegend sitzend'],
    mid: [1.42, 'teils stehend und gehend'],
    high: [1.55, 'viel auf den Beinen'],
    very: [1.7, 'körperlich schwere Arbeit'],
  };
  V.trainOf = (st, d) => {
    const kg = V.weightAt(st, d),
      L = st.log.filter(l => l.date === d),
      P = st.plan.sessions.filter(s => s.date === d && s.status === 'planned'),
      k = s => {
        const km = s.sport === 'run' ? V.estKm(st, s) : null;
        return V.kcalOf(s.sport, s.dur, s.rpe, kg, { km });
      };
    return {
      done: L,
      plan: P,
      kcal: sum(L, l => l.kcal) + sum(P, k),
      min: sum(L, l => l.dur) + sum(P, s => s.dur),
      race: [...L, ...P].some(s => s.arch === 'race'),
      hard: [...L, ...P].some(s => (s.rpe || 0) >= 7 || (s.int || V.arch(s.arch).int) === 'hard'),
      str: [...L, ...P].some(s => s.sport === 'strength'),
    };
  };
  V.DAYT = {
    rest: ['Ruhetag', [3, 4]],
    light: ['Leichter Tag', [3.5, 5]],
    str: ['Krafttag', [4, 5.5]],
    mod: ['Trainingstag', [5, 6.5]],
    long: ['Langer Ausdauertag', [6, 8]],
    race: ['Wettkampftag', [8, 10]],
  };
  V.targets = (st, d = D.today()) => {
    const p = st.profile,
      w = V.weightAt(st, d),
      g = p.goals || {},
      all = [g.primary, ...(g.secondary || [])],
      h = (p.height || 172) / 100,
      bmi = w / h ** 2,
      age = V.ageOf(p),
      notes = [],
      tr = V.trainOf(st, d),
      bf = V.bodyLast(st, 'bf') || p.bodyfat,
      ffm = w * (bf ? 1 - bf / 100 : p.sex === 'm' ? 0.82 : p.sex === 'w' ? 0.74 : 0.78);
    const bmr = V.bmr(p, w),
      neat = bmr * V.NEAT[p.activity || 'mid'][0],
      train = Math.round(tr.kcal * 0.95);
    let adj = 0,
      why = 'Gewicht halten';
    const lose = all.includes('lose') || all.includes('fatloss'),
      gain = all.includes('muscle') && !lose,
      ev = V.mainEvent(st, d),
      near = ev && ev.prio === 'A' && D.diff(d, ev.date) <= 21,
      ill = V.day(st, d).ill;
    if (lose) {
      if (age && age < 18) notes.push('Unter 18 Jahren plant VITALIS kein Kaloriendefizit. Sprich Gewichtsziele mit Ärztin oder Arzt ab.');
      else if (bmi < 18.5 || (g.targets && g.targets.weight && g.targets.weight / h ** 2 < 18.5))
        notes.push('Dein aktuelles Gewicht oder Zielgewicht läge unter dem Normalbereich. VITALIS plant deshalb kein Defizit.');
      else if (near) {
        why = 'Kein Defizit in den letzten 3 Wochen vor dem Hauptwettkampf';
      } else if (ill) {
        why = 'Kein Defizit, bis du wieder ganz gesund bist';
      } else {
        let rate = 0.005;
        const tw = g.targets && g.targets.weight,
          wk = g.weeks || 12;
        if (tw && tw < w) rate = clamp((w - tw) / w / wk, 0.0025, 0.007);
        if (tw && (w - tw) / w / wk > 0.0071)
          notes.push(
            `Dein Zieltermin wäre schneller als 0,7\u00a0% pro Woche. VITALIS rechnet mit dem verträglichen Tempo, das Ziel verschiebt sich.`,
          );
        if (tw && w <= tw) {
          why = 'Zielgewicht erreicht, ab jetzt halten';
        } else {
          adj = -Math.min((w * rate * 7700) / 7, neat * 0.2);
          if (tr.hard || tr.min > 90) adj *= 0.5;
          why = `Moderates Defizit, etwa ${F.n((-adj * 7) / 7700, 2)} kg pro Woche`;
          if (tr.hard || tr.min > 90) why += ' (an harten Tagen halbiert)';
        }
      }
    } else if (gain) {
      adj = Math.min(300, (w * 0.0025 * 7700) / 7);
      why = 'Leichter Überschuss für den Muskelaufbau';
    }
    let kcal = neat + train + adj;
    const floor = Math.max(bmr * 1.2, 30 * ffm + train * 0.9);
    if (kcal < floor) {
      kcal = floor;
      notes.push('Untergrenze aktiv: Weniger Energie würde Training und Gesundheit beeinträchtigen.');
    }
    const refW = bmi > 30 ? 27 * h * h : w,
      f = V.focus(st).id,
      pk = lose
        ? 2
        : ['muscle', 'strength'].includes(f) || all.includes('muscle')
          ? 1.8
          : ['tri', 'run', 'bike', 'swim', 'hyrox'].includes(f)
            ? 1.6
            : 1.4;
    let P = pk * refW,
      fat = Math.max(0.8 * refW, (kcal * 0.29) / 9),
      C = (kcal - P * 4 - fat * 9) / 4;
    const type = tr.race
        ? 'race'
        : tr.min >= 100
          ? 'long'
          : tr.min >= 45 && (tr.hard || tr.min >= 65) && !(tr.str && tr.min < 90)
            ? 'mod'
            : tr.str
              ? 'str'
              : tr.min >= 15
                ? 'light'
                : 'rest',
      rng = V.DAYT[type][1];
    if ((p.diet || {}).lowcarb && !['long', 'race', 'mod'].includes(type)) {
      const c2 = Math.min(C, 1.8 * w);
      fat += ((C - c2) * 4) / 9;
      C = c2;
      notes.push('Low-Carb-Vorliebe berücksichtigt, an langen und intensiven Tagen bleiben die Kohlenhydrate höher.');
    } else if (C < rng[0] * w && fat > 0.8 * refW) {
      const x = Math.min((rng[0] * w - C) * 4, (fat - 0.8 * refW) * 9);
      fat -= x / 9;
      C += x / 4;
    }
    const own = p.targets && p.targets.on ? p.targets : null;
    if (own) {
      kcal = own.kcal;
      P = own.p;
      C = own.c;
      fat = own.f;
      notes.length = 0;
      notes.push('Eigene Zielwerte aktiv. Die Berechnung ist ausgesetzt.');
    }
    if (ill && ill.phase !== 'ramp')
      notes.push('Du bist krank gemeldet. Die Ziele sind heute nur eine Orientierung: Iss, was geht, und trink genug.');
    const water = Math.max(1500, round(w * 30 + (tr.min / 60) * 600, 100));
    return {
      kcal: round(kcal, 10),
      p: Math.round(P),
      c: Math.round(C),
      f: Math.round(fat),
      fi: 30,
      water,
      bmr: Math.round(bmr),
      neat: Math.round(neat - bmr),
      train,
      adj: Math.round(adj),
      why,
      type,
      typeName: V.DAYT[type][0],
      cRange: rng,
      w,
      pk,
      own: !!own,
      notes,
      tr,
    };
  };
  /** Verpflegung rund um lange Einheiten */
  V.fueling = (st, s) => {
    const w = V.weightAt(st, s.date),
      h = s.dur / 60;
    if (s.dur < 75 && s.arch !== 'race') return null;
    const ch = h >= 2.5 ? [60, 90] : h >= 1.25 ? [30, 60] : [20, 40];
    return {
      before: `${F.n(w * (h > 2 ? 2 : 1), 0)}–${F.n(w * (h > 2 ? 3 : 1.5), 0)} g Kohlenhydrate, 2 bis 3 Stunden vorher`,
      during: `${ch[0]}–${ch[1]} g Kohlenhydrate und 400–800 ml Flüssigkeit pro Stunde`,
      total: `Gesamt etwa ${F.n(ch[0] * h)}–${F.n(ch[1] * h)} g`,
      after: `${F.n(w)} g Kohlenhydrate und 25–35 g Eiweiß innerhalb von 2 Stunden`,
      note: h >= 2.5 ? 'Mengen über 60 g pro Stunde vorher im Training üben, Mischung aus Glukose und Fruktose nutzen.' : null,
    };
  };
  V.dayFood = (st, d) => st.food.days[d] || { items: [], water: 0 };
  V.eaten = (st, d) => V.nSum(V.dayFood(st, d).items.map(i => i.n));
  V.MEALS = { b: ['Frühstück', 'coffee'], l: ['Mittagessen', 'food'], d: ['Abendessen', 'plate'], s: ['Snacks', 'apple'] };
  /** Rezepte, die zu den offenen Tageszielen passen, mit passender Portionsgröße */
  V.suggest = (st, left, slot, n = 6, date = D.today()) => {
    const T = V.targets(st, date),
      cap = T.kcal * (slot === 's' ? 0.22 : 0.42),
      used = new Set(V.dayFood(st, date).items.map(i => i.ref)),
      kc = Math.max(150, Math.min(left.kcal, cap)),
      P = Math.max(0, Math.min(left.p, T.p * (slot === 's' ? 0.25 : 0.5))); // höchstens eine übliche Mahlzeit auf einmal
    return V.recipesFor(st, slot ? r => r.meals.includes(slot) : null)
      .map(r => {
        let best = null;
        for (const x of [0.5, 0.75, 1, 1.25, 1.5, 2]) {
          const k = r.n.kcal * x,
            pr = r.n.p * x,
            over = Math.max(0, k - kc) / kc,
            under = Math.max(0, kc - k) / kc,
            pd = P ? Math.max(0, P - pr) / Math.max(20, P) : 0,
            s = 100 - over * 130 - under * 34 - pd * 42 - (used.has(r.id) ? 14 : 0) - Math.abs(x - 1) * 4;
          if (!best || s > best.s) best = { r, x, s, kcal: k, p: pr };
        }
        return best;
      })
      .sort(V.by(a => -a.s))
      .slice(0, n);
  };

  /* ---------- Wochen-Essensplan ---------- */
  V.slotShare = m =>
    m <= 3 ? { b: 0.28, l: 0.36, d: 0.36 } : m === 4 ? { b: 0.25, l: 0.31, d: 0.31, s: 0.13 } : { b: 0.23, l: 0.29, d: 0.29, s: 0.19 };
  V.planMeals = (st, from, n = 7, seed = 1) => {
    const R = V.rng(V.hash(from) + seed * 7919),
      share = V.slotShare((st.profile.diet || {}).meals || 4),
      slots = Object.keys(share),
      all = V.recipesFor(st),
      out = {},
      hist = [];
    if (all.length < 4) return null;
    for (let i = 0; i < n; i++) {
      const d = D.add(from, i),
        T = V.targets(st, d),
        info = V.day(st, d),
        away = info.work.length > 0,
        big = T.type === 'long' || T.type === 'race';
      let best = null;
      const recent = new Set(hist.slice(-2).flat()),
        yD = hist.length ? V.last(hist) : [];
      const pool = Object.fromEntries(slots.map(s => [s, all.filter(r => r.meals.includes(s))]));
      if (slots.some(s => !pool[s].length)) return null;
      for (let k = 0; k < 260; k++) {
        const pick = slots.map(s => pool[s][Math.floor(R() * pool[s].length)]);
        if (new Set(pick.map(r => r.id)).size < pick.length) continue;
        const xs = pick.map((r, j) => clamp(round((T.kcal * share[slots[j]]) / r.n.kcal, 0.25), 0.5, 2.5)),
          kc = sum(pick, r => r.n.kcal * xs[pick.indexOf(r)]),
          pr = sum(pick, r => r.n.p * xs[pick.indexOf(r)]),
          cb = sum(pick, r => r.n.c * xs[pick.indexOf(r)]);
        let s =
          100 -
          (Math.abs(kc - T.kcal) / T.kcal) * 220 -
          (Math.max(0, T.p - pr) / T.p) * 120 -
          (Math.max(0, pr - T.p * 1.5) / T.p) * 30 -
          (Math.max(0, T.c * 0.85 - cb) / T.c) * 60;
        pick.forEach((r, j) => {
          const sl = slots[j];
          if (recent.has(r.id)) s -= sl === 'l' && yD[slots.indexOf('d')] === r.id && r.por >= 2 ? -9 : sl === 'b' ? 5 : 15;
          if (away && (sl === 'l' || sl === 'd') && r.tags.includes('mp')) s += 5;
          if (away && r.min > 35) s -= 5;
          if (big && r.tags.includes('pre')) s += 4;
          if (xs[j] > 1.75) s -= 12;
        });
        if (!best || s > best.s) best = { s, pick, xs };
      }
      out[d] = Object.fromEntries(slots.map((s, j) => [s, [{ id: V.uid('m'), r: best.pick[j].id, x: best.xs[j] }]]));
      hist.push(best.pick.map(r => r.id));
    }
    return out;
  };
  V.mealDay = (st, d) => {
    const m = st.mealplan[d] || {},
      L = [];
    for (const s of ['b', 'l', 'd', 's'])
      for (const e of m[s] || []) {
        const r = V.recipe(st, e.r);
        if (r) L.push({ ...e, slot: s, rec: r, n: V.nScale(r.n, e.x) });
      }
    return L;
  };
  V.STAPLE = new Set(['gewuerze', 'backp', 'olivenoel', 'rapsoel', 'sesamoel', 'leinoel', 'senf', 'honig', 'sojasauce', 'kakao', 'bruehe']);
  /** Einkaufsliste: gleiche Zutaten zusammengefasst, Vorrat abgezogen */
  V.shopping = (st, from, n = 7) => {
    const m = {};
    for (let i = 0; i < n; i++)
      for (const e of V.mealDay(st, D.add(from, i))) {
        if (e.done) continue;
        for (const z of e.rec.ing) {
          const k = z.id;
          m[k] = m[k] || { id: k, g: 0, from: new Set() };
          m[k].g += (z.g * e.x) / e.rec.por;
          m[k].from.add(e.rec.name);
        }
      }
    const pan = st.shop.pantry || {};
    return Object.values(m)
      .map(x => {
        const f = V.food(st, x.id),
          have = pan[x.id] || 0;
        const nd = x.g - have;
        return {
          id: x.id,
          f,
          g: x.g,
          have,
          need: nd > Math.max(3, x.g * 0.04) || !have ? Math.max(0, nd) : 0,
          from: [...x.from],
          staple: V.STAPLE.has(x.id),
        };
      })
      .filter(x => x.f)
      .sort(V.by(x => x.f.name));
  };
  V.amount = (f, g) => {
    if (['Stück', 'Zehe', 'Becher', 'Dose', 'Stange', 'Filet'].includes(f.porName) && f.por) {
      const n = g / f.por;
      return `${F.n(n < 1 ? round(n, 0.5) || 0.5 : n > 12 ? Math.ceil(n) : round(n, 0.5), 1)} ${f.porName}${f.id === 'zitrone' || f.porName === 'Stück' || n <= 1.05 ? '' : f.porName === 'Dose' ? 'n' : f.porName === 'Zehe' ? 'n' : f.porName === 'Filet' ? 's' : f.porName === 'Stange' ? 'n' : ''} (${F.n(round(g, g < 50 ? 1 : 5))} g)`;
    }
    const u = f.cat === 'drink' || ['milch', 'haferdr', 'sojadr', 'kokosm', 'bruehe'].includes(f.id) ? 'ml' : 'g';
    return g >= 1000 ? `${F.n(g / 1000, 2)} ${u === 'ml' ? 'l' : 'kg'}` : `${F.n(g < 20 ? Math.max(1, Math.round(g)) : round(g, 5))} ${u}`;
  };

  /* ---------- Kraft: Rekorde und Steigerung ---------- */
  V.e1 = (w, r, rir = 0) => w * (1 + Math.min(12, r + (rir || 0)) / 30);
  V.exHist = V.memo(log => {
    const m = {};
    for (const l of log)
      for (const e of l.ex || []) {
        const S = (e.sets || []).filter(s => s.done !== false && s.r > 0);
        if (!S.length) continue;
        (m[e.id] = m[e.id] || []).push({
          date: l.date,
          log: l.id,
          sets: S,
          vol: sum(S, s => (s.w || 0) * s.r),
          top: Math.max(...S.map(s => s.w || 0)),
          e1: Math.max(...S.map(s => V.e1(s.w || 0, s.r, s.rir))),
          reps: Math.max(...S.map(s => s.r)),
        });
      }
    for (const k in m) m[k].sort(V.by(x => x.date));
    return m;
  });
  V.suggestLoad = (st, id, T) => {
    const ex = V.ex(id),
      H = V.exHist(st.log)[id] || [],
      L = V.last(H),
      step = ['squat', 'hinge'].includes(ex.pat) ? 5 : ['iso', 'calf'].includes(ex.pat) ? 1 : 2.5;
    if (ex.unit !== 'r')
      return {
        w: null,
        r: L ? Math.min(T.hi, L.reps + (ex.unit === 's' ? 5 : 20)) : T.lo,
        why: L ? 'Etwas länger als beim letzten Mal' : 'Erste Aufzeichnung, taste dich heran',
      };
    if (!L) {
      const s = (st.profile.perf || {}).strength || {},
        max = {
          squat: s.squat,
          bench: s.bench,
          deadlift: s.dead,
          frontsquat: s.squat && s.squat * 0.8,
          benchdb: s.bench && s.bench * 0.36,
          rdl: s.dead && s.dead * 0.75,
          ohp: s.bench && s.bench * 0.62,
        }[id];
      if (max)
        return {
          w: round(max / (1 + (T.hi + T.rir) / 30), 2.5),
          r: T.lo,
          why: `Aus deiner Bestleistung von ${V.U.kg(max)} abgeleitet, bewusst vorsichtig`,
        };
      const own = ex.gear.filter(g => V.gearOf(st.profile).includes(g));
      if (ex.gear.includes('band') && own.every(g => g === 'band'))
        return { w: 0, r: T.lo, why: `Nimm ein Band, mit dem du ${T.hi} Wiederholungen schaffst und noch ${T.rir} in Reserve hast` };
      if (!ex.gear.some(g => ['barbell', 'dumbbell', 'kettlebell', 'cable', 'machine', 'ball', 'sled'].includes(g)))
        return {
          w: 0,
          r: T.lo,
          why: `Mit Körpergewicht beginnen. Schaffst du keine ${T.lo} sauberen Wiederholungen, tausche gegen eine leichtere Übung`,
        };
      return { w: null, r: T.lo, why: `Wähle ein Gewicht, mit dem du ${T.hi} Wiederholungen schaffst und noch ${T.rir} in Reserve hast` };
    }
    if (!L.top) return { w: 0, r: Math.min(T.hi, L.reps + 1), why: `Letztes Mal ${L.reps} Wiederholungen, heute eine mehr` };
    const S = L.sets.filter(s => s.w === L.top),
      minR = Math.min(...S.map(s => s.r)),
      rir = Math.min(...S.map(s => s.rir ?? 2)),
      P = H[H.length - 2];
    if (minR >= T.hi && rir >= T.rir - 1)
      return {
        w: round(L.top + Math.max(step, 0), step >= 2.5 ? 2.5 : 1),
        r: T.lo,
        why: `Alle Sätze mit ${minR} Wiederholungen geschafft, deshalb ${F.n(step, 1)} kg mehr`,
        up: 1,
      };
    if (minR < T.lo && P && P.top >= L.top && Math.min(...P.sets.filter(s => s.w === P.top).map(s => s.r)) < T.lo)
      return { w: round(L.top * 0.95, 2.5), r: T.lo, why: 'Zweimal unter dem Zielbereich, 5\u00a0% weniger und sauber neu aufbauen', down: 1 };
    return { w: L.top, r: clamp(minR + 1, T.lo, T.hi), why: `Gleiches Gewicht wie am ${F.dm(L.date)}, Ziel ist eine Wiederholung mehr` };
  };
  V.prs = V.memo(log => {
    const H = V.exHist(log),
      str = Object.entries(H)
        .filter(([id, h]) => V.ex(id).unit === 'r' && h.some(x => x.top > 0))
        .map(([id, h]) => {
          let b = h[0],
            p = null;
          for (const x of h)
            if (x.e1 > b.e1) {
              p = b;
              b = x;
            }
          const s = b.sets.slice().sort(V.by(q => -V.e1(q.w, q.r, q.rir)))[0];
          return { id, name: V.exName(id), e1: b.e1, w: s.w, r: s.r, date: b.date, gain: p ? b.e1 - h[0].e1 : 0, n: h.length };
        })
        .sort(V.by(x => -x.n));
    const runs = log.filter(l => l.sport === 'run' && l.dist),
      best = km => {
        let b = null;
        for (const l of runs)
          if (l.dist >= km * 0.98) {
            const pc = (l.dur * 60) / l.dist;
            if (!b || pc < b.pace) b = { pace: pc, date: l.date, time: pc * km };
          }
        return b;
      },
      mx = (sp, k) => {
        let b = null;
        for (const l of log) if (l.sport === sp && l[k] && (!b || l[k] > b[k])) b = l;
        return b;
      };
    const e = [];
    for (const [km, n] of [
      [5, '5 km'],
      [10, '10 km'],
      [21.0975, 'Halbmarathon'],
    ]) {
      const b = best(km);
      if (b) e.push({ name: n, sport: 'run', val: F.sec(b.time), sub: V.U.pace(b.pace), date: b.date });
    }
    const lr = mx('run', 'dist'),
      lb = mx('bike', 'dist'),
      ls = mx('swim', 'dist'),
      wb = log.filter(l => l.sport === 'bike' && l.watts && l.dur >= 40).sort(V.by(l => -l.watts))[0];
    if (lr) e.push({ name: 'Längster Lauf', sport: 'run', val: V.U.km(lr.dist), date: lr.date });
    if (lb) e.push({ name: 'Längste Radfahrt', sport: 'bike', val: V.U.km(lb.dist), date: lb.date });
    if (wb) e.push({ name: 'Beste Leistung ab 40 min', sport: 'bike', val: F.n(wb.watts) + ' W', date: wb.date });
    if (ls) e.push({ name: 'Weiteste Schwimmstrecke', sport: 'swim', val: F.n(ls.dist * 1000) + ' m', date: ls.date });
    return { str, end: e };
  });
  /** Muskelreiz: gewichtete Sätze je Muskelgruppe im Zeitraum */
  V.muscleSets = (st, from, to = D.today()) => {
    const m = {};
    for (const l of st.log)
      if (l.date >= from && l.date <= to)
        for (const e of l.ex || []) {
          const n = (e.sets || []).filter(s => s.done !== false).length,
            x = V.ex(e.id);
          if (x.pat === 'mob') continue;
          for (const k of x.m1) m[k] = (m[k] || 0) + n;
          for (const k of x.m2) m[k] = (m[k] || 0) + n * 0.5;
        }
    return m;
  };

  /* ---------- Reihen und Prognosen ---------- */
  V.linreg = pts => {
    const n = pts.length;
    if (n < 4) return null;
    const mx = avg(pts, p => p[0]),
      my = avg(pts, p => p[1]),
      sxx = sum(pts, p => (p[0] - mx) ** 2);
    if (!sxx) return null;
    const b = sum(pts, p => (p[0] - mx) * (p[1] - my)) / sxx,
      a = my - b * mx,
      se = Math.sqrt(sum(pts, p => (p[1] - a - b * p[0]) ** 2) / Math.max(1, n - 2)) / Math.sqrt(sxx);
    return { a, b, se, at: x => a + b * x };
  };
  V.weightTrend = (st, days = 35) => {
    const t = D.today(),
      v = st.body.filter(b => b.w && b.date >= D.add(t, -days)).map(b => [D.diff(t, b.date), b.w]),
      r = V.linreg(v);
    return r ? { now: r.at(0), week: r.b * 7, lo: (r.b - 2 * r.se) * 7, hi: (r.b + 2 * r.se) * 7, n: v.length } : null;
  };
  V.RANGES = [
    ['7', '7 T', 7],
    ['30', '30 T', 30],
    ['90', '90 T', 90],
    ['182', '6 M', 182],
    ['365', '1 J', 365],
    ['all', 'Gesamt', 0],
  ];
  V.firstDate = V.memo((log, rec, body, food) => {
    let m = D.today();
    for (const l of log) if (l.date < m) m = l.date;
    for (const k in rec) if (k < m) m = k;
    for (const b of body) if (b.date < m) m = b.date;
    for (const k in food) if (k < m) m = k;
    return m;
  });
  /** Zeitachse für Diagramme: Tage, Wochen oder Monate je nach Zeitraum */
  V.buckets = (st, range) => {
    const t = D.today(),
      first = V.firstDate(st.log, st.rec, st.body, st.food.days),
      n = range || Math.max(7, D.diff(first, t) + 1),
      from = D.add(t, -(n - 1));
    if (n <= 31) return D.range(from, n).map(d => ({ from: d, to: d, l: n <= 7 ? F.wd(d) : F.dm(d), full: F.wdm(d) }));
    if (n <= 190) {
      const o = [];
      for (let m = D.mon(from); m <= t; m = D.add(m, 7)) o.push({ from: m, to: D.add(m, 6), l: F.dm(m), full: `KW ${D.week(m)}, ab ${F.dm(m)}` });
      return o;
    }
    const o = [];
    for (let m = D.first(from); m <= t; m = D.addMonths(m, 1))
      o.push({
        from: m,
        to: D.add(D.addMonths(m, 1), -1),
        l: V.MON3[+m.slice(5, 7) - 1].replace('.', ''),
        full: V.MONTHS[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4),
      });
    return o;
  };
  V.consistency = (st, from, to) => {
    let pl = 0,
      dn = 0;
    for (const s of st.plan.sessions)
      if (s.date >= from && s.date <= to && s.arch !== 'mob' && !(s.status !== 'done' && (s.ill || V.sickOn(st, s.date)))) {
        if (s.status === 'done') {
          pl++;
          dn++;
        } else if (s.status === 'skipped' || s.date < D.today()) pl++;
      }
    return { pl, dn, pct: pl ? Math.round((dn / pl) * 100) : null };
  };
  V.weekSum = (st, mon) => {
    const to = D.add(mon, 6),
      L = st.log.filter(l => l.date >= mon && l.date <= to),
      S = st.plan.sessions.filter(s => s.date >= mon && s.date <= to && s.status !== 'skipped');
    return {
      logs: L,
      sessions: S,
      doneMin: sum(L, l => l.dur),
      planMin: sum(S, s => s.dur),
      done: S.filter(s => s.status === 'done').length,
      n: S.length,
      load: sum(L, l => l.load),
      km: {
        run: sum(
          L.filter(l => l.sport === 'run'),
          l => l.dist,
        ),
        bike: sum(
          L.filter(l => l.sport === 'bike'),
          l => l.dist,
        ),
        swim: sum(
          L.filter(l => l.sport === 'swim'),
          l => l.dist,
        ),
      },
      vol: sum(L, l => l.vol),
    };
  };
  /** Zielfortschritt: nur messbare Ziele mit vorhandenen Daten */
  V.goalProgress = st => {
    const g = st.profile.goals || {},
      t = g.targets || {},
      out = [],
      first = k => {
        const x = st.body.filter(b => b[k] != null).sort(V.by(b => b.date))[0];
        return x ? x[k] : null;
      };
    const w = V.weightAt(st);
    if (t.weight) {
      const s = (g.start && g.start.weight) || first('w') || st.profile.weight;
      const tr = V.weightTrend(st),
        rest = t.weight - w;
      let eta = null;
      if (tr && Math.abs(rest) > 0.3 && Math.sign(tr.week) === Math.sign(rest) && Math.abs(tr.week) > 0.05)
        eta = D.add(D.today(), Math.round((rest / tr.week) * 7));
      out.push({
        id: 'w',
        name: 'Zielgewicht',
        from: s,
        now: w,
        to: t.weight,
        fmt: x => V.U.kg(x),
        pct: s === t.weight ? 100 : clamp(((s - w) / (s - t.weight)) * 100, 0, 100),
        eta,
        dir: t.weight < s ? -1 : 1,
      });
    }
    if (t.bodyfat) {
      const n = V.bodyLast(st, 'bf'),
        s = first('bf');
      if (n && s)
        out.push({
          id: 'bf',
          name: 'Körperfettanteil',
          from: s,
          now: n,
          to: t.bodyfat,
          fmt: x => F.n(x, 1) + ' %',
          pct: clamp(((s - n) / (s - t.bodyfat)) * 100, 0, 100),
        });
    }
    const H = V.exHist(st.log);
    for (const [k, id, n] of [
      ['squat', 'squat', 'Kniebeuge'],
      ['bench', 'bench', 'Bankdrücken'],
      ['dead', 'deadlift', 'Kreuzheben'],
    ])
      if (t[k]) {
        const h = H[id],
          now = h ? Math.max(...h.slice(-6).map(x => x.e1)) : (st.profile.perf.strength || {})[k],
          s = h ? h[0].e1 : now;
        if (now)
          out.push({
            id: k,
            name: n + ' (1RM geschätzt)',
            from: s,
            now,
            to: t[k],
            fmt: x => V.U.kg(x, 0),
            pct: clamp(s >= t[k] ? 100 : ((now - s) / (t[k] - s)) * 100, 0, 100),
          });
      }
    const e = V.mainEvent(st);
    if (e && e.goal) {
      const pr = V.predict(st, e);
      if (pr.mid)
        out.push({ id: 'ev', name: e.name, now: pr.mid, to: e.goal, fmt: F.hsec, pct: clamp((e.goal / pr.mid) * 100, 0, 100), ev: e, pred: pr });
    }
    return out;
  };

  /* ---------- Dein Coach: regelbasierte Hinweise für heute ---------- */
  V.hints = (st, now = V.now()) => {
    const d = D.iso(now),
      min = now.getHours() * 60 + now.getMinutes(),
      o = [],
      on = st.settings.hints || {},
      i = V.day(st, d),
      R = V.readiness(st, d),
      P = st.plan.sessions.filter(s => s.date === d && s.status === 'planned'),
      S = P.filter(s => !V.gone(st, s, now)),
      tm = st.plan.sessions.filter(s => s.date === D.add(d, 1) && s.status === 'planned'),
      T = V.targets(st, d),
      E = V.eaten(st, d),
      left = { kcal: T.kcal - E.kcal, p: T.p - E.p },
      sick = V.sickOn(st, d);
    const put = (id, cat, prio, icon, text, why, act) => {
      if (on[cat] !== false && !(st.ui.dismissed || {})[d + id]) o.push({ id, cat, prio, icon, text, why, act });
    };
    const un = st.cal.filter(e => e.ok === false && e.date >= d).length;
    if (un)
      put(
        'confirm',
        'shift',
        96,
        'calcheck',
        `${un} erkannte ${un === 1 ? 'Termin wartet' : 'Termine warten'} auf deine Bestätigung.`,
        'Unbestätigte Termine fließen nicht in die Planung ein.',
        { t: 'Prüfen', go: 'roster' },
      );
    const pc = V.phonePending && V.phonePending(st);
    if (pc)
      put(
        'phone',
        'shift',
        97,
        'calcheck',
        pc.some(r => r.old && r.old.length) ? 'Dein Kalender hat sich geändert.' : 'Dein Dienstplan aus dem Kalender liegt bereit.',
        `${V.phoneText(pc, st.types)}. Übernommen wird nur, was du bestätigst.`,
        { t: 'Prüfen', go: 'phone' },
      );
    const sn = V.stravaNews && V.stravaNews(st);
    if (sn)
      put(
        'strava',
        'training',
        93,
        'download',
        `${sn.n} ${sn.n === 1 ? 'neues Training' : 'neue Trainings'} in Strava.`,
        `Zuletzt „${sn.t}“ am ${F.wdm(sn.d)}. Du wählst aus, was übernommen wird.`,
        { t: 'Prüfen', go: 'strava' },
      );
    const cf = V.replan(st, d, 14);
    if (cf.length)
      put(
        'conflict',
        'shift',
        95,
        'calx',
        `${cf.length} ${cf.length === 1 ? 'Einheit passt' : 'Einheiten passen'} nicht mehr zu ${cf.every(x => x.kit) ? 'deiner Ausrüstung' : 'deinem Kalender'}.`,
        `${cf[0].title}: ${cf[0].reason}`,
        { t: 'Vorschlag ansehen', go: 'replan' },
      );
    const ms = V.missed(st, d);
    if (ms.length)
      put(
        'missed',
        'training',
        80,
        'history',
        ms.length === 1
          ? `${ms[0].title} ist ausgefallen. ${ms[0].a === 'move' ? `Nachholen passt am ${F.wdm(ms[0].date)}.` : 'Auslassen ist hier die bessere Wahl.'}`
          : `${ms.length} Einheiten sind ausgefallen.`,
        'VITALIS verschiebt nichts von selbst. Schlüsseleinheiten werden nur nachgeholt, wenn genug Abstand bleibt.',
        { t: 'Entscheiden', go: 'missed' },
      );
    const pu = !i.ill && V.pulseUp(st, d);
    if (pu)
      put(
        'pulse',
        'recovery',
        94,
        'hbeat',
        `Dein Ruhepuls liegt ${pu} Schläge über deinem Mittel.`,
        'Das kann ein beginnender Infekt sein, aber auch Stress, Alkohol oder wenig Schlaf. Trainiere heute höchstens locker und beobachte dich.',
        { t: 'Krank melden', go: 'ill' },
      );
    if (i.back && !i.ill)
      put(
        'back',
        'training',
        64,
        'tup',
        'Die erste Woche nach deinem Wiedereinstieg.',
        'VITALIS plant noch mit weniger Umfang, höchstens einer Einheit am Tag und in den ersten drei Tagen nichts Langes oder Intensives. Fühlst du dich danach schlechter, mach einen Schritt zurück.',
      );
    if (i.endsNight && min < V.rel(i.sleepIn.e, d) + 60)
      put(
        'night',
        'sleep',
        92,
        'bed',
        `Nach deiner Nachtschicht zählt zuerst Schlaf, am besten bis etwa ${V.mh(i.sleepIn.e)} Uhr.`,
        `Dienstende ${i.endsNight.end} Uhr am heutigen Tag, dazu Heimweg und Zeit zum Herunterfahren.`,
      );
    if (R.score == null && min > 240)
      put(
        'checkin',
        'recovery',
        90,
        'clip',
        'Starte mit dem Morgen-Check-in, das dauert 20 Sekunden.',
        'Ohne Werte von heute kann VITALIS deine Tagesform nicht einschätzen.',
        { t: 'Check-in', go: 'checkin' },
      );
    else if (V.halfDay(st.rec[d]) && min > 240)
      put(
        'feel',
        'recovery',
        74,
        'clip',
        'Deine Nacht ist schon da. Ergänze kurz, wie du dich fühlst.',
        'Muskelkater, Erschöpfung und Stress misst keine Uhr. Sie zählen mit in die Readiness.',
        { t: 'Ergänzen', go: 'checkin' },
      );
    if (S.length) {
      const s = S.slice().sort((a, b) => (a.prio || 3) - (b.prio || 3))[0],
        adv = V.dayAdvice(st, d);
      const c = V.conflict(st, s);
      if (adv.easier && !c) put('easier', 'recovery', 88, 'hbeat', adv.t + '.', adv.x, { t: 'Anpassen', go: 'easier', id: adv.easier.id });
      else if (!c && R.score != null && s.key)
        put(
          'key',
          'training',
          74,
          'target2',
          `Deine Schlüsseleinheit heute: ${s.title}.`,
          `${V.arch(s.arch).why} Readiness ${R.score}: ${R.label}.`,
          { t: 'Ansehen', go: 'session', id: s.id },
        );
      else if (!c && s.int === 'easy')
        put(
          'easy',
          'training',
          58,
          'run',
          `Heute ist eine lockere Einheit sinnvoll: ${s.title}, ${s.dur} min.`,
          `${V.arch(s.arch).why} So bleibst du für die nächste intensive Einheit frisch.`,
          { t: 'Ansehen', go: 'session', id: s.id },
        );
      if (i.work.length && i.openMin < 75 && V.openLeft(i) >= 20 && !c)
        put(
          'window',
          'shift',
          66,
          'clock',
          `Dein Dienstplan lässt heute rund ${round(i.openMin, 5)} Minuten Training zu.`,
          `${V.dutyText(i)}, freies Fenster ${V.winText(i)}.`,
          { t: 'Tag ansehen', go: 'day' },
        );
    } else if (!P.length && !st.log.some(l => l.date === d) && !cf.length && !i.ill)
      put(
        'rest',
        'recovery',
        40,
        'sofa',
        'Heute ist ein Ruhetag. Anpassung passiert in der Pause.',
        i.endsNight ? 'Nach dem Nachtdienst ist Erholung bewusst eingeplant.' : 'Dein Plan sieht mindestens einen freien Tag pro Woche vor.',
        { t: 'Mobility', go: 'routine', id: 'mob10' },
      );
    const nk = tm.find(s => s.key);
    if (nk)
      put(
        'tomorrow',
        'training',
        min > 900 ? 72 : 50,
        'flag',
        `Morgen steht an: ${nk.title}, ${nk.dur} min um ${nk.start} Uhr.`,
        nk.dur >= 100
          ? 'Iss heute Abend kohlenhydratreich und plane die Verpflegung für unterwegs.'
          : 'Eine intensive Einheit heute würde sie stören, geh rechtzeitig schlafen.',
        { t: 'Ansehen', go: 'session', id: nk.id },
      );
    if (!sick && min > 960 && (min < 1320 || i.startsNight) && left.p > 18 && V.dayFood(st, d).items.length) {
      const sg = V.suggest(st, { kcal: Math.max(250, left.kcal), p: left.p }, null, 1, d)[0];
      put(
        'protein',
        'nutrition',
        70,
        'meat',
        `Du hast noch ${F.n(left.p)} g Protein offen.`,
        sg ? `Passt dazu: ${sg.r.name}, ${F.n(sg.p)} g Protein.` : `Ziel ${T.p} g, bisher ${F.n(E.p)} g.`,
        { t: 'Rezepte', go: 'suggest' },
      );
    }
    if (!sick && !V.dayFood(st, d).items.length && min > 780)
      put(
        'log',
        'nutrition',
        45,
        'food',
        'Für heute ist noch keine Mahlzeit eingetragen.',
        `Dein Ziel sind ${F.n(T.kcal)} kcal und ${T.p} g Protein.`,
        { t: 'Eintragen', go: 'food' },
      );
    const wt = V.dayFood(st, d).water || 0,
      exp = T.water * clamp((min - 420) / 840, 0, 1);
    if (min > 600 && min < 1320 && exp - wt > 600)
      put(
        'water',
        'water',
        52,
        'drop',
        `Trink noch etwas: ${F.n(wt / 1000, 1)} von ${F.n(T.water / 1000, 1)} l.`,
        'Richtwert aus 30 ml pro kg Körpergewicht plus 600 ml je Trainingsstunde.',
        { t: '+250 ml', go: 'water' },
      );
    const e = V.mainEvent(st, d);
    if (e) {
      const n = D.diff(d, e.date),
        T2 = V.EVENTS[e.type];
      if (n <= T2.t * 7 && n > 0)
        put(
          'taper',
          'event',
          78,
          'trophy',
          `Noch ${n} ${n === 1 ? 'Tag' : 'Tage'} bis ${e.name}. Jetzt zählt Frische.`,
          'Im Tapering sinkt der Umfang, die Form steigt durch Erholung.',
          { t: 'Wettkampf', go: 'event', id: e.id },
        );
      else if ([200, 150, 100, 75, 50, 30].includes(n))
        put('count', 'event', 60, 'trophy', `Noch ${n} Tage bis ${e.name}.`, `Aktuelle Phase: ${V.PHASES[V.phaseNow(st, d)].name}.`, {
          t: 'Wettkampf',
          go: 'event',
          id: e.id,
        });
    }
    const L = V.loadState(st, d, true);
    if (L.ratio > 1.45)
      put(
        'spike',
        'recovery',
        68,
        'tup',
        'Deine Belastung liegt deutlich über dem 4-Wochen-Schnitt.',
        `Letzte 7 Tage ${F.n(L.ratio * 100)}\u00a0% deines üblichen Niveaus. Plane eine ruhigere Woche ein.`,
        { t: 'Belastung', go: 'load' },
      );
    if (i.nap && min < V.rel(i.nap.s, d) + 30)
      put(
        'nap',
        'sleep',
        56,
        'nap',
        `Vor dem ersten Nachtdienst hilft ein Vorschlaf, etwa ${V.mh(i.nap.s)}–${V.mh(i.nap.e)} Uhr.`,
        `Dienstbeginn ${i.startsNight.start} Uhr, Ende morgen ${i.startsNight.end} Uhr.`,
      );
    return o.sort(V.by(h => -h.prio));
  };
})();
