/* VITALIS – Kalender (Tag, Woche, Monat; kombiniert, Training, Dienst) und Dienstplanverwaltung mit Erkennung */
(() => {
  const { useState, useEffect, useRef, useMemo } = React,
    { html, ui, F, D, nav, hm, abs, mh } = V,
    { Icon, Btn, IB, Item, Pill, Head, Sheet, Page, Seg, Chips } = ui;
  const KIND = [
    ['all', 'Kombiniert'],
    ['train', 'Training'],
    ['duty', 'Dienst'],
  ];
  const dutyOf = i => i.shifts.find(s => s.kind !== 'dutysport');

  /** Alle Blöcke eines Kalendertages, auch solche, die am Vortag begonnen haben */
  const blocks = (st, d, f) => {
    const i = V.day(st, d),
      a0 = abs(d, 0),
      a1 = a0 + 1440,
      o = [],
      add = (k, s, e, t, x, on) => {
        const p = Math.max(s, a0),
          q = Math.min(e, a1);
        if (q - p > 1) o.push({ k, s: p - a0, e: q - a0, t, x, on, cut: s < a0, more: e > a1 });
      };
    if (f !== 'train') {
      add('sl', i.sleepIn.s, i.sleepIn.e, i.sleepIn.kind === 'post' ? 'Schlaf nach Nachtdienst' : 'Schlaf');
      add('sl', i.sleepOut.s, i.sleepOut.e, 'Schlaf');
      if (i.nap) add('nap', i.nap.s, i.nap.e, 'Vorschlaf empfohlen');
    }
    if (f !== 'train') {
      for (const w of i.over) add('wo', w.sp.s, w.sp.e, V.shiftName(w), `seit gestern ${w.start}, endet heute ${w.end}`, w.id);
      for (const w of i.shifts)
        if (w.sp)
          add(
            w.kind === 'dutysport' ? 'pr' : 'wo',
            w.sp.s,
            w.sp.e,
            V.shiftName(w),
            `${w.start}–${w.end}${V.crossesMidnight(w) ? ', endet morgen' : ''}`,
            w.id,
          );
    }
    if (f === 'all') for (const w of i.priv) if (w.sp) add('pr', w.sp.s, w.sp.e, w.title, `${w.start}–${w.end}`, w.id);
    if (f !== 'duty') {
      for (const s of st.plan.sessions)
        if (s.date === d && s.status !== 'skipped' && s.start && !(s.status === 'done' && s.logId))
          add('tr', a0 + hm(s.start), a0 + hm(s.start) + s.dur, s.title, `${s.start}, ${s.dur} min`, () => nav.push('session', { id: s.id }));
      for (const l of st.log)
        if (l.date === d)
          add('tr dn', a0 + hm(l.start || '12:00'), a0 + hm(l.start || '12:00') + l.dur, l.title, `${F.dur(l.dur)}, erledigt`, () =>
            nav.push('log', { id: l.id }),
          );
    }
    return { i, o };
  };
  const openEntry = id => nav.sheet('entry', { id });

  /* ---------- Tag ---------- */
  const DayView = ({ st, d, f }) => {
    const now = V.useNow(60000),
      { i, o } = blocks(st, d, f),
      H = 46,
      box = useRef(null),
      ev = st.events.filter(e => e.date === d),
      t = D.iso(now) === d,
      allday = st.cal.filter(e => e.date === d && (e.allDay || !e.start)),
      un = st.cal.filter(e => e.date === d && e.ok === false),
      y = m => (m / 60) * H;
    useEffect(() => {
      const s = box.current && box.current.closest('.screen');
      if (!s) return;
      const first = i.windows[0] ? i.windows[0].s - abs(d, 0) : 420,
        r = box.current.getBoundingClientRect(),
        p = s.getBoundingClientRect();
      s.scrollTop += r.top - p.top - 150 + y(Math.max(0, first - 90)) * (o.length ? 1 : 0) * 0.35;
    }, []);
    return html`<div class="col g16">${ev.map(e => html`<button key=${e.id} type="button" class="card t lime row g12" onClick=${() => nav.push('event', { id: e.id })}><${Icon} n="trophy"/><span class="f1 md">${e.name}</span></button>`)}
    <div class="card t col g6"><div class="row sb g8"><span class="md">${V.dutyText(i)}</span>${i.cap > 0 ? html`<span class="sm mu tn">max. ${F.dur(i.cap)}</span>` : html`<span class="sm mu">${V.sickOn(st, d) ? '' : 'kein Trainingstag'}</span>`}</div><span class="sm mu">Freie Fenster: ${V.winText(i)}</span>${i.ill && html`<button type="button" class="row g8 sm md or" style=${{ minHeight: 30 }} onClick=${() => nav.sheet('ill')}><${Icon} n="thermo" s="17"/>${V.illDay(i.ill)}</button>`}${allday.map(e => html`<button key=${e.id} type="button" class="sm li md" style=${{ minHeight: 30 }} onClick=${() => openEntry(e.id)}>${e.title} (ganztägig) bearbeiten</button>`)}${un.length > 0 && html`<button type="button" class="sm or md" style=${{ minHeight: 30 }} onClick=${() => nav.push('roster')}>${un.length} unbestätigte Termine prüfen</button>`}</div>
    <div class="dayv" ref=${box} style=${{ height: 24 * H + 14, marginTop: 8 }}>${Array.from({ length: 25 }, (_, h) => h % 2 === 0 && html`<div key=${h} class="hl" style=${{ top: h * H }}><span>${V.p2(h)}:00</span></div>`)}
      ${
        f !== 'duty' &&
        i.cap > 0 &&
        i.windows.map(w => {
          const s = w.s - abs(d, 0),
            e = w.e - abs(d, 0);
          return html`<button key=${'w' + s} type="button" class="ev fr" style=${{ top: y(s) + 1, height: y(e - s) - 2 }} onClick=${() => nav.sheet('addSession', { d })}><span class="row g6 sm"><${Icon} n="plus" s="16"/>${w.kind === 'duty' ? w.name : 'Frei'} ${mh(s)}–${mh(e)}</span></button>`;
        })
      }
      ${o.map((b, k) => html`<button key=${k} type="button" class=${'ev ' + (b.k === 'nap' ? 'sl' : b.k)} style=${{ top: y(b.s) + 1, height: Math.max(24, y(b.e - b.s) - 2), ...(b.k === 'nap' ? { background: 'none', border: '1.5px dashed var(--blue)' } : {}), ...(b.k.startsWith('tr') ? { left: 14, zIndex: 2 } : {}) }} onClick=${() => (typeof b.on === 'function' ? b.on() : b.on && openEntry(b.on))}><span class="md">${b.t}</span>${b.x && y(b.e - b.s) > 40 && html`<span class="sm" style=${{ opacity: 0.8 }}>${b.x}</span>`}</button>`)}
      ${t && html`<div class="ev nw" style=${{ top: y(now.getHours() * 60 + now.getMinutes()) }}></div>`}</div></div>`;
  };
  /* ---------- Woche ---------- */
  const WeekGrid = ({ st, mon, f, pick }) => {
    const now = V.useNow(60000),
      days = D.range(mon, 7),
      t = D.iso(now),
      nm = now.getHours() * 60 + now.getMinutes();
    return html`<div class="col g10"><div class="wkg"><span></span>${days.map(d => {
      const w = dutyOf(V.day(st, d)),
        e = st.events.find(x => x.date === d);
      return html`<button key=${d} type="button" class="col g4" style=${{ alignItems: 'center' }} onClick=${() => pick(d)} aria-label=${`${F.wdm(d)}: ${V.dutyText(V.day(st, d))}${V.day(st, d).ill ? ', ' + V.illDay(V.day(st, d).ill) : ''}${e ? ', ' + e.name : ''}`}><span class="xs mu">${F.wd(d)}</span><span class="num n4" style=${{ color: d === t ? 'var(--li)' : undefined }}>${+d.slice(8)}</span><span class=${'duty ' + (w ? w.kind : 'free')}>${e ? html`<${Icon} n="trophy" s="13"/>` : w ? V.KINDS[w.kind].l : '–'}</span>${V.sickOn(st, d) && html`<${Icon} n="thermo" s="15" c="or"/>`}</button>`;
    })}</div>
    <div class="wkg"><div style=${{ position: 'relative' }}>${[0, 6, 12, 18, 24].map(h => html`<span key=${h} class="xs mu2 tn" style=${{ position: 'absolute', top: `calc(${(h / 24) * 100}% - ${h === 0 ? 0 : h === 24 ? 14 : 8}px)` }}>${h}</span>`)}</div>${days.map(
      d => {
        const { i, o } = blocks(st, d, f),
          p = m => m / 14.4 + '%';
        return html`<button key=${d} type="button" class="wkc" onClick=${() => pick(d)} aria-label=${`${F.wdl(d)}: ${V.dutyText(i)}, ${
          o
            .filter(b => b.k.startsWith('tr'))
            .map(b => b.t)
            .join(', ') || 'kein Training'
        }`}>${[6, 12, 18].map(h => html`<i key=${h} style=${{ top: (h / 24) * 100 + '%', height: 1, background: 'var(--line)' }}></i>`)}${o
          .filter(b => b.k !== 'nap')
          .map((b, k) => {
            const S = b.k.startsWith('tr') && [...st.plan.sessions, ...st.log].find(s => s.date === d && s.title === b.t);
            return html`<i key=${k} class=${b.k} style=${{ top: p(b.s), height: `max(${b.k.startsWith('tr') ? 20 : 3}px, ${p(b.e - b.s)})` }}>${S ? html`<${Icon} n=${V.sport(S.sport).icon} s="16"/>` : b.k === 'pr' ? html`<${Icon} n="user" s="13"/>` : ''}</i>`;
          })}${d === t && html`<i style=${{ top: p(nm), height: 2, background: 'var(--red)' }}></i>`}</button>`;
      },
    )}</div>
    <div class="lg"><span><i style=${{ background: 'repeating-linear-gradient(135deg,var(--s4) 0 3px,var(--s3) 3px 5px)' }}></i>Dienst</span><span><i style=${{ background: 'color-mix(in srgb,var(--blue) 34%,transparent)' }}></i>Schlaf</span><span><i style=${{ background: 'var(--lime)' }}></i>Training</span><span><i style=${{ boxShadow: 'inset 0 0 0 1.5px var(--orange)' }}></i>Privat</span></div></div>`;
  };
  /* ---------- Monat ---------- */
  const MonthGrid = ({ st, m, f, pick }) => {
    const s0 = D.mon(D.first(m)),
      n = Math.ceil((D.diff(s0, D.first(m)) + D.daysIn(m)) / 7) * 7,
      t = D.today();
    return html`<div class="mon">${V.DAY2.map(x => html`<span key=${x} class="hd">${x}</span>`)}${D.range(s0, n).map(d => {
      const i = V.day(st, d),
        w = dutyOf(i),
        S = [...st.plan.sessions.filter(s => s.date === d && s.status === 'planned'), ...st.log.filter(l => l.date === d)],
        e = st.events.find(x => x.date === d),
        un = st.cal.some(x => x.date === d && x.ok === false);
      return html`<button key=${d} type="button" class=${V.cx('dc', d.slice(0, 7) !== m.slice(0, 7) && 'out', d === t && 'td')} onClick=${() => pick(d)} aria-label=${`${F.wdm(d)}: ${V.dutyText(i)}${i.ill ? ', ' + V.illDay(i.ill) : ''}${S.length ? ', ' + S.map(s => s.title).join(', ') : ''}`}><span>${+d.slice(8)}</span>${f !== 'train' && (w ? html`<span class=${'duty ' + w.kind}>${V.KINDS[w.kind].l}</span>` : html`<span style=${{ height: 20 }}>${un ? html`<span class="or md">?</span>` : ''}</span>`)}${e ? html`<${Icon} n="trophy" s="15" c="li"/>` : V.sickOn(st, d) && !S.length ? html`<${Icon} n="thermo" s="14" c="or"/>` : html`<span class="dots">${f !== 'duty' && S.slice(0, 3).map((s, k) => html`<i key=${k} style=${{ background: { lime: 'var(--c-lime)', blue: 'var(--blue)', orange: 'var(--orange)', ink: 'var(--ink)', grey: 'var(--ink3)' }[V.sport(s.sport).c], opacity: s.status === 'planned' ? 0.55 : 1 }}></i>`)}${f === 'all' && i.priv.length > 0 && html`<i style=${{ borderRadius: 2, boxShadow: 'inset 0 0 0 1.5px var(--orange)' }}></i>`}</span>`}</button>`;
    })}</div>`;
  };
  V.views.calendar = ({ p }) => {
    const st = V.useSt(),
      [v, setV] = useState(p.view || 'week'),
      [d, setD] = useState(p.d || D.today()),
      [f, setF] = useState('all'),
      step = k => setD(v === 'day' ? D.add(d, k) : v === 'week' ? D.add(d, 7 * k) : D.addMonths(D.first(d), k)),
      mon = D.mon(d),
      un = st.cal.filter(e => e.ok === false).length,
      tl =
        v === 'day'
          ? F.rel(d) === F.wdm(d) || D.diff(D.today(), d) > 1 || D.diff(D.today(), d) < -1
            ? `${F.wdl(d)}, ${F.dml(d)}`
            : `${F.rel(d)}, ${F.dml(d)}`
          : v === 'week'
            ? `KW ${D.week(mon)}, ${F.dm(mon)} bis ${F.dm(D.add(mon, 6))}`
            : `${V.MONTHS[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}`;
    return html`<${Page} t="Kalender" r=${html`<${IB} n="clip" f label="Dienstplan verwalten" onClick=${() => nav.push('roster')}/><${IB} n="plus" f label="Eintrag hinzufügen" onClick=${() => nav.sheet('entry', { d: v === 'month' && d.slice(8) === '01' ? D.today() : d })}/>`}>
    <div class="col g10"><${Seg} label="Ansicht" v=${v} on=${setV} o=${[
      ['day', 'Tag'],
      ['week', 'Woche'],
      ['month', 'Monat'],
    ]}/><${Chips} scroll sm v=${f} on=${setF} o=${KIND}/></div>
    ${un > 0 && html`<button type="button" class="card t row g12" onClick=${() => nav.push('roster')}><span class="ic c-orange"><${Icon} n="calcheck"/></span><span class="f1 col g2"><span class="md">${un} Termine warten auf Bestätigung</span><span class="sm mu">Erst danach beeinflussen sie deinen Plan</span></span><${Icon} n="right" s="18" c="mu2"/></button>`}
    <div class="row sb g8"><${IB} n="left" f label="Zurück blättern" onClick=${() => step(-1)}/><button type="button" class="h3 f1" style=${{ textAlign: 'center' }} onClick=${() => setD(D.today())}>${tl}</button><${IB} n="right" f label="Weiter blättern" onClick=${() => step(1)}/></div>
    ${
      v === 'day'
        ? html`<${DayView} key=${d} st=${st} d=${d} f=${f}/>`
        : v === 'week'
          ? html`<${WeekGrid} st=${st} mon=${mon} f=${f} pick=${x => {
              setD(x);
              setV('day');
            }}/>`
          : html`<${MonthGrid} st=${st} m=${d} f=${f} pick=${x => {
              setD(x);
              setV('day');
            }}/>`
    }<//>`;
  };

  /* ---------- Eintrag anlegen und ändern ---------- */
  V.sheets.entry = ({ p, close }) => {
    const st = V.st,
      e0 = p.id ? st.cal.find(e => e.id === p.id) : null,
      [e, setE] = useState(() =>
        e0
          ? { ...e0 }
          : { date: p.d || D.today(), type: p.type || 'shift', st: 'F', title: '', start: st.types[0].start, end: st.types[0].end, allDay: false },
      ),
      [er, setEr] = useState({}),
      up = x => setE({ ...e, ...x }),
      ty = st.types.find(t => t.id === e.st),
      sp = V.span(e),
      over = sp && sp.e > abs(e.date, 1440);
    const save = () => {
      const q = {};
      if (!D.valid(e.date)) q.date = 'Ungültiges Datum.';
      if (e.type === 'private' && !e.title.trim()) q.title = 'Bitte einen Titel eingeben.';
      if (!e.allDay && ((!hm(e.start) && hm(e.start) !== 0) || hm(e.end) == null)) q.time = 'Beginn und Ende angeben.';
      if (sp && sp.e - sp.s > 1440) q.time = 'Höchstens 24 Stunden.';
      setEr(q);
      if (Object.keys(q).length) return;
      close();
      const x = {
        ...e,
        id: e.id || V.uid('c'),
        title: e.type === 'shift' ? ty.name : e.title.trim(),
        st: e.type === 'shift' ? e.st : null,
        ok: true,
        src: ['demo', 'phone'].includes(e.src) ? e.src : 'manual',
      };
      V.act.calendar(
        n => {
          if (e0) n.cal = n.cal.map(c => (c.id === e0.id ? x : c));
          else {
            if (x.type === 'shift') {
              const free = V.kindOf(st.types, x.st) === 'free';
              n.cal = n.cal.filter(
                c => !(c.date === x.date && c.type === 'shift' && (free || ['free', 'vacation'].includes(V.kindOf(st.types, c.st)))),
              );
            }
            n.cal.push(x);
          }
        },
        { toast: e0 ? 'Eintrag geändert' : 'Eintrag gespeichert' },
      );
    };
    return html`<${Sheet} t=${e0 ? 'Eintrag bearbeiten' : 'Neuer Eintrag'} close=${close} foot=${html`${
      e0 &&
      html`<${Btn} k="d" icon="trash" onClick=${() => {
        close();
        V.act.calendar(
          n => {
            n.cal = n.cal.filter(c => c.id !== e0.id);
          },
          { toast: 'Eintrag gelöscht' },
        );
      }}>Löschen<//>`
    }<${Btn} k="p" onClick=${save}>Speichern<//>`}>
    <${Seg} label="Art" v=${e.type} on=${v => up({ type: v, ...(v === 'private' ? { allDay: false, start: e.start || '10:00', end: e.end || '11:00' } : { allDay: !ty || !ty.start, start: ty && ty.start, end: ty && ty.end }) })} o=${[
      ['shift', 'Dienst'],
      ['private', 'Privat'],
    ]}/>
    ${
      e.type === 'shift'
        ? html`<${Chips} l="Dienstart" sm v=${e.st} on=${v => {
            const t = st.types.find(q => q.id === v);
            up({ st: v, start: t.start, end: t.end, allDay: !t.start });
          }} o=${st.types.map(t => [t.id, t.name])}/>`
        : html`<${ui.Text} l="Titel" v=${e.title} on=${v => up({ title: v })} er=${er.title} placeholder="z. B. Zahnarzt"/>`
    }
    <${ui.Text} l="Datum" type="date" v=${e.date} on=${v => up({ date: v })} er=${er.date}/>${e.type === 'private' && html`<${ui.Toggle} l="Ganztägig" v=${e.allDay} on=${v => up({ allDay: v })}/>`}
    ${!e.allDay && html`<div class="grid2"><${ui.Text} l="Beginn" type="time" v=${e.start} on=${v => up({ start: v })}/><${ui.Text} l="Ende" type="time" v=${e.end} on=${v => up({ end: v })}/></div>${er.time && html`<p class="sm rd" role="alert">${er.time}</p>`}${over && html`<${ui.Note} icon="moon" t="bl">Endet am Folgetag, ${F.wdm(D.add(e.date, 1))} um ${e.end} Uhr. Schlaf und Trainingsfenster verschieben sich entsprechend.<//>`}`}
    ${e.type === 'shift' && ty && !e.allDay && (e.start !== ty.start || e.end !== ty.end) && html`<p class="sm mu">Weicht nur an diesem Tag von deiner Standardzeit ${ty.start}–${ty.end} ab.</p>`}<//>`;
  };

  /* ---------- Dienstplan ---------- */
  V.views.roster = () => {
    const st = V.useSt(),
      [m, setM] = useState(D.mon(D.today())),
      [br, setBr] = useState(st.types[0].id),
      [ch, setCh] = useState({}),
      n = Object.keys(ch).length,
      days = D.range(m, 35),
      un = st.cal.filter(e => e.ok === false).sort(V.by(e => e.date + (e.start || ''))),
      cur = d =>
        d in ch
          ? ch[d]
            ? st.types.find(t => t.id === ch[d])
            : null
          : (() => {
              const w = dutyOf(V.day(st, d));
              return w ? w.t : null;
            })();
    const save = () => {
      const c = ch;
      setCh({});
      V.act.calendar(
        q => {
          q.cal = q.cal.filter(e => !(e.type === 'shift' && e.date in c && V.kindOf(st.types, e.st) !== 'dutysport'));
          for (const d in c)
            if (c[d])
              q.cal.push(
                V.shiftEntry(
                  st.types.find(t => t.id === c[d]),
                  d,
                ),
              );
        },
        { toast: `${n} ${n === 1 ? 'Dienst' : 'Dienste'} gespeichert` },
      );
    };
    return html`<${Page} t="Dienstplan" narrow><p class="mu">Wähle eine Dienstart und tippe auf die Tage. Danach prüft VITALIS, ob dein Training noch passt.</p>
    <${V.PhoneCard}/>${un.length > 0 && html`<${Confirm} st=${st} un=${un}/>`}
    <${Chips} scroll v=${br} on=${setBr} o=${[...st.types.filter(t => t.kind !== 'dutysport').map(t => [t.id, t.name]), ['', 'Löschen', 'x']]}/>
    <div class="col g10"><div class="row sb"><${IB} n="left" f label="Früher" onClick=${() => setM(D.add(m, -28))}/><button type="button" class="h3" onClick=${() => setM(D.mon(D.today()))}>${F.dm(m)} bis ${F.dm(D.add(m, 34))}</button><${IB} n="right" f label="Später" onClick=${() => setM(D.add(m, 28))}/></div>
      <div class="mon">${V.DAY2.map(x => html`<span key=${x} class="hd">${x}</span>`)}${days.map(d => {
        const t = cur(d);
        return html`<button key=${d} type="button" class=${V.cx('dc', d === D.today() && 'td', d in ch && 'sel')} style=${{ minHeight: 58 }} onClick=${() =>
          setCh(c => {
            const x = { ...c };
            if (d in x && x[d] === (br || null)) delete x[d];
            else x[d] = br || null;
            return x;
          })} aria-label=${`${F.wdm(d)}: ${t ? t.name : 'kein Eintrag'}`}><span class="xs mu" style=${{ whiteSpace: 'nowrap' }}>${+d.slice(8) === 1 ? F.dm(d) : +d.slice(8)}</span><span class=${'duty ' + (t ? t.kind : 'free')} style=${{ height: 24 }}>${t ? (t.kind === 'free' ? '–' : t.id.length <= 2 ? (t.id === 'X' ? '–' : t.id) : V.KINDS[t.kind].l) : ''}</span>${t && t.kind === 'night' && html`<${Icon} n="moon" s="12" c="bl"/>`}</button>`;
      })}</div></div>
    ${n > 0 && html`<div class="row g8"><${Btn} class="f1" onClick=${() => setCh({})}>Verwerfen<//><${Btn} k="p" class="f1" onClick=${save}>${n} ${n === 1 ? 'Tag' : 'Tage'} speichern<//></div>`}
    <section class="col g12"><${Head} t="Schneller eintragen"/><div class="card ls"><${V.PhoneItem}/><${Item} icon="calrep" t="Wiederkehrendes Muster" s="Wechselschicht über beliebig viele Wochen" chev onClick=${() => nav.push('pattern')}/><${Item} icon="work" t="Feste Arbeitszeiten" s="Zum Beispiel Montag bis Freitag, 8:00 bis 16:30" chev onClick=${() => nav.sheet('fixed')}/><${Item} icon="upload" t="Kalenderdatei importieren (ICS)" s="Erkennt Dienste und fragt vor der Übernahme nach" chev onClick=${() => nav.sheet('ics')}/><${Item} icon="edit" t="Als Text eingeben" s="Mo Früh, Di 14–22 Spät, Mi N" chev onClick=${() => nav.sheet('textRoster')}/></div></section>
    <section class="col g12"><${Head} t="Erkennung"/><div class="card ls"><${Item} icon="tag" t="Dienstarten, Zeiten und Begriffe" s=${st.types.map(t => t.name).join(', ')} chev onClick=${() => nav.push('types')}/></div><p class="sm mu">Kalendertermine zählen erst als Dienst, wenn du sie bestätigst. Einen laufenden Abgleich gibt es nicht.</p></section><//>`;
  };
  /* Erkannte Termine prüfen: nichts wird ungefragt als Arbeitszeit gewertet */
  const Confirm = ({ st, un }) => {
    const set = (ids, x) =>
        V.act.calendar(
          n => {
            n.cal =
              x === null
                ? n.cal.filter(e => !ids.includes(e.id))
                : n.cal.map(e => {
                    if (!ids.includes(e.id)) return e;
                    const { conf, why, ...r } = e;
                    return { ...r, ...x, ok: true };
                  });
            if (x !== null) {
              const nw = n.cal.filter(e => ids.includes(e.id) && e.type === 'shift');
              n.cal = n.cal.filter(e => !(e.type === 'shift' && e.ok && !ids.includes(e.id) && nw.some(w => w.date === e.date)));
            }
          },
          {
            toast: x === null ? 'Verworfen' : `${ids.length} ${ids.length === 1 ? 'Termin' : 'Termine'} übernommen`,
            check: un.length === ids.length,
          },
        ),
      sure = un.filter(e => (e.conf || 0) >= 0.75);
    const cng = (e, v) =>
      V.mut(
        ['cal'],
        n => {
          const q = n.cal.find(x => x.id === e.id);
          if (v === '-') {
            q.type = 'private';
            q.st = null;
          } else {
            const t = st.types.find(x => x.id === v);
            q.type = 'shift';
            q.st = v;
            if (!q.start && t.start) {
              q.start = t.start;
              q.end = t.end;
              q.allDay = false;
            }
          }
          q.conf = 1;
          q.why = 'Von dir festgelegt';
        },
        { undo: false },
      );
    return html`<section class="col g12"><${Head} t="Bitte prüfen"><span class="sm mu">${un.length} offen</span><//>${
      sure.length > 0 &&
      html`<div class="row g8"><${Btn} k="p" class="f1" sm onClick=${() =>
        set(
          sure.map(e => e.id),
          {},
        )}>${sure.length} sichere bestätigen<//><${Btn} sm onClick=${() =>
        set(
          un.map(e => e.id),
          null,
        )}>Alle verwerfen<//></div>`
    }
    <div class="card ls">${un.slice(0, 40).map(e => {
      const nx = V.crossesMidnight(e);
      return html`<div key=${e.id} class="col g8" style=${{ padding: '13px 0' }}><div class="row top sb g10"><div class="col g2 f1"><span class="md">${e.title}</span><span class="sm mu">${F.wdm(e.date)}${e.start ? `, ${e.start}–${e.end}${nx ? ` (endet ${F.wd(D.add(e.date, 1))})` : ''}` : ', ganztägig'}</span></div><${Pill} t=${e.conf >= 0.75 ? 'a' : 'o'}>${Math.round((e.conf || 0) * 100)}\u00a0% sicher<//></div><p class="xs mu">${e.why}</p><div class="row g8"><select class="inp f1" style=${{ minHeight: 42 }} aria-label=${'Dienstart für ' + e.title} value=${e.type === 'shift' ? e.st : '-'} onChange=${x => cng(e, x.target.value)}>${st.types.map(t => html`<option key=${t.id} value=${t.id}>${t.name}</option>`)}<option value="-">Privater Termin</option></select><${Btn} sm onClick=${() => set([e.id], null)} aria-label=${e.title + ' verwerfen'}><${Icon} n="x" s="18"/><//><${Btn} sm k="p" onClick=${() => set([e.id], {})} aria-label=${e.title + ' bestätigen'}><${Icon} n="check" s="18" w="2.6"/><//></div></div>`;
    })}</div></section>`;
  };
  const addPending = (L, close) => {
    if (!L.length) return V.toast('Es wurden keine Termine gefunden');
    close();
    V.mut(
      ['cal'],
      n => {
        const key = e => e.date + '|' + (e.start || '') + '|' + e.title,
          has = new Set(n.cal.map(key));
        n.cal.push(...L.filter(e => !has.has(key(e))));
      },
      { toast: `${L.length} Termine erkannt, bitte prüfen` },
    );
    const s = nav.s.stack;
    if (!s.length || V.last(s).v !== 'roster') nav.push('roster');
  };
  V.sheets.ics = ({ close }) => {
    const [er, setEr] = useState(null),
      [tx, setTx] = useState(''),
      run = t => {
        try {
          addPending(V.icsToEntries(V.parseICS(t), V.st.types), close);
        } catch (e) {
          setEr(e.message || 'Die Datei konnte nicht gelesen werden.');
        }
      };
    return html`<${Sheet} t="Kalenderdatei importieren" close=${close}><p class="mu">Exportiere deinen Kalender als .ics-Datei und wähle sie hier aus. Die Datei bleibt in dieser App, sie wird nirgendwohin gesendet.</p><label class="btn p w" style=${{ cursor: 'pointer' }}><${Icon} n="upload" s="20"/>ICS-Datei wählen<input type="file" accept=".ics,text/calendar" class="sr" onChange=${e => {
      const f = e.target.files[0];
      if (!f) return;
      if (f.size > 4e6) return setEr('Die Datei ist größer als 4 MB.');
      f.text().then(run, () => setEr('Die Datei konnte nicht gelesen werden.'));
    }}/></label>${er && html`<p class="sm rd" role="alert">${er}</p>`}<${ui.Text} l="Oder Inhalt einfügen" area v=${tx} on=${setTx} placeholder="BEGIN:VCALENDAR …"/>${tx.trim() && html`<${Btn} onClick=${() => run(tx)}>Text auswerten<//>`}<${Btn} k="g" onClick=${() => run(V.sampleICS())}>Mit Beispieldatei testen<//><p class="xs mu2">Die Beispieldatei enthält unter anderem zwei Nachtdienste über Mitternacht und einen privaten Termin für nächste Woche.</p><//>`;
  };
  V.sheets.textRoster = ({ close }) => {
    const st = V.st,
      [tx, setTx] = useState(''),
      [w, setW] = useState(D.mon(D.today())),
      L = tx.trim() ? V.parseRoster(tx, w, st.types) : [];
    return html`<${Sheet} t="Dienste als Text" close=${close} foot=${html`<${Btn} k="p" disabled=${!L.some(x => !x.bad)} onClick=${() =>
      addPending(
        L.filter(x => !x.bad),
        close,
      )}>Zur Prüfung übernehmen<//>`}><${Chips} l="Woche" sm v=${w} on=${setW} o=${[0, 1, 2, 3].map(k => {
      const m = D.add(D.mon(D.today()), k * 7);
      return [m, k === 0 ? 'Diese' : k === 1 ? 'Nächste' : 'ab ' + F.dm(m)];
    })}/><${ui.Text} l="Dienste" area v=${tx} on=${setTx} placeholder="Mo Früh, Di 14–22 Spät, Mi N, Do N, Fr frei" hi="Getrennt durch Komma oder Zeilen. Auch mit Datum: 24.12. Nachtdienst"/>${L.length > 0 && html`<div class="ls">${L.map((x, i) => (x.bad ? html`<p key=${i} class="sm or" style=${{ padding: '9px 0' }}>Nicht verstanden: „${x.text}“. Beginne mit Wochentag oder Datum.</p>` : html`<div key=${i} class="row sb g8" style=${{ padding: '9px 0' }}><span class="md">${F.wdm(x.date)}</span><span class="sm mu">${x.title}${x.start ? `, ${x.start}–${x.end}` : ''}</span></div>`))}</div>`}<//>`;
  };
  V.sheets.fixed = ({ close }) => {
    const st = V.st,
      [ds, setDs] = useState([0, 1, 2, 3, 4]),
      [a, setA] = useState('08:00'),
      [b, setB] = useState('16:30'),
      [w, setW] = useState(12);
    return html`<${Sheet} t="Feste Arbeitszeiten" close=${close} foot=${html`<${Btn} k="p" disabled=${!ds.length} onClick=${() => {
      close();
      const t = st.types.find(x => x.kind === 'day') || { id: 'T', name: 'Tagdienst', kind: 'day' },
        m = D.mon(D.today()),
        to = D.add(m, w * 7);
      V.act.calendar(
        n => {
          n.cal = n.cal.filter(e => !(e.type === 'shift' && e.date >= D.today() && e.date < to));
          for (let i = 0; i < w * 7; i++) {
            const d = D.add(m, i);
            if (d >= D.today() && ds.includes(D.dow(d))) n.cal.push({ ...V.shiftEntry(t, d), start: a, end: b, allDay: false });
          }
        },
        { toast: `Arbeitszeiten für ${w} Wochen gespeichert` },
      );
    }}>Für ${w} Wochen eintragen<//>`}><${Chips} l="Arbeitstage" multi v=${ds} on=${setDs} o=${V.DAY2.map((x, i) => [i, x])}/><div class="grid2"><${ui.Text} l="Beginn" type="time" v=${a} on=${v => v && setA(v)}/><${ui.Text} l="Ende" type="time" v=${b} on=${v => v && setB(v)}/></div><${ui.Range} l="Zeitraum" v=${w} on=${setW} min=${1} max=${52} show=${v => v + ' Wochen'}/><p class="sm mu">Bestehende Dienste in diesem Zeitraum werden ersetzt.</p><//>`;
  };
  /* ---------- Wiederkehrendes Muster ---------- */
  V.views.pattern = () => {
    const st = V.useSt(),
      [n, setN] = useState(2),
      [c, setC] = useState(Array(14).fill('X')),
      [br, setBr] = useState('F'),
      [a, setA] = useState(D.mon(D.today())),
      [w, setW] = useState(12),
      has = k => st.types.some(t => t.id === k),
      size = k => {
        setN(k);
        setC(q => Array.from({ length: k * 7 }, (_, i) => q[i] ?? 'X'));
      },
      P = [
        ['Früh, Spät, Nacht im Wochenwechsel', 4, 'FFFFFXX SSSSSXX NNNNNXX XXXXXXX'],
        ['Je zwei Früh, Spät, Nacht, dann frei', 8, null],
        ['Zwei-Wochen-Wechsel A/B', 2, 'FFFXNNX XSSSXXX'],
        ['Vier Tage Dienst, vier Tage frei', 8, null],
      ];
    const pre = i => {
        if (P[i][2]) {
          size(P[i][1]);
          setC(P[i][2].replace(/ /g, '').split(''));
        } else {
          const u = i === 1 ? ['F', 'F', 'S', 'S', 'N', 'N', 'X', 'X'] : ['F', 'F', 'N', 'N', 'X', 'X', 'X', 'X'];
          setN(8);
          setC(Array.from({ length: 56 }, (_, k) => u[k % 8]));
        }
      },
      short = id => {
        const t = st.types.find(x => x.id === id);
        return t ? (t.kind === 'free' ? '–' : t.id.length <= 2 ? t.id : V.KINDS[t.kind].l) : '';
      };
    return html`<${Page} t="Dienstmuster" narrow><p class="mu">Lege eine Abfolge fest, die sich wiederholt. Einzelne Tage kannst du später im Dienstplan ändern.</p><${Chips} l="Vorlagen" sm v=${null} on=${pre} o=${P.map((x, i) => [i, x[0]])}/>
    <div class="fd"><span class="lb">Länge des Musters</span><${ui.Step} v=${n} on=${size} min=${1} max=${8} u=${n === 1 ? 'Woche' : 'Wochen'} label="Wochen im Muster"/></div><${Chips} l="Dienstart wählen, dann Tage antippen" scroll v=${br} on=${setBr} o=${st.types.filter(t => t.kind !== 'dutysport').map(t => [t.id, t.name])}/>
    <div class="col g6">${Array.from(
      { length: n },
      (_, r) =>
        html`<div key=${r} class="row g4"><span class="xs mu fn" style=${{ width: 22 }}>${n <= 2 ? 'AB'[r] : r + 1}</span>${c
          .slice(r * 7, r * 7 + 7)
          .map((x, i) => {
            const t = st.types.find(q => q.id === x);
            return html`<button key=${i} type="button" class="dc f1" style=${{ minHeight: 52 }} aria-label=${`Woche ${r + 1}, ${V.DAYS[i]}: ${t ? t.name : 'leer'}`} onClick=${() => setC(c.map((q, k) => (k === r * 7 + i ? br : q)))}><span class="xs mu">${V.DAY2[i]}</span><span class=${'duty ' + (t ? t.kind : 'free')}>${short(x)}</span></button>`;
          })}</div>`,
    )}</div>
    <div class="grid2"><${ui.Text} l="Beginnt am Montag" type="date" v=${a} on=${v => v && setA(D.mon(v))}/><div class="fd"><span class="lb">Eintragen für</span><${ui.Step} v=${w} on=${setW} min=${1} max=${52} u="Wo." label="Wochen"/></div></div><p class="sm mu">Von ${F.date(a)} bis ${F.date(D.add(a, w * 7 - 1))}. Vergangene Tage bleiben unberührt, bestehende Dienste in diesem Zeitraum werden ersetzt.</p>
    <${Btn} k="p" w icon="calrep" onClick=${() => {
      const L = V.expandPattern(
          c.map(x => (has(x) ? x : 'X')),
          a,
          w,
          st.types,
        ).filter(e => e.date >= D.today()),
        to = D.add(a, w * 7);
      nav.back();
      V.act.calendar(
        q => {
          q.cal = q.cal.filter(e => !(e.type === 'shift' && e.date >= D.today() && e.date >= a && e.date < to)).concat(L);
        },
        { toast: `Muster für ${w} Wochen eingetragen` },
      );
    }}>Muster eintragen<//><//>`;
  };
  /* ---------- Dienstarten und Erkennungsregeln ---------- */
  V.views.types = () => {
    const st = V.useSt(),
      [q, setQ] = useState(''),
      [tm, setTm] = useState(''),
      r = q.trim() ? V.classify(q, tm ? { start: tm } : null, st.types) : null,
      rt = r && st.types.find(t => t.id === r.type),
      save = f => V.mut(['types'], n => f(n.types), { undo: false });
    return html`<${Page} t="Dienstarten und Begriffe" narrow r=${html`<${IB} n="plus" f label="Dienstart hinzufügen" onClick=${() => save(t => t.push({ id: V.uid('T').slice(0, 9), name: 'Neue Dienstart', kind: 'day', start: '08:00', end: '16:00', terms: [], sport: 0, sportKinds: [] }))}/>`}>
    <section class="card col g12"><h3 class="h3">Erkennung testen</h3><div class="grid2"><${ui.Text} l="Termintitel" v=${q} on=${setQ} placeholder="z. B. ND Wache 2"/><${ui.Text} l="Beginn" r="freiwillig" type="time" v=${tm} on=${setTm}/></div>${r && html`<div class="row top g10"><${Icon} n=${rt ? 'ccheck' : 'question'} c=${rt ? 'li' : 'or'}/><div class="col g2"><span class="md">${rt ? rt.name : 'Privater Termin'}, ${Math.round(r.conf * 100)}\u00a0% sicher</span><span class="sm mu">${r.why}</span></div></div>`}</section>
    ${st.types.map(
      (t, i) =>
        html`<${TypeCard} key=${t.id} t=${t} st=${st} set=${x =>
          save(L =>
            Object.assign(
              L.find(z => z.id === t.id),
              x,
            ),
          )} del=${
          st.types.length > 1 && !st.cal.some(e => e.st === t.id)
            ? () =>
                V.mut(
                  ['types'],
                  n => {
                    n.types = n.types.filter(z => z.id !== t.id);
                  },
                  { toast: 'Dienstart gelöscht' },
                )
            : null
        }/>`,
    )}
    <div class="card"><${ui.Range} l="Arbeitsweg, einfache Strecke" v=${st.profile.commute ?? 30} on=${v =>
      V.mut(
        ['profile'],
        n => {
          n.profile.commute = v;
        },
        { undo: false },
      )} min=${0} max=${120} step=${5} show=${v => v + ' min'}/></div><p class="sm mu">Geänderte Zeiten gelten für neue Einträge. Bereits eingetragene Dienste behalten ihre Zeiten.</p><//>`;
  };
  const TypeCard = ({ t, set, del }) => {
    const [o, setO] = useState(false),
      [tx, setTx] = useState(''),
      sp = t.start && t.end && hm(t.end) <= hm(t.start),
      addT = () => {
        const L = tx
          .split(',')
          .map(x => x.trim())
          .filter(x => x && !t.terms.includes(x));
        if (L.length) set({ terms: [...t.terms, ...L] });
        setTx('');
      };
    return html`<section class="card col g14" style=${{ gap: 14 }}><button type="button" class="row g12" aria-expanded=${o} onClick=${() => setO(!o)}><span class=${'duty ' + t.kind} style=${{ minWidth: 34, height: 28 }}>${V.KINDS[t.kind].l}</span><span class="f1 col g2"><span class="md">${t.name}</span><span class="sm mu ell">${t.start ? `${t.start}–${t.end}${sp ? ' (Folgetag)' : ''}` : 'ganztägig'}${t.sport ? `, Dienstsport ${t.sport} min` : ''}</span></span><${Icon} n=${o ? 'up' : 'down'} s="19" c="mu2"/></button>
  ${
    o &&
    html`<${ui.Text} l="Name" v=${t.name} on=${v => set({ name: v })}/><${ui.Select} l="Wirkt wie" v=${t.kind} on=${v => set({ kind: v, ...(v === 'free' || v === 'vacation' ? { start: null, end: null } : t.start ? {} : { start: '08:00', end: '16:00' }) })} o=${Object.entries(V.KINDS).map(([k, x]) => [k, x.name])}/>${t.start != null && html`<div class="grid2"><${ui.Text} l="Beginn" type="time" v=${t.start} on=${v => v && set({ start: v })}/><${ui.Text} l="Ende" type="time" v=${t.end} on=${v => v && set({ end: v })}/></div>${sp && html`<${ui.Note} icon="moon" t="bl">Dieser Dienst endet am Folgetag um ${t.end} Uhr.<//>`}`}
    <div class="fd"><span class="lb">Begriffe im Kalender</span><div class="row wrap g6">${t.terms.map(x => html`<button key=${x} type="button" class="ch sm" aria-label=${x + ' entfernen'} onClick=${() => set({ terms: t.terms.filter(z => z !== x) })}>${x}<${Icon} n="x" s="15"/></button>`)}</div><div class="row g8 mt4"><input class="inp f1" aria-label="Neuer Begriff" placeholder="Begriff hinzufügen" value=${tx} onChange=${e => setTx(e.target.value)} onKeyDown=${e => e.key === 'Enter' && addT()}/><${Btn} onClick=${addT} disabled=${!tx.trim()}>Hinzufügen<//></div></div>
    ${V.isWork(t.kind) && html`<${ui.Range} l="Dienstsport im Dienst möglich" v=${t.sport || 0} on=${v => set({ sport: v })} min=${0} max=${120} step=${15} show=${v => (v ? v + ' min' : 'nein')}/>`}${(t.sport > 0 || t.kind === 'dutysport') && html`<${Chips} l="Erlaubte Sportarten (leer = alle)" multi sm v=${t.sportKinds || []} on=${v => set({ sportKinds: v })} o=${['run', 'strength', 'bike', 'swim', 'mobility', 'hiit'].map(k => [k, V.sport(k).name])}/>`}${del ? html`<${Btn} k="d" sm icon="trash" onClick=${del}>Dienstart löschen<//>` : html`<p class="xs mu2">Löschen ist möglich, sobald kein Kalendereintrag diese Dienstart nutzt.</p>`}`
  }</section>`;
  };
})();
