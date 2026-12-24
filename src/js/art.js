/* VITALIS – Rezeptbilder: eigenständige Draufsicht-Illustrationen, aus Gefäß, Grundlage und Zutaten zusammengesetzt.
   Beschreibung im Rezept: "Gefäß:Grundlage:Zutat,Zutat". Die Anordnung ist je Rezept fest (eigener Startwert). */
(() => {
const n1 = x => Math.round(x * 10) / 10, P = Math.PI;
const c = (x, y, r, f, a = '') => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="${f}" ${a}/>`;
const e = (x, y, rx, ry, f, rot = 0, a = '') => `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(rx)}" ry="${n1(ry)}" fill="${f}" ${rot ? `transform="rotate(${n1(rot)} ${n1(x)} ${n1(y)})"` : ''} ${a}/>`;
const r = (x, y, w, h, rx, f, rot = 0, a = '') => `<rect x="${n1(x - w / 2)}" y="${n1(y - h / 2)}" width="${n1(w)}" height="${n1(h)}" rx="${rx}" fill="${f}" ${rot ? `transform="rotate(${n1(rot)} ${n1(x)} ${n1(y)})"` : ''} ${a}/>`;
const p = (d, f, a = '') => `<path d="${d}" fill="${f}" ${a}/>`;
const s = (d, col, w, a = '') => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${a}/>`;
const at = (x, y, rot, k, inner) => `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${n1(rot)}) scale(${n1(k)})">${inner}</g>`;

