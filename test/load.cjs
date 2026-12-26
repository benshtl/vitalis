// Lädt die klassischen Skripte aus src/js in eine eigene Umgebung. Browser-Funktionen, die beim Laden gebraucht werden, sind nachgebildet.
const fs = require('fs'),
  vm = require('vm'),
  path = require('path');
module.exports = (files, now) => {
  const M = new Map(),
    ctx = { console, Intl, Date, Math, JSON, structuredClone, setTimeout, clearTimeout, performance };
  /* Dateien lesen */
  Object.assign(ctx, { Blob, Response, TextDecoder, TextEncoder, DecompressionStream, TransformStream, AbortController });
  Object.assign(ctx, {
    window: ctx,
    React: {},
    addEventListener() {},
    document: { addEventListener() {}, visibilityState: 'visible' },
    localStorage: { getItem: k => M.get(k) ?? null, setItem: (k, v) => M.set(k, String(v)), removeItem: k => M.delete(k) },
    navigator: {},
  });
  vm.createContext(ctx);
  /* Die Planung fragt die Ausrüstung ab, beide gehören zusammen */
  for (const f of files.flatMap(f => (f === 'engine-plan.js' ? [f, 'engine-kit.js'] : [f]))) {
    if (f === 'transfer.js') ctx.V.ui = {};
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../src/js', f), 'utf8'), ctx, { filename: f });
  }
  if (now) vm.runInContext(`V.now = () => new Date(${JSON.stringify(now)})`, ctx);
  return ctx.V;
};
