/* Baut js/dishes.js aus gerichte.txt (Alltagsnamen, Portionen) und den Nährwerten des Bundeslebensmittelschlüssels (BLS) 4.0.
   node dishes.mjs                      nutzt bls-auszug.tsv
   node dishes.mjs --bls datei.json     liest die verwendeten Werte neu aus einer vollständigen BLS-Umwandlung (Waistline-Format) und schreibt den Auszug
   node dishes.mjs --pruef werte.json   vergleicht den Auszug mit einer zweiten, unabhängigen Umwandlung ([[Code, kcal, P, K, F, Ba], …]) */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = path.dirname(fileURLToPath(import.meta.url)),
  arg = n => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : null),
  AUS = path.join(dir, 'bls-auszug.tsv'),
  ZIEL = arg('--ziel') || path.join(dir, fs.existsSync(path.join(dir, '../src/js')) ? '../src/js/dishes.js' : '../site/js/dishes.js');
const rows = fs
  .readFileSync(path.join(dir, 'gerichte.txt'), 'utf8')
  .split('\n')
  .map((l, i) => ({ l: l.trim(), i: i + 1 }))
  .filter(x => x.l && !x.l.startsWith('#'))
  .map(({ l, i }) => {
    const [code, name, al, st = '', n = '', por = '', unit = '', ml = '', teil = ''] = l.split('|').map(x => x.trim());
    const mix = code.split('+').map(x => x.split('*')).map(([c, g]) => ({ c, g: g ? +g : 100 }));
    return { i, mix, single: !code.includes('*'), name, al: al.split(';').map(x => x.trim()).filter(Boolean), st: +st || 0, n: +n || 0, por: por.split('/').filter(Boolean).map(Number), unit, ml: ml === 'ml', teil: +teil || 0 };
  });
/* Eigene Richtwerte (kein BLS-Eintrag vorhanden): Molkenprotein wie in site/js/foods.js */
const EIGEN = { '@WHEY': { name: 'Proteinpulver (Molke), VITALIS-Richtwert', v: [390, 78, 7, 6, 1, 0] } };
const codes = [...new Set(rows.flatMap(r => r.mix.map(m => m.c)))].filter(c => !EIGEN[c]).sort();

let bls = {};
if (arg('--bls')) {
  const L = JSON.parse(fs.readFileSync(arg('--bls'), 'utf8')).foodList,
    by = Object.fromEntries(L.map(f => [f.uniqueId, f]));
  const out = ['# Auszug aus: Max Rubner-Institut (2025): Bundeslebensmittelschlüssel (BLS), Version 4.0. Karlsruhe. DOI 10.25826/Data20251217-134202-0', '# Lizenz: CC BY 4.0, https://creativecommons.org/licenses/by/4.0/ – je 100 g essbarer Anteil, unveränderte Werte', 'Code\tName\tkcal\tEiweiß\tKohlenhydrate\tFett\tBallaststoffe\tAlkohol'];
  for (const c of codes) {
    const f = by[c];
    if (!f) throw new Error('BLS-Code fehlt: ' + c);
    const n = f.nutrition;
    out.push([c, f.name, n.calories || 0, n.proteins || 0, n.carbohydrates || 0, n.fat || 0, n.fiber || 0, n.alcohol || 0].join('\t'));
  }
  fs.writeFileSync(AUS, out.join('\n') + '\n');
}
for (const l of fs.readFileSync(AUS, 'utf8').split('\n')) {
  const a = l.split('\t');
  if (a.length === 8 && a[0] !== 'Code') bls[a[0]] = { name: a[1], v: a.slice(2).map(Number) };
}
Object.assign(bls, EIGEN);
const fehlt = codes.filter(c => !bls[c]);
if (fehlt.length) throw new Error('Nicht im Auszug, bitte mit --bls neu lesen: ' + fehlt.join(' '));
if (arg('--pruef')) {
  const P = Object.fromEntries(JSON.parse(fs.readFileSync(arg('--pruef'), 'utf8')).map(r => [r[0], r.slice(1)]));
  let bad = 0;
  for (const c of codes) {
    const a = bls[c].v, b = P[c];
    if (!b) { console.log('nicht in der Vergleichstabelle:', c); bad++; continue; }
    b.forEach((x, i) => { if (Math.abs(a[i] - x) > Math.max(0.12, Math.abs(x) * 0.006)) { bad++; console.log('Abweichung', c, bls[c].name, ['kcal', 'P', 'K', 'F', 'Ba'][i], a[i], x); } });
  }
  console.log(`Vergleich mit der zweiten Umwandlung: ${codes.length} Codes, ${bad} Abweichungen`);
}

