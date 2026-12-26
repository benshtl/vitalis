/* VITALIS – Training durchführen und protokollieren: Kraft mit Satzprotokoll und Pausentimer, Ausdauer mit Ablaufführung, Nachtragen */
(() => {
  const { useState, useEffect, useRef } = React,
    { html, ui, F, D, U, nav } = V,
    { Icon, Btn, IB, Item, Pill, Big, Head, Ticks, Sheet, Page, Chips } = ui;

  /* Kurzer Ton zum Pausenende. Der Audio-Kontext wird beim ersten Tippen angelegt, sonst blockiert ihn der Browser. */
  let ac = null,
    open = false;
  const sy = window.speechSynthesis,
    arm = () => {
      if (sy && !open && V.st.settings.voice)
        try {
          sy.speak(new SpeechSynthesisUtterance('')); // Safari erlaubt Ansagen erst nach einer Berührung
          open = true;
        } catch {
          /* nicht unterstützt */
        }
      try {
        ac = ac || new (window.AudioContext || window.webkitAudioContext)();
        if (ac.state === 'suspended') ac.resume();
      } catch {
        ac = null;
      }
    };
  V.arm = arm;
  V.beep = (f = 880, n = 2) => {
    if (V.st.settings.sound === false) return;
    try {
      if (navigator.vibrate) navigator.vibrate([120, 80, 120]);
    } catch {
      /* nicht unterstützt */
    }
    if (!ac || ac.state !== 'running') return;
    for (let i = 0; i < n; i++) {
      const o = ac.createOscillator(),
        g = ac.createGain(),
        t = ac.currentTime + i * 0.22;
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.22, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      o.connect(g).connect(ac.destination);
      o.start(t);
      o.stop(t + 0.2);
    }
  };
  /* Ansagen mit der Stimme des Geräts. Aus, bis sie eingeschaltet werden. */
  V.hush = () => {
    try {
      if (sy && (sy.speaking || sy.pending)) sy.cancel();
    } catch {
      /* nicht unterstützt */
    }
  };
  V.say = (t, begun) => {
    if (!V.st.settings.voice || !sy || !window.SpeechSynthesisUtterance) return;
    try {
      const u = new SpeechSynthesisUtterance(t),
        L = sy.getVoices().filter(v => /^de\b/i.test(v.lang));
      u.lang = 'de-DE';
      if (L.length) u.voice = L.find(v => v.localService) || L[0];
      if (begun) u.onstart = begun;
      V.hush();
      sy.speak(u);
    } catch {
      /* nicht unterstützt */
    }
  };
  V.setVoice = on => {
    const save = v =>
      V.mut(
        ['settings'],
        n => {
          n.settings.voice = v;
        },
        { undo: false },
      );
    save(on);
    if (!on) return V.hush();
    let ok = false;
    V.say('Ansagen sind an.', () => {
      ok = true;
    });
    setTimeout(() => {
      if (ok || !V.st.settings.voice) return;
      save(false);
      V.toast('Die Sprachausgabe startet auf diesem Gerät nicht');
    }, 2600);
  };
  ui.VoiceBtn = () => {
    const on = !!V.useSt().settings.voice;
    return html`<${IB} n=${on ? 'volume' : 'volumeoff'} label=${on ? 'Ansagen ausschalten' : 'Ansagen einschalten'} onClick=${() => V.setVoice(!on)}/>`;
  };
  const spoken = s =>
    s.d
      ? `${s.d} Meter`
      : s.m < 1 || (s.m < 3 && s.m % 1)
        ? `${Math.round(s.m * 60)} Sekunden`
        : `${F.n(s.m, 0)} ${Math.round(s.m) === 1 ? 'Minute' : 'Minuten'}`;
  const useWake = () =>
    useEffect(() => {
      let w = null;
      const f = async () => {
        try {
          if (navigator.wakeLock && document.visibilityState === 'visible') w = await navigator.wakeLock.request('screen');
        } catch {
          w = null;
        }
      };
      f();
      document.addEventListener('visibilitychange', f);
      return () => {
        document.removeEventListener('visibilitychange', f);
        try {
          w && w.release();
        } catch {
          /* egal */
        }
      };
    }, []);
  const live = (fn, o) => V.mut(['live'], n => fn(n.live, n), { undo: false, ...o });
  const clock = l => Math.max(0, ((l.pauseAt || Date.now()) - l.t0 - (l.paused || 0)) / 1000);

  V.startSession = (s, sure) => {
    const st = V.st;
    if (!sure && !st.live && V.sickOn(st, D.today())) {
      V.confirm({
        title: 'Du bist krank gemeldet',
        text: 'VITALIS rät dir heute von Training ab. Wer zu früh wieder anfängt, riskiert einen Rückfall und im schlimmsten Fall eine Herzmuskelentzündung.',
        ok: 'Trotzdem starten',
        danger: true,
      }).then(ok => ok && V.startSession(s, true));
      return;
    }
    arm();
    if (st.live) {
      nav.set({ min: false });
      V.toast('Es läuft bereits ein Training');
      return;
    }
    const c = V.content(st, s);
    if (c.routine) return nav.push('routine', { id: c.routine.id, sid: s.id });
    if (c.race || !(c.ex || c.steps)) return nav.sheet('logForm', { id: s.id });
    const b = { sid: s.id, title: s.title, sport: s.sport, arch: s.arch, rpe: s.rpe, t0: Date.now(), paused: 0, cur: 0 };
    if (c.ex)
      b.ex = c.ex.map(e => {
        const g = V.suggestLoad(st, e.id, e),
          u = V.ex(e.id).unit;
        return {
          ...e,
          why: g.why,
          sets: Array.from({ length: e.sets }, () => ({ w: u === 'r' ? g.w : null, r: g.r || e.lo, rir: e.rir, done: false })),
        };
      });
    else b.steps = c.steps;
    V.mut(
      ['live'],
      n => {
        n.live = b;
      },
      { undo: false },
    );
    nav.set({ min: false, sheets: [] });
  };
  V.Live = () => {
    const st = V.useSt();
    useWake();
    return st.live.steps ? html`<${LiveSteps} st=${st} l=${st.live}/>` : html`<${LiveSets} st=${st} l=${st.live}/>`;
  };
  /* Leiste, wenn ein laufendes Training minimiert ist */
  V.LiveBar = () => {
    const st = V.useSt(),
      n = V.useNav();
    V.useNow(1000);
    if (!st.live || !n.min) return null;
    return html`<button type="button" class="livebar lime row g10 md" style=${{ position: 'absolute', zIndex: 21, left: 12, right: 12, bottom: 'calc(var(--sab) + 84px)', borderRadius: 18, padding: '12px 16px', maxWidth: 560, marginInline: 'auto' }} onClick=${() => nav.set({ min: false })}><${Icon} n="timer" s="20"/><span class="f1 ell">${st.live.title}</span><span class="tn">${F.sec(clock(st.live))}</span></button>`;
  };
  const Top = ({ l, right }) => {
    V.useNow(1000);
    return html`<div class="row g6" style=${{ padding: 'calc(var(--sat) + 8px) 12px 8px' }}><${IB} n="down" label="Minimieren" onClick=${() => nav.set({ min: true })}/><div class="f1 col" style=${{ alignItems: 'center' }}><span class="md ell">${l.title}</span><span class="sm mu tn">${F.sec(clock(l))}</span></div>${right}</div>`;
  };
  const askQuit = async () => {
    if (
      await V.confirm({
        title: 'Training abbrechen?',
        text: 'Deine bisherigen Eingaben gehen verloren. Zum Speichern wähle „Beenden“.',
        ok: 'Verwerfen',
        no: 'Weiter trainieren',
        danger: true,
      })
    )
      V.mut(
        ['live'],
        n => {
          n.live = null;
        },
        { undo: false },
      );
  };

  /* ---------- Kraft ---------- */
  const LiveSets = ({ st, l }) => {
    const all = l.ex.flatMap(e => e.sets),
      dn = all.filter(s => s.done).length,
      H = V.exHist(st.log),
      ref = useRef({}),
      [now, tick] = useState(Date.now());
    useEffect(() => {
      if (!l.restEnd) return;
      const t = setInterval(() => {
        tick(Date.now());
        if (Date.now() >= V.st.live.restEnd) {
          const q = V.st.live,
            e = [q.ex[q.cur], ...q.ex].find(z => z && z.sets.some(s => !s.done));
          V.beep();
          V.say(e ? `Pause vorbei. ${V.exName(e.id)}, Satz ${e.sets.findIndex(s => !s.done) + 1}.` : 'Pause vorbei.');
          live(x => {
            x.restEnd = null;
          });
        }
      }, 250);
      return () => clearInterval(t);
    }, [l.restEnd]);
    const setV = (i, k, p) =>
      live(x => {
        const S = x.ex[i].sets;
        Object.assign(S[k], p);
        if (p.w != null) for (let j = k + 1; j < S.length; j++) if (!S[j].done) S[j].w = p.w;
      });
    const chk = (i, k) => {
      arm();
      const e = l.ex[i],
        on = !e.sets[k].done;
      live(x => {
        x.ex[i].sets[k].done = on;
        if (on) {
          const left = x.ex[i].sets.some(s => !s.done),
            next = x.ex.findIndex((q, j) => j > i && q.sets.some(s => !s.done));
          if (left || next >= 0) {
            x.restEnd = Date.now() + e.rest * 1000;
            x.restDur = e.rest;
          }
          if (!left && next >= 0) x.cur = next;
          x.last = [i, k];
        } else x.restEnd = null;
      });
      if (on && !l.ex[i].sets.some((s, j) => j !== k && !s.done))
        setTimeout(() => {
          const q = ref.current[V.st.live && V.st.live.cur];
          if (q) q.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 120);
    };
    const rest = l.restEnd ? Math.max(0, Math.ceil((l.restEnd - now) / 1000)) : 0;
    return html`<div class="full" role="dialog" aria-label="Laufendes Training"><${Top} l=${l} right=${html`<${ui.VoiceBtn}/><${Btn} sm k=${dn ? 'p' : ''} onClick=${() => nav.sheet('finish')}>Beenden<//>`}/><div style=${{ padding: '0 16px 10px' }}><${Ticks} p=${(dn / Math.max(1, all.length)) * 100} label="Erledigte Sätze"/><p class="xs mu mt4">${dn} von ${all.length} Sätzen</p></div>
    <div class="f1" style=${{ overflowY: 'auto', padding: '4px 16px 190px', overscrollBehavior: 'contain' }}><div class="col g12" style=${{ maxWidth: 620, marginInline: 'auto' }}>${l.ex.map(
      (e, i) => {
        const x = V.ex(e.id),
          open = l.cur === i,
          d = e.sets.filter(s => s.done).length,
          h = V.last(H[e.id] || []),
          kg = x.unit === 'r',
          cool = e.sets.every(s => s.done),
          un = x.unit === 's' ? 's' : x.unit === 'm' ? 'm' : '';
        return html`<section key=${e.id + i} ref=${q => {
          ref.current[i] = q;
        }} class="card t col g12" style=${{ scrollMarginTop: 6, opacity: !open && cool ? 0.62 : 1 }}><button type="button" class="row g12" aria-expanded=${open} onClick=${() =>
          live(q => {
            q.cur = open ? -1 : i;
          })}><${ui.Fig} id=${e.id} anim=${open} class=${'th'} /><span class="f1 col g2"><span class="md">${x.name}</span><span class="sm mu">${V.exLine({ ...e, sets: e.sets.length })}, RIR ${e.rir}</span></span><span class=${'sm tn ' + (cool ? 'li md' : 'mu')}>${d}/${e.sets.length}</span></button>
        ${
          open &&
          html`<div class="col g10"><p class="sm mu">${e.why}${h ? `. Zuletzt: ${h.sets.map(s => (s.w ? F.n(U.w(s.w), 1) + ' × ' : '') + s.r).join(', ')}` : ''}</p>
          ${e.sets.map(
            (
              s,
              k,
            ) => html`<div key=${k} class="col g6"><div class="row g8"><span class="num n4 mu2 fn" style=${{ width: 16 }}>${k + 1}</span>${kg && html`<div style=${{ flex: 1.35 }}><${ui.Step} v=${s.w == null ? null : V.round(U.w(s.w), 0.25)} on=${v => setV(i, k, { w: U.wIn(v) })} step=${U.set.w === 'lb' ? 5 : 2.5} max=${600} dec=${1} label=${`Gewicht Satz ${k + 1}`}/></div>`}<div style=${{ flex: 1 }}><${ui.Step} v=${s.r} on=${v => setV(i, k, { r: v })} step=${x.unit === 's' ? 5 : x.unit === 'm' ? 50 : 1} max=${5000} label=${`${kg ? 'Wiederholungen' : un === 's' ? 'Sekunden' : 'Meter'} Satz ${k + 1}`}/></div><button type="button" class=${'cb' + (s.done ? ' on' : '')} style=${{ width: 46, height: 48, borderRadius: 14 }} role="checkbox" aria-checked=${s.done} aria-label=${`Satz ${k + 1} erledigt`} onClick=${() => chk(i, k)}><${Icon} n="check" s="23" w="2.6"/></button></div>
            ${s.done && l.last && l.last[0] === i && l.last[1] === k && kg && html`<div class="row g6" style=${{ paddingLeft: 24 }}><span class="xs mu f1">Noch möglich gewesen?</span>${[0, 1, 2, 3, 4].map(r => html`<button key=${r} type="button" class="ch sm" style=${{ minWidth: 36, padding: 0, justifyContent: 'center' }} aria-pressed=${s.rir === r} aria-label=${`${r} Wiederholungen in Reserve`} onClick=${() => setV(i, k, { rir: r })}>${r}${r === 4 ? '+' : ''}</button>`)}</div>`}</div>`,
          )}
          <div class="row xs mu2" style=${{ paddingLeft: 24 }}>${kg && html`<span style=${{ flex: 1.35, textAlign: 'center' }}>${U.wl}</span>`}<span style=${{ flex: 1, textAlign: 'center' }}>${kg ? 'Wdh.' : un === 's' ? 'Sekunden' : 'Meter'}</span><span style=${{ width: 46 }}></span></div>
          <div class="row wrap g8"><${Btn} sm icon="plus" onClick=${() =>
            live(q => {
              const S = q.ex[i].sets;
              S.push({ ...V.last(S), done: false });
            })}>Satz<//>${
            e.sets.length > 1 &&
            html`<${Btn} sm icon="minus" onClick=${() =>
              live(q => {
                q.ex[i].sets.pop();
              })}>Satz<//>`
          }<${Btn} sm icon="swap" onClick=${() =>
            nav.sheet('pickEx', {
              pat: x.pat,
              cb: id =>
                live(q => {
                  const g = V.suggestLoad(V.st, id, e),
                    u = V.ex(id).unit;
                  q.ex[i] = {
                    ...q.ex[i],
                    id,
                    why: g.why,
                    ...(u === 's' ? { lo: 30, hi: 45 } : u === 'm' ? { lo: 200, hi: 400 } : x.unit !== 'r' ? { lo: 8, hi: 12 } : {}),
                    sets: q.ex[i].sets.map(s => ({ ...s, done: false, w: u === 'r' ? g.w : null, r: g.r || 8 })),
                  };
                }),
            })}>Tauschen<//></div></div>`
        }</section>`;
      },
    )}
      <${Btn} icon="plus" onClick=${() =>
        nav.sheet('pickEx', {
          cb: id =>
            live(q => {
              const u = V.ex(id).unit,
                T = { lo: u === 's' ? 30 : u === 'm' ? 200 : 8, hi: u === 's' ? 45 : u === 'm' ? 400 : 12, rir: 2 },
                g = V.suggestLoad(V.st, id, T);
              q.ex.push({
                id,
                ...T,
                rest: 75,
                why: g.why,
                sets: Array.from({ length: 3 }, () => ({ w: u === 'r' ? g.w : null, r: g.r || T.lo, rir: 2, done: false })),
              });
              q.cur = q.ex.length - 1;
            }),
        })}>Übung hinzufügen<//><${Btn} k="g" onClick=${askQuit}>Training verwerfen<//></div></div>
    ${
      l.restEnd &&
      html`<div style=${{ position: 'absolute', left: 0, right: 0, bottom: 0, background: 'var(--s1)', boxShadow: '0 -1px 0 var(--line2)', borderRadius: '26px 26px 0 0', padding: '16px 18px calc(var(--sab) + 18px)' }}><div class="col g12" style=${{ maxWidth: 580, marginInline: 'auto' }} role="timer" aria-label=${`Pause, noch ${rest} Sekunden`}><div class="row sb g10"><div class="col"><span class="sm mu">Pause</span><${Big} v=${F.sec(rest)} c="n1"/></div><div class="row g6"><${Btn} sm onClick=${() =>
        live(q => {
          q.restEnd -= 15000;
        })}>−15<//><${Btn} sm onClick=${() =>
        live(q => {
          q.restEnd += 15000;
          q.restDur += 15;
        })}>+15<//><${Btn} sm k="p" onClick=${() =>
        live(q => {
          q.restEnd = null;
        })}>Weiter<//></div></div><${Ticks} l p=${100 - (rest / Math.max(1, l.restDur)) * 100} label="Pausenfortschritt"/></div></div>`
    }</div>`;
  };

  /* ---------- Ausdauer: Schritt für Schritt ---------- */
  const LiveSteps = ({ st, l }) => {
    V.useNow(500);
    const f = V.flat(l.steps),
      t = clock(l) + (l.skew || 0);
    let acc = 0,
      i = 0;
    for (; i < f.length; i++) {
      if (t < acc + f[i].m * 60) break;
      acc += f[i].m * 60;
    }
    const end = i >= f.length,
      s = end ? null : f[i],
      left = s ? acc + s.m * 60 - t : 0,
      prev = useRef(i),
      nx = f[i + 1],
      sp = x => (l.sport === 'brick' ? (/Rad/.test(x.t) ? 'bike' : 'run') : ['bike', 'swim'].includes(l.sport) ? l.sport : 'run'),
      z = s && V.zone(st.profile, sp(s), s.z),
      tot = V.sum(f, x => x.m) * 60;
    const tell = () => V.say(end ? 'Ablauf geschafft.' : `${s.t}, ${spoken(s)}${V.isSimple(st) ? '' : `, Zone ${s.z}`}.`),
      ten = useRef(-1),
      sec = Math.ceil(left);
    useEffect(() => {
      if (prev.current !== i) {
        if (i > prev.current) V.beep(end ? 660 : 880, end ? 3 : 2);
        prev.current = i;
        tell();
      } else if (!i && t < 2) tell();
    }, [i]);
    useEffect(() => {
      if (end || l.pauseAt || s.m < 1 || sec > 10 || sec < 7 || ten.current === i) return;
      ten.current = i;
      V.say(`Noch zehn Sekunden.${nx ? ` Danach ${nx.t}.` : ''}`);
    }, [sec]);
    const pause = () => {
        arm();
        live(x => {
          if (x.pauseAt) {
            x.paused = (x.paused || 0) + Date.now() - x.pauseAt;
            x.pauseAt = null;
          } else x.pauseAt = Date.now();
        });
      },
      skip = d =>
        live(x => {
          x.skew = (x.skew || 0) + (d > 0 ? left + 0.05 : t - acc > 4 || !i ? -(t - acc) : -(t - acc) - f[i - 1].m * 60 + 0.05);
        });
    return html`<div class="full" role="dialog" aria-label="Laufendes Training"><${Top} l=${l} right=${html`<${ui.VoiceBtn}/><${Btn} sm k="p" onClick=${() => nav.sheet('finish')}>Beenden<//>`}/>
    <div class="f1 col" style=${{ overflowY: 'auto', padding: '10px 20px calc(var(--sab) + 24px)', maxWidth: 620, width: '100%', marginInline: 'auto', gap: 22 }}>
      <div class="col g8"><div class="row end" style=${{ height: 74, gap: f.length > 26 ? 1 : 2 }} aria-hidden="true">${f.map((p, k) => html`<div key=${k} style=${{ flex: `${(p.m * 60) / tot} 1 0`, height: [0, 26, 44, 62, 81, 100][p.z] + '%', borderRadius: 3, background: k < i ? 'var(--s4)' : 'var(--c-lime)', opacity: k === i ? 1 : k < i ? 1 : 0.36 }}></div>`)}</div><div class="row sb sm mu tn"><span>${F.sec(Math.min(t, tot))}</span><span>${F.sec(tot)}</span></div></div>
      ${
        end
          ? html`<div class="col ctr g10 f1"><span class="ic lime" style=${{ width: 68, height: 68, borderRadius: 24 }}><${Icon} n="check" s="34" w="2.6"/></span><h2 class="h1">Ablauf geschafft</h2><p class="mu">Trage kurz ein, wie es lief.</p><${Btn} k="p" onClick=${() => nav.sheet('finish')}>Ergebnis eintragen<//></div>`
          : html`<div class="col g8 f1" style=${{ justifyContent: 'center' }} aria-live="polite"><div><${Pill} t="a">Zone ${s.z}, ${z.name}<//></div><h2 class="h0">${s.t}${s.d ? `, ${s.d} m` : ''}</h2>${['run', 'bike', 'swim', 'brick'].includes(l.sport) && html`<p class="mu">${V.isSimple(st) ? '' : `${z.text}${l.sport !== 'swim' ? ', ' + z.hrText : ''}`}</p>`}<div class="num tn" style=${{ fontSize: 'clamp(72px,24vw,118px)', lineHeight: 1, margin: '10px 0' }} role="timer">${F.sec(Math.ceil(left))}</div>${nx ? html`<p class="mu">Danach: ${nx.t}, ${nx.d ? nx.d + ' m' : nx.m < 1 ? Math.round(nx.m * 60) + ' s' : F.n(nx.m, 0) + ' min'}</p>` : html`<p class="mu">Letzter Abschnitt</p>`}</div>
      <div class="row ctr g16"><${IB} n="prev" f s="26" label="Vorheriger Abschnitt" onClick=${() => skip(-1)}/><button type="button" class="aib" style=${{ width: 82, height: 82 }} aria-label=${l.pauseAt ? 'Fortsetzen' : 'Pausieren'} onClick=${pause}><${Icon} n=${l.pauseAt ? 'play' : 'pause'} s="34" w="2.2"/></button><${IB} n="skip" f s="26" label="Nächster Abschnitt" onClick=${() => skip(1)}/></div>`
      }
      <${Btn} k="g" onClick=${askQuit}>Training verwerfen<//></div></div>`;
  };

  /* ---------- Abschluss ---------- */
  const RPE = ['', 'sehr leicht', 'leicht', 'locker', 'etwas anstrengend', 'anstrengend', 'fordernd', 'schwer', 'sehr schwer', 'extrem', 'maximal'];
  const RpeRange = ({ v, on }) =>
    html`<${ui.Range} l="Wie anstrengend war es?" v=${v} on=${on} min=${1} max=${10} show=${x => `${x}, ${RPE[x]}`} lo="1 sehr leicht" hi="10 maximal"/>`;
  const Endur = ({ sp, v, up, er }) => {
    const pc = v.dist && v.dur ? (v.dur * 60) / v.dist : null;
    return html`<div class="grid2"><${ui.Num} l="Strecke" u=${sp === 'swim' ? 'm' : U.dl} v=${sp === 'swim' ? (v.dist != null ? v.dist * 1000 : null) : U.d(v.dist)} on=${x => up({ dist: x == null ? null : sp === 'swim' ? x / 1000 : U.dIn(x) })} dec=${sp === 'swim' ? 0 : 2} er=${er.dist}/><${ui.Num} l="Ø Herzfrequenz" u="bpm" v=${v.hr} on=${x => up({ hr: x })} dec=${0} er=${er.hr}/>${sp === 'bike' && html`<${ui.Num} l="Ø Leistung" u="W" v=${v.watts} on=${x => up({ watts: x })} dec=${0} er=${er.watts}/>`}${sp !== 'swim' && html`<${ui.Num} l="Höhenmeter" u="m" v=${v.elev} on=${x => up({ elev: x })} dec=${0}/>`}</div>${pc && html`<p class="sm mu">Ergibt ${sp === 'swim' ? F.sec(pc / 10) + ' /100 m' : sp === 'bike' ? U.speed(3600 / pc) : U.pace(pc)}.</p>`}`;
  };
  const check = (sp, v) => {
    const e = {};
    if (!v.dur || v.dur < 1) e.dur = 'Bitte eine Dauer angeben.';
    else if (v.dur > 1440) e.dur = 'Höchstens 24 Stunden.';
    if (v.hr != null && (v.hr < 40 || v.hr > 230)) e.hr = 'Wert zwischen 40 und 230.';
    if (v.watts != null && (v.watts < 20 || v.watts > 1200)) e.watts = 'Wert zwischen 20 und 1200.';
    const km = v.dist,
      h = (v.dur || 0) / 60;
    if (km && h) {
      const s = km / h,
        m = { run: 25, bike: 65, swim: 8 }[sp];
      if (m && s > m) e.dist = 'Strecke und Dauer passen nicht zusammen.';
    }
    if (v.dist != null && v.dist < 0) e.dist = 'Nur positive Werte.';
    return e;
  };
  const ENDUR = ['run', 'bike', 'swim'];
  V.sheets.finish = ({ close }) => {
    const st = V.st,
      l = st.live,
      [v, setV] = useState(() => ({ dur: l ? Math.max(1, Math.round(clock(l) / 60)) : 1, rpe: l ? l.rpe : 5, note: '' })),
      [er, setEr] = useState({});
    if (!l) return null;
    const up = x => setV({ ...v, ...x }),
      s = st.plan.sessions.find(q => q.id === l.sid),
      dn = l.ex ? V.sum(l.ex, e => e.sets.filter(q => q.done).length) : 0;
    const save = () => {
      const e = check(l.sport, v);
      if (l.ex && !dn) e.sets = 'Hake mindestens einen Satz ab.';
      setEr(e);
      if (Object.keys(e).length) return;
      const r = V.act.finish(s, {
        sport: l.sport,
        arch: l.arch,
        title: l.title,
        dur: v.dur,
        rpe: v.rpe,
        note: v.note,
        ...(v.dist ? { dist: v.dist } : {}),
        ...(v.hr ? { hr: v.hr } : {}),
        ...(v.watts ? { watts: v.watts } : {}),
        ...(v.elev ? { elev: v.elev } : {}),
        ...(l.ex
          ? {
              ex: l.ex
                .map(e2 => ({ id: e2.id, sets: e2.sets.filter(q => q.done).map(q => ({ w: q.w || 0, r: q.r, rir: q.rir, done: true })) }))
                .filter(e2 => e2.sets.length),
            }
          : {}),
      });
      nav.set({ sheets: [{ v: 'summary', p: r, k: V.uid('q') }] });
    };
    return html`<${Sheet} t="Training abschließen" close=${close} foot=${html`<${Btn} onClick=${close}>Weiter trainieren<//><${Btn} k="p" onClick=${save}>Speichern<//>`}><div class="fd"><span class="lb">Dauer</span><${ui.Step} v=${v.dur} on=${x => up({ dur: x })} min=${1} max=${1440} step=${1} u="min" label="Dauer"/>${er.dur && html`<span class="er">${er.dur}</span>`}</div>${ENDUR.includes(l.sport) && html`<${Endur} sp=${l.sport} v=${v} up=${up} er=${er}/>`}${l.ex && html`<p class="sm mu">${dn} Sätze werden gespeichert, nicht abgehakte bleiben außen vor.</p>`}${er.sets && html`<p class="sm rd" role="alert">${er.sets}</p>`}<${RpeRange} v=${v.rpe} on=${x => up({ rpe: x })}/><${ui.Text} l="Notiz" r="freiwillig" area v=${v.note} on=${x => up({ note: x })} placeholder="Wie hat es sich angefühlt?"/><//>`;
  };
  V.sheets.summary = ({ p, close }) => {
    const st = V.useSt(),
      g = st.log.find(x => x.id === p.log.id) || p.log,
      T = V.targets(st),
      nx = st.plan.sessions.find(s => s.status === 'planned' && s.date >= D.today());
    return html`<${Sheet} t="Gespeichert" close=${close} foot=${html`<${Btn} onClick=${() => {
      close();
      nav.push('log', { id: g.id });
    }}>Details<//><${Btn} k="p" onClick=${close}>Fertig<//>`}>
  <div class="card lime col g14" style=${{ gap: 14 }}><h3 class="h1">${g.title}</h3><div class="grid3"><div class="col g2"><span class="sm mu">Dauer</span><span class="num n3">${F.dur(g.dur)}</span></div><div class="col g2"><span class="sm mu">${g.vol ? 'Volumen' : g.dist ? 'Strecke' : 'Energie'}</span><span class="num n3">${g.vol ? U.kg(g.vol, 0) : g.dist ? (g.sport === 'swim' ? F.n(g.dist * 1000) + ' m' : U.km(g.dist)) : U.kcal(g.kcal)}</span></div><div class="col g2"><span class="sm mu">Belastung</span><span class="num n3">${g.load}</span></div></div></div>
  ${p.prs.length > 0 && html`<div class="ls">${p.prs.map(x => html`<${Item} key=${x} icon="medal" tone="c-lime" t="Neue Bestleistung" s=${x}/>`)}</div>`}
  <div class="ls"><${Item} icon="food" t=${`Tagesziel jetzt ${U.kcal(T.kcal)}`} s=${`Etwa ${U.kcal(g.kcal)} verbraucht, dazu ${T.p} g Protein über den Tag.`}/>${nx && html`<${Item} icon=${V.sport(nx.sport).icon} t=${`Als Nächstes: ${nx.title}`} s=${`${F.rel(nx.date)}, ${nx.start} Uhr`}/>`}</div>${st.mode === 'demo' && html`<p class="sm mu">Gespeichert im Demo-Profil.</p>`}<//>`;
  };

  /* ---------- Nachtragen und Bearbeiten ---------- */
  V.sheets.logForm = ({ p, close }) => {
    const sv = V.useStrava(),
      st = V.st,
      s = p.id ? st.plan.sessions.find(x => x.id === p.id) : null,
      g0 = p.log ? st.log.find(x => x.id === p.log) : null,
      [sp, setSp] = useState(g0 ? g0.sport : s ? s.sport : 'run'),
      [v, setV] = useState(() =>
        g0
          ? {
              dur: g0.dur,
              rpe: g0.rpe,
              dist: g0.dist,
              hr: g0.hr,
              watts: g0.watts,
              elev: g0.elev,
              note: g0.note || '',
              date: g0.date,
              title: g0.title,
            }
          : { dur: s ? s.dur : 45, rpe: s ? s.rpe : 5, note: '', date: s && s.date < D.today() ? s.date : D.today(), title: s ? s.title : '' },
      ),
      [er, setEr] = useState({}),
      up = x => setV({ ...v, ...x });
    const save = () => {
      const e = check(sp, v);
      if (!v.date || v.date > D.today()) e.date = 'Das Datum darf nicht in der Zukunft liegen.';
      setEr(e);
      if (Object.keys(e).length) return;
      const T = V.sport(sp),
        base = {
          title: v.title.trim() || T.long,
          dur: v.dur,
          rpe: v.rpe,
          note: v.note,
          date: v.date,
          dist: v.dist || undefined,
          hr: v.hr || undefined,
          watts: v.watts || undefined,
          elev: v.elev || undefined,
        };
      close();
      if (g0) {
        V.mut(
          ['log'],
          n => {
            const g = n.log.find(x => x.id === g0.id);
            delete g.est;
            Object.assign(g, base, {
              load: V.loadOf(v.dur, v.rpe),
              kcal: V.kcalOf(g.sport, v.dur, v.rpe, V.weightAt(st, v.date), { km: v.dist, watts: v.watts }),
            });
            n.log.sort(V.by(x => x.date + (x.start || '')));
          },
          { toast: 'Training geändert' },
        );
        return;
      }
      const r = V.act.finish(s, {
        sport: sp,
        arch: s ? s.arch : V.ARCH_BY[sp] ? V.ARCH_BY[sp][0] : 'cardio',
        ...(s ? { start: s.start } : {}),
        ...base,
      });
      nav.sheet('summary', r);
    };
    return html`<${Sheet} t=${g0 ? 'Training bearbeiten' : s ? s.title : 'Training nachtragen'} close=${close} foot=${html`<${Btn} k="p" onClick=${save}>Speichern<//>`}>${
      !g0 &&
      sv.on &&
      st.mode !== 'demo' &&
      html`<${Btn} icon="download" onClick=${() => {
        close();
        nav.sheet('stravaPick', { weeks: 1 });
      }}>Stattdessen aus Strava übernehmen<//>`
    }${!s && !g0 && html`<${Chips} l="Sportart" scroll sm v=${sp} on=${setSp} o=${['run', 'bike', 'swim', 'strength', 'hiit', 'hyrox', 'team', 'mobility', 'other'].map(k => [k, V.sport(k).name, V.sport(k).icon])}/>`}${!s && html`<${ui.Text} l="Titel" r="freiwillig" v=${v.title} on=${x => up({ title: x })} placeholder=${V.sport(sp).long}/>`}<div class="grid2"><${ui.Text} l="Datum" type="date" v=${v.date} max=${D.today()} on=${x => up({ date: x })} er=${er.date}/><${ui.Num} l="Dauer" u="min" v=${v.dur} dec=${0} on=${x => up({ dur: x })} er=${er.dur}/></div>${(ENDUR.includes(sp) || sp === 'race') && html`<${Endur} sp=${sp} v=${v} up=${up} er=${er}/>`}<${RpeRange} v=${v.rpe} on=${x => up({ rpe: x })}/><${ui.Text} l="Notiz" r="freiwillig" area v=${v.note} on=${x => up({ note: x })}/>${sp === 'strength' && !g0 && html`<p class="sm mu">Sätze und Gewichte erfasst du am schnellsten, wenn du eine Krafteinheit über „Starten“ öffnest.</p>`}<//>`;
  };
  V.views.log = ({ p }) => {
    const st = V.useSt(),
      g = st.log.find(x => x.id === p.id);
    if (!g) return html`<${Page} t="Training"><${ui.Empty} icon="history" t="Dieses Training wurde gelöscht"/><//>`;
    const pc = g.dist && g.dur ? (g.dur * 60) / g.dist : null,
      pf = V.perf(st.profile),
      hz = g.hr ? [93, 87, 80, 70, 0].findIndex(x => (g.hr / pf.hrMax) * 100 >= x) : -1,
      sim = st.log.filter(x => x.arch === g.arch && x.date < g.date).slice(-6),
      pcOf = x => (x.dist ? (x.dur * 60) / x.dist : null),
      avg = V.avg(sim, pcOf),
      pro = !V.isSimple(st),
      prs = V.prs(st.log).str;
    const S = [['Dauer', F.dur(g.dur).replace(/\s(h|min)$/, ''), g.dur < 60 ? 'min' : 'h']];
    if (g.dist) S.push(['Strecke', g.sport === 'swim' ? F.n(g.dist * 1000) : F.n(U.d(g.dist), 1), g.sport === 'swim' ? 'm' : U.dl]);
    if (pc && g.sport !== 'race')
      S.push(
        g.sport === 'bike'
          ? ['Ø Tempo', F.n(U.d(3600 / pc), 1), U.dl + '/h']
          : g.sport === 'swim'
            ? ['Pace', F.sec(pc / 10), '/100 m']
            : ['Pace', F.sec(U.set.d === 'mi' ? pc * 1.609 : pc), '/' + U.dl],
      );
    if (g.hr) S.push(['Ø Puls', g.hr, 'bpm']);
    if (g.watts) S.push(['Ø Leistung', g.watts, 'W']);
    if (g.elev) S.push(['Höhenmeter', F.n(g.elev), 'm']);
    if (g.vol) S.push(['Volumen', F.n(U.w(g.vol)), U.wl]);
    S.push(['Energie', F.n(U.e(g.kcal)), U.el]);
    if (pro) S.push(['Belastung', g.load, '']);
    S.push(['Anstrengung', g.rpe, g.est ? 'geschätzt' : 'von 10']);
    return html`<${Page} t=${F.wdm(g.date)} narrow r=${html`<${IB} n="edit" f label="Bearbeiten" onClick=${() => nav.sheet('logForm', { log: g.id })}/><${IB} n="trash" f label="Löschen" onClick=${async () => {
      if (
        await V.confirm({ title: 'Training löschen?', text: 'Belastung, Rekorde und Statistik werden neu berechnet.', ok: 'Löschen', danger: true })
      ) {
        nav.back();
        V.act.deleteLog(g.id);
      }
    }}/>`}>
    <div class="col g8"><div class="row g6"><${Pill}><${Icon} n=${V.sport(g.sport).icon} s="15"/>${V.sport(g.sport).name}<//>${g.src === 'demo' && html`<${Pill}>Demo-Daten<//>`}${V.SRC[g.src] && html`<${Pill}>${V.SRC[g.src][1].replace(/^a/, 'A')}<//>`}</div><h2 class="h0">${g.title}</h2></div><div class="card"><div class="grid3" style=${{ rowGap: 18 }}>${S.map(x => html`<${ui.Stat} key=${x[0]} l=${x[0]} v=${x[1]} u=${x[2]}/>`)}</div></div>
    ${hz >= 0 && html`<p class="sm mu">Der Durchschnittspuls liegt in Zone ${5 - hz} (${V.ZN[5 - hz]}), bezogen auf ${pf.hrMax} bpm Maximalpuls${pf.est.hr ? ' (geschätzt)' : ''}.</p>`}
    ${avg && pc && g.sport !== 'race' && sim.length >= 3 && html`<${ui.ChartCard} t="Vergleich mit ähnlichen Einheiten" data=${[...sim, g].map(x => ({ l: F.dm(x.date), full: F.date(x.date), v: g.sport === 'bike' ? U.d(3600 / pcOf(x)) : pcOf(x) / (g.sport === 'swim' ? 10 : 1) }))} fmt=${g.sport === 'bike' ? x => F.n(x, 1) : F.sec} inv=${g.sport !== 'bike'} d=${g.sport === 'bike' ? 'Geschwindigkeit in ' + U.dl + '/h' : g.sport === 'swim' ? 'Zeit pro 100 m, oben ist schneller' : 'Zeit pro km, oben ist schneller'}/>`}
    ${
      g.ex &&
      html`<section class="col g12"><${Head} t="Übungen"/><div class="card ls">${g.ex.map(e => {
        const b = prs.find(x => x.id === e.id);
        return html`<button key=${e.id} type="button" class="it" onClick=${() => nav.push('exercise', { id: e.id })}><${ui.Fig} id=${e.id}/><span class="f1 col g2"><span class="md">${V.exName(e.id)}</span><span class="sm mu">${e.sets.map(s => `${s.w ? F.n(U.w(s.w), 1) + ' × ' : ''}${s.r}${V.ex(e.id).unit === 's' ? ' s' : ''}`).join(', ')}</span></span>${b && b.date === g.date && html`<${Pill} t="a">Rekord<//>`}</button>`;
      })}</div></section>`
    }
    ${g.est && html`<${ui.Note}>Die Anstrengung ist ${{ re: 'aus dem Relative Effort von Strava geschätzt', hr: 'aus deinem Durchschnittspuls geschätzt' }[g.est] || 'ein Richtwert für diese Sportart'}. Über Bearbeiten trägst du deinen eigenen Wert ein.<//>`}${V.stravaLink(g) && html`<a class="sm md row g4" style=${{ minHeight: 40 }} href=${V.stravaLink(g)} target="_blank" rel="noopener noreferrer">In Strava ansehen<${Icon} n="ext" s="15"/></a>`}
    ${g.note && html`<section class="col g8"><h3 class="h3">Notiz</h3><p class="mu" style=${{ whiteSpace: 'pre-wrap' }}>${g.note}</p></section>`}<//>`;
  };
})();
