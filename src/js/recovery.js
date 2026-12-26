/* VITALIS – Recovery: Tagesform mit Begründung, Schlaf, Baselines, Belastung, geführte Routinen und Atemübungen */
(() => {
  const { useState, useEffect, useRef } = React,
    { html, ui, F, D, U, nav } = V,
    { Icon, Btn, IB, Item, Pill, Big, Head, Ticks, Sheet, Page, Seg, Chips } = ui;
  const Q5 = [
    [20, 'Sehr schlecht'],
    [40, 'Schlecht'],
    [60, 'Mittel'],
    [80, 'Gut'],
    [95, 'Sehr gut'],
  ];

  /* ---------- Heute ---------- */
  const days = (st, n, f) => {
    const t = D.today();
    return D.range(D.add(t, -(n - 1)), n).map(d => ({ l: F.dm(d), full: F.wdm(d), v: st.rec[d] ? (f(st.rec[d]) ?? null) : null }));
  };
  const Today = ({ st }) => {
    const d = D.today(),
      R = V.readiness(st, d),
      A = V.dayAdvice(st, d),
      r = st.rec[d],
      i = V.day(st, d),
      need = st.profile.sleep.need,
      sl = i.sleepOut,
      n14 = D.range(D.add(d, -13), 14)
        .map(x => (st.rec[x] || {}).sleep)
        .filter(x => x != null),
      w = n14.slice(-7),
      debt = V.sum(w, x => need - x),
      bh = V.base(st, 'hrv', d),
      bp = V.base(st, 'rhr', d),
      simple = V.isSimple(st),
      part = V.halfDay(r),
      k = V.illNow(st, d);
    return html`<div class="two"><div class="col">${k && (k.c.phase === 'ramp' ? html`<${V.IllRow} st=${st}/>` : html`<${V.IllCard} st=${st} k=${k}/>`)}<section class="card col g16"><div class="row g16"><${ui.Gauge} v=${R.score} label=${R.label} size=${150} big=${50}/><div class="col g6 f1"><h2 class="h2" style=${{ fontSize: 19 }}>${A.t}</h2><p class="sm mu">${A.x}</p></div></div>
      ${R.note && html`<${ui.Note} t="li">${R.note}<//>`}<${Btn} k=${r && !part ? '' : 'p'} icon="clip" onClick=${() => nav.sheet('checkin')}>${part ? 'Körpergefühl ergänzen' : r ? 'Check-in bearbeiten' : 'Morgen-Check-in starten'}<//></section>
    ${A.easier && html`<button type="button" class="card t row g12" onClick=${() => nav.sheet('easier', { id: A.easier.id })}><span class="ic c-orange"><${Icon} n="sliders"/></span><span class="f1 col g2"><span class="md">${A.easier.title} anpassen</span><span class="sm mu">Leichter, kürzer oder an einem anderen Tag</span></span><${Icon} n="right" s="18" c="mu2"/></button>`}
    ${!k && html`<${V.IllRow} st=${st}/>`}
    ${
      R.factors.length > 0 &&
      html`<section class="col g12"><${Head} t="Woraus sich der Wert ergibt"/><div class="card ls">${R.factors.map(f => html`<div key=${f.id} class="col g6" style=${{ padding: '12px 0' }}><div class="row sb g8"><span class="md">${f.name}</span><span class="tn md">${f.val}</span></div><${Ticks} s p=${f.s} c=${f.s >= 64 ? 'c-lime' : f.s >= 50 ? 'orange' : 'red'} label=${`${f.name}: ${f.s} von 100`}/><div class="row sb g8 xs mu"><span class="f1">${f.text}</span>${!simple && html`<span class="fn mu2">Gewicht ${Math.round(f.w * 100)}\u00a0%</span>`}</div></div>`)}</div>
      <p class="sm mu">Datenbasis ${R.conf}\u00a0%.${R.miss.length ? ` Es fehlen: ${R.miss.join(', ')}. Fehlende Werte werden nicht geschätzt, sondern weggelassen.` : ' Alle Werte sind vorhanden.'}${st.mode === 'demo' ? ' Die Messwerte sind Demo-Daten.' : ''}</p><p class="xs mu2">Readiness ist eine Orientierung für dein Training und keine medizinische Aussage. Bei anhaltender Erschöpfung oder Beschwerden sprich mit einer Ärztin oder einem Arzt.</p></section>`
    }
    </div><div class="col"><section class="col g12"><${Head} t="Schlaf"/><div class="card col g16"><div class="row sb top g12"><${ui.Stat} l="Letzte Nacht" v=${r && r.sleep != null ? F.dur(r.sleep * 60).replace(/\sh$/, '') : '–'} u=${r && r.sleep != null ? 'h' : ''} c="n2"/><div class="col g2" style=${{ textAlign: 'right' }}><span class="sm mu">Diese Woche</span><span class="md">${w.length < 3 ? 'zu wenig Daten' : Math.abs(debt) < 1 ? 'ausgeglichen' : debt > 0 ? F.dur(debt * 60) + ' zu wenig' : F.dur(-debt * 60) + ' Reserve'}</span></div></div>
      ${r && r.deep && html`<${Phases} r=${r}/>`}<div class="card in t row top g12"><${Icon} n="moon" c="bl"/><div class="col g2 f1"><span class="md">Empfohlenes Schlaffenster ${V.mh(sl.s)}–${V.mh(sl.e)}</span><span class="sm mu">${sl.kind === 'post' ? 'Nach dem Nachtdienst: abdunkeln, Handy weg, Koffein ab der zweiten Schichthälfte meiden.' : i.nap ? `Vor dem Nachtdienst hilft zusätzlich ein Vorschlaf, etwa ${V.mh(i.nap.s)}–${V.mh(i.nap.e)}.` : V.day(st, D.add(d, 1)).early ? 'Morgen früher Dienst, deshalb beginnt dein Schlaf eher.' : 'Aus deinem Schlafbedarf und dem Dienst von morgen berechnet.'}</span></div></div></div>
      <${ui.ChartCard} t="Schlafdauer, 14 Tage" v=${n14.length ? F.n(V.avg(n14), 1) : null} u="h im Schnitt" data=${days(st, 14, x => x.sleep)} series=${[{ name: 'Schlaf', c: 'blue', type: 'bar' }]} goal=${{ v: need, l: `Bedarf ${F.n(need, 1)} h` }} fmt=${x => F.n(x, 1)}/></section></div></div>
    ${
      (bh || bp) &&
      html`<section class="col g12"><${Head} t="Deine Baselines"/><div class="cards2">${bh && html`<${ui.ChartCard} t="Herzratenvariabilität" v=${r && r.hrv} u="ms" d=${`Normalbereich ${F.n(bh.m - bh.sd)}–${F.n(bh.m + bh.sd)} ms`} data=${days(st, 30, x => x.hrv)} band=${[bh.m - bh.sd, bh.m + bh.sd]} fmt=${x => F.n(x)} s="Ein einzelner Tag sagt wenig. Aussagekräftig ist, wenn mehrere Tage in Folge außerhalb deines Bereichs liegen."/>`}${bp && html`<${ui.ChartCard} t="Ruhepuls" v=${r && r.rhr} u="bpm" d=${`Mittel der letzten 28 Tage ${F.n(bp.m)} bpm`} data=${days(st, 30, x => x.rhr)} series=${[{ name: 'Ruhepuls', c: 'orange' }]} band=${[bp.m - bp.sd, bp.m + bp.sd]} fmt=${x => F.n(x)}/>`}${V.base(st, 'resp', d) && !simple && html`<${ui.ChartCard} t="Atemfrequenz" v=${r && r.resp ? F.n(r.resp, 1) : null} u="pro min" data=${days(st, 30, x => x.resp)} series=${[{ name: 'Atemfrequenz', c: 'blue' }]} fmt=${x => F.n(x, 1)} h=${140}/>`}<${ui.ChartCard} t="Stress und Erschöpfung" d="1 niedrig, 5 hoch" data=${days(st, 30, x => [x.stress ?? null, x.fatigue ?? null])} series=${[
        { name: 'Stress', c: 'orange' },
        { name: 'Erschöpfung', c: 'blue' },
      ]} fmt=${x => F.n(x)} min=${1} h=${140}/></div></section>`
    }`;
  };
  const Phases = ({ r }) => {
    const T = r.sleep * 60,
      L = Math.max(0, T - r.deep - r.rem),
      P = [
        ['Tief', r.deep, 'blue', 1],
        ['REM', r.rem, 'blue', 0.66],
        ['Leicht', L, 'blue', 0.34],
        ['Wach', r.awake || 0, 'orange', 1],
      ],
      s = V.sum(P, p => p[1]);
    return html`<div class="col g8"><div class="row g2" style=${{ height: 16 }} role="img" aria-label=${P.map(p => `${p[0]} ${Math.round(p[1])} Minuten`).join(', ')}>${P.map(p => p[1] > 0 && html`<span key=${p[0]} style=${{ flex: p[1] / s, height: '100%', borderRadius: 4, background: `var(--${p[2]})`, opacity: p[3] }}></span>`)}</div><div class="grid4">${P.map(p => html`<div key=${p[0]} class="col g2"><span class="xs mu"><i style=${{ display: 'inline-block', width: 8, height: 8, borderRadius: 2, marginRight: 5, background: `var(--${p[2]})`, opacity: p[3] }}></i>${p[0]}</span><span class="sm md tn">${F.dur(p[1])}</span></div>`)}</div></div>`;
  };

  /* ---------- Check-in ---------- */
  V.sheets.checkin = ({ p, close }) => {
    const st = V.st,
      d = (p && p.d) || D.today(),
      r = st.rec[d] || {},
      i = V.day(st, d),
      [v, setV] = useState({
        sleep: r.sleep ?? V.round(V.clamp((i.sleepIn.e - i.sleepIn.s) / 60 - 0.5, 4, 9), 0.25),
        quality: r.quality ?? 80,
        sore: r.sore ?? 2,
        fatigue: r.fatigue ?? 2,
        stress: r.stress ?? 2,
        hrv: r.hrv ?? null,
        rhr: r.rhr ?? null,
        resp: r.resp ?? null,
        w: null,
      }),
      [m, setM] = useState(r.hrv != null || r.rhr != null),
      [er, setEr] = useState({}),
      up = x => setV({ ...v, ...x }),
      S = ['kaum', 'leicht', 'mittel', 'deutlich', 'stark'];
    const save = () => {
      const e = {};
      if (v.hrv != null && (v.hrv < 5 || v.hrv > 250)) e.hrv = '5 bis 250';
      if (v.rhr != null && (v.rhr < 25 || v.rhr > 130)) e.rhr = '25 bis 130';
      if (v.resp != null && (v.resp < 6 || v.resp > 40)) e.resp = '6 bis 40';
      if (v.w != null && (v.w < U.w(30) || v.w > U.w(260))) e.w = 'Bitte prüfen';
      setEr(e);
      if (Object.keys(e).length) return setM(true);
      close();
      const { w, ...x } = v;
      for (const k of ['hrv', 'rhr', 'resp']) if (x[k] == null) delete x[k];
      V.act.checkin(x, d);
      if (w) V.act.weight(U.wIn(w), {}, d);
      const R = V.readiness(V.st, d);
      V.toast(`Readiness ${R.score}: ${R.label}`);
    };
    return html`<${Sheet} t="Morgen-Check-in" close=${close} foot=${html`<${Btn} k="p" onClick=${save}>Speichern<//>`}><${ui.Range} l="Wie lange hast du geschlafen?" v=${v.sleep} on=${x => up({ sleep: x })} min=${0} max=${12} step=${0.25} show=${x => F.dur(x * 60)}/><${Chips} l="Wie gut?" sm v=${Q5.reduce((a, q) => (Math.abs(q[0] - v.quality) < Math.abs(a - v.quality) ? q[0] : a), 60)} on=${x => up({ quality: x })} o=${Q5}/>
    ${[
      ['sore', 'Muskelkater'],
      ['fatigue', 'Erschöpfung'],
      ['stress', 'Stress'],
    ].map(k => html`<${ui.Range} key=${k[0]} l=${k[1]} v=${v[k[0]]} on=${x => up({ [k[0]]: x })} min=${1} max=${5} show=${x => S[x - 1]}/>`)}
    <button type="button" class="row g6 md li" style=${{ minHeight: 40 }} aria-expanded=${m} onClick=${() => setM(!m)}>Messwerte ergänzen<${Icon} n=${m ? 'up' : 'down'} s="17"/></button>${m && html`<div class="grid2"><${ui.Num} l="Ruhepuls" u="bpm" dec=${0} v=${v.rhr} on=${x => up({ rhr: x })} er=${er.rhr}/><${ui.Num} l="HRV (RMSSD)" u="ms" dec=${0} v=${v.hrv} on=${x => up({ hrv: x })} er=${er.hrv}/><${ui.Num} l="Atemfrequenz" u="/min" v=${v.resp} on=${x => up({ resp: x })} er=${er.resp}/><${ui.Num} l="Gewicht" u=${U.wl} v=${v.w} on=${x => up({ w: x })} er=${er.w}/></div><p class="xs mu2">Übertrage die Werte aus deiner Uhr. Vergangene Nächte kannst du im Profil unter „Daten importieren“ aus Garmin oder Apple Health übernehmen.</p>`}${
      d === D.today() &&
      !V.illNow(st, d) &&
      html`<button type="button" class="row g8 md mu" style=${{ minHeight: 40 }} onClick=${() => {
        close();
        nav.sheet('ill');
      }}><${Icon} n="thermo" s="19"/>Krank? Training pausieren</button>`
    }<//>`;
  };

  /* ---------- Belastung ---------- */
  const Load = ({ st }) => {
    const d = D.today(),
      L = V.loadState(st, d, true),
      pro = !V.isSimple(st),
      W = Array.from({ length: 10 }, (_, i) => D.add(D.mon(d), (i - 9) * 7)).map(m => ({
        l: F.dm(m),
        full: `Woche ab ${F.dm(m)}`,
        v: V.weekSum(st, m).load,
        dim: m === D.mon(d),
      })),
      dl = V.dayLoads(st.log),
      mus = {};
    for (const l of st.log) {
      const a = D.diff(l.date, d);
      if (a < 0 || a > 4) continue;
      const k = Math.pow(0.55, a);
      for (const e of l.ex || []) {
        const x = V.ex(e.id),
          n = e.sets.length * k;
        for (const m of x.m1) mus[m] = (mus[m] || 0) + n;
        for (const m of x.m2) mus[m] = (mus[m] || 0) + n * 0.45;
      }
      const z = {
        run: ['calves', 'quads', 'hams'],
        bike: ['quads', 'glutes'],
        swim: ['back', 'delts'],
        race: ['quads', 'calves'],
        brick: ['quads', 'calves'],
      }[l.sport];
      if (z) for (const m of z) mus[m] = (mus[m] || 0) + (l.load / 90) * k;
    }
    const vals = Object.fromEntries(Object.entries(mus).map(([k, v]) => [k, Math.min(1, v / 7)])),
      top = Object.entries(vals)
        .sort((a, b) => b[1] - a[1])
        .filter(x => x[1] > 0.35)
        .slice(0, 3)
        .map(x => V.MUSCLES[x[0]]),
      fc = pro ? V.formCurve(st.log, d).slice(-84) : [],
      lf = V.last(fc);
    return html`<div class="two"><div class="col"><section class="card col g14" style=${{ gap: 14 }}><span class="sm mu">Belastung der letzten 7 Tage</span><div class="row end sb g12"><${Big} v=${F.n(L.acute)} c="n1"/><${Pill} t=${L.ratio == null ? '' : L.ratio > 1.45 ? 'r' : L.ratio > 1.2 ? 'o' : 'a'}>${L.text}<//></div>${L.ratio != null && html`<${Ticks} l p=${V.clamp((L.ratio / 2) * 100, 0, 100)} c=${L.ratio > 1.45 ? 'red' : L.ratio > 1.2 ? 'orange' : 'c-lime'} label=${`${Math.round(L.ratio * 100)} Prozent deines üblichen Niveaus`}/><p class="sm mu">${F.n(L.ratio * 100)}\u00a0% deines 4-Wochen-Schnitts von ${F.n(L.chronic)} pro Woche.</p>`}<${ui.Info} t="Was bedeutet Belastung?"><p>Belastung ist Dauer in Minuten mal empfundene Anstrengung von 1 bis 10. Eine Stunde bei Anstrengung 5 ergibt 300.</p><p>Das Verhältnis von kurzer zu langer Belastung zeigt nur, ob du mehr machst als gewohnt. Als Vorhersage für Verletzungen taugt es nach heutigem Stand nicht.</p><//></section>
      <${ui.ChartCard} t="Wochenbelastung" data=${W} series=${[{ name: 'Belastung', c: 'c-lime', type: 'bar' }]} goal=${L.chronic ? { v: L.chronic, l: 'dein Schnitt' } : null} fmt=${x => F.n(x)}/></div>
    <div class="col"><section class="card col g14" style=${{ gap: 14 }}><h2 class="h3">Muskuläre Ermüdung</h2><${ui.Body} vals=${vals}/><p class="sm mu">${top.length ? `Am stärksten beansprucht: ${top.join(', ')}. ` : 'Gerade ist keine Muskelgruppe auffällig ermüdet. '}Geschätzt aus Sätzen und Ausdauerbelastung der letzten vier Tage.</p></section>
      ${
        pro &&
        lf &&
        fc.length > 20 &&
        html`<${ui.ChartCard} t="Fitness und Ermüdung" d=${`Form heute ${F.sign(lf.form)}, ${lf.form > 8 ? 'frisch' : lf.form > -12 ? 'im Trainingsbereich' : 'deutlich ermüdet'}`} data=${fc.map(x => ({ l: F.dm(x.date), full: F.dm(x.date), v: [x.fit * 7, x.fat * 7] }))} series=${[
          { name: 'Fitness (42 Tage)', c: 'c-lime', area: 1 },
          { name: 'Ermüdung (7 Tage)', c: 'orange' },
        ]} fmt=${x => F.n(x)} info="Exponentiell gewichtete Mittel der Tagesbelastung über 42 und 7 Tage. Form ist die Differenz vom Vortag. Kurz vor dem Wettkampf soll die Form positiv sein."/>`
      }</div></div>`;
  };
  /* ---------- Routinen ---------- */
  const Routines = ({ st }) => {
    const R = V.readiness(st, D.today()),
      sug = V.day(st, D.today()).endsNight
        ? 'strfull'
        : R.weak && R.weak.some(f => f.id === 'sore')
          ? 'rolllegs'
          : V.loadState(st).acute > 1200
            ? 'strlegs'
            : 'mob10',
      s = V.ROUTINES.find(r => r.id === sug);
    return html`<div class="col g24"><button type="button" class="card lime col g12" onClick=${() => nav.push('routine', { id: s.id })}><span class="sm mu">Empfehlung für heute</span><span class="h1">${s.name}</span><span class="mu">${s.min} min. ${s.why}.</span><span class="row g4">${s.steps.slice(0, 5).map((x, k) => html`<span key=${k} style=${{ width: 54, height: 54, borderRadius: 13, background: 'var(--hfig)', overflow: 'hidden' }}><${ui.Fig} id=${x[0]} class="fgw nobg"/></span>`)}</span></button>
    ${Object.entries(V.ROUTINE_CATS).map(([c, [n, ic]]) => html`<section key=${c} class="col g12"><${Head} t=${n}/><div class="card ls">${V.ROUTINES.filter(r => r.cat === c).map(r => html`<${Item} key=${r.id} icon=${ic} t=${r.name} s=${`${r.min} min. ${r.why}`} chev onClick=${() => nav.push('routine', { id: r.id })}/>`)}</div></section>`)}
    <section class="col g12"><${Head} t="Atemübungen"/><div class="card ls">${V.BREATH.map(b => html`<${Item} key=${b.id} icon="lungs" tone="c-blue" t=${b.name} s=${`${b.min} min. ${b.why}`} chev onClick=${() => nav.push('breath', { id: b.id })}/>`)}</div></section>
    <section class="col g12"><${Head} t="Aktive Erholung"/><div class="card ls"><${Item} icon="walk" t="Spaziergang, 30 min" s="Lockert ohne zusätzliche Belastung" onClick=${() => nav.sheet('logForm', {})} chev/>${
      D.range(D.today(), 3).some(d => (k => !k || k.out || k.trainer || k.ergo)(V.kit(st, d))) &&
      html`<${Item} icon="bike" t="Locker rollen, 40 min" s="Zone 1, kaum Druck auf dem Pedal" chev onClick=${() => {
        const b = V.bestSlot(
          st,
          { arch: 'bike_easy', dur: 40, min: 40, prio: 3, int: 'easy', sport: 'bike' },
          D.range(D.today(), 3),
          st.plan.sessions,
        );
        if (!b) return V.toast('In den nächsten Tagen ist kein Fenster frei');
        V.act.apply(
          [{ a: 'add', arch: 'bike_easy', date: b.date, start: b.start, dur: 40, title: 'Lockere Erholungsfahrt', why: ['Aktive Erholung'] }],
          `Eingeplant: ${F.wdm(b.date)}, ${b.start} Uhr`,
        );
      }}/>`
    }</div></section></div>`;
  };
  /* Ablauf einer Routine in Zeitabschnitte auflösen */
  const expand = r =>
    r.steps.flatMap(([id, s, two]) =>
      two
        ? [
            { id, s, side: 'rechte Seite' },
            { id, s, side: 'linke Seite' },
          ]
        : [{ id, s }],
    );
  V.views.routine = ({ p }) => {
    const r = V.ROUTINES.find(x => x.id === p.id),
      [run, setRun] = useState(false);
    if (!r) return html`<${Page} t="Routine"><${ui.Empty} t="Nicht gefunden"/><//>`;
    const L = expand(r),
      T = V.sum(L, x => x.s) + L.length * 5;
    return html`<${Page} t=${r.name} narrow><div class="col g8"><h2 class="h0">${r.name}</h2><p class="mu">${r.why}. Dauer etwa ${Math.round(T / 60)} Minuten.</p></div><${Btn} k="p" w icon="play" onClick=${() => {
      V.arm();
      setRun(true);
    }}>Geführt starten<//><div class="card ls">${r.steps.map((q, i) => {
      const e = V.ex(q[0]);
      return html`<button key=${i} type="button" class="it" onClick=${() => nav.push('exercise', { id: q[0] })}><${ui.Fig} id=${q[0]}/><span class="f1 col g2"><span class="md">${e.name}</span><span class="sm mu">${e.cues[0]}</span></span><span class="sm mu tn fn">${q[1]} s${q[2] ? ' × 2' : ''}</span></button>`;
    })}</div><p class="sm mu">Es darf ziehen, aber nicht schmerzen. Atme ruhig weiter.</p>${run && html`<${Player} L=${L} r=${r} sid=${p.sid} end=${() => setRun(false)}/>`}<//>`;
  };
  const Player = ({ L, r, sid, end }) => {
    const [i, setI] = useState(0),
      [left, setLeft] = useState(L[0].s + 5),
      [pa, setPa] = useState(false),
      t = useRef({ e: Date.now() + (L[0].s + 5) * 1000 }),
      t0 = useRef(Date.now()),
      done = i >= L.length,
      s = L[i];
    const go = k => {
      const j = V.clamp(k, 0, L.length);
      if (j < L.length) {
        t.current.e = Date.now() + (L[j].s + 5) * 1000;
        setLeft(L[j].s + 5);
      }
      setPa(false);
      setI(j);
    };
    useEffect(() => {
      if (pa || done) return;
      const x = setInterval(() => {
        const l = Math.ceil((t.current.e - Date.now()) / 1000);
        if (l <= 0) {
          V.beep(740, i + 1 >= L.length ? 3 : 1);
          go(i + 1);
        } else setLeft(l);
      }, 200);
      return () => clearInterval(x);
    }, [i, pa]);
    useEffect(() => {
      V.say(done ? 'Geschafft.' : `${V.exName(s.id)}${s.side ? ', ' + s.side : ''}, ${s.s} Sekunden.`);
    }, [i]);
    useEffect(() => V.hush, []);
    const pause = () => {
        if (pa) {
          t.current.e = Date.now() + left * 1000;
          setPa(false);
        } else setPa(true);
      },
      save = () => {
        const st = V.st,
          ses = sid && st.plan.sessions.find(x => x.id === sid),
          g = V.act.finish(ses || null, {
            sport: 'mobility',
            arch: 'mob',
            title: r.name,
            dur: Math.max(1, Math.round((Date.now() - t0.current) / 60000)),
            rpe: 2,
          });
        end();
        V.toast(`${r.name} gespeichert, ${g.log.dur} min`);
      };
    return html`<div class="full" role="dialog" aria-label=${r.name}><div class="row sb g8" style=${{ padding: 'calc(var(--sat) + 10px) 14px 6px' }}><${IB} n="x" label="Beenden" onClick=${end}/><span class="md">${Math.min(i + 1, L.length)} von ${L.length}</span><${ui.VoiceBtn}/></div><div style=${{ padding: '0 18px' }}><${Ticks} p=${(i / L.length) * 100} label="Fortschritt"/></div>
    ${done ? html`<div class="col ctr g16 f1" style=${{ padding: 24 }}><span class="ic lime" style=${{ width: 72, height: 72, borderRadius: 26 }}><${Icon} n="check" s="36" w="2.6"/></span><h2 class="h1">Geschafft</h2><p class="mu">Soll die Einheit in deinen Verlauf?</p><div class="row g8"><${Btn} onClick=${end}>Nicht speichern<//><${Btn} k="p" onClick=${save}>Speichern<//></div></div>` : html`<div class="col f1 g12" style=${{ padding: '8px 20px calc(var(--sab) + 24px)', maxWidth: 560, width: '100%', marginInline: 'auto', overflowY: 'auto' }}><div class="f1" style=${{ minHeight: 210, maxHeight: 380 }}><${ui.Fig} id=${s.id} anim class="fgw full-fig"/></div><div class="col g6"><h2 class="h1">${V.exName(s.id)}</h2><p class="mu">${left > s.s ? 'Position einnehmen' : (s.side && s.side[0].toUpperCase() + s.side.slice(1)) || V.ex(s.id).cues[1]}${left > s.s && s.side ? ', ' + s.side : ''}</p></div><div class="row sb g12"><span class="num tn" style=${{ fontSize: 76, lineHeight: 1 }} role="timer">${F.sec(Math.min(left, s.s))}</span><div class="row g8"><${IB} n="prev" f label="Zurück" onClick=${() => go(i - 1)}/><button type="button" class="aib" aria-label=${pa ? 'Fortsetzen' : 'Pausieren'} onClick=${pause}><${Icon} n=${pa ? 'play' : 'pause'} s="28"/></button><${IB} n="skip" f label="Weiter" onClick=${() => go(i + 1)}/></div></div><p class="sm mu">${L[i + 1] ? `Danach: ${V.exName(L[i + 1].id)}${L[i + 1].side ? ', ' + L[i + 1].side : ''}` : 'Letzte Übung'}</p></div>`}</div>`;
  };
  /* Atemübung: Kranz aus Teilstrichen füllt und leert sich im Takt */
  V.views.breath = ({ p }) => {
    const b = V.BREATH.find(x => x.id === p.id),
      cyc = V.sum(b.ph, x => x[1]),
      [t0, setT0] = useState(null),
      [now, setNow] = useState(0),
      [min, setMin] = useState(b.min);
    useEffect(() => {
      if (!t0) return;
      let r;
      const f = () => {
        const n = (Date.now() - t0) / 1000;
        setNow(n);
        if (n >= min * 60) {
          V.beep(520, 2);
          setT0(null);
          V.toast('Atemübung abgeschlossen');
          return;
        }
        r = setTimeout(f, 66);
      };
      f();
      return () => clearTimeout(r);
    }, [t0]);
    let x = now % cyc,
      i = 0;
    while (x >= b.ph[i][1]) {
      x -= b.ph[i][1];
      i++;
    }
    const beat = t0 ? Math.floor(now / cyc) * b.ph.length + i : -1;
    useEffect(() => {
      if (beat >= 0) V.say(b.ph[i][0] + '.');
    }, [beat]);
    useEffect(() => V.hush, []);
    const q = x / b.ph[i][1],
      N = b.ph[i][0],
      pr = b.ph[(i + b.ph.length - 1) % b.ph.length][0],
      fill = !t0 ? 0.5 : N === 'Einatmen' ? q : N === 'Ausatmen' ? 1 - q : pr === 'Einatmen' ? 1 : 0,
      n = 72,
      R = 60 + fill * 46;
    return html`<${Page} t=${b.name} narrow r=${html`<${ui.VoiceBtn}/>`}><p class="mu">${b.why}. Atme durch die Nase ein, wenn es angenehm ist.</p><div class="col ctr" style=${{ padding: '10px 0' }}><div style=${{ position: 'relative', width: 'min(100%,320px)' }}><svg viewBox="0 0 260 260" role="img" aria-label=${t0 ? N : 'Bereit'}>${Array.from(
      { length: n },
      (_, k) => {
        const a = (k / n) * 2 * Math.PI - Math.PI / 2,
          on = t0 && k / n < q;
        return html`<line key=${k} x1=${130 + Math.cos(a) * R} y1=${130 + Math.sin(a) * R} x2=${130 + Math.cos(a) * (R + 16)} y2=${130 + Math.sin(a) * (R + 16)} stroke=${on ? 'var(--c-lime)' : 'var(--s4)'} strokeWidth="3" strokeLinecap="round"/>`;
      },
    )}</svg><div class="col ctr" style=${{ position: 'absolute', inset: 0 }} aria-live="polite"><span class="h2">${t0 ? N : 'Bereit?'}</span>${t0 && html`<span class="num n3 mu tn">${Math.ceil(b.ph[i][1] - x)}</span>`}</div></div></div>${
      !t0
        ? html`<${Chips} l="Dauer" sm v=${min} on=${setMin} o=${[2, 3, 5, 8, 10].map(k => [k, k + ' min'])}/><${Btn} k="p" w icon="play" onClick=${() => {
            V.arm();
            setNow(0);
            setT0(Date.now());
          }}>Starten<//>`
        : html`<${Ticks} p=${now / min / 0.6} label="Fortschritt"/><${Btn} w onClick=${() => setT0(null)}>Beenden<//>`
    }<p class="sm mu">Wird dir schwindelig, atme normal weiter und beende die Übung.</p><//>`;
  };
  V.tabs.recovery = () => {
    const st = V.useSt(),
      n = V.useNav(),
      s = n.sub.recovery;
    return html`<div class="screen"><div class="in"><${ui.TabHead} t="Recovery" st=${st}/><div style=${{ maxWidth: 720 }}><${Seg} label="Bereich" v=${s} on=${v => nav.sub('recovery', v)} o=${[
      ['today', 'Tagesform'],
      ['load', 'Belastung'],
      ['rout', 'Routinen'],
    ]}/></div>${s === 'load' ? html`<${Load} st=${st}/>` : s === 'rout' ? html`<${Routines} st=${st}/>` : html`<${Today} st=${st}/>`}</div></div>`;
  };
})();