/* Zutaten: gezeichnet um (0,0), etwa 12 Einheiten groß. n = Anzahl im Cluster, sp = Streuung */
const G = {
  beeren: [9, 9, () => c(0, 0, 3.4, '#3D4C86') + c(-0.9, -1, 1.1, '#6E7FBE')],
  himbeere: [6, 9, () => c(0, 0, 3.5, '#B92B4A') + [[-1.3, -1], [1.2, -1.2], [0, 1.4], [-1.6, 1], [1.7, 0.9]].map(q => c(q[0], q[1], 1.1, '#D85472')).join('')],
  erdbeere: [6, 14, () => p('M0 5C-5-0.500-4-5 0-3.600 4-5 5-0.500 0 5Z', '#D43D32') + p('M0 3C-2.600-0.200-2-2.600 0-1.800 2-2.600 2.600-0.200 0 3Z', '#F3A08E')],
  banane: [6, 11, () => c(0, 0, 5.3, '#F4E4A6') + c(0, 0, 3.9, '#F9EFC9') + [0, 120, 240].map(a => c(Math.cos(a * P / 180) * 1.5, Math.sin(a * P / 180) * 1.5, 0.55, '#A98C3E')).join('')],
  kiwi: [5, 11, () => c(0, 0, 6.2, '#7FAE3A') + c(0, 0, 5.4, '#9CC64F') + c(0, 0, 2, '#EEF0CF') + Array.from({ length: 10 }, (_, i) => e(Math.cos(i * P / 5) * 3.3, Math.sin(i * P / 5) * 3.3, 0.9, 0.42, '#2B2A20', i * 36)).join('')],
  apfel: [7, 13, () => p('M-6.500 0A6.500 6.500 0 0 1 6.500 0A9 9 0 0 0-6.500 0Z', '#F5EBC8') + s('M-6.500 0A6.500 6.500 0 0 1 6.500 0', '#C23B30', 1.3)],
  mango: [12, 12, (R) => r(0, 0, 5.4, 5, 1.2, R() > 0.5 ? '#F2A835' : '#F6BA4E') + r(-0.6, -1, 3, 1, 0.5, '#FBD587')],
  orange: [3, 10, () => c(0, 0, 6.6, '#E98A25') + c(0, 0, 5.5, '#F7B254') + [0, 60, 120].map(a => s(`M${n1(Math.cos(a * P / 180) * 5)} ${n1(Math.sin(a * P / 180) * 5)}L${n1(-Math.cos(a * P / 180) * 5)} ${n1(-Math.sin(a * P / 180) * 5)}`, '#FCDCA4', 0.7)).join('')],
  zitrone: [2, 8, () => c(0, 0, 6, '#EAC52C') + c(0, 0, 5, '#F7E27E') + [0, 60, 120].map(a => s(`M${n1(Math.cos(a * P / 180) * 4.5)} ${n1(Math.sin(a * P / 180) * 4.5)}L${n1(-Math.cos(a * P / 180) * 4.5)} ${n1(-Math.sin(a * P / 180) * 4.5)}`, '#FFF6CB', 0.7)).join('')],
  avocado: [5, 9, () => p('M-7 2.500C-5.500-3.500 3-5.500 7.500-1.500 3.500-1.800-2.500 0-7 2.500Z', '#5F7F33') + p('M-6 1.900C-4.600-2.500 2.600-4.200 6.400-1.300 2.800-1.300-2.200 0-6 1.900Z', '#C5D982')],
  ei: [3, 13, () => p('M-6.500 1C-8-3-3.500-7.500 1-6.500 5.500-7 8.500-3 7 1 8 5 3 7.500-1 6.500-4.500 7.500-7 4.500-6.500 1Z', '#FBF8F0') + c(0.3, 0, 3.3, '#F1A51E') + c(-0.6, -1, 1, '#F9CC6C')],
  tomate: [6, 11, () => c(0, 0, 4.9, '#C9352A') + c(0, 0, 3.8, '#E0584A') + [30, 150, 270].map(a => e(Math.cos(a * P / 180) * 1.9, Math.sin(a * P / 180) * 1.9, 1.1, 0.8, '#F5C9A0', a)).join('')],
  gurke: [6, 11, () => c(0, 0, 5.4, '#4F8038') + c(0, 0, 4.6, '#D6E6AE') + [0, 60, 120, 180, 240, 300].map(a => e(Math.cos(a * P / 180) * 1.9, Math.sin(a * P / 180) * 1.9, 0.7, 0.35, '#F4F7DE', a)).join('')],
  karotte: [7, 10, () => r(0, 0, 13, 3, 1.4, '#E87F2A') + r(-1, -0.7, 9, 0.7, 0.3, '#F5A860')],
  paprika: [7, 10, (R) => s('M-6 2C-3-3 3-3 6 2', R() > 0.4 ? '#D2382C' : '#EDB52E', 3.2)],
  brokkoli: [5, 11, () => r(0, 3.6, 2.8, 5, 1.2, '#9DBB64') + [[-3, 0], [3, 0], [0, -2.6], [-1.6, 0.8], [1.8, 0.7]].map(q => c(q[0], q[1], 2.8, '#4B7C35')).join('') + [[-3.4, -0.9], [2.6, -1], [-0.3, -3.5]].map(q => c(q[0], q[1], 1.1, '#73A553')).join('')],
  blatt: [8, 12, (R) => p('M0 7C-4.500 3-4-3.500 0-7.500 4-3.500 4.500 3 0 7Z', R() > 0.5 ? '#3F7135' : '#568A3F') + s('M0 6L0-5', '#8DB872', 0.6)],
  kresse: [16, 26, () => e(-1.1, 0, 1.6, 0.9, '#6FA047', 25) + e(1.2, -0.5, 1.6, 0.9, '#8DBB5C', -25)],
  pilz: [6, 11, () => p('M-5 0A5 4.600 0 0 1 5 0C5 1.500 2 1 1.700 1.800L1.400 5C1 6-1 6-1.400 5L-1.700 1.800C-2 1-5 1.500-5 0Z', '#E6D3B5') + s('M-3.800-0.200A3.900 3.400 0 0 1 3.800-0.200', '#A9855B', 1)],
  huhn: [6, 11, () => r(0, 0, 15, 5.4, 2.6, '#D7A062') + r(0, -0.8, 13, 2.6, 1.3, '#E8BE85') + [-4, 0, 4].map(x => s(`M${x - 1}-2.200L${x + 1} 2.200`, '#9C6431', 0.9)).join('')],
  rind: [8, 11, () => r(0, 0, 13, 4.8, 2.2, '#7A4028') + r(-0.5, -0.9, 9.500, 1.6, 0.8, '#A9643F')],
  thun: [9, 12, (R) => p('M-4-2L1-3.500 5-0.500 2 3-3.500 2.500Z', R() > 0.5 ? '#D9A58E' : '#C98B73')],
  lachs: [1, 0, () => at(0, 0, -18, 1.15, p('M-17 5C-17-6-4-9 9-8 17-7 20-1 18 4 15 9 2 10-8 9-14 9-17 8-17 5Z', '#EE8459') + [-10, -4, 2, 8].map(x => s(`M${x} 7C${x + 3} 2 ${x + 2}-3 ${x + 4}-6.500`, '#FAC2A2', 1.3)).join('') + e(-1, 0, 2, 1, '#6FA047', 20) + e(5, 2, 2, 1, '#8DBB5C', -30))],
  fisch: [1, 0, () => at(0, 0, -14, 1.15, p('M-16 4C-15-6-3-9 10-7 17-5 18 1 15 5 9 9-6 9-12 8-15 7-16 6-16 4Z', '#F2E3C4') + p('M-14 3C-12-4-2-6.500 9-5 4-2-6 0-14 3Z', '#D9AA62') + [-6, 1, 7].map(x => s(`M${x} 6L${x + 3}-1`, '#D8C296', 0.9)).join(''))],
  garnele: [6, 13, () => s('M4.500-3.500C-3-6.500-6 1.500-0.500 4.500', '#EE8E68', 4.2) + s('M3.500-3.200C-2-5-4 1-0.500 3.500', '#F8BEA0', 1.2) + p('M-0.500 4.500L3 7 3.500 4Z', '#D9633F')],
  tofu: [8, 11, () => r(0, 0, 7.6, 7, 1.2, '#C89650') + r(0, 0, 6, 5.400, 1, '#F0DFB9')],
  tempeh: [7, 11, () => r(0, 0, 12, 5, 1.4, '#A8713A') + [[-3.500, 0], [0, 0.8], [3, -0.6], [-1.500, -1.300]].map(q => c(q[0], q[1], 0.9, '#D9AF74')).join('')],
  feta: [10, 17, (R) => p(R() > 0.5 ? 'M-3-2L2.500-3 3.500 1.500-1.500 3Z' : 'M-2.500-1.500L1.500-2.500 3 2-2 2.500Z', '#FAF7EE') + p('M-1.500-1L1.500-1.600 1.800 0-1 0.600Z', '#E4DECB')],
  halloumi: [5, 11, () => r(0, 0, 14, 8, 1.8, '#F1DFA9') + [-4, 0, 4].map(x => s(`M${x}-3.200L${x} 3.200`, '#B7803B', 1.4)).join('')],
  kaese: [14, 16, () => s('M-2.500 0C-1-1.200 1 1 2.500 0', '#F6E3A1', 1)],
  kicher: [12, 11, () => c(0, 0, 3, '#D9B36C') + c(-0.7, -0.8, 1.1, '#EFD59C') + s('M0.800 2.200L1.600 1', '#A98341', 0.6)],
  bohne: [12, 12, () => e(0, 0, 3.8, 2.4, '#6B2620', 0) + e(-0.8, -0.8, 1.7, 0.7, '#A34B40')],
  bohnes: [9, 10, () => e(0, 0, 3.4, 2.2, '#2C2626', 0) + e(-0.8, -0.7, 1.5, 0.6, '#5D5150')],
  bohnew: [11, 12, () => e(0, 0, 3.7, 2.4, '#EADFC3', 0) + e(-0.8, -0.7, 1.7, 0.7, '#FBF5E5')],
  erbse: [16, 13, () => c(0, 0, 2.3, '#6E9F3C') + c(-0.6, -0.6, 0.8, '#A6CB74')],
  mais: [14, 12, () => r(0, 0, 3.2, 2.7, 1.1, '#F0C23B') + r(-0.4, -0.5, 1.4, 0.8, 0.4, '#FBE08B')],
  edamame: [30, 25, (R) => e(0, 0, 3.7, 2.5, R() > 0.5 ? '#86B34A' : '#9BC65F') + e(-0.8, -0.8, 1.6, 0.6, '#C4DF97')],
  suess: [10, 12, () => r(0, 0, 7.2, 6.6, 1.6, '#D9752A') + r(-0.7, -1, 4.6, 1.8, 0.8, '#F0A25C')],
  suesshalb: [2, 15, () => e(0, 0, 14, 7.6, '#9A4B2C') + e(0, -0.3, 12.400, 6.2, '#E8883A') + e(-2, -1.5, 7, 2.2, '#F4AD6B')],
  kartoffel: [7, 13, () => p('M-6.500 3.500C-6-3.500 2-6.500 6.500-1 5 2.500-1.500 5-6.500 3.500Z', '#C98F38') + p('M-5.200 2.700C-4.500-2 1.500-4.600 5.300-0.800 3.500 1.700-1.200 3.500-5.200 2.700Z', '#F0D087')],
  rote: [6, 11, () => c(0, 0, 5, '#7C1846') + c(0, 0, 3.4, '#9E2A5E') + c(0, 0, 1.6, '#BC4A7B')],
  aubergine: [5, 11, () => c(0, 0, 6, '#4A2A4E') + c(0, 0, 5, '#D9C39A') + [[-1.600, -1], [1.500, -0.600], [0, 1.700]].map(q => c(q[0], q[1], 0.7, '#A98B5C')).join('')],
  zwiebel: [5, 13, () => c(0, 0, 4.800, 'none', 'stroke="#9A4F86" stroke-width="1.300"') + c(0, 0, 2.800, 'none', 'stroke="#C48DB5" stroke-width="0.900"')],
  gnocchi: [16, 27, () => e(0, 0, 5.400, 3.800, '#E7C274') + [-2, 0, 2].map(x => s(`M${x}-2.200L${x} 2.200`, '#C79A45', 0.7)).join('') + e(-1, -1.500, 2.600, 0.8, '#F6E0A9')],
  granola: [18, 13, (R) => p('M-2-1.500L1-2.200 2.400 0.500-0.500 2Z', R() > 0.5 ? '#B47B3B' : '#D3A25E')],
  nuss: [8, 13, (R) => p('M-3 0C-2.500-3 2.500-3 3 0 2 2.500-2 2.500-3 0Z', R() > 0.5 ? '#9C6636' : '#B98249') + s('M-1.500 0L1.500 0', '#DDB480', 0.7)],
  kern: [12, 24, () => e(0, 0, 2.300, 1.200, '#5F7B36') + e(-0.4, -0.3, 1, 0.35, '#A5BC72')],
  samen: [18, 24, () => e(0, 0, 1.200, 0.700, '#6B4526')],
  sesam: [26, 26, (R) => e(0, 0, 1.100, 0.650, R() > 0.3 ? '#F4E7C5' : '#2B2622')],
  kokos: [16, 18, () => s('M-1.800 0L1.800 0.400', '#FFFDF6', 0.9)],
  bolo: [1, 0, () => p('M-17 2C-18-9-6-15 4-13 15-12 19-3 16 5 13 14 0 16-8 13-14 11-17 8-17 2Z', '#A8351F') + Array.from({ length: 14 }, (_, i) => c(Math.cos(i * 2.4) * (3 + i * 0.75), Math.sin(i * 2.4) * (2.500 + i * 0.7), 1.800, i % 3 ? '#C4512F' : '#7E2414')).join('')],
  nudel: [1, 0, () => Array.from({ length: 7 }, (_, i) => s(`M${-14 + i * 1.500} ${-9 + i * 3.200}C${-5} ${-14 + i * 4} 4 ${-2 + i * 2.400} 14 ${-9 + i * 3.100}`, '#F7EFD9', 1.500)).join('')],
  rice: [1, 0, (R) => e(0, 0, 14, 11, '#F5F1E6') + Array.from({ length: 34 }, () => { const a = R() * 6.3, q = Math.sqrt(R()) * 12; return e(Math.cos(a) * q, Math.sin(a) * q * 0.8, 1.500, 0.550, '#DFD7C3', R() * 180); }).join('')],
};
const FULL = new Set(['kresse', 'samen', 'sesam', 'kern', 'kokos', 'feta', 'kaese', 'edamame', 'gnocchi']); // über die ganze Fläche streuen
const FILL = { cream: '#F3EDE1', cream2: '#F6F2E8', oat: '#DDC79B', red: '#B93A25', tomato: '#B93A25', curry: '#DB9A35', chili: '#7C2A1B', lentil: '#8A6A43', rice: '#F3EFE4', quinoa: '#DFC998', pasta: '#E5C36C', salad: '#4F7F38', broth: '#C98C45', mash: '#F0DC9C', risotto: '#EFE2BE', zoodle: '#7FA94B', egg: '#F1C550', scramble: '#EBCB6A', none: null, chia: '#D9D3C6' };
const TONE = [['#263033', '#1A2123'], ['#2A2E24', '#1D2119'], ['#332A25', '#231C19'], ['#25293A', '#191C28'], ['#2C2A2F', '#1E1D21']];

