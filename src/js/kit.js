/* VITALIS – Meine Ausrüstung: Geräte antippen, Folgen für den Plan ansehen, bestätigen.
   Gespeichert wird erst mit „Übernehmen“. Bis dahin ist die Auswahl ein Entwurf, der beim Verlassen der Seite erhalten bleibt. */
(() => {
  const { useState, useMemo } = React,
    { html, ui, F, D, nav, cx } = V,
    { Icon, Btn, Item, Head, Page, Sheet, Seg, Toggle, Note } = ui;

  const CARDIO = ['bike', 'trainer', 'ergo', 'pool', 'tread', 'cross', 'erg'],
    LIFT = [
      ['barbell', 'Langhantel'],
      ['dumbbell', 'Kurzhanteln'],
      ['kettlebell', 'Kettlebell'],
      ['bench', 'Hantelbank'],
      ['cable', 'Kabelzug'],
      ['machine', 'Kraftgeräte'],
      ['pullbar', 'Klimmzug\u00adstange'],
      ['band', 'Wider\u00adstandsband'],
      ['box', 'Box'],
      ['ball', 'Wall Ball'],
      ['sled', 'Schlitten'],
      ['roller', 'Faszienrolle'],
    ],
    SETS = [
      ['Fitnessstudio', ['barbell', 'dumbbell', 'kettlebell', 'bench', 'cable', 'machine', 'pullbar', 'box', 'band', 'roller']],
      ['Zu Hause', ['dumbbell', 'band']],
      ['Ohne Geräte', []],
    ];

  const Tile = ({ id, t, s, on, date, tap, sm }) =>
    html`<button type="button" class=${cx('kt', sm && 's', date && 'l')} role="checkbox" aria-checked=${!!on} onClick=${tap}><${V.KitArt} id=${id} h=${sm ? 36 : 46}/><span class="col g2"><span class="md ktt">${t}</span>${(date || s) && html`<span class=${date ? 'xs or' : 'xs mu'}>${date ? `Ab ${F.dm(date)}` : s}</span>`}</span><span class="ktc" aria-hidden="true">${on && html`<${Icon} n=${date ? 'clock' : 'check'} s="14" w=${date ? 2.2 : 3}/>`}</span></button>`;

  /** Auswahl ohne eigenes Speichern, auch für die Einrichtung. e: Ausdauergeräte, g: Kraftgeräte, on: meldet { e, g } */
  V.KitPick = ({ e, g, on }) => {
    const set = x => on({ e: { ...e, ...x }, g }),
      flip = k => on({ e, g: g.includes(k) ? g.filter(x => x !== k) : [...g, k] }),
      t = D.today(),
      ride = !!e.bike,
      box = e.trainer || e.ergo,
      M = V.MONTHS.map((m, i) => [i + 1, m]);
    const tile = k => {
      const v = k === 'erg' ? g.includes('erg') : e[k];
      return html`<${Tile} key=${k} id=${k} t=${V.KIT[k].t} s=${V.KIT[k].s} on=${v} date=${typeof v === 'string' && v > t ? v : null} tap=${() => (k === 'erg' ? flip('erg') : set({ [k]: v !== true }))}/>`;
    };
    return html`<section class="col g12"><${Head} t="Rad"/><div class="ktg">${['bike', 'trainer', 'ergo'].map(tile)}<button type="button" class="kt n" onClick=${() => nav.sheet('kitLater', { e, on: set })}><span class="ic"><${Icon} n="calplus"/></span><span class="col g2"><span class="md">Kommt später</span><span class="xs mu">Gerät mit Datum eintragen</span></span></button></div>${
      ride &&
      html`<div class="card col g12"><h3 class="h3">Wann fährst du draußen?</h3><${Seg} label="Zeitraum für Fahrten draußen" v=${!!e.season} on=${v => set({ season: v ? e.season || { from: 3, to: 10 } : null })} o=${[
        [false, 'Ganzjährig'],
        [true, 'Nur zeitweise'],
      ]}/>${e.season && html`<div class="grid2"><${ui.Select} l="Von" v=${e.season.from} on=${v => set({ season: { ...e.season, from: +v } })} o=${M}/><${ui.Select} l="Bis" v=${e.season.to} on=${v => set({ season: { ...e.season, to: +v } })} o=${M}/></div>`}<${Toggle} l="Auch im Dunkeln" s="Mit Licht, bei Tageslicht bleibt die erste Wahl" v=${!!e.light} on=${v => set({ light: v })}/>${!box && !e.season && !e.light && html`<${Note} icon="sunset">Ohne Rolle und Ergometer liegen Radeinheiten nur im Tageslicht. Fährst du im Winter gar nicht draußen, wähle „Nur zeitweise“.<//>`}</div>`
    }</section>
    <section class="col g12"><${Head} t="Weitere Ausdauer"/><div class="ktg">${['pool', 'tread', 'cross', 'erg'].map(tile)}</div></section>
    <section class="col g12"><${Head} t="Kraft"/><div class="row wrap g8">${SETS.map(([n, l]) => html`<${Btn} key=${n} sm onClick=${() => on({ e, g: [...l, ...(g.includes('erg') ? ['erg'] : [])] })}>${n}<//>`)}</div><div class="ktg s">${LIFT.map(([k, n]) => html`<${Tile} key=${k} id=${k} t=${n} on=${g.includes(k)} tap=${() => flip(k)} sm/>`)}</div></section>`;
  };
  V.sheets.kitLater = ({ p, close }) => {
    const O = CARDIO.filter(k => k !== 'erg' && p.e[k] !== true),
      [k, setK] = useState(O.find(x => p.e[x]) || O.find(x => x === 'trainer') || O[0]),
      [d, setD] = useState((typeof p.e[k] === 'string' && p.e[k]) || D.add(D.today(), 14));
    return html`<${Sheet} t="Kommt später dazu" close=${close} foot=${
      O.length > 0 &&
      html`<${Btn} k="p" disabled=${!D.valid(d)} onClick=${() => {
        close();
        p.on({ [k]: d > D.today() ? d : true });
      }}>Eintragen<//>`
    }>${O.length ? html`<p class="mu">Bis zu diesem Tag plant VITALIS ohne das Gerät, danach mit ihm.</p><${ui.Chips} l="Was kommt dazu?" v=${k} on=${setK} o=${O.map(x => [x, V.KIT[x].t])}/><${ui.Text} l="Ab wann?" type="date" v=${d} min=${D.today()} on=${v => v && setD(v)}/>` : html`<${ui.Empty} icon="ccheck" t="Alles schon da" x="Du hast bereits alle Ausdauergeräte ausgewählt."/>`}<//>`;
  };

  /* ---------- Seite „Meine Ausrüstung“ ---------- */
  let draft = null; // { mode, e, g }: angefangene, noch nicht übernommene Auswahl
  const same = (a, b) => V.canon(a) === V.canon(b),
    prof = (p, { e, g }) => {
      const pl = ((p.avail || {}).places || []).filter(x => x !== 'pool' && x !== 'indoor');
      return {
        ...p,
        equip: e,
        perf: { ...p.perf, strength: { ...p.perf.strength, gear: g } },
        avail: { ...p.avail, places: [...pl, ...(e.pool ? ['pool'] : []), ...(e.trainer || e.tread ? ['indoor'] : [])] },
      };
    };
  V.kitProfile = prof;
  V.views.kit = () => {
    const st = V.useSt(),
      p = st.profile,
      first = !p.equip,
      base = useMemo(() => ({ e: p.equip || V.kitGuess(p), g: V.gearOf(p) }), [p]),
      [d, setD] = useState(() => (draft && draft.mode === st.mode ? { e: draft.e, g: draft.g } : base)),
      [kept] = useState(() => !!draft && draft.mode === st.mode),
      ch = first || !same(d, base),
      np = prof(p, d);
    const pick = x => {
        setD(x);
        draft = first || !same(x, base) ? { mode: st.mode, ...x } : null;
      },
      save = (L, keep = []) => {
        draft = null;
        nav.closeAll();
        nav.back();
        V.act.apply(
          L,
          L.length ? `Ausrüstung gespeichert, ${L.length} ${L.length === 1 ? 'Änderung' : 'Änderungen'} am Plan` : 'Ausrüstung gespeichert',
          {
            keys: ['profile'],
            fn: n => {
              n.profile = prof(n.profile, d);
              for (const s of n.plan.sessions) if (keep.includes(s.id)) s.kitOk = true;
            },
          },
        );
      },
      go = () => {
        const r = V.kitPlan(st, np);
        if (r.list.length || r.ex.length) nav.sheet('kitPlan', { r, save });
        else save([]);
      };
    return html`<${Page} t="Meine Ausrüstung" narrow><p class="mu">Tippe an, was du nutzen kannst. Dein Plan nimmt nur, was da ist, und ersetzt den Rest.</p>
    ${kept ? html`<${Note} icon="history">Deine letzte Auswahl war noch nicht übernommen.<//>` : first && html`<${Note}>Vorausgefüllt aus deinem Profil, bitte prüfen. Nutzt du im Studio Ergometer, Laufband oder Crosstrainer, tippe sie mit an.<//>`}
    <${V.KitPick} e=${d.e} g=${d.g} on=${pick}/>
    <section class="col g12"><${Head} t="Das heißt für deinen Plan"/><div class="card ls">${V.kitSum(st, np).map(x => html`<${Item} key=${x.icon} icon=${x.icon} tone=${x.warn ? 'c-orange' : x.off ? '' : x.icon === 'bike' ? 'c-orange' : x.icon === 'swim' ? 'c-blue' : 'c-lime'} t=${x.t} s=${x.x}/>`)}</div><p class="sm mu">Tageslicht ist für Mitteleuropa geschätzt. Wetter und Öffnungszeiten kennt der Plan nicht.</p></section>
    <div class="stick"><${Btn} k="p" w disabled=${!ch} onClick=${go}>${ch ? 'Übernehmen' : 'Keine Änderungen'}<//></div><//>`;
  };

  /* ---------- Vorschau der Planänderungen ---------- */
  V.sheets.kitPlan = ({ p: { r, save }, close }) => {
    const [off, setOff] = useState([]),
      L = r.list,
      on = L.filter(x => !off.includes(x.id)),
      W = Object.entries(V.group(L, x => D.mon(x.from.date))).sort(V.by(x => x[0])),
      one = L.length > 1 && L.every(x => x.reason === L[0].reason) ? L[0].reason : '',
      t = D.mon(D.today()),
      [a, b] = r.min;
    return html`<${Sheet} t=${L.length ? 'So ändert sich dein Plan' : 'Deine Übungen ändern sich'} close=${close} foot=${L.length ? html`<${Btn} onClick=${() => save([])}>Nur speichern<//><${Btn} k="p" onClick=${() => save(on, off)}>${on.length ? (on.length === 1 ? '1 übernehmen' : `${on.length} übernehmen`) : 'So behalten'}<//>` : html`<${Btn} k="p" onClick=${() => save([])}>Übernehmen<//>`}>
    ${
      L.length > 0 &&
      html`<div class="col g6">${one && html`<p>${one}</p>`}<p class="mu">Wähle ab, was bleiben soll. ${a === b ? 'Deine geplante Zeit bleibt gleich.' : `Geplant sind dann ${F.hrs(b)} statt ${F.hrs(a)} in ${r.weeks} ${r.weeks === 1 ? 'Woche' : 'Wochen'}.`}</p></div>
      ${W.map(([m, l]) => html`<section key=${m} class="col"><h3 class="h3">${m === t ? 'Diese Woche' : m === D.add(t, 7) ? 'Nächste Woche' : `Woche ab ${F.dm(m)}`}</h3><div class="ls">${l.map(x => html`<${V.Change} key=${x.id} x=${one ? { ...x, reason: '' } : x} on=${!off.includes(x.id)} set=${v => setOff(v ? off.filter(o => o !== x.id) : [...off, x.id])}/>`)}</div></section>`)}`
    }
    ${r.ex.length > 0 && html`<section class="col g8"><h3 class="h3">${L.length ? 'Übungen in deinen Krafteinheiten' : 'In deinen nächsten Krafteinheiten'}</h3><div class="ls">${r.ex.slice(0, 10).map(([x, y]) => html`<div key=${x} class="row g8" style=${{ padding: '9px 0' }}><span class="f1 mu hy">${V.exName(x)}</span><${Icon} n="aright" s="16" c="mu2"/><span class="f1 md hy">${y ? V.exName(y) : 'entfällt'}</span></div>`)}</div>${r.ex.length > 10 && html`<p class="sm mu">Dazu ${r.ex.length - 10} weitere.</p>`}</section>`}
    ${r.own.length > 0 && html`<${Note} icon="user">${r.own.length === 1 ? 'Eine selbst angelegte Einheit bleibt' : `${r.own.length} selbst angelegte Einheiten bleiben`}, obwohl dafür etwas fehlt.<//>`}<//>`;
  };

  /* ---------- Einstieg im Trainingsplan ---------- */
  V.KitRow = ({ st }) => {
    const open = draft && draft.mode === st.mode,
      no = !st.profile.equip;
    return html`<button type="button" class="card t row g12" onClick=${() => nav.push('kit')}><span class="ic"><${V.KitArt} id="dumbbell" h=${22}/></span><span class="f1 col g2"><span class="md">${no ? 'Ausrüstung auswählen' : 'Meine Ausrüstung'}</span><span class="sm mu c2">${open ? 'Auswahl noch nicht übernommen' : V.kitText(st.profile)}</span></span><${Icon} n="right" s="18" c="mu2"/></button>`;
  };
})();
