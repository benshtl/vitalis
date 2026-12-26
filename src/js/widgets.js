/* VITALIS – Tagesplan für das Widget auf dem iPhone.
   VITALIS legt Training, Dienst und Schlafenszeit der nächsten Wochen als kleines Dokument „widget“ in den privaten Speicher
   des Claude-Kontos. Claude überträgt es von dort in das Widget: nachts über eine geplante Aufgabe oder auf Wunsch im Chat
   (Ablauf für Claude: widget.md). Messwerte sind nicht enthalten. */
(() => {
  const { useState } = React,
    { html, ui, F, D } = V,
    { Icon, Btn, Item, Sheet, Note } = ui;
  const cut = (s, n) =>
    String(s).length > n
      ? String(s)
          .slice(0, n - 1)
          .trim() + '…'
      : String(s);

  /** Fünf Wochen ab Montag dieser Woche, dazu der Sonntag davor wegen der Nacht auf Montag. Aufbau und Längen sind mit dem Widget abgestimmt. */
  V.widgetData = (st, t = D.today()) => {
    const mon = D.mon(t),
      to = D.add(mon, 34);
    return {
      v: 1,
      days: D.range(D.add(mon, -1), 36).map(d => {
        const x = V.day(st, d),
          L = x.shifts.filter(s => s.kind !== 'dutysport'),
          s = L.find(k => k.sp) || L[0];
        return {
          d,
          duty: s ? cut(V.shiftName(s), 18) : x.endsNight ? 'Frei nach Nacht' : 'Frei',
          from: s && s.sp ? s.start : '',
          to: s && s.sp ? s.end : '',
          tag: s ? (V.KINDS[s.kind] || { l: 'D' }).l : '',
          bed: V.rel(x.sleepOut.s, d), // Minuten ab 0 Uhr dieses Tages, nach einem Nachtdienst erst am Folgetag
          wake: V.rel(x.sleepOut.e, d),
          rest: V.sickOn(st, d) ? 1 : 0,
        };
      }),
      sessions: st.plan.sessions
        .filter(s => s.date >= mon && s.date <= to && (s.status === 'planned' || s.status === 'done'))
        .sort(V.by(s => s.date + s.start))
        .slice(0, 45)
        .map(s => ({
          id: s.id,
          d: s.date,
          at: s.start || '',
          min: s.dur,
          name: cut(s.title, 26),
          sport: s.sport,
          done: s.status === 'done' ? 1 : 0,
        })),
    };
  };

  /* ---------- Ansicht unter Profil, Verbindungen ---------- */
  const WIDGET = 'https://claude.ai/artifact/F6ASp2gwyZQU8RTXYNvp7m',
    RUN = `Übertrage meinen aktuellen Plan aus der VITALIS-App in mein iPhone-Widget „VITALIS Tagesplan“: ${V.CLAUDE_URL} (Anleitung in der Datei widget.md)`;
  /** Eine Zeile zum Stand, null wenn das Widget zu einem anderen Konto gehört */
  V.widgetText = st =>
    V.WEB
      ? V.linked()
        ? 'Läuft über VITALIS in Claude'
        : null
      : V.owner === false
        ? null
        : st.mode === 'demo'
          ? 'Zeigt nur dein eigenes Profil'
          : 'Nächstes Training, Dienst, Schlaf und Woche';
  V.sheets.widget = ({ close }) => {
    const st = V.useSt(),
      sync = V.useSync(),
      at = V.widgetSaved(),
      [sent, setSent] = useState(false),
      T = 'iPhone-Widget';
    if (V.WEB)
      return html`<${Sheet} t=${T} close=${close} foot=${html`<a class="btn p" href=${V.CLAUDE_URL} target="_blank" rel="noopener">VITALIS in Claude öffnen</a>`}><p class="mu">Das Widget gehört zur Claude-App und zeigt den Plan aus VITALIS in Claude. Diese Web-App kann es nicht füllen.</p><p class="mu">Bring deinen Stand mit dem Sicherungscode nach Claude, dann zeigt das Widget auch, was du hier geplant hast.</p><//>`;
    if (st.mode === 'demo')
      return html`<${Sheet} t=${T} close=${close} foot=${html`<${Btn} onClick=${close}>Weiter erkunden<//><${Btn} k="p" onClick=${() => {
        close();
        V.enterOwn();
      }}>${V.hasOwn() ? 'Zu meinem Profil' : 'Eigenes Profil'}<//>`}><p>Das Widget zeigt nur dein eigenes Profil. Erfundene Demo-Daten kommen dort nie an.</p><//>`;
    return html`<${Sheet} t=${T} close=${close} foot=${html`<a class="btn p" href=${'https://claude.ai/new?q=' + encodeURIComponent(RUN)} target="_blank" rel="noopener" onClick=${async () => {
      setSent(true);
      const ok = await V.copy(RUN);
      V.toast('Im Chat nur noch auf Senden tippen.' + (ok ? ' Bleibt das Feld leer, füg den Satz ein, er ist kopiert.' : ''), { ms: 9000 });
    }}><${Icon} n="refresh" s="20" w="2"/>Jetzt übertragen</a>`}><p class="mu">Zeigt auf dem Home-Bildschirm dein nächstes Training zwischen Dienst und Schlaf oder die ganze Woche. Auf dem Sperrbildschirm steht die nächste Einheit.</p>
    <div class="card in ls"><${Item} icon=${at ? 'cloud' : 'cloudoff'} tone=${at ? 'c-lime' : ''} t="Stand für das Widget" s=${at ? `Bereitgelegt ${F.when(at)}` : sync.state === 'cloud' ? 'Wird mit der nächsten Änderung bereitgelegt' : 'Wird bereitgelegt, sobald VITALIS mit deinem Claude-Konto verbunden ist'}/><${Item} icon="history" t="Übertragung" s=${sent ? 'Startet, sobald du im Chat auf Senden tippst' : 'Nachts gegen 4 Uhr über die geplante Aufgabe „Widget: VITALIS Tagesplan“ in Claude, oder jetzt gleich im Chat'}/></div>
    <${Note}>Das Widget ist nicht live. Den Tageswechsel macht es selbst, Änderungen am Plan kommen erst mit der nächsten Übertragung an. Ob die geplante Aufgabe läuft, siehst du in Claude unter den geplanten Aufgaben. Jede Übertragung zählt zu deinem Kontingent.<//>
    <section class="col g8"><h3 class="h3">So kommt es aufs iPhone</h3><ol class="col g6 sm">${[
      'Home-Bildschirm gedrückt halten, „Bearbeiten“ und „Widget hinzufügen“ wählen.',
      'In der Liste „Claude“ öffnen und „Widgets“ hinzufügen.',
      'Das neue Widget gedrückt halten, „Widget bearbeiten“, dann „VITALIS Tagesplan“ auswählen.',
      'Unter „Ansicht“ stellst du „Heute“ oder „Woche“ ein. Du kannst es auch zweimal ablegen.',
    ].map(
      (x, i) => html`<li key=${i} class="row top g8"><span class="md li tn" style=${{ width: 14 }}>${i + 1}</span><span class="f1">${x}</span></li>`,
    )}</ol><p class="sm mu">Dafür brauchst du iOS 26.4 oder neuer und die aktuelle Claude-App.</p></section>
    <a class="btn w" href=${WIDGET} target="_blank" rel="noopener"><${Icon} n="ext" s="19" w="2"/>Widget in Claude öffnen</a><//>`;
  };
})();
