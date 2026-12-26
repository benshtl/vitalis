/* VITALIS – Einrichtung: acht Schritte, jederzeit unterbrechbar. Dieselben Bausteine dienen im Profil zum Bearbeiten.
   Schritte arbeiten auf einem Entwurf (p) und melden Änderungen über up(). Kalender und Wettkämpfe schreiben direkt. */
(() => {
  const { useState, useEffect, useRef, useMemo } = React,
    { html, ui, F, D, U, nav } = V,
    { Icon, Btn, IB, Item, Pill, Big, Ticks, Page, Chips, Num, Text, Range, Toggle } = ui;

  /** Zeitfelder (Std./Min./Sek.), Wert in Sekunden */
  ui.HMS = ({ l, r, v, on, k = 'ms', hi, er }) => {
    const P = k.split(''),
      W = { h: ['Std.', 3600, 99], m: ['Min.', 60, P.includes('h') ? 59 : 599], s: ['Sek.', 1, 59] },
      [t, setT] = useState(() => {
        if (v == null) return {};
        const h = P.includes('h') ? Math.floor(v / 3600) : 0;
        return { h: String(h), m: V.p2(Math.floor((v - h * 3600) / 60)), s: V.p2(Math.round(v % 60)) };
      });
    const set = (q, x) => {
        const n = { ...t, [q]: x.replace(/\D/g, '').slice(0, q === 'm' && !P.includes('h') ? 3 : 2) };
        setT(n);
        const any = P.some(z => n[z]);
        on(any ? V.sum(P, z => (+n[z] || 0) * W[z][1]) || null : null);
      },
      bad = P.some(z => t[z] && +t[z] > W[z][2]);
    return html`<div class="fd" role="group" aria-label=${l}><span class="lb"><span>${l}</span>${r && html`<span class="mu2">${r}</span>`}</span><div class="row g6">${P.map((z, i) => html`<div key=${z} class="iu f1"><input class=${V.cx('inp', (er || bad) && 'bad')} style=${{ paddingRight: 42 }} inputMode="numeric" aria-label=${`${l}, ${{ h: 'Stunden', m: 'Minuten', s: 'Sekunden' }[z]}`} placeholder=${i ? '00' : '0'} value=${t[z] ?? ''} onChange=${e => set(z, e.target.value)} onFocus=${e => e.target.select()}/><span style=${{ right: 11, fontSize: 13 }}>${W[z][0]}</span></div>`)}</div>${er || bad ? html`<span class="er" role="alert">${er || 'Minuten und Sekunden gehen bis 59.'}</span>` : hi && html`<span class="hi">${hi}</span>`}</div>`;
  };
  const Fold = ({ t, s, open, children }) => {
    const [o, setO] = useState(!!open);
    return html`<section class="card col g16"><button type="button" class="row g12" aria-expanded=${o} onClick=${() => setO(!o)}><span class="f1 col g2"><span class="h3">${t}</span>${s && html`<span class="sm mu">${s}</span>`}</span><${Icon} n=${o ? 'up' : 'down'} s="20" c="mu2"/></button>${o && children}</section>`;
  };
  const GI = [
    ['waist', 'Taille'],
    ['hip', 'Hüfte'],
    ['chest', 'Brust'],
    ['thigh', 'Oberschenkel'],
    ['arm', 'Oberarm'],
  ];
  const inR = (x, a, b) => x == null || (x >= a && x <= b);

  /* ---------- Prüfregeln je Schritt ---------- */
  V.checkStep = (k, p) => {
    const e = {};
    if (k === 'personal') {
      if (!(p.name || '').trim()) e.name = 'Wie sollen wir dich nennen?';
      if (!p.birth) e.birth = 'Bitte angeben, daraus folgen Energiebedarf und Pulszonen.';
      else if (!D.valid(p.birth) || p.birth > D.today()) e.birth = 'Dieses Datum gibt es nicht.';
      else if (D.age(p.birth) < 16) e.birth = 'VITALIS ist für Personen ab 16 Jahren gedacht.';
      else if (D.age(p.birth) > 100) e.birth = 'Bitte prüfe das Jahr.';
      if (!p.height) e.height = 'Fehlt noch';
      else if (!inR(p.height, 120, 230)) e.height = '120 bis 230 cm';
      if (!p.weight) e.weight = 'Fehlt noch';
      else if (!inR(p.weight, 30, 250)) e.weight = `${F.n(U.w(30))} bis ${F.n(U.w(250))} ${U.wl}`;
      if (!inR(p.bodyfat, 3, 65)) e.bodyfat = '3 bis 65\u00a0%';
      for (const g of GI) if (!inR((p.girth || {})[g[0]], 10, 250)) e[g[0]] = '10 bis 250 cm';
    }
    if (k === 'goals') {
      const g = p.goals,
        T = g.targets || {},
        h = (p.height || 0) / 100;
      if (!g.primary) e.goals = 'Wähle mindestens ein Ziel.';
      if (T.weight != null) {
        if (!inR(T.weight, 30, 250)) e.tw = 'Bitte prüfe den Wert.';
        else if (h && T.weight / h ** 2 < 18.5)
          e.tw = `Das liegt unter dem gesunden Bereich für deine Größe (ab ${F.n(U.w(Math.ceil(18.5 * h * h)))} ${U.wl}).`;
      }
      if (!inR(T.bodyfat, 5, 50)) e.tb = '5 bis 50\u00a0%';
      for (const x of ['squat', 'bench', 'dead']) if (!inR(T[x], 10, 500)) e[x] = 'Bitte prüfen';
    }
    if (k === 'sport') {
      if (!p.sports.length) e.sports = 'Wähle mindestens eine Sportart.';
      const q = p.perf,
        r = q.run,
        b = q.bike,
        s = q.swim,
        w = q.strength;
      if (!inR(q.hrMax, 120, 225)) e.hrMax = '120 bis 225';
      if (!inR(r.km, 0, 250)) e.km = '0 bis 250 km';
      if (!inR(r.pace, 150, 900)) e.pace = 'zwischen 2:30 und 15:00';
      if (!inR(r.pb5, 720, 4200)) e.pb5 = 'Bitte prüfen';
      if (!inR(r.pb10, 1500, 9000)) e.pb10 = 'Bitte prüfen';
      if (!inR(r.pbHM, 3400, 18000)) e.pbHM = 'Bitte prüfen';
      if (!inR(r.pbM, 7100, 32000)) e.pbM = 'Bitte prüfen';
      if (!inR(b.ftp, 50, 550)) e.ftp = '50 bis 550 W';
      if (!inR(b.speed, 8, 60)) e.speed = 'Bitte prüfen';
      if (!inR(s.t100, 50, 360)) e.t100 = 'zwischen 0:50 und 6:00';
      for (const x of ['squat', 'bench', 'dead']) if (!inR(w[x], 10, 500)) e['s' + x] = 'Bitte prüfen';
    }
    if (k === 'time') {
      if (!p.avail.days.some(d => d.on && d.m > 0)) e.days = 'Mindestens ein Trainingstag wird gebraucht.';
      if (V.hm(p.sleep.bed) == null || V.hm(p.sleep.wake) == null) e.sleep = 'Bitte beide Uhrzeiten angeben.';
    }
    return e;
  };

  /* ---------- Schritt 1: Persönliches ---------- */
  const Personal = ({ p, up, er }) => {
    const g = p.girth || {},
      any = p.bodyfat != null || GI.some(x => g[x[0]] != null);
    return html`<${Text} l="Vorname" v=${p.name} on=${v => up({ name: v })} er=${er.name} autoComplete="given-name" maxLength="40"/>
  <div class="grid2"><${Text} l="Geburtsdatum" type="date" v=${p.birth || ''} max=${D.today()} on=${v => up({ birth: v || null })} er=${er.birth}/><${ui.Select} l="Geschlecht" r="freiwillig" v=${p.sex || ''} on=${v => up({ sex: v || null })} o=${[
    ['', 'Keine Angabe'],
    ['w', 'Weiblich'],
    ['m', 'Männlich'],
    ['d', 'Divers'],
  ]}/></div>
  <div class="grid2"><${Num} l="Größe" u="cm" dec=${0} v=${p.height} on=${v => up({ height: v })} er=${er.height}/><${Num} l="Gewicht" u=${U.wl} v=${U.w(p.weight)} on=${v => up({ weight: U.wIn(v) })} er=${er.weight}/></div>
  <${Chips} l="Dein Alltag ohne Sport" v=${p.activity} on=${v => up({ activity: v })} o=${[
    ['low', 'Überwiegend sitzend'],
    ['mid', 'Teils stehend und gehend'],
    ['high', 'Viel auf den Beinen'],
    ['very', 'Körperlich schwere Arbeit'],
  ]}/>
  <${Chips} l="Trainingserfahrung" v=${p.level} on=${v => up({ level: v })} o=${[
    ['beginner', 'Ich fange an'],
    ['mid', 'Regelmäßig seit über einem Jahr'],
    ['adv', 'Ambitioniert, seit Jahren strukturiert'],
  ]}/>
  <p class="sm mu">Danach richtet sich auch, wie viele Kennzahlen du siehst. Das lässt sich im Profil ändern. Die Geschlechtsangabe verfeinert nur die Energieberechnung, ohne sie wird gemittelt.</p>
  <${Fold} t="Körperwerte" s="Freiwillig, hilft beim Messen von Fortschritt" open=${any || er.bodyfat}><div class="grid2"><${Num} l="Körperfettanteil" u="%" v=${p.bodyfat} on=${v => up({ bodyfat: v })} er=${er.bodyfat}/>${GI.map(x => html`<${Num} key=${x[0]} l=${x[1]} u="cm" v=${g[x[0]]} on=${v => up({ girth: { ...g, [x[0]]: v } })} er=${er[x[0]]}/>`)}</div><//>`;
  };

  /* ---------- Schritt 2: Ziele ---------- */
  const Goals = ({ p, up, er }) => {
    const g = p.goals,
      all = [g.primary, ...g.secondary].filter(Boolean),
      set = x => up({ goals: { ...g, ...x } }),
      T = g.targets || {},
      st = (k, v) => set({ targets: { ...T, [k]: v ?? undefined } }),
      has = (...x) => x.some(k => all.includes(k)),
      w = p.weight,
      pick = L => {
        const pr = L.includes(g.primary) ? g.primary : L[0] || null;
        set({ primary: pr, secondary: L.filter(x => x !== pr) });
      };
    const rate = T.weight && w ? ((T.weight - w) / w / (g.weeks || 12)) * 100 : null;
    return html`<${Chips} l="Wähle alles, was zutrifft" multi v=${all} on=${pick} o=${V.GOALS}/>${er.goals && html`<p class="sm rd" role="alert">${er.goals}</p>`}
    ${all.length > 1 && html`<${Chips} l="Was hat Vorrang?" v=${g.primary} on=${v => set({ primary: v, secondary: all.filter(x => x !== v) })} o=${all.map(k => [k, V.goalName(k)])}/>`}
    <${Chips} l="Zeitraum" v=${g.weeks} on=${v => set({ weeks: v })} o=${[
      [8, '8 Wochen'],
      [12, '12 Wochen'],
      [16, '16 Wochen'],
      [26, '6 Monate'],
      [52, '1 Jahr'],
    ]}/>
    ${has('fatloss', 'lose', 'keep', 'muscle') && html`<div class="card col g12"><h3 class="h3">Körper</h3><div class="grid2"><${Num} l="Zielgewicht" r="freiwillig" u=${U.wl} v=${U.w(T.weight)} on=${v => st('weight', U.wIn(v))} er=${er.tw}/>${has('fatloss', 'muscle') && html`<${Num} l="Ziel Körperfett" r="freiwillig" u="%" v=${T.bodyfat} on=${v => st('bodyfat', v)} er=${er.tb}/>`}</div>${rate != null && !er.tw && Math.abs(rate) > 0.05 && html`<p class="sm mu">${rate < -0.7 ? `Das wären ${F.n(-rate, 1)}\u00a0% pro Woche. VITALIS plant höchstens 0,7\u00a0%, das Ziel verschiebt sich entsprechend.` : `Das entspricht ${F.n(Math.abs(rate), 2)}\u00a0% ${rate < 0 ? 'weniger' : 'mehr'} pro Woche.`}</p>`}</div>`}
    ${
      has('strength', 'muscle') &&
      html`<div class="card col g12"><h3 class="h3">Kraft</h3><p class="sm mu">Gewünschte Maximalkraft für eine Wiederholung, freiwillig</p><div class="grid3">${[
        ['squat', 'Kniebeuge'],
        ['bench', 'Bankdrücken'],
        ['dead', 'Kreuzheben'],
      ].map(x => html`<${Num} key=${x[0]} l=${x[1]} u=${U.wl} v=${U.w(T[x[0]])} on=${v => st(x[0], U.wIn(v))} er=${er[x[0]]}/>`)}</div></div>`
    }
    ${has('race') && html`<${ui.Note} icon="trophy" t="li">Datum, Distanz und Zielzeit trägst du unter Wettkämpfe ein.<//>`}${has('health') && html`<${ui.Note}>Bei Vorerkrankungen oder nach langer Pause ist ein ärztlicher Check vor dem Start sinnvoll.<//>`}`;
  };

  /* ---------- Schritt 3: Wettkämpfe ---------- */
  const Events = ({ st }) => {
    const L = V.nextEvents(st),
      e = V.mainEvent(st),
      ph = e ? V.phasesOf(st, e).filter(x => x[2] >= D.today()) : [];
    return html`${L.length ? html`<div class="card ls">${L.map(x => html`<${Item} key=${x.id} icon="trophy" tone="c-lime" t=${x.name} s=${`${V.EVENTS[x.type].name}, ${F.date(x.date)}, ${V.PRIO[x.prio]}`} r=${html`<span class="num n4">${D.diff(D.today(), x.date)}</span> <span class="xs mu">Tage</span>`} onClick=${() => nav.sheet('eventForm', { id: x.id, quiet: 1 })}/>`)}</div>` : html`<div class="card"><${ui.Empty} icon="trophy" t="Arbeitest du auf einen Termin hin?" x="Marathon, Triathlon, HYROX, Radrennen oder ein eigenes Datum. Ohne Termin planst du in fortlaufenden Aufbauzyklen."/></div>`}
    <${Btn} icon="plus" w onClick=${() => nav.sheet('eventForm', { quiet: 1 })}>${L.length ? 'Weiteren Termin hinzufügen' : 'Termin hinzufügen'}<//>
    ${e && html`<section class="card col g12"><h3 class="h3">Rückwärts geplant ab ${F.dml(e.date)}</h3><div class="ls">${ph.map(x => html`<div key=${x[0]} class="row g12" style=${{ padding: '10px 0' }}><span class="f1 col g2"><span class="md">${x[0] === 'race' ? e.name : V.PHASES[x[0]].name}</span>${x[0] !== 'race' && html`<span class="sm mu">${V.PHASES[x[0]].why}</span>`}</span><span class="sm mu tn fn" style=${{ textAlign: 'right' }}>${x[0] === 'race' ? F.dm(x[1]) : `${x[1] && x[1] > D.today() ? F.dm(x[1]) : 'jetzt'} bis ${F.dm(x[2])}`}</span></div>`)}</div></section>`}`;
  };

  /* ---------- Schritt 4: Sportarten und Leistung ---------- */
  const Sport = ({ p, up, er, solo }) => {
    const S = p.sports,
      eq = p.equip || V.kitGuess(p),
      q = p.perf,
      has = (...x) => x.some(k => S.includes(k)),
      pf = (k, x) => up({ perf: { ...q, [k]: { ...q[k], ...x } } }),
      n = o => Object.entries(o).filter(([k, v]) => v != null && v !== '' && k !== 'gear').length,
      sub = o => (n(o) ? `${n(o)} ${n(o) === 1 ? 'Angabe' : 'Angaben'}` : 'Freiwillig, macht Zielbereiche genauer'),
      bad = (...k) => k.some(x => er[x]),
      best = L => up({ perf: L.reduce((a, x) => (x.g ? { ...a, [x.g]: { ...(a[x.g] || {}), [x.k]: x.v } } : { ...a, [x.k]: x.v }), q) }),
      /* Neue Sportart: Das nötige Gerät ist gleich angetippt, sonst fiele sie sofort wieder aus dem Plan */
      sport = v => {
        const neu = (...x) => x.some(k => v.includes(k) && !S.includes(k)),
          e = p.equip;
        up({ sports: v, ...(e && !solo ? { equip: { ...e, bike: e.bike || neu('bike', 'tri'), pool: e.pool || neu('swim', 'tri') } } : {}) });
      };
    return html`<${Chips} multi v=${S} on=${sport} o=${V.SPORT_CHOICES}/>${er.sports && html`<p class="sm rd" role="alert">${er.sports}</p>`}
    <${V.StravaCard} cur=${() => q} apply=${best}/>${!solo && html`<${V.ImportCard} cur=${() => q} apply=${best}/>`}
    ${has('run', 'tri', 'hyrox') && html`<${Fold} t="Laufen" s=${sub(q.run)} open=${bad('km', 'pace', 'pb5', 'pb10', 'pbHM', 'pbM')}><div class="grid2"><${Num} l="Pro Woche" u=${U.dl} v=${U.d(q.run.km)} on=${v => pf('run', { km: U.dIn(v) })} er=${er.km}/><${ui.HMS} l=${'Lockeres Tempo pro ' + U.dl} v=${q.run.pace && (U.set.d === 'mi' ? q.run.pace * 1.609 : q.run.pace)} on=${v => pf('run', { pace: v && (U.set.d === 'mi' ? v / 1.609 : v) })} er=${er.pace}/></div><div class="grid2"><${ui.HMS} l="Bestzeit 5 km" v=${q.run.pb5} on=${v => pf('run', { pb5: v })} er=${er.pb5}/><${ui.HMS} l="Bestzeit 10 km" v=${q.run.pb10} on=${v => pf('run', { pb10: v })} er=${er.pb10}/></div><${ui.HMS} l="Bestzeit Halbmarathon" k="hms" v=${q.run.pbHM} on=${v => pf('run', { pbHM: v })} er=${er.pbHM}/><${ui.HMS} l="Bestzeit Marathon" k="hms" v=${q.run.pbM} on=${v => pf('run', { pbM: v })} er=${er.pbM}/><//>`}
    ${has('bike', 'tri') && html`<${Fold} t="Radfahren" s=${sub(q.bike)} open=${bad('ftp', 'speed')}><div class="grid2"><${Num} l="FTP" u="W" dec=${0} v=${q.bike.ftp} on=${v => pf('bike', { ftp: v })} er=${er.ftp}/><${Num} l="Übliches Tempo" u=${U.dl + '/h'} v=${U.d(q.bike.speed)} on=${v => pf('bike', { speed: U.dIn(v) })} er=${er.speed}/></div><${Range} l="Übliche Fahrtdauer" v=${q.bike.dur || 60} on=${v => pf('bike', { dur: v })} min=${30} max=${300} step=${15} show=${F.dur}/><p class="sm mu">FTP ist die Leistung, die du etwa eine Stunde halten kannst.</p><//>`}
    ${
      has('swim', 'tri') &&
      html`<${Fold} t="Schwimmen" s=${sub(q.swim)} open=${bad('t100')}><${Chips} l="Niveau" sm v=${q.swim.level} on=${v => pf('swim', { level: v })} o=${[
        ['beginner', 'Unsicher im Kraul'],
        ['mid', 'Kraul durchgehend'],
        ['adv', 'Wettkampferfahren'],
      ]}/><div class="grid2"><${ui.HMS} l="Schnelle 100 m" v=${q.swim.t100} on=${v => pf('swim', { t100: v })} er=${er.t100}/><${Num} l="Übliche Strecke" u="m" dec=${0} v=${q.swim.dist} on=${v => pf('swim', { dist: v })}/></div><//>`
    }
    ${
      has('strength', 'bodybuilding', 'powerlifting') &&
      html`<${Fold} t="Krafttraining" s=${sub(q.strength)} open=${has('bodybuilding', 'powerlifting') || !has('run', 'bike', 'swim', 'tri', 'hyrox') || bad('ssquat', 'sbench', 'sdead')}>${
        has('strength', 'bodybuilding', 'powerlifting') &&
        html`<${Chips} l="Erfahrung mit Krafttraining" sm v=${q.strength.level || null} on=${v => pf('strength', { level: v })} o=${[
          ['beginner', 'Neu dabei'],
          ['mid', 'Grundübungen sitzen'],
          ['adv', 'Seit Jahren'],
        ]}/><${Range} l="Bisher pro Woche" v=${q.strength.freq ?? 0} on=${v => pf('strength', { freq: v })} min=${0} max=${7} show=${v => (q.strength.freq == null ? 'keine Angabe' : v === 1 ? '1 Mal' : v + ' Mal')} hi="Davon ausgehend steigert der Plan schrittweise"/>`
      }${
        has('strength', 'bodybuilding', 'powerlifting') &&
        html`<div class="col g8"><span class="sm mu">Aktuelle Maximalkraft, freiwillig und gern geschätzt</span><div class="grid3">${[
          ['squat', 'Kniebeuge'],
          ['bench', 'Bankdrücken'],
          ['dead', 'Kreuzheben'],
        ].map(
          x =>
            html`<${Num} key=${x[0]} l=${x[1]} u=${U.wl} v=${U.w(q.strength[x[0]])} on=${v => pf('strength', { [x[0]]: U.wIn(v) })} er=${er['s' + x[0]]}/>`,
        )}</div></div>`
      }<//>`
    }
    ${
      solo
        ? html`<div class="card ls"><${Item} icon="strength" t="Meine Ausrüstung" s=${V.kitMiss(p) || V.kitText(p)} chev onClick=${() => nav.push('kit')}/></div>`
        : S.length > 0 &&
          html`<div class="col g6 mt8"><h2 class="h2">Womit trainierst du?</h2><p class="sm mu">Dein Plan nimmt nur, was du hier antippst, und ersetzt den Rest.</p></div><${V.KitPick} e=${eq} g=${q.strength.gear || []} on=${x => up({ equip: x.e, perf: { ...q, strength: { ...q.strength, gear: x.g } } })}/>`
    }
    ${has('run', 'bike', 'swim', 'tri', 'hyrox', 'hiit') && html`<div class="card"><${Num} l="Maximale Herzfrequenz" r="freiwillig" u="bpm" dec=${0} v=${q.hrMax} on=${v => up({ perf: { ...q, hrMax: v } })} er=${er.hrMax} hi=${q.hrMax ? null : `Ohne Angabe rechnet VITALIS mit etwa ${V.perf(p).hrMax}, geschätzt aus deinem Alter.`}/></div>`}`;
  };

  /* ---------- Schritt 5: Zeit ---------- */
  const Time = ({ p, up, er }) => {
    const a = p.avail,
      set = x => up({ avail: { ...a, ...x } }),
      day = (i, x) => set({ days: a.days.map((d, k) => (k === i ? { ...d, ...x } : d)) }),
      sum = V.sum(a.days, d => (d.on ? d.m : 0)) / 60,
      s = p.sleep;
    return html`<section class="card col g16"><${Range} l="Trainingszeit pro Woche" v=${a.hours} on=${v => set({ hours: v })} min=${1} max=${18} step=${0.5} show=${v => F.n(v, 1) + ' h'}/>${sum < a.hours && html`<p class="sm or">Deine Tage unten ergeben zusammen nur ${F.n(sum, 1)} h.</p>`}</section>
    <section class="card col g6"><div class="row sb" style=${{ marginBottom: 6 }}><h3 class="h3">Verfügbare Zeit je Wochentag</h3></div>${a.days.map(
      (d, i) => {
        const v = d.on ? d.m : 0;
        return html`<div key=${i} class="row g10" style=${{ minHeight: 42 }}><label class="md fn" style=${{ width: 26 }} htmlFor=${'av' + i}>${V.DAY2[i]}</label><input id=${'av' + i} type="range" min="0" max="240" step="15" value=${v} style=${{ '--v': v / 2.4 + '%', flex: 1, '--t': 'var(--s4)' }} aria-valuetext=${v ? v + ' Minuten' : 'kein Training'} onChange=${e => day(i, { on: +e.target.value > 0, m: +e.target.value || d.m })}/><span class="sm tn fn" style=${{ width: 62, textAlign: 'right', color: v ? 'var(--ink)' : 'var(--ink3)' }}>${v ? F.dur(v) : 'frei'}</span></div>`;
      },
    )}${er.days && html`<p class="sm rd" role="alert">${er.days}</p>`}<p class="sm mu mt4">Ganz links bedeutet: kein Training. An Diensttagen begrenzt zusätzlich der Dienst das Fenster.</p></section>
    <${Chips} l="Tage mit flexibler Dauer" multi sm v=${a.days.map((d, i) => (d.flex ? i : -1)).filter(i => i >= 0)} on=${v => set({ days: a.days.map((d, i) => ({ ...d, flex: v.includes(i) })) })} o=${V.DAY2.map((x, i) => [i, x])}/>
    <${Range} l="Längste Einheit an einem Tag" v=${a.maxDay} on=${v => set({ maxDay: v })} min=${30} max=${360} step=${15} show=${F.dur}/>
    <${Chips} l="Am liebsten trainiere ich" multi v=${a.prefer} on=${v => set({ prefer: v })} o=${[
      ['morning', 'Morgens'],
      ['noon', 'Mittags'],
      ['afternoon', 'Nachmittags'],
      ['evening', 'Abends'],
    ]}/>
    <section class="card col g16"><h3 class="h3">Schlaf</h3><${Range} l="Schlafbedarf" v=${s.need} on=${v => up({ sleep: { ...s, need: v } })} min=${6} max=${10} step=${0.25} show=${v => F.dur(v * 60)}/><div class="grid2"><${Text} l="Normalerweise ins Bett" type="time" v=${s.bed} on=${v => up({ sleep: { ...s, bed: v } })}/><${Text} l="Normalerweise wach" type="time" v=${s.wake} on=${v => up({ sleep: { ...s, wake: v } })}/></div>${er.sleep && html`<p class="sm rd" role="alert">${er.sleep}</p>`}<p class="sm mu">Rund um Früh- und Nachtdienste verschiebt VITALIS das Schlaffenster und plant dort kein Training.</p></section>
    <${Text} l="Was VITALIS noch wissen sollte" r="freiwillig" area v=${a.notes} on=${v => set({ notes: v })} maxLength="400" placeholder="z. B. mittwochs Kinderbetreuung ab 16 Uhr" hi="Der Coach berücksichtigt das. Feste Termine gehören besser in den Kalender."/>`;
  };

  /* ---------- Schritt 6: Dienst ---------- */
  const Duty = ({ p, up, st }) => {
    const a = p.avail,
      k = a.job || (a.shift ? 'shift' : null),
      set = v => up({ avail: { ...a, job: v, shift: v === 'shift' || v === 'irr', irregular: v === 'irr' || v === 'shift' } }),
      t = D.today(),
      S = st.cal.filter(e => e.type === 'shift' && e.ok !== false && e.date >= t).sort(V.by(e => e.date)),
      un = st.cal.filter(e => e.ok === false).length,
      n = S.length;
    return html`<${V.PhoneCard} done=${() => k || set('shift')}/><${Chips} l="Arbeitszeiten" v=${k} on=${set} o=${[
      ['fixed', 'Feste Zeiten', 'work'],
      ['shift', 'Schichtdienst', 'calrep'],
      ['irr', 'Unregelmäßig', 'shuffle'],
      ['none', 'Ohne feste Zeiten', 'coffee'],
    ]}/>
    ${
      k &&
      k !== 'none' &&
      html`<div class="card ls">${k === 'fixed' && html`<${Item} icon="work" t="Arbeitstage und Zeiten eintragen" s="Zum Beispiel Montag bis Freitag" chev onClick=${() => nav.sheet('fixed')}/>`}${k !== 'fixed' && html`<${Item} icon="calrep" t="Wiederkehrendes Muster" s="Wechselschicht über mehrere Wochen" chev onClick=${() => nav.push('pattern')}/><${Item} icon="cal" t="Dienste im Kalender antippen" s="Dienstart wählen, Tage markieren" chev onClick=${() => nav.push('roster')}/>`}<${Item} icon="upload" t="Kalenderdatei importieren (ICS)" s="Dienste werden erkannt und dir zur Bestätigung gezeigt" chev onClick=${() => nav.sheet('ics')}/><${Item} icon="edit" t="Als Text eingeben" s="Mo Früh, Di 14–22 Spät, Mi N" chev onClick=${() => nav.sheet('textRoster')}/><${Item} icon="tag" t="Dienstzeiten und Begriffe anpassen" s=${st.types
        .filter(x => x.start && x.kind !== 'dutysport')
        .slice(0, 3)
        .map(x => `${x.name} ${x.start}–${x.end}`)
        .join(', ')} chev onClick=${() => nav.push('types')}/></div>`
    }
    ${un > 0 && html`<button type="button" class="card t row g12" onClick=${() => nav.push('roster')}><span class="ic c-orange"><${Icon} n="calcheck"/></span><span class="f1 col g2"><span class="md">${un} Termine warten auf Bestätigung</span><span class="sm mu">Vorher zählen sie nicht als Arbeitszeit</span></span><${Icon} n="right" s="18" c="mu2"/></button>`}
    ${
      n > 0 &&
      html`<section class="card col g12"><div class="row sb g8"><h3 class="h3">Die nächsten zwei Wochen</h3><span class="sm mu">${n} Dienste bis ${F.dm(V.last(S).date)}</span></div><div class="mon">${V.DAY2.map(x => html`<span key=${x} class="hd">${x}</span>`)}${D.range(
        D.mon(t),
        14,
      ).map(d => {
        const w = V.day(st, d).shifts.find(x => x.kind !== 'dutysport');
        return html`<div key=${d} class="dc" style=${{ minHeight: 50, background: 'var(--s2)', opacity: d < t ? 0.4 : 1 }}><span class="xs mu">${+d.slice(8)}</span><span class=${'duty ' + (w ? w.kind : 'free')}>${w ? V.KINDS[w.kind].l : '–'}</span></div>`;
      })}</div></section>`
    }
    ${k && k !== 'none' && html`<div class="card"><${Range} l="Arbeitsweg, einfache Strecke" v=${p.commute ?? 30} on=${v => up({ commute: v })} min=${0} max=${120} step=${5} show=${v => v + ' min'}/></div>`}<p class="sm mu">Einen laufenden Abgleich mit deinem Handy-Kalender gibt es nicht. Claude kann ihn aber im Chat auslesen${V.WEB ? ', die Antwort fügst du hier ein und prüfst sie' : ' und hier zur Prüfung bereitlegen'}.</p>`;
  };

  /* ---------- Schritt 7: Ernährung ---------- */
  const Food = ({ p, up, st }) => {
    const d = p.diet,
      set = x => up({ diet: { ...d, ...x } }),
      [q, setQ] = useState(''),
      L =
        q.trim().length > 1
          ? V.FOODS.filter(f => f.name.toLowerCase().includes(q.trim().toLowerCase()) && !d.dislikes.includes(f.id)).slice(0, 8)
          : [],
      n = V.recipesFor({ ...st, profile: p }).length;
    return html`<${Chips} l="Ernährungsweise" v=${d.style} on=${v => set({ style: v })} o=${Object.entries(V.DIETS)}/><${Chips} l="Allergien und Unverträglichkeiten" multi sm v=${d.allergies} on=${v => set({ allergies: v })} o=${Object.entries(V.ALLERGENS)}/>
    <div class="fd"><${Text} l="Mag ich nicht" r="freiwillig" v=${q} on=${setQ} placeholder="Zutat suchen, z. B. Pilze"/>${
      L.length > 0 &&
      html`<div class="row wrap g6 mt4">${L.map(
        f =>
          html`<button key=${f.id} type="button" class="ch sm" onClick=${() => {
            set({ dislikes: [...d.dislikes, f.id] });
            setQ('');
          }}><${Icon} n="plus" s="16"/>${f.name}</button>`,
      )}</div>`
    }${q.trim().length > 1 && !L.length && html`<span class="hi">Keine passende Zutat gefunden.</span>`}${
      d.dislikes.length > 0 &&
      html`<div class="row wrap g6 mt4">${d.dislikes.map(id => {
        const f = V.food(st, id);
        return html`<button key=${id} type="button" class="ch sm" aria-pressed="true" aria-label=${(f ? f.name : id) + ' entfernen'} onClick=${() => set({ dislikes: d.dislikes.filter(x => x !== id) })}>${f ? f.name : id}<${Icon} n="x" s="15"/></button>`;
      })}</div>`
    }</div>
    <${Chips} l="Mahlzeiten pro Tag" v=${d.meals} on=${v => set({ meals: v })} o=${[
      [3, '3'],
      [4, '3 + 1 Snack'],
      [5, '3 + 2 Snacks'],
    ]}/><div class="card"><${Toggle} l="Weniger Kohlenhydrate bevorzugt" s="An langen und intensiven Tagen bleiben sie trotzdem höher" v=${d.lowcarb} on=${v => set({ lowcarb: v })}/></div>
    <p class="sm mu">${n} Rezepte passen zu deinen Angaben.${d.allergies.length ? ' Prüfe bei Allergien immer auch die Verpackung.' : ''} Den Energiebedarf berechnet VITALIS täglich neu, eigene Zielwerte sind im Bereich Ernährung möglich.</p>`;
  };

  /* ---------- Schritt 8: Zusammenfassung mit Planvorschau ---------- */
  const Sum = ({ p, st, gen, setGen, edit }) => {
    const t = D.today(),
      s2 = useMemo(
        () => ({
          ...st,
          profile: p,
          body: p.weight ? [...st.body, { id: 'x', date: t, w: p.weight }] : st.body, // die Angabe von eben gilt, auch neben übernommenen Werten
          plan: { ...st.plan, start: st.plan.start || D.mon(t), baseHours: st.plan.baseHours ?? V.recentHours(st) },
        }),
        [p, st],
      ),
      g = useMemo(() => V.generate(s2, t, 4), [s2]),
      T = V.targets({ ...s2, plan: { ...s2.plan, sessions: g.sessions } }, t),
      e = V.mainEvent(s2),
      est = V.perf(p).est,
      miss = [],
      w1 = D.range(t, 7),
      L = g.sessions.filter(s => w1.includes(s.date) && s.status === 'planned');
    useEffect(() => {
      setGen(g);
    }, [g]);
    if (p.sports.some(x => ['run', 'tri', 'hyrox'].includes(x)) && est.run) miss.push('Laufbestzeit');
    if (p.sports.some(x => ['bike', 'tri'].includes(x)) && est.bike) miss.push('FTP');
    if (p.sports.some(x => ['swim', 'tri'].includes(x)) && est.swim) miss.push('Schwimmzeit');
    if (est.hr) miss.push('maximale Herzfrequenz');
    return html`<section class="card lime col g12"><span class="md">${V.goalName(p.goals.primary)}${e ? `, ${e.name}` : ''}</span><${Big} v=${e ? D.diff(t, e.date) : F.n(p.avail.hours, 1)} u=${e ? 'Tage bis zum Start' : 'Stunden pro Woche'} c="n1"/><span class="mu">Schwerpunkt ${V.FOCUS[V.focus(s2).id]}. ${g.added.length} Einheiten in den nächsten vier Wochen, abgestimmt auf ${st.cal.some(c => c.type === 'shift') ? 'Dienst, Schlaf und deine Zeitfenster' : 'Schlaf und deine Zeitfenster'}.</span></section>${V.baseText(st) && html`<${ui.Note} icon="history">${V.baseText(st)}<//>`}
    <section class="col g12"><h3 class="h3">Deine ersten sieben Tage</h3>${L.length ? html`<div class="card ls">${L.map(s => html`<${Item} key=${s.id} icon=${V.sport(s.sport).icon} tone=${ui.sportTone(s.sport)} t=${s.title} s=${`${F.rel(s.date)}, ${s.start} Uhr, ${F.dur(s.dur)}`} r=${html`<span class="sm mu">${{ easy: 'locker', mod: 'mittel', hard: 'intensiv' }[s.int]}</span>`}/>`)}</div>` : html`<p class="mu sm">In den nächsten sieben Tagen ist kein passendes Fenster frei. Mehr Zeit oder andere Trainingstage helfen.</p>`}</section>
    <section class="card"><div class="grid2"><${ui.Stat} l="Energie heute" v=${F.n(U.e(T.kcal))} u=${U.el} d=${T.typeName}/><${ui.Stat} l="Protein" v=${T.p} u="g" d=${`${F.n(T.p / T.w, 1)} g pro kg`}/></div></section>${T.notes.map(x => html`<${ui.Note} key=${x}>${x}<//>`)}
    ${miss.length > 0 && html`<${ui.Note} icon="bulb" t="li">Noch geschätzt: ${miss.join(', ')}. Du kannst die Werte jederzeit im Profil ergänzen, dann werden deine Zielbereiche genauer.<//>`}
    <${ui.Note} icon="heart">VITALIS gibt Trainings- und Ernährungsempfehlungen für gesunde Erwachsene und ersetzt keine ärztliche Beratung. Kläre Beschwerden oder Vorerkrankungen vorher ab.<//>${edit && html`<p class="sm mu">Beim Neuberechnen werden offene automatische Einheiten ersetzt. Erledigtes und selbst Angelegtes bleibt.</p>`}`;
  };

  const STEPS = [
    ['personal', 'Wer bist du?', 'Damit rechnen Energiebedarf, Pulszonen und Trainingsgewichte.', Personal],
    ['goals', 'Was möchtest du erreichen?', 'Ein Hauptziel gibt die Richtung vor, weitere laufen mit.', Goals],
    ['events', 'Wettkämpfe und Termine', 'Mit einem Datum plant VITALIS rückwärts.', Events, 1],
    ['sport', 'Was trainierst du?', 'Wähle alles, was in deinen Plan soll.', Sport],
    ['time', 'Wann hast du Zeit?', 'Der Plan füllt nur, was du hier freigibst.', Time],
    ['duty', 'Wie arbeitest du?', 'Training, Schlaf und Erholung richten sich nach deinem Dienst.', Duty, 1],
    ['food', 'Wie isst du?', 'Rezepte, Essensplan und Einkaufsliste berücksichtigen das.', Food, 1],
    ['sum', 'Dein Start', 'Noch ist nichts festgelegt. Prüfe den Vorschlag.', Sum],
  ];
  /** Profilentwurf übernehmen und Gewicht als Messung festhalten */
  const commit = (n, p, old) => {
    const t = D.today(),
      w0 = V.weightAt({ ...n, profile: old }),
      g = Object.fromEntries(Object.entries(p.girth || {}).filter(x => x[1] != null));
    n.profile = { ...p, name: p.name.trim() };
    const ch = p.weight && (!n.body.some(b => b.w) || Math.abs(p.weight - w0) > 0.04),
      x = {};
    if (p.bodyfat != null && p.bodyfat !== old.bodyfat) x.bf = p.bodyfat;
    for (const k in g) if (g[k] !== (old.girth || {})[k]) x[k] = g[k];
    if (ch || Object.keys(x).length) {
      const b = n.body.find(q => q.date === t),
        v = { ...(ch ? { w: p.weight } : {}), ...x, src: 'user' };
      if (b) Object.assign(b, v);
      else n.body.push({ id: V.uid('b'), date: t, ...v });
    }
    if (!n.profile.goals.start || n.profile.goals.start.weight == null)
      n.profile.goals = { ...n.profile.goals, start: { ...(n.profile.goals.start || {}), weight: p.weight } };
    if (p.perf.bike.ftp && (p.perf.bike.ftp !== (old.perf.bike || {}).ftp || !(p.perf.hist || []).some(x => x.k === 'ftp')))
      n.profile.perf = { ...p.perf, hist: [...(p.perf.hist || []), { k: 'ftp', date: t, v: p.perf.bike.ftp }] };
  };
  /* Aktuellen Stand für die Bearbeitung vorbereiten: letztes gemessenes Gewicht statt Startgewicht */
  const draftOf = st => {
    const p = V.clone(st.profile);
    if (st.body.some(b => b.w)) p.weight = V.weightAt(st);
    const bf = V.bodyLast(st, 'bf');
    if (bf != null) p.bodyfat = bf;
    return p;
  };

  V.Onboarding = ({ mode }) => {
    const st = V.useSt(),
      n = V.useNav(),
      edit = mode === 'edit',
      dr = useRef(!edit && V.ls.get('draft')).current,
      [i, setI] = useState(dr && dr.i < STEPS.length ? dr.i : 0),
      [p, setP] = useState(() => (dr && dr.p) || draftOf(st)),
      [er, setEr] = useState({}),
      [gen, setGen] = useState(null),
      box = useRef(null),
      first = useRef(p),
      S = STEPS[i],
      C = S[3],
      up = x => {
        setP(q => ({ ...q, ...x }));
        setEr({});
      };
    useEffect(() => {
      if (edit) return;
      const t = setTimeout(() => V.ls.set('draft', { i, p }), 400);
      return () => clearTimeout(t);
    }, [i, p]);
    useEffect(() => {
      if (box.current) box.current.scrollTop = 0;
    }, [i]);
    const go = k => {
      if (k > i) {
        const e = V.checkStep(S[0], p);
        setEr(e);
        if (Object.keys(e).length) {
          setTimeout(() => {
            const x = box.current && box.current.querySelector('.bad,[role=alert]');
            if (x) x.scrollIntoView({ block: 'center', behavior: 'smooth' });
          }, 60);
          return;
        }
      }
      /* Die vorbelegte Ausrüstung gilt, sobald der Schritt mit den Sportarten hinter einem liegt */
      const q = k > i && S[0] === 'sport' && !p.equip ? { ...p, equip: V.kitGuess(p) } : p;
      if (q !== p) setP(q);
      if (!edit)
        V.mut(
          ['profile'],
          x => {
            x.profile = { ...q, name: (q.name || '').trim() };
          },
          { undo: false },
        );
      setI(k);
    };
    const leave = async () => {
      if (edit) {
        if (
          p !== first.current &&
          !(await V.confirm({
            title: 'Änderungen verwerfen?',
            text: 'Deine Eingaben aus diesem Durchlauf gehen verloren. Bereits gespeicherte Termine und Wettkämpfe bleiben.',
            ok: 'Verwerfen',
            no: 'Weiter bearbeiten',
            danger: true,
          }))
        )
          return;
        nav.set({ onb: null, stack: [], sheets: [] });
      } else {
        V.ls.set('draft', { i, p });
        V.leaveSetup();
      }
    };
    const end = plan => {
      V.mut(
        ['profile', 'body', 'plan'],
        x => {
          commit(x, p, st.profile);
          x.onboarded = true;
          if (plan && gen)
            x.plan = {
              ...x.plan,
              start: x.plan.start || D.mon(D.today()),
              baseHours: x.plan.baseHours ?? V.recentHours(st),
              sessions: gen.sessions,
              dropped: gen.dropped,
            };
        },
        { undo: edit },
      );
      V.finishSetup();
      V.toast(edit ? (plan ? 'Angaben und Trainingsplan aktualisiert' : 'Angaben gespeichert') : `Willkommen bei VITALIS, ${p.name.trim()}`);
    };
    const top = V.last(n.stack),
      View = top && V.views[top.v],
      last = i === STEPS.length - 1;
    return html`<div class="full" style=${{ animation: 'none', zIndex: 10 }}>
    <header class="col g12" style=${{ padding: 'calc(var(--sat) + 10px) 16px 10px', maxWidth: 652, width: '100%', marginInline: 'auto' }}><div class="row sb g8"><${IB} n=${i ? 'left' : 'x'} f label=${i ? 'Zurück' : 'Einrichtung verlassen'} onClick=${() => (i ? go(i - 1) : leave())}/><span class="sm mu">Schritt ${i + 1} von ${STEPS.length}</span>${i ? html`<button type="button" class="sm md mu" style=${{ minHeight: 44, paddingInline: 6 }} onClick=${leave}>${edit ? 'Abbrechen' : 'Pausieren'}</button>` : html`<span style=${{ width: 44 }}></span>`}</div><${Ticks} p=${((i + 1) / STEPS.length) * 100} label=${`Schritt ${i + 1} von ${STEPS.length}`}/></header>
    <div class="f1" ref=${box} style=${{ overflowY: 'auto', overscrollBehavior: 'contain' }}><div class="col g20" key=${S[0]} style=${{ padding: '14px 16px 28px', '--gut': '16px', maxWidth: 652, marginInline: 'auto', animation: 'fade .25s' }}><div class="col g6"><h1 class="h0">${edit && last ? 'Deine Angaben' : S[1]}</h1><p class="mu">${edit && last ? 'Speichere sie und behalte deinen Plan, oder übernimm den neuen Vorschlag.' : S[2]}</p></div>
      ${V.found && !edit && html`<div class="card t col g10"><p class="md">In deinem Claude-Konto liegt bereits ein VITALIS-Profil${V.found.profile.name ? ` von ${V.found.profile.name}` : ''}.</p><div class="row g8"><${Btn} sm k="p" onClick=${() => V.adoptFound()}>Vorhandenes Profil öffnen<//></div><p class="xs mu2">Wenn du die neue Einrichtung abschließt, wird es ersetzt.</p></div>`}
      <${C} p=${p} up=${up} er=${er} st=${st} gen=${gen} setGen=${setGen} edit=${edit}/></div></div>
    <footer class="row g10" style=${{ padding: '12px 16px calc(var(--sab) + 14px)', borderTop: '1px solid var(--line)', maxWidth: 652, width: '100%', marginInline: 'auto' }}>${last ? html`<${Btn} class="f1" onClick=${() => end(false)}>${edit ? 'Plan behalten' : 'Ohne Plan starten'}<//><${Btn} k="p" class="f1" disabled=${!gen} onClick=${() => end(true)}>${edit ? 'Neuer Plan' : 'Plan übernehmen'}<//>` : html`${S[4] && !edit && html`<${Btn} onClick=${() => go(i + 1)}>Später<//>`}<${Btn} k="p" class="f1" onClick=${() => go(i + 1)}>Weiter<//>`}</footer>
    ${View && html`<div class="full" style=${{ zIndex: 30 }}><${ui.Err} k=${top.k}><${View} key=${top.k} p=${top.p}/><//></div>`}</div>`;
  };

  /* ---------- Einzelne Bereiche aus dem Profil bearbeiten ---------- */
  V.SECS = {
    personal: 'Persönliche Daten',
    goals: 'Ziele',
    sport: 'Sportarten und Leistung',
    time: 'Trainingszeit und Schlaf',
    duty: 'Arbeit und Dienst',
    food: 'Ernährung',
  };
  V.views.edit = ({ p: q }) => {
    const st = V.useSt(),
      k = q.sec,
      C = (STEPS.find(s => s[0] === k) || STEPS[0])[3],
      [p, setP] = useState(() => draftOf(st)),
      [er, setEr] = useState({}),
      d0 = useRef(p),
      dirty = p !== d0.current,
      up = x => {
        setP(o => ({ ...o, ...x }));
        setEr({});
      };
    const save = async () => {
      const e = V.checkStep(k, p);
      setEr(e);
      if (Object.keys(e).length) return;
      /* Die Ausrüstung hat ihre eigene Seite und kann sich seit dem Öffnen geändert haben */
      const now = st.profile,
        q = {
          ...p,
          equip: now.equip,
          perf: { ...p.perf, strength: { ...p.perf.strength, gear: now.perf.strength.gear } },
          avail: { ...p.avail, places: now.avail.places },
        };
      V.mut(['profile', 'body'], n => commit(n, q, now), { toast: 'Gespeichert' });
      d0.current = p;
      nav.back();
      const auto = V.st.plan.sessions.some(s => s.src === 'auto' && s.status === 'planned' && s.date >= D.today());
      if (
        ['goals', 'sport', 'time'].includes(k) &&
        auto &&
        (await V.confirm({
          title: 'Trainingsplan anpassen?',
          text: 'Deine Angaben haben sich geändert. VITALIS kann einen neuen Vorschlag berechnen, den du vor dem Übernehmen prüfst.',
          ok: 'Vorschlag ansehen',
          no: 'Plan behalten',
        }))
      )
        nav.sheet('genPlan');
    };
    return html`<${Page} t=${V.SECS[k]} narrow><${C} p=${p} up=${up} er=${er} st=${st} solo/><div class="stick"><${Btn} k="p" w disabled=${!dirty} onClick=${save}>${dirty ? 'Änderungen speichern' : 'Keine Änderungen'}<//></div><//>`;
  };
})();
