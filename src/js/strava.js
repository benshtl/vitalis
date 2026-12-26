/* VITALIS – Strava: echte Verbindung über den Strava-Connector, den die angemeldete Person in Claude eingerichtet hat.
   Es wird nur gelesen. Übernommen wird ausschließlich, was in der Vorschau ausgewählt und bestätigt wurde. */
(() => {
  const { useState, useEffect, useRef } = React,
    { html, ui, F, D, U, nav } = V,
    { Icon, Btn, Item, Head, Sheet, Page, Toggle, Ticks, Note, Empty } = ui;

  /* ---------- Verbindung ---------- */
  const subs = new Set(),
    S = { ready: false, ns: null, ver: 0, news: null, last: 0 },
    bump = () => {
      S.ver++;
      subs.forEach(f => f());
    },
    fail = code => Object.assign(new Error(code), { code }),
    parse = s => {
      try {
        return JSON.parse(s);
      } catch {
        return null;
      }
    };
  S.wait = (async () => {
    try {
      const c = window.claude;
      S.ns = c && c.use ? await c.use('mcp') : null;
    } catch {
      S.ns = null;
    }
    S.ready = true;
    bump();
  })();
  V.useStrava = () => {
    React.useSyncExternalStore(
      f => (subs.add(f), () => subs.delete(f)),
      () => S.ver,
    );
    return { ready: S.ready, on: !!S.ns, news: S.news };
  };
  /** Antwort eines Connectors lesen: fertiges Objekt oder JSON im ersten Textblock */
  const pay = r => {
    let p = r && (r.payload ?? r.structuredContent);
    if (typeof p === 'string') p = parse(p);
    if (p && typeof p === 'object') return p;
    for (const b of (r && r.content) || []) {
      const j = b && b.type === 'text' && parse(b.text);
      if (j && typeof j === 'object') return j;
    }
    throw fail('shape');
  };
  const call = async (tool, input, signal) => {
    if (!S.ns) throw fail('capability_disabled');
    const go = async () => pay(await S.ns.callTool('Strava', tool, input || {}, { cache: false, ...(signal ? { signal } : {}) }));
    try {
      return await go();
    } catch (e) {
      if (!e || !e.retryable || (signal && signal.aborted)) throw e;
      await new Promise(r => setTimeout(r, Math.min(e.retryAfterMs || 700 + Math.random() * 900, 20000)));
      return go();
    }
  };
  /** Jeder Fehler braucht eine andere Reaktion, deshalb kein Sammeltext */
  const why = e => {
    const c = (e && e.code) || '';
    if (c === 'server_not_connected')
      return [
        'Strava ist in deinem Claude-Konto noch nicht verbunden',
        'Füge Strava in den Claude-Einstellungen bei den Connectors hinzu und ruf die Daten danach erneut ab.',
      ];
    if (c === 'needs_reauth')
      return ['Die Anmeldung bei Strava ist abgelaufen', 'Verbinde Strava in den Claude-Einstellungen bei den Connectors neu.'];
    if (c === 'selection_required')
      return ['Es gibt mehrere Strava-Verbindungen', 'Wähle in der Abfrage von Claude aus, welche davon VITALIS nutzen soll.'];
    if (['approval_required', 'not_in_manifest', 'consent_required', 'cancelled'].includes(c))
      return [
        'Der Zugriff auf Strava wurde nicht erlaubt',
        'Ohne deine Zustimmung liest VITALIS nichts. Du kannst es jederzeit noch einmal versuchen.',
      ];
    if (
      ['not_granted', 'capability_disabled', 'capability_removed', 'held_export', 'blocked_by_policy', 'server_not_found', 'user_changed'].includes(c)
    )
      return ['Strava ist in dieser Ansicht nicht verfügbar', 'Öffne VITALIS auf claude.ai im Browser und versuch es dort noch einmal.'];
    if (c === 'response_too_large') return ['Die Antwort von Strava war zu groß', 'Wähle einen kürzeren Zeitraum.'];
    if (c === 'tool_error')
      return [
        'Strava hat die Anfrage abgelehnt',
        'Der Zugriff über Claude setzt ein aktives Strava-Abo voraus. Prüfe es und versuch es dann erneut.',
      ];
    if (c === 'shape' || c === 'transform_error' || c === 'bad_request')
      return ['Strava hat anders geantwortet als erwartet', 'Die Daten konnten nicht gelesen werden. Es wurde nichts übernommen.'];
    return ['Strava antwortet gerade nicht', 'Versuch es in ein paar Minuten noch einmal.'];
  };

  /* ---------- Umrechnen: gemeinsam mit den Dateien, siehe engine-file.js ---------- */
  const num = x => (typeof x === 'number' && isFinite(x) && x > 0 ? x : null);
  /** Strava-Aktivität → Eintrag für den Trainingsverlauf */
  const toLog = a => {
    const s = (a && a.summary) || {},
      m = /^(\d{4}-\d\d-\d\d)T(\d\d:\d\d)/.exec((a && a.start_local) || '');
    if (!a || !a.id || !m) return null;
    return V.fileLog({
      src: 'strava',
      ext: 'strava:' + String(a.id).replace(/\D/g, ''),
      date: m[1],
      start: m[2],
      kind: a.sport_type,
      title: a.name,
      sec: num(s.moving_time) || num(s.elapsed_time),
      dist: s.distance,
      elev: s.elevation_gain,
      kcal: s.total_calories,
      re: s.relative_effort,
    });
  };
  V.stravaCands = (st, acts) => V.cands(st, (acts || []).map(toLog));
  const fetchList = async (from, on, signal, max = 6) => {
    let L = [],
      cur = null;
    for (let i = 0; i < max; i++) {
      const r = await call(
        'list_activities',
        { first: 100, ...(from ? { range_start: from + 'T00:00:00' } : {}), ...(cur ? { after: cur } : {}) },
        signal,
      );
      if (!Array.isArray(r.activities)) throw fail('shape');
      L = L.concat(r.activities);
      if (on) on(L.length);
      if (!r.has_next_page || !r.end_cursor) return { L, more: false };
      cur = r.end_cursor;
    }
    return { L, more: true };
  };
  /* Herzfrequenz, Radleistung und selbst angegebene Anstrengung stehen nur im Detail jeder Einheit */
  const HRMAX = 50,
    wantsHr = c => c.sport !== 'strength' && c.sport !== 'mobility';
  const fetchDetails = async (L, on, signal) => {
    const q = L.filter(wantsHr).slice(0, HRMAX);
    let i = 0,
      done = 0,
      bad = 0;
    const work = async () => {
      while (i < q.length && bad < 4 && !signal.aborted) {
        const c = q[i++];
        try {
          const r = await call('get_activity_performance', { activity_id: c.ext.slice(7) }, signal),
            hr = num(r.average_heartrate),
            pe = num(r.perceived_exertion);
          if (hr && hr >= 40 && hr <= 230) c.hr = Math.round(hr);
          if (c.sport === 'bike' && r.has_device_watts && num(r.average_watts)) c.watts = Math.round(r.average_watts);
          if (pe && pe >= 1 && pe <= 10) {
            c.rpe = Math.round(pe);
            c.est = undefined;
          } else if (c.est === 'std' && c.hr) {
            c.rpe = Math.max(c.sport === 'hiit' ? 6 : 1, V.rpeFromHr(c.hr, V.perf(V.st.profile).hrMax));
            c.est = 'hr';
          }
          on(++done, q.length);
        } catch {
          bad++;
        }
      }
    };
    await Promise.all([work(), work(), work()]);
    return { n: q.length, ok: done };
  };

  /* ---------- Übernehmen ---------- */
  V.act.importLogs = (L, seen) =>
    V.act.importData({
      logs: L,
      pref: s => {
        s.strava = { ...(s.strava || {}), at: Date.now(), ...(seen ? { seen } : {}) };
      },
      label: 'Strava-Import',
      toast: `${L.length} ${L.length === 1 ? 'Einheit' : 'Einheiten'} aus Strava übernommen`,
    });
  const setPref = x =>
    V.mut(
      ['settings'],
      n => {
        n.settings.strava = { ...(n.settings.strava || {}), ...x };
      },
      { undo: false },
    );

  /* ---------- Vorschau ---------- */
  const RANGE = [
    [1, '7 Tage'],
    [4, '4 Wo.'],
    [13, '3 Mon.'],
    [52, '1 Jahr'],
    [0, 'Alles'],
  ];
  const Fail = ({ e, again }) => {
    const [t, x] = why(e);
    return html`<${Empty} icon="cloudoff" t=${t} x=${x} a="Erneut versuchen" onA=${again}/>`;
  };
  const Wait = ({ t }) =>
    html`<div class="col ctr g12" style=${{ padding: '44px 14px' }} role="status"><span class="think"><i></i><i></i><i></i><i></i><i></i></span><p class="mu">${t}</p></div>`;
  V.sheets.stravaPick = ({ p, close }) => {
    const st = V.useSt(),
      [w, setW] = useState(p.weeks ?? ((st.settings.strava || {}).at ? 4 : 52)),
      [ph, setPh] = useState('load'),
      [er, setEr] = useState(null),
      [n, setN] = useState(0),
      [L, setL] = useState([]),
      [more, setMore] = useState(false),
      [flip, setFlip] = useState([]),
      [hr, setHr] = useState(true),
      [pg, setPg] = useState([0, 0]),
      [res, setRes] = useState(null),
      ctl = useRef(null),
      gone = useRef(false),
      seen = useRef(null);
    const load = async () => {
      if (ctl.current) ctl.current.abort();
      const c = (ctl.current = new AbortController());
      setPh('load');
      setN(0);
      setFlip([]);
      try {
        const r = await fetchList(w ? D.add(D.today(), -7 * w) : null, k => !c.signal.aborted && setN(k), c.signal);
        if (c.signal.aborted) return;
        const X = V.stravaCands(V.st, r.L);
        if (X[0]) seen.current = X[0].date + 'T' + X[0].start;
        setL(X);
        setMore(r.more);
        setPh('list');
        setPref({ at: Date.now(), ...(seen.current ? { seen: seen.current } : {}) });
        S.news = null;
        bump();
      } catch (e) {
        if (c.signal.aborted) return;
        setEr(e);
        setPh('err');
      }
    };
    useEffect(() => {
      load();
    }, [w]);
    useEffect(
      () => () => {
        gone.current = true;
        if (ctl.current) ctl.current.abort();
      },
      [],
    );
    const on = c => c.state !== 'done' && (c.state === 'new') !== flip.includes(c.ext),
      sel = L.filter(on),
      det = Math.min(HRMAX, sel.filter(wantsHr).length),
      tog = X => setFlip(X.reduce((a, c) => (a.includes(c.ext) ? a.filter(x => x !== c.ext) : [...a, c.ext]), flip));
    const save = async () => {
      const X = sel.map(c => ({ ...c }));
      let ok = 0;
      if (hr && det) {
        setPg([0, det]);
        setPh('save');
        const c = (ctl.current = new AbortController());
        ok = (await fetchDetails(X, (a, b) => setPg([a, b]), c.signal)).ok;
        if (gone.current) return; // geschlossen heißt abgebrochen: dann wird nichts gespeichert
      }
      V.act.importLogs(X, seen.current);
      const by = V.group(X, c => c.sport);
      setRes({
        n: X.length,
        plan: X.filter(c => c.sid).length,
        hr: ok,
        det: hr ? det : 0,
        est: X.filter(c => c.est).length,
        by: Object.entries(by)
          .map(([k, v]) => [V.sport(k).name, v.length])
          .sort((a, b) => b[1] - a[1]),
      });
      setPh('done');
    };
    const G = V.group(L, c => c.date.slice(0, 7)),
      fresh = L.filter(c => c.state === 'new').length,
      foot =
        ph === 'list' && L.some(c => c.state !== 'done')
          ? html`<${Btn} k="p" disabled=${!sel.length} onClick=${save}>${sel.length ? `${sel.length} ${sel.length === 1 ? 'Einheit' : 'Einheiten'} übernehmen` : 'Nichts ausgewählt'}<//>`
          : ph === 'save'
            ? html`<${Btn} onClick=${() => ctl.current.abort()}>Ohne restliche Herzfrequenz abschließen<//>`
            : ph === 'done'
              ? html`<${Btn} onClick=${() => {
                  close();
                  nav.sheet('stravaBest', p.apply ? { apply: p.apply, cur: p.cur } : {});
                }}>Bestzeiten abgleichen<//><${Btn} k="p" onClick=${close}>Fertig<//>`
              : null;
    return html`<${Sheet} t=${ph === 'done' ? 'Übernommen' : 'Aus Strava übernehmen'} close=${close} wide foot=${foot}>
    ${ph !== 'save' && ph !== 'done' && html`<${ui.Seg} label="Zeitraum" v=${w} on=${setW} o=${RANGE}/>`}
    ${ph === 'load' && html`<${Wait} t=${n ? `${n} Einheiten geladen` : 'Strava wird abgefragt'}/>`}
    ${ph === 'err' && html`<div class="card in"><${Fail} e=${er} again=${load}/></div>`}
    ${ph === 'save' && html`<div class="col g12" style=${{ padding: '20px 0' }} role="status"><p class="md">Herzfrequenz und Leistung werden geladen</p><${Ticks} p=${(pg[0] / Math.max(1, pg[1])) * 100} label="Fortschritt"/><p class="sm mu">${pg[0]} von ${pg[1]} Einheiten</p></div>`}
    ${
      ph === 'list' &&
      (!L.length
        ? html`<div class="card in"><${Empty} icon="history" t="Keine Einheiten in diesem Zeitraum" x="Wähle einen längeren Zeitraum oder prüfe, ob deine Uhr mit Strava verbunden ist."/></div>`
        : html`<p class="mu">${fresh ? `${fresh} neue ${fresh === 1 ? 'Einheit' : 'Einheiten'}. Was du abwählst, bleibt nur in Strava.` : 'Alles aus diesem Zeitraum ist schon erfasst.'}${more ? ' Geladen wurden die neuesten 600.' : ''}</p>
        ${Object.entries(G).map(([m, X]) => {
          const f = X.filter(c => c.state === 'new'),
            all = f.every(on);
          return html`<section key=${m} class="col g8"><div class="row sb g8"><h3 class="h3">${V.MONTHS[+m.slice(5) - 1]} ${m.slice(0, 4)}</h3>${f.length > 1 && html`<button type="button" class="sm md li" style=${{ minHeight: 36 }} onClick=${() => tog(f.filter(c => on(c) === all))}>${all ? 'Alle abwählen' : 'Alle auswählen'}</button>`}</div><div class="card in ls">${X.map(c => html`<${Cand} key=${c.ext} c=${c} on=${on(c)} set=${() => tog([c])}/>`)}</div></section>`;
        })}
        ${det > 0 && html`<div class="card in"><${Toggle} l="Herzfrequenz und Leistung mitladen" s=${`Für die neuesten ${det} Einheiten ohne Kraft und Mobility, dauert etwas länger`} v=${hr} on=${setHr}/></div>`}`)
    }
    ${
      ph === 'done' &&
      html`<div class="card lime col g8"><p class="h2">${res.n} ${res.n === 1 ? 'Einheit' : 'Einheiten'} im Verlauf</p><p class="mu md">${res.by.map(x => `${x[1]} × ${x[0]}`).join(', ')}</p></div><div class="ls">
      <${Item} icon="chart" t="Belastung, Rekorde und Statistik sind aktualisiert"/>${res.plan > 0 && html`<${Item} icon="calcheck" t=${`${res.plan} geplante ${res.plan === 1 ? 'Einheit ist' : 'Einheiten sind'} jetzt erledigt`}/>`}${res.det > 0 && html`<${Item} icon="hbeat" t=${`Herzfrequenz bei ${res.hr} von ${res.det} Einheiten geladen`} s=${res.hr < res.det ? 'Die übrigen sind ohne Herzfrequenz gespeichert.' : ''}/>`}${res.est > 0 && html`<${Item} icon="info" t=${`Anstrengung bei ${res.est} ${res.est === 1 ? 'Einheit' : 'Einheiten'} geschätzt`} s="Aus Relative Effort oder Puls, sonst als Richtwert der Sportart. Du kannst sie in jeder Einheit ändern."/>`}${
        st.onboarded &&
        st.plan.baseHours == null &&
        st.plan.sessions.some(s => s.src === 'auto' && s.status === 'planned') &&
        html`<${Item} icon="wand" t="Trainingsplan neu berechnen" s="Der Einstieg richtet sich dann nach deinem bisherigen Umfang" chev onClick=${() => {
          close();
          nav.sheet('genPlan');
        }}/>`
      }</div>`
    }<//>`;
  };
  const Cand = (V.CandRow = ({ c, on, set }) =>
    html`<div class="it" style=${{ alignItems: 'flex-start', cursor: c.state === 'done' ? 'default' : 'pointer', opacity: c.state === 'done' ? 0.62 : 1 }} onClick=${c.state === 'done' ? undefined : set}><span class=${V.cx('ic', ui.sportTone(c.sport))}><${Icon} n=${V.sport(c.sport).icon} s="21"/></span><span class="f1 col g2"><span class="md hy">${c.title}</span><span class="sm mu">${F.wdm(c.date)}, ${F.dur(c.dur)}${c.dist ? ', ' + (c.sport === 'swim' ? F.n(c.dist * 1000) + V.NB + 'm' : U.km(c.dist)) : ''}</span>${c.plan && html`<span class="sm li">Erledigt „${c.plan}“ im Plan</span>`}${c.like && html`<span class="sm or">Ähnlich schon eingetragen: „${c.like}“</span>`}${c.state === 'done' && html`<span class="sm mu2">Schon übernommen${c.has && c.has !== c.src && V.SRC[c.has] ? ' ' + V.SRC[c.has][1] : ''}</span>`}</span>${c.state !== 'done' && html`<${ui.Check} v=${on} on=${set} label=${`${c.title} vom ${F.dm(c.date)} übernehmen`}/>`}</div>`);

  /* ---------- Leistungswerte: Bestzeiten, FTP, Umfang ---------- */
  const LIM = {
    hrMax: [120, 225],
    pb5: [720, 4200],
    pb10: [1500, 9000],
    pbHM: [3400, 18000],
    pbM: [7100, 32000],
    ftp: [50, 550],
    km: [1, 250],
    pace: [150, 900],
    speed: [8, 60],
    dist: [100, 20000],
  };
  const NAME = {
    hrMax: 'Maximale Herzfrequenz',
    pb5: 'Bestzeit 5 km',
    pb10: 'Bestzeit 10 km',
    pbHM: 'Bestzeit Halbmarathon',
    pbM: 'Bestzeit Marathon',
    ftp: 'FTP',
  };
  /** Vorschläge für die Leistungsangaben im Profil: { g: Gruppe, k: Feld, t, v: Wert, s: Herkunft, est: geschätzt } */
  V.bests = L => L.filter(x => x.v != null && x.v >= LIM[x.k][0] && x.v <= LIM[x.k][1]).map(x => ({ ...x, t: x.t || NAME[x.k] }));
  const loadBest = async signal => {
    const e = await call(
        'get_athlete_best_efforts',
        { sports: ['Run'], best_effort_types: ['Fastest5k', 'Fastest10k', 'FastestHalfMarathon', 'FastestMarathon'] },
        signal,
      ),
      [z, l] = await Promise.all([
        call('get_athlete_zones', {}, signal).catch(() => null),
        fetchList(D.add(D.today(), -56), null, signal, 2).catch(() => null),
      ]),
      P = [];
    for (const [ty, k] of [
      ['Fastest5k', 'pb5'],
      ['Fastest10k', 'pb10'],
      ['FastestHalfMarathon', 'pbHM'],
      ['FastestMarathon', 'pbM'],
    ]) {
      const x = (e.efforts || []).filter(q => q.best_effort_type === ty && q.unit === 'seconds' && num(q.value)).sort(V.by(q => q.value))[0];
      if (x) P.push({ g: 'run', k, v: Math.round(x.value), s: D.valid(x.date) ? 'am ' + F.date(x.date) : '' });
    }
    if (z && num(z.ftp))
      P.push({
        g: 'bike',
        k: 'ftp',
        v: Math.round(z.ftp),
        s: z.ftp_is_estimated ? 'von Strava geschätzt' : 'in Strava hinterlegt',
        est: !!z.ftp_is_estimated,
      });
    return V.bests([...P, ...V.usual(l ? l.L.map(toLog) : [])]);
  };
  const show = (k, v) =>
    v == null
      ? null
      : k === 'ftp'
        ? `${v}${V.NB}W`
        : k === 'hrMax'
          ? `${v}${V.NB}bpm`
          : k === 'km'
            ? U.km(v, 0)
            : k === 'pace'
              ? U.pace(v)
              : k === 'speed'
                ? `${F.n(U.d(v), 1)}${V.NB}${U.dl}/h`
                : k === 'dist'
                  ? `${F.n(v)}${V.NB}m`
                  : v >= 3600
                    ? F.hsec(v)
                    : F.sec(v);
  /* p.list: fertige Vorschläge aus einem Import, sonst wird Strava abgefragt. p.apply und p.cur: Entwurf aus der Einrichtung */
  const Best = ({ p, close, t, load }) => {
    const [ph, setPh] = useState('load'),
      [er, setEr] = useState(null),
      [P, setP] = useState([]),
      [off, setOff] = useState([]),
      ctl = useRef(null),
      cur = (p.cur || (() => V.st.profile.perf))();
    const run = async () => {
      if (ctl.current) ctl.current.abort();
      const c = (ctl.current = new AbortController());
      setPh('load');
      try {
        const X = (await load(c.signal)).map(x => ({ ...x, old: (x.g ? cur[x.g] || {} : cur)[x.k] ?? null }));
        if (c.signal.aborted) return;
        setP(X);
        // Geschätztes und langsamere Bestzeiten nicht vorauswählen
        setOff(X.filter(x => (x.old != null || x.k === 'hrMax') && (x.est || (/^pb/.test(x.k) && x.old <= x.v))).map(x => x.k));
        setPh('list');
      } catch (e) {
        if (c.signal.aborted) return;
        setEr(e);
        setPh('err');
      }
    };
    useEffect(() => {
      run();
      return () => ctl.current && ctl.current.abort();
    }, []);
    const N = P.filter(x => x.old !== x.v),
      sel = N.filter(x => !off.includes(x.k));
    const save = () => {
      close();
      if (p.apply) return p.apply(sel);
      V.mut(
        ['profile'],
        n => {
          const q = n.profile.perf;
          for (const x of sel)
            if (x.g) q[x.g] = { ...(q[x.g] || {}), [x.k]: x.v };
            else q[x.k] = x.v;
          const f = sel.find(x => x.k === 'ftp');
          if (f) q.hist = [...(q.hist || []), { k: 'ftp', date: D.today(), v: f.v }];
        },
        { toast: `${sel.length} ${sel.length === 1 ? 'Wert' : 'Werte'} übernommen` },
      );
    };
    return html`<${Sheet} t=${t} close=${close} foot=${ph === 'list' && N.length > 0 && html`<${Btn} k="p" disabled=${!sel.length} onClick=${save}>${sel.length ? `${sel.length} ${sel.length === 1 ? 'Wert' : 'Werte'} übernehmen` : 'Nichts ausgewählt'}<//>`}>
    ${ph === 'load' && html`<${Wait} t="Strava wird abgefragt"/>`}${ph === 'err' && html`<div class="card in"><${Fail} e=${er} again=${run}/></div>`}
    ${
      ph === 'list' &&
      (!P.length
        ? html`<${Empty} icon="timer" t="Keine Werte gefunden" x="In Strava liegen noch keine Bestzeiten für 5 km, 10 km, Halbmarathon oder Marathon."/>`
        : !N.length
          ? html`<${Empty} icon="ccheck" t="Alles stimmt schon überein" x="Deine Leistungswerte im Profil passen zu den gefundenen."/>`
          : html`<p class="mu">Daraus berechnet VITALIS deine Zielbereiche und Prognosen.</p><div class="ls">${N.map(x => {
              const on = !off.includes(x.k),
                set = () => setOff(on ? [...off, x.k] : off.filter(k => k !== x.k));
              return html`<div key=${x.k} class="it" style=${{ cursor: 'pointer' }} onClick=${set}><span class="f1 col g2"><span class="md">${x.t}</span><span class="sm mu">${[x.s, x.old != null && `bisher ${show(x.k, x.old)}`].filter(Boolean).join(', ')}</span></span><span class="num n4 fn">${show(x.k, x.v)}</span><${ui.Check} v=${on} on=${set} label=${x.t + ' übernehmen'}/></div>`;
            })}</div>`)
    }<//>`;
  };
  V.sheets.stravaBest = ({ p, close }) => html`<${Best} p=${p} close=${close} t="Leistungswerte aus Strava" load=${loadBest}/>`;
  V.sheets.best = ({ p, close }) => html`<${Best} p=${p} close=${close} t="Leistungswerte" load=${async () => p.list}/>`;

  /* ---------- Seite im Profil ---------- */
  V.stravaText = (st, s) => {
    const v = st.settings.strava || {};
    return st.mode === 'demo'
      ? 'Nur im eigenen Profil'
      : !s.ready
        ? 'Verbindung wird geprüft'
        : !s.on
          ? 'In dieser Ansicht nicht verfügbar'
          : v.at
            ? `Zuletzt abgerufen ${F.when(v.at)}`
            : 'Trainings, Bestzeiten und FTP übernehmen';
  };
  V.views.strava = () => {
    const st = V.useSt(),
      s = V.useStrava(),
      v = st.settings.strava || {},
      own = st.log.filter(l => l.src === 'strava');
    if (V.WEB) return html`<${V.views.import} p=${{}}/>`; // ohne Claude geht es nur über Dateien
    return html`<${Page} t="Strava" narrow><section class="card col g12"><p>VITALIS liest Trainings, Herzfrequenz, Bestzeiten und Zonen über den Strava-Connector deines Claude-Kontos. Du wählst aus, was übernommen wird. An Strava wird nichts geschrieben.</p>${
      st.mode === 'demo'
        ? html`<${Note}>Im Demo-Profil ist der Abruf ausgeschaltet, damit sich echte und erfundene Daten nicht mischen.<//><${Btn} k="p" onClick=${() => V.enterOwn()}>${V.hasOwn() ? 'Zu meinem Profil wechseln' : 'Eigenes Profil einrichten'}<//>`
        : !s.ready
          ? html`<p class="sm mu" role="status">Die Verbindung wird geprüft.</p>`
          : !s.on
            ? html`<${Note} icon="cloudoff">${why({ code: 'capability_disabled' })[1]} Ohne Verbindung geht es mit einer Datei aus Strava.<//><${Btn} k="p" icon="upload" onClick=${() => nav.push('import')}>Datei importieren<//>`
            : html`<div class="col g8"><${Btn} k="p" icon="download" onClick=${() => nav.sheet('stravaPick')}>Trainings abrufen<//><${Btn} icon="timer" onClick=${() => nav.sheet('stravaBest')}>Bestzeiten und FTP abgleichen<//></div>${v.at && html`<p class="sm mu">Zuletzt abgerufen ${F.when(v.at)}${own.length ? `, ${own.length} ${own.length === 1 ? 'Einheit' : 'Einheiten'} im Verlauf` : ''}.</p>`}`
    }</section>
    ${
      st.mode !== 'demo' &&
      s.on &&
      html`<section class="card ls"><${Toggle} l="Beim Öffnen nach neuen Trainings schauen" s="Du bekommst einen Hinweis und entscheidest selbst" v=${!!v.auto} on=${x => {
        setPref({ auto: x, ...(x && !v.seen ? { seen: D.today() + 'T00:00' } : {}) });
        if (x) V.stravaCheck(true);
      }}/>${
        own.length > 0 &&
        html`<${Item} icon="trash" t="Übernommene Trainings entfernen" s="In Strava bleibt alles erhalten" chev onClick=${async () => {
          if (
            await V.confirm({
              title: `${own.length} ${own.length === 1 ? 'Training' : 'Trainings'} entfernen?`,
              text: 'Alle aus Strava übernommenen Einheiten verschwinden aus deinem Verlauf. Belastung, Rekorde und Statistik werden neu berechnet.',
              ok: 'Entfernen',
              danger: true,
            })
          )
            V.mut(
              ['log', 'plan'],
              n => {
                const ids = new Set(n.log.filter(l => l.src === 'strava').map(l => l.id));
                n.log = n.log.filter(l => !ids.has(l.id));
                for (const q of n.plan.sessions)
                  if (ids.has(q.logId)) {
                    q.status = 'planned';
                    delete q.logId;
                  }
              },
              { toast: 'Strava-Trainings entfernt' },
            );
        }}/>`
      }</section>`
    }
    <section class="col g12"><${Head} t="Gut zu wissen"/><div class="card ls"><${Item} icon="device" t="Garmin, COROS, Polar, Apple Watch" s="Trainings kommen mit, wenn deine Uhr sie an Strava überträgt."/><${Item} icon="moon" t="Schlaf, HRV und Ruhepuls" s="Diese Werte liefert Strava nicht. Du trägst sie im Morgen-Check-in ein oder importierst sie als Datei aus Garmin." chev onClick=${() => nav.push('import')}/><${Item} icon="pulse" t="Anstrengung" s="Fehlt deine Angabe in Strava, schätzt VITALIS sie aus Relative Effort oder Puls und kennzeichnet das."/></div></section><//>`;
  };
  /** Karte in der Einrichtung und an anderen Stellen */
  V.StravaCard = ({ apply, cur }) => {
    const s = V.useStrava(),
      st = V.useSt(),
      n = st.log.filter(l => l.src === 'strava').length;
    if (!s.on || st.mode === 'demo') return null;
    return html`<section class="card col g12"><div class="row g12"><span class="ic c-lime"><${Icon} n="download"/></span><div class="f1 col g2"><h2 class="h3">Du nutzt Strava?</h2><p class="sm mu">Bestzeiten, FTP und bisherige Trainings lassen sich übernehmen.${n ? ` ${n} ${n === 1 ? 'Training ist' : 'Trainings sind'} schon da.` : ''}</p></div></div><div class="row wrap g8"><${Btn} sm onClick=${() => nav.sheet('stravaBest', { apply, cur })}>Bestzeiten und FTP<//><${Btn} sm onClick=${() => nav.sheet('stravaPick', { apply, cur })}>Trainings<//></div></section>`;
  };

  /* ---------- Neue Trainings beim Öffnen ---------- */
  V.stravaCheck = async now => {
    const st = V.st,
      v = st.settings.strava;
    if (!S.ns || st.mode !== 'own' || !st.onboarded || !v || !v.auto || (!now && Date.now() - S.last < 18e5)) return;
    S.last = Date.now();
    try {
      const seen = v.seen || D.today() + 'T00:00',
        r = await fetchList(D.add(seen.slice(0, 10), -1), null, undefined, 1),
        N = V.stravaCands(V.st, r.L).filter(c => c.state === 'new' && c.date + 'T' + c.start > seen);
      S.news = N.length ? { n: N.length, t: N[0].title, d: N[0].date } : null;
      bump();
    } catch {
      /* Beim Öffnen still bleiben, beim Abruf von Hand erscheint der Grund */
    }
  };
  V.stravaNews = st => (st.mode === 'own' && st.settings.strava && st.settings.strava.auto ? S.news : null);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && V.boot === 'app') V.stravaCheck();
  });
  V.stravaLink = l => (/^strava:\d+$/.test(l.ext || '') ? 'https://www.strava.com/activities/' + l.ext.slice(7) : null);
})();
