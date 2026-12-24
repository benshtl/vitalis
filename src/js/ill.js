/* VITALIS – Krank melden, Verlauf mit Tipps zur Genesung, langsamer Wiedereinstieg. Logik, Texte und Quellen stehen in engine-ill.js.
   Jede Änderung am Trainingsplan wird vorher gezeigt. Nur solange jemand krank ist, wandert der geschätzte Einstieg von selbst mit. */
(() => {
  const { useState, useMemo, useEffect } = React,
    { html, ui, F, D, nav } = V,
    { Icon, Btn, Item, Note, Sheet, Text } = ui;

  /** Speichert Krankheitsliste und Plan zusammen, damit „Rückgängig“ beides zurücknimmt */
  V.act.ill = (P, o) =>
    V.mut(
      ['ill', 'plan'],
      n => {
        n.ill = P.ill;
        n.plan.sessions = P.sessions;
        n.plan.dropped = P.dropped;
      },
      { label: 'Krankheitspause', ...o },
    );
  const edit = (id, x) => (V.st.ill || []).map(k => (k.id === id ? { ...k, ...x } : k));
  /** Solange jemand krank ist, wandert der geschätzte Einstieg mit. Danach legt „beschwerdefrei“ ihn fest.
      Wer erst während der Krankheit einen Plan erstellt, hat noch keinen vermerkten Einstieg. Der wird hier nachgetragen. */
  V.useIllShift = () => {
    const st = V.useSt(),
      sync = V.useSync(),
      n = V.useNav(),
      day = D.iso(V.useNow(60000)),
      k = V.illNow(st, day),
      ready = !!k && !st.live && !n.onb && (st.mode === 'demo' || sync.state !== 'init'),
      move = ready && k.c.phase === 'sick' && !!k.plan && k.plan !== k.c.start,
      note = ready && !k.plan && st.plan.sessions.some(s => s.ramp && s.status === 'planned');
    useEffect(() => {
      if (move) V.act.ill(V.illPlan(V.st, V.st.ill), { undo: false });
      else if (note)
        V.mut(
          ['ill'],
          x => {
            x.ill = edit(k.id, { plan: k.c.start });
          },
          { undo: false },
        );
    }, [move, note, day]);
  };

  /* ---------- Bausteine ---------- */
  const Course = ({ k }) => {
    const c = k.c,
      t = D.today(),
      S = [
        ['Pause', k.since, c.free, 'orange'],
        ['Abwarten', c.free, c.start, 'blue'],
        ['Einstieg', c.start, c.end, 'c-lime'],
      ].filter(s => s[2] > s[1]);
    return html`<div class="row g4" style=${{ alignItems: 'flex-start' }}>${S.map(([n, a, b, col]) => {
      const L = Math.max(1, D.diff(a, b)),
        p = t < a ? 0 : t >= b ? 100 : ((D.diff(a, t) + 1) / L) * 100;
      return html`<div key=${n} class="col g4" style=${{ flex: `${L + 2} 1 0`, minWidth: 66 }}><span style=${{ height: 10, borderRadius: 5, background: 'var(--s4)', overflow: 'hidden' }}><i style=${{ display: 'block', height: '100%', width: p + '%', background: `var(--${col})`, borderRadius: 5 }}></i></span><span class="xs md" style=${{ color: p > 0 && p < 100 ? 'var(--ink)' : 'var(--ink2)' }}>${n}</span><span class="xs mu">ab ${F.dm(a)}</span></div>`;
    })}</div>`;
  };
  const Points = ({ L, icon, c }) =>
    html`<ul class="col g8">${L.map(x => html`<li key=${x} class="row top g10"><${Icon} n=${icon} s="18" c=${c}/><span class="f1">${x}</span></li>`)}</ul>`;
  const Sec = ({ t, children }) => html`<section class="col g10"><h3 class="h3">${t}</h3>${children}</section>`;
  /* Was sich am Plan ändert, bevor es gespeichert wird */
  const Effect = ({ st, P }) => {
    const c = P.k && P.k.c,
      ev = V.nextEvents(st, D.today()).filter(e => c && e.date < c.end);
    return html`<${Sec} t="Das ändert sich im Plan">${
      !P.had && !P.ramp.length
        ? html`<p class="mu">Du hast noch keinen Trainingsplan.${c ? ` Vor ${V.wdn(c.start)} plant VITALIS nichts ein, danach geht es langsam los.` : ''}</p>`
        : html`<div class="card in ls">${
            P.out.length > 0 &&
            html`<${Item} icon="calx" tone="c-orange" t=${`${P.out.length} ${P.out.length === 1 ? 'Einheit fällt' : 'Einheiten fallen'} aus`} s=${P.out
              .slice(0, P.out.length > 4 ? 3 : 4)
              .map(s => s.title)
              .join(', ')
              .concat(P.out.length > 4 ? ` und ${P.out.length - 3} weitere` : '')}/>`
          }
      ${c && html`<${Item} icon="run" tone="c-lime" t=${`Lockerer Start ${c.open ? 'voraussichtlich ' : ''}ab ${V.wdn(c.start)}`} s=${`Drei Stufen: höchstens ${V.RAMP[0]}, dann ${V.RAMP[1]}, dann ${V.RAMP[2]} Minuten`}/>`}
      ${P.ramp.length > 0 && html`<div class="col g6" style=${{ padding: '10px 0' }}>${P.ramp.map(s => html`<div key=${s.id} class="row g8 sm"><span class="mu tn fn" style=${{ width: 82 }}>${F.wd(s.date)} ${F.dm(s.date)}</span><span class="f1 md">${s.title}</span><span class="mu tn fn">${s.start}, ${s.dur} min</span></div>`)}</div>`}
      ${P.next && html`<${Item} icon="train" t=${`Normales Training ${c && c.open ? 'etwa ' : ''}ab ${V.wdn(c ? c.end : P.next.date)}`} s=${c || P.ill.length ? 'In der ersten Woche mit weniger Umfang, anfangs nichts Langes oder Intensives' : `Zuerst ${P.next.title}`}/>`}
      ${!c && !P.next && html`<p class="mu" style=${{ padding: '12px 0' }}>Bisher ist nichts weiter geplant.</p>`}</div>`
    }${ev.map(e => html`<${Note} key=${e.id} icon="trophy" t="or">${e.name} am ${V.wdn(e.date)} liegt in der Pause oder im Wiedereinstieg. Starte dort nur, wenn du wieder ganz gesund bist, im Zweifel nach ärztlichem Rat.<//>`)}<//>`;
  };
  const WANDER = 'Solange du krank bist, wandert der geschätzte Start mit. Fest wird er, wenn du dich beschwerdefrei meldest.';
  const Alarm = () =>
    html`<p class="sm"><span class="md">112</span> bei Atemnot in Ruhe, starken Brustschmerzen oder Bewusstseinsstörung. Außerhalb der Sprechzeiten hilft in Deutschland der Bereitschaftsdienst unter <span class="md">116 117</span>.</p>`;

  /* ---------- Krank melden: Art und Beginn, dann Vorschau ---------- */
  const Report = ({ close, k, done }) => {
    const st = V.useSt(),
      t = D.today(),
      [id] = useState(() => (k ? k.id : V.uid('k'))),
      [since, setSince] = useState(k ? k.since : t),
      [art, setArt] = useState(null),
      ok = D.valid(since) && since <= t && D.diff(since, t) <= 60,
      P = useMemo(() => {
        if (!art || !ok) return null;
        const x = { id, art, since, free: k && k.free && k.free >= since ? k.free : null, end: null };
        return V.illPlan(st, k ? edit(k.id, x) : [...(st.ill || []), x]);
      }, [st, art, since]),
      A = art && V.ILL[art],
      old = V.illness(st)
        .filter(x => x.c.phase === 'done')
        .slice(0, 3);
    if (P)
      return html`<${Sheet} t=${A.name} step=${art} close=${close} foot=${html`<${Btn} onClick=${() => setArt(null)}>Zurück<//><${Btn} k="p" onClick=${() => {
        V.act.ill(P, { toast: k ? 'Angaben geändert' : 'Gute Besserung. Dein Plan macht Pause.' });
        if (k) done();
      }}>${k ? 'Übernehmen' : 'Pause starten'}<//>`}><p class="mu">${V.dot(`${A.sub}. Beginn ${V.wdn(since)}`)}</p>${P.k && html`<${Course} k=${P.k}/>`}<${Effect} st=${st} P=${P}/>
      ${P.k && P.k.c.open && html`<${Note}>${WANDER}<//>`}<//>`;
    return html`<${Sheet} t=${k ? 'Angaben ändern' : 'Krank melden'} close=${close}><p class="mu">Was hast du? VITALIS pausiert dann dein Training, gibt dir Tipps zur Genesung und führt dich danach langsam zurück.</p>
    <${Text} l="Seit wann?" type="date" v=${since} max=${t} min=${D.add(t, -60)} on=${v => v && setSince(v)} er=${ok ? null : 'Bitte ein Datum aus den letzten 60 Tagen wählen'}/>
    <div class="card in ls">${Object.entries(V.ILL).map(([a, x]) => html`<${Item} key=${a} icon=${x.icon} tone="c-orange" t=${x.name} s=${x.sub} chev onClick=${() => ok && setArt(a)}/>`)}</div>
    <p class="sm mu">Nicht sicher? Nimm das Schwerere und frag in deiner Praxis nach. VITALIS stellt keine Diagnose.</p><${Alarm}/>
    ${!k && old.length > 0 && html`<${Sec} t="Zuletzt"><div class="ls">${old.map(x => html`<div key=${x.id} class="row sb g8 sm" style=${{ padding: '8px 0' }}><span class="md">${V.ILL[x.art].name}</span><span class="mu">${F.dm(x.since)} bis ${F.dm(D.add(x.c.free, -1) < x.since ? x.since : D.add(x.c.free, -1))}</span></div>`)}</div><//>`}<//>`;
  };

  /* ---------- Verlauf und Tipps ---------- */
  const today = (st, k) => {
    const A = V.ILL[k.art],
      ph = k.c.phase,
      d = D.today(),
      b = V.base(st, 'rhr', d),
      r = (st.rec[d] || {}).rhr,
      heavy = k.art === 'flu' || k.art === 'gut',
      all = V.recipesFor(st),
      rz = A.food.map(id => all.find(x => x.id === id)).find(Boolean),
      pulse = r && b ? ` Heute ${r}, dein Mittel ist ${F.n(b.m)}.` : '',
      go = f => () => {
        nav.closeAll();
        f();
      },
      check = go(() => nav.sheet('checkin')),
      rest = ['history', 'Nichts nachholen', 'Ausgefallene Einheiten bleiben ausgefallen. Dein Plan ist schon angepasst.'];
    if (ph === 'ramp') {
      const i = V.illOn(st, d) || {};
      return [
        ['hbeat', 'Vorher Ruhepuls prüfen', `Liegt er mehr als 10 Schläge über normal, lass das Training heute aus.${pulse}`, check],
        [
          'timer',
          `Höchstens ${i.max || V.RAMP[0]} Minuten`,
          'So locker, dass du dich dabei unterhalten kannst. Die Einheiten stehen in deinem Plan.',
          go(() => nav.tab('training', 'week')),
        ],
        ['eye', 'Danach beobachten', 'Fühlst du dich am nächsten Tag matt oder schlechter, steigere noch nicht.'],
        rest,
      ];
    }
    const calm = [
      'lungs',
      'Ruhig atmen',
      'Fünf Minuten mit verlängertem Ausatmen helfen beim Abschalten.',
      go(() => nav.push('breath', { id: 'long' })),
    ];
    if (ph === 'wait')
      return [
        ['walk', 'Spazieren', 'Zweimal am Tag bis zu 30 Minuten gemütlich gehen.'],
        ['mobility', 'Sanft dehnen', 'Zehn Minuten Hüfte und Rücken lösen, ohne Anstrengung.', go(() => nav.push('routine', { id: 'mob10' }))],
        ['hbeat', 'Ruhepuls messen', `Er sollte höchstens 10 Schläge über deinem Normalwert liegen.${pulse}`, check],
        ['moon', 'Weiter gut schlafen', 'Dein Körper erholt sich noch, auch wenn du dich schon fit fühlst.'],
        rest,
      ];
    return [
      ['moon', 'Schlafen', 'So viel, wie dein Körper verlangt, gern auch tagsüber.'],
      heavy
        ? ['sofa', 'Liegen bleiben', 'Heute keine Belastung, auch kein lockeres Training.']
        : ['walk', 'Kurz an die Luft', 'Geht es dir schon besser, ist ein kurzer, langsamer Spaziergang in Ordnung.'],
      ...(k.art === 'flu' ? [['thermo', 'Temperatur messen', 'Mindestens morgens und abends, am besten notierst du die Werte.']] : []),
      calm,
      ...(rz ? [['soup', rz.name, 'Warm und leicht zu essen.', go(() => nav.push('recipe', { id: rz.id }))]] : []),
    ];
  };
  const Detail = ({ close, st, k, onEdit }) => {
    const A = V.ILL[k.art],
      c = k.c,
      ph = c.phase,
      ask = (list, x) => nav.sheet('illDo', { list, ...x }),
      again = () =>
        ask(edit(k.id, { free: null, end: null }), {
          t: 'Wieder Beschwerden?',
          x: 'Dann macht dein Training wieder Pause, bis du dich beschwerdefrei meldest.',
          ok: 'Pause fortsetzen',
          toast: 'Gute Besserung. Dein Plan macht wieder Pause.',
        }),
      end = () =>
        ask(edit(k.id, { free: k.free || D.today(), end: D.today() }), {
          t: 'Pause beenden?',
          x:
            ph === 'ramp'
              ? 'Damit überspringst du den Rest des langsamen Wiedereinstiegs.'
              : `Empfohlen sind mindestens ${A.free} beschwerdefreie Tage und danach ein langsamer Wiedereinstieg.${k.art === 'flu' ? ' Nach einer Grippe raten Fachleute zu mindestens 14 Tagen Sportpause.' : ''} Das überspringst du damit.`,
          ok: 'Pause beenden',
          danger: true,
          toast: 'Willkommen zurück. Geh es ruhig an.',
        }),
      del = () =>
        ask(
          (V.st.ill || []).filter(x => x.id !== k.id),
          {
            t: 'Eintrag löschen?',
            x: 'Der Eintrag verschwindet, und dein Plan wird ab heute wieder ohne Pause aufgebaut.',
            ok: 'Löschen',
            danger: true,
            toast: 'Eintrag gelöscht',
          },
        );
    return html`<${Sheet} t=${A.name} close=${close} foot=${ph === 'sick' ? html`<${Btn} k="p" onClick=${() => nav.sheet('illFree')}>Ich bin beschwerdefrei<//>` : html`<${Btn} onClick=${again}>Ich habe wieder Beschwerden<//>`}>
    <div class="col g6"><h3 class="h1">${ph === 'sick' ? 'Kein Training, nur erholen' : ph === 'wait' ? 'Noch nicht trainieren' : 'Langsam zurück'}</h3><p class="mu">Tag ${c.day}. ${V.illLine(st, k)}</p></div><${Course} k=${k}/>
    <${Sec} t="Heute für dich"><div class="card in ls">${today(st, k).map(x => html`<${Item} key=${x[1]} icon=${x[0]} tone=${ph === 'ramp' ? 'c-lime' : 'c-blue'} t=${x[1]} s=${x[2]} chev=${!!x[3]} onClick=${x[3]}/>`)}</div>${ph === 'sick' && html`<${Note}>${WANDER}<//>`}<//>
    ${ph === 'sick' && html`<${Sec} t="Was hilft"><${Points} L=${A.help} icon="check" c="li"/><//><${Sec} t="Lieber lassen"><${Points} L=${A.avoid} icon="x" c="mu2"/><//>`}
    <${Sec} t="Ärztlich abklären lassen bei"><${Points} L=${A.doc} icon="steth" c="or"/><div class="card in row top g12"><${Icon} n="heart" s="22" c="rd"/><p class="f1 sm"><span class="md">Sofort abklären, auch noch Wochen später:</span> Kurzatmigkeit, Engegefühl oder Schmerzen in der Brust, Herzstolpern oder ungewohnte Müdigkeit. Das können Zeichen einer Herzmuskelentzündung sein.</p></div><${Alarm}/><//>
    ${(ph === 'sick' || (ph === 'wait' && k.art === 'gut')) && html`<${Sec} t="Andere schützen"><p>${k.art === 'gut' ? 'Ansteckend bist du noch etwa 48 Stunden nach den letzten Beschwerden. Koch so lange nicht für andere, wasch dir gründlich die Hände mit Seife, nutze wenn möglich eine eigene Toilette und wasch Wäsche bei mindestens 60 Grad.' : 'Wasch dir oft die Hände, lüfte und halte Abstand, vor allem zu Babys, älteren und vorerkrankten Menschen.'}</p><//>`}
    <div class="col g8"><${Btn} w onClick=${end}>Ich bin wieder gesund, Pause beenden<//><div class="row g8"><${Btn} k="g" class="f1" onClick=${onEdit}>Angaben ändern<//><${Btn} k="g" class="f1" onClick=${del}>Eintrag löschen<//></div></div>
    <div class="col g6 xs mu2"><p>VITALIS stellt keine Diagnose und ersetzt keine ärztliche Beratung. Die Pausen sind Richtwerte und keine Freigabe für dein Training.</p><p>Quellen: ${A.src.map((s, i) => html`<span key=${s}>${i ? ', ' : ''}<a style=${{ color: 'inherit' }} href=${V.ILL_SRC[s][1]} target="_blank" rel="noopener noreferrer">${V.ILL_SRC[s][0]}</a></span>`)}. Die Minuten der Stufen${k.art === 'gut' ? ' und die Pausenlänge bei Magen-Darm' : ''} hat VITALIS vorsichtig selbst festgelegt.</p></div><//>`;
  };
  V.sheets.ill = ({ close }) => {
    const st = V.useSt(),
      k = V.illNow(st),
      [ed, setEd] = useState(false);
    return !k || ed
      ? html`<${Report} close=${close} k=${k} done=${() => setEd(false)}/>`
      : html`<${Detail} close=${close} st=${st} k=${k} onEdit=${() => setEd(true)}/>`;
  };

  /* Rückfall, vorzeitiges Ende, Löschen: erst zeigen, was sich ändert, dann speichern */
  V.sheets.illDo = ({ p, close }) => {
    const st = V.useSt(),
      P = useMemo(() => V.illPlan(st, p.list), [st]);
    return html`<${Sheet} t=${p.t} close=${close} foot=${html`<${Btn} onClick=${close}>Abbrechen<//><${Btn} k=${p.danger ? 'd' : 'p'} onClick=${() => {
      nav.closeAll();
      V.act.ill(P, { toast: p.toast });
    }}>${p.ok}<//>`}><p class="mu">${p.x}</p>${P.k && html`<${Course} k=${P.k}/>`}<${Effect} st=${st} P=${P}/><//>`;
  };

  /* ---------- Beschwerdefrei melden ---------- */
  const GONE = {
    cold: 'Schnupfen, Halsschmerzen und Husten sind weg',
    cough: 'Der Husten ist weg',
    flu: 'Husten und Halsschmerzen sind weg',
    gut: 'Kein Erbrechen und kein Durchfall mehr, du isst und trinkst normal',
  };
  V.sheets.illFree = ({ close }) => {
    const st = V.useSt(),
      k = V.illNow(st),
      t = D.today(),
      [d, setD] = useState(t),
      ok = !!k && D.valid(d) && d <= t && d >= k.since,
      P = useMemo(() => (ok ? V.illPlan(st, edit(k.id, { free: d, end: null })) : null), [st, d]);
    if (!k) return null;
    return html`<${Sheet} t="Beschwerdefrei?" close=${close} foot=${html`<${Btn} onClick=${close}>Noch nicht<//><${Btn} k="p" disabled=${!P} onClick=${() => {
      P.k ? close() : nav.closeAll();
      V.act.ill(P, {
        toast: P.k
          ? P.k.c.phase === 'wait'
            ? 'Schön. Jetzt noch kurz abwarten.'
            : 'Schön. Es geht langsam los.'
          : 'Willkommen zurück. Geh es ruhig an.',
      });
    }}>Ja, Plan anpassen<//>`}><p class="mu">Beschwerdefrei heißt:</p><${Points} L=${['Kein Fieber und keine Gliederschmerzen', GONE[k.art], 'Treppensteigen und Alltag fühlen sich wieder normal an', 'Du brauchst keine Schmerz- oder Fiebermittel mehr']} icon="check" c="li"/>
    <${Text} l="Seit wann?" type="date" v=${d} min=${k.since} max=${t} on=${v => v && setD(v)} er=${ok ? null : `Zwischen ${F.dm(k.since)} und heute`}/>${P && P.k && html`<${Course} k=${P.k}/>`}${P && html`<${Effect} st=${st} P=${P}/>`}<//>`;
  };

  /* ---------- Hinweise an anderen Stellen ---------- */
  /** Karte für Startseite und Recovery, solange kein Training möglich ist */
  V.IllCard = ({ st, k }) => {
    const c = k.c,
      s = c.phase === 'sick';
    return html`<section class="card col g16"><div class="row top g12"><span class="ic c-orange"><${Icon} n=${V.ILL[k.art].icon}/></span><div class="f1 col g4"><h2 class="h2">${V.ILL[k.art].name}, Tag ${c.day}</h2><p class="sm mu">${V.illLine(st, k)}</p></div></div><${Course} k=${k}/><div class="row g8">${s && html`<${Btn} class="f1" onClick=${() => nav.sheet('illFree')}>Beschwerdefrei<//>`}<${Btn} class="f1" onClick=${() => nav.sheet('ill')}>Tipps ansehen<//></div></section>`;
  };
  /** Zeile im Wiedereinstieg oder Einstiegspunkt zum Krankmelden */
  V.IllRow = ({ st }) => {
    const k = V.illNow(st);
    return html`<button type="button" class="card t row g12" onClick=${() => nav.sheet('ill')}><span class="ic c-orange"><${Icon} n=${k ? V.ILL[k.art].icon : 'thermo'}/></span><span class="f1 col g2"><span class="md">${k ? (k.c.phase === 'ramp' ? 'Wiedereinstieg' : 'Krankheitspause') : 'Krank?'}</span><span class="sm mu">${k ? V.illLine(st, k) : 'Training pausieren, Tipps zur Genesung und langsamer Wiedereinstieg'}</span></span><${Icon} n="right" s="18" c="mu2"/></button>`;
  };
})();
