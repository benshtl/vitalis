/* VITALIS – Daten importieren: Garmin, Strava und Apple Health als Datei.
   Keiner dieser Dienste gibt einer App ohne eigenen Server direkten Zugriff, aber jeder gibt seine Daten als Datei heraus. Gelesen wird auf dem Gerät,
   hochgeladen wird nichts. Übernommen wird erst nach der Vorschau, und der ganze Schritt lässt sich rückgängig machen. */
(() => {
  const { useState, useEffect, useRef, useMemo } = React,
    { html, ui, F, D, U, nav } = V,
    { Icon, Btn, Item, Head, Sheet, Page, Ticks, Note, Empty } = ui;

  /** Herkunft übernommener Einträge: [kurz, im Satz] */
  V.SRC = {
    strava: ['Strava', 'aus Strava'],
    garmin: ['Garmin', 'aus Garmin'],
    apple: ['Health', 'aus Apple Health'],
    datei: ['Datei', 'aus einer Datei'],
  };
  const taken = x => !!V.SRC[x.src],
    count = (n, a, b) => `${F.n(n)} ${n === 1 ? a : b}`,
    join = L => (L.length > 1 ? L.slice(0, -1).join(', ') + ' und ' + V.last(L) : L[0] || '');

  /* ---------- Übernehmen ---------- */
  const VAL = ['sleep', 'quality', 'hrv', 'rhr', 'resp', 'deep', 'rem', 'awake'];
  /** Tageswerte ergänzen. Selbst Eingetragenes bleibt immer stehen. null heißt: nichts Neues */
  V.mergeDay = (o, x) => {
    if (!o) return { ...x };
    const over = taken(o) && !(o.src === 'garmin' && x.src === 'apple'),
      r = { ...o };
    let n = 0;
    for (const k of VAL) {
      if (x[k] == null || r[k] === x[k] || (r[k] != null && !over)) continue;
      /* Schlafphasen nur, wenn sie zur eingetragenen Schlafdauer passen */
      if (/deep|rem|awake/.test(k) && !over && o.sleep != null && x.sleep != null && Math.abs(o.sleep - x.sleep) > 0.5) continue;
      r[k] = x[k];
      n++;
    }
    return n ? (over ? { ...r, src: x.src } : r) : null;
  };
  /** Trainings, Tageswerte und Gewicht in einem Schritt übernehmen. false: Der Speicher des Geräts reicht nicht, es wurde nichts geändert. */
  V.act.importData = ({ logs = [], days = {}, body = [], pref, label, toast }) => {
    const kg = V.weightAt(V.st),
      done = V.mut(
        ['log', 'plan', 'rec', 'body', 'settings'],
        n => {
          for (const c of logs) {
            const q = c.sid && n.plan.sessions.find(s => s.id === c.sid && s.status !== 'done'),
              g = {
                id: V.uid('l'),
                sessionId: q ? q.id : null,
                date: c.date,
                start: c.start,
                sport: c.sport,
                arch: q ? q.arch : c.arch,
                title: q ? q.title : c.title,
                dur: c.dur,
                rpe: c.rpe,
                load: V.loadOf(c.dur, c.rpe),
                kcal: c.kcal ?? V.kcalOf(c.sport, c.dur, c.rpe, kg, { km: c.dist, watts: c.watts }),
                src: c.src || 'strava',
                ext: c.ext,
              };
            for (const k of ['dist', 'hr', 'watts', 'elev', 'est']) if (c[k] != null) g[k] = c[k];
            n.log.push(g);
            if (q) {
              q.status = 'done';
              q.logId = g.id;
            }
          }
          n.log.sort(V.by(x => x.date + (x.start || '')));
          for (const [d, x] of Object.entries(days)) {
            const r = V.mergeDay(n.rec[d], x);
            if (r) n.rec[d] = r;
          }
          const have = new Set(n.body.filter(b => b.w).map(b => b.date));
          for (const b of body) if (!have.has(b.date)) n.body.push({ id: V.uid('b'), ...b });
          n.body.sort(V.by(b => b.date));
          if (pref) pref(n.settings);
        },
        { label, toast },
      );
    if (done && V.WEB && !V.saveLocal()) {
      V.undo();
      V.toast(null);
      V.saveLocal();
      return false;
    }
    return done;
  };

  /* ---------- Dateien auswählen ---------- */
  const fine = matchMedia('(pointer:fine)').matches,
    android = /Android/i.test(navigator.userAgent);
  /* Ohne Vorauswahl nach Endungen: Das iPhone kennt .fit und .gpx nicht und würde solche Dateien sonst sperren */
  const Pick = ({ on, k = 'p', icon = 'upload', dir, sm, children }) =>
    html`<label class=${V.cx('btn', k, sm ? 'sm' : 'w')}><${Icon} n=${icon} s=${sm ? 18 : 20} w="2"/>${children}<input type="file" multiple class="sr" ...${dir ? { webkitdirectory: '' } : {}} onChange=${e => {
      const L = [...e.target.files];
      e.target.value = '';
      if (L.length) on(L);
    }}/></label>`;
  /* Hereingezogene Dateien und Ordner */
  const dropped = async dt => {
    const L = [...dt.files],
      E = [...(dt.items || [])].map(i => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean),
      out = [];
    if (!E.some(e => e.isDirectory)) return L;
    const walk = async (e, path) => {
      if (e.isFile) {
        const file = await new Promise((r, j) => e.file(r, j));
        out.push({ name: file.name, webkitRelativePath: path + file.name, size: file.size, file });
        return;
      }
      const rd = e.createReader();
      for (;;) {
        const X = await new Promise((r, j) => rd.readEntries(r, j));
        if (!X.length) return;
        for (const x of X) await walk(x, path + e.name + '/');
      }
    };
    for (const e of E) await walk(e, '');
    return out;
  };
  const take = (files, p = {}) => nav.sheet('importRead', { ...p, files });

  /* ---------- Lesen, Vorschau, Ergebnis ---------- */
  const WHY = {
    zip: 'Das Archiv ist unvollständig. Lade es noch einmal herunter, am besten im WLAN.',
    lock: 'Das Archiv ist mit einem Passwort geschützt.',
    old: 'Dieser Browser kann Archive nicht entpacken. Aktualisiere dein Gerät oder nimm einen aktuellen Browser.',
    empty: 'Die Datei ist leer.',
    broken: 'Die Datei ist beschädigt oder unvollständig.',
    noact: 'Darin steckt kein aufgezeichnetes Training.',
    nodata: 'In diesem Garmin-Export stecken weder Trainings noch Schlafdaten.',
    vitalis: 'Das ist eine Sicherung aus VITALIS. Spiel sie im Profil unter „Sicherung einspielen“ ein.',
    code: 'Das ist ein Sicherungscode aus VITALIS. Füg ihn im Profil unter „Sicherungscode“ ein.',
    unknown: 'Damit kann VITALIS nichts anfangen.',
  };
  const NAME = {
    garmin: 'Garmin-Export',
    garminlist: 'Garmin-Liste',
    strava: 'Strava-Archiv',
    apple: 'Apple Health',
    fit: 'Datei einer Sportuhr',
    track: 'aufgezeichnete Strecke',
  };
  const RANGE = [
    [13, '3 Mon.'],
    [52, '1 Jahr'],
    [156, '3 Jahre'],
    [0, 'Alles'],
  ];
  const Errors = ({ L }) =>
    html`<div class="col g8">${L.slice(0, 4).map((e, i) => html`<${Note} key=${i} icon="alert" t="or"><span class="md" style=${{ overflowWrap: 'anywhere' }}>${e.name}</span><br/>${WHY[e.code] || WHY.broken}<//>`)}${L.length > 4 && html`<p class="sm mu">Und ${L.length - 4} weitere Dateien.</p>`}</div>`;
  const Part = ({ icon, t, s, v, set }) =>
    html`<div class="it" style=${{ cursor: 'pointer' }} onClick=${() => set(!v)}><span class="ic"><${Icon} n=${icon} s="21"/></span><span class="f1 col g2"><span class="md">${t}</span><span class="sm mu">${s}</span></span><${ui.Check} v=${v} on=${set} label=${t + ' übernehmen'}/></div>`;
  const Month = ({ m, X, on, tog, open }) => {
    const [o, setO] = useState(open),
      f = X.filter(c => c.state === 'new'),
      n = X.filter(on).length,
      all = f.length > 0 && f.every(on),
      name = `${V.MONTHS[+m.slice(5) - 1]} ${m.slice(0, 4)}`;
    return html`<section class="col"><div class="row g10" style=${{ minHeight: 52 }}><button type="button" class="row g8 f1" style=${{ minHeight: 48 }} aria-expanded=${o} onClick=${() => setO(!o)}><${Icon} n=${o ? 'up' : 'down'} s="18" c="mu2"/><span class="f1 col"><span class="md">${name}</span><span class="sm mu">${n} von ${X.length} ausgewählt</span></span></button>${f.length > 0 && html`<${ui.Check} v=${all} on=${() => tog(f.filter(c => on(c) === all))} label=${`Alle neuen Trainings im ${name}`}/>`}</div>${o && html`<div class="ls" style=${{ borderTop: '1px solid var(--line)' }}>${X.map(c => html`<${V.CandRow} key=${c.ext} c=${c} on=${on(c)} set=${() => tog([c])}/>`)}</div>`}</section>`;
  };
  V.sheets.importRead = ({ p, close }) => {
    const st = V.useSt(),
      [ph, setPh] = useState('read'),
      [pr, setPr] = useState({ p: 0, n: 0, d: 0 }),
      [R, setR] = useState(null),
      [C, setC] = useState([]),
      [w, setW] = useState(52),
      [off, setOff] = useState([]),
      [flip, setFlip] = useState(() => new Set()),
      [one, setOne] = useState(false),
      [res, setRes] = useState(null),
      ctl = useRef(null);
    useEffect(() => {
      const c = (ctl.current = new AbortController());
      let on = true;
      (async () => {
        try {
          const r = await V.readFiles(p.files, { signal: c.signal, on: x => on && setPr(q => ({ ...q, ...x })) });
          if (!on) return;
          const own = V.st.profile.perf.hrMax || (p.cur ? p.cur().hrMax : null),
            max = own || (r.hints.hrMax && !r.hints.hrMax.est ? r.hints.hrMax.v : V.perf(V.st.profile).hrMax),
            L = V.cands(
              V.st,
              r.acts.map(a => V.fileLog(a, max)),
            ),
            y = D.add(D.today(), -364);
          setR(r);
          setC(L);
          const any = L.length || Object.keys(r.days).length || r.body.length;
          /* Liegt alles weiter zurück, gleich alles zeigen */
          if (any && !L.some(q => q.date >= y) && !Object.keys(r.days).some(d => d >= y)) setW(0);
          setPh(any ? 'list' : 'none');
        } catch (e) {
          if (!on || (e && e.code === 'aborted')) return;
          setR({ er: [{ name: p.files.length === 1 ? p.files[0].name : 'Auswahl', code: (e && e.code) || 'broken' }] });
          setPh('none');
        }
      })();
      return () => {
        on = false;
        c.abort();
      };
    }, []);
    const from = w ? D.add(D.today(), -7 * w) : '',
      Q = useMemo(() => {
        if (ph !== 'list' && ph !== 'full') return null;
        const X = C.filter(c => c.date >= from),
          L = X.filter(c => c.state !== 'done'),
          G = Object.entries(R.days).filter(([d, x]) => d >= from && V.mergeDay(st.rec[d], x)),
          have = new Set(st.body.filter(b => b.w).map(b => b.date));
        return {
          L,
          G,
          B: R.body.filter(b => b.date >= from && !have.has(b.date)).sort(V.by(b => b.date)),
          old: X.length - L.length,
          plan: L.filter(c => c.state === 'new' && c.sid).length,
          like: L.filter(c => c.state === 'like').length,
        };
      }, [ph, w, C, st.rec, st.body]);
    const on = c => (c.state === 'new') !== flip.has(c.ext),
      tog = X => {
        const s = new Set(flip);
        for (const c of X) s.has(c.ext) ? s.delete(c.ext) : s.add(c.ext);
        setFlip(s);
      },
      use = k => !off.includes(k),
      set = k => v => setOff(v ? off.filter(x => x !== k) : [...off, k]);
    const sel = Q && use('log') ? Q.L.filter(on) : [],
      G = Q && use('rec') ? Q.G : [],
      B = Q && use('body') ? Q.B : [],
      has = k => Q.G.filter(([, x]) => x[k] != null).length,
      total = sel.length + G.length + B.length;
    const save = () => {
      const X = sel.slice(),
        ok = V.act.importData({
          logs: X,
          days: Object.fromEntries(G),
          body: B,
          pref: s => {
            s.files = { at: Date.now(), kinds: [...new Set([...((s.files || {}).kinds || []), ...R.kinds])] };
          },
          label: 'Import',
          toast: 'Import übernommen',
        });
      if (!ok) return setPh('full');
      const H = Object.entries(R.hints).map(([k, x]) => ({
        ...x,
        k,
        g: k === 'hrMax' ? null : k === 'ftp' ? 'bike' : 'run',
      }));
      setRes({
        logs: X.length,
        days: G.length,
        body: B.length,
        by: Object.entries(V.group(X, c => c.sport))
          .map(([k, v]) => [V.sport(k).name, v.length])
          .sort((a, b) => b[1] - a[1]),
        plan: X.filter(c => c.sid).length,
        est: X.filter(c => c.est).length,
        best: V.bests([...H, ...V.usual(C)]),
      });
      setPh('done');
    };
    const few = Q && Q.L.length <= 12,
      foot =
        ph === 'read'
          ? html`<${Btn} onClick=${close}>Abbrechen<//>`
          : ph === 'none'
            ? html`<${Btn} k="p" onClick=${close}>Schließen<//>`
            : ph === 'list' || ph === 'full'
              ? html`<${Btn} k="p" disabled=${!total} onClick=${save}>${total ? 'Übernehmen' : 'Nichts ausgewählt'}<//>`
              : res.best.length
                ? html`<${Btn} onClick=${() => {
                    close();
                    nav.sheet('best', { list: res.best, apply: p.apply, cur: p.cur });
                  }}>Leistungswerte<//><${Btn} k="p" onClick=${close}>Fertig<//>`
                : html`<${Btn} k="p" onClick=${close}>Fertig<//>`;
    return html`<${Sheet} t=${{ read: 'Wird gelesen', none: 'Nichts zum Übernehmen', done: 'Übernommen' }[ph] || 'Das steckt darin'} close=${close} wide foot=${foot} step=${ph}>
    ${ph === 'read' && html`<div class="col g12" style=${{ padding: '16px 0' }} role="status"><p class="md" style=${{ overflowWrap: 'anywhere' }}>${pr.name || 'Datei wird geöffnet'}</p><${Ticks} p=${(pr.p || 0) * 100} label="Fortschritt"/><p class="sm mu">${pr.n || pr.d ? join([pr.n && count(pr.n, 'Training', 'Trainings'), pr.d && count(pr.d, 'Tag', 'Tage')].filter(Boolean)) + ' gefunden' : 'Bei großen Dateien dauert das einen Moment.'}</p></div>`}
    ${ph === 'none' && (R.er.length ? html`<${Errors} L=${R.er}/>` : html`<p class="mu">In der Datei stehen keine Trainings, Nächte oder Gewichtswerte, die VITALIS lesen kann.</p>`)}
    ${ph === 'full' && html`<${Note} icon="alert" t="or">Dafür reicht der Speicher nicht, den dieser Browser freigibt. Es wurde nichts übernommen. Wähl einen kürzeren Zeitraum.<//>`}
    ${
      Q &&
      html`<p class="mu">${join([...R.kinds].map(k => NAME[k]))}${C.length ? `, ${count(C.length, 'Training', 'Trainings')}${C.length > 1 ? ` seit ${V.MONTHS[+V.last(C).date.slice(5, 7) - 1]} ${V.last(C).date.slice(0, 4)}` : ''}` : ''}</p>
      ${(C.length > 1 || Object.keys(R.days).length > 1) && html`<${ui.Seg} label="Zeitraum" v=${w} on=${setW} o=${RANGE}/>`}
      ${
        !Q.L.length && !Q.G.length && !Q.B.length
          ? html`<div class="card in"><${Empty} icon="ccheck" t="Alles schon da" x="In diesem Zeitraum enthält die Datei nichts, was in VITALIS noch fehlt."/></div>`
          : (!few || Q.G.length > 0 || Q.B.length > 0) &&
            html`<div class="card in ls">${
              !few &&
              html`<${Part} icon="train" t=${count(Q.L.filter(on).length, 'Training', 'Trainings')} s=${
                [
                  Q.plan > 0 &&
                    `${Q.plan} davon ${Q.plan === 1 ? 'stand' : 'standen'} im Plan und ${Q.plan === 1 ? 'gilt' : 'gelten'} dann als erledigt`,
                  Q.like > 0 && `${count(Q.like, 'ähnelt', 'ähneln')} eigenen Einträgen und ${Q.like === 1 ? 'ist' : 'sind'} nicht ausgewählt`,
                ]
                  .filter(Boolean)
                  .join('. ') || 'Mit Dauer, Strecke, Puls und Energie, soweit vorhanden'
              } v=${use('log')} set=${set('log')}/>`
            }${
              Q.G.length > 0 &&
              html`<${Part} icon="moon" t=${`Schlaf und Erholung an ${count(Q.G.length, 'Tag', 'Tagen')}`} s=${join([has('sleep') && count(has('sleep'), 'Nacht', 'Nächte'), has('hrv') && `HRV an ${count(has('hrv'), 'Tag', 'Tagen')}`, has('rhr') && `Ruhepuls an ${count(has('rhr'), 'Tag', 'Tagen')}`].filter(Boolean))} v=${use('rec')} set=${set('rec')}/>`
            }${
              Q.B.length > 0 &&
              html`<${Part} icon="scale" t=${count(Q.B.length, 'Gewichtswert', 'Gewichtswerte')} s=${`Zuletzt ${U.kg(V.last(Q.B).w)} am ${F.date(V.last(Q.B).date)}`} v=${use('body')} set=${set('body')}/>`
            }</div>`
      }
      ${Q.old > 0 && html`<${Note} icon="copy">${count(Q.old, 'Training steht', 'Trainings stehen')} schon im Verlauf und ${Q.old === 1 ? 'bleibt' : 'bleiben'}, wie ${Q.old === 1 ? 'es ist' : 'sie sind'}.<//>`}
      ${Object.keys(R.days).some(d => d >= from && st.rec[d] && !taken(st.rec[d])) && html`<${Note} icon="clip">Was du im Check-in selbst eingetragen hast, bleibt. Ergänzt wird nur, was dort fehlt.<//>`}
      ${R.odd + R.bad > 0 && html`<${Note}>${count(R.odd + R.bad, 'Eintrag war', 'Einträge waren')} nicht lesbar und ${R.odd + R.bad === 1 ? 'fehlt' : 'fehlen'} hier.<//>`}
      ${R.er.length > 0 && html`<${Errors} L=${R.er}/>`}
      ${
        use('log') &&
        Q.L.length > 0 &&
        (few || one
          ? html`<section class="col g8"><h3 class="h3">${few ? (Q.L.length === 1 ? 'Ein neues Training' : `${Q.L.length} neue Trainings`) : 'Einzeln auswählen'}</h3>${few ? html`<div class="card in ls">${Q.L.map(c => html`<${V.CandRow} key=${c.ext} c=${c} on=${on(c)} set=${() => tog([c])}/>`)}</div>` : html`<div class="card in ls">${Object.entries(V.group(Q.L, c => c.date.slice(0, 7))).map(([m, X], i) => html`<${Month} key=${m} m=${m} X=${X} on=${on} tog=${tog} open=${i === 0}/>`)}</div>`}</section>`
          : html`<${Btn} w icon="listcheck" onClick=${() => setOne(true)}>Trainings einzeln auswählen<//>`)
      }`
    }
    ${
      ph === 'done' &&
      html`<div class="card lime col g8"><p class="h2">${
        res.logs
          ? count(res.logs, 'Training', 'Trainings')
          : res.days
            ? count(res.days, 'Tag', 'Tage')
            : count(res.body, 'Gewichtswert', 'Gewichtswerte')
      } übernommen</p><p class="mu md">${[
        res.logs > 0 && res.by.map(x => `${x[1]}${V.NB}×${V.NB}${x[0]}`).join(', '),
        res.logs > 0 && res.days > 0 && `Schlaf und Erholung an ${count(res.days, 'Tag', 'Tagen')}`,
        (res.logs || res.days) > 0 && res.body > 0 && count(res.body, 'Gewichtswert', 'Gewichtswerte'),
      ]
        .filter(Boolean)
        .join(
          '. ',
        )}</p></div><div class="ls">${res.logs > 0 && html`<${Item} icon="chart" t="Belastung, Rekorde und Statistik sind aktualisiert"/>`}${res.days > 0 && V.base(st, 'rhr', D.today()) && html`<${Item} icon="hbeat" t="Deine Normalbereiche stehen" s="Readiness vergleicht Ruhepuls und HRV jetzt mit deinen letzten vier Wochen."/>`}${res.plan > 0 && html`<${Item} icon="calcheck" t=${`${res.plan} geplante ${res.plan === 1 ? 'Einheit ist' : 'Einheiten sind'} jetzt erledigt`}/>`}${res.est > 0 && html`<${Item} icon="info" t=${`Anstrengung bei ${count(res.est, 'Training', 'Trainings')} geschätzt`} s="Aus Puls oder Relative Effort, sonst als Richtwert der Sportart. Du kannst sie in jedem Training ändern."/>`}${
        st.onboarded &&
        res.logs > 0 &&
        st.plan.baseHours == null &&
        st.plan.sessions.some(s => s.src === 'auto' && s.status === 'planned') &&
        html`<${Item} icon="wand" t="Trainingsplan neu berechnen" s="Der Einstieg richtet sich dann nach deinem bisherigen Umfang" chev onClick=${() => {
          close();
          nav.sheet('genPlan');
        }}/>`
      }</div>`
    }<//>`;
  };

  /* ---------- Anleitungen ---------- */
  const GUIDE = [
    {
      icon: 'cloud',
      t: 'Garmin: alles auf einmal',
      s: 'Trainings, Schlaf, HRV, Ruhepuls und Gewicht. Kommt per E-Mail, meist nach ein bis zwei Tagen.',
      a: [
        'Öffne die Garmin-Seite und melde dich an.',
        'Wähl „Daten exportieren“, dann „Datenexport anfordern“.',
        'Lade das ZIP-Archiv über den Link in der E-Mail herunter. Es kann mehrere Gigabyte groß sein.',
        'Wähl das Archiv hier aus. Entpacken musst du es nicht.',
      ],
      l: ['Garmin-Seite öffnen', 'https://www.garmin.com/account/datamanagement/'],
    },
    {
      icon: 'train',
      t: 'Garmin: nur Trainings, sofort',
      s: 'Eine Liste aus dem Browser, ohne Schlaf und HRV.',
      a: [
        'Öffne Garmin Connect im Browser. In der App gibt es diesen Export nicht.',
        'Geh auf „Aktivitäten“ und „Alle Aktivitäten“. Scroll so weit nach unten, wie die Liste zurückreichen soll.',
        'Tippe oben rechts auf „CSV exportieren“ und wähl die Datei hier aus.',
      ],
      l: ['Garmin Connect öffnen', 'https://connect.garmin.com/app/activities'],
    },
    {
      icon: 'activity',
      t: 'Strava: alle Trainings',
      s: 'Als Archiv per E-Mail, meist nach ein paar Stunden.',
      a: [
        'Öffne Strava im Browser, dann „Einstellungen“ und „Mein Konto“.',
        'Starte unter „Konto herunterladen“ und wähl auf der nächsten Seite „Download anfordern“. „Konto löschen“ lässt du unberührt.',
        'Lade das ZIP-Archiv aus der E-Mail herunter und wähl es hier aus.',
      ],
      l: ['Strava-Konto öffnen', 'https://www.strava.com/account'],
    },
    !android && {
      icon: 'heart',
      t: 'Apple Health: sofort am iPhone',
      s: 'Trainings, Schlaf, Ruhepuls und Gewicht, ohne HRV. Ab dem Tag, an dem Garmin Connect mit Health verbunden wurde.',
      a: [
        'Falls noch nicht geschehen: In Garmin Connect unter „Mehr“, „Einstellungen“, „Verbundene Apps“ Apple Health einschalten.',
        'Öffne die App „Health“, tippe oben rechts auf dein Bild und ganz unten auf „Alle Gesundheitsdaten exportieren“.',
        'Sichere das Archiv in „Dateien“ und wähl es hier aus.',
      ],
    },
  ].filter(Boolean);
  const Guide = ({ g, open }) => {
    const [o, setO] = useState(open);
    return html`<section class="card col g16"><button type="button" class="row g12" aria-expanded=${o} onClick=${() => setO(!o)}><span class="ic"><${Icon} n=${g.icon} s="21"/></span><span class="f1 col g2"><span class="h3">${g.t}</span><span class="sm mu">${g.s}</span></span><${Icon} n=${o ? 'up' : 'down'} s="20" c="mu2"/></button>${
      o &&
      html`<ol class="col g10">${g.a.map((x, i) => html`<li key=${i} class="row top g10"><span class="md li tn fn" style=${{ width: 16 }}>${i + 1}</span><span class="f1">${x}</span></li>`)}</ol>${g.l && html`<a class="btn w" href=${g.l[1]} target="_blank" rel="noopener noreferrer"><${Icon} n="ext" s="19" w="2"/>${g.l[0]}</a>`}`
    }</section>`;
  };

  /* ---------- Seite ---------- */
  V.importText = st => {
    const v = st.settings.files;
    return st.mode === 'demo' ? 'Nur im eigenen Profil' : v ? `Zuletzt ${F.when(v.at)}` : 'Garmin, Strava und Apple Health als Datei';
  };
  V.views.import = ({ p }) => {
    const st = V.useSt(),
      sv = V.useStrava(),
      [over, setOver] = useState(false),
      v = st.settings.files,
      L = st.log.filter(taken),
      N = Object.values(st.rec).filter(taken),
      B = st.body.filter(taken),
      demo = st.mode === 'demo',
      sum = join(
        [
          L.length && count(L.length, 'Training', 'Trainings'),
          N.length && count(N.length, 'Tag', 'Tage') + ' mit Erholungswerten',
          B.length && count(B.length, 'Gewichtswert', 'Gewichtswerte'),
        ].filter(Boolean),
      );
    const drop = demo
      ? {}
      : {
          onDragOver: e => {
            e.preventDefault();
            if (!over) setOver(true);
          },
          onDragLeave: e => {
            if (!e.currentTarget.contains(e.relatedTarget)) setOver(false);
          },
          onDrop: async e => {
            e.preventDefault();
            setOver(false);
            const F = await dropped(e.dataTransfer);
            if (F.length) take(F, p);
          },
        };
    return html`<${Page} t="Daten importieren" narrow><section class="card col g16" ...${drop} style=${over ? { boxShadow: 'inset 0 0 0 2.4px var(--li)' } : null}><div class="col g6"><h2 class="h2">Deine Trainings und Nächte mitbringen</h2><p class="mu">Garmin, Strava und Apple Health geben dir deine Daten als Datei. VITALIS liest sie auf diesem Gerät und lädt nichts hoch.</p></div>${
      demo
        ? html`<${Note}>Im Demo-Profil ist der Import ausgeschaltet, damit sich echte und erfundene Daten nicht mischen.<//><${Btn} k="p" onClick=${() => V.enterOwn()}>${V.hasOwn() ? 'Zu meinem Profil wechseln' : 'Eigenes Profil einrichten'}<//>`
        : html`<div class="col g8"><${Pick} on=${F => take(F, p)}>Dateien auswählen<//>${fine && html`<${Pick} dir k="" icon="layers" on=${F => take(F, p)}>Entpackten Ordner auswählen<//>`}</div><p class="sm mu">${fine ? 'Du kannst Dateien auch hierher ziehen. ' : ''}ZIP, CSV, FIT, GPX oder TCX, auch mehrere auf einmal. Vor dem Übernehmen siehst du alles.</p>`
    }${!demo && sum && html`<hr class="hr"/><p class="sm mu">${v ? `Zuletzt importiert ${F.when(v.at)}. ` : ''}Übernommen sind ${sum}.</p>`}</section>
    <section class="col g12"><${Head} t="So kommst du an die Dateien"/><p class="sm mu">Am vollständigsten ist der Export von Garmin. Fang ruhig mit einer schnellen Datei an und importiere den Rest später, Doppeltes erkennt VITALIS.</p>${GUIDE.map((g, i) => html`<${Guide} key=${g.t} g=${g} open=${i === 0}/>`)}</section>
    <section class="col g12"><${Head} t="Gut zu wissen"/><div class="card ls">${!V.WEB && sv.on && !demo && html`<${Item} icon="download" t="Strava direkt abrufen" s="Über den Strava-Connector deines Claude-Kontos, ohne Datei" chev onClick=${() => nav.push('strava')}/>`}<${Item} icon="refresh" t="Kein automatischer Abgleich" s="Garmin und Strava geben einer App ohne eigenen Server keinen direkten Zugriff. Hol dir ab und zu eine neue Datei, übernommen wird nur, was fehlt."/><${Item} icon="copy" t="Doppeltes wird zusammengelegt" s="Dasselbe Training aus Garmin und Strava zählt einmal. Was du selbst eingetragen hast, bleibt."/><${Item} icon="lock" t="Strecken und Kontodaten bleiben draußen" s="Gelesen werden nur Trainings, Nächte, HRV, Ruhepuls, Gewicht und Leistungswerte."/>${V.WEB && html`<${Item} icon="device" t="Datei auf dem Computer?" s="Importiere sie dort und nimm deinen Stand mit dem Sicherungscode aus dem Profil mit aufs Handy."/>`}</div></section>
    ${
      !demo &&
      sum &&
      html`<section class="card ls"><${Item} icon="trash" t="Übernommene Daten entfernen" s="Selbst Eingetragenes bleibt" chev onClick=${async () => {
        if (
          await V.confirm({
            title: 'Übernommene Daten entfernen?',
            text: `${sum} verschwinden aus VITALIS, auch direkt aus Strava Abgerufenes. Bei Garmin, Strava und Apple Health bleibt alles erhalten.`,
            ok: 'Entfernen',
            danger: true,
          })
        )
          V.mut(
            ['log', 'plan', 'rec', 'body'],
            n => {
              const ids = new Set(n.log.filter(taken).map(l => l.id));
              n.log = n.log.filter(l => !ids.has(l.id));
              for (const q of n.plan.sessions)
                if (ids.has(q.logId)) {
                  q.status = 'planned';
                  delete q.logId;
                }
              for (const d of Object.keys(n.rec)) if (taken(n.rec[d])) delete n.rec[d];
              n.body = n.body.filter(b => !taken(b));
            },
            { toast: 'Übernommene Daten entfernt' },
          );
      }}/></section>`
    }<//>`;
  };
  /** Karte in der Einrichtung */
  V.ImportCard = ({ apply, cur }) => {
    const st = V.useSt(),
      n = st.log.filter(taken).length,
      d = Object.values(st.rec).filter(taken).length;
    if (st.mode === 'demo') return null;
    return html`<section class="card col g12"><div class="row top g12"><span class="ic c-lime"><${Icon} n="upload"/></span><div class="f1 col g2"><h2 class="h3">Du nutzt Garmin oder Strava?</h2><p class="sm mu">${n || d ? `Übernommen sind ${join([n && count(n, 'Training', 'Trainings'), d && count(d, 'Tag', 'Tage') + ' mit Erholungswerten'].filter(Boolean))}.` : 'Bisherige Trainings, Schlaf und Leistungswerte lassen sich aus einer Datei übernehmen. Das geht auch später, richte VITALIS ruhig erst fertig ein.'}</p></div></div><div class="row wrap g8"><${Pick} sm k="" on=${F => take(F, { apply, cur })}>Datei auswählen<//><${Btn} sm onClick=${() => nav.push('import', { apply, cur })}>So geht es<//></div></section>`;
  };
})();
