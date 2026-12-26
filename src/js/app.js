/* VITALIS – App-Rahmen: Start, Tab-Leiste, Seitenstapel, Sheets, Farbschema */
(() => {
  const { useEffect } = React,
    { html, ui, nav } = V,
    { Icon, Mark } = ui;
  const TABS = [
    ['home', 'Home', 'home'],
    ['training', 'Training', 'train'],
    ['food', 'Ernährung', 'food'],
    ['recovery', 'Recovery', 'hbeat'],
    ['insights', 'Insights', 'chart'],
  ];

  const TabBar = ({ n }) =>
    html`<nav class="tabs" aria-label="Hauptnavigation"><div class="tabbar">${TABS.map(([k, t, i]) => html`<button key=${k} type="button" aria-current=${n.tab === k && !n.coach ? 'page' : undefined} onClick=${() => nav.tab(k)}><${Icon} n=${i} s="23" w=${n.tab === k ? 2 : 1.7}/>${t}</button>`)}</div><button type="button" class="aib" aria-label="VITALIS AI öffnen" onClick=${() => nav.coach(true)}><${Mark} s="26"/></button></nav>`;
  const Side = ({ n, st }) =>
    html`<nav class="side" aria-label="Hauptnavigation"><div class="row g10" style=${{ padding: '0 13px 20px' }}><span class="li"><${Mark} s="25"/></span><span class="h2" style=${{ letterSpacing: '.02em', fontWeight: 720 }}>VITALIS</span></div>${TABS.map(([k, t, i]) => html`<button key=${k} type="button" class="nv" aria-current=${n.tab === k && !n.coach && !(n.stack[0] && ['profile', 'events', 'calendar', 'roster'].includes(n.stack[0].v)) ? 'page' : undefined} onClick=${() => nav.tab(k)}><${Icon} n=${i} s="22"/>${t}</button>`)}<button type="button" class="nv" aria-current=${n.stack[0] && n.stack[0].v === 'calendar' ? 'page' : undefined} onClick=${() => {
      nav.tab(n.tab);
      nav.push('calendar', { view: 'week' });
    }}><${Icon} n="calev"/>Kalender</button><button type="button" class="nv" aria-current=${n.stack[0] && n.stack[0].v === 'events' ? 'page' : undefined} onClick=${() => {
      nav.tab(n.tab);
      nav.push('events');
    }}><${Icon} n="trophy"/>Wettkämpfe</button><span class="f1"></span><button type="button" class="btn p" style=${{ marginBottom: 8 }} onClick=${() => nav.coach(true)}><${Mark} s="20"/>VITALIS AI</button><button type="button" class="nv" aria-current=${n.stack[0] && n.stack[0].v === 'profile' ? 'page' : undefined} onClick=${() => {
      nav.tab(n.tab);
      nav.push('profile');
    }}><${Icon} n="user"/>${st.profile.name || 'Profil'}</button></nav>`;

  const Welcome = () => {
    V.useInbox();
    V.useSync();
    const ins = V.useInstall ? V.useInstall() : false; // nur in der Web-App: erst ablegen, dann einrichten
    const own = V.hasOwn(),
      dr = !own && V.hasDraft(),
      pc = !own && V.phonePending(V.blank());
    return html`<div class="full" style=${{ animation: 'none' }}><div class="screen" style=${{ paddingBottom: 'calc(var(--sab) + 20px)', display: 'flex' }}><div class="in" style=${{ flex: 1, gap: 0, maxWidth: 560 }}>
  <div class="row g10 li" style=${{ paddingTop: 10 }}><${Mark} s="24"/><span class="h3" style=${{ letterSpacing: '.03em', color: 'var(--ink)', fontWeight: 720 }}>VITALIS</span></div>
  ${ins ? html`<div class="fn" style=${{ height: 26 }}></div>` : html`<${Dial}/>`}
  <h1 class="h0" style=${{ fontSize: 'clamp(33px,9.4vw,46px)' }}>Your body.<br/>Your goals.<br/>Your performance.</h1>
  <p class="mu mt16" style=${{ maxWidth: '40ch' }}>Training, Ernährung und Erholung in einem Plan, der sich nach deinem Alltag und deinem Dienst richtet, nicht umgekehrt.</p>
  ${ins ? html`<div class="mt24"><${V.InstallCard} first=${!own}/></div>` : V.guest() && html`<div class="mt24"><${V.GuestNote}/></div>`}<div class="col g10 mt24"><${ui.Btn} k=${ins || V.guest() ? '' : 'p'} w onClick=${() => (own ? V.enterOwn() : V.beginSetup())}>${own ? 'Mein Profil öffnen' : dr ? 'Einrichtung fortsetzen' : 'Profil einrichten'}<//>${V.WEB && !own && html`<${ui.Btn} w icon="paste" onClick=${() => nav.sheet('code', { only: 1 })}>Ich habe einen Sicherungscode<//>`}<${ui.Btn} w onClick=${() => V.enterDemo()}>Mit Demo-Profil erkunden<//></div>
  ${pc && html`<div class="row top g10 mt16"><${Icon} n="calcheck" s="20" c="li"/><p class="f1 sm">Dein Dienstplan aus dem Kalender liegt schon bereit. Du prüfst ihn in der Einrichtung unter „Wie arbeitest du?“.</p></div>`}<p class="xs mu2 mt16">Die Einrichtung dauert etwa vier Minuten, vieles ist freiwillig. VITALIS ersetzt keine ärztliche Beratung.</p>${
    dr &&
    html`<button type="button" class="sm md mu mt8" style=${{ minHeight: 40, textAlign: 'left' }} onClick=${async () => {
      if (
        await V.confirm({
          title: 'Neu beginnen?',
          text: 'Deine bisherigen Angaben aus der begonnenen Einrichtung werden verworfen.',
          ok: 'Neu beginnen',
          danger: true,
        })
      )
        V.beginSetup(true);
    }}>Begonnene Einrichtung verwerfen</button>`
  }
</div></div></div>`;
  };
  /* Startbild: 24-Stunden-Zifferblatt mit Schlaf, Dienst und Trainingsfenster */
  const Dial = () => {
    const R = 118,
      p = (h, r) => {
        const a = (((h / 24) * 360 - 90) * Math.PI) / 180;
        return [150 + Math.cos(a) * r, 132 + Math.sin(a) * r];
      },
      kind = h => (h >= 22.5 || h < 6.5 ? 's' : h >= 8 && h < 16 ? 'w' : h >= 17 && h < 18.5 ? 't' : 'f');
    return html`<svg viewBox="0 0 300 268" style=${{ width: '100%', minHeight: 120, maxHeight: 'min(40vh,330px)', margin: '18px 0 20px' }} role="img" aria-label="Zifferblatt eines Tages mit Schlaf, Dienst und Trainingsfenster">${Array.from(
      { length: 144 },
      (_, i) => {
        const h = i / 6,
          k = kind(h),
          l = k === 't' ? 34 : k === 'w' ? 17 : k === 's' ? 13 : 8,
          a = p(h, R),
          b = p(h, R - l);
        return html`<line key=${i} x1=${a[0]} y1=${a[1]} x2=${b[0]} y2=${b[1]} stroke=${k === 't' ? 'var(--lime)' : k === 's' ? 'var(--blue)' : k === 'w' ? 'var(--ink2)' : 'var(--s4)'} strokeWidth=${k === 't' ? 3.4 : 2.1} strokeLinecap="round" opacity=${k === 's' ? 0.75 : 1}/>`;
      },
    )}${[
      [0, '24'],
      [6, '6'],
      [12, '12'],
      [18, '18'],
    ].map(([h, t]) => {
      const q = p(h, R - 50);
      return html`<text key=${t} x=${q[0]} y=${q[1] + 5} textAnchor="middle" fill="var(--ink3)" fontSize="13" fontFamily="var(--ff)">${t}</text>`;
    })}<text x="150" y="129" textAnchor="middle" fill="var(--ink)" fontSize="25" fontWeight="640" fontFamily="var(--ff-d)">17:00</text><text x="150" y="149" textAnchor="middle" fill="var(--ink2)" fontSize="12.5" fontFamily="var(--ff)">dein Fenster heute</text></svg>`;
  };

  /** Gezeigte Ansicht: „Elfenbein“ ist immer hell, „Lime“ richtet sich nach der gewählten Helligkeit */
  V.lookOf = ({ theme: t, scheme }) =>
    scheme === 'ivory'
      ? 'ivory'
      : t !== 'auto'
        ? t
        : document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme:light)').matches ? 'light' : 'dark');
  const useTheme = ({ theme: t, scheme }) =>
    useEffect(() => {
      const auto = t === 'auto' && scheme !== 'ivory',
        f = () => window.VITALIS_LOOK.set(V.lookOf({ theme: t, scheme }));
      f();
      V.ls.set('look', auto ? 'auto' : V.lookOf({ theme: t, scheme })); // für den nächsten Start, siehe look.js
      if (!auto) return;
      const o = new MutationObserver(f),
        q = matchMedia('(prefers-color-scheme:light)');
      o.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      q.addEventListener('change', f);
      return () => {
        o.disconnect();
        q.removeEventListener('change', f);
      };
    }, [t, scheme]);

  /* Bildschirmtastatur: Eingabefeld im eigenen Scrollbereich sichtbar halten, untere Leisten über die Tastatur heben */
  const useKeyboard = () =>
    useEffect(() => {
      const vv = window.visualViewport,
        fit = () => {
          const k = vv ? Math.max(0, innerHeight - vv.height - vv.offsetTop) : 0;
          document.documentElement.style.setProperty('--kb', (k > 80 ? k : 0) + 'px');
        };
      const f = e => {
        const t = e.target;
        if (!/INPUT|TEXTAREA/.test(t.tagName) || /range|checkbox|file|date|time/.test(t.type) || !matchMedia('(pointer:coarse)').matches) return;
        setTimeout(() => {
          let b = t.parentElement;
          while (b && b !== document.body && !(b.scrollHeight > b.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(b).overflowY)))
            b = b.parentElement;
          if (!b || b === document.body) return;
          const r = t.getBoundingClientRect(),
            q = b.getBoundingClientRect();
          if (r.top < q.top + 20 || r.bottom > q.top + q.height * 0.55)
            b.scrollTo({ top: b.scrollTop + r.top - q.top - q.height * 0.28, behavior: 'smooth' });
        }, 320);
      };
      document.addEventListener('focusin', f);
      if (vv) {
        vv.addEventListener('resize', fit);
        vv.addEventListener('scroll', fit);
      }
      return () => {
        document.removeEventListener('focusin', f);
        if (vv) {
          vv.removeEventListener('resize', fit);
          vv.removeEventListener('scroll', fit);
        }
      };
    }, []);
  /* ---------- Sprungziele ----------
     Adressen wie #training, #krank oder #einheit-<Kennung>, etwa aus dem iPhone-Widget. Bereiche öffnen sofort,
     alles andere erst, wenn das Profil da ist. */
  const GOALS = {
    krank: () => nav.sheet('ill'),
    kalender: () => nav.push('calendar', { view: 'week' }),
    dienstplan: () => nav.sheet('dutySync'),
    widget: () => nav.sheet('widget'),
    sicherungscode: () => nav.sheet('code'),
  };
  let goal = null;
  const aim = () => {
    const t = (location.hash || '').slice(1);
    if (GOALS[t] || /^einheit-[\w-]+$/.test(t)) goal = t;
    return goal;
  };
  const useGoal = (st, n, b) => {
    const s = V.useSync(),
      ok = b === 'app' && st.onboarded && !n.onb && !(st.live && !n.min);
    useEffect(() => {
      if (!goal || !ok) return;
      const id = goal.startsWith('einheit-') && goal.slice(8),
        q = id && st.plan.sessions.find(x => x.id === id);
      if (id && !q && ['init', 'offline'].includes(s.state)) return; // Kontostand kommt noch
      const g = goal;
      goal = null;
      nav.closeAll();
      if (!id) {
        nav.tab(n.tab);
        return GOALS[g]();
      }
      nav.tab('training', 'week');
      if (q) nav.push('session', { id });
      else V.toast('Diese Einheit steht nicht mehr im Plan');
    }, [ok, s.state, st, n.goal]);
  };
  const App = () => {
    const st = V.useSt(),
      n = V.useNav(),
      b = V.useBoot(),
      sv = V.useStrava(),
      day = V.D.iso(V.useNow(60000));
    useTheme(st.settings);
    useEffect(() => {
      if (st.mode === 'demo' && st.demoDate && st.demoDate !== day && !n.stack.length && !n.sheets.length && !st.live) V.enterDemo();
    }, [day]); // Tageswechsel: Demo passend zum neuen Datum
    useKeyboard();
    useGoal(st, n, b);
    V.useSyncArrival();
    V.useIllShift();
    useEffect(() => {
      if (b === 'app') V.stravaCheck();
    }, [b, sv.ready, st.mode, !!(st.settings.strava || {}).auto]);
    useEffect(() => {
      const f = e => {
        if (e.key !== 'Escape' || nav.s.sheets.length || nav.s.onb) return;
        if (nav.s.coach) nav.coach(false);
        else if (nav.s.stack.length) nav.back();
      };
      addEventListener('keydown', f);
      return () => removeEventListener('keydown', f);
    }, []);
    if (b === 'wait') return html`<div class="app"><${Splash}/></div>`;
    if (b === 'welcome') return html`<div class="app"><${Welcome}/>${n.sheets.map(renderSheet)}<${ui.Toast}/></div>`;
    if (n.onb)
      return html`<div class="app"><${ui.Err} k="onb"><${V.Onboarding} mode=${n.onb.mode}/><//>${n.sheets.map(renderSheet)}<${ui.Toast}/></div>`;
    const top = V.last(n.stack),
      Tab = V.tabs[n.tab],
      View = top && V.views[top.v];
    return html`<div class="app"><${Side} n=${n} st=${st}/><main class="main"><${ui.Err} k=${n.tab + (top ? top.k : '') + JSON.stringify(n.sub)}>${top ? (View ? html`<${View} key=${top.k} p=${top.p}/>` : html`<${ui.Page} t="Seite fehlt"><${ui.Empty} icon="alert" t="Diese Seite gibt es nicht"/><//>`) : html`<${Tab} key=${n.tab}/>`}<//><${V.LiveBar}/><${TabBar} n=${n}/></main>
    ${st.live && !n.min && html`<${ui.Err} k="live"><${V.Live}/><//>`}${n.coach && html`<${ui.Err} k="coach"><${V.Coach}/><//>`}${n.sheets.map(renderSheet)}<${ui.Toast}/></div>`;
  };
  const renderSheet = s => {
    const S = V.sheets[s.v];
    return S
      ? html`<${ui.Err} key=${s.k} k=${s.k}><${S} p=${s.p} close=${() => nav.set({ sheets: nav.s.sheets.filter(x => x.k !== s.k) })}/><//>`
      : null;
  };
  const Splash = () =>
    html`<div class="col ctr f1 g12"><span class="li"><${Mark} s="54"/></span><span class="h2" style=${{ letterSpacing: '.03em', fontWeight: 720 }}>VITALIS</span><span class="sm mu">Your body. Your goals. Your performance.</span></div>`;

  /* Zustand über neue Versionen hinweg behalten */
  const boot = d => {
    if (d && d.nav) nav.s = { ...nav.s, tab: d.nav.tab, sub: d.nav.sub, stack: (d.nav.stack || []).filter(x => V.views[x.v]) };
    const t = (location.hash || '').slice(1);
    if (TABS.some(x => x[0] === t) && !(d && d.nav)) nav.s.tab = t;
    if (!(d && d.nav)) aim();
    V.start();
    if (d && d.nav && d.nav.onb) {
      if (d.nav.onb.mode === 'new') V.beginSetup();
      else if (V.boot === 'app') nav.s.onb = d.nav.onb;
    }
    ReactDOM.createRoot(document.getElementById('root')).render(html`<${App}/>`);
  };
  try {
    const hot = window.claude && window.claude.hot;
    if (hot && hot.snapshot)
      hot.snapshot(() => {
        V.flush && V.flush();
        return { nav: { tab: nav.s.tab, sub: nav.s.sub, stack: nav.s.stack, onb: nav.s.onb } };
      });
    if (hot && hot.ready) hot.ready(boot);
    else boot((hot && hot.data) || {});
  } catch (e) {
    console.error(e);
    boot({});
  }
  addEventListener('hashchange', () => {
    const t = location.hash.slice(1);
    if (TABS.some(x => x[0] === t) && t !== nav.s.tab) nav.tab(t);
    else if (aim()) nav.set({ goal: (nav.s.goal || 0) + 1 });
  });
})();
