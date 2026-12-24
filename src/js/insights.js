/* VITALIS – Insights: Statistiken nach Bereich und Zeitraum, Rekorde, Ziele mit Prognose, Monatsbericht, Körperwerte */
(() => {
  const { useState, useMemo } = React,
    { html, ui, F, D, U, nav } = V,
    { Icon, Btn, IB, Item, Pill, Big, Head, Ticks, Sheet, Page, Seg, Chips } = ui;
  const inB = (L, b) => L.filter(l => l.date >= b.from && l.date <= b.to);
  const prev = (st, n, f) => {
    const t = D.today(),
      a = D.add(t, -(n - 1));
    return [f(a, t), f(D.add(a, -n), D.add(a, -1))];
  };
  const delta = (a, b, up = true, fmt = x => F.n(x) + ' %') => {
    if (!b || a == null) return null;
    const p = ((a - b) / Math.abs(b)) * 100;
    return Math.abs(p) < 1
      ? { d: 'wie zuvor', dt: 'mu2' }
      : { d: `${p > 0 ? '+' : '−'}${fmt(Math.abs(p))} zum Zeitraum davor`, dt: p > 0 === up ? 'li' : 'or' };
  };
  const lastOf = data => {
    for (let i = data.length - 1; i >= 0; i--) if (data[i].v != null) return data[i].v;
    return null;
  };
  /* VO2max-Schätzung nach Daniels/Gilbert aus einer Laufbestzeit */
  V.vdot = (km, sec) => {
    const t = sec / 60,
      v = (km * 1000) / t,
      o = -4.6 + 0.182258 * v + 0.000104 * v * v,
      p = 0.8 + 0.1894393 * Math.exp(-0.012778 * t) + 0.2989558 * Math.exp(-0.1932605 * t);
    return o / p;
  };

  /* ---------- Überblick ---------- */
  const Heat = ({ st }) => {
    const t = D.today(),
      n = 26,
      s = D.add(D.mon(t), -(n - 1) * 7),
      m = V.dayLoads(st.log),
      mx = 620;
    return html`<div class="col g8"><div class="heat" role="img" aria-label="Trainingstage der letzten 26 Wochen">${Array.from(
      { length: n * 7 },
      (_, i) => {
        const d = D.add(s, i),
          v = m[d] || 0;
        return html`<i key=${d} title=${`${F.wdm(d)}: ${v ? 'Belastung ' + v : 'kein Training'}`} style=${{ background: v ? 'var(--c-lime)' : undefined, opacity: d > t ? 0.25 : v ? 0.28 + 0.72 * Math.min(1, v / mx) : 1 }}></i>`;
      },
    )}</div><div class="row sb xs mu2"><span>${F.dm(s)}</span><span>heute</span></div></div>`;
  };
  const Goals = ({ st }) => {
    const G = V.goalProgress(st),
      H = V.exHist(st.log),
      t = D.today(),
      eta = g => {
        if (g.id === 'w')
          return g.eta
            ? `Beim Tempo der letzten fünf Wochen erreichst du es etwa am ${F.date(g.eta)}.`
            : Math.abs(g.now - g.to) < 0.3
              ? 'Ziel erreicht.'
              : 'Aus den letzten Wochen ergibt sich keine klare Richtung.';
        const id = { squat: 'squat', bench: 'bench', dead: 'deadlift' }[g.id];
        if (id) {
          const p = (H[id] || []).slice(-14).map(x => [D.diff(t, x.date), x.e1]),
            r = V.linreg(p);
          if (g.now >= g.to) return 'Ziel erreicht.';
          if (!r || r.b <= 0.002) return 'Zurzeit kein messbarer Anstieg. Mehr Sätze oder eine Entlastungswoche können helfen.';
          const n = Math.round((g.to - g.now) / r.b);
          return n > 700
            ? 'Beim aktuellen Tempo dauert es länger als zwei Jahre.'
            : `Beim aktuellen Tempo etwa am ${F.dml(D.add(t, n))} ${D.add(t, n).slice(0, 4)}.`;
        }
        if (g.ev) {
          const df = g.pred.mid - g.to;
          return df <= 0
            ? 'Mit deinen heutigen Leistungsdaten ist die Zielzeit erreichbar.'
            : `Heute fehlen etwa ${F.dur(df / 60)}. Bis zum Wettkampf bleiben ${D.diff(t, g.ev.date)} Tage.`;
        }
        return '';
      };
    return html`<section class="col g12"><${Head} t="Ziele und Prognosen" a="Ändern" onA=${() => nav.push('edit', { sec: 'goals' })}/>${G.length ? html`<div class="card ls">${G.map(g => html`<div key=${g.id} class="col g8" style=${{ padding: '14px 0' }}><div class="row sb g8"><span class="md">${g.name}</span><span class="tn sm"><span class="md">${g.fmt(g.now)}</span><span class="mu"> → ${g.fmt(g.to)}</span></span></div><${Ticks} p=${g.pct}/><p class="sm mu">${eta(g)}</p></div>`)}</div><p class="xs mu2">Prognosen schreiben den bisherigen Verlauf fort. Sie sind eine Orientierung und keine Zusage.</p>` : html`<div class="card"><${ui.Empty} icon="target" t="Noch kein messbares Ziel" x="Hinterlege ein Zielgewicht, einen Kraftwert oder eine Zielzeit, dann erscheint hier dein Fortschritt." a="Ziele festlegen" onA=${() => nav.push('edit', { sec: 'goals' })}/></div>`}</section>`;
  };
  const Over = ({ st, n }) => {
    const B = V.buckets(st, n),
      SP = [
        ['run', 'Laufen', 'c-lime'],
        ['bike', 'Rad', 'orange'],
        ['swim', 'Schwimmen', 'blue'],
        ['strength', 'Kraft', 'ink'],
      ],
      oth = l => !SP.some(s => s[0] === l.sport),
      k = n && n <= 31 ? 1 : 60,
      data = B.map(b => {
        const L = inB(st.log, b);
        return {
          ...b,
          v: [
            ...SP.map(
              s =>
                V.sum(
                  L.filter(l => l.sport === s[0]),
                  l => l.dur,
                ) / 60,
            ),
            V.sum(L.filter(oth), l => l.dur) / 60,
          ],
        };
      }),
      SS = [...SP.map(s => ({ name: s[1], c: s[2], type: 'bar' })), { name: 'Sonstiges', c: 'ink3', type: 'bar' }],
      use = SS.map((_, i) => data.some(d => d.v[i] > 0)),
      S2 = SS.filter((_, i) => use[i]),
      d2 = data.map(d => ({ ...d, v: d.v.filter((_, i) => use[i]) })),
      N = n || Math.max(7, D.diff(V.firstDate(st.log, st.rec, st.body, st.food.days), D.today()) + 1),
      [a, b] = prev(st, N, (x, y) => {
        const L = inB(st.log, { from: x, to: y });
        return { h: V.sum(L, l => l.dur) / 60, c: L.length, l: V.sum(L, l => l.load) };
      }),
      cons = V.consistency(st, D.add(D.today(), -Math.min(N, 90) + 1), D.today()),
      P = V.prs(st.log);
    void k;
    return html`<div class="col g24"><div class="card"><div class="grid3"><${ui.Stat} l="Trainingszeit" v=${F.n(a.h, 1)} u="h" ...${(n && delta(a.h, b.h)) || {}}/><${ui.Stat} l="Einheiten" v=${a.c} ...${(n && delta(a.c, b.c)) || {}}/><${ui.Stat} l="Plan erfüllt" v=${cons.pct ?? '–'} u=${cons.pct != null ? '%' : ''} d=${cons.pl ? `${cons.dn} von ${cons.pl} geplanten` : 'noch kein Plan'}/></div></div>
    <div class="two"><div class="col"><${ui.ChartCard} t="Trainingszeit nach Sportart" data=${d2} series=${S2} stack fmt=${x => F.n(x, 1) + ' h'} h=${190}/><section class="card col g12"><h3 class="h3">Konstanz, 26 Wochen</h3><${Heat} st=${st}/></section></div>
      <div class="col"><${Goals} st=${st}/><section class="col g12"><${Head} t="Rekorde" a="Alle" onA=${() => nav.push('records')}/>${P.str.length + P.end.length ? html`<div class="card ls">${[...P.end.slice(0, 2).map(x => ({ i: V.sport(x.sport).icon, t: x.name, v: x.val, d: x.date })), ...P.str.slice(0, 3).map(x => ({ i: 'strength', t: x.name, v: `${U.kg(x.w)} × ${x.r}`, d: x.date }))].map(x => html`<${Item} key=${x.t} tight icon=${x.i} t=${x.t} s=${F.date(x.d)} r=${html`<span class="md">${x.v}</span>`}/>`)}</div>` : html`<p class="sm mu">Rekorde entstehen automatisch aus deinen Trainings.</p>`}</section><${Btn} icon="report" w onClick=${() => nav.push('report', { m: D.today() })}>Monatsbericht öffnen<//></div></div></div>`;
  };
  V.views.records = () => {
    const st = V.useSt(),
      P = V.prs(st.log);
    return html`<${Page} t="Persönliche Rekorde" narrow>${!P.str.length && !P.end.length && html`<div class="card"><${ui.Empty} icon="medal" t="Noch keine Rekorde" x="Schließe Trainings mit Strecke, Zeit oder Gewicht ab."/></div>`}${P.end.length > 0 && html`<section class="col g12"><${Head} t="Ausdauer"/><div class="card ls">${P.end.map(x => html`<${Item} key=${x.name} icon=${V.sport(x.sport).icon} tone=${ui.sportTone(x.sport)} t=${x.name} s=${F.date(x.date)} r=${html`<span class="col"><span class="md">${x.val}</span>${x.sub && html`<span class="xs mu">${x.sub}</span>`}</span>`}/>`)}</div><p class="xs mu2">Streckenbestzeiten sind aus der Durchschnittspace kompletter Einheiten hochgerechnet.</p></section>`}${P.str.length > 0 && html`<section class="col g12"><${Head} t="Kraft"/><div class="card ls">${P.str.map(x => html`<button key=${x.id} type="button" class="it" onClick=${() => nav.push('exercise', { id: x.id })}><${ui.Fig} id=${x.id}/><span class="f1 col g2"><span class="md">${x.name}</span><span class="sm mu">${F.date(x.date)}${x.gain > 0.5 ? `, ${U.kg(x.gain, 0)} mehr als zu Beginn` : ''}</span></span><span class="col fn" style=${{ textAlign: 'right' }}><span class="md tn">${x.w ? U.kg(x.w) + ' × ' : ''}${x.r}</span><span class="xs mu tn">1RM etwa ${U.kg(x.e1, 0)}</span></span></button>`)}</div></section>`}<//>`;
  };

  /* ---------- Kraft ---------- */
  const Strength = ({ st, n }) => {
    const B = V.buckets(st, n),
      P = V.prs(st.log).str,
      H = V.exHist(st.log),
      [ex, setEx] = useState(P[0] ? P[0].id : null),
      from = B[0].from,
      ms = V.muscleSets(st, from),
      wk = Math.max(1, (D.diff(from, D.today()) + 1) / 7),
      per = Object.fromEntries(Object.entries(ms).map(([k, v]) => [k, v / wk])),
      mx = Math.max(10, ...Object.values(per)),
      vol = B.map(b => ({ ...b, v: U.w(V.sum(inB(st.log, b), l => l.vol)) || 0 })),
      h = ex ? (H[ex] || []).filter(x => x.date >= from) : [],
      reps = B.map(b => ({
        ...b,
        v: V.sum(
          inB(st.log, b)
            .flatMap(l => l.ex || [])
            .flatMap(e => e.sets),
          s => s.r,
        ),
      }));
    if (!P.length)
      return html`<div class="card"><${ui.Empty} icon="strength" t="Noch keine Kraftdaten" x="Protokolliere ein Krafttraining mit Gewichten, dann siehst du Volumen, Maximalkraft und Muskelverteilung."/></div>`;
    return html`<div class="cards2"><${ui.ChartCard} t="Maximalkraft, geschätzt" v=${h.length ? F.n(U.w(V.last(h).e1), 0) : '–'} u=${U.wl} d=${h.length > 1 ? `${F.sign(U.w(V.last(h).e1 - h[0].e1), 0)} ${U.wl} im Zeitraum` : ''} data=${h.map(x => ({ l: F.dm(x.date), full: F.date(x.date), v: U.w(x.e1) }))} series=${[{ name: V.exName(ex), c: 'c-lime', area: 1 }]} fmt=${x => F.n(x, 0)} info="Epley-Formel aus dem besten Satz jeder Einheit, Wiederholungen in Reserve werden mitgerechnet."><${Chips} scroll sm v=${ex} on=${setEx} o=${P.slice(0, 10).map(x => [x.id, x.name])}/><//>
    <${ui.ChartCard} t="Trainingsvolumen" v=${F.n(V.sum(vol, b => b.v))} u=${U.wl + ' bewegt'} data=${vol} series=${[{ name: 'Volumen', c: 'c-lime', type: 'bar' }]} fmt=${x => F.n(x)}/>
    <section class="card col g14" style=${{ gap: 14 }}><h3 class="h3">Sätze pro Muskel und Woche</h3><${ui.Body} vals=${Object.fromEntries(Object.entries(per).map(([k, v]) => [k, v / mx]))} h=${200}/><div class="col g10">${Object.entries(
      per,
    )
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(
        ([k, v]) =>
          html`<div key=${k} class="row g10"><span class="sm fn" style=${{ width: 118 }}>${V.MUSCLES[k]}</span><div class="f1"><${Ticks} s p=${(v / 20) * 100} label=${V.MUSCLES[k]}/></div><span class="sm tn fn" style=${{ width: 30, textAlign: 'right' }}>${F.n(v, 1)}</span></div>`,
      )}</div><p class="sm mu">Für Muskelaufbau nennen Übersichtsarbeiten etwa 12 bis 20 Sätze pro Woche. Zum Erhalt oder als Ergänzung zur Ausdauer reicht deutlich weniger.</p></section>
    <${ui.ChartCard} t="Wiederholungen" v=${F.n(V.sum(reps, b => b.v))} u="gesamt" data=${reps} series=${[{ name: 'Wiederholungen', c: 'blue', type: 'bar' }]} fmt=${x => F.n(x)}/></div>`;
  };
  /* ---------- Ausdauer ---------- */
  const Endur = ({ st, n }) => {
    const has = ['run', 'bike', 'swim'].filter(s => st.log.some(l => l.sport === s)),
      [sp, setSp] = useState(has[0] || 'run'),
      B = V.buckets(st, n),
      L = st.log.filter(l => l.sport === sp),
      q = V.perf(st.profile),
      avg = (b, f) => {
        const x = inB(L, b).filter(l => l.dist);
        return x.length ? f(x) : null;
      },
      km = B.map(b => ({ ...b, v: V.sum(inB(L, b), l => l.dist) * (sp === 'swim' ? 1 : U.d(1)) })),
      pace = B.map(b => ({ ...b, v: avg(b, x => V.sum(x, l => l.dur * 60) / V.sum(x, l => l.dist)) })),
      hr = B.map(b => ({ ...b, v: V.avg(inB(L, b), l => l.hr) })),
      wt = B.map(b => ({ ...b, v: V.avg(inB(L, b), l => l.watts) })),
      ftp = (st.profile.perf.hist || []).filter(h => h.k === 'ftp'),
      pb = st.profile.perf.run,
      vo = pb.pb10 ? V.vdot(10, pb.pb10) : pb.pb5 ? V.vdot(5, pb.pb5) : pb.pbHM ? V.vdot(21.0975, pb.pbHM) : null,
      from = B[0].from,
      Z = [0, 0, 0, 0, 0];
    for (const l of L)
      if (l.date >= from && l.hr) {
        const p = (l.hr / q.hrMax) * 100,
          i = p >= 93 ? 4 : p >= 87 ? 3 : p >= 80 ? 2 : p >= 70 ? 1 : 0;
        Z[i] += l.dur;
      }
    const zt = V.sum(Z),
      unit = sp === 'bike' ? U.dl + '/h' : sp === 'swim' ? '/100 m' : '/' + U.dl,
      conv = sp === 'bike' ? s => U.d(3600 / s) : sp === 'swim' ? s => s / 10 : s => (U.set.d === 'mi' ? s * 1.609 : s);
    if (!has.length)
      return html`<div class="card"><${ui.Empty} icon="run" t="Noch keine Ausdauerdaten" x="Trage Läufe, Radfahrten oder Schwimmeinheiten mit Strecke ein."/></div>`;
    const pv = pace.map(b => ({ ...b, v: b.v == null ? null : conv(b.v) }));
    return html`<div class="col g20"><${Chips} sm v=${sp} on=${setSp} o=${has.map(s => [s, V.sport(s).name, V.sport(s).icon])}/><div class="cards2"><${ui.ChartCard} t="Distanz" v=${F.n(
      V.sum(km, b => b.v),
      sp === 'swim' ? 1 : 0,
    )} u=${sp === 'swim' ? 'km' : U.dl} data=${km} series=${[{ name: 'Distanz', c: { run: 'c-lime', bike: 'orange', swim: 'blue' }[sp], type: 'bar' }]} fmt=${x => F.n(x, x < 10 ? 1 : 0)}/>
    <${ui.ChartCard} t=${sp === 'bike' ? 'Geschwindigkeit' : 'Pace'} v=${lastOf(pv) != null ? (sp === 'bike' ? F.n(lastOf(pv), 1) : F.sec(lastOf(pv))) : '–'} u=${unit} d=${sp === 'bike' ? 'Durchschnitt aller Fahrten' : 'Durchschnitt aller Einheiten, oben ist schneller'} data=${pv} inv=${sp !== 'bike'} series=${[{ name: sp === 'bike' ? 'Tempo' : 'Pace', c: 'c-lime' }]} fmt=${sp === 'bike' ? x => F.n(x, 1) : F.sec}/>
    ${hr.some(b => b.v) && html`<${ui.ChartCard} t="Herzfrequenz" v=${F.n(lastOf(hr))} u="bpm" d="Durchschnitt pro Einheit. Gleiche Pace bei niedrigerem Puls zeigt Fortschritt." data=${hr} series=${[{ name: 'Ø Puls', c: 'orange' }]} fmt=${x => F.n(x)}/>`}
    ${sp === 'bike' && wt.some(b => b.v) && html`<${ui.ChartCard} t="Leistung" v=${F.n(lastOf(wt))} u="W" data=${wt} series=${[{ name: 'Ø Watt', c: 'c-lime' }]} fmt=${x => F.n(x)}/>`}
    ${sp === 'bike' && html`<${ui.ChartCard} t="FTP" v=${st.profile.perf.bike.ftp || '–'} u=${st.profile.perf.bike.ftp ? `W, ${F.n(st.profile.perf.bike.ftp / V.weightAt(st), 2)} W/kg` : ''} data=${ftp.map(h => ({ l: F.dm(h.date), full: F.date(h.date), v: h.v }))} fmt=${x => F.n(x)} s=${ftp.length < 2 ? 'Der Verlauf entsteht, sobald du deine FTP im Profil aktualisierst.' : 'Aus den Werten, die im Profil hinterlegt wurden.'}/>`}
    ${zt > 0 && html`<section class="card col g12"><h3 class="h3">Zeit nach Intensität</h3>${Z.map((z, i) => html`<div key=${i} class="row g10"><span class="sm fn" style=${{ width: 104 }}>Z${i + 1} ${V.ZN[i + 1]}</span><div class="f1"><${Ticks} s p=${(z / zt) * 100} c=${i < 2 ? 'blue' : i === 2 ? 'c-lime' : 'orange'}/></div><span class="sm tn fn" style=${{ width: 40, textAlign: 'right' }}>${F.n((z / zt) * 100)}\u00a0%</span></div>`)}<p class="sm mu">Zuordnung nach Durchschnittspuls der Einheit, bezogen auf ${q.hrMax} bpm${q.est.hr ? ' (geschätzt aus dem Alter)' : ''}.</p></section>`}
    ${sp === 'run' && html`<section class="card col g12"><h3 class="h3">Leistungsdaten Laufen</h3><div class="grid2"><${ui.Stat} l="Schwellentempo" v=${F.sec(U.set.d === 'mi' ? q.thr * 1.609 : q.thr)} u=${'/' + U.dl} d=${q.est.run ? 'geschätzt nach Niveau' : 'aus deiner Bestzeit'}/><${ui.Stat} l="VO₂max" v=${vo ? F.n(vo, 0) : '–'} u=${vo ? 'ml/kg/min' : ''} d=${vo ? 'geschätzt aus Bestzeit' : 'Bestzeit im Profil fehlt'}/></div></section>`}</div></div>`;
  };
  /* ---------- Ernährung ---------- */
  const Food = ({ st, n }) => {
    const B = V.buckets(st, n),
      D0 = Object.keys(st.food.days).filter(d => st.food.days[d].items.length && d !== D.today()),
      av = (b, k) =>
        V.avg(
          D0.filter(d => d >= b.from && d <= b.to),
          d => V.eaten(st, d)[k],
        ),
      kcal = B.map(b => ({ ...b, v: U.e(av(b, 'kcal')) })),
      mac = B.map(b => ({ ...b, v: ['p', 'c', 'f'].map(k => av(b, k)) })),
      pr = B.map(b => ({ ...b, v: av(b, 'p') })),
      T = V.targets(st, D.today()),
      W = B.map(b => ({
        ...b,
        v: U.w(
          V.avg(
            st.body.filter(x => x.w && x.date >= b.from && x.date <= b.to),
            x => x.w,
          ),
        ),
      })),
      f = B[0].from,
      days = D0.filter(d => d >= f),
      hit = days.length ? Math.round((days.filter(d => V.eaten(st, d).p >= T.p * 0.9).length / days.length) * 100) : null,
      tot = D.diff(f, D.today());
    if (!D0.length)
      return html`<div class="card"><${ui.Empty} icon="food" t="Noch keine Ernährungsdaten" x="Sobald du Mahlzeiten einträgst, siehst du hier Energie, Makros und Gewichtsverlauf." a="Mahlzeit eintragen" onA=${() => nav.sheet('addFood', { d: D.today() })}/></div>`;
    return html`<div class="cards2"><${ui.ChartCard} t="Energie pro Tag" v=${F.n(U.e(V.avg(days, d => V.eaten(st, d).kcal)))} u=${U.el + ' im Schnitt'} data=${kcal} series=${[{ name: 'Gegessen', c: 'c-lime', type: 'bar' }]} fmt=${x => F.n(x)} s=${`${days.length} von ${tot} Tagen protokolliert. Lücken zählen nicht mit.`}/>
    <${ui.ChartCard} t="Makronährstoffe pro Tag" data=${mac} series=${[
      { name: 'Protein (g)', c: 'c-lime' },
      { name: 'Kohlenhydrate (g)', c: 'blue' },
      { name: 'Fett (g)', c: 'orange' },
    ]} fmt=${x => F.n(x)} zero/>
    <${ui.ChartCard} t="Protein" v=${hit ?? '–'} u=${hit != null ? '% der Tage im Ziel' : ''} data=${pr} series=${[{ name: 'Protein', c: 'c-lime' }]} goal=${{ v: T.p, l: `Ziel ${T.p} g` }} fmt=${x => F.n(x)}/>${W.some(b => b.v) && html`<${ui.ChartCard} t="Gewicht im selben Zeitraum" v=${F.n(lastOf(W), 1)} u=${U.wl} data=${W} series=${[{ name: 'Gewicht', c: 'blue' }]} fmt=${x => F.n(x, 1)}/>`}</div>`;
  };
  /* ---------- Recovery ---------- */
  const Rec = ({ st, n }) => {
    const B = V.buckets(st, n),
      K = Object.keys(st.rec),
      av = k =>
        B.map(b => ({
          ...b,
          v: V.avg(
            K.filter(d => d >= b.from && d <= b.to),
            d => st.rec[d][k],
          ),
        })),
      sl = av('sleep'),
      hv = av('hrv'),
      rh = av('rhr'),
      ld = B.map(b => ({ ...b, v: V.sum(inB(st.log, b), l => l.load) })),
      rd = n && n <= 31 ? B.map(b => ({ ...b, v: V.readiness(st, b.from).score })) : null;
    if (!K.length)
      return html`<div class="card"><${ui.Empty} icon="hbeat" t="Noch keine Erholungsdaten" x="Der Morgen-Check-in liefert die Grundlage." a="Check-in starten" onA=${() => nav.sheet('checkin')}/></div>`;
    return html`<div class="cards2">${rd && html`<${ui.ChartCard} t="Readiness" v=${lastOf(rd) ?? '–'} data=${rd} min=${30} max=${100} series=${[{ name: 'Readiness', c: 'c-lime', area: 1 }]} fmt=${x => F.n(x)}/>`}<${ui.ChartCard} t="Schlaf" v=${F.n(
      V.avg(sl, b => b.v),
      1,
    )} u="h im Schnitt" data=${sl} series=${[{ name: 'Schlaf', c: 'blue', type: 'bar' }]} goal=${{ v: st.profile.sleep.need, l: `Bedarf ${F.n(st.profile.sleep.need, 1)} h` }} fmt=${x => F.n(x, 1)}/>${hv.some(b => b.v) && html`<${ui.ChartCard} t="HRV" v=${F.n(lastOf(hv))} u="ms" data=${hv} fmt=${x => F.n(x)}/>`}${rh.some(b => b.v) && html`<${ui.ChartCard} t="Ruhepuls" v=${F.n(lastOf(rh))} u="bpm" data=${rh} series=${[{ name: 'Ruhepuls', c: 'orange' }]} fmt=${x => F.n(x)}/>`}<${ui.ChartCard} t="Trainingsbelastung" v=${F.n(V.sum(ld, b => b.v))} u="gesamt" data=${ld} series=${[{ name: 'Belastung', c: 'c-lime', type: 'bar' }]} fmt=${x => F.n(x)}/></div>`;
  };
  /* ---------- Körper ---------- */
  const G = [
    ['waist', 'Taille'],
    ['hip', 'Hüfte'],
    ['chest', 'Brust'],
    ['thigh', 'Oberschenkel'],
    ['arm', 'Oberarm'],
  ];
  const Body = ({ st, n }) => {
    const from = V.buckets(st, n)[0].from,
      L = st.body.filter(b => b.date >= from).sort(V.by(b => b.date)),
      W = L.filter(b => b.w),
      t = V.weightTrend(st),
      tg = (st.profile.goals.targets || {}).weight,
      bf = L.filter(b => b.bf != null),
      gi = G.filter(g => L.some(b => b[g[0]] != null)),
      w = V.weightAt(st),
      first = W[0],
      h = (st.profile.height || 0) / 100,
      d = W.map((b, i) => ({ l: F.dm(b.date), full: F.date(b.date), v: [U.w(b.w), U.w(V.avg(W.slice(Math.max(0, i - 3), i + 1), x => x.w))] })),
      [g, setG] = useState(gi[0] ? gi[0][0] : 'waist');
    return html`<div class="col g20"><${Btn} k="p" icon="plus" w onClick=${() => nav.sheet('bodyForm')}>Körperwerte eintragen<//><div class="cards2"><${ui.ChartCard} t="Gewicht" v=${F.n(U.w(w), 1)} u=${U.wl} d=${first && W.length > 1 ? `${F.sign(U.w(w - first.w), 1)} ${U.wl} im Zeitraum${t ? `, zuletzt ${F.sign(U.w(t.week), 2)} ${U.wl} pro Woche` : ''}` : 'Noch keine Messreihe'} data=${d} series=${[
      { name: 'Messung', c: 'ink3', dots: 1 },
      { name: 'Trend', c: 'c-lime' },
    ]} goal=${tg ? { v: U.w(tg), l: `Ziel ${F.n(U.w(tg), 1)}` } : null} fmt=${x => F.n(x, 1)} s="Tägliche Schwankungen von ein bis zwei Kilogramm sind normal, entscheidend ist die Trendlinie."/>
    ${bf.length > 0 && html`<${ui.ChartCard} t="Körperfettanteil" v=${F.n(V.last(bf).bf, 1)} u="%" data=${bf.map(b => ({ l: F.dm(b.date), full: F.date(b.date), v: b.bf }))} series=${[{ name: 'Körperfett', c: 'orange' }]} fmt=${x => F.n(x, 1)}/>`}
    ${gi.length > 0 && html`<${ui.ChartCard} t="Körperumfänge" v=${F.n(V.last(L.filter(b => b[g] != null))[g], 1)} u="cm" data=${L.filter(b => b[g] != null).map(b => ({ l: F.dm(b.date), full: F.date(b.date), v: b[g] }))} series=${[{ name: G.find(x => x[0] === g)[1], c: 'blue' }]} fmt=${x => F.n(x, 1)}><${Chips} sm scroll v=${g} on=${setG} o=${gi}/><//>`}
    ${
      L.length > 0 &&
      html`<section class="card col g8"><h3 class="h3">Letzte Messungen</h3><div class="ls">${L.slice(-6)
        .reverse()
        .map(
          b =>
            html`<div key=${b.id} class="row g8" style=${{ padding: '8px 0' }}><span class="f1 col g2"><span class="md">${F.date(b.date)}</span><span class="sm mu">${[b.w && U.kg(b.w), b.bf != null && F.n(b.bf, 1) + ' % KFA', ...G.map(x => b[x[0]] != null && `${x[1]} ${F.n(b[x[0]], 1)}`)].filter(Boolean).join(', ')}</span></span><${IB} n="trash" s="18" label="Messung löschen" onClick=${() =>
              V.mut(
                ['body'],
                q => {
                  q.body = q.body.filter(x => x.id !== b.id);
                },
                { toast: 'Messung gelöscht' },
              )}/></div>`,
        )}</div></section>`
    }</div>${h > 0 && html`<p class="xs mu2">Zur Einordnung: Mit ${F.n(st.profile.height)} cm entspricht dein Gewicht einem BMI von ${F.n(w / h ** 2, 1)}. Der BMI berücksichtigt Muskelmasse nicht.</p>`}</div>`;
  };
  V.sheets.bodyForm = ({ close }) => {
    const [v, setV] = useState({ d: D.today() }),
      [er, setEr] = useState({}),
      up = x => setV({ ...v, ...x }),
      save = () => {
        const e = {},
          w = v.w != null ? U.wIn(v.w) : null;
        if (w != null && (w < 30 || w > 300)) e.w = 'Bitte prüfen';
        if (v.bf != null && (v.bf < 3 || v.bf > 65)) e.bf = '3 bis 65\u00a0%';
        for (const g of G) if (v[g[0]] != null && (v[g[0]] < 10 || v[g[0]] > 250)) e[g[0]] = 'Bitte prüfen';
        if (!v.d || v.d > D.today()) e.d = 'Nicht in der Zukunft';
        if (w == null && v.bf == null && !G.some(g => v[g[0]] != null)) e.w = 'Mindestens ein Wert';
        setEr(e);
        if (Object.keys(e).length) return;
        close();
        const x = {};
        for (const k of ['bf', ...G.map(g => g[0])]) if (v[k] != null) x[k] = v[k];
        V.act.weight(w, x, v.d);
      };
    return html`<${Sheet} t="Körperwerte" close=${close} foot=${html`<${Btn} k="p" onClick=${save}>Speichern<//>`}><${ui.Text} l="Datum" type="date" v=${v.d} max=${D.today()} on=${x => up({ d: x })} er=${er.d}/><div class="grid2"><${ui.Num} l="Gewicht" u=${U.wl} v=${v.w} on=${x => up({ w: x })} er=${er.w}/><${ui.Num} l="Körperfett" u="%" v=${v.bf} on=${x => up({ bf: x })} er=${er.bf}/>${G.map(g => html`<${ui.Num} key=${g[0]} l=${g[1]} u="cm" v=${v[g[0]]} on=${x => up({ [g[0]]: x })} er=${er[g[0]]}/>`)}</div><p class="sm mu">Dein Gewicht wirkt sofort auf Energieziel, Makros, Leistungswerte und Statistik.</p><//>`;
  };

  /* ---------- Monatsbericht ---------- */
  V.views.report = ({ p }) => {
    const st = V.useSt(),
      [m, setM] = useState(D.first(p.m)),
      end = D.add(D.addMonths(m, 1), -1),
      pm = D.addMonths(m, -1),
      sum = (a, b) => {
        const L = inB(st.log, { from: a, to: b }),
          R = Object.keys(st.rec)
            .filter(d => d >= a && d <= b)
            .map(d => st.rec[d]),
          E = Object.keys(st.food.days).filter(d => d >= a && d <= b && st.food.days[d].items.length),
          W = st.body.filter(x => x.w && x.date >= a && x.date <= b);
        return {
          n: L.length,
          h: V.sum(L, l => l.dur) / 60,
          load: V.sum(L, l => l.load),
          run: V.sum(
            L.filter(l => l.sport === 'run'),
            l => l.dist,
          ),
          bike: V.sum(
            L.filter(l => l.sport === 'bike'),
            l => l.dist,
          ),
          swim: V.sum(
            L.filter(l => l.sport === 'swim'),
            l => l.dist,
          ),
          vol: V.sum(L, l => l.vol),
          days: new Set(L.map(l => l.date)).size,
          sleep: V.avg(R, r => r.sleep),
          hrv: V.avg(R, r => r.hrv),
          rhr: V.avg(R, r => r.rhr),
          kcal: V.avg(E, d => V.eaten(st, d).kcal),
          prot: V.avg(E, d => V.eaten(st, d).p),
          w0: W[0] && W[0].w,
          w1: W.length ? V.last(W).w : null,
        };
      },
      cur = m === D.first(D.today()),
      a = sum(m, end),
      b = cur ? sum(pm, D.add(pm, Math.min(D.daysIn(pm), +D.today().slice(8)) - 1)) : sum(pm, D.add(m, -1)),
      P = V.prs(st.log),
      pr = [
        ...P.end.filter(x => x.date >= m && x.date <= end).map(x => `${x.name}: ${x.val}`),
        ...P.str.filter(x => x.date >= m && x.date <= end).map(x => `${x.name}: ${U.kg(x.w)} × ${x.r}`),
      ],
      con = V.consistency(st, m, end),
      df = (x, y, d = 0, u = '') =>
        x == null || !y ? null : { d: Math.abs(x - y) < 0.5 * 10 ** -d ? 'wie im Vormonat' : `${F.sign(x - y, d)}${u} zum Vormonat`, dt: 'mu2' };
    const T = [],
      sick = D.range(m, D.diff(m, end) + 1).filter(d => d <= D.today() && V.sickOn(st, d)).length;
    if (a.n) {
      T.push(`Du hast ${a.n} Einheiten an ${a.days} Tagen absolviert, zusammen ${F.n(a.h, 1)} Stunden.`);
      if (b.h)
        T.push(
          a.h > b.h * 1.1
            ? `Das ist ${F.n((a.h / b.h - 1) * 100)}\u00a0% mehr als im gleichen Zeitraum des Vormonats.`
            : a.h < b.h * 0.9
              ? `Das ist ${F.n((1 - a.h / b.h) * 100)}\u00a0% weniger als im gleichen Zeitraum des Vormonats.`
              : 'Der Umfang blieb auf dem Niveau des Vormonats.',
        );
      if (con.pct != null) T.push(`${con.pct}\u00a0% der geplanten Einheiten hast du umgesetzt.`);
    }
    if (sick) T.push(`An ${sick} ${sick === 1 ? 'Tag' : 'Tagen'} hat eine Krankheit dein Training pausiert, das zählt nicht als verpasst.`);
    if (a.sleep)
      T.push(
        a.sleep < st.profile.sleep.need - 0.5
          ? `Beim Schlaf liegst du mit ${F.n(a.sleep, 1)} h unter deinem Bedarf, hier steckt am meisten Potenzial.`
          : `Mit ${F.n(a.sleep, 1)} h Schlaf im Schnitt deckst du deinen Bedarf weitgehend.`,
      );
    return html`<${Page} t="Monatsbericht" narrow><div class="row sb"><${IB} n="left" f label="Vorheriger Monat" onClick=${() => setM(pm)}/><h2 class="h2">${V.MONTHS[+m.slice(5, 7) - 1]} ${m.slice(0, 4)}</h2><${IB} n="right" f label="Nächster Monat" disabled=${cur} style=${{ opacity: cur ? 0.3 : 1 }} onClick=${() => setM(D.addMonths(m, 1))}/></div>
    ${
      !a.n && !a.sleep
        ? html`<div class="card"><${ui.Empty} icon="report" t="Für diesen Monat liegen keine Daten vor"/></div>`
        : html`<p style=${{ fontSize: 16.5 }}>${T.join(' ')}</p><div class="card"><div class="grid2" style=${{ rowGap: 20 }}><${ui.Stat} l="Trainingszeit" v=${F.n(a.h, 1)} u="h" ...${df(a.h, b.h, 1, ' h') || {}}/><${ui.Stat} l="Belastung" v=${F.n(a.load)} ...${df(a.load, b.load) || {}}/>${a.run > 0 && html`<${ui.Stat} l="Laufen" v=${F.n(U.d(a.run), 1)} u=${U.dl} ...${df(U.d(a.run), U.d(b.run), 1, ' ' + U.dl) || {}}/>`}${a.bike > 0 && html`<${ui.Stat} l="Rad" v=${F.n(U.d(a.bike), 0)} u=${U.dl} ...${df(U.d(a.bike), U.d(b.bike), 0, ' ' + U.dl) || {}}/>`}${a.swim > 0 && html`<${ui.Stat} l="Schwimmen" v=${F.n(a.swim, 1)} u="km" ...${df(a.swim, b.swim, 1, ' km') || {}}/>`}${a.vol > 0 && html`<${ui.Stat} l="Kraftvolumen" v=${F.n(U.w(a.vol))} u=${U.wl} ...${df(U.w(a.vol), U.w(b.vol), 0, ' ' + U.wl) || {}}/>`}${a.sleep && html`<${ui.Stat} l="Schlaf" v=${F.n(a.sleep, 1)} u="h" ...${df(a.sleep, b.sleep, 1, ' h') || {}}/>`}${a.hrv && html`<${ui.Stat} l="HRV" v=${F.n(a.hrv)} u="ms" ...${df(a.hrv, b.hrv, 0, ' ms') || {}}/>`}${a.kcal && html`<${ui.Stat} l="Energie pro Tag" v=${F.n(U.e(a.kcal))} u=${U.el} ...${df(U.e(a.kcal), U.e(b.kcal), 0, ' ' + U.el) || {}}/>`}${a.w1 && html`<${ui.Stat} l="Gewicht" v=${F.n(U.w(a.w1), 1)} u=${U.wl} d=${a.w0 ? `${F.sign(U.w(a.w1 - a.w0), 1)} ${U.wl} im Monat` : ''}/>`}</div></div>
    ${pr.length > 0 && html`<section class="col g12"><${Head} t="Bestleistungen"/><div class="card ls">${pr.map(x => html`<${Item} key=${x} tight icon="medal" tone="c-lime" t=${x}/>`)}</div></section>`}<${Btn} icon="spark" w onClick=${() => nav.coach(true, `Fasse meinen ${V.MONTHS[+m.slice(5, 7) - 1]} zusammen: Was lief gut, was bremst mich, worauf sollte ich im nächsten Monat achten?`)}>Vom Coach einordnen lassen<//>`
    }<//>`;
  };
  const TABS = [
    ['over', 'Überblick'],
    ['str', 'Kraft'],
    ['end', 'Ausdauer'],
    ['food', 'Ernährung'],
    ['rec', 'Recovery'],
    ['body', 'Körper'],
  ];
  V.tabs.insights = () => {
    const st = V.useSt(),
      n = V.useNav(),
      s = n.sub.insights,
      r = n.sub.range ?? 30,
      C = { over: Over, str: Strength, end: Endur, food: Food, rec: Rec, body: Body }[s] || Over;
    return html`<div class="screen"><div class="in"><${ui.TabHead} t="Insights" st=${st}/><div class="col g12"><${Chips} scroll sm v=${s} on=${v => nav.sub('insights', v)} o=${TABS}/><div style=${{ maxWidth: 620 }}><${Seg} label="Zeitraum" v=${r} on=${v => nav.sub('range', v)} o=${V.RANGES.map(x => [x[2], x[1]])}/></div></div><${C} key=${s} st=${st} n=${r}/>${st.mode === 'demo' && html`<p class="xs mu2">Alle Werte stammen aus dem erfundenen Demo-Profil.</p>`}</div></div>`;
  };
})();
