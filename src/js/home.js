/* VITALIS – Startseite: Was trainiere ich, wann kann ich, was esse ich, wie erholt bin ich, worauf arbeite ich hin? */
(() => {
  const { html, ui, F, D, U, nav } = V,
    { Icon, Btn, IB, Item, Pill, Big, Head, Ticks } = ui;

  /** Führt die Aktion eines Hinweises aus */
  V.go = a => {
    const st = V.st,
      d = D.today();
    (
      ({
        roster: () => nav.push('roster'),
        phone: () => nav.sheet('phoneCal'),
        sync: () => nav.sheet(V.phonePending(st) ? 'phoneCal' : 'dutySync'),
        ill: () => nav.sheet('ill'),
        replan: () => nav.sheet('replan', { list: V.replan(st), title: 'Umplanung prüfen' }),
        missed: () =>
          nav.sheet('replan', {
            list: V.missed(st),
            title: 'Ausgefallene Einheiten',
            note: 'Nichts wird automatisch nachgeholt. Du entscheidest je Einheit.',
          }),
        checkin: () => nav.sheet('checkin'),
        easier: () => nav.sheet('easier', { id: a.id }),
        session: () => nav.push('session', { id: a.id }),
        day: () => nav.push('calendar', { view: 'day', d }),
        routine: () => nav.push('routine', { id: a.id }),
        suggest: () => nav.push('suggest', { d }),
        food: () => nav.tab('food', 'diary'),
        water: () => V.act.water(d, 250),
        event: () => nav.push('event', { id: a.id }),
        load: () => nav.tab('recovery', 'load'),
        coach: () => nav.coach(true, a.ask),
        strava: () => nav.sheet('stravaPick', { weeks: 4 }),
      })[a.go] || (() => {})
    )();
  };
  V.greet = (st, h) =>
    (h < 4 ? 'Hallo' : h < 11 ? 'Guten Morgen' : h < 17 ? 'Hallo' : 'Guten Abend') + (st.profile.name ? ', ' + st.profile.name.split(' ')[0] : '');
  const initials = n =>
    (n || 'V')
      .split(/\s+/)
      .map(x => x[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  ui.Avatar = ({ st }) =>
    html`<button type="button" class="ib f" style=${{ borderRadius: '50%', fontWeight: 640, fontSize: 15 }} aria-label="Profil und Einstellungen" onClick=${() => nav.push('profile')}>${initials(st.profile.full || st.profile.name)}</button>`;
  ui.TabHead = ({ t, st, children, sub }) =>
    html`<header class="row sb g8"><div class="col g4 f1"><div class="row g8 sm mu"><span class="ell">${sub || (st.mode === 'demo' ? F.wdm(D.today()) : F.wd(D.today()) + ', ' + F.dml(D.today()))}</span>${st.mode === 'demo' && html`<${ui.DemoTag}/>`}</div><h1 class=${V.cx('h1', t.length > 15 && 'long')}>${t}</h1></div><div class="row g6 fn">${children}<${ui.Avatar} st=${st}/></div></header>`;

  const Metric = ({ l, v, u, d, good, onClick }) =>
    html`<button type="button" class="col g2" style=${{ textAlign: 'left' }} onClick=${onClick}><span class="xs mu">${l}</span><${Big} v=${v} u=${u} c="n4" s=${{ fontSize: 19 }}/><span class="xs" style=${{ color: good == null ? 'var(--ink3)' : good ? 'var(--li)' : 'var(--or)' }}>${d}</span></button>`;
  const Ready = ({ st, d, min }) => {
    const R = V.readiness(st, d),
      r = st.rec[d] || {},
      A = V.dayAdvice(st, d),
      i = V.day(st, d),
      need = st.profile.sleep.need,
      bh = V.base(st, 'hrv', d),
      bp = V.base(st, 'rhr', d),
      open = () => nav.tab('recovery', 'today');
    return html`<section class="card col g16">
    <div class="row g16"><button type="button" class="fn" onClick=${open}><${ui.Gauge} v=${R.score} label=${R.label} size=${138} big=${46}/><span class="sr">Einzelheiten zur Readiness</span></button><div class="col g6 f1"><h2 class="h2" style=${{ fontSize: 18.5 }}>${A.t}</h2><p class="sm mu">${A.x}</p></div></div>
    ${
      R.score == null
        ? html`<${Btn} k="p" icon="clip" onClick=${() => nav.sheet('checkin')}>Morgen-Check-in starten<//>`
        : html`<div class="grid3">
      <${Metric} l="Schlaf" v=${r.sleep != null ? F.dur(r.sleep * 60).replace(/\sh$/, '') : '–'} u=${r.sleep != null ? 'h' : ''} good=${r.sleep == null ? null : r.sleep >= need - 0.35} d=${r.sleep == null ? 'nicht erfasst' : r.sleep >= need - 0.1 ? 'Bedarf gedeckt' : F.dur((need - r.sleep) * 60) + ' zu wenig'} onClick=${open}/>
      <${Metric} l="Ruhepuls" v=${r.rhr ?? '–'} u=${r.rhr ? 'bpm' : ''} good=${r.rhr && bp ? r.rhr <= bp.m + bp.sd : null} d=${r.rhr && bp ? (Math.abs(r.rhr - bp.m) < 1 ? 'wie im Mittel' : `${F.n(Math.abs(r.rhr - bp.m))} ${r.rhr < bp.m ? 'unter' : 'über'} Mittel`) : 'keine Baseline'} onClick=${open}/>
      <${Metric} l="HRV" v=${r.hrv ?? '–'} u=${r.hrv ? 'ms' : ''} good=${r.hrv && bh ? r.hrv >= bh.m - bh.sd : null} d=${r.hrv && bh ? (Math.abs(r.hrv - bh.m) <= bh.sd ? 'im Normalbereich' : r.hrv > bh.m ? 'über normal' : 'unter normal') : 'keine Baseline'} onClick=${open}/></div>`
    }
    <hr class="hr"/>
    <div class="col g10"><div class="row sb g8"><span class="md">Dein Tag</span><span class="sm mu ell">${V.dutyText(i)}</span></div><${ui.DayBand} st=${st} d=${d} now=${min} onClick=${() => nav.push('calendar', { view: 'day', d })}/>
      <p class="sm mu">${V.sickOn(st, d) ? 'Trainingspause wegen Krankheit.' : i.ill && !st.plan.sessions.some(s => s.date === d && s.status !== 'skipped') ? 'Heute ist im Wiedereinstieg ein Pausentag.' : i.cap <= 0 ? 'Heute ist kein Trainingstag.' : V.openLeft(i) < 20 ? (i.openMin < 20 ? 'Heute bleibt kein sinnvolles Trainingsfenster.' : 'Dein Trainingsfenster für heute ist vorbei.') : html`Trainieren kannst du <span class="md" style=${{ color: 'var(--ink)' }}>${V.winText(i)} Uhr</span>, bis zu ${F.dur(V.openLeft(i))}.`}</p></div>
  </section>`;
  };

  /* Die Einheit des Tages: einzige Lime-Fläche der Startseite */
  V.SessionHero = ({ st, s, when }) => {
    const c = V.content(st, s),
      T = V.arch(s.arch),
      at = V.locText(st, s),
      km = V.isBox(st, s) ? null : V.estKm(st, s),
      cf = V.conflict(st, s),
      fu = V.fueling(st, s),
      rt = c.routine,
      late = V.gone(st, s);
    return html`<section class="card lime col g16" style=${{ paddingTop: 20 }}>
    <div class="row sb g8"><span class="row g8 md"><${Icon} n=${late ? 'history' : V.sport(s.sport).icon} s="22"/>${late ? `Geplant für ${s.start} Uhr` : `${when || 'Heute'}, ${s.start} Uhr`}</span>${s.key && !late && html`<span class="pill" style=${{ background: 'color-mix(in srgb,var(--hon) 13%,transparent)', color: 'var(--hon)' }}>Schlüsseleinheit</span>`}</div>
    <button type="button" class="col g6" onClick=${() => nav.push('session', { id: s.id })}><h2 class="h0" style=${{ hyphens: 'auto' }}>${s.title}</h2><span class="mu md">${F.dur(s.dur)}, ${V.INT[s.int]}${at ? ', ' + at : ''}${km ? `, etwa ${U.km(km, km < 10 ? 1 : 0)}` : ''}</span></button>
    ${c.steps ? html`<${ui.Profile} steps=${c.steps} dark h=${62}/>` : c.ex ? html`<div class="row wrap g6">${c.ex.slice(0, 5).map(e => html`<span key=${e.id} class="pill" style=${{ background: 'color-mix(in srgb,var(--hon) 13%,transparent)', color: 'var(--hon)' }}>${V.exName(e.id)}</span>`)}${c.ex.length > 5 && html`<span class="pill" style=${{ background: 'none', color: 'var(--hon)' }}>+${c.ex.length - 5}</span>`}</div>` : rt ? html`<p class="mu">${rt.steps.length} Übungen, geführt mit Timer.</p>` : null}
    ${late ? html`<p class="mu sm">Schon trainiert? Dann trag die Einheit nach. Sonst such dir einen neuen Termin.</p>` : cf ? html`<p class="row top g8 md"><${Icon} n="alert" s="20"/><span>Diese Einheit ${cf.text}.</span></p>` : html`<p class="mu sm">${T.why}${fu && s.dur >= 90 ? ` Unterwegs ${fu.during.split(' und ')[0]} pro Stunde einplanen.` : ''}</p>`}
    <div class="row g8">${late ? html`<${Btn} k="k" icon="edit" class="f1" onClick=${() => nav.sheet('logForm', { id: s.id })}>Nachtragen<//>` : cf ? html`<${Btn} k="k" class="f1" onClick=${() => nav.sheet('move', { id: s.id })}>Neuen Termin finden<//>` : html`<${Btn} k="k" icon="play" class="f1" onClick=${() => V.startSession(s)}>Starten<//>`}${late ? s.arch !== 'race' && html`<${Btn} k="o" onClick=${() => nav.sheet('move', { id: s.id })}>Verschieben<//>` : html`<${Btn} k="o" onClick=${() => nav.sheet('adjust', { id: s.id })}>Anpassen<//>`}</div>
  </section>`;
  };
  const Today = ({ st, d }) => {
    const S = st.plan.sessions
        .filter(s => s.date === d && s.status === 'planned')
        .sort((a, b) => V.gone(st, a) - V.gone(st, b) || (a.prio ?? 3) - (b.prio ?? 3)),
      L = st.log.filter(l => l.date === d),
      i = V.day(st, d),
      k = V.illNow(st, d);
    if (k && k.c.phase !== 'ramp') return html`<${V.IllCard} st=${st} k=${k}/>`;
    return html`<div class="col g12">${k && html`<${V.IllRow} st=${st}/>`}${S.length > 0 && html`<${V.SessionHero} st=${st} s=${S[0]}/>`}
    ${S.slice(1).map(s => html`<div key=${s.id} class="card t"><${Item} icon=${V.sport(s.sport).icon} tone=${ui.sportTone(s.sport)} t=${s.title} s=${`${s.start} Uhr, ${F.dur(s.dur)}${V.locText(st, s) ? ', ' + V.locText(st, s) : ''}${V.gone(st, s) ? ', noch offen' : ''}`} chev onClick=${() => nav.push('session', { id: s.id })}/></div>`)}
    ${L.map(l => html`<button key=${l.id} type="button" class="card t row g12" onClick=${() => nav.push('log', { id: l.id })}><span class="ic lime"><${Icon} n="check" w="2.6"/></span><span class="f1 col g2"><span class="md">${l.title} geschafft</span><span class="sm mu">${F.dur(l.dur)}${l.dist ? ', ' + U.km(l.dist) : ''}${l.vol ? ', ' + U.kg(l.vol, 0) + ' Volumen' : ''}, Belastung ${l.load}</span></span><${Icon} n="right" s="18" c="mu2"/></button>`)}
    ${!S.length && !L.length && !st.plan.sessions.some(s => s.status === 'planned' && s.date >= d) && html`<section class="card lime col g16"><div class="col g6"><h2 class="h1">Noch kein Trainingsplan</h2><p class="mu">VITALIS verteilt deine Einheiten auf freie Fenster. Du siehst den Vorschlag, bevor etwas gespeichert wird.</p></div><div class="row g8"><${Btn} k="k" class="f1" icon="wand" onClick=${() => nav.sheet('genPlan')}>Plan erstellen<//><${Btn} k="o" onClick=${() => nav.sheet('addSession', { d })}>Einheit<//></div></section>`}
    ${!S.length && !L.length && st.plan.sessions.some(s => s.status === 'planned' && s.date >= d) && html`<section class="card col g12"><div class="row g12"><span class="ic"><${Icon} n="sofa"/></span><div class="f1 col g2"><h2 class="h3">${i.vacation ? 'Urlaub und kein Training geplant' : 'Heute ist Ruhetag'}</h2><p class="sm mu">Lockere Bewegung oder zehn Minuten Mobility tun trotzdem gut.</p></div></div><div class="row wrap g8"><${Btn} sm icon="mobility" onClick=${() => nav.push('routine', { id: 'mob10' })}>Mobility<//><${Btn} sm icon="plus" onClick=${() => nav.sheet('addSession', { d })}>Einheit hinzufügen<//></div></section>`}
  </div>`;
  };

  /* Dein Coach */
  V.Hints = ({ st, now, max = 3 }) => {
    V.useStrava();
    V.useInbox();
    const H = V.hints(st, now),
      [all, setAll] = React.useState(false),
      L = all ? H : H.slice(0, max);
    return html`<section class="col g12"><${Head} t="Dein Coach" a="Fragen" onA=${() => nav.coach(true)}/>
    ${!L.length ? html`<div class="card t"><${Item} icon="ccheck" tone="c-lime" t="Alles im Plan" s="Im Moment gibt es nichts, was du anpassen müsstest."/></div>` : html`<div class="card ls">${L.map(x => html`<div key=${x.id} class="col g8" style=${{ padding: '13px 0' }}><div class="row top g12"><span class="ic" style=${{ width: 36, height: 36, borderRadius: 12 }}><${Icon} n=${x.icon} s="19"/></span><div class="f1 col g4"><p class="md" style=${{ lineHeight: 1.36 }}>${x.text}</p><p class="sm mu">${x.why}</p></div><button type="button" class="ib mu2" style=${{ width: 34, height: 34, margin: '-5px -8px 0 0' }} aria-label="Hinweis ausblenden" onClick=${() => V.act.dismiss(x.id)}><${Icon} n="x" s="17"/></button></div>${x.act && html`<div style=${{ paddingLeft: 48 }}><${Btn} sm onClick=${() => V.go(x.act)}>${x.act.t}<//></div>`}</div>`)}</div>`}
    ${H.length > max && html`<button type="button" class="sm md li" style=${{ minHeight: 40, alignSelf: 'flex-start' }} onClick=${() => setAll(!all)}>${all ? 'Weniger zeigen' : `${H.length - max} weitere Hinweise`}</button>`}</section>`;
  };
  /* Ernährung kompakt */
  V.Macro = ({ l, v, t, c }) =>
    html`<div class="col g6 f1"><div class="row sb base"><span class="sm mu">${l}</span></div><${Ticks} p=${(v / Math.max(1, t)) * 100} c=${c} s label=${`${l}: ${F.n(v)} von ${t} Gramm`}/><span class="sm tn"><span class="md">${F.n(v)}</span><span class="mu2"> / ${F.n(t)} g</span></span></div>`;
  V.WaterRow = ({ st, d, T }) => {
    const w = V.dayFood(st, d).water || 0;
    return html`<div class="row g12"><span class="ic c-blue"><${Icon} n="drop"/></span><div class="f1 col g6"><div class="row sb"><span class="md">Trinken</span><span class="sm tn"><span class="md">${F.n(w / 1000, 2)}</span><span class="mu2"> / ${F.n(T.water / 1000, 1)} l</span></span></div><${Ticks} p=${(w / T.water) * 100} c="blue" s label=${`${w} von ${T.water} Milliliter getrunken`}/></div><button type="button" class="ib f" aria-label="250 Milliliter abziehen" onClick=${() => V.act.water(d, -250)}><${Icon} n="minus" s="19"/></button><button type="button" class="ib f" aria-label="250 Milliliter hinzufügen" onClick=${() => V.act.water(d, 250)}><${Icon} n="plus" s="19"/></button></div>`;
  };
  const Food = ({ st, d }) => {
    const T = V.targets(st, d),
      E = V.eaten(st, d),
      left = T.kcal - E.kcal;
    return html`<section class="col g12"><${Head} t="Ernährung" a="Tagebuch" onA=${() => nav.tab('food', 'diary')}/><div class="card col g16"><div class="row end sb g12"><div class="col g2"><${Big} v=${F.n(V.round(Math.abs(U.e(left)), 1))} u=${`${U.el} ${left >= 0 ? 'übrig' : 'über Ziel'}`} c="n2"/><span class="sm mu">${F.n(U.e(E.kcal))} von ${F.n(U.e(T.kcal))} ${U.el}, ${T.typeName}</span></div><${Btn} sm icon="plus" onClick=${() => nav.sheet('addFood', { d })}>Eintragen<//></div><${Ticks} p=${(E.kcal / T.kcal) * 100} label="Kalorien"/><div class="row g12"><${V.Macro} l="Protein" v=${E.p} t=${T.p} c="c-lime"/><${V.Macro} l="Kohlenhydrate" v=${E.c} t=${T.c} c="blue"/><${V.Macro} l="Fett" v=${E.f} t=${T.f} c="orange"/></div><hr class="hr"/><${V.WaterRow} st=${st} d=${d} T=${T}/></div></section>`;
  };
  /* Wochenfortschritt */
  V.WeekBars = ({ st, mon, onDay, h: H = 78 }) => {
    const days = D.range(mon, 7),
      v = days.map(d => ({
        d,
        done: V.sum(
          st.log.filter(l => l.date === d),
          l => l.dur,
        ),
        plan: V.sum(
          st.plan.sessions.filter(s => s.date === d && s.status === 'planned'),
          s => s.dur,
        ),
        i: V.day(st, d),
      })),
      mx = Math.max(60, ...v.map(x => x.done + x.plan)),
      t = D.today();
    return html`<div class="grid" style=${{ display: 'grid', gridTemplateColumns: 'repeat(7,minmax(0,1fr))', gap: 5 }}>${v.map(x => {
      const w = x.i.shifts.find(s => s.kind !== 'dutysport');
      return html`<button key=${x.d} type="button" class="col g6" style=${{ alignItems: 'center' }} onClick=${() => onDay && onDay(x.d)} aria-label=${`${F.wdl(x.d)}: ${x.done} Minuten erledigt, ${x.plan} Minuten geplant, ${V.dutyText(x.i)}`}><span class="col end" style=${{ height: H, width: '100%', maxWidth: 34, justifyContent: 'flex-end', gap: 2 }}>${x.plan > 0 && html`<span style=${{ width: '100%', height: (x.plan / mx) * H, borderRadius: 6, boxShadow: 'inset 0 0 0 1.6px var(--line2)', background: 'repeating-linear-gradient(0deg,var(--s4) 0 2px,transparent 2px 5px)' }}></span>`}${x.done > 0 && html`<span style=${{ width: '100%', height: (x.done / mx) * H, borderRadius: 6, background: 'var(--c-lime)' }}></span>`}${!x.plan && !x.done && html`<span style=${{ width: '100%', height: 3, borderRadius: 2, background: 'var(--s4)' }}></span>`}</span><span class="xs" style=${{ fontWeight: x.d === t ? 680 : 480, color: x.d === t ? 'var(--ink)' : 'var(--ink2)' }}>${F.wd(x.d)}</span><span class=${'duty ' + (w ? w.kind : 'free')}>${w ? V.KINDS[w.kind].l : '–'}</span></button>`;
    })}</div>`;
  };
  const Week = ({ st, d }) => {
    const mon = D.mon(d),
      w = V.weekSum(st, mon),
      i = V.weekInfo(st, mon);
    return html`<section class="col g12"><${Head} t="Diese Woche" a="Plan" onA=${() => nav.tab('training', 'week')}/><div class="card col g16"><div class="row sb top g12"><${ui.Stat} l="Trainiert" v=${F.dur(w.doneMin).replace(/\s(h|min)$/, '')} u=${w.doneMin < 60 ? 'min' : 'h'} d=${`von ${F.dur(Math.max(w.planMin, w.doneMin))}`}/><${ui.Stat} l="Einheiten" v=${w.done} u=${'von ' + w.n}/><div class="col g4" style=${{ alignItems: 'flex-end' }}><span class="sm mu">Phase</span><${Pill} t="a">${i ? V.PHASES[i.phase].name : 'Kein Plan'}<//>${i && i.deload && html`<span class="xs mu2">Entlastungswoche</span>`}</div></div><${V.WeekBars} st=${st} mon=${mon} onDay=${x => nav.push('calendar', { view: 'day', d: x })}/></div></section>`;
  };

  /* Wettkampf-Countdown mit Phasenleiste */
  V.PhaseLine = ({ st, e, d = D.today() }) => {
    const start = st.plan.start && st.plan.start < e.date ? st.plan.start : d,
      ws = V.weeks(st).filter(w => w.mon >= D.mon(start) && w.mon <= e.date),
      n = ws.length || 1,
      now = V.clamp((D.diff(ws[0] ? ws[0].mon : start, d) / (n * 7)) * 100, 0, 100),
      g = [];
    for (const w of ws) {
      const l = V.last(g);
      if (l && l.p === w.phase) l.n++;
      else g.push({ p: w.phase, n: 1 });
    }
    return html`<div class="col g6"><div style=${{ position: 'relative' }}><div class="row g2" style=${{ height: 20 }}>${ws.map(w => html`<span key=${w.mon} title=${`${F.dm(w.mon)}: ${V.PHASES[w.phase].name}, ${F.n(w.hours, 1)} h`} style=${{ flex: 1, height: V.clamp((w.hours / 9) * 100, 24, 100) + '%', alignSelf: 'flex-end', borderRadius: 2, background: w.mon <= d ? 'var(--c-lime)' : 'var(--s4)', opacity: w.mon <= d ? (w.phase === V.phaseNow(st, d) ? 1 : 0.5) : 1 }}></span>`)}</div><span style=${{ position: 'absolute', left: `calc(${now}% - 1px)`, top: -4, bottom: -4, width: 2, background: 'var(--ink)' }}></span></div><div class="row g2 xs mu">${g.map((x, i) => html`<span key=${i} class="ell" style=${{ flex: x.n, color: x.p === V.phaseNow(st, d) ? 'var(--ink)' : undefined, fontWeight: x.p === V.phaseNow(st, d) ? 620 : 400 }}>${(l => (x.n / n > l.length * 0.0185 ? l : ''))(V.PHASES[x.p].name.replace('Wettkampfspezifisch', 'Spezifisch'))}</span>`)}</div></div>`;
  };
  const Event = ({ st, d }) => {
    const N = V.nextEvents(st, d),
      e = V.mainEvent(st, d);
    if (!e)
      return html`<section class="col g12"><${Head} t="Dein Ziel"/><div class="card"><${ui.Empty} icon="trophy" t="Noch kein Wettkampf eingetragen" x="Mit einem Termin plant VITALIS rückwärts: Grundlage, Aufbau, Tapering und Erholung." a="Wettkampf hinzufügen" onA=${() => nav.sheet('eventForm')}/></div></section>`;
    const n = D.diff(d, e.date),
      p = V.predict(st, e);
    return html`<section class="col g12"><${Head} t="Dein Ziel" a="Wettkämpfe" onA=${() => nav.push('events')}/><button type="button" class="card col g16" onClick=${() => nav.push('event', { id: e.id })}><div class="row sb top g12"><div class="col g4 f1"><h3 class="h2">${e.name}</h3><span class="sm mu">${F.wdl(e.date)}, ${F.date(e.date)}</span><span class="sm mu">${V.EVENTS[e.type].name}</span></div><div class="col" style=${{ alignItems: 'flex-end' }}><${Big} v=${n} c="n1"/><span class="sm mu">${n === 1 ? 'Tag' : 'Tage'}</span></div></div><${V.PhaseLine} st=${st} e=${e}/>${e.goal && p.mid && html`<div class="row sb g12 sm"><span class="mu">Zielzeit <span class="md tn" style=${{ color: 'var(--ink)' }}>${F.hsec(e.goal)}</span></span><span class="mu">Stand heute etwa <span class="md tn" style=${{ color: 'var(--ink)' }}>${F.hsec(p.mid)}</span></span></div>`}</button>
    ${N.filter(x => x.id !== e.id)
      .slice(0, 2)
      .map(
        x =>
          html`<div key=${x.id} class="card t"><${Item} icon="flag" t=${x.name} s=${`${F.wdm(x.date)}, ${V.PRIO[x.prio]}`} r=${html`<span class="md">${D.diff(d, x.date)}</span> <span class="sm mu">Tage</span>`} onClick=${() => nav.push('event', { id: x.id })}/></div>`,
      )}</section>`;
  };
  const Next = ({ st, d }) => {
    const L = st.plan.sessions.filter(s => s.status === 'planned' && s.date > d).slice(0, 3);
    if (!L.length) return null;
    return html`<section class="col g12"><${Head} t="Als Nächstes" a="Kalender" onA=${() => nav.push('calendar', { view: 'week' })}/><div class="card ls">${L.map(s => html`<${V.SRow} key=${s.id} st=${st} s=${s} day/>`)}</div></section>`;
  };
  V.SRow = ({ st, s, day }) => {
    const cf = V.conflict(st, s),
      dn = s.status === 'done',
      sk = s.status === 'skipped',
      at = V.locText(st, s);
    return html`<${Item} img=${html`<span class=${V.cx('ic', dn ? 'lime' : ui.sportTone(s.sport))}><${Icon} n=${dn ? 'check' : V.sport(s.sport).icon} s="21"/></span>`} t=${html`<span style=${sk ? { textDecoration: 'line-through', color: 'var(--ink3)' } : null}>${s.title}</span>`} s=${html`${day ? F.rel(s.date) + ', ' : ''}${s.start} Uhr, ${F.dur(s.dur)}${!sk && at ? ', ' + at : ''}${s.key && !dn && !sk ? ', Schlüsseleinheit' : ''}${s.ramp && !dn && !sk ? `, Stufe ${s.ramp} von 3` : ''}${cf ? html`<span class="or"> – ${cf.short || cf.text}</span>` : ''}${sk ? (s.ill ? ' – pausiert, krank' : ' – ausgelassen') : ''}`} chev onClick=${() => (dn && s.logId ? nav.push('log', { id: s.logId }) : nav.push('session', { id: s.id }))}/>`;
  };

  /* Eigenes Profil: was noch fehlt */
  const Setup = ({ st }) => {
    const sv = V.useStrava(),
      T = [
        [st.cal.length > 0 || !st.profile.avail.shift, 'Dienstplan eintragen', 'cal', () => nav.push('roster')],
        [!!st.profile.equip, 'Ausrüstung auswählen', 'strength', () => nav.push('kit')],
        [st.events.length > 0, 'Wettkampf oder Ziel mit Datum', 'trophy', () => nav.sheet('eventForm')],
        [Object.keys(st.rec).length > 0, 'Erster Morgen-Check-in', 'clip', () => nav.sheet('checkin')],
        [Object.keys(st.food.days).length > 0, 'Erste Mahlzeit eintragen', 'food', () => nav.sheet('addFood', { d: D.today() })],
        ...(sv.on
          ? [[!!((st.settings.strava || {}).at || st.settings.files), 'Trainings aus Strava übernehmen', 'download', () => nav.push('strava')]]
          : [[!!st.settings.files, 'Daten aus Garmin oder Strava importieren', 'upload', () => nav.push('import')]]),
        [st.log.length > 0, 'Erstes Training abschließen', 'train', () => nav.tab('training', 'week')],
      ],
      o = T.filter(t => !t[0]);
    if (st.mode === 'demo' || !o.length || (st.ui.dismissed || {}).setup) return null;
    return html`<section class="col g12"><${Head} t="Erste Schritte"><span class="sm mu">${T.length - o.length} von ${T.length}</span><//><div class="card col g8"><${Ticks} p=${((T.length - o.length) / T.length) * 100} label="Fortschritt der Einrichtung"/><div class="ls">${o.map(t => html`<${Item} key=${t[1]} icon=${t[2]} t=${t[1]} chev tight onClick=${t[3]}/>`)}</div></div></section>`;
  };
  V.tabs = {
    home: () => {
      const st = V.useSt(),
        wide = V.useWide(),
        now = V.useNow(30000),
        d = D.iso(now),
        min = now.getHours() * 60 + now.getMinutes(),
        R = html`<${Ready} key="r" st=${st} d=${d} min=${min}/>`,
        T = html`<${Today} key="t" st=${st} d=${d}/>`,
        top = V.sickOn(st, d) ? [T, R] : [R, T], // Krankheit zuerst
        ins = html`${V.InstallCard && st.mode === 'own' && html`<${V.InstallCard} later/>`}<${V.GuestNote}/>`; // Web-App oder geteilte Ansicht
      return html`<div class="screen"><div class="in"><${ui.TabHead} t=${V.greet(st, now.getHours())} st=${st}><${IB} n="thermo" label=${V.illNow(st, d) ? 'Krankheitspause ansehen' : 'Krank melden'} f class=${V.illNow(st, d) ? 'or' : ''} onClick=${() => nav.sheet('ill')}/><${IB} n="calev" label="Kalender" f onClick=${() => nav.push('calendar', { view: 'week' })}/><//>
    <div class="two">${
      wide
        ? html`<div class="col">${ins}${top}<${Setup} st=${st}/><${Week} st=${st} d=${d}/></div><div class="col"><${V.Hints} st=${st} now=${now}/><${Food} st=${st} d=${d}/><${Event} st=${st} d=${d}/><${Next} st=${st} d=${d}/></div>`
        : html`<div class="col">${ins}${top}<${Setup} st=${st}/><${V.Hints} st=${st} now=${now}/><${Food} st=${st} d=${d}/><${Week} st=${st} d=${d}/><${Event} st=${st} d=${d}/><${Next} st=${st} d=${d}/></div>`
    }</div></div></div>`;
    },
  };
})();
