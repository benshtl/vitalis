/* Demo und Planung an vielen Tagen und Uhrzeiten: keine Ausnahmen, keine Konflikte, keine NaN */
const load = require('./load.cjs');
const RealDate = Date;
let bad = 0,
  n = 0,
  worst = 0;
const t0 = RealDate.now();
const V = load([
  'core.js',
  'engine-time.js',
  'foods.js',
  'recipes.js',
  'exercises.js',
  'engine-plan.js',
  'engine-body.js',
  'engine-ill.js',
  'demo.js',
]);
for (let k = 0; k < 420; k += 7 + (k % 3)) {
  const base = new RealDate(2026, 11, 23 + k, (k * 5) % 24, 17);
  V.now = () => new RealDate(base);
  const d = V.D.iso(base);
  let s;
  try {
    const a = RealDate.now();
    s = V.demo(d);
    worst = Math.max(worst, RealDate.now() - a);
    n++;
    const C = s.plan.sessions.filter(x => x.status === 'planned' && x.date > d && V.conflict(s, x)),
      J = JSON.stringify(s);
    if (C.length) {
      bad++;
      console.log(d, 'Konflikt', C.map(c => c.title + ' ' + c.date + ' ' + c.start + ' ' + V.conflict(s, c).text).join('; '));
    }
    if (/NaN|undefined/.test(J)) {
      bad++;
      console.log(d, 'NaN im Datenbestand');
    }
    if (V.readiness(s, d).score == null) {
      bad++;
      console.log(d, 'keine Readiness');
    }
    const T = V.targets(s, d);
    if (!(T.kcal > 1500 && T.kcal < 5500)) {
      bad++;
      console.log(d, 'Ziel', T.kcal);
    }
    if (!V.mealDay(s, d).length) {
      bad++;
      console.log(d, 'kein Essen');
    }
    const h = V.hints(s, base);
    if (h.some(x => /NaN|undefined/.test(x.text + x.why))) {
      bad++;
      console.log(d, 'Hinweis', JSON.stringify(h));
    }
    const wk = s.plan.sessions.filter(x => x.date >= V.D.mon(d) && x.date <= V.D.add(V.D.mon(d), 6));
    if (wk.length < 3) {
      bad++;
      console.log(d, 'nur', wk.length, 'Einheiten in der Woche');
    }
    const up = s.plan.sessions.filter(x => x.status === 'planned' && x.date >= d).length;
    if (up < 8) {
      bad++;
      console.log(d, 'nur', up, 'kommende');
    }
    V.context && 0;
  } catch (e) {
    bad++;
    console.log(d, base.getHours(), 'AUSNAHME', e.stack.split('\n').slice(0, 3).join(' | '));
  }
}
console.log(n, 'Tage geprüft,', bad, 'Auffälligkeiten, langsamster Aufbau', worst, 'ms, gesamt', RealDate.now() - t0, 'ms');
process.exit(bad ? 1 : 0);
