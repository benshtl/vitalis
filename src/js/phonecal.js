/* VITALIS – Dienste aus dem Handy-Kalender.
   Eine Seite kann keinen Gerätekalender öffnen. „Dienstplan aktualisieren“ öffnet deshalb einen Claude-Chat mit fertigem Satz:
   Claude liest den Kalender dort aus und legt das Ergebnis als Dokument „inbox“ im privaten Speicherbereich der Person ab
   (Ablauf für Claude: dienstplan.md). Hier wird es mit dem Dienstplan verglichen und gezeigt.
   Zum Dienst wird ein Termin erst durch die Bestätigung.
   In der Web-App gibt es kein gemeinsames Konto: Dort antwortet Claude mit einem Code, den die Person hier einfügt.

   Aufbau von inbox:
   { v, at: Zeitpunkt des Auslesens in ms, cal: Kalendername, from, to: ausgelesener Zeitraum,
     list: [{ x: Kennung, t: Titel, d: Datum, a: 'HH:MM', b: 'HH:MM' } oder ganztägig { x, t, d, e: letzter Tag }] } */
(() => {
  const { useState, useRef, useEffect } = React,
    { html, ui, F, D, hm, nav } = V,
    { Icon, Btn, Check, Sheet, Note, Toggle, Empty } = ui;

  const isT = t => /^([01]\d|2[0-3]):[0-5]\d$/.test(t || ''),
    span = X => (X.length > 1 ? `${F.wdm(X[0])} bis ${F.wdm(V.last(X))}` : F.wdm(X[0]));
  /** Dienstart allein aus den Uhrzeiten, für Titel, die nur ein Kürzel sind */
  V.kindByTime = (a, b) => {
    const s = hm(a),
      n = (hm(b) - s + 1440) % 1440 || 1440;
    return s >= 1020 || s < 150 ? 'night' : s >= 660 ? 'late' : s >= 450 || n > 660 ? 'day' : 'early';
  };

  /** Ausgelesene Termine mit dem Dienstplan vergleichen: neu, geändert, unverändert, entfallen oder früher abgewählt */
  const rowsOf = V.memo((cal, types, box, today, no) => {
    const R = [],
      from = box.from > today ? box.from : today,
      mine = cal.filter(c => c.src === 'phone' && c.ext),
      work = types.find(t => t.kind === 'day') || types.find(t => V.isWork(t.kind)),
      seen = new Set();
    for (const q of (box.list || []).slice(0, 500)) {
      if (!q || !q.x || !D.valid(q.d)) continue;
      const title =
          String(q.t || '')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 80) || 'Ohne Titel',
        timed = isT(q.a) && isT(q.b),
        end = !timed && D.valid(q.e) && q.e > q.d ? q.e : q.d;
      if (end < from) continue;
      const d0 = q.d < from ? from : q.d,
        days = D.range(d0, Math.min(92, D.diff(d0, end) + 1)),
        c = V.classify(title, timed ? { start: q.a } : null, types);
      let ty = types.find(t => t.id === c.type),
        why = c.why,
        ask = false;
      if (!ty && timed) {
        ty = types.find(t => t.kind === V.kindByTime(q.a, q.b)) || work;
        why = `Beginn ${q.a} Uhr spricht für ${ty.name}`;
      }
      if (!ty) {
        ty = work;
        ask = true;
        why = 'Ganztägig ohne Uhrzeit eingetragen';
      }
      days.forEach(d => seen.add(q.x + '|' + d));
      const raw = [title, timed ? q.a : '', timed ? q.b : ''].join('|'),
        old = mine.filter(o => days.some(d => o.ext === q.x + '|' + d));
      R.push({
        k: q.x + '|' + q.d,
        x: q.x,
        title,
        days,
        timed,
        raw,
        why,
        ask,
        old,
        code: !c.type && timed,
        st: ty.id,
        a: timed ? q.a : ty.start,
        b: timed ? q.b : ty.end,
        state: !old.length ? 'new' : old.length === days.length && old.every(o => o.raw === raw) ? 'same' : 'chg',
        other: cal.filter(
          o => o.type === 'shift' && o.src !== 'phone' && o.ok !== false && days.includes(o.date) && V.kindOf(types, o.st) !== 'dutysport',
        ),
      });
    }
    const lost = V.group(
      mine.filter(o => o.date >= from && o.date <= box.to && !seen.has(o.ext)),
      o => o.ext.split('|')[0],
    );
    for (const [x, L] of Object.entries(lost))
      R.push({
        k: 'weg-' + x,
        x,
        state: 'gone',
        title: L[0].note || L[0].title,
        days: L.map(o => o.date).sort(),
        old: L,
        st: L[0].st,
        a: L[0].start,
        b: L[0].end,
        other: [],
      });
    for (const r of R) if (r.state !== 'same' && no && no[r.k] === (r.raw || 'weg')) r.state = 'no';
    return R.sort(V.by(r => r.days[0] + (r.a || '')));
  });
  V.phoneRows = (st, box) => rowsOf(st.cal, st.types, box, D.today(), st.settings.calNo);
  const quiet = r => r.state === 'same' || r.state === 'no';
  /** Offene Punkte aus dem letzten Auslesen, null wenn nichts zu prüfen ist */
  V.phonePending = st => {
    const b = V.inbox();
    if (!b || !b.at || st.mode === 'demo' || (st.settings.calIn || 0) >= b.at) return null; // schon entschieden, auch wenn das in der anderen Fassung war
    const R = V.phoneRows(st, b).filter(r => !quiet(r));
    return R.length ? R : null;
  };
  V.phoneText = (R, types) => {
    const n = f => R.filter(f).length,
      nw = r => r.state === 'new',
      kind = r => V.kindOf(types, r.st),
      a = n(r => nw(r) && !r.ask && V.isWork(kind(r))),
      u = n(r => nw(r) && kind(r) === 'vacation'),
      q = n(r => nw(r) && r.ask),
      c = n(r => r.state === 'chg'),
      g = n(r => r.state === 'gone');
    return [
      a && `${a} ${a === 1 ? 'Dienst' : 'Dienste'}`,
      u && `${u} × Urlaub`,
      q && `${q} ${q === 1 ? 'Termin' : 'Termine'} ohne Uhrzeit`,
      c && `${c} geändert`,
      g && `${g} entfallen`,
    ]
      .filter(Boolean)
      .join(', ');
  };
  /** Kürzel und übliche Zeiten, die sich aus der Auswahl ergeben. Mehrdeutige Kürzel werden nicht gemerkt. */
  const learned = (sel, types) => {
    const T = {};
    for (const r of sel) {
      if (!r.timed || r.state === 'gone' || !types.some(t => t.id === r.st)) continue;
      const t = (T[r.st] = T[r.st] || { terms: {}, slots: {} }),
        s = r.a + '–' + r.b;
      if (r.code && r.title.length <= 12 && !/\s/.test(r.title)) t.terms[r.title] = 1;
      t.slots[s] = (t.slots[s] || 0) + 1;
    }
    const o = [];
    for (const id in T) {
      const ty = types.find(t => t.id === id),
        terms = Object.keys(T[id].terms).filter(w => Object.keys(T).every(j => j === id || !T[j].terms[w])),
        [slot, n] = Object.entries(T[id].slots).sort((x, y) => y[1] - x[1])[0],
        [a, b] = slot.split('–'),
        time = n > 1 && (a !== ty.start || b !== ty.end) ? { a, b } : null;
      if (terms.length || time) o.push({ id, name: ty.name, terms, time });
    }
    return o;
  };

  /* ---------- Prüfen und übernehmen ---------- */
  const Row = ({ r, types, on, set, open, tog, up }) => {
    const ty = types.find(t => t.id === r.st),
      gone = r.state === 'gone',
      over = r.a && r.b && hm(r.b) <= hm(r.a),
      time = r.a && r.b ? ` ${r.a}–${r.b}` : '',
      o = r.old && r.old[0],
      ot = r.other[0],
      pick = v => {
        const t = types.find(x => x.id === v);
        up({ st: v, ...(t && !t.start ? { a: null, b: null } : r.a ? {} : t ? { a: t.start, b: t.end } : {}) });
      };
    return html`<div class="col g10" style=${{ padding: '13px 0', opacity: on ? 1 : 0.6 }}><div class="row top g12"><span class=${'duty fn ' + (ty ? ty.kind : 'free')} style=${{ width: 38, height: 38, borderRadius: 12, fontSize: 14 }}>${ty ? V.KINDS[ty.kind].l : 'P'}</span><button type="button" class="f1 col g2" style=${{ textAlign: 'left' }} aria-expanded=${gone ? undefined : open} disabled=${gone} onClick=${tog}><span class="md">${span(r.days)}</span><span class="sm" style=${gone ? { textDecoration: 'line-through' } : null}>${ty ? ty.name : 'Privater Termin'}${time}${over ? `, endet ${F.wd(D.add(V.last(r.days), 1))}` : ''}</span><span class="sm mu">Im Kalender: ${r.title}</span>${gone && html`<span class="sm or">Steht nicht mehr im Kalender, wird entfernt</span>`}${r.state === 'chg' && o && html`<span class="sm or">Geändert, bisher ${o.start ? `${o.start}–${o.end}` : span(r.old.map(x => x.date).sort())}</span>`}${r.state === 'new' && ot && html`<span class="sm or">Ersetzt ${(types.find(t => t.id === ot.st) || {}).name || 'Eintrag'}${ot.start ? ` ${ot.start}–${ot.end}` : ''}</span>`}</button><${Check} v=${on} on=${set} label=${`${span(r.days)} ${gone ? 'entfernen' : 'übernehmen'}`}/></div>
    ${r.ask && ty && ty.start && html`<p class="sm or">Im Kalender steht keine Uhrzeit. Bitte Beginn und Ende prüfen.</p>`}
    ${!gone && (open || (r.ask && ty && ty.start)) && html`<div class="grid2">${r.a != null && html`<${ui.Text} l="Beginn" type="time" v=${r.a} on=${v => up({ a: v })}/><${ui.Text} l="Ende" type="time" v=${r.b} on=${v => up({ b: v })}/>`}</div>`}
    ${open && !gone && html`<div class="col g6"><select class="inp" aria-label=${'Dienstart für ' + span(r.days)} value=${ty ? r.st : '-'} onChange=${e => pick(e.target.value)}>${types.map(t => html`<option key=${t.id} value=${t.id}>${t.name}</option>`)}<option value="-">Privater Termin</option></select><p class="xs mu">${r.why}</p></div>`}</div>`;
  };
  V.sheets.phoneCal = ({ p, close }) => {
    const st = V.useSt(),
      [box] = useState(() => V.inbox()),
      [R] = useState(() => (box ? V.phoneRows(V.st, box) : [])),
      [off, setOff] = useState([]),
      [ed, setEd] = useState({}),
      [open, setOpen] = useState(null),
      [learn, setLearn] = useState(true),
      A = R.filter(r => !quiet(r)).map(r => ({ ...r, ...(ed[r.k] || {}) })),
      same = R.filter(r => r.state === 'same').length,
      no = R.filter(r => r.state === 'no'),
      sel = A.filter(r => !off.includes(r.k)),
      bad = sel.some(r => r.state !== 'gone' && r.a != null && (!isT(r.a) || !isT(r.b) || r.a === r.b)),
      L = learned(sel, st.types),
      last = V.last(
        R.filter(r => r.timed && r.state !== 'gone')
          .flatMap(r => r.days)
          .sort(),
      );
    if (!box || !A.length)
      return html`<${Sheet} t="Aus dem Handy-Kalender" close=${close}><${Empty} icon="calcheck" t="Alles aktuell" x="Dein Dienstplan stimmt mit dem zuletzt gelesenen Kalender überein."/><//>`;
    const save = () => {
      close();
      const drop = new Set(sel.flatMap(r => r.old || []).map(o => o.id)),
        add = sel
          .filter(r => r.state !== 'gone')
          .flatMap(r => {
            const ty = st.types.find(t => t.id === r.st),
              own = r.ask || (r.code && (/\s/.test(r.title) || r.title.length > 8));
            return r.days.map(d => ({
              id: V.uid('c'),
              date: d,
              type: ty ? 'shift' : 'private',
              st: ty ? ty.id : null,
              title: ty ? ty.name : r.title,
              ...(ty && own ? { lbl: r.title } : {}),
              allDay: !r.a || !r.b,
              start: r.a || null,
              end: r.b || null,
              ok: true,
              src: 'phone',
              ext: r.x + '|' + d,
              raw: r.raw,
              note: r.title,
            }));
          }),
        on = new Set(add.filter(e => e.type === 'shift').map(e => e.date));
      V.act.calendar(
        n => {
          n.cal = n.cal.filter(
            e => !drop.has(e.id) && !(e.type === 'shift' && e.src !== 'phone' && on.has(e.date) && V.kindOf(st.types, e.st) !== 'dutysport'),
          );
          n.cal.push(...add);
          if (learn)
            for (const q of L) {
              const t = n.types.find(x => x.id === q.id);
              t.terms = [...new Set([...t.terms, ...q.terms])];
              if (q.time) {
                t.start = q.time.a;
                t.end = q.time.b;
              }
            }
          n.settings.calIn = box.at;
          n.settings.calNo = Object.fromEntries([...no, ...A.filter(r => off.includes(r.k))].map(r => [r.k, r.raw || 'weg']));
        },
        { keys: ['cal', 'types', 'settings'], toast: `${sel.length} ${sel.length === 1 ? 'Eintrag' : 'Einträge'} im Dienstplan übernommen` },
      );
      if (p.done) p.done();
    };
    const skip = () => {
      close();
      V.mut(
        ['settings'],
        n => {
          n.settings.calIn = box.at;
        },
        { toast: 'Nichts übernommen' },
      );
    };
    return html`<${Sheet} t="Dienstplan prüfen" close=${close} foot=${html`<${Btn} onClick=${close}>Später<//><${Btn} k="p" disabled=${!sel.length || bad} onClick=${save}>${sel.length ? `${sel.length} übernehmen` : 'Nichts ausgewählt'}<//>`}>
    <p class="mu">Gelesen ${F.when(box.at)} aus deinem Kalender „${box.cal}“. Tippe auf einen Eintrag, um Dienstart oder Zeiten zu ändern.${same ? ` ${same} ${same === 1 ? 'Eintrag ist' : 'Einträge sind'} unverändert.` : ''}${no.length ? ` ${no.length} früher ${no.length === 1 ? 'abgewählter bleibt' : 'abgewählte bleiben'} draußen.` : ''}</p>
    ${Object.entries(V.group(A, r => r.days[0].slice(0, 7))).map(
      ([m, X]) =>
        html`<section key=${m} class="col g8"><h3 class="h3">${V.MONTHS[+m.slice(5) - 1]} ${m.slice(0, 4)}</h3><div class="card in ls">${X.map(r => html`<${Row} key=${r.k} r=${r} types=${st.types} on=${!off.includes(r.k)} set=${v => setOff(v ? off.filter(k => k !== r.k) : [...off, r.k])} open=${open === r.k} tog=${() => setOpen(open === r.k ? null : r.k)} up=${x => setEd({ ...ed, [r.k]: { ...(ed[r.k] || {}), ...x } })}/>`)}</div></section>`,
    )}
    ${last && D.diff(last, box.to) > 13 && html`<${Note}>Nach dem ${F.dm(last)} steht noch kein Dienst mit Uhrzeit im Kalender. Bis du weitere übernimmst, plant VITALIS diese Tage als frei.<//>`}
    ${L.length > 0 && html`<div class="card in"><${Toggle} l="Kürzel und Zeiten merken" s=${L.map(q => html`<span key=${q.id} style=${{ display: 'block' }}>${q.terms.length ? q.terms.join(', ') + ' = ' : ''}${q.name}${q.time ? ` ${q.time.a}–${q.time.b}` : ''}</span>`)} v=${learn} on=${setLearn}/></div>`}
    ${bad && html`<p class="sm rd" role="alert">Bei einem Eintrag fehlen Beginn oder Ende.</p>`}<${Btn} k="g" onClick=${skip}>Diesen Abruf nicht übernehmen<//><//>`;
  };
  /* ---------- Dienstplan aktualisieren ---------- */
  /** Satz, den die Person im Chat nur noch absendet. Die Adresse zeigt Claude den richtigen Speicherbereich. */
  V.syncText = b => {
    const cal = b && b.cal ? ` „${b.cal}“` : '';
    return V.WEB
      ? `Lies meinen Handy-Kalender${cal} von heute an für ein halbes Jahr aus und gib mir die Dienste als Code für die VITALIS-Web-App. Hinein gehören Dienste, Urlaub, Lehrgänge und Dienstsport, keine privaten Termine und nichts, was nicht im Kalender steht. Antworte mit einem einzigen Codeblock in genau diesem Aufbau: {"vitalis":"dienstplan","cal":"Name des Kalenders","from":"2026-01-01","to":"2026-06-30","list":[{"x":"A1B2C3D4","t":"Titel wie im Kalender","d":"2026-01-05","a":"06:00","b":"14:00"},{"x":"B2C3D4E5","t":"Urlaub","d":"2026-02-02","e":"2026-02-06"}]}. x sind die ersten acht Zeichen hinter dem letzten Doppelpunkt der event_id, d ist der Tag, an dem der Termin beginnt, a und b sind Beginn und Ende in Ortszeit. Ganztägige Termine haben statt a und b nur e, den letzten Tag.`
      : `Aktualisiere den Dienstplan in meiner VITALIS-App aus meinem Handy-Kalender${cal}: ${V.CLAUDE_URL} (Anleitung in der Datei dienstplan.md)`;
  };
  /** Web-App: Antwort aus dem Chat lesen. Erwartet den Codeblock, Text davor und danach stört nicht. */
  V.takeRoster = text => {
    const s = String(text || ''),
      i = s.indexOf('{'),
      j = s.lastIndexOf('}');
    let v = null;
    try {
      v = JSON.parse(s.slice(i, j + 1).replace(/[\u201c\u201d\u201e]/g, '"'));
    } catch {
      /* unten gemeldet */
    }
    if (!v || !Array.isArray(v.list) || !D.valid(v.from) || !D.valid(v.to))
      throw new Error('Darin steckt kein Dienstplan-Code. Kopiere den ganzen Codeblock aus der Antwort von Claude.');
    const list = v.list
      .filter(q => q && D.valid(q.d) && (q.x || q.t))
      .slice(0, 500)
      .map(q => ({
        x: String(q.x || V.hash(q.t + q.d).toString(36))
          .replace(/[|\s]/g, '')
          .slice(0, 24),
        t: String(q.t || '').slice(0, 80),
        d: q.d,
        ...(isT(q.a) && isT(q.b) ? { a: q.a, b: q.b } : D.valid(q.e) ? { e: q.e } : {}),
      }));
    V.putInbox({ v: 1, at: Date.now(), cal: String(v.cal || 'Kalender').slice(0, 40), from: v.from, to: v.to, list });
  };
  V.syncUrl = b => 'https://claude.ai/new?q=' + encodeURIComponent(V.syncText(b));
  /* Handy oder Tablet: Nur dort kommt Claude an den Kalender */
  const phone = () => matchMedia('(pointer:coarse)').matches;
  /* Merkt sich, bei welchem Stand die Aktualisierung angestoßen wurde. Nach zwei Stunden wird nicht mehr darauf gewartet. */
  const known = (st, b) => (b && b.at) || st.settings.calIn || 0,
    ask = b => V.ls.set('ask', { t: Date.now(), at: known(V.st, b) }),
    asked = () => {
      const q = V.ls.get('ask');
      return q && Date.now() - q.t < 72e5 ? q : null;
    };
  /** Ein Satz zum Stand, für Schaltfläche und Liste */
  const stand = (st, b, R) => {
    if (st.mode === 'demo') return 'Demo mit erfundenem Dienstplan';
    if (R) return 'Zur Prüfung: ' + V.phoneText(R, st.types);
    const t = known(st, b),
      q = asked();
    if (q && q.at === t) return t ? `Noch nichts Neues, zuletzt gelesen ${F.when(t)}` : 'Noch kein Stand aus deinem Kalender';
    return t ? `Zuletzt gelesen ${F.when(t)}` : 'Noch nicht aus deinem Kalender gelesen';
  };
  const openSync = R => nav.sheet(R ? 'phoneCal' : 'dutySync'),
    useAgain = () => {
      const [, f] = useState(0);
      return () => f(n => n + 1);
    };
  /** Öffnet einen Claude-Chat mit fertigem Satz. Er wird zusätzlich kopiert, falls das Feld dort leer bleibt. */
  const SyncLink = ({ b, class: c, done, icon = 'refresh', children }) =>
    html`<a class=${V.cx('btn', c)} href=${V.syncUrl(b)} target="_blank" rel="noopener" onClick=${async () => {
      ask(b);
      done();
      let ok = true;
      try {
        await navigator.clipboard.writeText(V.syncText(b));
      } catch {
        ok = false;
      }
      V.toast(
        V.WEB && ok
          ? 'Der Satz ist kopiert. Öffnet sich nicht die Claude-App, öffne sie selbst und füg ihn dort ein.'
          : 'Im Chat nur noch auf Senden tippen.' + (ok ? ' Bleibt das Feld leer, füg den Satz ein, er ist kopiert.' : ''),
        { ms: 9000 },
      );
    }}>${icon && html`<${Icon} n=${icon} s="20" w="2"/>`}${children || 'Dienstplan aktualisieren'}</a>`;
  V.sheets.dutySync = ({ close }) => {
    const st = V.useSt(),
      b = V.useInbox(),
      sync = V.useSync(),
      R = V.phonePending(st),
      box = useRef(null),
      [cp, setCp] = useState(null),
      again = useAgain(),
      T = 'Dienstplan aktualisieren',
      ph = phone(),
      text = V.syncText(b);
    if (st.mode === 'demo')
      return html`<${Sheet} t=${T} close=${close} foot=${html`<${Btn} onClick=${close}>Weiter erkunden<//><${Btn} k="p" onClick=${() => {
        close();
        V.enterOwn();
      }}>${V.hasOwn() ? 'Zu meinem Profil' : 'Eigenes Profil'}<//>`}><p>Du bist in der Demo. Der Dienstplan von Mara Lindner ist erfunden, dein echter Kalender wird hier nicht eingemischt.</p><p class="mu">${b ? `Für dein eigenes Profil hat Claude deinen Kalender „${b.cal}“ zuletzt gelesen: ${F.when(b.at)}.` : 'Mit eigenem Profil holst du hier die Dienste aus deinem Handy-Kalender.'}</p><//>`;
    if (R)
      return html`<${Sheet} t=${T} close=${close} foot=${html`${ph && html`<${SyncLink} b=${b} done=${again} icon="">Neu auslesen<//>`}<${Btn} k="p" onClick=${() => {
        close();
        nav.sheet('phoneCal');
      }}>${ph ? 'Prüfen' : 'Prüfen und übernehmen'}<//>`}><${Empty} icon="calcheck" t="Zur Prüfung bereit" x=${`${V.phoneText(R, st.types)}. Gelesen ${F.when(b.at)} aus deinem Kalender „${b.cal}“.`}/><//>`;
    const copy = async () => {
      let ok = true;
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        if (!box.current) return setCp(false);
        const s = getSelection(),
          r = document.createRange();
        r.selectNodeContents(box.current);
        s.removeAllRanges();
        s.addRange(r);
        try {
          ok = document.execCommand('copy');
        } catch {
          ok = false;
        }
        if (ok) s.removeAllRanges();
      }
      setCp(ok);
      if (ok) ask(b);
    };
    const go = f => () => {
      close();
      f();
    };
    if (V.WEB)
      return html`<${Sheet} t=${T} close=${close}><p class="mu">Die Web-App kann deinen Kalender nicht selbst öffnen. Claude liest ihn auf deinem Handy aus und antwortet mit einem Code, den du hier einfügst.</p>
    <section class="card in col g12"><h3 class="h3">1. Claude fragen</h3><p class="sm mu">${ph ? 'Öffnet einen Claude-Chat mit fertigem Satz. Du tippst nur auf Senden.' : 'Schick diesen Satz in der Claude-App auf deinem Handy ab, denn nur dort kommt Claude an deinen Kalender.'}</p>${ph && html`<${SyncLink} b=${b} class=${'w' + (asked() ? '' : ' p')} done=${again} icon="ext">Chat öffnen<//>`}<${Btn} w=${!ph} sm=${ph} icon=${cp ? 'check' : 'copy'} onClick=${copy}>${cp ? 'Satz kopiert' : 'Satz kopieren'}<//>${cp === false && html`<p ref=${box} class="xs" style=${{ userSelect: 'text', WebkitUserSelect: 'text', overflowWrap: 'anywhere' }}>${text}</p>`}</section>
    <section class="card in col g12"><h3 class="h3">2. Antwort einfügen</h3><p class="sm mu">Kopiere den Codeblock aus der Antwort. Du prüfst jeden Dienst, bevor er gilt.</p><${ui.Paste} k=${!ph || asked() ? 'p' : ''} label="Antwort einfügen" hint="Oder Codeblock hier einfügen" go="Prüfen" on=${async x => {
      V.ls.del('ask');
      V.takeRoster(x);
      close();
      if (V.phonePending(V.st)) nav.sheet('phoneCal');
      else V.toast('Dienstplan ist aktuell');
    }}/></section><p class="sm mu">${stand(st, b, R)}${b ? `, Kalender „${b.cal}“` : ''}.</p>
    <section class="col g8"><h3 class="h3">Ohne Claude</h3><div class="card in ls"><${ui.Item} icon="edit" t="Dienste von Hand eintragen" chev onClick=${go(() => (V.last(nav.s.stack) || {}).v !== 'roster' && nav.push('roster'))}/><${ui.Item} icon="upload" t="Kalenderdatei importieren (ICS)" chev onClick=${go(() => nav.sheet('ics'))}/></div></section><//>`;
    return html`<${Sheet} t=${T} close=${close} foot=${ph ? html`<${SyncLink} b=${b} class="p" done=${again}/>` : html`<${Btn} k="p" icon=${cp ? 'check' : 'copy'} onClick=${copy}>${cp ? 'Satz kopiert' : 'Satz kopieren'}<//>`}><p class="mu">${ph ? 'Die Schaltfläche öffnet einen Claude-Chat mit fertigem Satz. Du tippst auf Senden, Claude liest deinen Handy-Kalender, und die Dienste liegen danach hier zur Prüfung bereit.' : 'Das geht nur in der Claude-App auf deinem Handy, denn nur dort kommt Claude an deinen Kalender. Öffne VITALIS dort oder schick diesen Satz von dort an Claude.'}</p>
    ${['local', 'memory', 'offline'].includes(sync.state) && html`<${Note} icon="cloudoff" t="or">VITALIS ist gerade nicht mit deinem Claude-Konto verbunden. Der neue Stand kommt hier erst an, wenn die Verbindung steht.<//>`}
    <div class="card in col g10"><div class="col g6"><span class="sm mu">Satz für den Chat</span><p ref=${box} style=${{ fontSize: 13, userSelect: 'text', WebkitUserSelect: 'text', overflowWrap: 'anywhere' }}>${text}</p></div>${ph && html`<${Btn} sm icon=${cp ? 'check' : 'copy'} onClick=${copy}>${cp ? 'Satz kopiert' : 'Satz kopieren'}<//>`}</div>
    ${cp === false && html`<p class="sm or" role="alert">Kopieren ging hier nicht. Der Satz ist markiert: Halte ihn gedrückt und wähle „Kopieren“.</p>`}
    <p class="sm mu">${stand(st, b, R)}${b ? `, Kalender „${b.cal}“` : ''}.</p>
    <section class="col g8"><h3 class="h3">Ohne Claude</h3><div class="card in ls"><${ui.Item} icon="edit" t="Dienste von Hand eintragen" chev onClick=${go(() => (V.last(nav.s.stack) || {}).v !== 'roster' && nav.push('roster'))}/><${ui.Item} icon="upload" t="Kalenderdatei importieren (ICS)" chev onClick=${go(() => nav.sheet('ics'))}/></div></section><//>`;
  };
  /** Schaltfläche im Trainingsplan. Darunter der Stand, der zu Einzelheiten und anderen Wegen führt. */
  V.SyncBtn = () => {
    const st = V.useSt(),
      b = V.useInbox(),
      R = V.phonePending(st),
      again = useAgain();
    return html`<div class="col g4">${st.mode !== 'demo' && !R && phone() && !V.WEB ? html`<${SyncLink} b=${b} class="w" done=${again}/>` : html`<${Btn} w icon="refresh" k=${R ? 'p' : ''} onClick=${() => openSync(R)}>Dienstplan aktualisieren<//>`}<button type="button" class="sm mu std" onClick=${() => nav.sheet('dutySync')}>${stand(st, b, R)}</button></div>`;
  };
  /** Nach „Dienstplan aktualisieren“ öffnet sich die Prüfung von selbst, sobald der neue Stand da ist. Ein laufendes Training stört sie nicht. */
  V.useSyncArrival = () => {
    const st = V.useSt(),
      n = V.useNav(),
      on = V.useBoot() === 'app',
      b = V.useInbox(),
      top = (V.last(n.sheets) || {}).v,
      free = on && st.mode === 'own' && st.onboarded && !n.onb && !n.coach && (!st.live || n.min) && (!top || top === 'dutySync');
    useEffect(() => {
      const q = V.ls.get('ask');
      if (!free || !b || !q || q.at === b.at) return;
      V.ls.del('ask');
      if (Date.now() - q.t > 72e5) return;
      nav.closeAll();
      V.toast(null);
      if (V.phonePending(st)) nav.sheet('phoneCal');
      else V.toast('Dienstplan ist aktuell');
    }, [free, b]);
  };

  /* ---------- Hinweise an anderen Stellen ---------- */
  V.PhoneCard = ({ done }) => {
    const st = V.useSt(),
      b = V.useInbox(),
      R = V.phonePending(st);
    if (!R) return null;
    return html`<section class="card lime col g16"><div class="row top g12"><${Icon} n="calcheck" s="26"/><div class="f1 col g4"><h2 class="h2">Dein Dienstplan liegt bereit</h2><p class="mu md">${V.phoneText(R, st.types)}. Gelesen ${F.when(b.at)} aus deinem Kalender „${b.cal}“.</p></div></div><${Btn} k="k" onClick=${() => nav.sheet('phoneCal', { done })}>Prüfen und übernehmen<//></section>`;
  };
  V.PhoneItem = () => {
    const st = V.useSt(),
      b = V.useInbox(),
      R = V.phonePending(st);
    return html`<${ui.Item} icon="refresh" t="Dienstplan aktualisieren" s=${stand(st, b, R)} chev onClick=${() => openSync(R)}/>`;
  };
})();
