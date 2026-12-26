/* VITALIS – Bausteine der Oberfläche: Schaltflächen, Felder, Sheets, Anzeigen, Diagramme.
   React mit htm-Vorlagen, dadurch ohne Build-Schritt direkt bearbeitbar. */
(() => {
  const { useState, useEffect, useRef, useMemo } = React;
  /* "class" statt "className" erlauben */
  const h = function (t, p, ...c) {
    if (p && typeof t === 'string' && p.class !== undefined) {
      const { class: k, ...r } = p;
      p = { ...r, className: k || undefined };
    }
    return React.createElement(t, p, ...c);
  };
  const raw = htm.bind(h),
    html = (V.html = (...a) => {
      const r = raw(...a);
      return Array.isArray(r) ? React.createElement(React.Fragment, null, ...r) : r;
    }); // mehrere Wurzeln werden zu einem Fragment
  const { F, U, D } = V;
  const ui = (V.ui = {});
  const cx = (V.cx = (...a) => a.filter(Boolean).join(' '));

  /* ---------- Hooks ---------- */
  V.useNow = (ms = 30000) => {
    const [, s] = useState(0);
    useEffect(() => {
      const t = setInterval(() => s(x => x + 1), ms);
      return () => clearInterval(t);
    }, [ms]);
    return V.now();
  };
  /* Zwei Spalten ab 960 px, wie im Stylesheet */
  const wideQ = matchMedia('(min-width:960px)');
  V.useWide = () =>
    React.useSyncExternalStore(
      f => (wideQ.addEventListener('change', f), () => wideQ.removeEventListener('change', f)),
      () => wideQ.matches,
    );
  /* Breite messen. Als Rückruf-Ref, damit es auch klappt, wenn das Element erst später erscheint */
  V.useWidth = () => {
    const [w, s] = useState(0),
      r = useRef(null);
    if (!r.current) {
      let o = null;
      const f = el => {
        if (o) o.disconnect();
        o = null;
        f.current = el;
        if (!el) return;
        s(el.clientWidth);
        if (window.ResizeObserver) {
          o = new ResizeObserver(() => s(el.clientWidth));
          o.observe(el);
        }
      };
      r.current = f;
    }
    return [r.current, w];
  };

  /* ---------- Grundelemente ---------- */
  const Icon = (ui.Icon = ({ n, s = 22, w = 1.8, c, ...r }) =>
    html`<svg width=${s} height=${s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth=${w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" class=${cx('fn', c)} ...${r}><path d=${V.ICONS[n] || V.ICONS.circle}/></svg>`);
  /* Marke: sieben Teilstriche, deren Unterkante ein V bildet */
  ui.Mark = ({ s = 26 }) =>
    html`<svg width=${s} height=${s} viewBox="0 0 26 26" aria-hidden="true">${[9, 15, 20, 24, 20, 15, 9].map((l, i) => html`<rect key=${i} x=${1 + i * 3.7} y="1" width="1.95" height=${l} rx=".6" fill=${i === 3 ? 'var(--mk,currentColor)' : 'currentColor'}/>`)}</svg>`;
  ui.Btn = ({ k = '', icon, children, class: c, sm, w, ...r }) =>
    html`<button type="button" class=${cx('btn', k, sm && 'sm', w && 'w', c)} ...${r}>${icon && html`<${Icon} n=${icon} s=${sm ? 18 : 20} w="2"/>`}${children}</button>`;
  ui.IB = ({ n, label, f, s = 22, class: c, ...r }) =>
    html`<button type="button" class=${cx('ib', f && 'f', c)} aria-label=${label} title=${label} ...${r}><${Icon} n=${n} s=${s}/></button>`;
  ui.Link = ({ children, icon = 'right', ...r }) =>
    html`<button type="button" class="lk" ...${r}>${children}${icon && html`<${Icon} n=${icon} s="17" w="2.1"/>`}</button>`;
  ui.Pill = ({ t = '', children }) => html`<span class=${cx('pill', t)}>${children}</span>`;
  ui.Head = ({ t, a, onA, children, lvl = 'h2' }) =>
    html`<div class="row sb g8"><h2 class=${lvl}>${t}</h2>${children}${a && html`<${ui.Link} onClick=${onA}>${a}<//>`}</div>`;
  const Item = (ui.Item = ({ icon, tone, img, t, s, r, onClick, chev, tight, children, ...x }) => {
    const I = html`${img || (icon && html`<span class=${cx('ic', tone)}><${Icon} n=${icon} s="21"/></span>`)}<span class="f1 col g2"><span class="md c2">${t}</span>${s && html`<span class="sm mu">${s}</span>`}</span>${r != null && html`<span class="fn tn" style=${{ textAlign: 'right' }}>${r}</span>`}${children}${chev && html`<${Icon} n="right" s="18" c="mu2"/>`}`;
    return onClick
      ? html`<button type="button" class=${cx('it', tight && 't')} onClick=${onClick} ...${x}>${I}</button>`
      : html`<div class=${cx('it', tight && 't')} ...${x}>${I}</div>`;
  });
  ui.Empty = ({ icon = 'cdash', t, x, a, onA }) =>
    html`<div class="col ctr g10" style=${{ padding: '26px 14px' }}><span class="ic" style=${{ width: 54, height: 54, borderRadius: 18 }}><${Icon} n=${icon} s="26"/></span><p class="h3">${t}</p>${x && html`<p class="sm mu" style=${{ maxWidth: '34ch' }}>${x}</p>`}${a && html`<${ui.Btn} sm onClick=${onA}>${a}<//>`}</div>`;
  ui.Note = ({ icon = 'info', t = '', children }) =>
    html`<div class="row top g10 sm mu"><${Icon} n=${icon} s="18" c=${t}/><div class="f1">${children}</div></div>`;
  ui.DemoTag = () =>
    html`<button type="button" class="demo" onClick=${() => V.nav.sheet('demo')} aria-label="Demo-Daten, mehr erfahren"><${Icon} n="info" s="14"/>Demo-Daten</button>`;
  ui.Big = ({ v, u, c = 'n2', s }) => html`<span class=${cx('num', c)} style=${s}>${v}${u && html`<span class="u">${u}</span>`}</span>`;
  ui.Stat = ({ l, v, u, d, dt, c = 'n3', onClick }) => {
    const I = html`<span class="sm mu">${l}</span><${ui.Big} v=${v} u=${u} c=${c}/>${d && html`<span class=${cx('xs', dt || 'mu2')}>${d}</span>`}`;
    return onClick ? html`<button type="button" class="col g4" onClick=${onClick}>${I}</button>` : html`<div class="col g4">${I}</div>`;
  };
  ui.Ticks = ({ p, c, l, s, label }) =>
    html`<div class=${cx('tk', l && 'l', s && 's')} role="img" aria-label=${label || `${Math.round(p)} Prozent`} style=${{ '--p': V.clamp(p || 0, 0, 100), ...(c && { '--c': `var(--${c})` }), ...(c && c !== 'c-lime' && { '--nd': 'initial' }) }}></div>`;

  /* ---------- Eingaben ---------- */
  let fid = 0;
  const useId = () => useMemo(() => 'f' + ++fid, []);
  const Field = (ui.Field = ({ l, r, hi, er, children, id }) =>
    html`<div class="fd">${l && html`<label class="lb" htmlFor=${id}><span>${l}</span>${r && html`<span class="mu2">${r}</span>`}</label>`}${children}${er ? html`<span class="er" role="alert">${er}</span>` : hi && html`<span class="hi">${hi}</span>`}</div>`);
  ui.Text = ({ l, r, v, on, hi, er, u, type = 'text', area, class: c, ...x }) => {
    const id = useId();
    const p = { id, class: cx('inp', er && 'bad', c), value: v ?? '', onChange: e => on(e.target.value), 'aria-invalid': !!er, ...x };
    return html`<${Field} l=${l} r=${r} hi=${hi} er=${er} id=${id}>${area ? html`<textarea ...${p}></textarea>` : u ? html`<div class="iu"><input type=${type} ...${p}/><span>${u}</span></div>` : html`<input type=${type} ...${p}/>`}<//>`;
  };
  /* Zahl mit Komma-Eingabe: hält den Text lokal, meldet nur gültige Zahlen */
  ui.Num = ({ v, on, min, max, dec = 1, ...x }) => {
    const [t, s] = useState(null),
      sh = t != null ? t : v == null || v === '' ? '' : String(Math.round(v * 10 ** dec) / 10 ** dec).replace('.', ',');
    return html`<${ui.Text} ...${x} v=${sh} inputMode=${dec ? 'decimal' : 'numeric'} autoComplete="off" on=${q => {
      q = q.replace(/[^\d.,-]/g, '');
      s(q);
      on(q === '' ? null : V.num(q));
    }} onBlur=${() => {
      s(null);
      if (v != null && ((min != null && v < min) || (max != null && v > max)) && x.fix) on(V.clamp(v, min ?? v, max ?? v));
    }}/>`;
  };
  ui.Select = ({ l, r, v, on, o, hi, er }) => {
    const id = useId();
    return html`<${Field} l=${l} r=${r} hi=${hi} er=${er} id=${id}><select id=${id} class=${cx('inp', er && 'bad')} value=${v ?? ''} onChange=${e => on(e.target.value)}>${o.map(([k, n]) => html`<option key=${k} value=${k}>${n}</option>`)}</select><//>`;
  };
  ui.Step = ({ v, on, step = 1, min = 0, max = 9999, dec = 0, u, label }) => {
    const [t, s] = useState(null),
      go = d => {
        s(null);
        on(V.clamp(V.round((V.num(v) || 0) + d * step, step < 1 ? 0.01 : step >= 1 ? 0.01 : step), min, max));
      };
    return html`<div class="st"><button type="button" aria-label=${(label || 'Wert') + ' verringern'} onClick=${() => go(-1)}><${Icon} n="minus" s="19"/></button><input aria-label=${label || 'Wert'} inputMode=${dec || step % 1 ? 'decimal' : 'numeric'} value=${t != null ? t : v == null ? '' : F.n(v, 2)} onFocus=${e => e.target.select()} onChange=${e => {
      s(e.target.value);
      const q = V.num(e.target.value);
      if (q != null) on(V.clamp(q, min, max));
    }} onBlur=${() => s(null)}/>${u && html`<span class="un">${u}</span>`}<button type="button" aria-label=${(label || 'Wert') + ' erhöhen'} onClick=${() => go(1)}><${Icon} n="plus" s="19"/></button></div>`;
  };
  ui.Range = ({ l, v, on, min = 0, max = 10, step = 1, show, lo, hi }) => {
    const id = useId();
    return html`<div class="fd"><label class="lb" htmlFor=${id}><span>${l}</span><span class="num n4" style=${{ color: 'var(--ink)' }}>${show ? show(v) : v}</span></label><input id=${id} type="range" min=${min} max=${max} step=${step} value=${v} style=${{ '--v': ((v - min) / (max - min)) * 100 + '%' }} onChange=${e => on(+e.target.value)}/>${(lo || hi) && html`<div class="row sb xs mu2"><span>${lo}</span><span>${hi}</span></div>`}</div>`;
  };
  ui.Toggle = ({ l, s, v, on }) =>
    html`<div class="row g12" style=${{ minHeight: 48, paddingBlock: 8 }}><span class="f1 col g2"><span class="md">${l}</span>${s && html`<span class="sm mu">${s}</span>`}</span><button type="button" class="sw" role="switch" aria-checked=${!!v} aria-label=${l} onClick=${() => on(!v)}></button></div>`;
  ui.Seg = ({ v, on, o, label }) =>
    html`<div class="seg" role="tablist" aria-label=${label}>${o.map(([k, n]) => html`<button key=${k} type="button" role="tab" aria-selected=${k === v} onClick=${() => on(k)}>${n}</button>`)}</div>`;
  /** Auswahl als Chips. multi: Liste von Werten, sonst Einzelwert */
  ui.Chips = ({ v, on, o, multi, sm, l, scroll }) => {
    const box = useRef(null);
    useEffect(() => {
      const e = scroll && box.current,
        a = e && e.querySelector('[aria-checked=true]');
      if (a) e.scrollTo({ left: a.offsetLeft - e.clientWidth / 2 + a.clientWidth / 2, behavior: 'smooth' });
    }, [v]);
    return html`<div class="fd">${l && html`<span class="lb">${l}</span>`}<div ref=${box} class=${scroll ? 'hs' : 'row wrap g8'} role=${multi ? 'group' : 'radiogroup'} aria-label=${l}>${o.map(
      ([k, n, ic]) => {
        const a = multi ? (v || []).includes(k) : v === k;
        return html`<button key=${k} type="button" class=${cx('ch', sm && 'sm')} ...${multi ? { 'aria-pressed': a } : { role: 'radio', 'aria-checked': a }} onClick=${() => on(multi ? (a ? v.filter(x => x !== k) : [...(v || []), k]) : k)}>${ic && html`<${Icon} n=${ic} s="18"/>`}${n}</button>`;
      },
    )}</div></div>`;
  };
  ui.Check = ({ v, on, label }) =>
    html`<button type="button" class="cb" role="checkbox" aria-checked=${!!v} aria-label=${label} onClick=${e => {
      e.stopPropagation();
      on(!v);
    }}><${Icon} n="check" s="19" w="2.6"/></button>`;

  /* ---------- Seiten, Sheets, Meldungen ---------- */
  ui.Page = ({ t, r, children, narrow, back = true }) =>
    html`<div class=${cx('screen sub', narrow && 'narrow')}><div class="in"><div class="bar">${back && html`<${ui.IB} n="left" label="Zurück" f onClick=${() => V.nav.back()}/>`}<h1 class="h3 ell">${t}</h1>${r}</div>${children}</div></div>`;
  const Sheet = (ui.Sheet = ({ t, close, foot, children, wide, step }) => {
    const ref = useRef(null),
      prev = useRef(document.activeElement),
      had = useRef(null);
    useEffect(() => {
      const el = ref.current,
        into = e => {
          had.current = e.target;
        },
        k = e => {
          if (e.key === 'Escape') {
            e.stopPropagation();
            close();
          }
          if (e.key === 'Tab' && el) {
            const f = [...el.querySelectorAll('button,input,select,textarea,a[href],[tabindex="0"]')].filter(x => !x.disabled && x.offsetParent);
            if (!f.length) return;
            if (e.shiftKey && document.activeElement === f[0]) {
              e.preventDefault();
              V.last(f).focus();
            } else if (!e.shiftKey && document.activeElement === V.last(f)) {
              e.preventDefault();
              f[0].focus();
            }
          }
        };
      el.addEventListener('keydown', k);
      el.addEventListener('focusin', into);
      el.focus({ preventScroll: true });
      return () => {
        el.removeEventListener('keydown', k);
        el.removeEventListener('focusin', into);
        try {
          prev.current && prev.current.focus({ preventScroll: true });
        } catch {
          /* Element ist weg */
        }
      };
    }, []);
    /* Neuer Schritt beginnt oben. Verschwindet dabei das Element mit dem Fokus, übernimmt ihn das Sheet. */
    useEffect(() => {
      ref.current.querySelector('.bd').scrollTop = 0;
    }, [step]);
    /* Scrollbarer Text ohne Bedienelemente muss mit der Tastatur erreichbar sein */
    useEffect(() => {
      const b = ref.current.querySelector('.bd');
      if (b.scrollHeight > b.clientHeight + 1 && !b.querySelector('button,input,select,textarea,a[href]')) b.tabIndex = 0;
      else b.removeAttribute('tabindex');
    });
    useEffect(() => {
      if (had.current && !had.current.isConnected && document.activeElement === document.body) ref.current.focus({ preventScroll: true });
    });
    /* Am Kopf nach unten ziehen schließt das Sheet */
    const drag = useRef(null),
      mv = e => {
        const s = drag.current;
        if (s == null) return;
        const y = Math.max(0, e.touches[0].clientY - s);
        ref.current.style.cssText += `;transform:translateY(${y}px);transition:none;animation:none`;
      },
      up = e => {
        const s = drag.current;
        drag.current = null;
        if (s == null) return;
        const y = e.changedTouches[0].clientY - s;
        if (y > 90) return close();
        ref.current.style.transition = 'transform .2s';
        ref.current.style.transform = '';
      };
    return html`<div class="scrim" onClick=${e => {
      if (e.target === e.currentTarget) close();
    }}><div class="sheet" ref=${ref} role="dialog" aria-modal="true" aria-label=${t} tabIndex="-1" style=${wide ? { maxWidth: 760 } : null}><div class="hd" onTouchStart=${e => {
      drag.current = e.touches[0].clientY;
    }} onTouchMove=${mv} onTouchEnd=${up}><h2 class="h2">${t}</h2><${ui.IB} n="x" label="Schließen" onClick=${close}/></div><div class="bd">${children}</div>${foot && html`<div class="ft">${foot}</div>`}</div></div>`;
  });
  V.sheets.confirm = ({ p, close }) => {
    const end = v => {
      close();
      p.done(v);
    };
    return html`<${Sheet} t=${p.title} close=${() => end(false)} foot=${html`<${ui.Btn} onClick=${() => end(false)}>${p.no || 'Abbrechen'}<//><${ui.Btn} k=${p.danger ? 'd' : 'p'} onClick=${() => end(true)}>${p.ok || 'Bestätigen'}<//>`}><p class="mu">${p.text}</p><//>`;
  };
  V.sheets.demo = ({ close }) =>
    html`<${Sheet} t="Das ist ein Demo-Profil" close=${close} foot=${html`<${ui.Btn} onClick=${close}>Weiter erkunden<//><${ui.Btn} k="p" onClick=${() => {
      close();
      V.enterOwn();
    }}>${V.hasOwn() ? 'Zu meinem Profil' : 'Eigenes Profil'}<//>`}><p>Mara Lindner ist frei erfunden: Notfallsanitäterin im Schichtdienst, Ziel Mitteldistanz-Triathlon. Alle Werte, Trainings und Mahlzeiten sind Beispieldaten.</p><p class="mu">Du kannst alles ausprobieren und verändern. Eigene Daten liegen getrennt davon und werden nie mit der Demo gemischt. Am nächsten Tag entsteht die Demo neu, damit sie zum Datum passt.</p><//>`;
  ui.Info = ({ t, children }) => {
    const [o, s] = useState(false);
    return html`<div class="col g8"><button type="button" class="row g6 sm md li" style=${{ minHeight: 36 }} aria-expanded=${o} onClick=${() => s(!o)}><${Icon} n="info" s="17"/>${t}<${Icon} n=${o ? 'up' : 'down'} s="16"/></button>${o && html`<div class="sm mu col g8">${children}</div>`}</div>`;
  };
  ui.Toast = () => {
    const t = V.useToast();
    return (
      t &&
      html`<div class="toast" role="status" key=${t.k}><span onClick=${() => V.toast(null)}>${t.text}</span>${
        t.undo &&
        html`<button type="button" onClick=${() => {
          V.toastS = null;
          V.undo();
        }}>Rückgängig</button>`
      }${
        t.act &&
        html`<button type="button" onClick=${() => {
          V.toast(null);
          t.act[1]();
        }}>${t.act[0]}</button>`
      }</div>`
    );
  };

  /* ---------- Anzeigen ---------- */
  /* Readiness: Kranz aus Teilstrichen über 270 Grad */
  ui.Gauge = ({ v, size = 168, label, color, big = 54 }) => {
    const n = 54,
      R = 74,
      col = color || (v == null ? 'var(--s4)' : v >= 64 ? 'var(--c-lime)' : v >= 50 ? 'var(--orange)' : 'var(--red)');
    return html`<div style=${{ position: 'relative', width: size, height: size }} role="img" aria-label=${v == null ? 'Keine Werte' : `Readiness ${v} von 100, ${label}`}><svg viewBox="0 0 168 168" width=${size} height=${size}>${Array.from(
      { length: n + 1 },
      (_, i) => {
        const a = ((135 + (270 * i) / n) * Math.PI) / 180,
          on = v != null && (i / n) * 100 <= v,
          edge = v != null && Math.abs((i / n) * 100 - v) <= 100 / n / 2,
          l = edge ? 19 : 12;
        return html`<line key=${i} x1=${84 + Math.cos(a) * R} y1=${84 + Math.sin(a) * R} x2=${84 + Math.cos(a) * (R - l)} y2=${84 + Math.sin(a) * (R - l)} stroke=${on ? (edge && col === 'var(--c-lime)' ? `var(--nd,${col})` : col) : 'var(--s3)'} strokeWidth=${edge ? 3.6 : 2.7} strokeLinecap="round"/>`;
      },
    )}</svg><div class="col ctr" style=${{ position: 'absolute', inset: 0 }}><span class="num" style=${{ fontSize: big, lineHeight: 0.95 }}>${v == null ? '–' : v}</span><span class="xs mu mt4">Readiness</span></div></div>`;
  };
  /* Tagesband: 24 Stunden mit Schlaf, Dienst, Terminen, freien Fenstern und Training */
  ui.DayBand = ({ st, d, now, onClick }) => {
    const i = V.day(st, d),
      a0 = V.abs(d, 0),
      pc = a => V.clamp((a - a0) / 14.4, 0, 100),
      out = [],
      seg = (k, s, e, ic, t) => {
        const x = pc(s),
          w = pc(e) - x;
        if (w > 0.4)
          out.push(
            html`<i key=${k + s} class=${k} title=${t} style=${{ left: x + '%', width: w + '%' }}>${ic && w > 6.5 ? html`<${Icon} n=${ic} s="17"/>` : ''}</i>`,
          );
      };
    seg('sl', i.sleepIn.s, i.sleepIn.e, 'bed', 'Schlaf');
    seg('sl', i.sleepOut.s, i.sleepOut.e, 'bed', 'Schlaf');
    for (const w of i.over) seg('wo', w.sp.s, w.sp.e, 'work', V.shiftName(w));
    for (const w of i.shifts) if (w.sp) seg(w.kind === 'dutysport' ? 'pr' : 'wo', w.sp.s, w.sp.e, 'work', V.shiftName(w));
    for (const w of i.priv) if (w.sp) seg('pr', w.sp.s, w.sp.e, 'user', w.title);
    if (i.nap) seg('na', i.nap.s, i.nap.e, 'zzz', 'Vorschlaf empfohlen');
    if (i.cap > 0) for (const w of i.windows) seg('fr', w.s, w.e, null, 'Freies Fenster');
    for (const s of st.plan.sessions)
      if (s.date === d && s.status !== 'skipped' && s.start)
        seg(s.status === 'done' ? 'tr dn' : 'tr', a0 + V.hm(s.start), a0 + V.hm(s.start) + Math.max(35, s.dur), V.sport(s.sport).icon, s.title);
    const B = html`<div class="band" aria-hidden=${onClick ? 'true' : undefined}>${out}${now != null && html`<i class="nw" style=${{ left: `calc(${now / 14.4}% - 1px)` }}></i>`}</div><div class="hrs" aria-hidden="true"><span>0</span><span>6</span><span>12</span><span>18</span><span>24 Uhr</span></div>`;
    return onClick
      ? html`<button type="button" style=${{ display: 'block', width: '100%' }} onClick=${onClick}>${B}<span class="sr">Tagesansicht öffnen</span></button>`
      : html`<div>${B}</div>`;
  };
  /* Belastungsprofil einer Einheit */
  ui.Profile = ({ steps, h: H = 54, dark }) => {
    const f = V.flat(steps),
      T = V.sum(f, p => p.m),
      op = [0, 0.3, 0.46, 0.66, 0.86, 1],
      ht = [0, 26, 44, 62, 81, 100];
    return html`<div class="row end" style=${{ height: H, gap: f.length > 26 ? 1 : 2 }} role="img" aria-label=${`Belastungsprofil, ${f.length} Abschnitte`}>${f.map((p, i) => html`<div key=${i} title=${`${p.t}, ${F.n(p.m, 1)} min, Zone ${p.z}`} style=${{ flex: `${p.m / T} 1 0`, height: ht[p.z] + '%', background: dark ? 'var(--hon)' : 'var(--c-lime)', opacity: op[p.z], borderRadius: 3 }}></div>`)}</div>`;
  };
  ui.Fig = ({ id, t = 1, class: c = 'th', anim }) => {
    const ex = V.ex(id),
      ref = useRef(null);
    useEffect(() => {
      if (!anim || !ref.current || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
      const P = V.POSES[ex.pose] || {},
        T = P.hold ? 5200 : 2900;
      let r, t0;
      const f = n => {
        t0 = t0 || n;
        const x = ((n - t0) % T) / T,
          y = x < 0.42 ? x / 0.42 : x < 0.52 ? 1 : x < 0.92 ? 1 - (x - 0.52) / 0.4 : 0,
          e = y * y * (3 - 2 * y);
        if (ref.current) ref.current.innerHTML = V.figure(ex, e);
        r = requestAnimationFrame(f);
      };
      r = requestAnimationFrame(f);
      return () => cancelAnimationFrame(r);
    }, [id, anim]);
    const s = useMemo(() => ({ __html: V.figure(ex, t) }), [id, t]);
    return html`<span class=${cx('fgw', c)}><svg ref=${ref} viewBox="-4 -14 128 126" role="img" aria-label=${ex.name} dangerouslySetInnerHTML=${s}></svg></span>`;
  };
  ui.Body = ({ vals, h: H = 210, onPick }) =>
    html`<div class="row ctr g16" onClick=${
      onPick &&
      (e => {
        const m = e.target.getAttribute && e.target.getAttribute('data-m');
        if (m) onPick(m);
      })
    }>${['front', 'back'].map(v => html`<svg key=${v} viewBox="12 2 76 170" height=${H} role="img" aria-label=${v === 'front' ? 'Muskelkarte Vorderseite' : 'Muskelkarte Rückseite'} style=${{ cursor: onPick ? 'pointer' : 'default' }} dangerouslySetInnerHTML=${{ __html: V.bodyMap(vals, v) }}></svg>`)}</div>`;
  ui.RImg = ({ r, class: c = 'thumb', style }) =>
    html`<img class=${c} style=${style} src=${V.recipeImg(r)} alt=${'Illustration: ' + r.name} loading="lazy" decoding="async"/>`;
  ui.Spark = ({ data, w = 74, h: H = 26, c = 'var(--ink3)' }) => {
    const v = data.filter(x => x != null);
    if (v.length < 2) return null;
    const lo = Math.min(...v),
      hi = Math.max(...v),
      k = hi - lo || 1,
      P = data.map((x, i) => (x == null ? null : [2 + (i / (data.length - 1)) * (w - 6), H - 4 - ((x - lo) / k) * (H - 8)])).filter(Boolean);
    return html`<svg width=${w} height=${H} aria-hidden="true"><path d=${'M' + P.map(p => p.map(q => q.toFixed(1)).join(' ')).join('L')} fill="none" stroke=${c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/><circle cx=${V.last(P)[0]} cy=${V.last(P)[1]} r="2.8" fill="var(--c-lime)"/></svg>`;
  };

  /* ---------- Diagramm: Linie, Fläche, Balken, gestapelte Balken ----------
   data: [{ l Achsentext, full Langtext, v oder [Werte] }], series: [{ name, c, type }], ref: Zielwert, band: [von, bis] */
  const nice = (lo, hi, n = 3) => {
    const s = (hi - lo) / n || 1,
      m = 10 ** Math.floor(Math.log10(s)),
      k = [1, 2, 2.5, 5, 10].find(q => q * m >= s) * m,
      a = Math.floor(lo / k) * k,
      o = [];
    for (let v = a; v < hi + k * 0.999; v += k) o.push(+v.toFixed(6));
    return o;
  };
  ui.Chart = ({ data, series, h: H = 168, fmt = x => F.n(x, 1), ref: _r, goal, band, zero, stack, inv, min: mn, max: mx, tipX }) => {
    const [box, W] = V.useWidth(),
      [a, setA] = useState(null),
      S = series || [{ name: '', c: 'c-lime', type: 'line' }],
      val = d => (Array.isArray(d.v) ? d.v : [d.v]),
      bars = S.some(s => s.type === 'bar'),
      all = data.flatMap(d => {
        const v = val(d).filter(x => x != null && isFinite(x));
        return stack ? [V.sum(v)] : v;
      });
    if (goal) all.push(goal.v);
    if (band) all.push(...band);
    if (!data.some(d => val(d).some(x => x != null && (x !== 0 || !bars))))
      return html`<div class="col ctr sm mu" style=${{ height: H }}>Für diesen Zeitraum liegen keine Daten vor.</div>`;
    let lo = bars || zero ? 0 : Math.min(...all),
      hi = Math.max(...all);
    if (mn != null) lo = Math.min(lo, mn);
    if (mx != null) hi = Math.min(hi, mx);
    if (!bars && !zero) {
      const p = (hi - lo) * 0.12 || Math.abs(hi) * 0.03 || 1;
      lo -= p;
      hi += p;
    }
    const tk = nice(lo, hi, 3);
    lo = bars || zero ? 0 : tk[0];
    hi = V.last(tk);
    if (mx != null && hi > mx) {
      hi = mx;
      while (V.last(tk) > mx) tk.pop();
    }
    const L = 4,
      lab = Math.max(...tk.map(t => fmt(t).length)) * 6.3 + 8,
      R = Math.min(64, lab),
      B = 22,
      T = 8,
      iw = Math.max(10, W - L - R),
      ih = H - T - B,
      n = data.length,
      bw = iw / n,
      X = i => L + bw * (i + 0.5),
      Y = v => {
        const q = (v - lo) / (hi - lo || 1);
        return T + ih * (inv ? q : 1 - q);
      };
    const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw / 56)))),
      labs = (() => {
        const o = [];
        let r = -99;
        for (let i = 0; i < n; i += every) {
          const w = data[i].l.length * 6.1,
            x = V.clamp(X(i), w / 2, W - R - w / 3);
          if (x - w / 2 < r + 7 || (i > 0 && i > n - 1 - every * 0.4 && i !== n - 1)) continue;
          o.push([i, x]);
          r = x + w / 2;
        }
        return o;
      })(),
      pick = e => {
        const r = e.currentTarget.getBoundingClientRect(),
          x = e.clientX - r.left;
        setA(V.clamp(Math.floor((x - L) / bw), 0, n - 1));
      };
    const path = k => {
      let d = '',
        pen = false;
      data.forEach((q, i) => {
        const v = val(q)[k];
        if (v == null || !isFinite(v)) {
          return;
        }
        d += (pen ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1);
        pen = true;
      });
      return d;
    };
    const col = c => `var(--${c})`,
      bwid = Math.max(2, Math.min(24, bw * 0.62));
    const dA = a != null && data[a] ? data[a] : null;
    return html`<div class="cht" ref=${box} style=${{ height: H }} tabIndex="0" role="img" aria-label=${`Diagramm mit ${n} Werten${S[0].name ? ': ' + S.map(s => s.name).join(', ') : ''}`} onPointerDown=${pick} onPointerMove=${e => {
      if (e.pointerType === 'mouse' || e.buttons) pick(e);
    }} onPointerLeave=${e => {
      if (e.pointerType === 'mouse') setA(null);
    }} onKeyDown=${e => {
      if (e.key === 'ArrowRight') setA(Math.min(n - 1, (a ?? -1) + 1));
      if (e.key === 'ArrowLeft') setA(Math.max(0, (a ?? n) - 1));
    }} onBlur=${() => setA(null)}>
    ${
      W > 0 &&
      html`<svg width=${W} height=${H}>
      ${tk.map(t => html`<g key=${t}><line x1=${L} x2=${L + iw} y1=${Y(t)} y2=${Y(t)} stroke="var(--line)" strokeWidth="1"/><text x=${W - 1} y=${Y(t) + 4} textAnchor="end">${fmt(t)}</text></g>`)}
      ${band && html`<rect x=${L} width=${iw} y=${Math.min(Y(band[0]), Y(band[1]))} height=${Math.abs(Y(band[0]) - Y(band[1]))} fill="var(--ink)" opacity=".07"/>`}
      ${labs.map(([i, x]) => html`<text key=${i} x=${x} y=${H - 5} textAnchor="middle">${data[i].l}</text>`)}
      ${dA && !bars && html`<line x1=${X(a)} x2=${X(a)} y1=${T} y2=${T + ih} stroke="var(--line2)"/>`}
      ${S.map((s, k) =>
        s.type === 'bar'
          ? data.map((q, i) => {
              const v = val(q);
              if (!v[k]) return null;
              const b0 = stack ? V.sum(v.slice(0, k)) : 0,
                nb = S.filter(z => z.type === 'bar').length,
                wd = stack ? bwid : Math.max(2, (bwid - (nb - 1) * 2) / nb),
                x = stack ? X(i) - wd / 2 : X(i) - bwid / 2 + k * (wd + 2),
                y1 = Y(b0 + v[k]),
                y0 = Y(b0) - (stack && b0 > 0 ? 2 : 0),
                hh = Math.max(1, y0 - y1),
                top = !stack || !v.slice(k + 1).some(z => z),
                r = top ? Math.min(4, wd / 2, hh) : 0;
              return html`<path key=${k + '_' + i} d=${`M${x} ${y0}V${y1 + r}Q${x} ${y1} ${x + r} ${y1}H${x + wd - r}Q${x + wd} ${y1} ${x + wd} ${y1 + r}V${y0}Z`} fill=${q.c ? col(q.c) : col(s.c)} opacity=${(q.dim ? 0.38 : 1) * (a == null || a === i ? 1 : 0.55)}/>`;
            })
          : null,
      )}
      ${goal && html`<g><line x1=${L} x2=${L + iw} y1=${Y(goal.v)} y2=${Y(goal.v)} stroke="var(--ink2)" strokeWidth="1.5" strokeDasharray="6 4"/><text x=${L + 2} y=${Y(goal.v) - 5} style=${{ fill: 'var(--ink)', paintOrder: 'stroke', stroke: 'var(--s1)', strokeWidth: 4, strokeLinejoin: 'round' }}>${goal.l}</text></g>`}
      ${S.map((s, k) => {
        if (s.type === 'bar') return null;
        const d = path(k),
          pts = data.map((q, i) => [i, val(q)[k]]).filter(q => q[1] != null && isFinite(q[1])),
          e = V.last(pts);
        return html`<g key=${k}>${s.area && pts.length > 1 && html`<path d=${`${d}L${X(e[0])} ${T + ih}L${X(pts[0][0])} ${T + ih}Z`} fill=${col(s.c)} opacity=".1"/>`}${s.dots ? pts.map(q => html`<circle key=${q[0]} cx=${X(q[0])} cy=${Y(q[1])} r="2.6" fill=${col(s.c)} opacity=".5"/>`) : html`<path d=${d} fill="none" stroke=${col(s.c)} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" strokeDasharray=${s.dash || ''}/>`}${e && !s.dash && html`<circle cx=${X(e[0])} cy=${Y(e[1])} r="4.2" fill=${col(s.c)} stroke="var(--s1)" strokeWidth="2"/>`}${dA && val(dA)[k] != null && html`<circle cx=${X(a)} cy=${Y(val(dA)[k])} r="4.6" fill=${col(s.c)} stroke="var(--s1)" strokeWidth="2"/>`}</g>`;
      })}
    </svg>`
    }
    ${dA && html`<div class="tip" style=${{ left: V.clamp(X(a), 66, W - 70), top: -6 }}><span>${dA.full || dA.l}</span>${S.map((s, k) => val(dA)[k] != null && html`<div key=${k}><b>${fmt(val(dA)[k])}</b>${s.name && html` <span>${s.name}</span>`}</div>`)}${stack && html`<div><b>${fmt(V.sum(val(dA)))}</b> <span>gesamt</span></div>`}${tipX && tipX(dA)}</div>`}
  </div>`;
  };
  /** Diagrammkarte mit Kennzahl, Legende und Tabellenansicht */
  ui.ChartCard = ({ t, v, u, d, s, data, series, fmt = x => F.n(x, 1), children, info, demo, ...x }) => {
    const [tb, setTb] = useState(false),
      S = series || [{ name: t, c: 'c-lime' }],
      val = q => (Array.isArray(q.v) ? q.v : [q.v]),
      rows = data.filter(q => val(q).some(z => z != null));
    return html`<section class="card col g12"><div class="row top sb g8"><div class="col g4"><h2 class="h3">${t}</h2>${v != null && html`<${ui.Big} v=${v} u=${u} c="n2"/>`}${d && html`<span class="sm mu">${d}</span>`}</div><button type="button" class="ib" style=${{ margin: '-9px -9px 0 0' }} aria-label=${tb ? 'Diagramm zeigen' : 'Werte als Tabelle zeigen'} aria-pressed=${tb} title=${tb ? 'Diagramm' : 'Tabelle'} onClick=${() => setTb(!tb)}><${Icon} n=${tb ? 'chart' : 'list'} s="20"/></button></div>
    ${S.length > 1 && html`<div class="lg">${S.map((q, i) => html`<span key=${i}><i class=${q.type === 'bar' ? '' : 'ln'} style=${{ background: `var(--${q.c})` }}></i>${q.name}</span>`)}</div>`}
    ${
      tb
        ? html`<div style=${{ maxHeight: 260, overflow: 'auto' }}><table class="tbl"><thead><tr><th>Zeitraum</th>${S.map((q, i) => html`<th key=${i}>${q.name || t}</th>`)}</tr></thead><tbody>${rows
            .slice()
            .reverse()
            .map(
              (q, i) => html`<tr key=${i}><td>${q.full || q.l}</td>${val(q).map((z, k) => html`<td key=${k}>${z == null ? '–' : fmt(z)}</td>`)}</tr>`,
            )}</tbody></table></div>`
        : html`<${ui.Chart} data=${data} series=${series} fmt=${fmt} ...${x}/>`
    }
    ${children}${s && html`<p class="sm mu">${s}</p>`}${info && html`<${ui.Info} t="So wird gerechnet">${info}<//>`}</section>`;
  };
  /* Sichere Textdarstellung für Coach-Antworten: Absätze, Listen, Fettung – niemals HTML */
  ui.Md = ({ t }) => {
    const inl = (s, k) =>
        s
          .split(/(\*\*[^*]+\*\*)/)
          .map((p, i) =>
            /^\*\*[^*]+\*\*$/.test(p)
              ? html`<b key=${k + '_' + i} class="md">${p.slice(2, -2)}</b>`
              : p.replace(/(^|\s)[*_]([^*_]+)[*_](?=\s|$|[.,;:!?])/g, '$1$2'),
          ),
      out = [];
    let L = null;
    String(t)
      .split('\n')
      .forEach((r, i) => {
        const s = r.trim(),
          b = /^[-•*]\s+(.*)/.exec(s),
          n = /^\d+[.)]\s+(.*)/.exec(s);
        if (b || n) {
          const k = b ? 'ul' : 'ol';
          if (!L || L.k !== k) {
            L = { k, i: [] };
            out.push(L);
          }
          L.i.push((b || n)[1]);
        } else {
          L = null;
          if (s) out.push(s.replace(/^#{1,4}\s*/, ''));
        }
      });
    return html`${out.map((o, i) => (typeof o === 'string' ? html`<p key=${i}>${inl(o, i)}</p>` : o.k === 'ul' ? html`<ul key=${i}>${o.i.map((x, j) => html`<li key=${j}>${inl(x, j)}</li>`)}</ul>` : html`<ol key=${i}>${o.i.map((x, j) => html`<li key=${j}>${inl(x, j)}</li>`)}</ol>`))}`;
  };
  ui.sportTone = s => ({ lime: 'c-lime', blue: 'c-blue', orange: 'c-orange', grey: 'c-grey', ink: '' })[V.sport(s).c];
  ui.Err = class extends React.Component {
    constructor(p) {
      super(p);
      this.state = { e: null };
    }
    static getDerivedStateFromError(e) {
      return { e };
    }
    componentDidCatch(e) {
      console.error(e);
    }
    componentDidUpdate(p) {
      if (p.k !== this.props.k && this.state.e) this.setState({ e: null });
    }
    render() {
      return this.state.e
        ? html`<div class="screen"><div class="in"><${ui.Empty} icon="alert" t="Dieser Bereich konnte nicht angezeigt werden" x=${'Deine Daten sind davon nicht betroffen. Technischer Hinweis: ' + String(this.state.e.message || this.state.e).slice(0, 140)} a="Zur Startseite" onA=${() => {
            this.setState({ e: null });
            V.nav.reset();
          }}/></div></div>`
        : this.props.children;
    }
  };
})();
