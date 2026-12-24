/* VITALIS – nur in der Web-App: Installation, Betrieb ohne Internet, neue Fassungen, Dateien sichern */
(() => {
  const { useState } = React,
    { html, ui, D, ls, nav } = V,
    { Icon, Btn } = ui;
  const ua = navigator.userAgent,
    ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1),
    subs = new Set();
  let ver = 0,
    offer = null, // Installationsangebot des Browsers (Chrome, Edge)
    added = false;
  const bump = () => {
      ver++;
      subs.forEach(f => f());
    },
    isApp = () => added || navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    offer = e;
    bump();
  });
  addEventListener('appinstalled', () => {
    added = true;
    offer = null;
    bump();
  });

  /* ---------- Auf den Home-Bildschirm ----------
     Safari löscht gespeicherte Daten einer Webseite, die man sieben Tage nicht nutzt. Für Web-Apps auf dem Home-Bildschirm
     gilt das nicht, dafür haben sie einen eigenen Speicher. Deshalb: erst ablegen, dann einrichten. */
  /** Lässt sich VITALIS hier noch auf den Home-Bildschirm legen? */
  V.useInstall = () => {
    React.useSyncExternalStore(
      f => (subs.add(f), () => subs.delete(f)),
      () => ver,
    );
    return !isApp() && !!(ios || offer);
  };
  V.InstallCard = ({ first, later }) => {
    const can = V.useInstall(),
      [off, setOff] = useState(() => later && (ls.get('install') || '') > D.add(D.today(), -5));
    if (off || !can) return null;
    return html`<section class="card col g12"><div class="row top g12"><span class="ic lime"><${Icon} n="homeadd"/></span><div class="f1 col g4"><h2 class="h3">${!ios ? 'VITALIS als App installieren' : first ? 'Zuerst auf den Home-Bildschirm' : 'Auf den Home-Bildschirm'}</h2><p class="sm mu">${ios ? (first ? 'Dort öffnet sich VITALIS wie eine App, auch ohne Internet. Sie hat einen eigenen Speicher, richte dein Profil deshalb erst dort ein.' : 'Hier in Safari können deine Daten nach sieben Tagen ohne Besuch gelöscht werden, auf dem Home-Bildschirm nicht. Nimm deinen Stand mit dem Sicherungscode mit, die App dort hat einen eigenen Speicher.') : 'VITALIS öffnet sich dann in einem eigenen Fenster, auch ohne Internet.'}</p></div></div>${
      ios
        ? html`<ol class="col g6 sm">${['Tippe in Safari auf „Teilen“, je nach Ansicht hinter den drei Punkten neben der Adresse.', 'Wähl „Zum Home-Bildschirm“ und lass „Als Web-App öffnen“ eingeschaltet.', 'Öffne VITALIS über das neue Symbol.'].map((x, i) => html`<li key=${i} class="row top g8"><span class="md li tn" style=${{ width: 14 }}>${i + 1}</span><span class="f1">${x}</span></li>`)}</ol>`
        : html`<${Btn} k=${later ? '' : 'p'} w icon="download" onClick=${async () => {
            const o = offer;
            offer = null;
            o.prompt();
            await o.userChoice.catch(() => {});
            bump();
          }}>App installieren<//>`
    }${
      (later || (ios && !first)) &&
      html`<div class="row g8">${ios && !first && html`<${Btn} sm class="f1" icon="copy" onClick=${() => nav.sheet('code')}>Sicherungscode<//>`}${
        later &&
        html`<${Btn} sm class="f1" onClick=${() => {
          ls.set('install', D.today());
          setOff(true);
        }}>Später<//>`
      }</div>`
    }</section>`;
  };

  /* ---------- Dateien ---------- */
  V.webSave = async (filename, data) => {
    const type = /\.json$/.test(filename) ? 'application/json' : /\.ics$/.test(filename) ? 'text/calendar' : 'text/plain',
      file = new File([data], filename, { type });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return true;
      } catch (e) {
        if (e && e.name === 'AbortError') {
          V.toast('Nicht gespeichert');
          return false;
        }
      }
    }
    const a = document.createElement('a'),
      url = URL.createObjectURL(file);
    a.href = url;
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    V.toast(`${filename} wird heruntergeladen`);
    return true;
  };

  /* ---------- Ohne Internet und neue Fassungen ---------- */
  const sw = navigator.serviceWorker;
  if (sw && /^https?:$/.test(location.protocol)) {
    const had = !!sw.controller;
    addEventListener('load', async () => {
      try {
        const r = await sw.register('sw.js', { updateViaCache: 'none' });
        const look = () => {
          if (document.visibilityState !== 'visible') return;
          r.update().catch(() => {});
          if (sw.controller) sw.controller.postMessage('pruefen');
        };
        document.addEventListener('visibilitychange', look);
        setTimeout(look, 4000);
      } catch {
        /* Ohne Service Worker läuft VITALIS weiter, nur nicht ohne Internet */
      }
    });
    sw.addEventListener('controllerchange', () => {
      if (had && !V.st.live) V.toast('Neue Fassung von VITALIS ist da', { act: ['Neu laden', () => location.reload()], ms: 15000 });
    });
  }
  /* Um dauerhaften Speicher bitten, sobald es etwas zu behalten gibt */
  let asked = false;
  V.sub(() => {
    if (asked || !V.hasOwn() || !navigator.storage || !navigator.storage.persist) return;
    asked = true;
    navigator.storage.persist().catch(() => {});
  });
})();