/* ---------- Mischungen, Plausibilität, doppelte Namen ---------- */
const r1 = x => Math.round(x * 10) / 10,
  fold = s => s.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(),
  seen = new Map();
let warn = 0;
const out = rows.map(r => {
  const G = r.mix.reduce((s, m) => s + m.g, 0),
    v = [0, 1, 2, 3, 4, 5].map(i => r.mix.reduce((s, m) => s + (bls[m.c].v[i] * m.g) / G, 0)),
    e = 4 * v[1] + 4 * v[2] + 9 * v[3] + 2 * v[4] + 7 * v[5];
  if (Math.abs(e - v[0]) > Math.max(9, v[0] * 0.1)) { warn++; console.log(`Zeile ${r.i} ${r.name}: ${Math.round(v[0])} kcal, aus den Nährstoffen ${Math.round(e)}`); }
  if (!r.st && !r.por.length) throw new Error(`Zeile ${r.i} ${r.name}: weder Stückgewicht noch Portion`);
  if (r.por.length === 2 || r.por.length > 3) throw new Error(`Zeile ${r.i} ${r.name}: Portion mit einem oder drei Werten`);
  if (!r.single && r.por.length === 1 && Math.abs(G - r.por[0]) > r.por[0] * 0.12 && G !== 100) console.log(`Zeile ${r.i} ${r.name}: Mischung ${G} g, Portion ${r.por[0]} g`);
  for (const a of r.al) { const k = fold(a.replace(/^[!~]/, '')); if (seen.has(k)) { warn++; console.log(`doppelter Name „${a}“: Zeile ${seen.get(k)} und ${r.i}`); } else seen.set(k, r.i); }
  return [r.name, r.al.join(';'), Math.round(v[0]), r1(v[1]), r1(v[2]), r1(v[3]), r1(v[4]), r1(v[5]) || '', r.st || '', r.n || '', r.por.join('/'), r.unit, r.ml ? 1 : '', r.teil || ''].join('|').replace(/\|+$/, '');
});
fs.writeFileSync(
  ZIEL,
  `/* VITALIS – Speisen für „Mahlzeit beschreiben“. Erzeugt mit tools/dishes.mjs, nicht von Hand ändern.
   Nährwerte: Max Rubner-Institut (2025): Bundeslebensmittelschlüssel (BLS), Version 4.0. Karlsruhe. DOI 10.25826/Data20251217-134202-0,
   Lizenz CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Geändert: Auswahl, Alltagsnamen, gerundet, einzelne Gerichte aus BLS-Zutaten gemischt,
   Proteinpulver mit eigenem Richtwert.
   Gewichte je Stück und Portion sind übliche Größen und Annahmen von VITALIS, sie stammen nicht aus dem BLS.
   Zeile: Name | Namen im Alltag | kcal, Eiweiß, Kohlenhydrate, Fett, Ballaststoffe, Alkohol je 100 g | g je Stück | übliche Anzahl | Portion g/ml, auch klein/normal/groß | Stückname | 1 = ml | g für „ein Stück“ von etwas Ganzem */
V.DISHES = \`
${out.join('\n').replace(/[\\`$]/g, m => '\\' + m)}
\`.trim();
`,
);
console.log(`${rows.length} Speisen, ${seen.size} Namen, ${codes.length} BLS-Codes, ${warn} Hinweise, ${Math.round(fs.statSync(ZIEL).size / 1024)} KB`);
