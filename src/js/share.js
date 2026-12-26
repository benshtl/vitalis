/* VITALIS – Weitergeben: Alle bekommen dieselbe App und richten darin auf dem eigenen Gerät ihr eigenes Profil ein.
   Dafür ist die Web-App da. In der geteilten Fassung in Claude kann nur die Person dauerhaft speichern, der sie gehört. */
(() => {
  const { useState } = React,
    { html, ui, nav } = V,
    { Icon, Btn, Item, Sheet, Note } = ui;

  /* Adresse der Web-App (V.WEB_URL) als QR-Code: 29 × 29 Felder, je Zeile eine Zahl */
  const QR =
      '1fcc4f7f 10491441 174d6e5d 1744865d 17480c5d 10562241 1fd5557f 0002bd00 12d151a0 1936a1c9 0172db6e 0aa19786 17d07feb 19a5d300 1e7ac0ef 07170f9a 12d79a82 071fd4e9 12e248b3 078b78c3 157933f4 00125317 1fc60552 105a751f 174639f1 17538ffe 17414a1d 10402b72 1fd1495a',
    path = QR.split(' ')
      .flatMap((h, y) =>
        [...parseInt(h, 16).toString(2).padStart(29, '0').matchAll(/1+/g)].map(m => `M${m.index + 4} ${y + 4}h${m[0].length}v1h-${m[0].length}z`),
      )
      .join('');
  /* Der Code steht in jedem Farbschema dunkel auf hell, sonst erkennen ihn manche Kameras nicht */
  const Code = () =>
    html`<svg viewBox="0 0 37 37" width="196" height="196" role="img" aria-label="QR-Code mit der Adresse der Web-App" shapeRendering="crispEdges" style=${{ borderRadius: 14 }}><rect width="37" height="37" fill="#fff"/><path d=${path} fill="#0B0F0D"/></svg>`;

  V.shareUrl = () => (V.WEB && /^https?:$/.test(location.protocol) ? location.origin + location.pathname.replace(/index\.html$/, '') : V.WEB_URL);
  const TEXT =
    'VITALIS plant Training, Ernährung und Erholung nach deinem Alltag, auch mit Schichtdienst. Leg die App auf deinen Home-Bildschirm und richte dort dein eigenes Profil ein. Deine Daten aus Garmin und Strava kannst du mitbringen.';
  V.sheets.share = ({ close }) => {
    const url = V.shareUrl(),
      [cp, setCp] = useState(null),
      copy = async () => setCp(await V.copy(url)),
      send = async () => {
        if (navigator.share) {
          try {
            await navigator.share({ title: 'VITALIS', text: TEXT, url });
            return;
          } catch (e) {
            if (e && e.name === 'AbortError') return;
          }
        }
        copy(); // Kein Teilen-Menü in dieser Ansicht
      };
    return html`<${Sheet} t="VITALIS weitergeben" close=${close} foot=${html`<${Btn} k=${navigator.share ? '' : 'p'} icon=${cp ? 'check' : 'copy'} onClick=${copy}>${cp ? 'Kopiert' : 'Link kopieren'}<//>${navigator.share && html`<${Btn} k="p" icon="share" onClick=${send}>Link senden<//>`}`}><p class="mu">Alle bekommen dieselbe App und richten darin ihr eigenes Profil ein. Jedes Profil bleibt auf dem Gerät, auf dem es angelegt wurde. Du siehst die Daten der anderen nicht, und sie deine nicht.</p>
    <section class="card in col ctr g12">${url === V.WEB_URL && html`<${Code}/><p class="sm mu">Mit der Kamera scannen oder den Link schicken</p>`}<p class="sm md" style=${{ userSelect: 'text', WebkitUserSelect: 'text', overflowWrap: 'anywhere', textAlign: 'center' }}>${url.replace(/^https?:\/\/|\/$/g, '')}</p>${cp === false && html`<p class="sm or" role="alert">Kopieren ging hier nicht. Halte die Adresse gedrückt.</p>`}</section>
    ${!V.WEB && html`<${Note} icon="info">Gib diesen Link weiter, nicht den aus Claude. Dort könntest nur du dauerhaft speichern.<//>`}
    <section class="col g10"><h3 class="h3">Das machen die anderen</h3><ol class="col g8 sm">${[
      'Link öffnen, am iPhone in Safari, auf Android in Chrome.',
      'Auf „Teilen“ und „Zum Home-Bildschirm“ tippen, auf Android im Menü auf „App installieren“.',
      'VITALIS über das neue Symbol öffnen und das eigene Profil einrichten.',
      'Im Profil unter „Daten importieren“ Trainings und Nächte aus Garmin und Strava mitbringen.',
    ].map(
      (x, i) =>
        html`<li key=${i} class="row top g8"><span class="md li tn fn" style=${{ width: 14 }}>${i + 1}</span><span class="f1">${x}</span></li>`,
    )}</ol></section>
    <${Note} icon="users">Ein Claude-Konto braucht dafür niemand. Der Coach antwortet dann nach festen Regeln, ohne KI. VITALIS ist für Personen ab 16 Jahren gedacht.<//><//>`;
  };

  /** Geteilte Ansicht in Claude: Wer hier nur zu Gast ist, soll nicht erst alles einrichten und es dann verlieren */
  V.GuestNote = () => {
    V.useSync();
    if (!V.guest()) return null;
    return html`<section class="card col g12"><div class="row top g12"><span class="ic c-orange"><${Icon} n="cloudoff"/></span><div class="f1 col g4"><h2 class="h3">Hier nur zum Ausprobieren</h2><p class="sm mu">In dieser geteilten Ansicht bleibt nichts sicher gespeichert. Für dein eigenes Profil nimm die Web-App. Sie braucht kein Claude-Konto und liest deine Daten aus Garmin und Strava.</p></div></div><a class="btn p w" href=${V.WEB_URL} target="_blank" rel="noopener"><${Icon} n="ext" s="19" w="2"/>Web-App öffnen</a></section>`;
  };
  /** Zeile im Profil */
  V.ShareItem = () =>
    html`<${Item} icon="users" t="VITALIS weitergeben" s="Familie und Freunde bekommen ihr eigenes Profil" chev onClick=${() => nav.sheet('share')}/>`;
})();