const texture = (kind, R, cx, cy, rad) => {
  let o = ''; const pt = () => { const a = R() * 2 * P, q = Math.sqrt(R()) * rad * 0.94; return [cx + Math.cos(a) * q, cy + Math.sin(a) * q]; };
  const many = (k, f) => { for (let i = 0; i < k; i++) { const [x, y] = pt(); o += f(x, y); } };
  if (kind === 'rice') many(90, (x, y) => e(x, y, 1.700, 0.600, R() > 0.5 ? '#DDD5C1' : '#FFFDF7', R() * 180));
  if (kind === 'quinoa' || kind === 'lentil') many(110, (x, y) => c(x, y, 1.100, kind === 'quinoa' ? (R() > 0.5 ? '#F1E2BC' : '#C8AC72') : (R() > 0.5 ? '#6B4E2D' : '#A9885A')));
  if (kind === 'oat') many(60, (x, y) => e(x, y, 2, 1.300, R() > 0.5 ? '#C9AE7B' : '#EEDDB6', R() * 180));
  if (kind === 'chia') many(110, (x, y) => c(x, y, 0.750, R() > 0.3 ? '#4B4742' : '#8B857B'));
  if (kind === 'salad') many(34, (x, y) => at(x, y, R() * 360, 0.95, p('M0 7C-4.500 3-4-3.500 0-7.500 4-3.500 4.500 3 0 7Z', ['#5F9344', '#3F7135', '#7DAE55'][Math.floor(R() * 3)]) + s('M0 5L0-5', '#A6CB85', 0.500)));
  if (kind === 'pasta' || kind === 'zoodle') { const cs = kind === 'pasta' ? ['#F3DA92', '#D3AD52', '#EBCB7A'] : ['#A8CB72', '#5F8A34', '#8DB658']; for (let i = 0; i < 34; i++) { const [x, y] = pt(), a = R() * P, l = 10 + R() * 9; o += s(`M${n1(x - Math.cos(a) * l)} ${n1(y - Math.sin(a) * l)}C${n1(x - 6)} ${n1(y + 9 * (R() - 0.5))} ${n1(x + 6)} ${n1(y + 12 * (R() - 0.5))} ${n1(x + Math.cos(a) * l)} ${n1(y + Math.sin(a) * l)}`, cs[i % 3], 1.700); } }
  if (kind === 'tomato' || kind === 'chili' || kind === 'curry' || kind === 'broth') many(16, (x, y) => e(x, y, 3 + R() * 4, 1.500 + R() * 2, '#FFFFFF', R() * 180, 'opacity=".09"'));
  if (kind === 'risotto' || kind === 'mash') many(60, (x, y) => e(x, y, 2, 0.900, kind === 'mash' ? '#E2C97C' : '#FFFAEA', R() * 180));
  if (kind === 'scramble') many(26, (x, y) => p(`M${n1(x - 4)} ${n1(y)}C${n1(x - 3)} ${n1(y - 5)} ${n1(x + 4)} ${n1(y - 4)} ${n1(x + 4.500)} ${n1(y)} ${n1(x + 3)} ${n1(y + 4)} ${n1(x - 3)} ${n1(y + 4)} ${n1(x - 4)} ${n1(y)}Z`, R() > 0.5 ? '#F6DE94' : '#DDB548'));
  if (kind === 'egg') many(12, (x, y) => e(x, y, 4, 2, '#D9A233', R() * 180, 'opacity=".5"'));
  return o;
};
const cluster = (name, R, x, y, spread = 1, scale = 1) => {
  const g = G[name]; if (!g) return ''; let o = ''; const [n, sp, f] = g, pts = [];
  for (let i = 0; i < n; i++) {
    let best = null, bd = -1;
    for (let t = 0; t < 7; t++) { const a = R() * 2 * P, q = Math.sqrt(R()) * sp * spread, v = [x + Math.cos(a) * q, y + Math.sin(a) * q], d = pts.length ? Math.min(...pts.map(w => Math.hypot(w[0] - v[0], w[1] - v[1]))) : 99; if (d > bd) { bd = d; best = v; } }
    pts.push(best); o += at(best[0], best[1], n === 1 ? 0 : R() * 360, scale, f(R));
  }
  return o;
};
const drizzle = (R, cx, cy, rad, col, w = 1.7) => { // weiche Schlangenlinie, leicht schräg
  const n = 6, st = rad * 1.5 / n; let d = '', x = cx - rad * 0.75, y = cy + (R() - 0.5) * 4;
  for (let i = 0; i <= n; i++) { const t = -0.75 + 1.5 * i / n, h = Math.sqrt(Math.max(0, 1 - t * t)) * rad * (0.42 + R() * 0.16), nx = cx + rad * t, ny = cy + (i % 2 ? h : -h); d += i ? `C${n1(x + st * 0.75)} ${n1(y)} ${n1(nx - st * 0.75)} ${n1(ny)} ${n1(nx)} ${n1(ny)}` : `M${n1(nx)} ${n1(ny)}`; x = nx; y = ny; }
  return `<g transform="rotate(-14 ${n1(cx)} ${n1(cy)})">` + s(d, col, w, 'opacity=".92"') + '</g>';
};
const DRZ = { drizzleh: '#D99A2B', drizzlet: '#EADBB9', drizzley: '#FBF7EC', drizzlen: '#A87645' };

