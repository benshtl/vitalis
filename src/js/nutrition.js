/* VITALIS – Ernährung: Tagebuch, Lebensmittel, Rezepte, Wochen-Essensplan, Einkaufsliste, Vorrat */
(() => {
  const { useState, useMemo, useRef } = React,
    { html, ui, F, D, U, nav } = V,
    { Icon, Btn, IB, Item, Pill, Big, Head, Ticks, Sheet, Page, Seg, Chips } = ui;
  const SL = ['b', 'l', 'd', 's'],
    nowMeal = () => {
      const m = V.now().getHours() * 60 + V.now().getMinutes();
      return m < 630 ? 'b' : m < 870 ? 'l' : m < 1050 ? 's' : 'd';
    },
    mealO = SL.map(k => [k, V.MEALS[k][0]]);
  V.nowMeal = nowMeal;
  const kc = x => F.n(U.e(x)),
    px = x => F.n(x, 2) + (x === 1 ? ' Portion' : ' Portionen');
  const DateNav = ({ d, set }) =>
    html`<div class="row sb g8"><${IB} n="left" f label="Vorheriger Tag" onClick=${() => set(D.add(d, -1))}/><button type="button" class="col ctr f1" onClick=${() => set(D.today())}><span class="h3">${F.rel(d)}</span>${F.rel(d) !== F.wdm(d) && html`<span class="sm mu">${F.wdm(d)}</span>`}</button><${IB} n="right" f label="Nächster Tag" onClick=${() => set(D.add(d, 1))}/></div>`;

  /* ---------- Tagebuch ---------- */
  const Diary = ({ st }) => {
    const [d, setD] = useState(D.today()),
      T = V.targets(st, d),
      E = V.eaten(st, d),
      F0 = V.dayFood(st, d),
      left = T.kcal - E.kcal,
      est = V.nSum(F0.items.filter(i => i.est).map(i => i.n)).kcal,
      plan = V.mealDay(st, d).filter(m => !m.done),
      fav = st.lib.fav,
      w7 = D.range(D.add(d, -6), 7).map(x => ({
        l: F.wd(x),
        full: F.wdm(x),
        v: st.food.days[x] && st.food.days[x].items.length ? U.e(V.eaten(st, x).kcal) : null,
        dim: x === D.today() && d === x,
      })),
      av = V.avg(w7.slice(0, 6), x => x.v);
    void fav;
    return html`<div class="col g20"><${DateNav} d=${d} set=${setD}/>
    <section class="card col g16"><div class="row top sb g12"><div class="col g2"><span class="sm mu">${left >= 0 ? 'Noch übrig' : 'Über dem Ziel'}</span><${Big} v=${kc(Math.abs(left))} u=${U.el} c="n1"/><span class="sm mu">${kc(E.kcal)} von ${kc(T.kcal)} ${U.el} gegessen${est > 0 && html`<br/>davon etwa ${F.n(V.round(U.e(est), 5))} geschätzt`}</span></div><button type="button" class="pill a fn" style=${{ height: 32 }} onClick=${() => nav.sheet('targets', { d })}>${T.typeName}<${Icon} n="info" s="15"/></button></div><${Ticks} l p=${(E.kcal / T.kcal) * 100} c=${E.kcal > T.kcal * 1.08 ? 'orange' : 'c-lime'} label="Kalorien"/><div class="row g12"><${V.Macro} l="Protein" v=${E.p} t=${T.p} c="c-lime"/><${V.Macro} l="Kohlenhydrate" v=${E.c} t=${T.c} c="blue"/><${V.Macro} l="Fett" v=${E.f} t=${T.f} c="orange"/></div></section>
    <${V.Describe} d=${d}/>
    ${
      T.tr.min >= 90 &&
      html`<button type="button" class="card t row g12" onClick=${() => {
        const s = T.tr.plan.find(x => x.dur >= 75);
        if (s) nav.push('session', { id: s.id });
      }}><span class="ic c-orange"><${Icon} n="bolt"/></span><span class="f1 col g2"><span class="md">Heute stehen ${F.dur(T.tr.min)} an</span><span class="sm mu">Kohlenhydrate vor, während und nach der Einheit einplanen.</span></span></button>`
    }
    ${SL.map(k => {
      const I = F0.items.filter(i => i.meal === k),
        P = plan.filter(m => m.slot === k),
        s = V.nSum(I.map(i => i.n));
      return html`<section key=${k} class="col g8"><div class="row sb g8"><h2 class="h3">${V.MEALS[k][0]}</h2><span class="row g6">${I.length > 0 && html`<span class="sm mu tn">${kc(s.kcal)} ${U.el}</span>`}<button type="button" class="ib f" style=${{ width: 40, height: 36 }} aria-label=${V.MEALS[k][0] + ' hinzufügen'} onClick=${() => nav.sheet('addFood', { d, meal: k })}><${Icon} n="plus" s="19"/></button></span></div>${
        (I.length > 0 || P.length > 0) &&
        html`<div class="card ls">${I.map(i => {
          const r = i.kind === 'recipe' && V.recipe(st, i.ref);
          return html`<button key=${i.id} type="button" class="it" onClick=${() => nav.sheet('foodItem', { d, id: i.id })}>${r ? html`<${ui.RImg} r=${r}/>` : null}<span class="f1 col g2"><span class="md c2">${i.name}</span><span class="sm mu">${i.g ? F.n(i.g) + (i.ml ? ' ml' : ' g') + ', ' : i.x ? px(i.x) + ', ' : i.est ? 'geschätzt, ' : ''}${F.n(i.n.p)} g Protein</span></span><span class="tn fn">${kc(i.n.kcal)}</span></button>`;
        })}${P.map(m => html`<div key=${m.id} class="row g12" style=${{ padding: '10px 0' }}><${ui.RImg} r=${m.rec} style=${{ opacity: 0.62 }}/><button type="button" class="f1 col g2" onClick=${() => nav.push('recipe', { id: m.r, x: m.x })}><span class="md mu c2">${m.rec.name}</span><span class="sm mu2">Geplant, ${px(m.x)}, ${kc(m.n.kcal)} ${U.el}</span></button><${ui.Check} v=${false} label=${m.rec.name + ' als gegessen eintragen'} on=${() => eatPlan(d, m)}/></div>`)}</div>`
      }${I.length > 1 && html`<button type="button" class="sm md mu" style=${{ minHeight: 34, alignSelf: 'flex-start' }} onClick=${() => nav.sheet('saveMeal', { d, meal: k })}>Als eigene Mahlzeit speichern</button>`}</section>`;
    })}
    <section class="card"><${V.WaterRow} st=${st} d=${d} T=${T}/><div class="row wrap g8 mt12">${[200, 330, 500].map(x => html`<button key=${x} type="button" class="ch sm" onClick=${() => V.act.water(d, x)}>+${x} ml</button>`)}</div></section>
    <${Micros} st=${st} E=${E} T=${T} any=${F0.items.length > 0} gap=${F0.items.some(i => i.kind === 'quick')}/>
    <${ui.ChartCard} t="Letzte sieben Tage" v=${av ? F.n(av) : '–'} u=${av ? `${U.el} im Schnitt` : ''} data=${w7} series=${[{ name: 'Gegessen', c: 'c-lime', type: 'bar' }]} goal=${{ v: U.e(T.kcal), l: `Ziel heute ${kc(T.kcal)}` }} fmt=${x => F.n(x)} h=${170}/></div>`;
  };
  const eatPlan = (d, m) =>
    V.act.eat(d, [{ meal: m.slot, kind: 'recipe', ref: m.r, x: m.x, name: m.rec.name, n: m.n, planId: m.id }], { planId: m.id });
  const Micros = ({ st, E, T, any, gap }) => {
    const [o, setO] = useState(false),
      i = st.profile.sex === 'm' ? 3 : 4;
    return html`<section class="card col g14" style=${{ gap: 14 }}><button type="button" class="row sb g8" aria-expanded=${o} onClick=${() => setO(!o)}><span class="h3">Ballaststoffe und Mikronährstoffe</span><${Icon} n=${o ? 'up' : 'down'} s="19" c="mu2"/></button><div class="col g6"><div class="row sb sm"><span class="mu">Ballaststoffe</span><span class="tn"><span class="md">${F.n(E.fi)}</span><span class="mu2"> / ${T.fi} g</span></span></div><${Ticks} s p=${(E.fi / T.fi) * 100}/></div>${o && html`<div class="grid2" style=${{ gap: '14px 18px' }}>${V.MICROS.map(m => html`<div key=${m[0]} class="col g6"><div class="row sb sm"><span class="mu">${m[1]}</span><span class="tn">${Math.round((E[m[0]] / m[i]) * 100)}\u00a0%</span></div><${Ticks} s p=${(E[m[0]] / m[i]) * 100} c="blue" label=${m[1]}/><span class="xs mu2 tn">${F.n(E[m[0]], m[0] === 'fe' || m[0] === 'b12' || m[0] === 'vd' || m[0] === 'zn' ? 1 : 0)} / ${F.n(m[i])} ${m[2]}</span></div>`)}</div><p class="xs mu2">Bezogen auf Referenzwerte der DGE für Erwachsene. Gerundete Richtwerte aus Nährwerttabellen, kein Ersatz für eine Blutuntersuchung.${any ? '' : ' Noch keine Mahlzeit eingetragen.'}</p>${gap && html`<p class="xs mu2">Geschätzte Mahlzeiten und Schnelleinträge enthalten keine Mikronährstoffe, die Werte liegen deshalb zu niedrig.</p>`}`}</section>`;
  };

  /* ---------- Eintragen ---------- */
  const cnt = I => {
    const n = I.reduce((s, i) => s + (i.parts ? i.parts.length : 1), 0);
    return n === 1 ? '1 Bestandteil' : n + ' Bestandteile';
  };
  V.sheets.addFood = ({ p, close }) => {
    const st = V.useSt(),
      [q, setQ] = useState(''),
      [meal, setMeal] = useState(p.meal || nowMeal()),
      [tab, setTab] = useState('find'),
      ai = V.useAI(),
      d = p.d || D.today(),
      Q = q.trim().toLowerCase(),
      foods = [...st.lib.foods, ...V.FOODS],
      rec = useMemo(() => {
        const m = new Map(),
          days = Object.keys(st.food.days).sort().slice(-21).reverse();
        for (const x of days) for (const i of st.food.days[x].items) if (i.ref && !m.has(i.ref)) m.set(i.ref, i);
        return [...m.values()].slice(0, 12);
      }, [st.food]);
    const hit = Q
        ? [
            ...V.allRecipes(st)
              .filter(r => r.name.toLowerCase().includes(Q))
              .slice(0, 6)
              .map(r => ({ r })),
            ...foods
              .filter(f => f.name.toLowerCase().includes(Q))
              .sort(V.by(f => (f.name.toLowerCase().startsWith(Q) ? 0 : 1) + f.name))
              .slice(0, 25)
              .map(f => ({ f })),
          ]
        : [],
      pickF = f => nav.sheet('portion', { f: f.id, d, meal, done: close }),
      pickR = r => nav.sheet('portion', { r: r.id, d, meal, done: close }),
      pick = p.meal || meal !== nowMeal() ? meal : null, // nur eine bewusst gewählte Mahlzeit geht vor dem, was im Text steht
      says = Q.length > 5 && /\s|\d/.test(Q); // klingt nach einer Beschreibung, nicht nach einem Lebensmittel
    const Row = ({ f, r }) =>
      f
        ? html`<${Item} tight t=${f.name} s=${`${f.porName}, ${F.n(f.por)} ${f.cat === 'drink' ? 'ml' : 'g'}: ${kc((f.kcal * f.por) / 100)} ${U.el}, ${F.n((f.p * f.por) / 100)} g Protein`} onClick=${() => pickF(f)}><${Icon} n="plus" s="19" c="mu2"/><//>`
        : html`<button type="button" class="it" onClick=${() => pickR(r)}><${ui.RImg} r=${r}/><span class="f1 col g2"><span class="md c2">${r.name}</span><span class="sm mu">1 Portion: ${kc(r.n.kcal)} ${U.el}, ${F.n(r.n.p)} g Protein</span></span><${Icon} n="plus" s="19" c="mu2"/></button>`;
    return html`<${Sheet} t="Eintragen" close=${close}><${Seg} label="Mahlzeit" v=${meal} on=${setMeal} o=${[
      ['b', 'Früh'],
      ['l', 'Mittag'],
      ['d', 'Abend'],
      ['s', 'Snack'],
    ]}/><div class="iu"><input class="inp" type="search" autoComplete="off" placeholder="Lebensmittel oder Rezept" aria-label="Lebensmittel oder Rezept suchen" value=${q} onChange=${e => setQ(e.target.value)}/><span><${Icon} n="search" s="19"/></span></div>${Q && (says || !hit.length) ? html`<${Item} icon="edit" t=${`„${q.trim()}“ schätzen`} s="Ohne Wiegen, wird direkt eingetragen" onClick=${() => nav.sheet('describe', { d, meal: pick, text: q, auto: 1 })}><${Icon} n="right" s="18" c="mu2"/><//>` : ''}
    ${!Q && html`<button type="button" class="ch g10" style=${{ minHeight: 56, width: '100%', textAlign: 'left' }} onClick=${() => nav.sheet('describe', { d, meal: pick })}><${Icon} n="edit" s="21"/><span class="col" style=${{ alignItems: 'flex-start' }}><span>Mahlzeit beschreiben</span><span class="xs mu" style=${{ fontWeight: 450 }}>Ohne Wiegen, z. B. im Restaurant</span></span></button>`}
    <div class="grid3">${[['barcode', 'Barcode', () => nav.sheet('barcode', { d, meal, done: close })], ['bolt', 'Schnell', () => nav.sheet('quickFood', { d, meal, done: close })], ...(ai.images ? [['camera', 'Foto (KI)', () => nav.sheet('photoFood', { d, meal, done: close })]] : [['plus', 'Eigenes', () => nav.sheet('foodForm', { d, meal, done: close })]])].map(x => html`<button key=${x[1]} type="button" class="ch" style=${{ flexDirection: 'column', gap: 3, minHeight: 60, justifyContent: 'center', fontSize: 13.5 }} onClick=${x[2]}><${Icon} n=${x[0]} s="21"/>${x[1]}</button>`)}</div>
    ${
      Q
        ? hit.length
          ? html`<div class="ls">${hit.map(h => html`<${Row} key=${(h.f || h.r).id} ...${h}/>`)}</div>`
          : html`<${ui.Empty} icon="search" t=${`Nichts gefunden zu „${q}“`} x="Lege es einmal selbst an, dann ist es dauerhaft verfügbar." a="Eigenes Lebensmittel" onA=${() => nav.sheet('foodForm', { name: q, d, meal, done: close })}/>`
        : html`<${Seg} label="Liste" v=${tab} on=${setTab} o=${[
            ['find', 'Passend'],
            ['rec', 'Zuletzt'],
            ['own', 'Eigene'],
          ]}/>${
            tab === 'find'
              ? html`<div class="ls">${V.suggest(st, { kcal: Math.max(250, V.targets(st, d).kcal - V.eaten(st, d).kcal) * (meal === 's' ? 0.35 : 0.8), p: Math.max(0, V.targets(st, d).p - V.eaten(st, d).p) * 0.7 }, meal, 6, d).map(s => html`<${Row} key=${s.r.id} r=${s.r}/>`)}</div>`
              : tab === 'rec'
                ? rec.length
                  ? html`<div class="ls">${rec.map(i => {
                      const f = i.kind === 'food' && V.food(st, i.ref),
                        r = i.kind === 'recipe' && V.recipe(st, i.ref);
                      return (f || r) && html`<${Row} key=${i.ref} f=${f || undefined} r=${r || undefined}/>`;
                    })}</div>`
                  : html`<p class="sm mu">Was du einträgst, erscheint hier zum schnellen Wiederholen.</p>`
                : html`<div class="col g12">${
                    st.lib.foods.length + st.lib.recipes.length + st.lib.sets.length > 0
                      ? html`<div class="ls">${st.lib.sets.map(s => {
                          const n = V.nSum(s.items.map(i => i.n));
                          return html`<div key=${s.id} class="row g4"><${Item} icon="plate" t=${s.name} s=${`${cnt(s.items)}: ${kc(n.kcal)} ${U.el}, ${F.n(n.p)} g Protein`} onClick=${() => {
                            close();
                            V.act.eat(
                              d,
                              s.items.map(i => ({ ...i, meal })),
                              { toast: `${s.name} eingetragen` },
                            );
                          }}><${Icon} n="plus" s="19" c="mu2"/><//><${IB} n="trash" s="18" label=${s.name + ' löschen'} onClick=${() =>
                            V.mut(
                              ['lib'],
                              q => {
                                q.lib.sets = q.lib.sets.filter(x => x.id !== s.id);
                              },
                              { toast: 'Mahlzeit gelöscht' },
                            )}/></div>`;
                        })}${st.lib.recipes.map(r => html`<${Row} key=${r.id} r=${r}/>`)}${st.lib.foods.map(f => html`<${Row} key=${f.id} f=${f}/>`)}</div>`
                      : html`<p class="sm mu">Noch keine eigenen Lebensmittel oder Mahlzeiten.</p>`
                  }<div class="row g8"><${Btn} sm class="f1" icon="plus" onClick=${() => nav.sheet('foodForm', { d, meal, done: close })}>Lebensmittel<//><${Btn} sm class="f1" icon="plus" onClick=${() => {
                    close();
                    nav.push('recipeForm', {});
                  }}>Mahlzeit<//></div></div>`
          }`
    }<//>`;
  };
  /* Mehrere Einträge als eigene Mahlzeit zusammenfassen */
  V.sheets.saveMeal = ({ p, close }) => {
    const st = V.st,
      I = V.dayFood(st, p.d).items.filter(i => i.meal === p.meal),
      [t, setT] = useState(''),
      [er, setEr] = useState(null),
      save = () => {
        if (!t.trim()) return setEr('Bitte einen Namen eingeben.');
        close();
        V.mut(
          ['lib'],
          n => {
            n.lib.sets.unshift({ id: V.uid('ms'), name: t.trim(), items: I.map(({ id, meal, planId, ...x }) => x) });
          },
          { toast: 'Mahlzeit gespeichert' },
        );
      };
    return html`<${Sheet} t="Eigene Mahlzeit" close=${close} foot=${html`<${Btn} k="p" onClick=${save}>Speichern<//>`}><${ui.Text} l="Name" v=${t} on=${v => {
      setT(v);
      setEr(null);
    }} er=${er} placeholder=${'z. B. Mein ' + V.MEALS[p.meal][0]} maxLength="60"/><div class="ls">${I.map(i => html`<div key=${i.id} class="row sb g12" style=${{ padding: '9px 0' }}><span>${i.name}</span><span class="sm mu tn">${i.g ? F.n(i.g) + ' g' : i.x ? px(i.x) : ''}</span></div>`)}</div><${NBox} n=${V.nSum(I.map(i => i.n))}/><p class="sm mu">Du findest sie beim Eintragen unter „Eigene“.</p><//>`;
  };
  const NBox = (V.NBox = ({ n, flat }) =>
    html`<div class=${flat ? '' : 'card t'}><div class="grid4" style=${kc(n.kcal).length > 4 ? { gridTemplateColumns: 'minmax(0,1.45fr) repeat(3,minmax(0,1fr))' } : null}>${[
      [kc(n.kcal), U.el, 'Energie'],
      [F.n(n.p), 'g', 'Protein'],
      [F.n(n.c), 'g', 'Kohlenh.'],
      [F.n(n.f), 'g', 'Fett'],
    ].map(x => html`<div key=${x[2]} class="col g2"><span class="xs mu">${x[2]}</span><${Big} v=${x[0]} u=${x[1]} c="n4"/></div>`)}</div></div>`);
  V.sheets.portion = ({ p, close }) => {
    const st = V.st,
      f = p.f && V.food(st, p.f),
      r = p.r && V.recipe(st, p.r),
      [g, setG] = useState(f ? f.por : 1),
      [meal, setMeal] = useState(p.meal || nowMeal());
    if (!f && !r) return null;
    const n = f ? V.nOf(f, g || 0) : V.nScale(r.n, g || 0),
      ml = f && ['drink'].includes(f.cat),
      O = f
        ? [0.5, 1, 1.5, 2].map(k => [Math.round(f.por * k), k === 1 ? `1 ${f.porName}` : `${F.n(k, 1)} ×`])
        : [0.5, 0.75, 1, 1.5, 2].map(k => [k, F.n(k, 2)]);
    return html`<${Sheet} t=${(f || r).name} close=${close} foot=${html`<${Btn} k="p" disabled=${!g} onClick=${() => {
      close();
      V.act.eat(p.d, [
        { meal, kind: f ? 'food' : 'recipe', ref: (f || r).id, name: (f || r).name, ...(f ? { g, ...(ml ? { ml: 1 } : {}) } : { x: g }), n },
      ]);
      p.done && p.done();
    }}>Eintragen<//>`}>${r && html`<${ui.RImg} r=${r} style=${{ width: '100%', height: 168, borderRadius: 18 }}/>`}<div class="fd"><span class="lb">${f ? 'Menge' : 'Portionen'}</span><${ui.Step} v=${g} on=${setG} step=${f ? (f.por >= 100 ? 25 : 5) : 0.25} max=${f ? 3000 : 12} u=${f ? (ml ? 'ml' : 'g') : ''} dec=${2} label="Menge"/></div><${Chips} sm v=${g} on=${setG} o=${O}/><${NBox} n=${n}/><${Seg} label="Mahlzeit" v=${meal} on=${setMeal} o=${[
      ['b', 'Früh'],
      ['l', 'Mittag'],
      ['d', 'Abend'],
      ['s', 'Snack'],
    ]}/><//>`;
  };
  V.sheets.foodItem = ({ p, close }) => {
    const st = V.useSt(),
      i = V.dayFood(st, p.d).items.find(x => x.id === p.id);
    if (!i) return null;
    if (i.parts) return html`<${V.EstItem} p=${p} i=${i} close=${close}/>`;
    const k = i.g ? 'g' : i.x ? 'x' : null,
      upd = v =>
        V.mut(
          ['food'],
          n => {
            const q = n.food.days[p.d].items.find(x => x.id === p.id),
              f = i.kind === 'food' && V.food(st, i.ref),
              r = i.kind === 'recipe' && V.recipe(st, i.ref);
            q.n = f ? V.nOf(f, v) : r ? V.nScale(r.n, v) : V.nScale(q.n, v / q[k]);
            q[k] = v;
          },
          { undo: false },
        );
    return html`<${Sheet} t=${i.name} close=${close} foot=${html`<${Btn} k="d" icon="trash" onClick=${() => {
      close();
      V.act.uneat(p.d, p.id);
    }}>Entfernen<//><${Btn} k="p" onClick=${close}>Fertig<//>`}>${k && html`<div class="fd"><span class="lb">${k === 'g' ? 'Menge' : 'Portionen'}</span><${ui.Step} v=${i[k]} on=${v => v > 0 && upd(v)} step=${k === 'g' ? 10 : 0.25} min=${k === 'g' ? 1 : 0.25} max=${3000} u=${k === 'g' ? (i.ml ? 'ml' : 'g') : ''} dec=${2} label="Menge"/></div>`}<${NBox} n=${i.n}/><${Seg} label="Mahlzeit" v=${i.meal} on=${v =>
      V.mut(
        ['food'],
        n => {
          n.food.days[p.d].items.find(x => x.id === p.id).meal = v;
        },
        { undo: false },
      )} o=${[
      ['b', 'Früh'],
      ['l', 'Mittag'],
      ['d', 'Abend'],
      ['s', 'Snack'],
    ]}/>${
      i.kind === 'recipe' &&
      V.recipe(st, i.ref) &&
      html`<${Btn} icon="book" onClick=${() => {
        close();
        nav.push('recipe', { id: i.ref, x: i.x });
      }}>Rezept ansehen<//>`
    }<//>`;
  };
  V.sheets.quickFood = ({ p, close }) => {
    const [v, setV] = useState({ name: '', kcal: null, p: null, c: null, f: null }),
      [er, setEr] = useState({}),
      up = x => setV({ ...v, ...x }),
      save = () => {
        const k = v.kcal != null ? U.eIn(v.kcal) : (v.p || 0) * 4 + (v.c || 0) * 4 + (v.f || 0) * 9;
        if (!k || k <= 0) return setEr({ kcal: 'Kalorien oder Makros angeben.' });
        if (k > 6000) return setEr({ kcal: 'Dieser Wert ist zu hoch für eine Mahlzeit.' });
        close();
        V.act.eat(p.d, [
          {
            meal: p.meal || nowMeal(),
            kind: 'quick',
            name: v.name.trim() || 'Schnelleintrag',
            n: { ...V.nSum([]), kcal: Math.round(k), p: v.p || 0, c: v.c || 0, f: v.f || 0 },
          },
        ]);
        p.done && p.done();
      };
    return html`<${Sheet} t="Schnelleintrag" close=${close} foot=${html`<${Btn} k="p" onClick=${save}>Eintragen<//>`}><${ui.Text} l="Bezeichnung" r="freiwillig" v=${v.name} on=${x => up({ name: x })} placeholder="z. B. Kantine"/><div class="grid2"><${ui.Num} l="Energie" u=${U.el} v=${v.kcal} on=${x => up({ kcal: x })} dec=${0} er=${er.kcal}/><${ui.Num} l="Protein" u="g" v=${v.p} on=${x => up({ p: x })}/><${ui.Num} l="Kohlenhydrate" u="g" v=${v.c} on=${x => up({ c: x })}/><${ui.Num} l="Fett" u="g" v=${v.f} on=${x => up({ f: x })}/></div><p class="sm mu">Lässt du die Energie leer, wird sie aus den Makros berechnet.</p><//>`;
  };
  V.sheets.foodForm = ({ p, close }) => {
    const ai = V.useAI(),
      [v, setV] = useState({ name: p.name || '', por: 100, ...(p.vals || {}) }),
      [er, setEr] = useState({}),
      [bs, setBs] = useState(null),
      up = x => setV(q => ({ ...q, ...x })),
      save = () => {
        const e = {};
        if (!v.name.trim()) e.name = 'Bitte einen Namen eingeben.';
        if (v.kcal == null || v.kcal < 0 || v.kcal > 950) e.kcal = 'Wert zwischen 0 und 950 je 100 g.';
        const s = (v.p || 0) + (v.c || 0) + (v.f || 0) + (v.fi || 0);
        if (s > 102) e.p = 'Zusammen mehr als 100 g je 100 g.';
        if (!(v.por > 0)) e.por = 'Größer als 0.';
        setEr(e);
        if (Object.keys(e).length) return;
        const f = { id: V.uid('f'), name: v.name.trim(), cat: 'vorrat', por: v.por, porName: 'Portion', diet: v.diet || 'v', al: '', own: 1 };
        for (const k of V.NKEYS) f[k] = v[k] || 0;
        V.mut(
          ['lib'],
          n => {
            n.lib.foods.unshift(f);
            if (p.ean) n.lib.ean[p.ean] = f.id;
          },
          { toast: 'Lebensmittel gespeichert', undo: false },
        );
        close();
        if (p.d) nav.sheet('portion', { f: f.id, d: p.d, meal: p.meal, done: p.done });
      };
    const scan = async file => {
      setBs('Etikett wird gelesen …');
      try {
        const r = await V.ai.label(file);
        up(Object.fromEntries(Object.entries(r).filter(([, x]) => x != null && x !== '')));
        setBs('Werte übernommen. Bitte mit dem Etikett vergleichen.');
      } catch (e) {
        setBs(V.ai.msg(e));
      }
    };
    return html`<${Sheet} t="Eigenes Lebensmittel" close=${close} foot=${html`<${Btn} k="p" onClick=${save}>Speichern<//>`}>${p.ean && html`<${ui.Note} icon="barcode">Barcode ${p.ean} wird mit diesem Lebensmittel verknüpft und beim nächsten Scan erkannt.<//>`}${ai.images && html`<label class="btn w" style=${{ cursor: 'pointer' }}><${Icon} n="camera" s="20"/>Nährwerttabelle fotografieren (KI)<input type="file" accept="image/*" capture="environment" class="sr" onChange=${e => e.target.files[0] && scan(e.target.files[0])}/></label>`}${bs && html`<p class="sm mu" role="status">${bs}</p>`}<${ui.Text} l="Name" v=${v.name} on=${x => up({ name: x })} er=${er.name}/><p class="sm mu">Angaben je 100 g oder 100 ml</p><div class="grid2"><${ui.Num} l="Energie" u="kcal" dec=${0} v=${v.kcal} on=${x => up({ kcal: x })} er=${er.kcal}/><${ui.Num} l="Protein" u="g" v=${v.p} on=${x => up({ p: x })} er=${er.p}/><${ui.Num} l="Kohlenhydrate" u="g" v=${v.c} on=${x => up({ c: x })}/><${ui.Num} l="Fett" u="g" v=${v.f} on=${x => up({ f: x })}/><${ui.Num} l="Ballaststoffe" r="freiw." u="g" v=${v.fi} on=${x => up({ fi: x })}/><${ui.Num} l="Übliche Portion" u="g" dec=${0} v=${v.por} on=${x => up({ por: x })} er=${er.por}/></div><${Chips} l="Enthält" sm v=${v.diet || 'v'} on=${x => up({ diet: x })} o=${[
      ['v', 'Rein pflanzlich'],
      ['o', 'Milch, Ei, Honig'],
      ['f', 'Fisch'],
      ['m', 'Fleisch'],
    ]}/><//>`;
  };
  /* ---------- Barcode: Bild aufnehmen, Code lokal lesen, in der eigenen Liste suchen ---------- */
  const eanOk = c => {
    if (!/^(\d{8}|\d{12,13})$/.test(c)) return false;
    const a = c.padStart(13, '0').split('').map(Number),
      s = a.slice(0, 12).reduce((q, x, i) => q + x * (i % 2 ? 3 : 1), 0);
    return (10 - (s % 10)) % 10 === a[12];
  };
  V.eanOk = eanOk;
  const readCode = async file => {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      if (window.BarcodeDetector) {
        try {
          const r = await new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a'] }).detect(img);
          if (r[0]) return r[0].rawValue;
        } catch {
          /* weiter mit Bibliothek */
        }
      }
      if (!window.ZXing)
        await new Promise((ok, no) => {
          const s = document.createElement('script');
          s.src = V.WEB ? 'barcode.js' : 'https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js';
          s.onload = ok;
          s.onerror = () => no(new Error('Die Barcode-Erkennung konnte nicht geladen werden.'));
          document.head.append(s);
        });
      const Z = window.ZXing,
        h = new Map([
          [Z.DecodeHintType.TRY_HARDER, true],
          [Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.EAN_8, Z.BarcodeFormat.UPC_A]],
        ]);
      for (const max of [1200, 800, 1800])
        for (const rot of [0, 90]) {
          const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)),
            w = Math.round(img.naturalWidth * k),
            g = Math.round(img.naturalHeight * k),
            c = document.createElement('canvas');
          c.width = rot ? g : w;
          c.height = rot ? w : g;
          const x = c.getContext('2d');
          if (rot) {
            x.translate(g, 0);
            x.rotate(Math.PI / 2);
          }
          x.drawImage(img, 0, 0, w, g);
          try {
            const rd = new Z.MultiFormatReader();
            rd.setHints(h);
            return rd.decode(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(c)))).getText();
          } catch {
            /* nächster Versuch */
          }
        }
      return null;
    } finally {
      URL.revokeObjectURL(url);
    }
  };
  V.readCode = readCode;
  V.sheets.barcode = ({ p, close }) => {
    const [c, setC] = useState(''),
      [m, setM] = useState(null),
      [bz, setBz] = useState(false),
      look = code => {
        code = code.replace(/\D/g, '');
        setC(code);
        if (!eanOk(code)) return setM('Diese Nummer ist kein gültiger Barcode. Bitte prüfe die Ziffern.');
        const st = V.st,
          id = st.lib.ean[code];
        close();
        if (id && V.food(st, id)) nav.sheet('portion', { f: id, d: p.d, meal: p.meal, done: p.done });
        else {
          V.toast('Neuer Barcode. Einmal Werte eintragen, danach wird er erkannt.');
          nav.sheet('foodForm', { ean: code, d: p.d, meal: p.meal, done: p.done });
        }
      };
    const file = async f => {
      if (!f) return;
      setBz(true);
      setM(null);
      try {
        const r = await readCode(f);
        if (r) look(r);
        else setM('Kein Barcode erkannt. Halte die Kamera gerade und nah genug, oder tippe die Nummer ein.');
      } catch (e) {
        setM(e.message || 'Das Bild konnte nicht gelesen werden.');
      }
      setBz(false);
    };
    return html`<${Sheet} t="Barcode" close=${close}><label class="btn p w" style=${{ cursor: 'pointer', opacity: bz ? 0.6 : 1 }}><${Icon} n="camera" s="20"/>${bz ? 'Wird gelesen …' : 'Barcode fotografieren'}<input type="file" accept="image/*" capture="environment" class="sr" disabled=${bz} onChange=${e => file(e.target.files[0])}/></label><${ui.Text} l="Oder Nummer eingeben" v=${c} on=${v => {
      setC(v);
      setM(null);
    }} inputMode="numeric" placeholder="13 Ziffern unter dem Strichcode" er=${m}/><${Btn} disabled=${c.replace(/\D/g, '').length < 8} onClick=${() => look(c)}>Suchen<//><${ui.Note}>VITALIS fragt keine fremden Produktdatenbanken ab. Erkannt werden die Produkte, die du einmal selbst angelegt hast.<//><//>`;
  };
  /* Foto einer Mahlzeit: Schätzung durch Claude, Übernahme erst nach Prüfung */
  V.sheets.photoFood = ({ p, close }) => {
    const [im, setIm] = useState(null),
      [bz, setBz] = useState(false),
      [r, setR] = useState(null),
      [er, setEr] = useState(null),
      [h, setH] = useState(''),
      run = async f => {
        setIm(URL.createObjectURL(f));
        setBz(true);
        setEr(null);
        setR(null);
        try {
          setR(await V.ai.meal(f, h));
        } catch (e) {
          setEr(V.ai.msg(e));
        }
        setBz(false);
      };
    return html`<${Sheet} t="Mahlzeit per Foto" close=${close} foot=${
      r &&
      html`<${Btn} k="p" onClick=${() => {
        close();
        V.act.eat(p.d, [{ meal: p.meal || nowMeal(), kind: 'quick', name: r.name, est: 1, n: { ...V.nSum([]), ...r.n } }]);
        p.done && p.done();
      }}>Schätzung eintragen<//>`
    }><${ui.Text} l="Hinweis für die Schätzung" r="freiwillig" v=${h} on=${setH} placeholder="z. B. 200 g Reis, mit Öl gebraten"/><label class="btn p w" style=${{ cursor: 'pointer' }}><${Icon} n="camera" s="20"/>${im ? 'Neues Foto' : 'Foto aufnehmen'}<input type="file" accept="image/*" capture="environment" class="sr" disabled=${bz} onChange=${e => e.target.files[0] && run(e.target.files[0])}/></label>${im && html`<img src=${im} alt="Deine Mahlzeit" style=${{ width: '100%', maxHeight: 220, objectFit: 'cover', borderRadius: 18 }}/>`}${bz && html`<p class="row g10 mu"><span class="think"><i></i><i></i><i></i><i></i><i></i></span>Claude schaut sich das Foto an</p>`}${er && html`<p class="sm rd" role="alert">${er}</p>`}${
      r &&
      html`<div class="col g12"><h3 class="h3">${r.name}</h3><${NBox} n=${r.n}/><div class="grid2">${[
        ['kcal', 'Energie', 'kcal'],
        ['p', 'Protein', 'g'],
        ['c', 'Kohlenhydrate', 'g'],
        ['f', 'Fett', 'g'],
      ].map(
        x => html`<${ui.Num} key=${x[0]} l=${x[1]} u=${x[2]} dec=${0} v=${r.n[x[0]]} on=${v => setR({ ...r, n: { ...r.n, [x[0]]: v || 0 } })}/>`,
      )}</div>${r.note && html`<p class="sm mu">${r.note}</p>`}<${ui.Note} icon="spark">KI-Schätzung aus einem Foto. Abweichungen von 20 bis 30\u00a0% sind normal, passe die Werte bei Bedarf an.<//></div>`
    }<//>`;
  };
  /* ---------- Ziele erklären und anpassen ---------- */
  V.sheets.targets = ({ p, close }) => {
    const st = V.useSt(),
      T = V.targets(st, p.d || D.today()),
      P = st.profile,
      o = P.targets && P.targets.on,
      [v, setV] = useState(() => (o ? { ...P.targets } : { on: false, kcal: T.kcal, p: T.p, c: T.c, f: T.f })),
      sum = (v.p || 0) * 4 + (v.c || 0) * 4 + (v.f || 0) * 9,
      bad = v.on && (!v.kcal || v.kcal < Math.round(T.bmr) || v.kcal > 7000),
      save = x =>
        V.mut(
          ['profile'],
          n => {
            n.profile.targets = x;
          },
          { toast: x.on ? 'Eigene Ziele aktiv' : 'Berechnete Ziele aktiv' },
        );
    const R = [
      ['Grundumsatz', T.bmr, 'Mifflin-St.-Jeor-Formel aus Alter, Größe, Gewicht' + (P.sex ? '' : ', ohne Geschlechtsangabe gemittelt')],
      ['Alltag', T.neat, V.NEAT[P.activity || 'mid'][1]],
      ['Training', T.train, T.tr.min ? `${F.dur(T.tr.min)} geplant oder erledigt` : 'heute keine Einheit'],
      ['Zielanpassung', T.adj, T.why],
    ];
    return html`<${Sheet} t="So entsteht dein Ziel" close=${close}>${T.own ? html`<p class="mu">Du verwendest eigene Zielwerte. Sie gelten an jedem Tag gleich.</p>` : html`<div class="ls">${R.map(x => html`<div key=${x[0]} class="row sb g12" style=${{ padding: '10px 0' }}><div class="col g2 f1"><span class="md">${x[0]}</span><span class="sm mu">${x[2]}</span></div><span class="num n4 tn">${x[0] === 'Grundumsatz' ? kc(x[1]) : F.sign(V.round(U.e(x[1]), 1))}</span></div>`)}<div class="row sb" style=${{ padding: '12px 0' }}><span class="h3">Tagesziel</span><${Big} v=${kc(T.kcal)} u=${U.el} c="n3"/></div></div><p class="sm mu">Protein ${F.n(T.p / T.w, 1)} g, Kohlenhydrate ${F.n(T.c / T.w, 1)} g und Fett ${F.n(T.f / T.w, 1)} g pro kg Körpergewicht. Für einen ${T.typeName.replace(/tag$/i, 'tag')} liegen übliche Empfehlungen bei ${F.n(T.cRange[0], 1)} bis ${F.n(T.cRange[1], 1)} g Kohlenhydraten pro kg.</p>`}${T.notes.map(n => html`<${ui.Note} key=${n}>${n}<//>`)}
    <div class="card col g14" style=${{ gap: 14 }}><${ui.Toggle} l="Eigene Zielwerte" s="Statt der täglichen Berechnung" v=${v.on} on=${x => {
      setV({ ...v, on: x });
      if (!x && o) save({ ...v, on: false });
    }}/>${v.on && html`<div class="grid2"><${ui.Num} l="Energie" u=${U.el} dec=${0} v=${U.e(v.kcal)} on=${x => setV({ ...v, kcal: U.eIn(x) })} er=${bad ? `Mindestens ${kc(T.bmr)}, dein Grundumsatz.` : null}/><${ui.Num} l="Protein" u="g" dec=${0} v=${v.p} on=${x => setV({ ...v, p: x })}/><${ui.Num} l="Kohlenhydrate" u="g" dec=${0} v=${v.c} on=${x => setV({ ...v, c: x })}/><${ui.Num} l="Fett" u="g" dec=${0} v=${v.f} on=${x => setV({ ...v, f: x })}/></div>${v.kcal && Math.abs(sum - v.kcal) / v.kcal > 0.06 && html`<p class="sm or">Deine Makros ergeben ${kc(sum)} ${U.el}, das weicht vom Energieziel ab.</p>`}<${Btn} k="p" disabled=${bad} onClick=${() => save({ ...v })}>Eigene Ziele speichern<//>`}</div><p class="xs mu2">Schätzwerte für gesunde Erwachsene. Bei Erkrankungen, Schwangerschaft oder Essstörungen bitte ärztlich oder ernährungsfachlich beraten lassen.</p><//>`;
  };

  /* ---------- Rezepte ---------- */
  const RCard = (V.RCard = ({ r, sub, onClick }) =>
    html`<button type="button" class="rc" onClick=${onClick || (() => nav.push('recipe', { id: r.id }))}><${ui.RImg} r=${r} class=""/><span class="col g2"><span class="md c2" style=${{ lineHeight: 1.28 }}>${r.name}</span><span class="xs mu">${sub || `${kc(r.n.kcal)} ${U.el}, ${F.n(r.n.p)} g Protein, ${r.min} min`}</span></span></button>`);
  const Recipes = ({ st, pick }) => {
    const [q, setQ] = useState(''),
      [c, setC] = useState(''),
      [all, setAll] = useState(false),
      ai = V.useAI(),
      d = D.today(),
      T = V.targets(st, d),
      E = V.eaten(st, d),
      left = { kcal: T.kcal - E.kcal, p: T.p - E.p },
      base = all ? V.allRecipes(st) : V.recipesFor(st),
      L = base.filter(
        r =>
          (!q ||
            r.name.toLowerCase().includes(q.toLowerCase()) ||
            r.ing.some(i => (V.food(st, i.id) || { name: '' }).name.toLowerCase().includes(q.toLowerCase()))) &&
          (!c || (c === 'fav' ? st.lib.fav.includes(r.id) : c === 'own' ? r.own : V.inCat(r, c))),
      ),
      S = !q && !c && !pick ? V.suggest(st, left, null, 6, d) : [],
      dt = st.profile.diet || {},
      lim = (dt.style && dt.style !== 'omni') || (dt.allergies || []).length || (dt.dislikes || []).length;
    return html`<div class="col g20"><div class="iu"><input class="inp" type="search" placeholder="Rezept oder Zutat suchen" aria-label="Rezept suchen" value=${q} onChange=${e => setQ(e.target.value)}/><span><${Icon} n="search" s="19"/></span></div><${Chips} scroll sm v=${c} on=${v => setC(v === c ? '' : v)} o=${[['fav', 'Favoriten', 'star'], ...(st.lib.recipes.length ? [['own', 'Eigene']] : []), ...Object.entries(V.RCATS)]}/>
    ${S.length > 0 && html`<section class="col g12"><${Head} t="Passt zu deinem Tag" a="Alle" onA=${() => nav.push('suggest', { d })}/><p class="sm mu" style=${{ marginTop: -8 }}>${left.kcal > 0 ? `Offen sind ${kc(left.kcal)} ${U.el} und ${F.n(Math.max(0, left.p))} g Protein.` : 'Dein Energieziel ist erreicht, hier sind leichte Ideen.'}</p><div class="hs">${S.map(s => html`<${RCard} key=${s.r.id} r=${s.r} sub=${`${px(s.x)}: ${kc(s.kcal)} ${U.el}, ${F.n(s.p)} g Protein`} onClick=${() => nav.push('recipe', { id: s.r.id, x: s.x })}/>`)}</div></section>`}
    <section class="col g12"><div class="row sb g8"><h2 class="h2">${c ? { fav: 'Favoriten', own: 'Eigene Rezepte', ...V.RCATS }[c] : q ? 'Treffer' : 'Alle Rezepte'}</h2><span class="sm mu">${L.length}</span></div>${lim ? html`<button type="button" class="sm mu" style=${{ minHeight: 32, marginTop: -8 }} onClick=${() => setAll(!all)}>${all ? 'Zeigt auch Rezepte außerhalb deiner Vorlieben.' : `Gefiltert nach: ${[V.DIETS[dt.style || 'omni'], ...(dt.allergies || []).map(a => 'ohne ' + V.ALLERGENS[a])].join(', ')}.`} <span class="li md">${all ? 'Filter einschalten' : 'Alle zeigen'}</span></button>` : null}${L.length ? html`<div class="rg">${L.map(r => html`<${RCard} key=${r.id} r=${r} onClick=${pick ? () => pick(r) : null}/>`)}</div>` : html`<${ui.Empty} icon="chef" t="Kein Rezept gefunden" x=${c === 'fav' ? 'Markiere Rezepte mit dem Stern, dann findest du sie hier.' : 'Probiere eine andere Kategorie oder Zutat.'}/>`}</section>
    ${!pick && html`<div class="row wrap g8"><${Btn} class="f1" icon="plus" onClick=${() => nav.push('recipeForm', {})}>Eigenes Rezept<//>${ai.on && html`<${Btn} class="f1" icon="spark" onClick=${() => nav.sheet('aiRecipe')}>Aus Vorräten (KI)<//>`}</div>`}</div>`;
  };
  V.sheets.pickRecipe = ({ p, close }) =>
    html`<${Sheet} t=${p.t || 'Rezept wählen'} close=${close} wide><${Recipes} st=${V.useSt()} pick=${r => {
      close();
      p.cb(r);
    }}/><//>`;
  V.views.suggest = ({ p }) => {
    const st = V.useSt(),
      d = p.d || D.today(),
      T = V.targets(st, d),
      E = V.eaten(st, d),
      [sl, setSl] = useState(''),
      left = { kcal: Math.max(150, T.kcal - E.kcal), p: Math.max(0, T.p - E.p) },
      L = V.suggest(st, left, sl || null, 14, d);
    return html`<${Page} t="Passt zu deinen Zielen" narrow><div class="card row sb g12"><${ui.Stat} l="Noch offen" v=${kc(T.kcal - E.kcal > 0 ? T.kcal - E.kcal : 0)} u=${U.el}/><${ui.Stat} l="Protein" v=${F.n(left.p)} u="g"/><${ui.Stat} l="Kohlenhydrate" v=${F.n(Math.max(0, T.c - E.c))} u="g"/></div><${Chips} sm v=${sl} on=${v => setSl(v === sl ? '' : v)} o=${mealO}/><div class="card ls">${L.map(s => html`<button key=${s.r.id} type="button" class="it" onClick=${() => nav.push('recipe', { id: s.r.id, x: s.x })}><${ui.RImg} r=${s.r}/><span class="f1 col g2"><span class="md c2">${s.r.name}</span><span class="sm mu">${px(s.x)}: ${kc(s.kcal)} ${U.el}, ${F.n(s.p)} g Protein</span></span><${Icon} n="right" s="18" c="mu2"/></button>`)}</div><p class="sm mu">Sortiert danach, wie gut Energie und Protein zu deinem Rest passen. Was du heute schon gegessen hast, rückt nach hinten.</p><//>`;
  };
  V.views.recipe = ({ p }) => {
    const st = V.useSt(),
      r = V.recipe(st, p.id),
      [x, setX] = useState(p.x || 1),
      [dn, setDn] = useState([]);
    if (!r) return html`<${Page} t="Rezept"><${ui.Empty} icon="chef" t="Dieses Rezept gibt es nicht mehr"/><//>`;
    const n = V.nScale(r.n, x),
      fav = st.lib.fav.includes(r.id),
      T = V.targets(st),
      left = T.kcal - V.eaten(st, D.today()).kcal;
    return html`<${Page} t=${r.name} r=${html`<${IB} n="star" f label=${fav ? 'Aus Favoriten entfernen' : 'Zu Favoriten'} style=${{ color: fav ? 'var(--li)' : undefined }} onClick=${() =>
      V.mut(
        ['lib'],
        q => {
          q.lib.fav = fav ? q.lib.fav.filter(z => z !== r.id) : [r.id, ...q.lib.fav];
        },
        { toast: fav ? 'Aus Favoriten entfernt' : 'Zu Favoriten hinzugefügt' },
      )}/>${r.own && html`<${IB} n="edit" f label="Rezept bearbeiten" onClick=${() => nav.push('recipeForm', { id: r.id })}/>`}`}>
    <div class="two"><div class="col" style=${{ gap: 18 }}><${ui.RImg} r=${r} style=${{ width: '100%', aspectRatio: '4/3', objectFit: 'cover', borderRadius: 26, height: 'auto' }}/><div class="col g8"><h2 class="h1">${r.name}</h2><p class="mu">${r.desc}</p><div class="row wrap g6"><${Pill}><${Icon} n="clock" s="15"/>${r.min} min<//><${Pill}>${['', 'einfach', 'mittel', 'anspruchsvoll'][r.diff]}<//><${Pill}>${{ v: 'vegan', o: 'vegetarisch', f: 'mit Fisch', m: 'mit Fleisch' }[r.diet]}<//>${r.tags.map(t => V.RCATS[t] && html`<${Pill} key=${t}>${V.RCATS[t]}<//>`)}</div></div>
      <div class="card col g14" style=${{ gap: 14 }}><div class="row sb g12"><div class="col g2"><span class="md">Portionen</span><span class="xs mu">Nährwerte und Zutaten passen sich an</span></div><div style=${{ width: 150 }}><${ui.Step} v=${x} on=${v => v > 0 && setX(v)} step=${0.5} min=${0.25} max=${12} dec=${2} label="Portionen"/></div></div><${NBox} flat n=${n}/><p class="sm mu">${F.n(n.fi)} g Ballaststoffe, etwa ${F.n(r.weight * x)} g fertiges Gericht.${left > 0 && x <= 2 ? ` Das sind ${F.n((n.kcal / T.kcal) * 100)}\u00a0% deines Tagesziels.` : ''}</p></div>
      <div class="grid2"><${Btn} k="p" icon="plus" onClick=${() => nav.sheet('eatRecipe', { id: r.id, x })}>Ins Tagebuch<//><${Btn} icon="calplus" onClick=${() => nav.sheet('planRecipe', { id: r.id, x })}>Einplanen<//></div></div>
    <div class="col" style=${{ gap: 18 }}><section class="col g10"><${Head} t="Zutaten" a="Auf die Liste" onA=${() =>
      V.mut(
        ['shop'],
        q => {
          for (const i of r.ing) {
            const f = V.food(st, i.id);
            if (!f || V.STAPLE.has(i.id)) continue;
            q.shop.extra.push({ id: V.uid('e'), name: `${f.name}, ${V.amount(f, (i.g * x) / r.por)}`, done: false });
          }
        },
        { toast: 'Zutaten auf der Einkaufsliste' },
      )}/><div class="card ls">${r.ing.map(i => {
      const f = V.food(st, i.id);
      return (
        f &&
        html`<div key=${i.id} class="row sb g12" style=${{ padding: '10px 0' }}><span>${f.name}</span><span class="mu tn fn">${V.amount(f, (i.g * x) / r.por)}</span></div>`
      );
    })}</div>${
      r.al &&
      html`<p class="xs mu2">Enthält ${r.al
        .split('')
        .map(a => V.ALLERGENS[a])
        .join(', ')}. Bei Allergien immer die Zutatenliste der gekauften Produkte prüfen.</p>`
    }</section>
      <section class="col g10"><${Head} t="Zubereitung"/><ol class="card ls">${r.steps.map((s, i) => html`<li key=${i}><button type="button" class="row top g12" style=${{ padding: '12px 0', width: '100%', opacity: dn.includes(i) ? 0.45 : 1 }} aria-pressed=${dn.includes(i)} onClick=${() => setDn(dn.includes(i) ? dn.filter(z => z !== i) : [...dn, i])}><span class="num n3 li fn" style=${{ width: 22 }}>${dn.includes(i) ? html`<${Icon} n="check" s="22" w="2.6"/>` : i + 1}</span><span class="f1">${s}</span></button></li>`)}</ol></section></div></div><//>`;
  };
  V.sheets.eatRecipe = ({ p, close }) => {
    const r = V.recipe(V.st, p.id),
      [m, setM] = useState(r.meals.includes(nowMeal()) ? nowMeal() : r.meals[0]),
      [d, setD] = useState(D.today()),
      [x, setX] = useState(Math.min(p.x, 3));
    return html`<${Sheet} t="Ins Tagebuch" close=${close} foot=${html`<${Btn} k="p" onClick=${() => {
      close();
      V.act.eat(d, [{ meal: m, kind: 'recipe', ref: r.id, x, name: r.name, n: V.nScale(r.n, x) }]);
    }}>Eintragen<//>`}><div class="fd"><span class="lb">Wie viel hast du gegessen?</span><${ui.Step} v=${x} on=${v => v > 0 && setX(v)} step=${0.25} min=${0.25} max=${10} dec=${2} u=${x === 1 ? 'Portion' : 'Portionen'} label="Portionen"/></div><${NBox} n=${V.nScale(r.n, x)}/><${Seg} label="Mahlzeit" v=${m} on=${setM} o=${[
      ['b', 'Früh'],
      ['l', 'Mittag'],
      ['d', 'Abend'],
      ['s', 'Snack'],
    ]}/><${ui.Text} l="Tag" type="date" v=${d} max=${D.today()} on=${v => v && setD(v)}/><//>`;
  };
  V.sheets.planRecipe = ({ p, close }) => {
    const st = V.st,
      r = V.recipe(st, p.id),
      [m, setM] = useState(r.meals[0]),
      [d, setD] = useState(p.d || D.today()),
      [x, setX] = useState(Math.min(2, p.x || 1)),
      [rep, setRep] = useState(true),
      old = ((st.mealplan[d] || {})[m] || []).filter(e => !e.done);
    return html`<${Sheet} t="In den Essensplan" close=${close} foot=${html`<${Btn} k="p" onClick=${() => {
      close();
      V.act.apply([{ a: 'meal', date: d, slot: m, r: r.id, x, replace: rep && old.length > 0 }], `${r.name} am ${F.wdm(d)} geplant`);
    }}>Einplanen<//>`}><${Chips} l="Tag" scroll v=${d} on=${setD} o=${D.range(D.today(), 14).map(q => [q, F.rel(q) === 'Heute' || F.rel(q) === 'Morgen' ? F.rel(q) : F.wdm(q)])}/><${Seg} label="Mahlzeit" v=${m} on=${setM} o=${[
      ['b', 'Früh'],
      ['l', 'Mittag'],
      ['d', 'Abend'],
      ['s', 'Snack'],
    ]}/><div class="fd"><span class="lb">Portionen für dich</span><${ui.Step} v=${x} on=${v => v > 0 && setX(v)} step=${0.25} min=${0.25} max=${6} dec=${2} label="Portionen"/></div>${old.length > 0 && html`<${ui.Toggle} l="Vorhandenes ersetzen" s=${old.map(e => (V.recipe(st, e.r) || {}).name).join(', ')} v=${rep} on=${setRep}/>`}<//>`;
  };
  /* ---------- Eigenes Rezept ---------- */
  V.views.recipeForm = ({ p }) => {
    const st = V.useSt(),
      r0 = p.id && V.recipe(st, p.id),
      [r, setR] = useState(() =>
        r0
          ? V.clone(r0)
          : { id: V.uid('r'), name: '', desc: '', min: 20, diff: 1, por: 2, meals: ['l'], tags: [], ing: [], steps: [''], ...(p.draft || {}) },
      ),
      [er, setEr] = useState({}),
      up = x => setR(q => ({ ...q, ...x })),
      pr = V.prepRecipe({ ...r, por: r.por || 1 }, id => V.food(st, id));
    const save = () => {
      const e = {};
      if (!r.name.trim()) e.name = 'Bitte einen Namen eingeben.';
      if (!r.ing.length) e.ing = 'Füge mindestens eine Zutat hinzu.';
      if (!r.meals.length) e.meals = 'Wähle mindestens eine Mahlzeit.';
      setEr(e);
      if (Object.keys(e).length) return;
      const x = { ...V.prepRecipe({ ...r, steps: r.steps.map(s => s.trim()).filter(Boolean) }, id => V.food(st, id)), own: 1, art: V.artFor(r.ing) };
      if (!x.steps.length) x.steps = ['Zutaten nach Belieben zubereiten.'];
      V.mut(
        ['lib'],
        n => {
          const i = n.lib.recipes.findIndex(q => q.id === x.id);
          if (i >= 0) n.lib.recipes[i] = x;
          else n.lib.recipes.unshift(x);
        },
        { toast: 'Rezept gespeichert' },
      );
      nav.back();
      if (!r0) nav.push('recipe', { id: x.id });
    };
    return html`<${Page} t=${r0 ? 'Rezept bearbeiten' : 'Eigenes Rezept'} narrow><${ui.Text} l="Name" v=${r.name} on=${v => up({ name: v })} er=${er.name}/><${ui.Text} l="Kurzbeschreibung" r="freiwillig" v=${r.desc} on=${v => up({ desc: v })}/><div class="grid2"><div class="fd"><span class="lb">Portionen</span><${ui.Step} v=${r.por} on=${v => up({ por: v })} min=${1} max=${12} label="Portionen"/></div><div class="fd"><span class="lb">Dauer</span><${ui.Step} v=${r.min} on=${v => up({ min: v })} step=${5} min=${1} max=${300} u="min" label="Dauer"/></div></div><${Chips} l="Mahlzeit" multi sm v=${r.meals} on=${v => up({ meals: v })} o=${mealO}/>${er.meals && html`<p class="sm rd">${er.meals}</p>`}<${Chips} l="Schwierigkeit" sm v=${r.diff} on=${v => up({ diff: v })} o=${[
      [1, 'einfach'],
      [2, 'mittel'],
      [3, 'anspruchsvoll'],
    ]}/><${Chips} l="Kategorien" multi sm v=${r.tags} on=${v => up({ tags: v })} o=${['hp', 'lc', 'mp', 'pre', 'post'].map(k => [k, V.RCATS[k]])}/>
    <section class="col g10"><${Head} t="Zutaten"/>${
      r.ing.length > 0 &&
      html`<div class="card ls">${r.ing.map((i, k) => {
        const f = V.food(st, i.id);
        return (
          f &&
          html`<div key=${i.id} class="row g8" style=${{ padding: '9px 0' }}><span class="f1 md">${f.name}</span><div style=${{ width: 142 }}><${ui.Step} v=${i.g} on=${v => up({ ing: r.ing.map((q, z) => (z === k ? { ...q, g: v } : q)) })} step=${f.por >= 50 ? 10 : 1} min=${1} max=${5000} u="g" label=${f.name}/></div><${IB} n="x" label=${f.name + ' entfernen'} onClick=${() => up({ ing: r.ing.filter((_, z) => z !== k) })}/></div>`
        );
      })}</div>`
    }${er.ing && html`<p class="sm rd" role="alert">${er.ing}</p>`}<${Btn} icon="plus" onClick=${() => nav.sheet('pickFood', { cb: f => setR(q => (q.ing.some(i => i.id === f.id) ? q : { ...q, ing: [...q.ing, { id: f.id, g: f.por * q.por }] })) })}>Zutat hinzufügen<//>${r.ing.length > 0 && html`<div class="col g6"><span class="sm mu">Pro Portion</span><${NBox} n=${pr.n}/></div>`}</section>
    <section class="col g10"><${Head} t="Zubereitung"/>${r.steps.map((s, i) => html`<div key=${i} class="row top g8"><span class="num n4 mu fn" style=${{ width: 18, paddingTop: 14 }}>${i + 1}</span><div class="f1"><${ui.Text} area v=${s} on=${v => up({ steps: r.steps.map((q, z) => (z === i ? v : q)) })} aria-label=${`Schritt ${i + 1}`} style=${{ minHeight: 62 }}/></div>${r.steps.length > 1 && html`<${IB} n="x" label=${`Schritt ${i + 1} entfernen`} onClick=${() => up({ steps: r.steps.filter((_, z) => z !== i) })}/>`}</div>`)}<${Btn} sm icon="plus" onClick=${() => up({ steps: [...r.steps, ''] })}>Schritt<//></section>
    <${Btn} k="p" w onClick=${save}>Rezept speichern<//>${
      r0 &&
      html`<${Btn} w k="d" icon="trash" onClick=${async () => {
        if (
          await V.confirm({
            title: 'Rezept löschen?',
            text: 'Bereits eingetragene Mahlzeiten bleiben im Tagebuch erhalten.',
            ok: 'Löschen',
            danger: true,
          })
        ) {
          V.mut(
            ['lib', 'mealplan'],
            n => {
              n.lib.recipes = n.lib.recipes.filter(q => q.id !== r0.id);
              n.lib.fav = n.lib.fav.filter(q => q !== r0.id);
              for (const d in n.mealplan) for (const s in n.mealplan[d]) n.mealplan[d][s] = n.mealplan[d][s].filter(e => e.r !== r0.id);
            },
            { toast: 'Rezept gelöscht' },
          );
          nav.set({ stack: nav.s.stack.slice(0, -2) });
        }
      }}>Rezept löschen<//>`
    }<//>`;
  };
  V.sheets.pickFood = ({ p, close }) => {
    const st = V.useSt(),
      [q, setQ] = useState(''),
      Q = q.toLowerCase().trim(),
      L = [...st.lib.foods, ...V.FOODS].filter(f => !Q || f.name.toLowerCase().includes(Q)).slice(0, 60);
    return html`<${Sheet} t=${p.t || 'Zutat wählen'} close=${close}><input class="inp" type="search" placeholder="Suchen" aria-label="Lebensmittel suchen" value=${q} onChange=${e => setQ(e.target.value)}/><div class="ls">${L.map(
      f =>
        html`<${Item} key=${f.id} tight t=${f.name} s=${V.FOOD_CATS[f.cat]} onClick=${() => {
          close();
          p.cb(f);
        }}/>`,
    )}</div>${!L.length && html`<${ui.Empty} icon="search" t="Nicht gefunden" a="Selbst anlegen" onA=${() => nav.sheet('foodForm', { name: q })}/>`}<//>`;
  };
  V.sheets.aiRecipe = ({ close }) => {
    const st = V.useSt(),
      T = V.targets(st),
      E = V.eaten(st, D.today()),
      pan = Object.keys(st.shop.pantry || {}).filter(k => st.shop.pantry[k] > 0),
      [m, setM] = useState(nowMeal() === 's' ? 'd' : nowMeal()),
      [w, setW] = useState(''),
      [bz, setBz] = useState(false),
      [er, setEr] = useState(null);
    const go = async () => {
      setBz(true);
      setEr(null);
      try {
        const r = await V.ai.recipe({ meal: m, wish: w, pantry: pan, left: { kcal: Math.max(350, T.kcal - E.kcal), p: Math.max(20, T.p - E.p) } });
        close();
        nav.push('recipeForm', { draft: r });
        V.toast('Vorschlag erstellt. Prüfe und speichere ihn.');
      } catch (e) {
        setEr(V.ai.msg(e));
      }
      setBz(false);
    };
    return html`<${Sheet} t="Rezept aus Vorräten" close=${close} foot=${html`<${Btn} k="p" disabled=${bz} icon="spark" onClick=${go}>${bz ? 'Claude überlegt …' : 'Rezept erstellen'}<//>`}><p class="mu">Claude schlägt ein Gericht vor, das deine Vorräte nutzt und zu deinen offenen Zielen passt. Die Nährwerte berechnet VITALIS aus den Zutaten.</p><${Seg} label="Mahlzeit" v=${m} on=${setM} o=${[
      ['b', 'Früh'],
      ['l', 'Mittag'],
      ['d', 'Abend'],
      ['s', 'Snack'],
    ]}/><div class="col g6"><span class="sm mu">Vorrat</span><p>${
      pan.length
        ? pan
            .map(k => (V.food(st, k) || {}).name)
            .filter(Boolean)
            .join(', ')
        : 'Dein Vorrat ist leer, Claude nimmt übliche Zutaten.'
    }</p><button type="button" class="lk" onClick=${() => {
      close();
      nav.push('pantry');
    }}>Vorrat bearbeiten</button></div><${ui.Text} l="Wünsche" r="freiwillig" v=${w} on=${setW} placeholder="z. B. schnell, warm, ohne Backofen"/>${er && html`<p class="sm rd" role="alert">${er}</p>`}<//>`;
  };

  /* ---------- Wochen-Essensplan ---------- */
  const MealWeek = ({ st }) => {
    const [mon, setMon] = useState(D.mon(D.today())),
      t = D.today(),
      has = D.range(mon, 7).some(d => V.mealDay(st, d).length),
      from = mon < t ? t : mon,
      n = D.diff(from, D.add(mon, 7)),
      auto = async () => {
        if (
          has &&
          D.range(from, n).some(d => V.mealDay(st, d).some(m => !m.done)) &&
          !(await V.confirm({
            title: 'Essensplan neu erstellen?',
            text: `Offene Mahlzeiten ab ${F.wdm(from)} werden ersetzt. Bereits gegessene bleiben im Tagebuch.`,
            ok: 'Neu erstellen',
          }))
        )
          return;
        if (V.recipesFor(st).length < 8) return V.toast('Zu wenige Rezepte passen zu deinen Vorlieben. Lege eigene an oder lockere die Filter.');
        V.act.apply([{ a: 'mealweek', from, days: n }], 'Essensplan erstellt');
      };
    return html`<div class="col g20"><div class="row sb g8"><${IB} n="left" f label="Vorherige Woche" onClick=${() => setMon(D.add(mon, -7))}/><button type="button" class="h3 f1" style=${{ textAlign: 'center' }} onClick=${() => setMon(D.mon(t))}>${mon === D.mon(t) ? 'Diese Woche' : F.dm(mon) + ' bis ' + F.dm(D.add(mon, 6))}</button><${IB} n="right" f label="Nächste Woche" onClick=${() => setMon(D.add(mon, 7))}/></div>
    ${n > 0 && html`<${Btn} k=${has ? '' : 'p'} icon="wand" w onClick=${auto}>${has ? 'Offene Tage neu planen' : 'Woche automatisch planen'}<//>`}${!has && html`<p class="sm mu">Der Plan richtet sich nach Tageszielen, Training, Dienst und deinen Vorlieben. An Arbeitstagen bevorzugt er Gerichte zum Vorbereiten.</p>`}
    ${D.range(mon, 7).map(d => {
      const M = V.mealDay(st, d),
        s = V.nSum(M.map(m => m.n)),
        T = V.targets(st, d),
        past = d < t;
      return html`<section key=${d} class="col g8"><div class="row sb g8"><h2 class="h3">${F.rel(d)}${F.rel(d) !== F.wdm(d) ? html`<span class="mu" style=${{ fontWeight: 480 }}> ${F.dm(d)}</span>` : ''}</h2><span class="sm mu tn">${M.length ? `${kc(s.kcal)} / ${kc(T.kcal)} ${U.el}, ${F.n(s.p)} g P` : T.typeName}</span></div><div class="card ls" style=${{ paddingBlock: 2 }}>${SL.map(
        k => {
          const E = M.filter(m => m.slot === k);
          return html`<div key=${k} class="row top g10" style=${{ padding: '9px 0' }}><span class="xs mu fn" style=${{ width: 54, paddingTop: 4 }}>${{ b: 'Früh', l: 'Mittag', d: 'Abend', s: 'Snack' }[k]}</span><div class="f1 col g6">${E.map(m => html`<button key=${m.id} type="button" class="row g10" onClick=${() => nav.sheet('mealItem', { d, id: m.id })}><${ui.RImg} r=${m.rec} style=${{ width: 46, height: 38, borderRadius: 10 }}/><span class="f1 col"><span class="sm md c2" style=${m.done || past ? { color: 'var(--ink2)' } : null}>${m.rec.name}</span><span class="xs mu2">${px(m.x)}, ${kc(m.n.kcal)} ${U.el}${m.done ? ', gegessen' : ''}</span></span>${m.done && html`<${Icon} n="check" s="17" c="li"/>`}</button>`)}${!E.length && html`<button type="button" class="sm mu2" style=${{ minHeight: 30 }} onClick=${() => addMeal(d, k)}>Rezept wählen</button>`}</div>${E.length > 0 && html`<button type="button" class="ib" style=${{ width: 32, height: 32 }} aria-label=${`Weiteres Rezept, ${V.MEALS[k][0]} ${F.wdm(d)}`} onClick=${() => addMeal(d, k)}><${Icon} n="plus" s="17" c="mu2"/></button>`}</div>`;
        },
      )}</div></section>`;
    })}</div>`;
  };
  const addMeal = (d, slot) =>
    nav.sheet('pickRecipe', {
      t: `${V.MEALS[slot][0]}, ${F.wdm(d)}`,
      cb: r => {
        const T = V.targets(V.st, d),
          sh = V.slotShare(4)[slot],
          x = V.clamp(V.round((T.kcal * sh) / r.n.kcal, 0.25), 0.5, 2);
        V.act.apply([{ a: 'meal', date: d, slot, r: r.id, x }], `${r.name} geplant`);
      },
    });
  V.sheets.mealItem = ({ p, close }) => {
    const st = V.useSt(),
      m = V.mealDay(st, p.d).find(x => x.id === p.id),
      [mv, setMv] = useState(false);
    if (!m) return null;
    const ed = (f, o) =>
        V.mut(
          ['mealplan'],
          n => {
            f(n.mealplan[p.d], n.mealplan);
          },
          o,
        ),
      T = V.targets(st, p.d),
      alt = V.suggest(st, { kcal: m.n.kcal, p: Math.max(m.n.p, T.p * V.slotShare(4)[m.slot]) }, m.slot, 7, p.d)
        .filter(a => a.r.id !== m.r)
        .slice(0, 5);
    return html`<${Sheet} t=${m.rec.name} close=${close} foot=${
      !m.done && p.d <= D.today()
        ? html`<${Btn} k="p" icon="check" onClick=${() => {
            close();
            eatPlan(p.d, m);
          }}>Gegessen<//>`
        : html`<${Btn} k="p" onClick=${close}>Fertig<//>`
    }><button type="button" onClick=${() => {
      close();
      nav.push('recipe', { id: m.r, x: m.x });
    }} aria-label="Rezept ansehen"><${ui.RImg} r=${m.rec} style=${{ width: '100%', height: 160, borderRadius: 18 }}/></button><div class="fd"><span class="lb">Portionen</span><${ui.Step} v=${m.x} on=${v =>
      v > 0 &&
      ed(
        q => {
          q[m.slot].find(e => e.id === m.id).x = v;
        },
        { undo: false },
      )} step=${0.25} min=${0.25} max=${6} dec=${2} label="Portionen"/></div><${NBox} n=${m.n}/>
    <section class="col g8"><span class="md">Austauschen gegen</span><div class="hs" style=${{ '--gut': '20px' }}>${alt.map(
      a =>
        html`<div key=${a.r.id} class="rcw"><${RCard} r=${a.r} sub=${`${kc(a.kcal)} ${U.el}`} onClick=${() => {
          ed(
            q => {
              const e = q[m.slot].find(z => z.id === m.id);
              e.r = a.r.id;
              e.x = a.x;
              e.done = false;
            },
            { toast: `Getauscht gegen ${a.r.name}` },
          );
        }}/></div>`,
    )}</div></section>
    ${
      mv
        ? html`<${Chips} l="Auf welchen Tag?" sm v=${p.d} on=${v => {
            close();
            V.mut(
              ['mealplan'],
              n => {
                const s = n.mealplan[p.d][m.slot],
                  i = s.findIndex(e => e.id === m.id),
                  [e] = s.splice(i, 1);
                const q = (n.mealplan[v] = n.mealplan[v] || {});
                (q[m.slot] = q[m.slot] || []).push(e);
              },
              { toast: `Verschoben auf ${F.wdm(v)}` },
            );
          }} o=${D.range(D.today(), 10).map(q => [q, F.wdm(q)])}/>`
        : html`<div class="row wrap g8"><${Btn} sm icon="calrep" onClick=${() => setMv(true)}>Anderer Tag<//><${Btn} sm icon="search" onClick=${() => {
            close();
            nav.sheet('pickRecipe', {
              cb: r =>
                ed(
                  q => {
                    const e = q[m.slot].find(z => z.id === m.id);
                    e.r = r.id;
                  },
                  { toast: `Getauscht gegen ${r.name}` },
                ),
            });
          }}>Anderes Rezept<//><${Btn} sm k="d" icon="trash" onClick=${() => {
            close();
            ed(
              q => {
                q[m.slot] = q[m.slot].filter(e => e.id !== m.id);
              },
              { toast: 'Aus dem Plan entfernt' },
            );
          }}>Entfernen<//></div>`
    }<//>`;
  };

  /* ---------- Einkaufsliste und Vorrat ---------- */
  const Shop = ({ st }) => {
    const t = D.today(),
      [n, setN] = useState(7),
      L = V.shopping(st, t, n),
      need = L.filter(x => x.need > 0),
      have = L.filter(x => !(x.need > 0)),
      G = V.group(need, x => x.f.cat),
      k = id => t.slice(0, 0) + id,
      ck = st.shop.checked || {},
      tot = need.length + st.shop.extra.length,
      dn = need.filter(x => ck[k(x.id)] >= x.need * 0.98).length + st.shop.extra.filter(e => e.done).length,
      [nw, setNw] = useState(''),
      tog = x =>
        V.mut(
          ['shop'],
          q => {
            const c = (q.shop.checked = q.shop.checked || {});
            if (c[x.id] >= x.need * 0.98) delete c[x.id];
            else c[x.id] = x.need;
          },
          { undo: false },
        );
    const add = () => {
        if (!nw.trim()) return;
        V.mut(
          ['shop'],
          q => {
            q.shop.extra.push({ id: V.uid('e'), name: nw.trim(), done: false });
          },
          { undo: false },
        );
        setNw('');
      },
      text = () =>
        [
          ...Object.entries(G).flatMap(([c, l]) => [
            V.FOOD_CATS[c] + ':',
            ...l.filter(x => !(ck[x.id] >= x.need * 0.98)).map(x => `- ${x.f.name}, ${V.amount(x.f, x.need)}`),
          ]),
          ...(st.shop.extra.length ? ['Außerdem:', ...st.shop.extra.filter(e => !e.done).map(e => '- ' + e.name)] : []),
        ].join('\n');
    const stock = () =>
      V.mut(
        ['shop'],
        q => {
          let c = 0;
          for (const x of need)
            if (ck[x.id] >= x.need * 0.98) {
              q.shop.pantry[x.id] = Math.round((q.shop.pantry[x.id] || 0) + ck[x.id]);
              delete q.shop.checked[x.id];
              c++;
            }
          q.shop.extra = q.shop.extra.filter(e => !e.done);
          return c || undefined;
        },
        { toast: 'Einkauf in den Vorrat übernommen' },
      );
    return html`<div class="col g20"><${Chips} sm v=${n} on=${setN} o=${[
      [3, '3 Tage'],
      [7, '7 Tage'],
      [14, '14 Tage'],
    ]}/>
    ${
      tot > 0
        ? html`<div class="card col g10"><div class="row sb"><span class="md">${dn} von ${tot} erledigt</span><span class="sm mu">bis ${F.wdm(D.add(t, n - 1))}</span></div><${Ticks} p=${(dn / tot) * 100} label="Einkauf"/><div class="row wrap g8"><${Btn} sm icon="copy" onClick=${async () => {
            try {
              await navigator.clipboard.writeText(text());
              V.toast('Liste kopiert');
            } catch {
              nav.sheet('textOut', { t: 'Einkaufsliste', x: text() });
            }
          }}>Kopieren<//>${dn > 0 && html`<${Btn} sm icon="pantry" onClick=${stock}>In den Vorrat<//>`}</div></div>`
        : html`<div class="card"><${ui.Empty} icon="cart" t="Noch nichts einzukaufen" x="Die Liste entsteht automatisch aus deinem Essensplan." a="Essensplan öffnen" onA=${() => nav.sub('food', 'plan')}/></div>`
    }
    ${Object.keys(V.FOOD_CATS)
      .filter(c => G[c])
      .map(
        c =>
          html`<section key=${c} class="col g8"><h2 class="h3">${V.FOOD_CATS[c]}</h2><div class="card ls" style=${{ paddingBlock: 2 }}>${G[c].map(
            x => {
              const on = ck[x.id] >= x.need * 0.98;
              return html`<div key=${x.id} class="row g12" style=${{ padding: '10px 0' }}><${ui.Check} v=${on} on=${() => tog(x)} label=${x.f.name}/><button type="button" class="f1 col g2" onClick=${() => tog(x)}><span class="md" style=${on ? { textDecoration: 'line-through', color: 'var(--ink3)' } : null}>${x.f.name}</span><span class="xs mu2 ell">${x.staple ? 'Vorrat prüfen, ' : ''}${x.from.slice(0, 2).join(', ')}${x.from.length > 2 ? ` und ${x.from.length - 2} weitere` : ''}</span></button><span class="sm mu tn fn">${V.amount(x.f, x.need)}</span></div>`;
            },
          )}</div></section>`,
      )}
    <section class="col g8"><h2 class="h3">Außerdem</h2><div class="card col g8">${
      st.shop.extra.length > 0 &&
      html`<div class="ls">${st.shop.extra.map(
        e =>
          html`<div key=${e.id} class="row g12" style=${{ padding: '9px 0' }}><${ui.Check} v=${e.done} on=${v =>
            V.mut(
              ['shop'],
              q => {
                q.shop.extra.find(z => z.id === e.id).done = v;
              },
              { undo: false },
            )} label=${e.name}/><span class="f1" style=${e.done ? { textDecoration: 'line-through', color: 'var(--ink3)' } : null}>${e.name}</span><${IB} n="x" s="18" label=${e.name + ' entfernen'} onClick=${() =>
            V.mut(
              ['shop'],
              q => {
                q.shop.extra = q.shop.extra.filter(z => z.id !== e.id);
              },
              { undo: false },
            )}/></div>`,
      )}</div>`
    }<div class="row g8"><input class="inp f1" placeholder="Eigenen Artikel hinzufügen" aria-label="Eigener Artikel" value=${nw} onChange=${e => setNw(e.target.value)} onKeyDown=${e => e.key === 'Enter' && add()}/><${Btn} aria-label="Artikel hinzufügen" onClick=${add} disabled=${!nw.trim()}><${Icon} n="plus" s="20"/><//></div></div></section>
    ${have.length > 0 && html`<${ui.Info} t=${`${have.length} Zutaten sind schon im Vorrat`}><p>${have.map(x => x.f.name).join(', ')}</p><//>`}<div class="card ls"><${Item} icon="pantry" t="Vorrat verwalten" s=${`${Object.values(st.shop.pantry || {}).filter(x => x > 0).length} Lebensmittel, werden von der Liste abgezogen`} chev onClick=${() => nav.push('pantry')}/></div></div>`;
  };
  V.sheets.textOut = ({ p, close }) =>
    html`<${Sheet} t=${p.t} close=${close}><p class="sm mu">Automatisches Kopieren ist hier nicht möglich. Text antippen, alles auswählen und kopieren.</p><textarea class="inp" readOnly style=${{ minHeight: 280 }} aria-label=${p.t} value=${p.x} onFocus=${e => e.target.select()}></textarea><//>`;
  V.views.pantry = () => {
    const st = V.useSt(),
      P = Object.entries(st.shop.pantry || {})
        .map(([id, g]) => ({ f: V.food(st, id), g, id }))
        .filter(x => x.f)
        .sort(V.by(x => x.f.name)),
      set = (id, g) =>
        V.mut(
          ['shop'],
          n => {
            if (g > 0) n.shop.pantry[id] = g;
            else delete n.shop.pantry[id];
          },
          { undo: false },
        );
    return html`<${Page} t="Vorrat" narrow><p class="mu">Was hier steht, zieht VITALIS von der Einkaufsliste ab.</p><${Btn} k="p" icon="plus" onClick=${() => nav.sheet('pickFood', { t: 'Zum Vorrat', cb: f => set(f.id, (st.shop.pantry[f.id] || 0) + (f.por >= 100 ? f.por * 2 : 250)) })}>Lebensmittel hinzufügen<//>${P.length ? html`<div class="card ls">${P.map(x => html`<div key=${x.id} class="row g8" style=${{ padding: '9px 0' }}><span class="f1 md">${x.f.name}</span><div style=${{ width: 152 }}><${ui.Step} v=${x.g} on=${v => set(x.id, v)} step=${x.f.por >= 100 ? 50 : 10} max=${20000} u="g" label=${x.f.name}/></div><${IB} n="trash" s="19" label=${x.f.name + ' entfernen'} onClick=${() => set(x.id, 0)}/></div>`)}</div>` : html`<div class="card"><${ui.Empty} icon="pantry" t="Dein Vorrat ist leer"/></div>`}<//>`;
  };

  V.tabs.food = () => {
    const st = V.useSt(),
      n = V.useNav(),
      s = n.sub.food;
    return html`<div class="screen"><div class="in" style=${{ maxWidth: s === 'recipes' ? 1080 : 760 }}><${ui.TabHead} t="Ernährung" st=${st}/><${Seg} label="Bereich" v=${s} on=${v => nav.sub('food', v)} o=${[
      ['diary', 'Tagebuch'],
      ['recipes', 'Rezepte'],
      ['plan', 'Woche'],
      ['shop', 'Einkauf'],
    ]}/>${s === 'recipes' ? html`<${Recipes} st=${st}/>` : s === 'plan' ? html`<${MealWeek} st=${st}/>` : s === 'shop' ? html`<${Shop} st=${st}/>` : html`<${Diary} st=${st}/>`}</div></div>`;
  };
})();
