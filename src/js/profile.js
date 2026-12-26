/* VITALIS – Profil, Einstellungen, Datenverwaltung, Wettkampfmanager, Berechnungsgrundlagen */
(() => {
  const { useState, useMemo } = React,
    { html, ui, F, D, U, nav } = V,
    { Icon, Btn, IB, Item, Pill, Big, Head, Ticks, Sheet, Page, Seg, Chips, Toggle } = ui;

  /** Datei speichern. Ohne Download-Funktion wird der Inhalt zum Kopieren gezeigt, nie ein Erfolg vorgetäuscht. */
  V.saveFile = async (filename, data, t) => {
    if (V.webSave) return V.webSave(filename, data);
    try {
      const c = window.claude,
        dl = c && c.use ? await c.use('downloads') : null;
      if (dl) {
        await dl.save({ filename, data });
        V.toast(`${filename} gespeichert`);
        return true;
      }
    } catch (e) {
      if (e && /declin|cancel/.test(e.code || '')) {
        V.toast('Nicht gespeichert');
        return false;
      }
    }
    nav.sheet('textOut', { t: t || filename, x: data });
    return false;
  };
  /** Geplante Einheiten als Kalenderdatei, auf Wunsch mit Erinnerung */
  V.planICS = (st, weeks = 4, alarm = 30) => {
    const t = D.today(),
      e = s =>
        String(s)
          .replace(/([\\;,])/g, '\\$1')
          .replace(/\n/g, '\\n'),
      dt = a => V.absDate(a).replace(/-/g, '') + 'T' + V.absTime(a).replace(':', '') + '00',
      stamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g, ''),
      o = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//VITALIS//Trainingsplan//DE', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:VITALIS Training'];
    for (const s of st.plan.sessions)
      if (s.status === 'planned' && s.date >= t && s.date < D.add(t, weeks * 7) && s.start) {
        const a = V.abs(s.date, V.hm(s.start));
        o.push(
          'BEGIN:VEVENT',
          `UID:${s.id}@vitalis`,
          `DTSTAMP:${stamp}`,
          `DTSTART:${dt(a)}`,
          `DTEND:${dt(a + s.dur)}`,
          `SUMMARY:${e(s.title)}`,
          `DESCRIPTION:${e(`${V.INT[s.int]}, ${s.dur} min. ${V.arch(s.arch).why || ''}`)}`,
        );
        if (alarm) o.push('BEGIN:VALARM', `TRIGGER:-PT${alarm}M`, 'ACTION:DISPLAY', `DESCRIPTION:${e(s.title)}`, 'END:VALARM');
        o.push('END:VEVENT');
      }
    o.push('END:VCALENDAR');
    return o
      .flatMap(l => {
        const r = [];
        while (l.length > 72) {
          r.push(l.slice(0, 72));
          l = ' ' + l.slice(72);
        }
        return [...r, l];
      })
      .join('\r\n');
  };
  const syncText = (S, st) =>
    st.mode === 'demo'
      ? ['db', `Demo-Daten liegen nur ${V.WEB ? 'auf diesem Gerät' : 'in diesem Browser'}`, '']
      : {
          cloud: [
            'ccheck',
            `Gesichert in deinem Claude-Konto${S.at ? ', ' + V.mh(new Date(S.at).getHours() * 60 + new Date(S.at).getMinutes()) + ' Uhr' : ''}`,
            'c-lime',
          ],
          saving: ['cloud', 'Wird gesichert', ''],
          local: V.WEB
            ? ['device', 'Auf diesem Gerät gespeichert, auch ohne Internet', 'c-lime']
            : ['device', 'Nur in diesem Browser gespeichert', ''],
          memory: ['alert', 'Dauerhaftes Speichern ist hier nicht möglich. Sichere deine Daten als Datei.', 'c-orange'],
          error: ['cloudoff', 'Sicherung im Konto fehlgeschlagen, wird erneut versucht', 'c-orange'],
          full: ['alert', 'Der Speicher im Konto ist voll. Sichere deine Daten als Datei, neue Einträge liegen nur in diesem Browser.', 'c-orange'],
          offline: ['cloudoff', 'Keine Verbindung. Änderungen liegen in diesem Browser.', 'c-orange'],
        }[S.state] || ['cloud', 'Verbindung wird hergestellt', ''];

  /* Farbschema: kleine Vorschau in den Farben des jeweiligen Schemas, unabhängig davon, welches gerade gilt */
  const Look = ({ s, set }) => {
    const now = s.scheme === 'ivory' ? 'ivory' : 'lime';
    return html`<div class="fd"><span class="lb">Farbschema</span><div class="grid2" role="radiogroup" aria-label="Farbschema">${[
      ['lime', 'Lime', 'Dunkel oder hell'],
      ['ivory', 'Elfenbein', 'Petrol und Koralle'],
    ].map(
      ([k, t, x]) =>
        html`<button key=${k} type="button" class="sk" role="radio" aria-checked=${k === now} onClick=${() => set('scheme', k)}><span class="skf"><span class="skv" data-vt=${V.lookOf({ theme: s.theme, scheme: k })} aria-hidden="true"><i class="a"></i><span class="b"><i></i><i></i></span><i class="tk s" style=${{ '--p': 62 }}></i></span></span><span class="row g6"><span class="f1 col"><span class="md">${t}</span><span class="xs mu">${x}</span></span>${k === now && html`<span class="li fn"><${Icon} n="check" s="20" w="2.4"/></span>`}</span></button>`,
    )}</div></div>
    ${
      now === 'ivory'
        ? html`<p class="sm mu">Elfenbein ist immer hell. Eine dunkle Ansicht gibt es im Schema „Lime“.</p>`
        : html`<div class="fd"><span class="lb">Helligkeit</span><${Seg} label="Helligkeit" v=${s.theme} on=${v => set('theme', v)} o=${[
            ['dark', 'Dunkel'],
            ['light', 'Hell'],
            ['auto', 'Automatisch'],
          ]}/></div>`
    }`;
  };
  V.views.profile = () => {
    const st = V.useSt(),
      S = V.useSync(),
      ai = V.useAI(),
      sv = V.useStrava(),
      p = st.profile,
      s = st.settings,
      demo = st.mode === 'demo',
      set = (k, v) =>
        V.mut(
          ['settings'],
          n => {
            n.settings[k] = v;
          },
          { undo: false },
        ),
      [ic, tx, tn] = syncText(S, st),
      age = V.ageOf(p),
      g = p.goals,
      ev = V.nextEvents(st);
    const imp = e => {
      const f = e.target.files[0];
      e.target.value = '';
      if (!f) return;
      if (f.size > 12e6) return V.toast('Die Datei ist zu groß');
      f.text().then(
        async t => {
          try {
            JSON.parse(t);
          } catch {
            return V.toast('Das ist keine gültige Sicherungsdatei');
          }
          if (
            V.hasOwn() &&
            !(await V.confirm({
              title: 'Eigenes Profil ersetzen?',
              text: 'Die Sicherung überschreibt dein aktuelles Profil mit allen Trainings, Mahlzeiten und Messwerten.',
              ok: 'Ersetzen',
              danger: true,
            }))
          )
            return;
          try {
            V.importData(t);
            V.toast('Sicherung eingespielt');
          } catch (x) {
            V.toast(x.message || 'Die Datei konnte nicht gelesen werden');
          }
        },
        () => V.toast('Die Datei konnte nicht gelesen werden'),
      );
    };
    return html`<${Page} t="Profil"><${V.GuestNote}/><div class="two"><div class="col">
    <section class="card row g16"><span class="ic lime" style=${{ width: 60, height: 60, borderRadius: '50%', font: '640 21px var(--ff-d)' }}>${(
      p.full ||
      p.name ||
      'V'
    )
      .split(/\s+/)
      .map(x => x[0])
      .slice(0, 2)
      .join('')
      .toUpperCase()}</span><div class="f1 col g4"><h2 class="h2">${p.full || p.name || 'Ohne Namen'}</h2><span class="sm mu">${[age && age + ' Jahre', p.height && p.height + ' cm', U.kg(V.weightAt(st))].filter(Boolean).join(', ')}</span>${demo && html`<span class="mt4"><${ui.DemoTag}/></span>`}</div></section>
    ${demo && html`<section class="card col g12"><p class="mu">Du nutzt ein erfundenes Profil. Für echte Empfehlungen richte dein eigenes ein, die Demo bleibt getrennt davon erhalten.</p><${Btn} k="p" onClick=${() => V.enterOwn()}>${V.hasOwn() ? 'Zu meinem Profil wechseln' : 'Eigenes Profil einrichten'}<//></section>`}
    <section class="col g12"><${Head} t="Über dich"/><div class="card ls">
      <${Item} icon="user" t="Persönliche Daten" s=${{ beginner: 'Einstieg', mid: 'Fortgeschritten', adv: 'Ambitioniert' }[p.level]} chev onClick=${() => nav.push('edit', { sec: 'personal' })}/>
      <${Item} icon="target" t="Ziele" s=${[g.primary, ...g.secondary].filter(Boolean).map(V.goalName).join(', ') || 'Noch keine'} chev onClick=${() => nav.push('edit', { sec: 'goals' })}/>
      <${Item} icon="trophy" t="Wettkämpfe" s=${ev.length ? ev.map(e => e.name).join(', ') : 'Keine geplant'} chev onClick=${() => nav.push('events')}/>
      <${Item} icon="run" t="Sportarten und Leistung" s=${p.sports.map(x => (V.SPORT_CHOICES.find(c => c[0] === x) || [, x])[1]).join(', ') || 'Noch keine'} chev onClick=${() => nav.push('edit', { sec: 'sport' })}/>
      <${Item} icon="strength" t="Ausrüstung" s=${V.kitText(p)} chev onClick=${() => nav.push('kit')}/>
      <${Item} icon="clock" t="Trainingszeit und Schlaf" s=${`${F.n(p.avail.hours, 1)} h pro Woche an ${p.avail.days.filter(d => d.on).length} Tagen`} chev onClick=${() => nav.push('edit', { sec: 'time' })}/>
      <${Item} icon="food" t="Ernährung" s=${[V.DIETS[p.diet.style], ...p.diet.allergies.map(a => 'ohne ' + V.ALLERGENS[a])].join(', ')} chev onClick=${() => nav.push('edit', { sec: 'food' })}/>
      <${Item} icon="flame" t="Energie- und Makroziele" s=${p.targets && p.targets.on ? 'Eigene Zielwerte aktiv' : 'Täglich berechnet'} chev onClick=${() => nav.sheet('targets', { d: D.today() })}/></div></section>
    <section class="col g12"><${Head} t="Dienst und Kalender"/><div class="card ls"><${Item} icon="work" t="Arbeit und Dienst" s=${{ fixed: 'Feste Zeiten', shift: 'Schichtdienst', irr: 'Unregelmäßig', none: 'Ohne feste Zeiten' }[p.avail.job || (p.avail.shift ? 'shift' : 'none')]} chev onClick=${() => nav.push('edit', { sec: 'duty' })}/><${Item} icon="clip" t="Dienstplan" s="Eintragen, importieren, bestätigen" chev onClick=${() => nav.push('roster')}/><${Item} icon="tag" t="Dienstarten und Erkennung" s="Zeiten, Begriffe, Dienstsport" chev onClick=${() => nav.push('types')}/><${Item} icon="calev" t="Kalender" chev onClick=${() => nav.push('calendar', { view: 'month' })}/></div></section></div>
    <div class="col"><section class="col g12"><${Head} t="Verbindungen"/><div class="card ls"><${Item} icon="upload" t="Daten importieren" s=${V.importText(st)} chev onClick=${() => nav.push('import')}/>${!V.WEB && html`<${Item} icon="download" t="Strava" s=${V.stravaText(st, sv)} chev onClick=${() => nav.push('strava')}/>`}${V.widgetText(st) && html`<${Item} icon="widget" t="iPhone-Widget" s=${V.widgetText(st)} chev onClick=${() => nav.sheet('widget')}/>`}${(!V.WEB || V.linked()) && html`<${Item} icon=${V.WEB ? 'spark' : 'homeadd'} t=${V.WEB ? 'VITALIS in Claude' : 'VITALIS als eigene App'} s=${V.WEB ? 'Mit KI-Coach, Strava und Widget' : 'Web-App für den Home-Bildschirm, auch offline'} chev onClick=${() => nav.sheet('versions')}/>`}<${V.ShareItem}/></div></section>${V.InstallCard && html`<${V.InstallCard}/>`}<section class="col g12"><${Head} t="Darstellung"/><div class="card col g16"><${Look} s=${s} set=${set}/>
      <${Chips} l="Kennzahlen" sm v=${s.detail} on=${v => set('detail', v)} o=${[
        ['auto', 'Nach Erfahrung'],
        ['simple', 'Wesentliches'],
        ['standard', 'Standard'],
        ['pro', 'Alles'],
      ]}/><hr class="hr"/>
      ${[
        [
          'w',
          'Gewicht',
          [
            ['kg', 'kg'],
            ['lb', 'lb'],
          ],
        ],
        [
          'd',
          'Strecke',
          [
            ['km', 'km'],
            ['mi', 'mi'],
          ],
        ],
        [
          'e',
          'Energie',
          [
            ['kcal', 'kcal'],
            ['kJ', 'kJ'],
          ],
        ],
      ].map(
        x =>
          html`<div key=${x[0]} class="row sb g12"><span class="md">${x[1]}</span><div style=${{ width: 150 }}><${Seg} label=${x[1]} v=${s.units[x[0]]} on=${v =>
            V.mut(
              ['settings'],
              n => {
                n.settings.units[x[0]] = v;
              },
              { undo: false },
            )} o=${x[2]}/></div></div>`,
      )}</div></section>
    <section class="col g12"><${Head} t="Hinweise in der App"/><div class="card ls">${[
      ['training', 'Training und Umplanung'],
      ['shift', 'Dienst'],
      ['sleep', 'Schlaf'],
      ['recovery', 'Erholung'],
      ['nutrition', 'Ernährung'],
      ['water', 'Trinken'],
      ['event', 'Wettkämpfe'],
    ].map(
      x =>
        html`<${Toggle} key=${x[0]} l=${x[1]} v=${s.hints[x[0]] !== false} on=${v =>
          V.mut(
            ['settings'],
            n => {
              n.settings.hints[x[0]] = v;
            },
            { undo: false },
          )}/>`,
    )}<${Toggle} l="Ton und Vibration im Training" s="Pausenende und Abschnittswechsel" v=${s.sound !== false} on=${v => set('sound', v)}/><${Toggle} l="Ansagen im Training" s="Übungen, Abschnitte und Pausenende mit der Stimme deines Geräts" v=${!!s.voice} on=${V.setVoice}/></div><p class="sm mu">VITALIS kann keine Push-Nachrichten senden. Für Erinnerungen auf dem Handy exportierst du deinen Plan als Kalenderdatei.</p><${Btn} icon="calplus" w onClick=${() => nav.sheet('icsOut')}>Trainingsplan als Kalenderdatei<//></section>
    <section class="col g12"><${Head} t="Coach und Sprache"/><div class="card col g12">${
      ai.exists
        ? html`<${Toggle} l="Claude verwenden" s="Aus: nur regelbasierte Antworten und Schätzungen" v=${s.ai !== false} on=${v => {
            if (v && V.ai.state.off) V.ai.state.off = null;
            set('ai', v);
          }}/>`
        : html`<p class="sm mu">${V.WEB ? `Hier antwortet der Coach nach festen Regeln und deinen Daten, ohne KI.${V.linked() ? ' KI-Antworten gibt es in VITALIS in Claude.' : ''}` : ai.ready ? 'Claude ist in dieser Ansicht nicht erreichbar. Der Coach antwortet regelbasiert.' : 'Die Verbindung zu Claude wird geprüft.'}</p>`
    }${!V.WEB && html`<${ui.Select} l="Sprache der Coach-Antworten" v=${s.lang} on=${v => set('lang', v)} o=${Object.entries(V.LANG)} hi="Gilt für Antworten von Claude. Die Oberfläche gibt es zurzeit nur auf Deutsch."/>`}<button type="button" class="sm md li" style=${{ minHeight: 36 }} onClick=${() => nav.sheet('coachInfo')}>Welche Daten kennt der Coach?</button></div></section>
    <section class="col g12"><${Head} t="Daten"/><div class="card ls"><${Item} icon=${ic} tone=${tn} t=${demo ? 'Speicherort' : 'Sicherung'} s=${tx}/>
      <${Item} icon="swap" t="Sicherungscode" s=${!V.WEB ? 'Stand mit der Web-App abgleichen' : V.linked() ? 'Stand mit VITALIS in Claude abgleichen' : 'Stand auf ein anderes Gerät mitnehmen'} chev onClick=${() => nav.sheet('code')}/>
      <${Item} icon="download" t="Sicherung als Datei" s="Alle Daten im JSON-Format" chev onClick=${() => V.saveFile(`vitalis-${demo ? 'demo' : 'sicherung'}-${D.today()}.json`, V.exportData(), 'Sicherung')}/>
      <label class="it" style=${{ cursor: 'pointer' }}><span class="ic"><${Icon} n="upload" s="21"/></span><span class="f1 col g2"><span class="md">Sicherung einspielen</span><span class="sm mu">Ersetzt das eigene Profil</span></span><${Icon} n="right" s="18" c="mu2"/><input type="file" accept=".json,application/json" class="sr" onChange=${imp}/></label>
      ${!demo && html`<${Item} icon="refresh" t="Einrichtung erneut durchgehen" s="Mit deinen aktuellen Angaben vorausgefüllt" chev onClick=${() => nav.set({ onb: { mode: 'edit' }, stack: [], sheets: [] })}/>`}
      ${
        demo
          ? html`<${Item} icon="refresh" t="Demo-Daten zurücksetzen" s="Verwirft deine Änderungen an der Demo" chev onClick=${async () => {
              if (
                await V.confirm({
                  title: 'Demo zurücksetzen?',
                  text: 'Alle Änderungen am Demo-Profil werden verworfen. Dein eigenes Profil ist davon nicht betroffen.',
                  ok: 'Zurücksetzen',
                })
              )
                V.resetDemo();
            }}/>`
          : html`<${Item} icon="users" t="Demo-Profil ansehen" s="Dein Profil bleibt unverändert" chev onClick=${() => V.enterDemo()}/><${Item} icon="trash" tone="c-orange" t="Eigenes Profil löschen" s=${V.WEB ? 'Entfernt alle Daten von diesem Gerät' : 'Entfernt alle Daten aus Browser und Konto'} chev onClick=${async () => {
              if (
                await V.confirm({
                  title: 'Eigenes Profil endgültig löschen?',
                  text: 'Trainings, Mahlzeiten, Messwerte und Einstellungen werden entfernt. Das lässt sich nicht rückgängig machen. Sichere deine Daten vorher als Datei, wenn du sie behalten möchtest.',
                  ok: 'Endgültig löschen',
                  danger: true,
                })
              )
                V.deleteOwn();
            }}/>`
      }</div></section>
    <section class="col g12"><${Head} t="Über VITALIS"/><div class="card ls"><${Item} icon="book" t="Berechnungsgrundlagen" s="Formeln, Quellen und Grenzen" chev onClick=${() => nav.push('about')}/></div>${!V.WEB && html`<div class="row wrap g8"><claude-share></claude-share><claude-comment></claude-comment></div>`}<p class="xs mu2">Version ${V.VERSION}. Wer den Link zu VITALIS bekommt, sieht die App, aber nie deine Daten. VITALIS ersetzt keine ärztliche Beratung.</p></section></div></div><//>`;
  };
  V.sheets.icsOut = ({ close }) => {
    const st = V.st,
      [w, setW] = useState(4),
      [a, setA] = useState(30),
      n = st.plan.sessions.filter(s => s.status === 'planned' && s.date >= D.today() && s.date < D.add(D.today(), w * 7)).length;
    return html`<${Sheet} t="Plan als Kalenderdatei" close=${close} foot=${html`<${Btn} k="p" disabled=${!n} onClick=${() => {
      const x = V.planICS(st, w, a);
      close();
      V.saveFile(`vitalis-training-${D.today()}.ics`, x, 'Kalenderdatei');
    }}>Datei mit ${n} Einheiten speichern<//>`}><p class="mu">Öffne die Datei auf dem Handy oder am Rechner mit deinem Kalender. Spätere Planänderungen werden nicht automatisch übertragen.</p><${Chips} l="Zeitraum" v=${w} on=${setW} o=${[
      [1, '1 Woche'],
      [2, '2 Wochen'],
      [4, '4 Wochen'],
      [8, '8 Wochen'],
    ]}/><${Chips} l="Erinnerung" v=${a} on=${setA} o=${[
      [0, 'Keine'],
      [15, '15 min vorher'],
      [30, '30 min vorher'],
      [60, '1 h vorher'],
      [120, '2 h vorher'],
    ]}/><//>`;
  };

  /* ---------- Wettkampfmanager ---------- */
  const EVI = { tri: 'swim', run: 'run', bike: 'bike', swim: 'swim', hyrox: 'bolt' },
    evIcon = e =>
      ({ ironman: 'medal', half70: 'medal', olympic: 'medal', sprint: 'medal', custom: 'flag' })[e.type] ||
      EVI[(V.EVENTS[e.type] || {}).focus] ||
      'trophy';
  V.views.events = () => {
    const st = V.useSt(),
      t = D.today(),
      N = V.nextEvents(st, t),
      P = st.events.filter(e => e.date < t || e.done).sort(V.by(e => e.date, -1));
    return html`<${Page} t="Wettkämpfe" narrow r=${html`<${IB} n="plus" f label="Wettkampf hinzufügen" onClick=${() => nav.sheet('eventForm')}/>`}>${!N.length && html`<div class="card"><${ui.Empty} icon="trophy" t="Kein Wettkampf geplant" x="Trage Datum und Distanz ein. VITALIS plant dann rückwärts, mit Tapering und Erholung danach." a="Wettkampf hinzufügen" onA=${() => nav.sheet('eventForm')}/></div>`}
    ${N.map(e => html`<button key=${e.id} type="button" class="card col g12" onClick=${() => nav.push('event', { id: e.id })}><div class="row top sb g12"><div class="col g4 f1"><div class="row g6"><${Pill} t=${e.prio === 'A' ? 'a' : ''}>${e.prio}, ${V.PRIO[e.prio]}<//></div><h2 class="h2">${e.name}</h2><span class="sm mu">${F.wdl(e.date)}, ${F.date(e.date)}${e.place ? `, ${e.place}` : ''}</span><span class="sm mu">${V.EVENTS[e.type].name}${e.goal ? `, Ziel ${F.hsec(e.goal)}` : ''}</span></div><div class="col" style=${{ alignItems: 'flex-end' }}><${Big} v=${D.diff(t, e.date)} c="n1"/><span class="sm mu">${D.diff(t, e.date) === 1 ? 'Tag' : 'Tage'}</span></div></div>${e.prio === 'A' && html`<${V.PhaseLine} st=${st} e=${e}/>`}</button>`)}
    ${P.length > 0 && html`<section class="col g12"><${Head} t="Vergangen"/><div class="card ls">${P.map(e => html`<${Item} key=${e.id} icon=${evIcon(e)} t=${e.name} s=${F.date(e.date)} r=${html`<span class="md">${e.result ? F.hsec(e.result) : ''}</span>`} chev onClick=${() => nav.push('event', { id: e.id })}/>`)}</div></section>`}<//>`;
  };
  const Splits = ({ st, e }) => {
    const P = V.predict(st, e);
    if (!P.mid) return html`<p class="sm mu">Für diese Wettkampfart gibt es keine belastbare Zeitschätzung.</p>`;
    return html`<div class="ls">${P.legs.map(l => html`<div key=${l[0]} class="row sb g12" style=${{ padding: '9px 0' }}><span class="md f1">${l[0]}</span><span class="sm mu tn">${U.set.d === 'mi' ? '' : l[2]}</span><span class="md tn fn" style=${{ width: 72, textAlign: 'right' }}>${l[1] >= 3600 ? F.hsec(l[1]) : F.sec(l[1])}</span></div>`)}</div>`;
  };
  const fuel = (st, e) => {
    const h = (e.goal || V.predict(st, e).mid || 0) / 3600;
    if (h < 1.1) return null;
    const w = V.weightAt(st),
      g = h >= 2.5 ? [60, 90] : [30, 60];
    return { g, tot: [Math.round(g[0] * h), Math.round(g[1] * h)], pre: [Math.round(w * 1.5), Math.round(w * 3)], h };
  };
  const RaceFuel = ({ st, e }) => {
    const f = fuel(st, e);
    return html`<section class="col g12"><${Head} t="Verpflegung am Renntag"/><div class="card ls"><${Item} icon="coffee" t=${`${f.pre[0]} bis ${f.pre[1]} g Kohlenhydrate davor`} s="In den drei Stunden vor dem Start, leicht verdaulich und vertraut"/><${Item} icon="bolt" t=${`${f.g[0]} bis ${f.g[1]} g Kohlenhydrate pro Stunde`} s=${`Zusammen ${f.tot[0]} bis ${f.tot[1]} g über etwa ${F.n(f.h, 1)} h, dazu 400 bis 800 ml Flüssigkeit pro Stunde`}/><${Item} icon="plate" t=${`${F.n(V.weightAt(st))} g Kohlenhydrate und 25 bis 35 g Protein danach`} s="Innerhalb von zwei Stunden"/></div><p class="sm mu">Teste Mengen und Produkte vorher in langen Einheiten.</p></section>`;
  };
  V.RaceCard = ({ st, id }) => {
    const e = st.events.find(x => x.id === id);
    if (!e) return null;
    const f = fuel(st, e),
      P = V.predict(st, e);
    return html`<section class="card col g12"><div class="row sb g12"><h3 class="h3">Dein Rennplan</h3>${e.goal && html`<span class="sm mu">Ziel <span class="md tn" style=${{ color: 'var(--ink)' }}>${F.hsec(e.goal)}</span></span>`}</div><${Splits} st=${st} e=${e}/>${P.est && html`<p class="xs mu2">Teilweise aus deinem Niveau geschätzt.</p>`}${f && html`<hr class="hr"/><p class="sm mu">Verpflegung: ${f.pre[0]} bis ${f.pre[1]} g Kohlenhydrate in den drei Stunden davor, unterwegs ${f.g[0]} bis ${f.g[1]} g pro Stunde. Nimm nur, was du im Training getestet hast.</p>`}</section>`;
  };
  V.views.event = ({ p }) => {
    const st = V.useSt(),
      e = st.events.find(x => x.id === p.id),
      t = D.today();
    if (!e) return html`<${Page} t="Wettkampf"><${ui.Empty} icon="trophy" t="Diesen Wettkampf gibt es nicht mehr"/><//>`;
    const T = V.EVENTS[e.type],
      n = D.diff(t, e.date),
      P = V.predict(st, e),
      past = n < 0 || e.done,
      now = V.phaseNow(st, t),
      main = V.mainEvent(st, t),
      isM = main && main.id === e.id,
      df = e.goal && P.mid ? P.mid - e.goal : null;
    const ph =
      isM || e.prio === 'A'
        ? (() => {
            const o = [];
            for (const w of V.weeks(st).filter(w => D.add(w.mon, 6) >= t && w.mon <= D.add(e.date, T.r * 7))) {
              const l = V.last(o);
              if (l && l[0] === w.phase) {
                l[2] = D.add(w.mon, 6);
                l[3] += w.hours;
                l[4]++;
              } else o.push([w.phase, w.mon < t ? t : w.mon, D.add(w.mon, 6), w.hours, 1]);
            }
            return o;
          })()
        : V.phasesOf(st, e)
            .filter(x => ['taper', 'recover'].includes(x[0]))
            .map(x => [x[0], x[1], x[2], null, 0]);
    const del = async () => {
      if (
        await V.confirm({
          title: 'Wettkampf löschen?',
          text: `${e.name} wird entfernt. Der Trainingsplan behält seine Einheiten, bis du ihn neu berechnest.`,
          ok: 'Löschen',
          danger: true,
        })
      ) {
        nav.back();
        V.mut(
          ['events', 'plan'],
          x => {
            x.events = x.events.filter(q => q.id !== e.id);
            x.plan.sessions = x.plan.sessions.filter(s => s.ev !== e.id || s.status === 'done');
          },
          { toast: 'Wettkampf gelöscht' },
        );
      }
    };
    return html`<${Page} t="Wettkampf" narrow r=${html`<${IB} n="edit" f label="Bearbeiten" onClick=${() => nav.sheet('eventForm', { id: e.id })}/><${IB} n="trash" f label="Löschen" onClick=${del}/>`}>
    <div class="col g10"><div class="row wrap g6"><${Pill} t=${e.prio === 'A' ? 'a' : ''}>${V.PRIO[e.prio]}<//><${Pill}>${T.name}<//></div><h2 class="h0">${e.name}</h2><p class="mu">${F.wdl(e.date)}, ${F.date(e.date)}${e.place ? `, ${e.place}` : ''}${e.dist || T.dist ? `. ${e.dist || T.dist}` : ''}${e.level ? `. ${e.level}` : ''}</p></div>
    <section class="card col g16">${past ? html`<${ui.Stat} l="Ergebnis" v=${e.result ? F.hsec(e.result).replace(/\sh$/, '') : '–'} u=${e.result ? 'h' : ''} c="n1" d=${e.result && e.goal ? `${e.result <= e.goal ? 'Ziel erreicht' : `${F.dur((e.result - e.goal) / 60)} über der Zielzeit`}` : ''}/><${Btn} onClick=${() => nav.sheet('eventResult', { id: e.id })}>${e.result ? 'Ergebnis ändern' : 'Ergebnis eintragen'}<//>` : html`<div class="row end sb g12"><${Big} v=${n} u=${n === 1 ? 'Tag' : 'Tage'} c="n1"/><span class="sm mu">${n >= 14 ? `${Math.round(n / 7)} Wochen` : ''}</span></div>${(isM || e.prio === 'A') && html`<${V.PhaseLine} st=${st} e=${e}/>`}`}</section>
    ${!past && html`<section class="card col g12"><div class="row sb g12"><${ui.Stat} l="Zielzeit" v=${e.goal ? F.hsec(e.goal).replace(/\sh$/, '') : '–'} u=${e.goal ? 'h' : ''} c="n2"/><${ui.Stat} l="Schätzung heute" v=${P.mid ? F.hsec(P.mid).replace(/\sh$/, '') : '–'} u=${P.mid ? 'h' : ''} c="n2" d=${P.mid ? `Spanne ${F.hsec(P.lo)} bis ${F.hsec(P.hi)}` : ''}/></div>${df != null && html`<p class="sm mu">${df <= 0 ? 'Mit deinen heutigen Leistungsdaten liegt die Zielzeit im Bereich des Möglichen.' : `Heute fehlen etwa ${F.dur(df / 60)}. Das Training bis dahin soll diese Lücke schließen.`}</p>`}<${Splits} st=${st} e=${e}/><${ui.Info} t="Woher kommt die Schätzung?"><p>Aus Laufschwelle, FTP, Schwimmtempo und Gewicht im Profil, umgerechnet auf die Renndistanz. Strecke, Wetter und Tagesform sind nicht enthalten.${P.est ? ' Einige Werte sind nach deinem Niveau geschätzt.' : ''}</p><//></section>`}
    ${!past && fuel(st, e) && html`<${RaceFuel} st=${st} e=${e}/>`}
    ${!past && html`<section class="col g12"><${Head} t="Dein Weg dorthin"/><div class="card ls">${ph.map((x, i) => html`<div key=${i} class="row top g12" style=${{ padding: '13px 0' }}><span class=${V.cx('ic', x[0] === now && x[1] <= t && 'lime')} style=${{ width: 36, height: 36, borderRadius: 12 }}><${Icon} n=${{ base: 'layers', build: 'tup', spec: 'target', taper: 'tdown', recover: 'sofa', general: 'activity', race: 'trophy' }[x[0]] || 'activity'} s="19"/></span><div class="f1 col g2"><span class="md">${V.PHASES[x[0]].name}</span><span class="sm tn">${x[1] <= t ? 'Jetzt' : F.dm(x[1])} bis ${F.dm(x[2])}</span><span class="sm mu">${V.PHASES[x[0]].why}${x[4] ? ` ${x[4]} ${x[4] === 1 ? 'Woche' : 'Wochen'}, im Schnitt ${F.n(x[3] / x[4], 1)} h.` : ''}</span></div></div>`)}</div>${e.prio !== 'A' && html`<p class="sm mu">${e.prio === 'B' ? 'In dieser Woche sinkt der Umfang um etwa ein Fünftel, der Aufbau für den Hauptwettkampf läuft weiter.' : 'Läuft als intensive Einheit im normalen Training mit.'}</p>`}</section>`}
    ${!past && html`<section class="col g8"><${Btn} k="p" icon="wand" w onClick=${() => nav.sheet('genPlan')}>Trainingsplan darauf ausrichten<//><${Btn} w icon="calev" onClick=${() => nav.push('calendar', { view: 'month', d: e.date })}>Im Kalender ansehen<//></section>`}
    ${past && html`<${ui.Note} icon="sofa">${T.r > 1 ? `Plane etwa ${T.r} Wochen Regeneration ein: erst nur Bewegung, dann locker trainieren.` : 'Gönn dir etwa eine Woche ohne intensive Einheiten.'}<//>`}<//>`;
  };
  V.sheets.eventResult = ({ p, close }) => {
    const e = V.st.events.find(x => x.id === p.id),
      [v, setV] = useState(e ? e.result || null : null);
    if (!e) return null;
    return html`<${Sheet} t="Ergebnis" close=${close} foot=${html`<${Btn} k="p" disabled=${!v} onClick=${() => {
      close();
      V.mut(
        ['events'],
        n => {
          Object.assign(
            n.events.find(x => x.id === e.id),
            { result: v, done: true },
          );
        },
        { toast: 'Ergebnis gespeichert' },
      );
    }}>Speichern<//>`}><${ui.HMS} l=${'Zeit für ' + e.name} k="hms" v=${v} on=${setV}/><//>`;
  };
  V.sheets.eventForm = ({ p, close }) => {
    const st = V.st,
      e0 = p.id && st.events.find(x => x.id === p.id),
      [e, setE] = useState(() =>
        e0
          ? { ...e0 }
          : {
              name: '',
              type: st.profile.sports.includes('tri') ? 'half70' : st.profile.sports.includes('hyrox') ? 'hyrox' : 'half',
              date: '',
              place: '',
              dist: '',
              goal: null,
              level: '',
              prio: V.nextEvents(st).some(x => x.prio === 'A') ? 'B' : 'A',
            },
      ),
      [er, setEr] = useState({}),
      up = x => {
        setE({ ...e, ...x });
        setEr({});
      },
      T = V.EVENTS[e.type],
      P = useMemo(() => V.predict(st, e), [e.type]),
      t = D.today(),
      W = D.valid(e.date) ? Math.floor(D.diff(t, e.date) / 7) : null,
      need = T.t + T.s + T.b,
      near =
        e.prio === 'A' && D.valid(e.date) && st.events.find(x => x.id !== e.id && x.prio === 'A' && !x.done && Math.abs(D.diff(x.date, e.date)) < 56);
    const save = async () => {
      const q = {};
      if (!e.name.trim()) q.name = 'Bitte gib dem Termin einen Namen.';
      if (!D.valid(e.date)) q.date = 'Bitte ein Datum wählen.';
      else if (e.date < t && !e0) q.date = 'Das Datum liegt in der Vergangenheit.';
      else if (D.diff(t, e.date) > 1100) q.date = 'Höchstens drei Jahre im Voraus.';
      if (e.goal && P.mid && (e.goal < P.mid * 0.45 || e.goal > P.mid * 4)) q.goal = 'Diese Zeit passt nicht zur Distanz.';
      setEr(q);
      if (Object.keys(q).length) return;
      const x = { ...e, id: e.id || V.uid('e'), name: e.name.trim(), place: (e.place || '').trim(), dist: e.dist || T.dist };
      close();
      V.mut(
        ['events', 'plan'],
        n => {
          if (e0) n.events = n.events.map(v => (v.id === x.id ? x : v));
          else n.events.push(x);
          n.events.sort(V.by(v => v.date));
          const old = n.plan.sessions.find(s => s.ev === x.id && s.status !== 'done');
          if (old || n.plan.start) {
            n.plan.sessions = n.plan.sessions.filter(s => s !== old);
            if (x.date >= t && !x.done && !n.plan.sessions.some(s => s.ev === x.id)) {
              n.plan.sessions.push(V.raceSession(x, st));
              n.plan.sessions.sort(V.by(s => s.date + s.start));
            }
          }
        },
        { toast: e0 ? 'Wettkampf geändert' : 'Wettkampf gespeichert' },
      );
      if (
        !p.quiet &&
        !st.live &&
        (await V.confirm({
          title: 'Trainingsplan darauf ausrichten?',
          text: `VITALIS berechnet einen Vorschlag mit Phasen bis ${F.dml(x.date)}. Du prüfst ihn, bevor etwas geändert wird.`,
          ok: 'Vorschlag ansehen',
          no: 'Später',
        }))
      )
        nav.sheet('genPlan');
    };
    return html`<${Sheet} t=${e0 ? 'Wettkampf bearbeiten' : 'Neuer Wettkampf'} close=${close} foot=${html`<${Btn} k="p" onClick=${save}>Speichern<//>`}><${ui.Text} l="Name" v=${e.name} on=${v => up({ name: v })} er=${er.name} placeholder="z. B. Herbstmarathon" maxLength="60"/><${ui.Select} l="Art" v=${e.type} on=${v => up({ type: v, dist: '' })} o=${Object.entries(V.EVENTS).map(([k, x]) => [k, x.name + (x.dist ? ` (${x.dist})` : '')])}/>
    <div class="grid2"><${ui.Text} l="Datum" type="date" v=${e.date} on=${v => up({ date: v })} er=${er.date}/><${ui.Text} l="Ort" r="freiwillig" v=${e.place} on=${v => up({ place: v })} maxLength="60"/></div>${!T.dist && html`<${ui.Text} l="Distanz" r="freiwillig" v=${e.dist} on=${v => up({ dist: v })} placeholder="z. B. 120 km"/>`}
    <${ui.HMS} l="Zielzeit" r="freiwillig" k="hms" v=${e.goal} on=${v => up({ goal: v })} er=${er.goal} hi=${P.mid ? (P.est ? `Nach deinem Trainingsniveau geschätzt: etwa ${F.hsec(P.mid)}.` : `Deine Daten sprechen heute für etwa ${F.hsec(P.mid)}.`) : null}/>${e.goal && P.mid && !P.est && !er.goal && e.goal < P.lo * 0.88 && html`<p class="sm or">Das ist deutlich schneller als dein heutiger Stand. Als langfristiges Ziel in Ordnung, plane genug Zeit ein.</p>`}
    <${Chips} l="Priorität" v=${e.prio} on=${v => up({ prio: v })} o=${Object.entries(V.PRIO).map(([k, x]) => [k, `${k}, ${x}`])}/><p class="sm mu">${{ A: 'Der ganze Plan läuft auf diesen Tag zu, mit Tapering davor und Erholung danach.', B: 'Kurz vorher weniger Umfang, der Aufbau läuft weiter.', C: 'Zählt als intensive Trainingseinheit.' }[e.prio]}</p>
    <${ui.Text} l="Dein Niveau dafür" r="freiwillig" v=${e.level} on=${v => up({ level: v })} placeholder="z. B. Erste Teilnahme oder Bestzeit 1:51 h" maxLength="80"/>
    ${W != null && W >= 0 && e.prio === 'A' && html`<${ui.Note} icon=${W < T.t + T.s ? 'alert' : 'cal'} t=${W < T.t + T.s ? 'or' : 'li'}>${W < T.t + T.s ? `Bis dahin bleiben nur ${W} Wochen. Üblich sind für diese Distanz mindestens ${need}. Wähle ein Ziel, das zu deinem jetzigen Stand passt.` : `${W} Wochen Vorbereitung: ${W > need ? 'genug Zeit für Grundlage, Aufbau und Feinschliff.' : 'reicht für Aufbau und Feinschliff, die Grundlagenphase entfällt.'}`}<//>`}${near && html`<${ui.Note} icon="alert" t="or">${near.name} hat ebenfalls Priorität A und liegt weniger als acht Wochen entfernt. Zwei volle Formhöhepunkte sind so kaum möglich.<//>`}<//>`;
  };

  /* ---------- Berechnungsgrundlagen ---------- */
  const SRC = [
    [
      'Energiebedarf',
      'Grundumsatz nach Mifflin-St. Jeor, multipliziert mit einem Alltagsfaktor. Der Verbrauch deines Trainings kommt je Tag dazu. Ein Defizit ist auf höchstens 0,7\u00a0% des Körpergewichts pro Woche begrenzt und wird an harten Tagen halbiert.',
      [
        ['Mifflin et al. 1990', 'https://pubmed.ncbi.nlm.nih.gov/2305711/'],
        ['Garthe et al. 2011', 'https://pubmed.ncbi.nlm.nih.gov/21558571/'],
      ],
    ],
    [
      'Makronährstoffe',
      'Protein 1,4 bis 2,0 g pro kg je nach Ziel. Kohlenhydrate steigen mit der Belastung des Tages, unterwegs 30 bis 60 g pro Stunde, bei sehr langen Einheiten bis 90 g.',
      [
        ['ISSN Protein 2017', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5477153'],
        ['Kohlenhydrate je Belastung', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6019055/'],
        ['AND/DC/ACSM 2016', 'https://pubmed.ncbi.nlm.nih.gov/26917108/'],
        ['Verpflegung unterwegs', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5596471'],
      ],
    ],
    [
      'Trainingsbelastung',
      'Dauer in Minuten mal empfundene Anstrengung (Session-RPE). Das Verhältnis der letzten 7 zu den letzten 28 Tagen dient nur zur Einordnung. Als Verletzungsprognose ist es umstritten und wird hier nicht so verwendet.',
      [
        ['Foster et al. 2001', 'https://pubmed.ncbi.nlm.nih.gov/11708692/'],
        ['Kritik am Verhältnis', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7534938'],
      ],
    ],
    [
      'Readiness',
      'Gewichteter Wert aus Schlafdauer, Schlafqualität, HRV, Ruhepuls, Muskelkater, Erschöpfung, Stress und Belastung. HRV und Ruhepuls zählen nur im Vergleich zu deiner eigenen Baseline und mit begrenztem Gewicht. Ein einzelner HRV-Wert entscheidet nie. Fehlende Werte werden weggelassen, die Datenbasis wird angezeigt.',
      [
        ['HRV-Leitfaden AIS', 'https://www.ais.gov.au/__data/assets/pdf_file/0013/1130260/HRV-BPG_FINAL.pdf'],
        ['Schlafempfehlung Erwachsene', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4434546/'],
      ],
    ],
    [
      'Zonen und Prognosen',
      'Maximalpuls aus 208 − 0,7 × Alter, wenn kein Messwert vorliegt. Lauftempo aus Bestzeiten nach Riegel, Rad aus der FTP, Schwimmen aus der 100-m-Zeit. VO₂max nach Daniels und Gilbert. Maximalkraft nach Epley.',
      [['Tanaka et al. 2001', 'https://pubmed.ncbi.nlm.nih.gov/11153730/']],
    ],
    [
      'Trainingsplan',
      'Rückwärts vom Wettkampf: Grundlage, Aufbau, spezifische Phase, Tapering, Regeneration. Drei Belastungswochen, dann eine Entlastungswoche. Vor dem Wettkampf sinkt der Umfang um 40 bis 60\u00a0%, die Intensität bleibt.',
      [
        ['Tapering, Bosquet et al. 2007', 'https://pubmed.ncbi.nlm.nih.gov/17762369/'],
        ['Trainingsvolumen Kraft', 'https://pubmed.ncbi.nlm.nih.gov/35291645/'],
      ],
    ],
    [
      'Ausrüstung',
      'Fahrten draußen liegen zwischen Sonnenaufgang und Sonnenuntergang, geschätzt für Mitteleuropa. Fehlt ein Gerät, sucht VITALIS erst einen anderen Termin, dann Ersatz: ähnliche Geräte, Laufen, Beinkraft oder Schwimmen. Laufen überträgt sich am ehesten auf andere Ausdauersportarten, Schwimmen kaum, und kein Ersatz erreicht das eigentliche Training. Pro Woche kommt höchstens ein kurzer Lauf dazu, nie länger als dein längster der letzten 30 Tage. Die Reihenfolge, die Dauer und höchstens zwei Stunden auf der Rolle sind eigene Festlegungen.',
      [
        ['Übertrag zwischen Sportarten', 'https://pubmed.ncbi.nlm.nih.gov/7871294/'],
        ['Krafttraining und Radfahren', 'https://pubmed.ncbi.nlm.nih.gov/23914932/'],
        ['Einzelne lange Läufe 2025', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12421110'],
        ['Form halten mit weniger Training', 'https://pubmed.ncbi.nlm.nih.gov/33629972/'],
      ],
    ],
    [
      'Import aus Garmin, Strava und Apple Health',
      'Gelesen wird auf deinem Gerät, übernommen werden Dauer, Strecke, Höhenmeter, Puls, Leistung und Energie, wie sie in der Datei stehen. Fehlt deine Angabe zur Anstrengung, schätzt VITALIS sie: aus dem Relative Effort von Strava, sonst aus dem Durchschnittspuls im Verhältnis zum Maximalpuls (57\u00a0% gelten als 2, 77\u00a0% als 5, 95\u00a0% als 8 bis 9 von 10), sonst als Richtwert der Sportart. Die Pulsgrenzen folgen dem ACSM, die Übersetzung in 1 bis 10 ist eine eigene Festlegung. Geschätztes ist in jedem Training gekennzeichnet. Gleiches Training aus zwei Quellen erkennt VITALIS an Sportart, Beginn und Dauer. HRV aus Apple Health bleibt außen vor, weil sie anders gemessen wird als bei Garmin.',
      [
        ['ACSM, Intensitätsstufen 2011', 'https://pubmed.ncbi.nlm.nih.gov/21694556/'],
        ['Garmin, Daten exportieren', 'https://support.garmin.com/de-DE/?faq=W1TvTPW8JZ6LfJSfK512Q8'],
        ['Strava, Daten exportieren', 'https://support.strava.com/de/articles/15401919-wie-exportiere-ich-meine-strava-daten'],
      ],
    ],
    [
      'Schichtdienst',
      'Schlaffenster folgen Dienstbeginn, Dienstende und Arbeitsweg. Nach Nachtdiensten plant VITALIS Schlaf und nichts Intensives, vor dem ersten Nachtdienst einen Vorschlaf.',
      [['DGUV Information 206-027', 'https://publikationen.dguv.de/widgets/pdf/download/article/3551']],
    ],
    [
      'Krankheitspause',
      'Erst beschwerdefrei, dann locker: mindestens zwei bis drei beschwerdefreie Tage, nach einer Grippe mindestens 14 Tage Pause, danach ein behutsamer Aufbau über ein bis zwei Wochen. Kein Training bei Fieber oder wenn der Ruhepuls mehr als 10 Schläge über normal liegt. Die Stufen mit 25, 40 und 60 Minuten sind eine eigene, vorsichtige Festlegung. Eine ärztliche Freigabe ersetzt das nicht.',
      [
        ['Deutsche Herzstiftung', V.ILL_SRC.herz[1]],
        ['Universität des Saarlandes', V.ILL_SRC.saar[1]],
        ['Swiss Olympic 2025', V.ILL_SRC.swiss[1]],
      ],
    ],
    [
      'Mahlzeit beschreiben',
      () =>
        `${V.WEB ? '' : 'In Claude teilt Claude deinen Text in Bestandteile und schätzt Mengen und Nährwerte. VITALIS gibt Richtwerte mit und prüft, ob Gewicht, Nährstoffe und Energie zusammenpassen. '}Ohne KI erkennt VITALIS rund ${V.round(V.DISHES.split('\n').length, 50)} übliche Speisen und rechnet mit durchschnittlichen Nährwerten. Stück- und Portionsgewichte sind eigene Annahmen. Ohne Wiegen sind 20 bis 30\u00a0% Abweichung normal: In einer Studie mit 195 Gerichten lag eine KI bei Fotos ohne Mengenangaben im Mittel 24 bis 31\u00a0% daneben, mit Zutaten und Mengen 14 bis 18\u00a0%. Nährwerte: Max Rubner-Institut (2025), Bundeslebensmittelschlüssel (BLS) 4.0, Lizenz CC BY 4.0, gerundet und teils zu Gerichten gemischt.`,
      [
        ['Bundeslebensmittelschlüssel', 'https://blsdb.de'],
        ['BLS 4.0, Datensatz', 'https://doi.org/10.25826/Data20251217-134202-0'],
        ['Lizenz CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/deed.de'],
        ['KI-Schätzung von Mahlzeiten 2025', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12655113'],
      ],
    ],
    [
      'Lebensmittel',
      'Nährwerte sind gerundete Durchschnittswerte je 100 g. Produkte einzelner Hersteller weichen ab. Mikronährstoffe sind Näherungen, Produkte ohne Angaben zählen dort nicht mit.',
      [['Eisen, DGE 2024', 'https://www.aerzteblatt.de/nachrichten/150316']],
    ],
  ];
  V.views.about =
    () => html`<${Page} t="Berechnungsgrundlagen" narrow><p class="mu">So rechnet VITALIS. Alle Werte sind Schätzungen für gesunde Erwachsene und keine Diagnosen.</p>${SRC.map(s => html`<section key=${s[0]} class="card col g10"><h2 class="h3">${s[0]}</h2><p class="sm">${typeof s[1] === 'function' ? s[1]() : s[1]}</p><div class="row wrap g8">${s[2].map(l => html`<a key=${l[1]} class="sm md row g4" href=${l[1]} target="_blank" rel="noopener noreferrer">${l[0]}<${Icon} n="ext" s="15"/></a>`)}</div></section>`)}
  <section class="card col g10"><h2 class="h3">Was hier nicht möglich ist</h2><ul class="col g8 sm">${[V.WEB ? 'Kein automatischer Abgleich mit Garmin, Strava, Apple Health oder anderen Diensten. Du importierst ihre Dateien oder trägst selbst ein.' : 'Kein automatischer Abgleich mit Garmin, Apple Health oder anderen Uhren. Du importierst ihre Dateien, trägst selbst ein oder rufst Trainings über Strava ab.', `Kein laufender Abgleich mit Google-, Apple- oder Dienst-Kalendern. „Dienstplan aktualisieren“ im Training öffnet einen Claude-Chat, Claude liest dort deinen Handy-Kalender aus und du bestätigst das Ergebnis${V.WEB ? ', nachdem du die Antwort hier eingefügt hast' : ''}. Dazu gibt es Import und Export von Dateien.`, V.WEB ? 'Kein automatischer Abgleich zwischen deinen Geräten. Den Stand überträgst du mit dem Sicherungscode.' : 'Das iPhone-Widget ist nicht live. Claude überträgt den Plan über eine geplante Aufgabe in der Nacht oder auf Wunsch im Chat.', 'Keine Push-Nachrichten. Hinweise erscheinen in der App, Erinnerungen über die exportierte Kalenderdatei.', 'Der Barcode-Scan kennt nur Produkte, die du einmal selbst angelegt hast. Eine Produktdatenbank ist nicht angebunden.', 'Übungen zeigen animierte Zeichnungen statt Videos.'].map(x => html`<li key=${x} class="row top g8"><${Icon} n="x" s="17" c="mu2"/><span class="f1">${x}</span></li>`)}</ul></section><//>`;
})();
