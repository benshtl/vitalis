/* VITALIS – Mahlzeit beschreiben: ein Satz genügt, Mengen und Nährwerte werden geschätzt und eingetragen.
   In Claude schätzt Claude mit den festen Richtwerten als Anhalt. Ohne KI rechnet VITALIS allein mit den Richtwerten (engine-food.js). */
(() => {
  const { useState, useEffect, useRef } = React,
    { html, ui, F, D, U, nav } = V,
    { Icon, Btn, IB, Item, Sheet, Seg, Note } = ui;
  const SLOTS = [
      ['b', 'Früh'],
      ['l', 'Mittag'],
      ['d', 'Abend'],
      ['s', 'Snack'],
    ],
    MAXK = 8000,
    kc = x => F.n(V.round(U.e(x), 5)),
    find = (st, d, id) => V.dayFood(st, d).items.find(x => x.id === id),
    /** Vorschlag für die Mahlzeit: aus dem Text, heute nach Uhrzeit, beim Nachtragen das Abendessen */
    slot = (t, d) => V.mealHint(t).slot || (d === D.today() ? V.nowMeal() : 'd'),
    /** „2 Stück, etwa 420 g“, „2 × 500 ml“ oder „etwa 90 g“ */
    amt = (x, fx) => {
      const e = x.ml ? ' ml' : ' g',
        g = x.g * fx,
        G = F.n(fx === 1 ? g : V.round(g, g >= 100 ? 10 : 5)) + e;
      if (x.q && x.u) return `${V.qty(x.q, x.u)}, etwa ${G}`;
      if (x.q && x.q !== 1) return `${V.qty(x.q)} ${F.n(V.round(g / x.q, 5))}${e}`;
      return 'etwa ' + G;
    };

  /* ---------- Auftrag: läuft weiter, auch wenn man inzwischen etwas anderes ansieht ---------- */
  const subs = new Set();
  let J = { busy: false, t: '', er: null, quick: false, last: null },
    ctl = null,
    asked = false, // die erste Anfrage kann auf die Erlaubnis der Person warten
    draft = '';
  const set = x => {
    J = { ...J, ...x };
    subs.forEach(f => f());
  };
  const useJob = () =>
    React.useSyncExternalStore(
      f => (subs.add(f), () => subs.delete(f)),
      () => J,
    );
  const WHY = {
    not_granted: 'Der Zugriff auf Claude wurde nicht erlaubt.',
    sampling_disabled: 'Claude ist für dieses Konto nicht verfügbar.',
    rate_limited: 'Dein Nutzungslimit ist erreicht oder es sind gerade zu viele Anfragen unterwegs.',
    session_expired: 'Deine Claude-Sitzung ist abgelaufen.',
    refused: 'Claude hat darauf nicht geantwortet.',
    invalid_json: 'Die Antwort von Claude war unvollständig.',
  };
  /**
   * Beschreibung schätzen und eintragen. o: { d, meal, id }, mit id wird dieser Eintrag neu geschätzt.
   * Ergebnis: { d, id }, sonst null. Der Grund steht dann in J.er.
   */
  const run = async (text, o = {}) => {
    const t = String(text || '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 500),
      no = (er, quick) => {
        set({ busy: false, er, quick: !!quick });
        return null;
      };
    if (J.busy) return null;
    if (!/[a-zà-ÿ]{2}/i.test(t)) return no('Schreibe kurz auf, was du gegessen hast.');
    const mode = V.st.mode,
      h = V.mealHint(t),
      today = D.today(),
      d0 = o.d || today,
      d = o.id || h.day == null || d0 !== today ? d0 : D.add(today, h.day),
      meal = o.meal || slot(t, d0),
      g = V.guess(t, V.st);
    let r = null,
      by = 'ki',
      why = null;
    set({ busy: true, t, er: null, quick: false });
    if (!V.ai.state.ready) await V.ai.state.wait;
    if (V.ai.on()) {
      const c = (ctl = new AbortController());
      let late = false;
      const tm = setTimeout(
        () => {
          late = true;
          c.abort();
        },
        asked ? 45000 : 120000,
      );
      try {
        r = await V.ai.eaten(t, g, c.signal);
        asked = true;
      } catch (e) {
        if (c.signal.aborted && !late) return no(null);
        why = late ? 'Claude hat nicht rechtzeitig geantwortet.' : WHY[e && e.code] || 'Claude war gerade nicht erreichbar.';
      } finally {
        clearTimeout(tm);
        ctl = null;
      }
      if (r && r.none)
        return no('Darin habe ich nichts zu essen oder zu trinken erkannt. Beschreibe die Speisen, zum Beispiel „Schnitzel mit Pommes“.', true);
    }
    if (!r) {
      by = 'tab';
      if (!g.parts.length)
        return no(
          `${why ? why + ' Ohne KI' : 'Hier'} kenne ich diese Beschreibung nicht${g.miss.length ? ` („${g.miss.slice(0, 2).join('“, „')}“)` : ''}. Nenne die Speisen möglichst einfach, oder trage die Werte selbst ein.`,
          true,
        );
      r = { parts: g.parts, miss: g.miss };
    }
    if (V.st.mode !== mode) return no(null);
    const it = { kind: 'quick', est: 1, by, txt: t, name: V.mealTitle(t, r.parts, r.name), parts: r.parts, fx: 1 };
    if (r.miss && r.miss.length) it.miss = r.miss.slice(0, 5);
    if (r.note) it.note = r.note;
    it.n = V.estSum(it);
    if (!(it.n.kcal <= MAXK)) return no(`Das wären ${kc(it.n.kcal)} ${U.el}, zu viel für eine Mahlzeit. Prüfe die Mengen in deiner Beschreibung.`);
    let id = o.id;
    const ok = V.mut(
      ['food'],
      n => {
        const x = (n.food.days[d] = n.food.days[d] || { items: [], water: 0 });
        if (id) {
          const k = x.items.findIndex(q => q.id === id);
          if (k < 0) return false;
          const { meal: m, planId } = x.items[k];
          x.items[k] = { id, meal: m, ...(planId ? { planId } : {}), ...it };
        } else {
          id = V.uid('i');
          x.items.push({ id, meal, ...it });
        }
      },
      o.id ? { toast: 'Neu geschätzt' } : {},
    );
    set({ busy: false, er: null, quick: false, last: { id, why } });
    return ok === false ? null : { d, id };
  };
  const stop = () => ctl && ctl.abort();

  /** Wo sich die Person gerade befindet, um das Ergebnis nur dort zu öffnen, wo sie es erwartet */
  const place = () => [nav.s.tab, nav.s.sub[nav.s.tab], nav.s.stack.length, !!nav.s.coach, nav.s.sheets.map(x => x.k).join()].join('|');
  const go = async (text, o) => {
    const at = place(),
      r = await run(text, o),
      here = place() === at;
    if (!r) {
      if (!here && J.er) {
        V.toast(J.er, { ms: 6000 });
        set({ er: null });
      }
      return false;
    }
    const i = find(V.st, r.d, r.id);
    if (here && i && !o.id) {
      nav.closeAll();
      nav.sheet('foodItem', { d: r.d, id: r.id, fresh: 1 });
    } else if (i && !o.id) V.toast(`${i.name}: etwa ${kc(i.n.kcal)} ${U.el} eingetragen`, { undo: true });
    else if (here && o.id) nav.close();
    return true;
  };

  /* ---------- Eingabe ---------- */
  const Input = ({ t, on, send, round, to }) => {
    const j = useJob(),
      ai = V.useAI(),
      ta = useRef(null),
      val = j.busy ? j.t : t;
    useEffect(() => {
      const e = ta.current;
      e.style.height = 'auto';
      e.style.height = Math.min(150, Math.max(round ? 0 : 88, e.scrollHeight)) + 'px';
    }, [val]);
    return html`<div class="col g10"><div class="dsc"><textarea ref=${ta} class="inp" rows="2" maxLength="500" enterKeyHint="send" aria-label="Was hast du gegessen?" placeholder="z. B. 2 Gänsekeulen mit 3 Klößen und Bratensoße" value=${val} readOnly=${j.busy} onChange=${e => {
      on(e.target.value);
      if (j.er) set({ er: null });
    }} onKeyDown=${e => {
      if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
        e.preventDefault();
        send();
      }
    }}></textarea>${round && html`<button type="button" class="aib" aria-label="Schätzen und eintragen" disabled=${j.busy || !t.trim()} onClick=${send}><${Icon} n="aup" s="23" w="2.3"/></button>`}</div>${
      j.busy
        ? html`<div class="row sb g10" role="status"><span class="row g10 sm mu"><span class="think"><i></i><i></i><i></i><i></i><i></i></span>${ai.on ? 'Claude schätzt die Nährwerte' : 'Einen Moment'}</span>${ai.on && html`<button type="button" class="sm md li" style=${{ minHeight: 36 }} onClick=${stop}>Abbrechen</button>`}</div>`
        : j.er
          ? html`<div class="col g8"><p class="sm rd" role="alert">${j.er}</p>${j.quick && html`<${Btn} sm icon="bolt" onClick=${() => nav.sheet('quickFood', { ...to, done: () => nav.closeAll() })}>Schnelleintrag<//>`}</div>`
          : html`<p class="sm mu">${ai.on ? 'Ohne Wiegen: Claude schätzt Mengen und Nährwerte und trägt sie ein.' : 'Ohne Wiegen: VITALIS schätzt mit üblichen Portionen und trägt die Werte ein.'}</p>`
    }</div>`;
  };
  /** Karte im Tagebuch */
  V.Describe = ({ d }) => {
    const [t, setT] = useState(draft),
      [m, setM] = useState(null),
      j = useJob(),
      on = v => {
        draft = v;
        setT(v);
      },
      meal = m || slot(t, d),
      send = async () => {
        if (t.trim() && (await go(t, { d, meal: m }))) {
          on('');
          setM(null);
        }
      };
    return html`<section class="card col g12"><h2 class="h3">Was hast du gegessen?</h2><${Input} t=${t} on=${on} send=${send} round to=${{ d, meal }}/>${t.trim() && !j.busy && html`<${Seg} label="Mahlzeit" v=${meal} on=${setM} o=${SLOTS}/>`}</section>`;
  };
  /** Zuletzt beschriebene Mahlzeiten, jede einmal */
  const recent = st => {
    const m = new Map();
    for (const d of Object.keys(st.food.days).sort().slice(-60).reverse())
      for (const i of [...st.food.days[d].items].reverse()) if (i.parts && !m.has(i.name.toLowerCase())) m.set(i.name.toLowerCase(), i);
    return [...m.values()].slice(0, 5);
  };
  V.sheets.describe = ({ p, close }) => {
    const st = V.useSt(),
      j = useJob(),
      ai = V.useAI(),
      [t, setT] = useState(p.text || ''),
      [m, setM] = useState(p.meal || null),
      d = p.d || D.today(),
      meal = m || slot(t, d),
      R = p.id ? [] : recent(st),
      send = () => t.trim() && go(t, { d, meal: m, id: p.id });
    useEffect(() => {
      if (!J.busy) set({ er: null });
      if (p.auto && !J.busy) send();
    }, []);
    return html`<${Sheet} t=${p.id ? 'Beschreibung ändern' : 'Mahlzeit beschreiben'} close=${close} foot=${html`<${Btn} k="p" disabled=${j.busy || !t.trim()} onClick=${send}>${j.busy ? 'Wird geschätzt …' : p.id ? 'Neu schätzen' : 'Schätzen und eintragen'}<//>`}>${!p.id && html`<${Seg} label="Mahlzeit" v=${meal} on=${setM} o=${SLOTS}/>`}<${Input} t=${t} on=${setT} send=${send} to=${{ d, meal }}/>${p.id && html`<p class="sm mu">Die neue Schätzung ersetzt diesen Eintrag.</p>`}${
      R.length > 0 &&
      html`<section class="col g4"><h3 class="h3">Zuletzt beschrieben</h3><div class="ls">${R.map(
        i =>
          html`<${Item} key=${i.id} tight t=${i.name} s=${`etwa ${kc(i.n.kcal)} ${U.el}, ${F.n(i.n.p)} g Protein`} onClick=${() => {
            const { id, planId, ...x } = i;
            nav.closeAll();
            V.act.eat(d, [{ ...x, meal }]);
          }}><${Icon} n="plus" s="19" c="mu2"/><//>`,
      )}</div></section>`
    }<//>`;
  };

  /* ---------- Ergebnis ansehen und anpassen ---------- */
  const nextQ = (q, s) =>
      s < 0 ? (q <= 0.5 ? 0 : q <= 1 ? 0.5 : q > 20 ? q - 5 : Math.ceil(q) - 1) : q < 1 ? 1 : q >= 20 ? q + 5 : Math.floor(q) + 1,
    nextG = (g, s) => Math.max(0, Math.round((g + s * (g > 300 || (s > 0 && g === 300) ? 50 : g >= 100 ? 20 : g >= 40 ? 10 : 5)) / 5) * 5);
  V.EstItem = ({ p, i, close }) => {
    const st = V.useSt(),
      j = useJob(),
      ai = V.useAI(),
      fx = i.fx || 1,
      upd = (fn, o = { undo: false }) =>
        V.mut(
          ['food'],
          n => {
            const q = n.food.days[p.d].items.find(x => x.id === p.id);
            fn(q);
            q.n = V.estSum(q);
          },
          o,
        ),
      step = (k, s) => {
        const x = i.parts[k],
          v = x.q ? nextQ(x.q, s) : nextG(x.g, s);
        upd(
          q => {
            if (v > 0) q.parts[k] = V.partTo(q.parts[k], x.q ? { q: v } : { g: v });
            else q.parts.splice(k, 1);
            q.name = V.partsTitle(q.parts);
          },
          v > 0 ? undefined : { toast: `${x.name.split(',')[0]} entfernt` },
        );
      },
      saved = st.lib.sets.some(s => s.name === i.name),
      why = j.last && j.last.id === i.id && j.last.why,
      exact = i.by === 'tab' && i.parts.every(x => x.exact);
    return html`<${Sheet} t=${i.name} close=${close} foot=${html`<${Btn} k="d" icon="trash" onClick=${() => {
      close();
      V.act.uneat(p.d, p.id);
    }}>Entfernen<//><${Btn} k="p" onClick=${close}>Fertig<//>`}>${p.fresh && html`<p class="row g8 md" role="status"><${Icon} n="check" s="20" c="li" w="2.4"/><span>Unter ${V.MEALS[i.meal][0]}${p.d === D.today() ? '' : `, ${F.rel(p.d)},`} eingetragen</span></p>`}<${V.NBox} n=${i.n}/>
    <p class="sm mu">${exact ? 'Nach deinen Gewichtsangaben gerechnet, mit durchschnittlichen Nährwerten.' : `Ohne Wiegen sind 20 bis 30\u00a0% Abweichung normal, realistisch sind etwa ${F.n(V.round(U.e(i.n.kcal * 0.75), 50))} bis ${F.n(V.round(U.e(i.n.kcal * 1.25), 50))} ${U.el}.`}</p><div class="fd"><span class="lb">Deine Portion war</span><${Seg} label="Deine Portion war" v=${fx} on=${v => upd(q => (q.fx = v))} o=${[
      [0.75, 'Kleiner'],
      [1, 'Wie geschätzt'],
      [1.3, 'Größer'],
    ]}/></div>
    <section class="col g4"><h3 class="h3">Bestandteile</h3><div class="ls">${i.parts.map((x, k) => {
      const nm = x.name.split(',')[0];
      return html`<div key=${k + x.name} class="row g10" style=${{ padding: '9px 0' }}><span class="f1 col g2"><span class="md c2">${x.name}</span><span class="sm mu">${amt(x, fx)}, ${kc(x.n.kcal * fx)} ${U.el}</span>${x.like && html`<span class="xs mu2">gerechnet wie ${x.like}</span>`}</span><span class="row g6 pm"><${IB} n="minus" s="18" f label=${`${nm}: weniger`} disabled=${i.parts.length === 1 && !((x.q ? nextQ(x.q, -1) : nextG(x.g, -1)) > 0)} onClick=${() => step(k, -1)}/><${IB} n="plus" s="18" f label=${`${nm}: mehr`} onClick=${() => step(k, 1)}/></span></div>`;
    })}</div></section>
    ${i.miss && i.miss.length > 0 && html`<${Note} icon="alert" t="or">Nicht mitgerechnet, weil nicht erkannt: ${i.miss.map(x => `„${x}“`).join(', ')}.<//>`}${i.note && html`<${Note}>${i.note}<//>`}
    <${Note} icon=${i.by === 'ki' ? 'spark' : 'info'}>${why ? why + ' ' : ''}${i.by === 'ki' ? 'KI-Schätzung von Claude aus deiner Beschreibung.' : 'Ohne KI geschätzt, mit üblichen Portionen und Nährwerten aus dem Bundeslebensmittelschlüssel.'}${i.txt && i.txt.toLowerCase() !== i.name.toLowerCase() ? ` Beschreibung: „${i.txt}“` : ''}<//>
    <${Seg} label="Mahlzeit" v=${i.meal} on=${v => upd(q => (q.meal = v))} o=${SLOTS}/>
    <div class="row wrap g8"><${Btn} sm class="f1" icon="edit" onClick=${() => nav.sheet('describe', { d: p.d, id: p.id, text: i.txt || i.name })}>Beschreibung ändern<//><${Btn} sm icon=${saved ? 'check' : 'bookmark'} disabled=${saved} onClick=${() => {
      const { id, meal, planId, ...x } = i;
      V.mut(
        ['lib'],
        n => {
          n.lib.sets.unshift({ id: V.uid('ms'), name: i.name, items: [x] });
        },
        { toast: 'Unter „Eigene“ gespeichert' },
      );
    }}>${saved ? 'Gemerkt' : 'Merken'}<//></div>${
      i.by === 'tab' &&
      ai.on &&
      html`<${Btn} sm icon="spark" disabled=${j.busy} onClick=${() => run(i.txt || i.name, { d: p.d, id: p.id })}>${j.busy ? 'Claude schätzt …' : 'Mit Claude neu schätzen'}<//>${j.er && !j.busy && html`<p class="sm rd" role="alert">${j.er}</p>`}`
    }<//>`;
  };
})();