/** Rezeptbild als SVG-Inhalt im Raster 160 × 120 */
V.recipeArt = rec => {
  const [ves, base, top = ''] = (rec.art || 'bowl:cream:kresse').split(':'), tops = top.split(',').filter(Boolean), R = V.rng(V.hash(rec.id + 'v')), tone = TONE[V.hash(rec.id) % TONE.length];
  const gid = 'ra' + rec.id.replace(/\W/g, '');
  let o = `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="${tone[0]}"/><stop offset="1" stop-color="${tone[1]}"/></linearGradient></defs><rect width="160" height="120" fill="url(#${gid})"/>`;
  const X = 80, Y = 60, clip = (rad, inner) => `<clipPath id="${gid}c"><circle cx="${X}" cy="${Y}" r="${rad}"/></clipPath><g clip-path="url(#${gid}c)">${inner}</g>`, spread = tops.filter(t => !DRZ[t] && !FULL.has(t)), scat = tops.filter(t => FULL.has(t)), drz = tops.filter(t => DRZ[t]);
  const place = (rad, sc) => {
    let q = ''; const off = R() * 360;
    if (spread.length === 1 && G[spread[0]][0] === 1) q += at(X, Y, 0, sc, G[spread[0]][2](R));
    else spread.forEach((t, i) => { const single = G[t][0] === 1, k = spread.length, a = (off + i * 360 / k) * P / 180, d = k === 1 ? 0 : rad * (single ? 0.42 : 0.5); q += single ? at(X + Math.cos(a) * d, Y + Math.sin(a) * d, 0, sc, G[t][2](R)) : cluster(t, R, X + Math.cos(a) * d, Y + Math.sin(a) * d, (k === 1 ? 2 : k === 2 ? 1.45 : 1.1) * sc, sc); });
    for (const t of drz) q += drizzle(R, X, Y, rad * 0.9, DRZ[t]);
    for (const t of scat) q += cluster(t, R, X, Y, rad / 30, sc);
    return q;
  };
  if (ves === 'bowl' || ves === 'plate') {
    const big = ves === 'plate' ? 53 : 49, inn = ves === 'plate' ? 41 : 43, dark = V.hash(rec.id + 'c') % 3 === 0, rim = dark ? '#3B4346' : '#E9E5DA', rim2 = dark ? '#2C3336' : '#D2CDBF', well = dark ? '#4A5356' : '#F7F4EC';
    o += c(X + 4, Y + 6, big, '#000', 'opacity=".28"') + c(X, Y, big, rim) + c(X, Y, big - 2.500, rim2) + c(X, Y, inn, FILL[base] || well);
    o += clip(inn, texture(base, R, X, Y, inn - 1) + place(inn - 4, 1.24)) + c(X, Y, inn - 0.8, 'none', 'stroke="#000" stroke-opacity=".16" stroke-width="2.4"') + s(`M${X - big * 0.72} ${Y - big * 0.58}A${big - 1.200} ${big - 1.200} 0 0 1 ${X - big * 0.1} ${Y - big * 0.965}`, '#fff', 1.500, 'opacity=".5"');
  } else if (ves === 'pan') {
    o += r(X + 58, Y - 34, 46, 9, 4.500, '#15181A', -32) + r(X + 60, Y - 35.500, 40, 2, 1, '#3A4144', -32) + c(X + 3, Y + 6, 50, '#000', 'opacity=".3"') + c(X, Y, 50, '#3A4144') + c(X, Y, 48, '#1C2022') + c(X, Y, 44, FILL[base] || '#2A2F31');
    o += clip(44, texture(base, R, X, Y, 43) + place(39, 1.2)) + s(`M${X - 36} ${Y - 31}A48 48 0 0 1 ${X - 6} ${Y - 47.500}`, '#fff', 1.400, 'opacity=".28"');
  } else if (ves === 'board') {
    o += r(X + 3, Y + 6, 128, 82, 12, '#000', 0, 'opacity=".28"') + r(X, Y, 128, 82, 12, '#A9794A') + r(X, Y, 122, 76, 9, '#BD8C5A') + [-24, -9, 7, 23].map(y => s(`M${X - 56} ${Y + y}C${X - 20} ${Y + y - 3} ${X + 18} ${Y + y + 3} ${X + 56} ${Y + y - 1}`, '#A2724350', 1)).join('') + c(X + 53, Y - 28, 3.500, '#7D5632');
    if (base === 'bread' || base === 'toast') {
      for (const q of [[-25, -2, -8], [25, 2, 6]]) { let k = p('M-19-15C-24-23 24-23 19-15 21-6 19 6 19 17 19 21-19 21-19 17-19 6-21-6-19-15Z', base === 'toast' ? '#A8672F' : '#6E4526') + p('M-16-13C-19-19 19-19 16-13 17-5 16 6 16 15 16 18-16 18-16 15-16 6-17-5-16-13Z', base === 'toast' ? '#DDB077' : '#B98A56');
        const SP = { avocado: '#A9C35C', banane: '#A87645' }[tops[0]]; if (SP) k += p('M-13-11C-15-15 15-15 13-11 14-4 13 5 13 12 12 15-12 15-13 12-13 5-14-4-13-11Z', SP);
        tops.forEach((t, i) => { if (t === 'avocado') return; if (DRZ[t]) k += drizzle(R, 0, 1, 14, DRZ[t], 1.300); else if (t === 'ei') k += [[-5, -4], [5, 6]].map(v => at(v[0], v[1], R() * 40, 1.050, G.ei[2](R))).join(''); else if (t === 'banane') k += [[-6, -6], [6, -5], [-6, 5], [6, 7], [0, 0]].map(v => at(v[0], v[1], R() * 90, 0.95, G.banane[2](R))).join(''); else k += cluster(t, R, 0, 2, t === 'kresse' ? 0.45 : 0.8, 0.9); void i; });
        o += at(X + q[0], Y + q[1], q[2], 1.02, k); }
    } else if (base === 'wrap') {
      for (const q of [[-22, -8, 24], [20, 10, 24]]) o += at(X + q[0], Y + q[1], q[2], 1, r(2, 3, 52, 23, 10, '#000', 0, 'opacity=".2"') + r(0, 0, 52, 23, 10, '#E3C48D') + [-14, -4, 8].map(x => e(x, -4, 3.500, 1.600, '#BF9153', 20)).join('') + e(23, 0, 6.500, 11, '#F2E2BB') + e(23, 0, 5, 9, '#6E9A3B') + c(23, -4, 2.300, '#E87F2A') + c(24.500, 1.500, 2.200, '#D2382C') + c(22, 5, 2.100, '#D6E6AE') + e(21, 0, 1.600, 3, '#D9B98A'));
    } else if (base === 'hummus') {
      o += c(X + 2, Y + 4, 24, '#000', 'opacity=".2"') + c(X, Y + 1, 24, '#E9E5DA') + c(X, Y + 1, 20, '#E4CB97') + s(`M${X - 10} ${Y + 1}C${X - 8} ${Y - 11} ${X + 11} ${Y - 9} ${X + 10} ${Y + 2} ${X + 8} ${Y + 11} ${X - 5} ${Y + 10} ${X - 4} ${Y + 2} ${X - 2} ${Y - 4} ${X + 5} ${Y - 2} ${X + 3} ${Y + 2}`, '#CDAE70', 2) + c(X + 1, Y + 1, 2.400, '#C98B2B') + cluster('kresse', R, X, Y, 0.450, 0.8);
      for (let i = 0; i < 9; i++) { o += r(X - 49 + i * 1.500 + (i % 2) * 3, Y - 22 + i * 5.500, 25, 4.400, 1.800, ['#E87F2A', '#F19A4C', '#DE7420'][i % 3], -6 + R() * 12); o += r(X + 47 - i * 1.200 + (i % 2) * 3, Y - 22 + i * 5.500, 25, 4.400, 1.800, i % 3 ? '#C6DD9A' : '#D2382C', -6 + R() * 12); }
    } else if (base === 'ball') {
      for (const q of [[-36, -14], [-12, -18], [13, -13], [37, -17], [-25, 10], [0, 9], [26, 13]]) o += c(X + q[0] + 2, Y + q[1] + 3, 11, '#000', 'opacity=".22"') + c(X + q[0], Y + q[1], 11, '#5E3B22') + c(X + q[0] - 3, Y + q[1] - 3.500, 5, '#7F5434') + Array.from({ length: 11 }, () => { const a = R() * 6.28, d = Math.sqrt(R()) * 9; return s(`M${n1(X + q[0] + Math.cos(a) * d)} ${n1(Y + q[1] + Math.sin(a) * d)}l${n1(R() * 3 - 1.500)} ${n1(R() * 2 - 1)}`, '#FBF4E4', 1); }).join('');
    } else if (base === 'waffle') {
      for (const q of [[-37, -9], [-1, 10], [35, -8]]) { o += c(X + q[0] + 2, Y + q[1] + 3, 19, '#000', 'opacity=".2"') + c(X + q[0], Y + q[1], 19, '#EADFC6') + Array.from({ length: 26 }, () => { const a = R() * 6.28, d = Math.sqrt(R()) * 17; return e(X + q[0] + Math.cos(a) * d, Y + q[1] + Math.sin(a) * d, 2.200, 1.500, '#F8F1DF', R() * 180); }).join('') + c(X + q[0], Y + q[1], 13.500, '#FCFAF3') + p(`M${X + q[0] - 9} ${Y + q[1]}c1-8 8-10 13-6 6 4 5 11-1 13-6 2-13-1-12-7Z`, '#B92B4A') + cluster('erdbeere', R, X + q[0], Y + q[1], 0.35, 0.65); }
    }
  } else if (ves === 'stack') {
    o += c(X + 4, Y + 7, 52, '#000', 'opacity=".28"') + c(X, Y, 52, '#E9E5DA') + c(X, Y, 49.500, '#D2CDBF') + c(X, Y, 42, '#F7F4EC');
    for (const q of [[-9, 7, 27], [8, 4, 27], [0, -3, 28]]) o += c(X + q[0] + 1.500, Y + q[1] + 2.500, q[2], '#000', 'opacity=".16"') + c(X + q[0], Y + q[1], q[2], '#EBC98A') + c(X + q[0], Y + q[1], q[2] - 2.500, '#C98B45') + e(X + q[0] - 6, Y + q[1] - 7, 10, 6, '#DBA563', -20);
    o += drizzle(R, X, Y - 3, 25, '#B26A1C', 3) + tops.filter(t => !DRZ[t]).map(t => cluster(t, R, X + 1, Y - 4, 1.300, 1.100)).join('');
  } else if (ves === 'glass' || ves === 'jar') {
    const col = { choc: ['#7A5238', '#93684A'], green: ['#6E9A3B', '#8DB95A'], oat: ['#DDC79B', '#EEDDB6'], chia: ['#D9D3C6', '#ECE7DC'] }[base] || ['#D9D3C6', '#ECE7DC'];
    const jar = ves === 'jar', w = jar ? 25 : 20, tY = jar ? 24 : 14;
    o += e(X + 6, 107, 36, 6, '#000', 0, 'opacity=".3"');
    for (const dx of jar ? [-31, 31] : [-24, 24]) {
      const x = X + dx, id = gid + (dx < 0 ? 'a' : 'b');
      o += `<defs><clipPath id="${id}">` + (jar ? `<rect x="${x - w}" y="${tY + 6}" width="${w * 2}" height="${102 - tY - 6}" rx="9"/>` : `<path d="M${x - w} ${tY}L${x + w} ${tY}L${x + w - 5} 104L${x - w + 5} 104Z"/>`) + `</clipPath></defs>`;
      if (!jar) o += s(`M${x + 6} ${tY + 14}L${x + 13} 2`, dx < 0 ? '#C6F62C' : '#E9E5DA', 3);
      o += `<g clip-path="url(#${id})"><rect x="${x - w}" y="${tY + 10}" width="${w * 2}" height="100" fill="${col[0]}"/>` + (jar ? texture(base === 'chia' ? 'chia' : 'oat', R, x, 78, 30) : Array.from({ length: 14 }, () => c(x + (R() - 0.500) * w * 2, tY + 14 + R() * 80, 0.8 + R() * 1.500, col[1])).join('')) + e(x, tY + 11, w, 4, col[1]);
      if (jar && tops.includes('mango')) o += `<rect x="${x - w}" y="${tY + 8}" width="${w * 2}" height="24" fill="#F2A835"/>` + cluster('mango', R, x, tY + 18, 1.500, 0.95) + cluster('kokos', R, x, tY + 17, 1, 1);
      if (jar && tops.includes('apfel')) o += `<rect x="${x - w}" y="${tY + 8}" width="${w * 2}" height="17" fill="#EFE2BC"/>` + cluster('apfel', R, x, tY + 17, 1.300, 0.85) + cluster('nuss', R, x, tY + 15, 1.200, 0.9);
      o += '</g>';
      o += jar ? `<rect x="${x - w}" y="${tY + 6}" width="${w * 2}" height="${96 - tY}" rx="9" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="1.600"/>` + r(x, tY + 4, w * 2 - 5, 5, 2.500, '#fff', 0, 'opacity=".3"') + r(x - w + 5, 66, 2.400, 44, 1.200, '#fff', 0, 'opacity=".32"') : s(`M${x - w} ${tY}L${x - w + 5} 104L${x + w - 5} 104L${x + w} ${tY}`, '#fff', 1.500, 'opacity=".42"') + s(`M${x - w + 5} ${tY + 16}L${x - w + 8} 92`, '#fff', 2, 'opacity=".3"');
      if (!jar) o += at(x - 7, tY + 9, 0, 1.050, G[tops[0]][2](R));
    }
  }
  return o;
};
const cache = new Map();
/** Fertiges Bild als data-URI, je Rezept nur einmal erzeugt */
V.recipeImg = rec => { const k = rec.id + (rec.art || ''); if (!cache.has(k)) cache.set(k, 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120" width="640" height="480">${V.recipeArt(rec)}</svg>`)); return cache.get(k); };
/** Neutrales Bild für eigene Rezepte aus den tatsächlichen Zutaten */
V.artFor = ing => {
  const M = { beeren: 'beeren', blaubeeren: 'beeren', himbeeren: 'himbeere', erdbeeren: 'erdbeere', banane: 'banane', kiwi: 'kiwi', apfel: 'apfel', mango: 'mango', orange: 'orange', zitrone: 'zitrone', avocado: 'avocado', ei: 'ei', tomate: 'tomate', gurke: 'gurke', karotte: 'karotte', paprika: 'paprika', brokkoli: 'brokkoli', spinat: 'blatt', rucola: 'blatt', salat: 'blatt', feldsalat: 'blatt', kohl: 'blatt', champignon: 'pilz', haehnchen: 'huhn', pute: 'huhn', rind: 'rind', rinderhack: 'rind', lachs: 'lachs', kabeljau: 'fisch', thunfisch: 'thun', garnelen: 'garnele', tofu: 'tofu', raeuchertofu: 'tofu', tempeh: 'tempeh', feta: 'feta', halloumi: 'halloumi', kicher: 'kicher', kidney: 'bohne', schwarzb: 'bohnes', weissb: 'bohnew', erbsen: 'erbse', mais: 'mais', suesskart: 'suess', kartoffel: 'kartoffel', rote: 'rote', aubergine: 'aubergine', zwiebel: 'zwiebel', granola: 'granola', walnuss: 'nuss', mandeln: 'nuss', cashew: 'nuss', erdnuss: 'nuss', kuerbisk: 'kern' };
  const B = [['reis', 'rice'], ['risotto', 'risotto'], ['quinoa', 'quinoa'], ['bulgur', 'quinoa'], ['couscous', 'quinoa'], ['nudeln', 'pasta'], ['pasta', 'pasta'], ['hafer', 'oat'], ['linsenr', 'curry'], ['linsenb', 'lentil'], ['tomdose', 'tomato'], ['quark', 'cream'], ['skyr', 'cream'], ['joghurt', 'cream'], ['huettenk', 'cream'], ['salat', 'salad']];
  const ids = ing.map(i => i.id), b = B.find(x => ids.includes(x[0]));
  return `bowl:${b ? b[1] : 'none'}:${[...new Set(ids.map(i => M[i]).filter(Boolean))].slice(0, 4).concat('kresse').join(',')}`;
};
})();
