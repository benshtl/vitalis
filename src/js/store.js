/* VITALIS – Gemeinsamer Datenbestand, Speicherung, Navigation.
   Alle Bereiche lesen und schreiben denselben Zustand (V.st). Geändert wird nur über V.mut, das Kopien anlegt,
   Rückgängig ermöglicht und das Speichern anstößt.
   Speicherorte: eigenes Profil im privaten Artifact-Speicher des Claude-Kontos plus Kopie im Browser,
   Demo-Profil ausschließlich im Browser. */
(() => {
  const { D } = V,
    LS = 'vitalis.v1.';
  const ls = {
    get(k) {
      try {
        return JSON.parse(localStorage.getItem(LS + k));
      } catch {
        return null;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(LS + k, JSON.stringify(v));
        return true;
      } catch {
        return false;
      }
    },
    del(k) {
      try {
        localStorage.removeItem(LS + k);
      } catch {
        /* ohne Speicher weiterarbeiten */
      }
    },
  };
  V.ls = ls;
  const emitter = () => {
    const s = new Set();
    return { on: f => (s.add(f), () => s.delete(f)), fire: () => s.forEach(f => f()) };
  };

  /* ---------- Zustand ---------- */
  let st = V.blank(),
    ver = 0,
    undo = null;
  const subs = emitter();
  let own = null,
    demo = null; // zwei getrennte Bestände
  Object.defineProperty(V, 'st', { get: () => st });
  V.sub = subs.on;
  const apply = s => {
    st = s;
    ver++;
    const u = s.settings.units;
    V.U.set = { ...u };
    V.customEx = null;
    if (s.mode === 'demo') demo = s;
    else own = s;
    subs.fire();
  };
  V.useSt = () => React.useSyncExternalStore(subs.on, () => st);

  /** Änderung am Datenbestand. keys: betroffene Teilbereiche, fn: verändert die Kopie. */
  V.mut = (keys, fn, o = {}) => {
    const n = { ...st };
    for (const k of keys) n[k] = structuredClone(st[k]);
    const r = fn(n);
    if (r === false) return false;
    if (o.undo !== false) undo = { mode: st.mode, prev: Object.fromEntries(keys.map(k => [k, st[k]])), label: o.label || '' };
    apply(n);
    save();
    if (o.toast) V.toast(o.toast, { undo: o.undo !== false });
    return true;
  };
  V.undo = () => {
    if (!undo || undo.mode !== st.mode) return;
    const u = undo;
    undo = null;
    if (u.peer !== undefined) ls.set('peer', u.peer);
    apply({ ...st, ...u.prev });
    save();
    V.toast('Rückgängig gemacht');
  };

  /* ---------- Aufteilung in Dokumente (max. 256 KB je Dokument) ---------- */
  /* Nur Dokumente, die diese Fassung selbst anlegt, darf sie beim Abgleich entfernen. So überlebt, was eine neuere Fassung auf einem anderen Gerät ergänzt. */
  const MINE = /^(core|lib|meals|body|chat|live|ill|(cal|ses|log|food|rec)-.*)$/;
  const quarter = d => d.slice(0, 4) + 'Q' + (1 + Math.floor((+d.slice(5, 7) - 1) / 3));
  const pack = s => {
    const o = {},
      t = D.today(),
      cut = D.add(t, -420);
    o.core = {
      v: 1,
      profile: s.profile,
      settings: s.settings,
      types: s.types,
      events: s.events,
      onboarded: s.onboarded,
      pid: s.pid || null,
      plan: { start: s.plan.start, baseHours: s.plan.baseHours, dropped: s.plan.dropped.slice(0, 20) },
      dismissed: Object.fromEntries(Object.entries(s.ui.dismissed || {}).filter(([k]) => k.slice(0, 10) >= D.add(t, -2))),
    };
    for (const [n, L] of [
      ['cal', s.cal.filter(e => e.date >= cut)],
      ['ses', s.plan.sessions.filter(e => e.date >= cut)],
      ['log', s.log],
    ])
      for (const [q, l] of Object.entries(V.group(L, x => quarter(x.date)))) o[n + '-' + q] = { list: l };
    for (const [d, v] of Object.entries(s.food.days)) {
      const k = 'food-' + d.slice(0, 7);
      (o[k] = o[k] || { days: {} }).days[d] = v;
    }
    for (const [d, v] of Object.entries(s.rec)) {
      const k = 'rec-' + d.slice(0, 4);
      (o[k] = o[k] || { days: {} }).days[d] = v;
    }
    o.lib = s.lib;
    o.meals = { plan: Object.fromEntries(Object.entries(s.mealplan).filter(([d]) => d >= D.add(t, -60))), shop: s.shop };
    o.body = { list: s.body };
    o.ill = { list: s.ill || [] };
    o.chat = { list: s.chat.slice(-40) };
    o.live = { live: s.live };
    return o;
  };
  const unpack = o => {
    const s = V.blank(),
      c = o.core;
    if (!c) return null;
    Object.assign(s, {
      profile: merge(s.profile, c.profile),
      settings: merge(s.settings, c.settings),
      types: c.types || s.types,
      events: c.events || [],
      onboarded: !!c.onboarded,
      pid: c.pid || null,
    });
    s.ui.dismissed = c.dismissed || {};
    s.plan = { ...s.plan, ...(c.plan || {}), sessions: [] };
    s.lib = merge(s.lib, o.lib || {});
    s.mealplan = (o.meals || {}).plan || {};
    s.shop = merge(s.shop, (o.meals || {}).shop || {});
    s.body = (o.body || {}).list || [];
    s.ill = (o.ill || {}).list || [];
    s.chat = (o.chat || {}).list || [];
    s.live = (o.live || {}).live || null;
    for (const k in o) {
      if (k.startsWith('log-')) s.log.push(...o[k].list);
      else if (k.startsWith('cal-')) s.cal.push(...o[k].list);
      else if (k.startsWith('ses-')) s.plan.sessions.push(...o[k].list);
      else if (k.startsWith('food-')) Object.assign(s.food.days, o[k].days);
      else if (k.startsWith('rec-')) Object.assign(s.rec, o[k].days);
    }
    s.log.sort(V.by(l => l.date + (l.start || '')));
    s.plan.sessions.sort(V.by(l => l.date + (l.start || '')));
    return s;
  };
  const isO = x => x && typeof x === 'object' && !Array.isArray(x);
  function merge(a, b) {
    if (!isO(b)) return b === undefined ? a : b;
    const o = { ...a };
    for (const k in b) o[k] = isO(a && a[k]) && isO(b[k]) ? merge(a[k], b[k]) : b[k];
    return o;
  }
  const canon = x =>
    JSON.stringify(x, (k, v) =>
      isO(v)
        ? Object.fromEntries(
            Object.keys(v)
              .sort()
              .map(q => [q, v[q]]),
          )
        : v,
    );

  /* ---------- Zusammenführen: gleicher Inhalt auf mehreren Geräten ----------
   base: zuletzt bekannter Kontostand. Hat nur eine Seite ein Dokument geändert, gilt diese. Haben beide geändert,
   werden Listen nach Kennung und Tage einzeln vereint, bei gleicher Kennung gilt der Stand dieses Geräts. */
  const uni = (a, b) => {
    const m = new Map();
    for (const x of b || []) m.set(x.id, x);
    for (const x of a || []) m.set(x.id, x);
    return [...m.values()];
  };
  const joinDoc = (l, r) =>
    l.list && r.list
      ? { list: uni(l.list, r.list) }
      : l.days && r.days
        ? {
            days: Object.fromEntries(
              [...new Set([...Object.keys(r.days), ...Object.keys(l.days)])].map(d => {
                const x = l.days[d],
                  y = r.days[d];
                return [
                  d,
                  !x
                    ? y
                    : !y
                      ? x
                      : x.items && y.items
                        ? { ...y, ...x, water: Math.max(x.water || 0, y.water || 0), items: uni(x.items, y.items) }
                        : { ...y, ...x },
                ];
              }),
            ),
          }
        : l;
  const mergeDocs = (L, R, base) => {
    const o = {};
    for (const k of new Set([...Object.keys(L), ...Object.keys(R)])) {
      const l = L[k],
        r = R[k],
        b = base && base[k];
      if (l === undefined) {
        if (!b || canon(r) !== b) o[k] = r;
      } else if (r === undefined) {
        if (!b || canon(l) !== b) o[k] = l;
      } else o[k] = b && canon(l) === b ? r : b && canon(r) === b ? l : joinDoc(l, r);
    }
    return o;
  };
  V.mergeDocs = mergeDocs;
  Object.assign(V, { pack, unpack, canon });

  /* ---------- Posteingang: von Claude im Chat ausgelesener Handy-Kalender (siehe phonecal.js) ---------- */
  let inbox = null;
  const inE = emitter(),
    setInbox = v => {
      if (canon(v) === canon(inbox)) return;
      inbox = v;
      inE.fire();
    };
  V.inbox = () => inbox;
  V.useInbox = () => React.useSyncExternalStore(inE.on, () => inbox);
  /** Web-App: Dort gibt es kein Konto, der eingefügte Kalenderstand bleibt auf dem Gerät */
  V.putInbox = v => {
    ls.set('inbox', v);
    setInbox(v);
  };

  /* ---------- Tagesplan für das iPhone-Widget (siehe widgets.js) ---------- */
  let wid = null; // was im Konto liegt: { j: Inhalt, saved: Zeitpunkt }
  const readWidget = v => {
      if (!v) return null;
      const { saved, ...x } = JSON.parse(JSON.stringify(v));
      return { j: canon(x), saved: saved || null };
    },
    putWidget = async s => {
      const c = col,
        j = c && V.widgetData && canon(V.widgetData(s));
      if (!j || (wid && wid.j === j)) return;
      try {
        const saved = Date.now();
        await c.doc('widget').set({ ...JSON.parse(j), saved });
        wid = { j, saved };
      } catch {
        /* Das Widget behält seinen letzten Stand. Das Profil ist davon nicht betroffen. */
      }
    };
  V.widgetSaved = () => (wid ? wid.saved : null);

  /* ---------- Speichern und Abgleich ---------- */
  const sync = (V.sync = { state: 'init', at: null, err: null }),
    syncE = emitter();
  let col = null,
    known = {},
    ready = false,
    timer = 0,
    busy = false,
    again = false,
    late = null,
    tries = 0,
    dirty = false,
    synced = (ls.get('meta') || {}).synced || null;
  V.useSync = () => {
    React.useSyncExternalStore(syncE.on, () => sync.state + sync.at + sync.err + V.owner);
    return sync;
  };
  /** Geteilte Ansicht in Claude, in der diese Person nichts dauerhaft speichern kann */
  V.guest = () => !V.WEB && V.owner === false && ['local', 'memory'].includes(sync.state);
  const setSync = (s, x = {}) => {
    sync.state = s;
    Object.assign(sync, x);
    syncE.fire();
  };
  const canonAll = m => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, canon(v)]));
  const local = () => {
    const m = ls.get('meta') || {};
    let ok = ls.set('meta', { ...m, mode: st.mode, at: Date.now(), synced, dirty: st.mode === 'own' ? dirty : !!m.dirty });
    if (st.mode === 'demo') ok = ls.set('demo', st) && ok;
    else ok = ls.set('own', pack(st)) && ok;
    return ok;
  };
  /** Sofort auf dem Gerät sichern. false: Der Speicher reicht nicht */
  V.saveLocal = () => local();
  const save = () => {
    if (st.mode === 'own') dirty = true;
    clearTimeout(timer);
    timer = setTimeout(flush, 700);
  };
  const FATAL = ['invalid_argument', 'not_granted', 'revoked', 'capability_disabled', 'capability_removed', 'transform_error'];
  const flush = async () => {
    clearTimeout(timer);
    timer = 0;
    const ok = local();
    if (st.mode === 'demo' || !st.onboarded) return;
    if (!col || !ready) {
      if (V.WEB && ok) dirty = false;
      if (sync.state !== 'init') setSync(ok ? 'local' : 'memory', { at: Date.now() });
      return;
    }
    if (busy) {
      again = true;
      return;
    }
    busy = true;
    const s0 = st;
    setSync('saving');
    try {
      const p = pack(s0);
      let n = 0;
      for (const k in p) {
        const j = canon(p[k]);
        if (known[k] === j) continue;
        if (j.length > 250000) throw { code: 'zu_gross', message: k };
        const before = known[k];
        known[k] = j;
        try {
          await col.doc(k).set(JSON.parse(j));
          n++;
        } catch (e) {
          known[k] = before;
          throw e;
        }
      }
      for (const k in known)
        if (!(k in p) && MINE.test(k)) {
          await col.doc(k).delete();
          delete known[k];
          n++;
        }
      if (n) {
        const at = Date.now();
        await col.doc('meta').set({ at, v: V.VERSION });
        synced = at;
      }
      if (st === s0) dirty = false;
      tries = 0;
      await putWidget(s0);
      if (st.mode === 'own') local();
      setSync('cloud', { at: Date.now(), err: null });
    } catch (e) {
      const code = (e && e.code) || 'unbekannt';
      if (FATAL.includes(code)) {
        col = null;
        setSync(ok ? 'local' : 'memory', { at: Date.now(), err: code });
      } else if (code === 'quota_exceeded' || code === 'zu_gross') setSync('full', { err: code });
      else {
        setSync('error', { err: code });
        setTimeout(
          () => {
            if (sync.state === 'error') flush();
          },
          Math.min(300000, 12000 * 2 ** tries++) * (0.8 + Math.random() * 0.4),
        );
      }
    }
    busy = false;
    if (late) {
      const d = late;
      late = null;
      onRemote(d);
    }
    if (again) {
      again = false;
      flush();
    }
  };
  V.flush = flush;
  /* Kontostand übernehmen. Ungesicherte Änderungen dieses Geräts bleiben dabei erhalten. */
  const onRemote = docs => {
    const ib = docs.find(d => d.id === 'inbox'),
      iv = ib && ib.data();
    setInbox(iv ? JSON.parse(JSON.stringify(iv)) : null);
    const wd = docs.find(d => d.id === 'widget');
    wid = readWidget(wd && wd.data());
    if (busy) {
      late = docs;
      return;
    }
    const m = {};
    let info = {};
    for (const d of docs) {
      const v = d.data();
      if (!v || ['inbox', 'widget', 'probe'].includes(d.id)) continue; // gehören nicht zum Profil
      if (d.id === 'meta') info = v;
      else m[d.id] = JSON.parse(JSON.stringify(v));
    }
    const first = !ready,
      has = !!m.core,
      rem = canonAll(m);
    ready = true;
    if (first) {
      known = rem;
      const meta = ls.get('meta') || {},
        r = has ? unpack(m) : null,
        mine = own && own.onboarded;
      if (r && r.onboarded) {
        if (V.nav.s.onb && V.nav.s.onb.mode === 'new') {
          V.found = r;
          V.nav.set({ found: 1 });
        } else {
          const keep = mine && (meta.dirty || dirty);
          own = keep ? unpack(info.at && meta.synced === info.at ? pack(own) : mergeDocs(pack(own), m)) : r;
          synced = info.at || null;
          if (V.boot !== 'app' || st.mode === 'own') {
            apply(own);
            V.setBoot('app');
          }
          dirty = keep;
        }
      } else if (!has && info.deleted && mine && !meta.dirty && (meta.at || 0) < info.deleted) {
        own = null;
        ls.del('own');
        if (st.mode === 'own') {
          st = V.blank();
          apply(st);
          own = null;
          V.nav.reset();
          V.setBoot('welcome');
        }
      }
      setSync('cloud', { at: Date.now() });
      if (V.boot === 'wait') V.setBoot(own && own.onboarded ? 'app' : 'welcome');
      if (st.mode === 'own' && st.onboarded) save();
      return;
    }
    if (!Object.keys(rem).some(k => rem[k] !== known[k]) && !Object.keys(known).some(k => !(k in rem))) return;
    if (!has || !own || !own.onboarded || V.nav.s.onb) return;
    const mg = mergeDocs(pack(own), m, known),
      s = unpack(mg);
    known = rem;
    synced = info.at || synced;
    if (!s) return;
    own = s;
    if (st.mode === 'own') {
      apply(s);
      setSync('cloud', { at: Date.now() });
      if (Object.keys(mg).some(k => canon(mg[k]) !== rem[k])) save();
      else {
        dirty = false;
        local();
      }
    } else ls.set('own', pack(s));
  };
  const connect = async () => {
    const c = window.claude,
      none = err => {
        ready = true;
        col = null;
        setSync(ls.set('probe', 1) ? 'local' : 'memory', { err });
        if (V.boot === 'wait' && err !== 'unavailable') V.setBoot(own && own.onboarded ? 'app' : 'welcome'); // kein Kontostand, auf den zu warten wäre
      };
    if (!c || !c.use) return none(null);
    try {
      const [db, user] = await Promise.all([c.use('db'), c.use('user')]),
        [id, mine] = user ? await Promise.all([user.id(), user.isOwner ? user.isOwner() : true]) : [null, false];
      V.owner = !!mine;
      if (!db || !id) return none(null);
      if (!mine) {
        /* Zu Gast in einer geteilten Ansicht: Ob hier etwas gespeichert werden darf, zeigt nur ein Versuch */
        try {
          const t = db.doc('data/users/' + id + '/probe');
          await t.set({ at: Date.now() });
          t.delete().catch(() => {});
        } catch (e) {
          return none((e && e.code) || null);
        }
      }
      const listen = () => {
        col = db.collection('data/users/' + id);
        const lost = setTimeout(() => {
          if (!ready) setSync('offline');
        }, 10000);
        col.onSnapshot(
          q => {
            if (q.metadata && q.metadata.fromCache) return;
            clearTimeout(lost);
            try {
              onRemote(q.docs);
            } catch (e) {
              console.error(e);
              setSync('error', { err: 'abgleich' });
            }
          },
          e => {
            clearTimeout(lost);
            const code = e && e.code;
            none(code);
            if (code === 'unavailable' && tries++ < 4) {
              ready = false;
              setTimeout(listen, 45000);
            }
          },
        );
      };
      listen();
    } catch (e) {
      none(String((e && e.code) || e));
    }
  };

  /* ---------- Start: Willkommen, Demo oder eigenes Profil ---------- */
  const bootE = emitter();
  V.boot = 'wait';
  V.setBoot = b => {
    V.boot = b;
    bootE.fire();
  };
  V.useBoot = () => React.useSyncExternalStore(bootE.on, () => V.boot);
  V.start = () => {
    const m = ls.get('meta'),
      o = ls.get('own');
    if (V.WEB) {
      setInbox(ls.get('inbox'));
      /* Zweiter Tab: Was dort gespeichert wurde, gilt auch hier, solange hier nichts offen ist */
      addEventListener('storage', e => {
        if (e.key !== LS + 'own' || !e.newValue || dirty || st.mode !== 'own' || !st.onboarded || V.nav.s.onb) return;
        const s = unpack(JSON.parse(e.newValue));
        if (s && s.onboarded) apply(s);
      });
    }
    if (o) {
      try {
        own = unpack(o);
      } catch {
        own = null;
      }
    }
    if (m && m.mode === 'demo') {
      V.enterDemo(true);
    } else if (m && own && own.onboarded) {
      apply(own);
      V.setBoot('app');
    }
    connect();
    if (V.boot === 'wait')
      setTimeout(
        () => {
          if (V.boot === 'wait') V.setBoot(own && own.onboarded ? 'app' : 'welcome');
        },
        window.claude && window.claude.use ? 3200 : 500,
      );
  };
  V.enterDemo = keep => {
    if (st.mode === 'own' && st.onboarded) flush();
    const t = D.today(),
      s = keep || demo ? demo || ls.get('demo') : ls.get('demo');
    let d = s && s.demoDate === t && s.v === 1 ? s : null;
    if (!d) d = V.demo(t);
    const { theme, scheme } = (own && own.onboarded ? own : d).settings; // die Demo sieht aus wie das eigene Profil
    apply({ ...d, settings: { ...d.settings, theme, scheme: scheme || 'lime' } });
    local();
    if (!keep) V.nav.reset(); // beim Start gilt der Bereich aus der Adresse
    V.setBoot('app');
  };
  V.resetDemo = () => {
    demo = null;
    ls.del('demo');
    const d = V.demo(D.today()),
      { theme, scheme } = st.settings; // Farben bleiben
    apply({ ...d, settings: { ...d.settings, theme, scheme } });
    local();
    V.nav.reset();
    V.toast('Demo-Daten zurückgesetzt');
  };
  V.hasOwn = () => !!(own && own.onboarded);
  V.ownSt = () => (own && own.onboarded ? own : null);
  V.enterOwn = () => {
    if (!V.hasOwn()) return V.beginSetup();
    apply(own);
    local();
    V.nav.reset();
    V.setBoot('app');
  };
  /** Einrichtung beginnen oder fortsetzen. Der Entwurf ist ein eigener, noch nicht fertiger Bestand. */
  V.beginSetup = fresh => {
    if (fresh || !own || own.onboarded) {
      const { theme, scheme } = st.settings; // Farben aus der Demo bleiben
      own = V.blank();
      Object.assign(own.settings, { theme, scheme });
      ls.del('draft');
      ls.del('peer');
    }
    apply(own);
    local();
    V.nav.reset();
    V.nav.set({ onb: { mode: 'new' } });
    V.setBoot('app');
  };
  V.hasDraft = () => !!(own && !own.onboarded && (own.profile.name || (ls.get('draft') || {}).i));
  V.leaveSetup = () => {
    local();
    V.nav.reset();
    V.setBoot('welcome');
  };
  V.adoptFound = () => {
    if (!V.found) return;
    own = V.found;
    V.found = null;
    ls.del('draft');
    apply(own);
    local();
    V.nav.reset();
  };
  V.finishSetup = () => {
    V.found = null;
    ls.del('draft');
    V.nav.reset();
    save();
  };
  V.deleteOwn = async () => {
    clearTimeout(timer);
    timer = 0;
    if (col) {
      try {
        for (const k of Object.keys(known)) await col.doc(k).delete();
        if (inbox) await col.doc('inbox').delete();
        if (wid) await col.doc('widget').delete();
        known = {};
        await col.doc('meta').set({ deleted: Date.now() });
      } catch (e) {
        V.toast('Im Konto konnte nicht alles gelöscht werden: ' + ((e && e.code) || 'Fehler') + '. Bitte versuche es noch einmal.');
        return;
      }
    }
    own = null;
    synced = null;
    dirty = false;
    for (const k of ['own', 'draft', 'meta', 'peer', 'inbox']) ls.del(k);
    if (V.WEB) setInbox(null);
    st = V.blank();
    apply(st);
    own = null;
    V.nav.reset();
    V.setBoot('welcome');
  };
  V.exportData = () => JSON.stringify({ app: 'VITALIS', v: 1, demo: st.mode === 'demo', at: new Date().toISOString(), docs: pack(st) }, null, 1);
  V.importData = txt => {
    const j = JSON.parse(txt);
    if (!j || j.app !== 'VITALIS' || !j.docs || !j.docs.core) throw new Error('Das ist keine VITALIS-Sicherung.');
    const s = unpack(j.docs);
    if (!s) throw new Error('Die Sicherung ist unvollständig.');
    s.mode = 'own';
    s.onboarded = true;
    s.pid = null; // älterer Stand: nicht mit früher übertragenen Codes verrechnen
    ls.del('peer');
    own = s;
    apply(s);
    save();
    V.nav.reset();
    V.setBoot('app');
  };
  /** Zusammengeführten Bestand übernehmen (siehe transfer.js). Das ganze Profil lässt sich danach mit einem Schritt zurückholen. */
  V.takeOwn = (s, peer, toast) => {
    const had = V.hasOwn(),
      prev = had ? own : null;
    s.mode = 'own';
    s.onboarded = true;
    if (had) for (const k of ['chat', 'live', 'ui']) s[k] = prev[k];
    undo = had
      ? { mode: 'own', prev: Object.fromEntries(Object.keys(prev).map(k => [k, prev[k]])), label: 'Übertragung', peer: ls.get('peer') }
      : null;
    ls.set('peer', peer);
    ls.del('draft');
    apply(s);
    dirty = true;
    local();
    save();
    V.nav.reset();
    V.setBoot('app');
    V.toast(toast, { undo: had, ms: 9000 });
  };
  addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      local();
      if (timer) flush();
    }
  });
  addEventListener('pagehide', () => local());

  /* ---------- Navigation ---------- */
  const navE = emitter(),
    init = () => ({
      tab: 'home',
      stack: [],
      sheets: [],
      sub: { training: 'week', food: 'diary', insights: 'over', recovery: 'today' },
      onb: null,
      coach: false,
    });
  const nav = (V.nav = {
    s: init(),
    set(x) {
      nav.s = { ...nav.s, ...x };
      navE.fire();
    },
    reset() {
      nav.s = { ...init(), tab: nav.s.tab === 'home' ? 'home' : 'home' };
      navE.fire();
    },
    tab(t, sub) {
      const s = nav.s;
      if (s.tab === t && !s.stack.length && !sub && !s.coach) {
        const m = document.querySelector('.screen');
        if (m) m.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      nav.set({ tab: t, stack: [], sheets: [], coach: false, sub: sub ? { ...s.sub, [t]: sub } : s.sub });
      try {
        history.replaceState(null, '', '#' + t);
      } catch {
        /* egal */
      }
    },
    sub(t, v) {
      nav.set({ sub: { ...nav.s.sub, [t]: v } });
    },
    push(v, p = {}) {
      nav.set({ stack: [...nav.s.stack, { v, p, k: V.uid('v') }], sheets: [], coach: false });
    },
    back() {
      nav.set({ stack: nav.s.stack.slice(0, -1) });
    },
    sheet(v, p = {}) {
      if (V.toastS && Date.now() - V.toastS.at > 500) V.toast(null);
      nav.set({ sheets: [...nav.s.sheets, { v, p, k: V.uid('q') }] });
    },
    close() {
      nav.set({ sheets: nav.s.sheets.slice(0, -1) });
    },
    closeAll() {
      nav.set({ sheets: [] });
    },
    coach(on, ask) {
      nav.set({ coach: on, ask: ask || null, sheets: [] });
    },
  });
  V.useNav = () => React.useSyncExternalStore(navE.on, () => nav.s);
  V.views = {};
  V.sheets = {};
  /* Meldungen */
  const toE = emitter();
  V.toastS = null;
  let toT = 0;
  V.toast = (text, o = {}) => {
    V.toastS = text ? { text, k: V.uid('t'), at: Date.now(), ...o } : null;
    toE.fire();
    clearTimeout(toT);
    if (!text) return;
    toT = setTimeout(
      () => {
        V.toastS = null;
        toE.fire();
      },
      o.ms || (o.undo ? 6000 : 3400),
    );
  };
  V.useToast = () => React.useSyncExternalStore(toE.on, () => V.toastS);
  V.confirm = o => new Promise(r => nav.sheet('confirm', { ...o, done: r }));

  /* ---------- Aktionen, die mehrere Bereiche betreffen ---------- */
  const act = (V.act = {});
  /** Kalenderänderung mit anschließender Prüfung des Trainingsplans. Verschoben wird nichts ohne Zustimmung. */
  act.calendar = (fn, o = {}) => {
    const before = V.replan(st).length;
    if (V.mut(o.keys || ['cal'], fn, { toast: o.toast }) === false) return;
    const after = V.replan(st);
    if (after.length && after.length >= before && o.check !== false) {
      nav.closeAll();
      nav.sheet('replan', { list: after, title: 'Dein Dienstplan hat sich geändert' });
    }
  };
  /** Wendet bestätigte Vorschläge an. Liefert Klartext, was geändert wurde.
      pre: weitere Änderung im selben Schritt, { keys, fn }, damit ein Rückgängig beides zurücknimmt */
  act.apply = (list, label = 'Plan angepasst', pre = null) => {
    const msg = [];
    V.mut(
      ['plan', 'mealplan', 'shop', 'food', ...(pre ? pre.keys : [])],
      n => {
        if (pre) pre.fn(n);
        for (const x of list) {
          const s = x.id && n.plan.sessions.find(q => q.id === x.id);
          if (x.a === 'move' && s) {
            Object.assign(s, {
              date: x.date,
              start: x.start,
              dur: x.dur || s.dur,
              status: 'planned',
              why: x.why && x.why.length ? x.why : s.why,
              moved: (s.moved || 0) + 1,
            });
            delete s.kitOk;
            if (x.own && V.kitIssue({ ...st, profile: n.profile }, s)) s.kitOk = true; // selbst so gewählt, dann nicht mehr anmahnen
            msg.push(`${s.title} auf ${V.F.wdm(x.date)}, ${x.start}`);
          } else if (x.a === 'update' && s) {
            for (const k of ['dur', 'start', 'title', 'int', 'rpe', 'note', 'steps', 'ex']) if (x[k] != null) s[k] = x[k];
            if (x.dur && !x.steps) delete s.steps;
            if (x.dur && !x.ex && s.ex)
              s.ex = s.ex.slice(0, Math.max(2, Math.round(s.ex.length * Math.min(1, x.dur / (x.from ? x.from.dur : s.dur)))));
            s.src = 'user';
            msg.push(x.ex ? `${s.title}: Übungen angepasst` : `${s.title}: ${s.dur} min`);
          } else if (x.a === 'swap' && s) {
            const T = V.arch(x.arch);
            Object.assign(s, {
              arch: x.arch,
              sport: T.sport,
              title: x.name || T.t,
              int: T.int,
              rpe: T.rpe,
              grp: T.grp,
              long: !!T.long,
              dur: x.dur || Math.min(s.dur, T.max),
              why: [x.note, ...(x.why || [])].filter(Boolean),
              src: s.src === 'user' ? 'user' : x.src || 'user',
              ...(x.date ? { date: x.date, start: x.start } : {}),
              ...(x.key == null ? {} : { key: x.key, prio: x.prio }),
            });
            for (const k of ['steps', 'ex', 'sub', 'dev', 'kitOk']) delete s[k];
            /* Ersatz für fehlende Ausrüstung merkt sich das Original, damit es zurückkommen kann */
            if (x.sub) s.sub = x.sub;
            if (x.dev) s.dev = x.dev;
            msg.push(`Neu: ${s.title}, ${s.dur} min`);
          } else if (x.a === 'drop' && s && x.del) {
            n.plan.sessions = n.plan.sessions.filter(q => q !== s);
            msg.push(`${s.title} entfällt`);
          } else if (x.a === 'drop' && s) {
            s.status = 'skipped';
            s.skipWhy = x.reason || '';
            msg.push(`${s.title} ausgelassen`);
          } else if (x.a === 'add') {
            const q = V.newSession(x.arch, x.date, x.start, x.dur, x.src || 'user', { why: x.why || [], ...(x.title ? { title: x.title } : {}) });
            n.plan.sessions.push(q);
            msg.push(`${q.title} am ${V.F.wdm(x.date)}`);
          } else if (x.a === 'meal') {
            const d = (n.mealplan[x.date] = n.mealplan[x.date] || {});
            const e = { id: V.uid('m'), r: x.r, x: x.x || 1 };
            if (x.replace) d[x.slot] = [e];
            else (d[x.slot] = d[x.slot] || []).push(e);
            msg.push(`${(V.recipe(st, x.r) || {}).name} am ${V.F.wdm(x.date)}`);
          } else if (x.a === 'mealweek') {
            const p = V.planMeals({ ...st, plan: n.plan }, x.from, x.days || 7, x.seed || Math.floor(Math.random() * 1e6));
            if (p) {
              Object.assign(n.mealplan, p);
              msg.push(`Essensplan ab ${V.F.wdm(x.from)}`);
            }
          } else if (x.a === 'shop') {
            for (const i of x.items) n.shop.extra.push({ id: V.uid('e'), name: i, done: false });
            msg.push(`${x.items.length} Artikel auf der Einkaufsliste`);
          } else if (x.a === 'replan') {
            const g = V.generate({ ...st, plan: n.plan }, x.from, x.weeks || 4);
            n.plan.sessions = g.sessions;
            n.plan.dropped = g.dropped;
            if (!n.plan.start) n.plan.start = D.mon(x.from);
            msg.push(`Trainingsplan ab ${V.F.wdm(x.from)} neu erstellt`);
          }
        }
        n.plan.sessions.sort(V.by(q => q.date + q.start));
      },
      { label, toast: label },
    );
    return msg;
  };
  /** Training abschließen: aktualisiert Verlauf, Belastung, Rekorde und Tagesenergie */
  act.finish = (s, l) => {
    const prev = V.prs(st.log),
      kg = V.weightAt(st),
      id = V.uid('l'),
      g = { id, sessionId: s ? s.id : null, date: D.today(), start: V.mh(V.now().getHours() * 60 + V.now().getMinutes()), src: 'user', ...l };
    g.dur = Math.max(1, Math.round(g.dur));
    g.load = V.loadOf(g.dur, g.rpe);
    if (g.kcal == null) g.kcal = V.kcalOf(g.sport, g.dur, g.rpe, kg, { km: g.dist, watts: g.watts });
    if (g.ex)
      g.vol = Math.round(
        V.sum(g.ex, e =>
          V.sum(
            e.sets.filter(q => q.done !== false),
            q => (q.w || 0) * q.r,
          ),
        ),
      );
    V.mut(
      ['log', 'plan', 'live'],
      n => {
        n.log.push(g);
        n.log.sort(V.by(x => x.date + (x.start || '')));
        if (s) {
          const q = n.plan.sessions.find(x => x.id === s.id);
          if (q) {
            q.status = 'done';
            q.logId = id;
          }
          if (s.ev) {
            const e = st.events.find(x => x.id === s.ev);
            if (e) {
              n.events = st.events.map(x => (x.id === s.ev ? { ...x, done: true, result: Math.round(g.dur * 60) } : x));
            }
          }
        }
        n.live = null;
      },
      { label: 'Training gespeichert' },
    );
    const now = V.prs(st.log),
      pr = now.str.filter(x => {
        const o = prev.str.find(q => q.id === x.id);
        return g.ex && g.ex.some(e => e.id === x.id) && o && x.e1 > o.e1 + 0.05;
      }),
      pe = now.end.filter(x => {
        const o = prev.end.find(q => q.name === x.name);
        return x.date === g.date && o && o.val !== x.val;
      });
    return { log: g, prs: [...pr.map(x => `${x.name}: ${V.U.kg(x.w)} × ${x.r}`), ...pe.map(x => `${x.name}: ${x.val}`)] };
  };
  act.deleteLog = id =>
    V.mut(
      ['log', 'plan'],
      n => {
        n.log = n.log.filter(l => l.id !== id);
        for (const s of n.plan.sessions)
          if (s.logId === id) {
            s.status = 'planned';
            delete s.logId;
          }
      },
      { toast: 'Training gelöscht' },
    );
  act.eat = (d, items, o = {}) =>
    V.mut(
      ['food', 'mealplan'],
      n => {
        const x = (n.food.days[d] = n.food.days[d] || { items: [], water: 0 });
        for (const i of items) x.items.push({ id: V.uid('i'), ...i });
        if (o.planId) for (const sl in n.mealplan[d] || {}) for (const e of n.mealplan[d][sl]) if (e.id === o.planId) e.done = true;
      },
      { toast: o.toast || (items.length > 1 ? `${items.length} Einträge gespeichert` : `${items[0].name} eingetragen`) },
    );
  act.uneat = (d, id) =>
    V.mut(
      ['food', 'mealplan'],
      n => {
        const x = n.food.days[d],
          i = x.items.find(q => q.id === id);
        x.items = x.items.filter(q => q.id !== id);
        if (i && i.planId) for (const sl in n.mealplan[d] || {}) for (const e of n.mealplan[d][sl]) if (e.id === i.planId) e.done = false;
      },
      { toast: 'Eintrag entfernt' },
    );
  act.water = (d, ml) =>
    V.mut(
      ['food'],
      n => {
        const x = (n.food.days[d] = n.food.days[d] || { items: [], water: 0 });
        x.water = Math.max(0, (x.water || 0) + ml);
      },
      { undo: false },
    );
  act.weight = (w, x = {}, d = D.today()) =>
    V.mut(
      ['body'],
      n => {
        const b = n.body.find(q => q.date === d);
        if (b) Object.assign(b, { ...(w ? { w } : {}), ...x, src: 'user' });
        else n.body.push({ id: V.uid('b'), date: d, ...(w ? { w } : {}), ...x, src: 'user' });
        n.body.sort(V.by(q => q.date));
      },
      { toast: 'Körperwerte gespeichert' },
    );
  act.checkin = (r, d = D.today()) =>
    V.mut(['rec'], n => {
      n.rec[d] = { ...(n.rec[d] || {}), ...r, src: 'user' };
    });
  act.dismiss = id =>
    V.mut(
      ['ui'],
      n => {
        n.ui.dismissed = { ...(n.ui.dismissed || {}), [D.today() + id]: 1 };
      },
      { undo: false },
    );
  /** Ansichtstiefe: Einsteiger sehen weniger Kennzahlen */
  V.detail = s =>
    s.settings.detail !== 'auto' ? s.settings.detail : { beginner: 'simple', mid: 'standard', adv: 'pro' }[s.profile.level] || 'standard';
  V.isPro = s => V.detail(s) === 'pro';
  V.isSimple = s => V.detail(s) === 'simple';
})();
