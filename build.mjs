// Baut die Web-App aus src/ nach docs/: ein Skript, ein Stylesheet, eigene Schriften, Symbole, Manifest und Offline-Betrieb.
// Die Fassung für Claude braucht keinen Schritt dazwischen, dort läuft src/ so, wie es ist.
import * as esbuild from 'esbuild';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const root = path.dirname(new URL(import.meta.url).pathname),
  at = (...p) => path.join(root, ...p),
  read = (...p) => fs.readFileSync(at(...p), 'utf8'),
  lib = p => read('node_modules', p),
  out = {};

/* ---------- Skripte: Reihenfolge wie in src/index.html, web.js vor dem App-Rahmen.
   look.js bleibt eine eigene Datei im Kopf, es stellt das Farbschema ein, bevor etwas zu sehen ist. ---------- */
const START = '<script src="js/look.js"></script>',
  [top, body, more] = read('src/index.html').split('</head>'),
  scripts = [...(body || '').matchAll(/<script src="(js\/[\w-]+\.js)"><\/script>/g)].map(m => read('src', m[1]));
if (more !== undefined || !top.includes(START) || scripts.length < 25) throw new Error('Skripte in src/index.html nicht gefunden');
scripts.splice(-1, 0, read('web/web.js'));
const target = ['es2020', 'safari16.4', 'chrome103', 'firefox113'],
  mini = async (code, loader) => (await esbuild.transform(code, { loader, minify: true, target, legalComments: 'none', charset: 'utf8' })).code;
out['app.js'] = [
  'window.VITALIS_WEB=1;',
  lib('react/umd/react.production.min.js'),
  lib('react-dom/umd/react-dom.production.min.js'),
  lib('htm/dist/htm.umd.js'),
  await mini(scripts.join('\n;\n'), 'js'),
].join('\n;\n');
out['look.js'] = await mini(read('src/js/look.js'), 'js');
out['barcode.js'] = lib('@zxing/library/umd/index.min.js');

/* ---------- Stylesheet mit eigenen Schriften ---------- */
const face = (family, file, more) =>
  `@font-face{font-family:${family};src:url(${file}) format("woff2");font-weight:100 900;font-display:swap;${more}unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}`;
out['app.css'] = await mini(
  face('Archivo', 'archivo.woff2', 'font-stretch:62% 125%;') + face('Geist', 'geist.woff2', '') + read('src/css/app.css'),
  'css',
);

/* ---------- Seite ---------- */
const WHAT = 'Training, Ernährung und Erholung in einem Plan, der sich nach deinem Alltag und deinem Dienst richtet.',
  SITE = 'https://benshtl.github.io/vitalis/';
/* og: Vorschau, wenn der Link in einem Chat landet */
const head = `<meta name="description" content="${WHAT}">
<meta property="og:type" content="website">
<meta property="og:title" content="VITALIS">
<meta property="og:description" content="${WHAT} Mit eigenem Profil auf deinem Gerät, Daten aus Garmin und Strava lassen sich mitbringen.">
<meta property="og:url" content="${SITE}">
<meta property="og:image" content="${SITE}icon-512.png">
<meta property="og:locale" content="de_DE">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data: blob:; media-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="icon-180.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="VITALIS">
<link rel="stylesheet" href="app.css">`;
const html = [
  top
    .replace(START, '<script src="look.js"></script>')
    .replace(/<meta name="claude:search"[^>]*>\n/, '')
    .replace(/<link rel="preconnect"[^\n]*\n/, '')
    .replace(/<link rel="stylesheet" href="https:\/\/fonts[^\n]*\n/, '')
    .replace('<link rel="stylesheet" href="css/app.css">', head),
  body.replace(/<script[\s\S]*<\/script>/, '<script src="app.js"></script>'),
].join('</head>');
if (/https?:\/\/(fonts|cdn)|js\/(core|look)|claude:search/.test(html) || !html.includes('manifest.webmanifest'))
  throw new Error('src/index.html hat sich geändert, bitte build.mjs anpassen');
out['index.html'] = html;

/* ---------- Manifest, Schriften, Symbole, Lizenzen ---------- */
out['manifest.webmanifest'] = JSON.stringify(
  {
    id: './',
    name: 'VITALIS – Training, Ernährung, Erholung',
    short_name: 'VITALIS',
    description: WHAT,
    lang: 'de',
    start_url: './',
    scope: './',
    display: 'standalone',
    orientation: 'any',
    background_color: '#060707',
    theme_color: '#060707',
    categories: ['fitness', 'health', 'sports'],
    icons: [
      { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' },
      { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
    ],
  },
  null,
  2,
);
for (const f of ['archivo.woff2', 'geist.woff2', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'lizenzen.txt'])
  out[f] = fs.readFileSync(at('assets', f));

/* ---------- Offline-Betrieb: Die Kennung hängt am Inhalt, gleicher Inhalt ergibt dieselbe Fassung ---------- */
const offline = ['./', ...Object.keys(out).filter(f => !['index.html', 'icon-512.png', 'lizenzen.txt'].includes(f))],
  hash = crypto.createHash('sha256');
for (const f of Object.keys(out).sort()) hash.update(f).update(out[f]);
const id = hash.update(read('web/sw.js')).digest('hex').slice(0, 10);
out['sw.js'] = await mini(read('web/sw.js').replace('__VERSION__', id).replace('__FILES__', JSON.stringify(offline)), 'js');
out['.nojekyll'] = '';

fs.rmSync(at('docs'), { recursive: true, force: true });
fs.mkdirSync(at('docs'), { recursive: true });
for (const [f, c] of Object.entries(out)) fs.writeFileSync(at('docs', f), c);
const kb = f => Math.round(Buffer.byteLength(out[f]) / 1024) + ' KB';
console.log(`docs/ fertig, Fassung ${id}: app.js ${kb('app.js')}, app.css ${kb('app.css')}, barcode.js ${kb('barcode.js')}`);
