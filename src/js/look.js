/* VITALIS – läuft vor allem anderen: stellt das zuletzt gezeigte Farbschema ein, damit die App beim Öffnen nicht erst dunkel aufblitzt.
   Die drei Ansichten: dark und light gehören zum Schema „Lime“, ivory ist das Schema „Elfenbein“. Gesetzt wird sie in app.js. */
window.VITALIS_LOOK = { dark: '#060707', light: '#EDEFE9', ivory: '#F3EEE8' };
window.VITALIS_LOOK.set = m => {
  document.documentElement.dataset.vt = m;
  const c = document.querySelector('meta[name=theme-color]');
  if (c) c.content = window.VITALIS_LOOK[m];
};
try {
  const m = JSON.parse(localStorage.getItem('vitalis.v1.look'));
  if (m === 'auto') window.VITALIS_LOOK.set(matchMedia('(prefers-color-scheme:light)').matches ? 'light' : 'dark');
  else if (['dark', 'light', 'ivory'].includes(m)) window.VITALIS_LOOK.set(m);
} catch {
  /* kein Speicher: Es bleibt beim dunklen Start */
}
