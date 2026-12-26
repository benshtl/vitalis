/* VITALIS – Übertragen zwischen VITALIS in Claude und der eigenständigen Web-App.
   Beide speichern getrennt. Der Sicherungscode enthält das eigene Profil gepackt als Text. Beim Einfügen wird er Eintrag für
   Eintrag mit dem Bestand hier abgeglichen, gemessen am letzten gemeinsamen Stand. Übernommen wird erst nach der Vorschau. */
(() => {
  const { useState, useEffect, useRef } = React,
    { html, ui, F, D, nav, ls, canon } = V,
    { Icon, Btn, Item, Sheet, Note } = ui;

  /* ---------- Abgleich ---------- */
  const PARTS = ['profile', 'settings', 'types', 'events', 'cal', 'plan', 'log', 'food', 'lib', 'mealplan', 'shop', 'rec', 'body', 'ill'],
    isO = x => !!x && typeof x === 'object' && !Array.isArray(x),
    eq = (a, b) => canon(a) === canon(b),
    listed = (a, b) => Array.isArray(a) && Array.isArray(b) && [...a, ...b].every(x => isO(x) && x.id != null),
    index = L => Object.fromEntries((Array.isArray(L) ? L : []).map(x => [x.id, x])),
    parts = s => Object.fromEntries(PARTS.map(k => [k, s[k]]));
  /** a: hier, b: aus dem Code, o: letzter gemeinsamer Stand. Hat nur eine Seite etwas geändert, gilt sie. Haben es beide, gilt der Code. */
  const join = (a, b, o) => {
    if (eq(a, b)) return b;
    if (o !== undefined) {
      if (eq(a, o)) return b;
      if (eq(b, o)) return a;
    }
    if (listed(a, b)) return Object.values(both(index(a), index(b), index(o)));
    return isO(a) && isO(b) ? both(a, b, isO(o) ? o : {}) : b;
  };
  const both = (A, B, O) => {
    const r = {};
    for (const k of new Set([...Object.keys(B), ...Object.keys(A)])) {
      const a = A[k],
        b = B[k],
        o = O[k];
      if (a !== undefined && b !== undefined) r[k] = join(a, b, o);
      else {
        const x = a === undefined ? b : a;
        if (x !== undefined && (o === undefined || !eq(x, o))) r[k] = x; // sonst auf der anderen Seite gelöscht
      }
    }
    return r;
  };
  /* Kein gemeinsamer Stand, also zwei getrennt gepflegte Profile: Geplantes kommt aus dem Code, Erledigtes bleibt */
  const apart = (a, b) => {
    const S = index(b.plan.sessions),
      C = index(b.cal),
      duty = new Set(b.cal.filter(e => e.type === 'shift').map(e => e.date));
    if (b.plan.sessions.length) a.plan.sessions = a.plan.sessions.filter(s => s.status === 'done' || S[s.id]);
    b.plan.sessions = b.plan.sessions.map(s => (s.status === 'done' ? s : a.plan.sessions.find(x => x.id === s.id && x.status === 'done') || s));
    a.cal = a.cal.filter(e => C[e.id] || e.type !== 'shift' || !duty.has(e.date));
    a.events = a.events.filter(e => !b.events.some(x => x.id !== e.id && x.date === e.date && x.type === e.type));
    for (const d of Object.keys(a.mealplan)) if (b.mealplan[d]) delete a.mealplan[d];
  };
  /* Dasselbe Training oder Gewicht auf beiden Seiten eingetragen: Angaben zusammenlegen, die Kennung aus dem Code bleibt */
  const near = (x, y) =>
    x.date === y.date &&
    x.sport === y.sport &&
    Math.abs(x.dur - y.dur) <= Math.max(10, y.dur * 0.25) &&
    (!x.start || !y.start || Math.abs(V.hm(x.start) - V.hm(y.start)) <= 90);
  const pairs = (r, a, b) => {
    const as = {}; // bisherige Kennung → Kennung nach dem Zusammenlegen
    const only = (L, M) => {
        const m = index(M);
        return L.filter(x => !m[x.id]);
      },
      filled = x => Object.fromEntries(Object.entries(x).filter(e => e[1] != null)),
      lay = (L, x, y) => {
        const i = L.findIndex(q => q.id === y.id);
        if (i < 0 || !L.some(q => q.id === x.id)) return L;
        L[i] = { ...x, ...filled(y) };
        as[x.id] = y.id;
        return L.filter(q => q.id !== x.id);
      };
    const used = new Set();
    for (const y of only(b.log, a.log)) {
      const x = only(a.log, b.log).find(q => !used.has(q.id) && near(q, y));
      if (!x) continue;
      used.add(x.id);
      r.log = lay(r.log, x, y);
      for (const s of r.plan.sessions) if (s.logId === x.id) s.logId = y.id;
    }
    for (const y of only(b.body, a.body)) {
      const x = only(a.body, b.body).find(q => q.date === y.date);
      if (x) r.body = lay(r.body, x, y);
    }
    return as;
  };
  /** Zwei Bestände zusammenführen. O: letzter gemeinsamer Stand oder null. Liefert { r: Ergebnis, as: zusammengelegte Einträge, alte → neue Kennung } */
  V.mergeParts = (A, B, O) => {
    const a = V.clone(A),
      b = V.clone(B);
    if (!O) apart(a, b);
    const r = V.clone(both(a, b, O || {})),
      as = pairs(r, a, b),
      L = index(r.log);
    for (const s of r.plan.sessions)
      if (s.status === 'done' && s.logId && !L[s.logId]) {
        s.status = 'planned';
        delete s.logId;
      }
    const day = x => x.date + (x.start || '');
    r.plan.sessions.sort(V.by(day));
    r.log.sort(V.by(day));
    r.events.sort(V.by(day));
    r.body.sort(V.by(day));
    return { r, as };
  };

  /* ---------- Code ---------- */
  const HEAD = 'VITALIS1.',
    me = () => {
      if (!V.WEB) return 'claude';
      const d = ls.get('dev') || V.uid('w');
      ls.set('dev', d);
      return d;
    },
    peerOf = pid => {
      const p = ls.get('peer');
      return p && p.pid === pid ? p : { pid, in: {}, out: [], seen: {} };
    },
    gzip = async (u, T) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new T('gzip'))).arrayBuffer()),
    b64 = u => {
      let s = '';
      for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
      return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    },
    bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const docsOf = st => {
    const { chat, live, ...docs } = V.pack(st); // Unterhaltung und laufendes Training bleiben, wo sie sind
    return JSON.parse(JSON.stringify(docs));
  };
  /** Code des eigenen Profils. note() nach dem Kopieren aufrufen, damit der Stand als Ausgangspunkt für später gemerkt wird. */
  V.codeMake = async () => {
    if (!V.st.pid)
      V.mut(
        ['pid'],
        n => {
          n.pid = V.uid('p');
        },
        { undo: false },
      );
    const st = V.st,
      p = peerOf(st.pid),
      c = { app: 'VITALIS', v: 1, id: V.uid('c'), at: Date.now(), dev: me(), pid: st.pid, seen: p.seen, docs: docsOf(st) };
    return {
      text: HEAD + b64(await gzip(new TextEncoder().encode(JSON.stringify(c)), CompressionStream)),
      note: () => {
        const q = peerOf(st.pid);
        ls.set('peer', { ...q, out: [{ id: c.id, at: c.at, docs: c.docs }, ...q.out].slice(0, 3) });
      },
    };
  };
  V.codeRead = async text => {
    const s = String(text || '').replace(/\s+/g, ''),
      i = s.indexOf(HEAD);
    if (i < 0) throw new Error('Das ist kein Sicherungscode aus VITALIS. Er beginnt mit „VITALIS1.“.');
    let c;
    try {
      c = JSON.parse(new TextDecoder().decode(await gzip(bytes(s.slice(i + HEAD.length).replace(/[^\w-].*$/, '')), DecompressionStream)));
    } catch {
      throw new Error('Der Code ist unvollständig. Kopiere ihn noch einmal ganz.');
    }
    const u = c && c.app === 'VITALIS' && c.docs && c.docs.core && V.unpack(c.docs);
    if (!u || !u.onboarded) throw new Error('In diesem Code steckt kein Profil.');
    return { ...c, st: u };
  };

  /* ---------- Vorschau und Übernahme ---------- */
  const KINDS = [
      ['Trainings', 'train', x => x.log],
      ['Geplante Einheiten', 'calev', x => x.plan.sessions.filter(s => s.status === 'planned' && s.date >= D.today())],
      ['Dienste und Termine', 'work', x => x.cal],
      ['Wettkämpfe', 'trophy', x => x.events],
      ['Tage mit Mahlzeiten', 'food', x => x.food.days],
      ['Tage im Essensplan', 'plate', x => x.mealplan],
      ['Tage mit Erholungswerten', 'moon', x => x.rec],
      ['Körperwerte', 'scale', x => x.body],
      ['Krankmeldungen', 'thermo', x => x.ill],
    ],
    byKey = x => (Array.isArray(x) ? index(x) : x),
    count = (a, b) => {
      const A = byKey(a),
        B = byKey(b),
        n = { neu: 0, chg: 0, weg: 0, all: Object.keys(B).length };
      for (const k in B)
        if (!(k in A)) n.neu++;
        else if (!eq(A[k], B[k])) n.chg++;
      for (const k in A) if (!(k in B)) n.weg++;
      return n;
    },
    words = n => [n.neu && `${n.neu} neu`, n.chg && `${n.chg} geändert`, n.weg && `${n.weg} entfallen`].filter(Boolean).join(', ');
  /** Was der Code bewirkt. how: 'new' (hier gibt es noch kein Profil), 'back' (eigener älterer Stand) oder 'join' (zusammenführen) */
  V.codePlan = c => {
    const own = V.ownSt(),
      b = parts(c.st);
    if (!own) return { how: 'new', r: b, dup: 0, rows: KINDS.map(([t, i, f]) => [t, i, count([], f(b)).all]).filter(x => x[2]) };
    const a = parts(V.unpack(docsOf(own))),
      back = c.dev === me() && c.pid === own.pid,
      p = peerOf(own.pid),
      base =
        c.pid && c.pid === own.pid
          ? [p.in[c.dev], p.out.find(x => x.id === (c.seen || {})[me()])].filter(Boolean).sort(V.by(x => x.at, -1))[0]
          : null,
      { r, as } = back ? { r: V.clone(b), as: {} } : V.mergeParts(a, b, base ? parts(V.unpack(base.docs)) : null),
      was = L => (Array.isArray(L) ? L.map(x => (as[x.id] ? { ...x, id: as[x.id] } : x)) : L); // Zusammengelegtes zählt als geändert
    return {
      how: back ? 'back' : 'join',
      r,
      dup: Object.keys(as).length,
      same: eq(a, r),
      rows: [
        ...KINDS.map(([t, i, f]) => [t, i, words(count(was(f(a)), f(r)))]),
        ['Profil und Einstellungen', 'user', ['profile', 'settings', 'types', 'lib', 'shop'].some(k => !eq(a[k], r[k])) ? 'geändert' : ''],
      ].filter(x => x[2]),
    };
  };
  V.codeTake = (c, P) => {
    /* Nach einem Schritt zurück gilt kein früherer gemeinsamer Stand mehr, sonst sähe Fehlendes wie gelöscht aus */
    const pid = (P.how !== 'back' && c.pid) || V.uid('p'),
      p = peerOf(pid),
      peer =
        P.how === 'back'
          ? { pid, in: {}, out: [], seen: {} }
          : { ...p, in: { ...p.in, [c.dev]: { id: c.id, at: c.at, docs: c.docs } }, seen: { ...p.seen, [c.dev]: c.id } };
    V.takeOwn(
      Object.assign(V.blank(), V.clone(P.r), { pid }),
      peer,
      {
        new: 'Dein Profil ist jetzt hier',
        back: 'Früherer Stand wiederhergestellt',
        join: P.same ? 'Beide Stände sind gleich' : 'Beide Stände sind zusammengeführt',
      }[P.how],
    );
  };

  /* ---------- Oberfläche ---------- */
  /** Web-App: Gehört sie zu einem Profil aus Claude? Nur dann ist hier von VITALIS in Claude die Rede. */
  V.linked = () => !!((ls.get('peer') || {}).in || {}).claude;
  const other = () => (!V.WEB ? 'die Web-App' : V.linked() ? 'VITALIS in Claude' : 'VITALIS auf dem anderen Gerät');
  /** Text kopieren. Klappt es nicht, wird er zum Markieren gezeigt, nie ein Erfolg vorgetäuscht. */
  V.copy = async text => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  };
  const Paste = ({ on, label, go = 'Weiter', hint, k = 'p' }) => {
    const [t, setT] = useState(''),
      [er, setEr] = useState(null),
      [bz, setBz] = useState(false),
      box = useRef(null),
      can = !!(navigator.clipboard && navigator.clipboard.readText),
      run = async x => {
        setEr(null);
        setBz(true);
        try {
          await on(x);
        } catch (e) {
          setEr(e.message || 'Der Text konnte nicht gelesen werden.');
        }
        setBz(false);
      },
      clip = async () => {
        let x = '';
        setEr(null);
        /* Manche Geräte fragen erst nach, manche antworten gar nicht */
        const slow = setTimeout(
          () => setEr('Erlaube das Einfügen, wenn dein Gerät nachfragt. Passiert nichts, füg den Text unten von Hand ein.'),
          1800,
        );
        try {
          x = await navigator.clipboard.readText();
        } catch {
          /* nicht erlaubt: von Hand einfügen */
        }
        clearTimeout(slow);
        if (!x.trim()) {
          setEr('Der Browser gibt die Zwischenablage nicht frei. Füg den Text unten von Hand ein.');
          if (box.current) box.current.focus();
          return;
        }
        run(x);
      };
    return html`<div class="col g10">${can && html`<${Btn} k=${k} w icon="paste" disabled=${bz} onClick=${clip}>${label}<//>`}<textarea ref=${box} class="inp" style=${{ minHeight: 64, height: 64, fontSize: 16 }} aria-label=${hint} placeholder=${hint} autoCapitalize="off" autoCorrect="off" spellCheck="false" value=${t} onChange=${e => {
      setT(e.target.value);
      setEr(null);
    }}></textarea>${er && html`<p class="sm rd" role="alert">${er}</p>`}${t.trim() && html`<${Btn} w disabled=${bz} onClick=${() => run(t)}>${bz ? 'Wird geprüft …' : go}<//>`}</div>`;
  };
  ui.Paste = Paste;
  V.sheets.code = ({ p, close }) => {
    const st = V.useSt(),
      own = V.ownSt(),
      out = st.mode === 'own' && own && !p.only,
      [c, setC] = useState(null),
      [cp, setCp] = useState(null);
    /* Vorab packen: Kopieren ist nur direkt beim Tippen erlaubt */
    useEffect(() => {
      let on = true;
      if (out)
        V.codeMake().then(
          x => on && setC(x),
          () => on && setC({ er: 1 }),
        );
      return () => {
        on = false;
      };
    }, []);
    const copy = async () => {
      const ok = await V.copy(c.text);
      if (ok) c.note();
      setCp(ok);
    };
    return html`<${Sheet} t=${p.only ? 'Stand übernehmen' : 'Sicherungscode'} close=${close}><p class="mu">${p.only ? 'Der Code enthält ein fertiges Profil aus VITALIS, zum Beispiel vom Computer oder aus Claude. Dort findest du ihn im Profil unter „Sicherungscode“, tippst auf „Code kopieren“ und fügst ihn hier ein.' : `Damit nimmst du deinen Stand mit in ${other()} und wieder zurück. Beide speichern getrennt voneinander.`}</p>
    ${
      !p.only &&
      html`<section class="card in col g12"><h3 class="h3">Von hier mitnehmen</h3><p class="sm mu">Enthält Profil, Plan, Dienste, Trainings, Mahlzeiten, Erholungs- und Körperwerte. Der Chat mit dem Coach bleibt hier. Gib den Code nicht weiter, er enthält deine Daten.</p>${out ? (c && c.er ? html`<p class="sm or">Dieser Browser kann den Code nicht erstellen. Nimm stattdessen die Sicherung als Datei.</p>` : html`<${Btn} k="p" w icon=${cp ? 'check' : 'copy'} disabled=${!c} onClick=${copy}>${cp ? 'Code kopiert' : 'Code kopieren'}<//>`) : html`<p class="sm">${own ? 'Du bist im Demo-Profil. Übertragen lässt sich nur dein eigenes.' : 'Du hast noch kein eigenes Profil, das sich übertragen ließe.'}</p>${own && html`<${Btn} w onClick=${() => V.enterOwn()}>Zu meinem Profil<//>`}`}${cp && html`<p class="sm mu" role="status">${Math.max(1, Math.round(c.text.length / 1024))} KB in der Zwischenablage. Öffne ${other()}, dort Profil und „Sicherungscode“, und füg ihn ein.</p>`}${
        cp === false &&
        html`<div class="col g6"><p class="sm or" role="alert">Kopieren ging hier nicht. Tippe in das Feld, wähl alles aus und kopiere es selbst.</p><textarea class="inp" readOnly aria-label="Sicherungscode" style=${{ height: 88 }} value=${c.text} onFocus=${e => {
          e.target.select();
          c.note();
        }}></textarea></div>`
      }</section>`
    }
    <section class=${p.only ? 'col g12' : 'card in col g12'}>${!p.only && html`<h3 class="h3">Hier einfügen</h3><p class="sm mu">Der Code wird mit dem Bestand hier zusammengeführt. Vorher siehst du, was sich ändert.</p>`}<${Paste} k=${p.only || !out ? 'p' : ''} label="Code einfügen" hint="Oder Code hier von Hand einfügen" on=${async x => {
      const r = await V.codeRead(x);
      close();
      nav.sheet('codeCheck', { c: r });
    }}/></section><//>`;
  };
  V.sheets.codeCheck = ({ p, close }) => {
    const [P] = useState(() => V.codePlan(p.c)),
      from = p.c.dev === 'claude' ? 'VITALIS in Claude' : 'der Web-App',
      name = p.c.st.profile.name;
    if (P.same)
      return html`<${Sheet} t="Alles gleich" close=${close} foot=${html`<${Btn} k="p" onClick=${() => (P.how === 'join' ? V.codeTake(p.c, P) : close())}>Fertig<//>`}><p class="mu">Der Code aus ${from} enthält nichts, was hier fehlt oder anders ist.</p><//>`;
    return html`<${Sheet} t=${P.how === 'new' ? 'Profil übernehmen' : P.how === 'back' ? 'Auf diesen Stand zurückgehen?' : 'Das ändert sich hier'} close=${close} foot=${html`<${Btn} onClick=${close}>Abbrechen<//><${Btn} k=${P.how === 'back' ? 'd' : 'p'} onClick=${() => V.codeTake(p.c, P)}>${P.how === 'back' ? 'Zurückgehen' : 'Übernehmen'}<//>`}><p class="mu">Stand von ${F.when(p.c.at)} aus ${from}${name ? `, Profil von ${name}` : ''}.${P.how === 'back' ? ' Dieser Code stammt von hier selbst. Alles, was du seitdem eingetragen hast, entfällt.' : ''}</p>
    ${P.rows.length > 0 && html`<div class="card in ls">${P.rows.map(x => html`<${Item} key=${x[0]} icon=${x[1]} t=${x[0]} r=${html`<span class="sm mu">${x[2]}</span>`} tight/>`)}</div>`}
    ${P.dup > 0 && html`<${Note} icon="copy">${P.dup === 1 ? 'Ein Eintrag stand' : `${P.dup} Einträge standen`} auf beiden Seiten und ${P.dup === 1 ? 'wird' : 'werden'} zusammengelegt.<//>`}
    ${P.how === 'join' && html`<${Note}>Was nur auf einer Seite neu ist, bleibt erhalten. Wurde dasselbe auf beiden Seiten geändert, gilt der Code. Du kannst den Schritt danach rückgängig machen.<//>`}${P.how === 'new' && html`<${Note}>Von da an speichern beide Fassungen getrennt. Mit dem Sicherungscode gleichst du sie ab.<//>`}<//>`;
  };

  /* ---------- Zwei Fassungen ---------- */
  const Where = () => {
    const T = [
      ['Plan, Dienst, Training, Ernährung, Erholung', 1, 1],
      ['Mahlzeit beschreiben, ohne Wiegen', 1, 1],
      ['Ohne Internet nutzbar', 0, 1],
      ['KI-Coach, Rezepte und Fotos mit Claude', 1, 0],
      ['Garmin, Strava und Apple Health als Datei', 1, 1],
      ['Trainings direkt aus Strava', 1, 0],
      ['iPhone-Widget', 1, 0],
    ];
    return html`<div class="card in"><table class="tbl" style=${{ fontSize: 14 }}><thead><tr><th scope="col"><span class="sr">Funktion</span></th><th scope="col">Claude</th><th scope="col" style=${{ whiteSpace: 'nowrap' }}>Web-App</th></tr></thead><tbody>${T.map(x => html`<tr key=${x[0]}><td style=${{ paddingBlock: 9 }}>${x[0]}</td>${[x[1], x[2]].map((v, i) => html`<td key=${i}><span class=${v ? 'li' : 'mu2'} style=${{ display: 'inline-block' }}><${Icon} n=${v ? 'check' : 'minus'} s="19" w="2.2"/></span><span class="sr">${v ? 'ja' : 'nein'}</span></td>`)}</tr>`)}</tbody></table></div>`;
  };
  const Step = ({ n, t, children }) =>
    html`<li class="row top g12"><span class="ic fn" style=${{ width: 32, height: 32, borderRadius: 11, font: '640 15px var(--ff-d)' }}>${n}</span><div class="f1 col g8" style=${{ paddingTop: 5 }}><p class="md">${t}</p>${children}</div></li>`;
  V.sheets.versions = ({ close }) => {
    const [cp, setCp] = useState(null),
      code = () => {
        close();
        nav.sheet('code');
      };
    if (V.WEB)
      return html`<${Sheet} t="VITALIS in Claude" close=${close} foot=${html`<a class="btn p" href=${V.CLAUDE_URL} target="_blank" rel="noopener">VITALIS in Claude öffnen</a>`}><p class="mu">Diese App läuft ohne Claude und speichert nur auf diesem Gerät. Was Claude braucht, gibt es in der Fassung in deinem Claude-Konto.</p><${Where}/><${Btn} w icon="swap" onClick=${code}>Zum Sicherungscode<//><//>`;
    return html`<${Sheet} t="VITALIS als eigene App" close=${close}><p class="mu">Die Web-App liegt mit eigenem Symbol auf dem Home-Bildschirm und läuft auch ohne Internet und ohne Claude.</p><ol class="col g16"><${Step} n="1" t="Adresse in Safari öffnen"><div class="row wrap g8"><a class="btn sm" href=${V.WEB_URL} target="_blank" rel="noopener"><${Icon} n="ext" s="18" w="2"/>Öffnen</a><${Btn} sm icon=${cp ? 'check' : 'copy'} onClick=${async () => setCp(await V.copy(V.WEB_URL))}>${cp ? 'Kopiert' : 'Adresse kopieren'}<//></div><p class="sm mu" style=${{ userSelect: 'text', WebkitUserSelect: 'text', overflowWrap: 'anywhere' }}>${V.WEB_URL.replace(/^https:\/\/|\/$/g, '')}</p>${cp === false && html`<p class="sm or" role="alert">Kopieren ging hier nicht. Halte die Adresse gedrückt.</p>`}<//><${Step} n="2" t="Teilen, dann „Zum Home-Bildschirm“"><p class="sm mu">„Teilen“ steckt je nach Ansicht hinter den drei Punkten neben der Adresse. Lass „Als Web-App öffnen“ eingeschaltet. Auf Android in Chrome: Menü, dann „App installieren“.</p><//><${Step} n="3" t="App öffnen und deinen Stand mitnehmen"><p class="sm mu">Dort „Stand aus Claude übernehmen“ wählen und den Sicherungscode einfügen.</p><${Btn} sm icon="copy" onClick=${code}>Zum Sicherungscode<//><//></ol><${Where}/><${Note}>Beide Fassungen speichern getrennt. Trägst du in der Web-App etwas ein, bringst du es mit dem Sicherungscode hierher zurück.<//><//>`;
  };
})();
