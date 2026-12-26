/* VITALIS – Training: Wochenplan, Saison, Übungsbibliothek, Verlauf, Einheiten bearbeiten und verschieben, eigene Pläne */
(() => {
  const { useState, useMemo } = React,
    { html, ui, F, D, U, nav } = V,
    { Icon, Btn, IB, Item, Pill, Big, Head, Ticks, Sheet, Page, Seg, Chips } = ui;
  const S_ = id => V.st.plan.sessions.find(s => s.id === id);
  const ARCH_BY = {
    run: ['run_easy', 'run_long', 'run_tempo', 'run_int', 'run_strides', 'run_race', 'test_run'],
    bike: ['bike_easy', 'bike_long', 'bike_sweet', 'bike_vo2', 'bike_race'],
    swim: ['swim_tech', 'swim_end', 'swim_css'],
    strength: ['str_full', 'str_upper', 'str_lower', 'str_push', 'str_pull', 'str_legs', 'str_sq', 'str_bp', 'str_dl', 'str_core'],
    hyrox: ['hyrox_sim', 'hyrox_station'],
    hiit: ['hiit'],
    brick: ['brick'],
    mobility: ['mob'],
    team: ['team'],
    other: ['cardio', 'cardio_int'],
  };
  V.ARCH_BY = ARCH_BY;
  const exLine = e => {
    const x = V.ex(e.id),
      u = x.unit === 's' ? ' s' : x.unit === 'm' ? ' m' : '';
    return `${e.sets} × ${e.lo === e.hi ? e.lo : `${e.lo}–${e.hi}`}${u}`;
  };
  V.exLine = exLine;

  /* ---------- Woche ---------- */
  const DayBlock = ({ st, d, open }) => {
    const i = V.day(st, d),
      S = st.plan.sessions.filter(s => s.date === d && !(s.status === 'done' && s.logId && !st.log.some(l => l.id === s.logId))),
      L = st.log.filter(l => l.date === d && !S.some(s => s.logId === l.id)),
      t = d === D.today(),
      past = d < D.today(),
      w = i.shifts.find(s => s.kind !== 'dutysport'),
      win = !past && i.cap > 0 && i.windows.length ? V.winText(i) : '',
      ev = st.events.find(e => e.date === d);
    return html`<div class="row top g12" style=${{ padding: '13px 0' }}><button type="button" class="col g4 fn" style=${{ width: 44, alignItems: 'center', paddingTop: 3 }} onClick=${() => nav.push('calendar', { view: 'day', d })} aria-label=${F.wdm(d) + ' öffnen'}><span class="xs" style=${{ color: t ? 'var(--li)' : 'var(--ink2)', fontWeight: t ? 650 : 480 }}>${F.wd(d)}</span><span class="num n3" style=${{ color: t ? 'var(--li)' : undefined }}>${+d.slice(8)}</span><span class=${'duty ' + (w ? w.kind : 'free')}>${w ? V.KINDS[w.kind].l : '–'}</span></button>
    <div class="f1 col" style=${{ gap: 2 }}><div class="row sb g8" style=${{ minHeight: 26 }}><span class="xs mu">${V.dutyText(i)}${win && (/\d/.test(win) ? `. Fenster ${win}` : t ? '. Heute kein Fenster mehr' : '')}</span>${!past && html`<button type="button" class="ib" style=${{ width: 32, height: 28, margin: '-2px -4px 0 0' }} aria-label=${'Einheit am ' + F.wdm(d) + ' hinzufügen'} onClick=${() => nav.sheet('addSession', { d })}><${Icon} n="plus" s="17"/></button>`}</div>
      ${S.map(s => html`<${V.SRow} key=${s.id} st=${st} s=${s}/>`)}${L.map(l => html`<${Item} key=${l.id} img=${html`<span class="ic lime"><${Icon} n="check" s="21"/></span>`} t=${l.title} s=${`${F.dur(l.dur)}${l.dist ? ', ' + U.km(l.dist) : ''}`} chev onClick=${() => nav.push('log', { id: l.id })}/>`)}
      ${!S.length && !L.length && html`<p class="sm mu2" style=${{ padding: '4px 0 2px' }}>${ev ? ev.name : i.ill && i.ill.phase !== 'ramp' ? V.illDay(i.ill) : i.ill ? V.illDay(i.ill) + ', Pausentag' : i.cap <= 0 ? 'Kein Trainingstag' : past ? 'Kein Training' : 'Ruhetag'}</p>`}</div></div>`;
  };
  const WeekView = ({ st }) => {
    const [mon, setMon] = useState(D.mon(D.today())),
      w = V.weekSum(st, mon),
      i = V.weekInfo(st, mon),
      cf = useMemo(() => V.replan(st), [st.cal, st.plan.sessions, st.types, st.profile, st.ill]),
      ms = V.missed(st),
      dr = st.plan.dropped.filter(x => x.mon === mon),
      end = D.add(mon, 6),
      future = end >= D.today(),
      none = !st.plan.sessions.some(s => s.date >= mon && s.date <= end),
      P = i && V.PHASES[i.phase],
      k = V.illNow(st),
      sick = D.range(mon, 7).some(d => V.day(st, d).ill),
      still = sick && D.range(mon, 7).some(d => V.sickOn(st, d));
    return html`<div class="col g20">
    <div class="row sb g8"><${IB} n="left" f label="Vorherige Woche" onClick=${() => setMon(D.add(mon, -7))}/><button type="button" class="col ctr f1" onClick=${() => setMon(D.mon(D.today()))}><span class="h3">${mon === D.mon(D.today()) ? 'Diese Woche' : mon === D.add(D.mon(D.today()), 7) ? 'Nächste Woche' : 'KW ' + D.week(mon)}</span><span class="sm mu">${+mon.slice(8)}.${mon.slice(5, 7) !== end.slice(5, 7) ? ' ' + V.MON3[+mon.slice(5, 7) - 1] : ''} bis ${F.dm(end)}</span></button><${IB} n="right" f label="Nächste Woche" onClick=${() => setMon(D.add(mon, 7))}/></div>
    <${V.SyncBtn}/><${V.KitRow} st=${st}/>${k && html`<${V.IllRow} st=${st}/>`}
    ${cf.length > 0 && future && html`<button type="button" class="card t row g12" onClick=${() => nav.sheet('replan', { list: cf, title: 'Umplanung prüfen' })}><span class="ic c-orange"><${Icon} n="calx"/></span><span class="f1 col g2"><span class="md">${cf.length} ${cf.length === 1 ? 'Einheit passt' : 'Einheiten passen'} nicht mehr</span><span class="sm mu">${cf.every(x => x.kit) ? 'Gerät, Tageslicht oder Schwimmbad fehlt' : cf.some(x => x.kit) ? 'Dienst, Termin oder Ausrüstung passt nicht' : 'Dienst, Schlaf oder Termin überschneidet sich'}</span></span><${Icon} n="right" s="18" c="mu2"/></button>`}
    ${ms.length > 0 && mon === D.mon(D.today()) && html`<button type="button" class="card t row g12" onClick=${() => V.go({ go: 'missed' })}><span class="ic"><${Icon} n="history"/></span><span class="f1 col g2"><span class="md">${ms.length === 1 ? ms[0].title + ' ist offen geblieben' : ms.length + ' Einheiten sind offen geblieben'}</span><span class="sm mu">Nachholen oder auslassen, du entscheidest</span></span><${Icon} n="right" s="18" c="mu2"/></button>`}
    ${i && html`<div class="card col g12"><div class="row sb g12"><div class="col g4"><span class="sm mu">Umfang</span><${Big} v=${F.dur(Math.max(w.planMin, w.doneMin)).replace(/\s(h|min)$/, '')} u=${Math.max(w.planMin, w.doneMin) < 60 ? 'min' : 'h'} c="n2"/></div><div class="col g6" style=${{ alignItems: 'flex-end' }}><${Pill} t="a">${P.name}<//>${sick ? html`<span class="xs mu2">Wegen Krankheit angepasst</span>` : i.deload ? html`<${Pill}>Entlastung<//>` : html`<span class="xs mu2">Vorgabe ${F.n(i.hours, 1)} h</span>`}</div></div><${Ticks} p=${(w.doneMin / Math.max(1, w.planMin)) * 100} label="Wochenfortschritt"/><p class="sm mu">${still ? 'Erholung geht vor. Was ausfällt, musst du nicht nachholen.' : sick ? 'Locker und kurz zurück ins Training, Stufe für Stufe.' : i.deload ? 'Weniger Umfang, damit dein Körper die letzten Wochen verarbeitet.' : P.why}</p></div>`}
    ${none && future && !sick ? html`<div class="card"><${ui.Empty} icon="calplus" t="Für diese Woche gibt es noch keinen Plan" x=${st.profile.avail.shift ? 'Einheiten werden etwa vier Wochen im Voraus gelegt, weil dein Dienstplan danach meist noch offen ist.' : 'Einheiten werden etwa vier Wochen im Voraus gelegt und danach fortlaufend ergänzt.'} a="Plan erstellen" onA=${() => nav.sheet('genPlan', { from: mon < D.today() ? D.today() : mon })}/></div>` : html`<div class="card ls" style=${{ paddingBlock: 4 }}>${D.range(mon, 7).map(d => html`<${DayBlock} key=${d} st=${st} d=${d}/>`)}</div>`}
    ${dr.length > 0 && future && html`<${ui.Info} t=${`${dr.length} ${dr.length === 1 ? 'Baustein' : 'Bausteine'} nicht eingeplant`}>${dr.map((x, k) => html`<p key=${k}><span class="md">${x.title}</span>: ${x.why}.</p>`)}<//>`}
    ${future && html`<div class="col g8"><div class="row wrap g8">${!none && html`<${Btn} icon="wand" class="f1" onClick=${() => nav.sheet('genPlan', { from: mon < D.today() ? D.today() : mon })}>Neu planen<//>`}<${Btn} icon="plus" class="f1" onClick=${() => nav.sheet('addSession', { d: mon < D.today() ? D.today() : mon })}>Einheit<//></div>${!k && html`<${Btn} icon="thermo" w onClick=${() => nav.sheet('ill')}>Krank melden<//>`}</div>`}</div>`;
  };

  /* ---------- Saison ---------- */
  const Season = ({ st }) => {
    const W = V.weeks(st),
      t = D.mon(D.today()),
      [sel, setSel] = useState(t),
      mx = Math.max(...W.map(w => w.hours), 1),
      cur = W.find(w => w.mon === sel) || W[0],
      fo = V.focus(st),
      e = V.mainEvent(st),
      g = [];
    for (const w of W) {
      const l = V.last(g);
      if (l && l.p === w.phase) {
        l.n++;
        l.end = D.add(w.mon, 6);
      } else g.push({ p: w.phase, n: 1, s: w.mon, end: D.add(w.mon, 6) });
    }
    const CP = { base: 'blue', build: 'c-lime', spec: 'orange', taper: 'ink', recover: 'ink3', general: 'c-lime' },
      sum = V.weekSum(st, cur.mon),
      bp = V.blueprint(st, cur);
    return html`<div class="col g20"><div class="card col g16"><div class="col g4"><span class="sm mu">Schwerpunkt</span><h2 class="h2">${V.FOCUS[fo.id]}${e ? ` bis ${F.dml(e.date)}` : ''}</h2><p class="sm mu">${e ? `Rückwärts geplant ab ${e.name}. Jede vierte Woche entlastet.` : 'Kein Wettkampf hinterlegt, deshalb laufen Vier-Wochen-Zyklen mit Entlastung.'}</p></div>
    <div class="hs" style=${{ gap: 4, alignItems: 'flex-end', height: 156, paddingBlock: '4px 2px' }}>${W.map(w => {
      const r = w.evs[0],
        d = V.weekSum(st, w.mon);
      return html`<button key=${w.mon} type="button" class="col g4" style=${{ width: 23, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }} aria-label=${`Woche ab ${F.dm(w.mon)}, ${V.PHASES[w.phase].name}, ${F.n(w.hours, 1)} Stunden`} aria-pressed=${w.mon === sel} onClick=${() => setSel(w.mon)}>${r && html`<${Icon} n=${r.prio === 'A' ? 'trophy' : 'flag'} s="15"/>`}<span style=${{ width: 17, height: Math.max(8, (w.hours / mx) * 102), borderRadius: 5, opacity: w.mon < t ? 0.6 : 1, background: w.deload || w.phase === 'taper' ? `repeating-linear-gradient(0deg,var(--${CP[w.phase]}) 0 2.2px,transparent 2.2px 5px)` : `var(--${CP[w.phase]})`, outline: w.mon === sel ? '2px solid var(--ink)' : 'none', outlineOffset: 2 }}></span><span style=${{ fontSize: 11, color: w.mon === t ? 'var(--ink)' : 'var(--ink2)', fontWeight: w.mon === t ? 700 : 400 }}>${+w.mon.slice(8) <= 7 ? V.MON3[+w.mon.slice(5, 7) - 1].slice(0, 3) : w.mon === t ? 'jetzt' : ''}</span></button>`;
    })}</div>
    <div class="card in t col g8"><div class="row sb g8"><span class="md">Woche ab ${F.dm(cur.mon)}</span><span class="sm mu">${V.PHASES[cur.phase].name}${cur.deload ? ', Entlastung' : ''}</span></div><p class="sm mu">${F.n(cur.hours, 1)} h Vorgabe${sum.n ? `, ${sum.n} Einheiten im Kalender` : ''}. Bausteine: ${bp
      .map(x => V.arch(x.arch).t)
      .filter((x, i, a) => a.indexOf(x) === i)
      .join(
        ', ',
      )}.${V.kitOff(st, cur.mon, bp)}</p>${cur.evs.map(x => html`<p key=${x.id} class="sm"><span class="md">${x.name}</span>, ${F.wdm(x.date)}</p>`)}</div></div>
    <section class="col g12"><${Head} t="Phasen"/><div class="card ls">${g.map((x, i) => {
      const on = t >= x.s && t <= x.end;
      return html`<div key=${i} class="row top g12" style=${{ padding: '12px 0' }}><span style=${{ width: 10, height: 10, borderRadius: 3, marginTop: 6, background: `var(--${CP[x.p]})` }} class="fn"></span><div class="f1 col g2"><div class="row sb g8"><span class="md">${V.PHASES[x.p].name}${on ? ', aktuell' : ''}</span><span class="sm mu fn">${x.n} ${x.n === 1 ? 'Woche' : 'Wochen'}</span></div><span class="sm">${F.dm(x.s)} bis ${F.dm(x.end)}</span><span class="sm mu">${V.PHASES[x.p].why}</span></div></div>`;
    })}</div></section>
    <section class="col g12"><${Head} t="Eigene Pläne" a="Neuer Plan" onA=${() => nav.push('builder', {})}/>${st.lib.plans.length ? html`<div class="card ls">${st.lib.plans.map(p => html`<${Item} key=${p.id} icon="clip" t=${p.name} s=${`${p.weeks} Wochen, ${V.sum(p.days, d => d.length)} Einheiten pro Woche`} chev onClick=${() => nav.push('builder', { id: p.id })}/>`)}</div>` : html`<p class="sm mu">Baue deine eigene Wochenstruktur und lege sie auf den Kalender.</p>`}</section>
    <section class="col g12"><${Head} t="Eigene Workouts" a="Neues Workout" onA=${() => nav.push('template', {})}/>${st.lib.templates.length ? html`<div class="card ls">${st.lib.templates.map(p => html`<${Item} key=${p.id} icon="strength" t=${p.name} s=${p.ex.map(e => V.exName(e.id)).join(', ')} chev onClick=${() => nav.push('template', { id: p.id })}/>`)}</div>` : html`<p class="sm mu">Stelle Übungen, Sätze und Wiederholungen selbst zusammen.</p>`}</section>
    <${Btn} k="p" icon="wand" w onClick=${() => nav.sheet('genPlan', { from: D.today() })}>Trainingsplan erstellen<//></div>`;
  };

  /* ---------- Bibliothek ---------- */
  const Library = ({ st, pick }) => {
    const [q, setQ] = useState(''),
      [m, setM] = useState(''),
      [g, setG] = useState(''),
      H = V.exHist(st.log),
      gear = st.profile.perf.strength.gear || [];
    const L = Object.values(V.EX)
      .filter(
        e =>
          (!q || (e.name + ' ' + e.m1.map(x => V.MUSCLES[x]).join(' ')).toLowerCase().includes(q.toLowerCase())) &&
          (!m || e.m1.includes(m) || (e.m2.includes(m) && !!q)) &&
          (!g || (g === 'none' ? !e.gear.length : g === 'mine' ? V.canDo(e, gear) : e.gear.includes(g))),
      )
      .sort(V.by(e => (H[e.id] ? '0' : '1') + e.name));
    return html`<div class="col g16"><div class="iu"><input class="inp" type="search" placeholder="Übung oder Muskel suchen" aria-label="Übung suchen" value=${q} onChange=${e => setQ(e.target.value)}/><span><${Icon} n="search" s="19"/></span></div>
    <${Chips} scroll sm v=${m} on=${v => setM(v === m ? '' : v)} o=${Object.entries(V.MUSCLES).filter(([k]) => Object.values(V.EX).some(e => e.m1.includes(k)))}/><${Chips} scroll sm v=${g} on=${v => setG(v === g ? '' : v)} o=${[['mine', 'Meine Ausrüstung'], ['none', 'Ohne Geräte'], ...Object.entries(V.GEAR)]}/>
    <p class="sm mu">${L.length} Übungen${m ? ' für ' + V.MUSCLES[m] : ''}</p>${
      L.length
        ? html`<div class="card ls">${L.map(e => {
            const h = H[e.id],
              l = h && V.last(h);
            return html`<button key=${e.id} type="button" class="it" onClick=${() => (pick ? pick(e.id) : nav.push('exercise', { id: e.id }))}><${ui.Fig} id=${e.id}/><span class="f1 col g2"><span class="md">${e.name}</span><span class="sm mu">${e.m1.map(x => V.MUSCLES[x]).join(', ')}${e.gear.length ? '' : ', ohne Geräte'}</span></span>${l && l.top > 0 && html`<span class="fn sm mu tn">${U.kg(l.top)}</span>`}<${Icon} n=${pick ? 'plus' : 'right'} s="18" c="mu2"/></button>`;
          })}</div>`
        : html`<${ui.Empty} icon="search" t="Keine Übung gefunden" x="Nimm einen Filter heraus oder suche nach einem anderen Begriff."/>`
    }</div>`;
  };
  V.Library = Library;

  /* ---------- Verlauf ---------- */
  const History = ({ st }) => {
    const sv = V.useStrava(),
      [sp, setSp] = useState(''),
      [n, setN] = useState(25),
      all = st.log
        .slice()
        .reverse()
        .filter(l => !sp || l.sport === sp),
      L = all.slice(0, n),
      G = V.group(L, l => l.date.slice(0, 7)),
      has = [...new Set(st.log.map(l => l.sport))];
    return html`<div class="col g16"><${Chips} scroll sm v=${sp} on=${v => setSp(v === sp ? '' : v)} o=${has.map(x => [x, V.sport(x).name, V.sport(x).icon])}/><div class="row wrap g8 grow"><${Btn} icon="plus" onClick=${() => nav.sheet('logForm', {})}>Nachtragen<//>${sv.on && st.mode !== 'demo' && html`<${Btn} icon="download" onClick=${() => nav.sheet('stravaPick')}>Aus Strava<//>`}${st.mode !== 'demo' && html`<${Btn} icon="upload" onClick=${() => nav.push('import')}>${sv.on ? 'Datei' : 'Importieren'}<//>`}</div>
    ${!all.length ? html`<div class="card"><${ui.Empty} icon="history" t="Noch kein Training gespeichert" x="Abgeschlossene Einheiten erscheinen hier und fließen in Belastung, Rekorde und Statistik ein."/></div>` : Object.entries(G).map(([m, l]) => html`<section key=${m} class="col g8"><div class="row sb"><h2 class="h3">${V.MONTHS[+m.slice(5) - 1]} ${m.slice(0, 4)}</h2></div><div class="card ls">${l.map(x => html`<${Item} key=${x.id} icon=${V.sport(x.sport).icon} tone=${ui.sportTone(x.sport)} t=${x.title} s=${`${F.wdm(x.date)}, ${F.dur(x.dur)}${x.dist ? ', ' + U.km(x.dist) : ''}${x.vol ? ', ' + U.kg(x.vol, 0) : ''}`} r=${html`<span class="sm mu2">${x.src === 'demo' ? 'Demo' : (V.SRC[x.src] || [''])[0]}</span>`} chev onClick=${() => nav.push('log', { id: x.id })}/>`)}</div></section>`)}
    ${all.length > n && html`<${Btn} onClick=${() => setN(n + 40)}>Mehr laden (${all.length - n})<//>`}</div>`;
  };
  V.tabs.training = () => {
    const st = V.useSt(),
      n = V.useNav(),
      s = n.sub.training;
    return html`<div class="screen"><div class="in" style=${{ maxWidth: 760 }}><${ui.TabHead} t="Training" st=${st}><${IB} n="calev" label="Kalender" f onClick=${() => nav.push('calendar', { view: 'week' })}/><//><${Seg} label="Bereich" v=${s} on=${v => nav.sub('training', v)} o=${[
      ['week', 'Woche'],
      ['season', 'Saison'],
      ['lib', 'Übungen'],
      ['hist', 'Verlauf'],
    ]}/>${s === 'season' ? html`<${Season} st=${st}/>` : s === 'lib' ? html`<${Library} st=${st}/>` : s === 'hist' ? html`<${History} st=${st}/>` : html`<${WeekView} st=${st}/>`}</div></div>`;
  };

  /* ---------- Einheit im Detail ---------- */
  const editEx = (s, fn) =>
    V.mut(['plan'], n => {
      const q = n.plan.sessions.find(x => x.id === s.id);
      if (!q.ex) q.ex = V.clone(V.content(V.st, s).ex);
      fn(q.ex);
      q.src = 'user';
    });
  const StepList = ({ st, s, steps }) => {
    const p = st.profile,
      simple = V.isSimple(st);
    return html`<div class="card ls">${steps.map((b, i) => {
      const sp = x => (s.sport === 'brick' ? (/Rad/.test(x.t) ? 'bike' : 'run') : ['bike', 'swim'].includes(s.sport) ? s.sport : 'run');
      return html`<div key=${i} class="row top g12" style=${{ padding: '12px 0' }}><span class="num n4 fn" style=${{ width: 42 }}>${b.n > 1 ? b.n + ' ×' : ''}</span><div class="f1 col g8">${b.parts.map(
        (x, k) => {
          const z = V.zone(p, sp(x), x.z),
            rest = b.n > 1 && k > 0;
          return html`<div key=${k} class="row top sb g10" style=${{ opacity: rest ? 0.72 : 1 }}><div class="col g2 f1"><span class="md">${x.t}</span>${!rest && ['run', 'bike', 'swim', 'brick'].includes(s.sport) && html`<span class="sm mu">${simple ? (x.z <= 1 ? 'ganz locker' : x.z === 2 ? 'du kannst dich unterhalten' : x.z === 3 ? 'spürbar anstrengend' : x.z === 4 ? 'schwer, aber gleichmäßig' : 'sehr schwer') : `${z.name}: ${z.text}${s.sport !== 'swim' ? `, ${z.hrText}` : ''}`}</span>`}</div><span class="tn fn md">${x.d ? F.n(x.d) + ' m' : x.m < 1 ? Math.round(x.m * 60) + ' s' : F.n(x.m, 0) + ' min'}</span></div>`;
        },
      )}</div></div>`;
    })}</div>`;
  };
  V.StepList = StepList;
  V.views.session = ({ p }) => {
    const st = V.useSt(),
      s = st.plan.sessions.find(x => x.id === p.id);
    if (!s) return html`<${Page} t="Einheit"><${ui.Empty} icon="calx" t="Diese Einheit gibt es nicht mehr"/><//>`;
    const c = V.content(st, s),
      T = V.arch(s.arch),
      cf = V.conflict(st, s),
      km = V.isBox(st, s) ? null : V.estKm(st, s),
      loc = V.LOC[V.locOf(st, s)],
      fu = V.fueling(st, s),
      kc = V.kcalOf(s.sport, s.dur, s.rpe, V.weightAt(st), { km: s.sport === 'run' ? km : null }),
      done = s.status === 'done',
      sets = c.ex ? V.sum(c.ex, e => e.sets) : 0,
      pf = V.perf(st.profile),
      est = c.steps && { run: pf.est.run, bike: pf.est.bike, swim: pf.est.swim, brick: pf.est.run || pf.est.bike }[s.sport];
    return html`<${Page} t=${F.rel(s.date) + ', ' + s.start + ' Uhr'} narrow r=${html`<${IB} n="dots" f label="Weitere Aktionen" onClick=${() => nav.sheet('sessionMenu', { id: s.id })}/>`}>
    <div class="col g10"><div class="row wrap g6"><${Pill}><${Icon} n=${V.sport(s.sport).icon} s="15"/>${V.sport(s.sport).name}<//>${loc && html`<${Pill}><${Icon} n=${loc[1]} s="15"/>${loc[0][0].toUpperCase() + loc[0].slice(1)}<//>`}${s.key && html`<${Pill} t="a">Schlüsseleinheit<//>`}${s.deload && !s.ramp && html`<${Pill}>Entlastung<//>`}${s.src === 'user' && html`<${Pill}>Angepasst<//>`}${s.ramp && html`<${Pill} t="a">Wiedereinstieg, Stufe ${s.ramp} von 3<//>`}${s.status === 'skipped' && html`<${Pill} t="o">${s.ill ? 'Pausiert, krank' : 'Ausgelassen'}<//>`}${done && html`<${Pill} t="a">Erledigt<//>`}</div><h2 class="h0">${s.title}</h2><p class="mu">${T.why}</p></div>
    <div class="card"><div class="grid4"><${ui.Stat} l="Dauer" v=${F.dur(s.dur).replace(/\s(h|min)$/, '')} u=${s.dur < 60 ? 'min' : 'h'} c="n4"/><${ui.Stat} l="Intensität" v=${{ easy: 'locker', mod: 'mittel', hard: 'hart' }[s.int]} c="n4"/>${km ? html`<${ui.Stat} l="Strecke" v=${F.n(U.d(km), km < 10 ? 1 : 0)} u=${U.dl} c="n4"/>` : html`<${ui.Stat} l=${c.ex ? 'Sätze' : 'RPE'} v=${c.ex ? sets : s.rpe} c="n4"/>`}<${ui.Stat} l="Energie" v=${F.n(U.e(kc))} u=${U.el} c="n4"/></div></div>
    ${cf && html`<div class="card t row top g12"><span class="ic c-orange"><${Icon} n="alert"/></span><div class="f1 col g8"><p class="md">Diese Einheit ${cf.text}.</p><${Btn} sm onClick=${() => nav.sheet('move', { id: s.id })}>Neuen Termin finden<//></div></div>`}
    ${s.ramp && !done && html`<div class="card t row top g12"><span class="ic c-orange"><${Icon} n="hbeat"/></span><div class="f1 col g4"><p class="md">Ganz locker bleiben</p><p class="sm mu">Prüf vorher deinen Ruhepuls: Mehr als 10 Schläge über normal heißt heute Pause. Bei Schwindel, Atemnot, Herzstolpern oder Druck in der Brust hör sofort auf und lass es ärztlich abklären.</p></div></div>`}
    ${c.steps && html`<section class="col g12"><${Head} t="Ablauf"/><div class="card"><${ui.Profile} steps=${c.steps} h=${74}/></div><${StepList} st=${st} s=${s} steps=${c.steps}/>${est && html`<${ui.Note}>Die Zielbereiche sind nach deinem Trainingsniveau geschätzt. Mit einer Bestzeit, FTP oder Schwimmzeit im Profil werden sie genauer.<//>`}</section>`}
    ${
      c.ex &&
      html`<section class="col g12"><${Head} t="Übungen" a=${done ? null : 'Hinzufügen'} onA=${() => nav.sheet('pickEx', { add: s.id })}/><div class="card ls">${c.ex.map(
        (e, i) => {
          const x = V.ex(e.id),
            sg = V.suggestLoad(st, e.id, e);
          return html`<div key=${e.id + i} class="col g8" style=${{ padding: '12px 0' }}><div class="row g12"><button type="button" onClick=${() => nav.push('exercise', { id: e.id })} aria-label=${x.name + ' ansehen'}><${ui.Fig} id=${e.id}/></button><button type="button" class="f1 col g2" onClick=${() => (done ? nav.push('exercise', { id: e.id }) : nav.sheet('exSet', { id: s.id, i }))}><span class="md">${x.name}</span><span class="sm mu">${exLine(e)}, RIR ${e.rir}, Pause ${e.rest >= 60 ? F.n(e.rest / 60, 1) + ' min' : e.rest + ' s'}</span>${!done && html`<span class="sm">${sg.w ? html`<span class="md li">${U.kg(sg.w)}</span> ` : ''}<span class="mu">${sg.why}</span></span>`}</button>${!done && html`<${IB} n="swap" label=${x.name + ' austauschen'} onClick=${() => nav.sheet('pickEx', { swap: s.id, i, pat: x.pat })}/>`}</div></div>`;
        },
      )}</div></section>`
    }
    ${c.routine && html`<div class="card ls">${c.routine.steps.map((q, i) => html`<${Item} key=${i} img=${html`<${ui.Fig} id=${q[0]}/>`} t=${V.exName(q[0])} s=${q[1] + ' s' + (q[2] ? ' je Seite' : '')}/>`)}</div>`}
    ${c.race && html`<${V.RaceCard} st=${st} id=${s.ev}/>`}
    ${
      fu &&
      html`<section class="col g12"><${Head} t="Verpflegung"/><div class="card ls">${[
        ['coffee', 'Vorher', fu.before],
        ['bolt', 'Währenddessen', fu.during + '. ' + fu.total + '.'],
        ['plate', 'Danach', fu.after],
      ].map(x => html`<${Item} key=${x[1]} icon=${x[0]} t=${x[1]} s=${x[2]}/>`)}</div>${fu.note && html`<p class="sm mu">${fu.note}</p>`}</section>`
    }
    ${s.why && s.why.length > 0 && !done && html`<section class="col g8"><h3 class="h3">Warum dieser Termin</h3><ul class="col g6">${s.why.map((w, i) => html`<li key=${i} class="row top g8 sm mu"><${Icon} n="check" s="17" c="li"/>${w[0].toUpperCase() + w.slice(1)}</li>`)}</ul></section>`}
    ${done ? html`<${Btn} w onClick=${() => nav.push('log', { id: s.logId })}>Ergebnis ansehen<//>` : html`<div class="col g8"><${Btn} k="p" w icon="play" onClick=${() => V.startSession(s)}>${s.status === 'skipped' ? 'Trotzdem starten' : 'Starten'}<//><div class="row g8"><${Btn} class="f1" icon="calrep" onClick=${() => nav.sheet('move', { id: s.id })}>Verschieben<//><${Btn} class="f1" icon="sliders" onClick=${() => nav.sheet('adjust', { id: s.id })}>Anpassen<//></div></div>`}<//>`;
  };
  V.sheets.sessionMenu = ({ p, close }) => {
    const s = S_(p.id);
    if (!s) return null;
    const go = f => {
      close();
      f();
    };
    return html`<${Sheet} t=${s.title} close=${close}><div class="ls"><${Item} icon="calrep" t="Verschieben" onClick=${() => go(() => nav.sheet('move', { id: s.id }))}/><${Item} icon="sliders" t="Dauer, Art oder Zeit anpassen" onClick=${() => go(() => nav.sheet('adjust', { id: s.id }))}/><${Item} icon="edit" t="Ergebnis eintragen, ohne Timer" onClick=${() => go(() => nav.sheet('logForm', { id: s.id }))}/>${
      s.status !== 'skipped'
        ? html`<${Item} icon="cx" t="Auslassen" s="Bleibt im Verlauf sichtbar" onClick=${() => go(() => V.act.apply([{ a: 'drop', id: s.id, reason: 'Selbst ausgelassen' }], 'Einheit ausgelassen'))}/>`
        : html`<${Item} icon="undo" t="Wieder einplanen" onClick=${() =>
            go(() =>
              V.mut(
                ['plan'],
                n => {
                  n.plan.sessions.find(x => x.id === s.id).status = 'planned';
                },
                { toast: 'Wieder eingeplant' },
              ),
            )}/>`
    }<${Item} icon="trash" t="Löschen" onClick=${() =>
      go(() => {
        nav.back();
        V.mut(
          ['plan'],
          n => {
            n.plan.sessions = n.plan.sessions.filter(x => x.id !== s.id);
          },
          { toast: 'Einheit gelöscht' },
        );
      })}/></div><//>`;
  };

  /* ---------- Verschieben ---------- */
  V.sheets.move = ({ p, close }) => {
    const st = V.useSt(),
      s = st.plan.sessions.find(x => x.id === p.id),
      t = D.today(),
      base = s && s.date > t ? s.date : t,
      [m, setM] = useState(false),
      [d, setD] = useState(base),
      [tm, setTm] = useState(s ? s.start : '17:00');
    const L = useMemo(
      () =>
        s
          ? V.bestSlot(
              st,
              V.toItem(s),
              D.range(t, 10),
              st.plan.sessions.filter(x => x.id !== s.id),
              { all: true },
            )
              .filter(x => !(x.date === s.date && x.start === s.start))
              .slice(0, 6)
          : [],
      [],
    );
    if (!s) return null;
    const cf = V.conflict(st, { ...s, date: d, start: tm, status: 'planned' }),
      go = x => {
        close();
        V.act.apply([{ a: 'move', id: s.id, ...x }], 'Einheit verschoben');
      },
      lab = x => (x >= 88 ? ['Sehr gut', 'a'] : x >= 60 ? ['Gut', 'b'] : ['Möglich', '']);
    return html`<${Sheet} t=${s.title + ' verschieben'} close=${close} foot=${m && html`<${Btn} k="p" disabled=${cf && cf.hard} onClick=${() => go({ date: d, start: tm, why: ['Von dir gewählt'], own: true })}>Auf ${F.wdm(d)}, ${tm} legen<//>`}>
    <${Seg} label="Auswahl" v=${m} on=${setM} o=${[
      [false, 'Vorschläge'],
      [true, 'Selbst wählen'],
    ]}/>
    ${
      !m
        ? L.length
          ? html`<div class="ls">${L.map(x => {
              const q = lab(x.score);
              return html`<button key=${x.date} type="button" class="it" style=${{ alignItems: 'flex-start' }} onClick=${() => go(x)}><span class="f1 col g4"><span class="md">${F.rel(x.date)}${D.diff(t, x.date) > 1 && D.diff(t, x.date) < 7 ? ', ' + F.dm(x.date) : ''}, ${x.start} Uhr</span><span class="sm mu">${V.dutyText(V.day(st, x.date))}${x.dur !== s.dur ? `. Gekürzt auf ${x.dur} min` : ''}${x.why.length ? '. ' + x.why.map(w => w[0].toUpperCase() + w.slice(1)).join('. ') : ''}</span></span><${Pill} t=${q[1]}>${q[0]}<//></button>`;
            })}</div><p class="sm mu">Bewertet nach Dienst, Schlaf, Abstand zu anderen intensiven Einheiten und deinen bevorzugten Zeiten.</p>`
          : html`<${ui.Empty} icon="calx" t="Kein passendes Fenster in den nächsten zehn Tagen" x="Du kannst die Einheit kürzen, auslassen oder selbst einen Termin wählen."/>`
        : html`<div class="grid2"><${ui.Text} l="Datum" type="date" v=${d} min=${t} on=${v => v && setD(v)}/><${ui.Text} l="Uhrzeit" type="time" v=${tm} on=${v => v && setTm(v)}/></div><div class="card t col g6"><span class="md">${F.wdl(d)}: ${V.dutyText(V.day(st, d))}</span><span class="sm mu">Freie Fenster: ${V.winText(V.day(st, d))}</span>${cf ? html`<p class=${'sm ' + (cf.hard ? 'rd' : 'or')}>Die Einheit ${cf.text}.</p>` : html`<p class="sm li">Passt in deinen Tag.</p>`}</div>`
    }<//>`;
  };
  /* ---------- Umplanung bestätigen ---------- */
  V.sheets.replan = ({ p, close }) => {
    const st = V.useSt(),
      L = p.list,
      [off, setOff] = useState([]),
      on = L.filter(x => !off.includes(x.id));
    return html`<${Sheet} t=${p.title || 'Umplanung prüfen'} close=${close} foot=${
      L.length > 0 &&
      html`<${Btn} onClick=${close}>Nichts ändern<//><${Btn} k="p" disabled=${!on.length} onClick=${() => {
        close();
        V.act.apply(on, on.length === 1 ? 'Änderung übernommen' : `${on.length} Änderungen übernommen`);
      }}>${on.length === 1 ? 'Übernehmen' : `${on.length} übernehmen`}<//>`
    }>
    ${!L.length ? html`<${ui.Empty} icon="ccheck" t="Alles passt" x="Keine Einheit überschneidet sich mit Dienst, Schlaf oder Terminen."/>` : html`<p class="mu">${p.note || 'VITALIS schlägt Folgendes vor. Wähle ab, was du anders möchtest.'}</p><div class="ls">${L.map(x => html`<${Change} key=${x.id + x.a} x=${x} on=${!off.includes(x.id)} set=${v => setOff(v ? off.filter(o => o !== x.id) : [...off, x.id])}/>`)}</div>`}<//>`;
  };
  const Change = (V.Change = ({ x, on, set }) => {
    const f = x.from,
      W =
        x.ti ||
        {
          move: 'Verschieben',
          drop: x.del ? 'Entfällt' : 'Auslassen',
          update: 'Kürzen',
          swap: x.back ? 'Wieder möglich' : 'Tauschen',
          add: 'Hinzufügen',
          meal: 'Mahlzeit',
          mealweek: 'Essensplan',
          shop: 'Einkaufsliste',
          replan: 'Neu planen',
        }[x.a],
      name = x.arch && (x.name || V.arch(x.arch).t),
      /* Neuer Stand: nur nennen, was sich ändert */
      to =
        f &&
        [
          x.a === 'swap' && name,
          x.date && (x.a !== 'swap' || x.date !== f.date) && F.wdm(x.date),
          x.date && (x.a !== 'swap' || x.date !== f.date || (x.start || f.start) !== f.start) && (x.start || f.start),
          x.dur && x.dur !== f.dur && `${x.dur} min`,
        ].filter(Boolean);
    return html`<div class="row top g12" style=${{ padding: '13px 0' }}><div class="f1 col g4"><span class="sm mu">${W}</span><span class="md">${x.title || name || W}</span>${f && html`<div class="row wrap g6 sm"><span class="mu" style=${{ textDecoration: x.a === 'drop' ? 'line-through' : 'none' }}>${F.wdm(f.date)}, ${f.start}, ${f.dur} min</span>${x.a !== 'drop' && to.length > 0 && html`<${Icon} n="aright" s="16" c="mu2"/><span class="md li">${to.join(', ')}</span>`}</div>`}${!f && x.date && html`<span class="sm li md">${F.wdm(x.date)}${x.start ? ', ' + x.start + ' Uhr' : ''}${x.dur ? ', ' + x.dur + ' min' : ''}</span>`}<span class="sm mu">${[
      x.reason,
      ...(x.why || []),
    ]
      .filter(Boolean)
      .map(w => w[0].toUpperCase() + w.slice(1).replace(/\.$/, ''))
      .join('. ')}</span></div>${set && html`<${ui.Check} v=${on} on=${set} label=${(x.title || W) + ' übernehmen'}/>`}</div>`;
  });

  /* ---------- Anpassen ---------- */
  V.sheets.adjust = ({ p, close }) => {
    const s = S_(p.id),
      [dur, setDur] = useState(s ? s.dur : 45),
      [ar, setAr] = useState(s ? s.arch : ''),
      [tm, setTm] = useState(s ? s.start : ''),
      [sp, setSp] = useState(s ? s.sport : 'run');
    if (!s) return null;
    const T = V.arch(ar),
      ch = dur !== s.dur || ar !== s.arch || tm !== s.start;
    const cf = V.conflict(V.st, { ...s, dur, start: tm, int: T.int, sport: T.sport, status: 'planned' });
    const save = () => {
      close();
      const L = [];
      if (ar !== s.arch) L.push({ a: 'swap', id: s.id, arch: ar, dur });
      if (dur !== s.dur || tm !== s.start)
        L.push({ a: 'update', id: s.id, from: { dur: s.dur }, ...(dur !== s.dur ? { dur } : {}), ...(tm !== s.start ? { start: tm } : {}) });
      V.act.apply(L, 'Einheit angepasst');
    };
    return html`<${Sheet} t="Einheit anpassen" close=${close} foot=${html`<${Btn} k="p" disabled=${!ch || (cf && cf.hard && tm !== s.start)} onClick=${save}>Änderungen speichern<//>`}>
    <div class="col g8"><span class="sm mu">Dauer</span><${ui.Step} v=${dur} on=${setDur} step=${5} min=${10} max=${480} u="min" label="Dauer"/><${Chips} sm v=${dur} on=${setDur} o=${[20, 30, 45, 60, 90].filter(x => x !== s.dur).map(x => [x, x + ' min'])}/></div>
    <${Chips} l="Sportart" scroll sm v=${sp} on=${v => {
      setSp(v);
      setAr(ARCH_BY[v].includes(s.arch) ? s.arch : ARCH_BY[v][0]);
    }} o=${Object.keys(ARCH_BY).map(k => [k, V.sport(k).name, V.sport(k).icon])}/><${Chips} l="Art der Einheit" sm v=${ar} on=${setAr} o=${ARCH_BY[sp].map(a => [a, V.arch(a).t])}/><p class="sm mu">${T.why} Intensität: ${V.INT[T.int]}.</p>
    <${ui.Text} l="Uhrzeit" type="time" v=${tm} on=${v => v && setTm(v)}/>${cf && html`<p class=${'sm ' + (cf.hard ? 'rd' : 'or')}>Die Einheit ${cf.text}.</p>`}
    <div class="row g8"><${Btn} class="f1" icon="calrep" onClick=${() => {
      close();
      nav.sheet('move', { id: s.id });
    }}>Anderer Tag<//><${Btn} class="f1" icon="cx" onClick=${() => {
      close();
      V.act.apply([{ a: 'drop', id: s.id, reason: 'Selbst ausgelassen' }], 'Einheit ausgelassen');
    }}>Auslassen<//></div><//>`;
  };
  /* Vorschlag bei niedriger Readiness */
  V.sheets.easier = ({ p, close }) => {
    const st = V.st,
      s = S_(p.id);
    if (!s) return null;
    const easy =
        { run: 'run_easy', bike: 'bike_easy', swim: 'swim_tech', brick: 'bike_easy', strength: 'str_core', hyrox: 'run_easy' }[s.sport] || 'mob',
      E = V.arch(easy),
      d1 = V.clamp(V.round(s.dur * 0.7, 5), E.min, E.max),
      sl = V.bestSlot(
        st,
        V.toItem(s),
        D.range(D.add(s.date, 1), 4),
        st.plan.sessions.filter(x => x.id !== s.id),
        { near: s.date },
      ),
      A = V.dayAdvice(st),
      O = [];
    if (s.arch !== easy)
      O.push({
        t: `Leichter: ${E.t}, ${d1} min`,
        x: 'Der Bewegungsreiz bleibt, die Belastung sinkt deutlich.',
        l: [{ a: 'swap', id: s.id, arch: easy, dur: d1, why: ['Wegen niedriger Readiness erleichtert'] }],
      });
    O.push({
      t: `Kürzen auf ${V.round(s.dur * 0.6, 5)} min`,
      x: 'Gleiche Einheit mit weniger Umfang.',
      l: [{ a: 'update', id: s.id, dur: V.round(s.dur * 0.6, 5), from: { dur: s.dur } }],
    });
    if (sl && sl.score > 50)
      O.push({
        t: `Verschieben auf ${F.wdm(sl.date)}, ${sl.start}`,
        x: 'Dort bleibt genug Abstand zu anderen intensiven Einheiten.',
        l: [{ a: 'move', id: s.id, ...sl }],
      });
    O.push({ t: 'Heute auslassen', x: 'Ein Tag Pause kostet keine Form.', l: [{ a: 'drop', id: s.id, reason: 'Erholung hatte Vorrang' }] });
    return html`<${Sheet} t=${A.t} close=${close}><p class="mu">${A.x} Geplant ist ${s.title}, ${s.dur} min.</p><div class="ls">${O.map(
      o =>
        html`<${Item} key=${o.t} t=${o.t} s=${o.x} chev onClick=${() => {
          close();
          V.act.apply(o.l, 'Plan angepasst');
        }}/>`,
    )}<${Item} t="Wie geplant trainieren" s="Du kennst deinen Körper am besten. Brich ab, wenn es sich falsch anfühlt." onClick=${() => {
      close();
      V.act.dismiss('easier');
    }}/></div><//>`;
  };

  /* ---------- Einheit hinzufügen ---------- */
  V.sheets.addSession = ({ p, close }) => {
    const st = V.useSt(),
      [sp, setSp] = useState(
        st.profile.sports.map(x => ({ bodybuilding: 'strength', powerlifting: 'strength', tri: 'run' })[x] || x).find(x => ARCH_BY[x]) || 'run',
      ),
      [ar, setAr] = useState(ARCH_BY[sp][0]),
      [dur, setDur] = useState(V.arch(ar).min + 15),
      [d, setD] = useState(p.d || D.today()),
      [tpl, setTpl] = useState(null),
      T = V.arch(ar),
      i = V.day(st, d),
      sl = useMemo(
        () =>
          V.bestSlot(
            st,
            { arch: ar, dur, min: Math.min(dur, T.min), prio: 2, int: T.int, sport: T.sport, grp: T.grp, long: T.long },
            [d],
            st.plan.sessions,
          ),
        [ar, dur, d, st.plan.sessions],
      ),
      [tm, setTm] = useState(null),
      start = tm || (sl && sl.start) || '17:00',
      cf = V.conflict(st, { date: d, start, dur, sport: T.sport, int: T.int, status: 'planned' });
    const add = () => {
      close();
      V.mut(
        ['plan'],
        n => {
          const s = V.newSession(ar, d, start, dur, 'user', { why: ['Von dir hinzugefügt'] });
          if (tpl) {
            const q = st.lib.templates.find(x => x.id === tpl);
            s.title = q.name;
            s.ex = V.clone(q.ex);
          }
          n.plan.sessions.push(s);
          n.plan.sessions.sort(V.by(x => x.date + x.start));
          if (!n.plan.start) n.plan.start = D.mon(D.today());
        },
        { toast: 'Einheit eingeplant' },
      );
    };
    return html`<${Sheet} t="Einheit hinzufügen" close=${close} foot=${html`<${Btn} k="p" disabled=${cf && cf.hard} onClick=${add}>Einplanen<//>`}>
    <${Chips} l="Sportart" scroll sm v=${sp} on=${v => {
      setSp(v);
      setAr(ARCH_BY[v][0]);
      setTpl(null);
      setDur(Math.max(V.arch(ARCH_BY[v][0]).min, Math.min(60, V.arch(ARCH_BY[v][0]).max)));
    }} o=${Object.keys(ARCH_BY).map(k => [k, V.sport(k).name, V.sport(k).icon])}/>
    <${Chips} l="Art der Einheit" sm v=${tpl ? 't' + tpl : ar} on=${v => {
      if (v[0] === 't' && st.lib.templates.some(x => 't' + x.id === v)) {
        setTpl(v.slice(1));
        setAr('str_full');
      } else {
        setTpl(null);
        setAr(v);
      }
    }} o=${[...ARCH_BY[sp].map(a => [a, V.arch(a).t]), ...(sp === 'strength' ? st.lib.templates.map(x => ['t' + x.id, x.name, 'bookmark']) : [])]}/>
    <p class="sm mu">${T.why}</p><div class="col g8"><span class="sm mu">Dauer</span><${ui.Step} v=${dur} on=${setDur} step=${5} min=${10} max=${480} u="min" label="Dauer"/></div>
    <div class="grid2"><${ui.Text} l="Datum" type="date" v=${d} on=${v => {
      if (v) {
        setD(v);
        setTm(null);
      }
    }}/><${ui.Text} l="Uhrzeit" type="time" v=${start} on=${v => v && setTm(v)}/></div>
    <p class=${'sm ' + (cf ? (cf.hard ? 'rd' : 'or') : 'mu')}>${cf ? `Die Einheit ${cf.text}.` : `${V.dutyText(i)}. ${tm ? 'Passt in deinen Tag.' : sl ? 'Uhrzeit aus deinem besten freien Fenster.' : 'Kein freies Fenster gefunden, bitte Zeit prüfen.'}`}</p><//>`;
  };
  /* ---------- Übung wählen, Sätze anpassen ---------- */
  V.sheets.pickEx = ({ p, close }) => {
    const st = V.st,
      s = S_(p.add || p.swap),
      alt = p.pat
        ? Object.values(V.EX)
            .filter(e => e.pat === p.pat && V.canDo(e, st.profile.perf.strength.gear || []) && e.id !== (s && V.content(st, s).ex[p.i].id))
            .slice(0, 5)
        : [];
    const pick = id => {
      close();
      if (p.cb) return p.cb(id);
      editEx(s, x => {
        const u = V.ex(id).unit,
          b = u === 's' ? { lo: 30, hi: 45 } : u === 'm' ? { lo: 200, hi: 400 } : {};
        if (p.swap) x[p.i] = { ...x[p.i], id, ...b };
        else x.push({ id, sets: 3, lo: 8, hi: 12, rir: 2, rest: 75, ...b });
      });
      V.toast(p.swap ? `Getauscht gegen ${V.exName(id)}` : `${V.exName(id)} hinzugefügt`);
    };
    return html`<${Sheet} t=${p.swap ? 'Übung austauschen' : 'Übung hinzufügen'} close=${close}>${alt.length > 0 && html`<div class="col g8"><span class="sm mu">Gleiches Bewegungsmuster, passt zu deiner Ausrüstung</span><div class="ls">${alt.map(e => html`<${Item} key=${e.id} img=${html`<${ui.Fig} id=${e.id}/>`} t=${e.name} s=${e.m1.map(x => V.MUSCLES[x]).join(', ')} onClick=${() => pick(e.id)}/>`)}</div></div>`}<${Library} st=${st} pick=${pick}/><//>`;
  };
  const SetForm = (V.SetForm = ({ e, set }) => {
    const u = V.ex(e.id).unit,
      k = u === 's' ? 5 : u === 'm' ? 50 : 1;
    return html`<div class="grid2"><div class="fd"><span class="lb">Sätze</span><${ui.Step} v=${e.sets} on=${v => set({ sets: v })} min=${1} max=${12} label="Sätze"/></div><div class="fd"><span class="lb">RIR (Reserve)</span><${ui.Step} v=${e.rir} on=${v => set({ rir: v })} min=${0} max=${5} label="RIR"/></div><div class="fd"><span class="lb">${u === 's' ? 'Sekunden von' : u === 'm' ? 'Meter von' : 'Wiederholungen von'}</span><${ui.Step} v=${e.lo} step=${k} on=${v => set({ lo: v, hi: Math.max(v, e.hi) })} min=${1} max=${2000} label="Untergrenze"/></div><div class="fd"><span class="lb">bis</span><${ui.Step} v=${e.hi} step=${k} on=${v => set({ hi: v, lo: Math.min(v, e.lo) })} min=${1} max=${2000} label="Obergrenze"/></div><div class="fd" style=${{ gridColumn: '1/-1' }}><span class="lb">Pause</span><${ui.Step} v=${e.rest} step=${15} on=${v => set({ rest: v })} min=${15} max=${420} u="s" label="Pause"/></div></div>`;
  });
  V.sheets.exSet = ({ p, close }) => {
    const st = V.useSt(),
      s = st.plan.sessions.find(x => x.id === p.id),
      L = s && V.content(st, s).ex,
      e = L && L[p.i];
    if (!e) return null;
    const mv = k => {
      const j = p.i + k;
      if (j < 0 || j >= L.length) return;
      editEx(s, x => {
        [x[p.i], x[j]] = [x[j], x[p.i]];
      });
      close();
    };
    return html`<${Sheet} t=${V.exName(e.id)} close=${close} foot=${html`<${Btn} k="p" onClick=${close}>Fertig<//>`}><${SetForm} e=${e} set=${v => editEx(s, x => Object.assign(x[p.i], v))}/><p class="sm mu">RIR beschreibt, wie viele Wiederholungen du am Satzende noch geschafft hättest. RIR 2 entspricht etwa RPE 8.</p><div class="row wrap g8"><${Btn} sm icon="aup" disabled=${p.i === 0} onClick=${() => mv(-1)}>Früher<//><${Btn} sm icon="adown" disabled=${p.i === L.length - 1} onClick=${() => mv(1)}>Später<//><${Btn} sm icon="trash" k="d" disabled=${L.length < 2} onClick=${() => {
      close();
      editEx(s, x => x.splice(p.i, 1));
      V.toast('Übung entfernt', { undo: true });
    }}>Entfernen<//></div><//>`;
  };

  /* ---------- Plan-Generator mit Vorschau ---------- */
  V.sheets.genPlan = ({ p, close }) => {
    const st = V.useSt(),
      [w, setW] = useState(4),
      [hr, setHr] = useState(st.profile.avail.hours),
      [from, setFrom] = useState(p.from || D.today()),
      [step, setStep] = useState(0),
      fo = V.focus(st),
      e = V.mainEvent(st);
    const tst = useMemo(() => {
      const pr = hr === st.profile.avail.hours ? st.profile : { ...st.profile, avail: { ...st.profile.avail, hours: hr } };
      return { ...st, profile: pr, plan: { ...st.plan, start: st.plan.start || D.mon(from), baseHours: st.plan.baseHours ?? V.recentHours(st) } };
    }, [hr, from, st]);
    const g = useMemo(() => (step ? V.generate(tst, from, w) : null), [step, tst, from, w]);
    const save = () => {
      close();
      V.mut(
        ['plan', 'profile'],
        n => {
          n.profile.avail.hours = hr;
          n.plan = { ...n.plan, start: tst.plan.start, baseHours: tst.plan.baseHours, sessions: g.sessions, dropped: g.dropped };
        },
        { toast: `Plan für ${w} ${w === 1 ? 'Woche' : 'Wochen'} übernommen`, label: 'Trainingsplan' },
      );
      nav.tab('training', 'week');
    };
    return html`<${Sheet} t=${step ? 'Vorschau' : 'Trainingsplan erstellen'} step=${step} close=${close} foot=${step ? html`<${Btn} onClick=${() => setStep(0)}>Zurück<//><${Btn} k="p" disabled=${!g || !g.added.length} onClick=${save}>Plan übernehmen<//>` : html`<${Btn} k="p" onClick=${() => setStep(1)}>Vorschau zeigen<//>`}>
    ${
      !step
        ? html`<div class="card t col g6"><span class="sm mu">Schwerpunkt</span><span class="h3">${V.FOCUS[fo.id]}</span><span class="sm mu">${e ? `Ziel ist ${e.name} am ${F.date(e.date)}, aktuelle Phase: ${V.PHASES[V.phaseNow(tst, from)].name}.` : `Abgeleitet aus deinem Hauptziel ${V.goalName(st.profile.goals.primary)}.`}</span></div>
      <${ui.Range} l="Stunden pro Woche" v=${hr} on=${setHr} min=${1} max=${16} step=${0.5} show=${v => F.n(v, 1) + ' h'} hi="im Schnitt, Entlastungswochen liegen darunter"/><${Chips} l="Zeitraum" v=${w} on=${setW} o=${[
        [1, '1 Woche'],
        [2, '2 Wochen'],
        [4, '4 Wochen'],
        [6, '6 Wochen'],
        [8, '8 Wochen'],
      ]}/><${ui.Text} l="Beginnen am" type="date" v=${from} min=${D.today()} on=${v => v && setFrom(v < D.today() ? D.today() : v)}/>
      ${st.plan.baseHours == null && V.baseText(st) && html`<${ui.Note} icon="history">${V.baseText(st)}<//>`}<${ui.Note}>Berücksichtigt werden Dienstplan, Schlafzeiten, private Termine, ${st.profile.equip ? 'deine Ausrüstung, ' : ''}deine Trainingstage und der Abstand zwischen intensiven Einheiten. Erledigte und selbst angelegte Einheiten bleiben unverändert.<//>`
        : html`<p class="mu">${g.added.length} Einheiten in ${w} ${w === 1 ? 'Woche' : 'Wochen'}. Noch ist nichts gespeichert.</p>${Array.from(
            { length: w },
            (_, i) => D.add(D.mon(from), i * 7),
          ).map(m => {
            const L = g.sessions.filter(s => D.mon(s.date) === m && s.date >= from && s.status === 'planned'),
              wi = V.weekInfo(tst, m);
            return html`<section key=${m} class="col g4"><div class="row sb"><h3 class="h3">Woche ab ${F.dm(m)}</h3><span class="sm mu">${F.hrs(V.sum(L, s => s.dur))}${wi && wi.deload ? ', Entlastung' : ''}</span></div><div class="ls">${L.map(s => html`<div key=${s.id} class="row g10" style=${{ padding: '8px 0' }}><span class="sm mu tn fn" style=${{ width: 74 }}>${F.wd(s.date)} ${s.start}</span><span class="f1 ell md">${s.title}</span><span class="sm mu tn">${s.dur} min</span></div>`)}${!L.length && html`<p class="sm mu" style=${{ padding: '8px 0' }}>Keine Einheiten möglich.</p>`}</div></section>`;
          })}${g.dropped.length > 0 && html`<${ui.Info} t=${`${g.dropped.length} Bausteine passen nicht`}>${g.dropped.slice(0, 8).map((x, i) => html`<p key=${i}>${x.title}, Woche ab ${F.dm(x.mon)}: ${x.why}.</p>`)}<//>`}`
    }<//>`;
  };

  /* ---------- Übung im Detail ---------- */
  V.views.exercise = ({ p }) => {
    const st = V.useSt(),
      e = V.ex(p.id),
      H = V.exHist(st.log)[p.id] || [],
      pr = V.prs(st.log).str.find(x => x.id === p.id),
      vals = {};
    e.m1.forEach(m => {
      vals[m] = 1;
    });
    e.m2.forEach(m => {
      vals[m] = 0.35;
    });
    const alt = Object.values(V.EX)
      .filter(x => x.pat === e.pat && x.id !== e.id)
      .slice(0, 5);
    return html`<${Page} t=${e.name} narrow><div class="card p0" style=${{ overflow: 'hidden' }}><div style=${{ height: 250, padding: 8 }}><${ui.Fig} id=${e.id} anim c="fgw" class="fgw full-fig"/></div></div>
    <div class="col g10"><h2 class="h1">${e.name}</h2><p class="mu">${e.desc}</p><div class="row wrap g6">${e.m1.map(m => html`<${Pill} key=${m} t="a">${V.MUSCLES[m]}<//>`)}${e.m2.map(m => html`<${Pill} key=${m}>${V.MUSCLES[m]}<//>`)}</div></div>
    <div class="two"><section class="card col g12"><h3 class="h3">So führst du sie aus</h3><ol class="col g8">${e.cues.map((c, i) => html`<li key=${i} class="row top g10"><span class="num n4 li fn" style=${{ width: 16 }}>${i + 1}</span>${c}</li>`)}</ol><hr class="hr"/><div class="row top g10 sm"><${Icon} n="alert" s="18" c="or"/><span class="mu"><span class="md" style=${{ color: 'var(--ink)' }}>Häufiger Fehler:</span> ${e.err}</span></div><p class="sm mu">Ausrüstung: ${e.gear.length ? e.gear.map(g => V.GEAR[g]).join(', ') : 'keine'}</p></section>
    <section class="card col g12"><h3 class="h3">Beanspruchte Muskeln</h3><${ui.Body} vals=${vals} h=${190}/></section></div>
    ${
      H.length > 0 && e.unit === 'r' && H.some(h => h.top)
        ? html`<${ui.ChartCard} t="Entwicklung" v=${pr ? F.n(U.w(pr.e1), 0) : null} u=${U.wl} d=${pr ? `Geschätzte Maximalkraft, Bestwert ${U.kg(pr.w)} × ${pr.r} am ${F.dm(pr.date)}` : ''} data=${H.slice(-24).map(h => ({ l: F.dm(h.date), full: F.date(h.date), v: U.w(h.e1) }))} fmt=${x => F.n(x, 0)} info="Epley-Formel: Gewicht × (1 + (Wiederholungen + RIR) ÷ 30). Bei mehr als zwölf Wiederholungen wird die Schätzung ungenau."/><div class="card ls">${H.slice(
            -5,
          )
            .reverse()
            .map(
              h =>
                html`<${Item} key=${h.log} tight t=${h.sets.map(s => `${s.w ? F.n(U.w(s.w), 1) + ' × ' : ''}${s.r}`).join(', ')} s=${F.wdm(h.date)} r=${h.vol ? html`<span class="sm mu">${U.kg(h.vol, 0)}</span>` : ''}/>`,
            )}</div>`
        : html`<p class="sm mu">Noch keine Aufzeichnung. Nach dem ersten Training erscheinen hier Verlauf und Bestwerte.</p>`
    }
    ${alt.length > 0 && html`<section class="col g12"><${Head} t="Alternativen"/><div class="hs">${alt.map(x => html`<button key=${x.id} type="button" class="col g6" style=${{ width: 112, textAlign: 'left' }} onClick=${() => nav.push('exercise', { id: x.id })}><${ui.Fig} id=${x.id} class="fgw" /><span class="sm md c2">${x.name}</span></button>`)}</div></section>`}<//>`;
  };

  /* ---------- Eigenes Workout ---------- */
  V.views.template = ({ p }) => {
    const st = V.useSt(),
      t0 = st.lib.templates.find(x => x.id === p.id),
      [t, setT] = useState(() => V.clone(t0) || { id: V.uid('w'), name: '', goal: '', ex: [] }),
      [er, setEr] = useState(null),
      up = x => setT({ ...t, ...x }),
      dur = Math.round(7 + V.sum(t.ex, e => (e.sets * (40 + e.rest)) / 60));
    const save = () => {
      if (!t.name.trim()) return setEr('Bitte gib dem Workout einen Namen.');
      if (!t.ex.length) return setEr('Füge mindestens eine Übung hinzu.');
      V.mut(
        ['lib'],
        n => {
          const i = n.lib.templates.findIndex(x => x.id === t.id);
          if (i >= 0) n.lib.templates[i] = t;
          else n.lib.templates.push(t);
        },
        { toast: 'Workout gespeichert' },
      );
      nav.back();
    };
    return html`<${Page} t=${t0 ? 'Workout bearbeiten' : 'Neues Workout'} narrow><${ui.Text} l="Name" v=${t.name} on=${v => {
      up({ name: v });
      setEr(null);
    }} placeholder="z. B. Push A" er=${er && !t.name.trim() ? er : null}/><${ui.Text} l="Ziel des Workouts" r="freiwillig" v=${t.goal} on=${v => up({ goal: v })} placeholder="z. B. Bankdrücken steigern"/>
    <section class="col g12"><${Head} t="Übungen"><span class="sm mu">${t.ex.length ? `etwa ${dur} min` : ''}</span><//>${
      t.ex.length > 0 &&
      html`<div class="col g10">${t.ex.map(
        (e, i) =>
          html`<div key=${i} class="card t col g12"><div class="row g10"><${ui.Fig} id=${e.id}/><span class="f1 md">${V.exName(e.id)}</span><${IB} n="aup" label="Nach oben" disabled=${!i} onClick=${() => {
            const x = t.ex.slice();
            [x[i - 1], x[i]] = [x[i], x[i - 1]];
            up({ ex: x });
          }}/><${IB} n="trash" label="Entfernen" onClick=${() => up({ ex: t.ex.filter((_, k) => k !== i) })}/></div><${SetForm} e=${e} set=${v => up({ ex: t.ex.map((x, k) => (k === i ? { ...x, ...v } : x)) })}/></div>`,
      )}</div>`
    }<${Btn} icon="plus" onClick=${() =>
      nav.sheet('pickEx', {
        cb: id =>
          setT(q => {
            const u = V.ex(id).unit;
            return {
              ...q,
              ex: [...q.ex, { id, sets: 3, lo: u === 's' ? 30 : u === 'm' ? 200 : 8, hi: u === 's' ? 45 : u === 'm' ? 400 : 12, rir: 2, rest: 90 }],
            };
          }),
      })}>Übung hinzufügen<//></section>
    ${er && t.name.trim() && html`<p class="sm rd" role="alert">${er}</p>`}<${Btn} k="p" w onClick=${save}>Workout speichern<//>${
      t0 &&
      html`<div class="row g8"><${Btn} class="f1" icon="calplus" onClick=${() => {
        V.mut(['plan'], n => {
          const b = V.bestSlot(
              st,
              { arch: 'str_full', dur, min: dur, prio: 2, int: 'mod', sport: 'strength', grp: 'full' },
              D.range(D.today(), 7),
              st.plan.sessions,
            ),
            s = V.newSession('str_full', b ? b.date : D.today(), b ? b.start : '17:00', dur, 'user', {
              title: t.name,
              ex: V.clone(t.ex),
              why: ['Eigenes Workout'],
            });
          n.plan.sessions.push(s);
          V.toast(`Eingeplant: ${F.wdm(s.date)}, ${s.start} Uhr`, { undo: true });
        });
      }}>Einplanen<//><${Btn} class="f1" k="d" icon="trash" onClick=${() => {
        V.mut(
          ['lib'],
          n => {
            n.lib.templates = n.lib.templates.filter(x => x.id !== t.id);
          },
          { toast: 'Workout gelöscht' },
        );
        nav.back();
      }}>Löschen<//></div>`
    }<//>`;
  };
  /* ---------- Eigener Plan: Wochenraster auf den Kalender legen ---------- */
  V.views.builder = ({ p }) => {
    const st = V.useSt(),
      b0 = st.lib.plans.find(x => x.id === p.id),
      [b, setB] = useState(
        () =>
          V.clone(b0) || {
            id: V.uid('p'),
            name: '',
            goal: '',
            weeks: 8,
            deload: 4,
            grow: 3,
            start: D.add(D.mon(D.today()), 7),
            days: [[], [], [], [], [], [], []],
          },
      ),
      [er, setEr] = useState(null),
      up = x => {
        setB({ ...b, ...x });
        setEr(null);
      },
      tot = V.sum(b.days, d => V.sum(d, x => x.dur));
    const put = n => {
        const i = n.lib.plans.findIndex(x => x.id === b.id);
        if (i >= 0) n.lib.plans[i] = b;
        else n.lib.plans.push(b);
      },
      ok = () => {
        if (!b.name.trim()) {
          setEr('Bitte gib dem Plan einen Namen.');
          return false;
        }
        if (!tot) {
          setEr('Lege mindestens eine Einheit an.');
          return false;
        }
        return true;
      };
    const apply = () => {
      if (!ok()) return;
      const L = [];
      for (let w = 0; w < b.weeks; w++)
        b.days.forEach((day, i) =>
          day.forEach(x => {
            const d = D.add(b.start, w * 7 + i);
            if (d < D.today()) return;
            const dl = b.deload && (w + 1) % b.deload === 0,
              k = dl ? 0.62 : 1 + (b.grow / 100) * (w - Math.floor(w / (b.deload || 99))),
              T = V.arch(x.arch),
              dur = V.clamp(V.round(x.dur * k, 5), 10, 480),
              tp = x.tpl && st.lib.templates.find(q => q.id === x.tpl),
              sl = V.bestSlot(
                st,
                { arch: x.arch, dur, min: dur, prio: 2, int: T.int, sport: T.sport, grp: T.grp, long: T.long },
                [d],
                [...st.plan.sessions, ...L],
              );
            L.push(
              V.newSession(x.arch, d, sl ? sl.start : '17:00', dur, 'user', {
                deload: !!dl,
                why: [`Aus deinem Plan „${b.name}“`],
                plan: b.id,
                ...(tp
                  ? { title: tp.name, ex: V.clone(tp.ex).map(e => (dl ? { ...e, sets: Math.max(2, e.sets - 1), rir: Math.min(5, e.rir + 2) } : e)) }
                  : {}),
              }),
            );
          }),
        );
      const bad = L.filter(s => V.conflict(st, s)).length;
      V.mut(
        ['plan', 'lib'],
        n => {
          put(n);
          n.plan.sessions = [
            ...n.plan.sessions.filter(
              s =>
                !(
                  s.status === 'planned' &&
                  (s.plan === b.id || (s.src === 'auto' && s.date >= b.start && s.date < D.add(b.start, b.weeks * 7) && s.arch !== 'race'))
                ),
            ),
            ...L,
          ].sort(V.by(s => s.date + s.start));
          if (!n.plan.start) n.plan.start = b.start;
        },
        { toast: `${L.length} Einheiten eingeplant${bad ? `, ${bad} mit Konflikt` : ''}` },
      );
      nav.tab('training', 'week');
      if (bad) nav.sheet('replan', { list: V.replan(V.st, D.today(), Math.min(60, b.weeks * 7)), title: 'Einige Termine überschneiden sich' });
    };
    return html`<${Page} t=${b0 ? 'Plan bearbeiten' : 'Eigener Plan'} narrow><${ui.Text} l="Name" v=${b.name} on=${v => up({ name: v })} placeholder="z. B. Kraftblock Frühjahr" er=${er && !b.name.trim() ? er : null}/><${ui.Text} l="Trainingsziel" r="freiwillig" v=${b.goal} on=${v => up({ goal: v })} placeholder="z. B. Kniebeuge 100 kg"/>
    <section class="col g12"><${Head} t="Deine Woche"><span class="sm mu">${tot ? F.hrs(tot) : ''}</span><//><div class="card ls">${b.days.map((day, i) => html`<div key=${i} class="row top g12" style=${{ padding: '10px 0' }}><span class="md fn" style=${{ width: 30, paddingTop: 9 }}>${V.DAY2[i]}</span><div class="f1 row wrap g6">${day.map((x, k) => html`<button key=${k} type="button" class="ch sm" onClick=${() => up({ days: b.days.map((q, j) => (j === i ? q.filter((_, z) => z !== k) : q)) })} aria-label=${'Entfernen'}>${x.tpl ? (st.lib.templates.find(q => q.id === x.tpl) || {}).name : V.arch(x.arch).t}, ${x.dur} min<${Icon} n="x" s="15"/></button>`)}<button type="button" class="ch sm" aria-label=${'Einheit am ' + V.DAYS[i] + ' hinzufügen'} onClick=${() => nav.sheet('pickArch', { t: V.DAYS[i], cb: x => setB(q => ({ ...q, days: q.days.map((z, j) => (j === i ? [...z, x] : z)) })) })}><${Icon} n="plus" s="17"/>${day.length ? '' : 'Ruhetag'}</button></div></div>`)}</div></section>
    <div class="card col g16"><${ui.Range} l="Dauer" v=${b.weeks} on=${v => up({ weeks: v })} min=${1} max=${16} show=${v => v + (v === 1 ? ' Woche' : ' Wochen')}/><${Chips} l="Entlastungswoche" sm v=${b.deload} on=${v => up({ deload: v })} o=${[
      [0, 'Keine'],
      [3, 'Jede 3.'],
      [4, 'Jede 4.'],
      [5, 'Jede 5.'],
      [6, 'Jede 6.'],
    ]}/><${ui.Range} l="Steigerung pro Woche" v=${b.grow} on=${v => up({ grow: v })} min=${0} max=${10} show=${v => v + ' %'} hi="höchstens 10\u00a0% sind für die meisten sinnvoll"/><${ui.Text} l="Startet am Montag" type="date" v=${b.start} on=${v => v && up({ start: D.mon(v) })}/></div>
    ${er && b.name.trim() && html`<p class="sm rd" role="alert">${er}</p>`}<${Btn} k="p" w icon="calplus" onClick=${apply}>Auf den Kalender legen<//><div class="row g8"><${Btn} class="f1" onClick=${() => {
      if (!ok()) return;
      V.mut(['lib'], put, { toast: 'Plan gespeichert' });
      nav.back();
    }}>Nur speichern<//>${
      b0 &&
      html`<${Btn} class="f1" k="d" icon="trash" onClick=${() => {
        V.mut(
          ['lib', 'plan'],
          n => {
            n.lib.plans = n.lib.plans.filter(x => x.id !== b.id);
            n.plan.sessions = n.plan.sessions.filter(s => !(s.plan === b.id && s.status === 'planned'));
          },
          { toast: 'Plan und offene Einheiten gelöscht' },
        );
        nav.back();
      }}>Löschen<//>`
    }</div><p class="sm mu">Automatisch geplante Einheiten in diesem Zeitraum werden ersetzt, erledigte und eigene bleiben.</p><//>`;
  };
  V.sheets.pickArch = ({ p, close }) => {
    const st = V.st,
      [sp, setSp] = useState('strength'),
      [ar, setAr] = useState('str_full'),
      [tpl, setTpl] = useState(null),
      [dur, setDur] = useState(60);
    return html`<${Sheet} t=${p.t} close=${close} foot=${html`<${Btn} k="p" onClick=${() => {
      close();
      p.cb({ arch: ar, dur, ...(tpl ? { tpl } : {}) });
    }}>Hinzufügen<//>`}><${Chips} l="Sportart" scroll sm v=${sp} on=${v => {
      setSp(v);
      setAr(ARCH_BY[v][0]);
      setTpl(null);
    }} o=${Object.keys(ARCH_BY).map(k => [k, V.sport(k).name, V.sport(k).icon])}/><${Chips} l="Art" sm v=${tpl ? 't' + tpl : ar} on=${v => {
      const t = st.lib.templates.find(x => 't' + x.id === v);
      if (t) {
        setTpl(t.id);
        setAr('str_full');
      } else {
        setTpl(null);
        setAr(v);
      }
    }} o=${[...ARCH_BY[sp].map(a => [a, V.arch(a).t]), ...(sp === 'strength' ? st.lib.templates.map(x => ['t' + x.id, x.name, 'bookmark']) : [])]}/><p class="sm mu">${V.arch(ar).why}</p><div class="fd"><span class="lb">Dauer</span><${ui.Step} v=${dur} on=${setDur} step=${5} min=${10} max=${480} u="min" label="Dauer"/></div><//>`;
  };
})();
