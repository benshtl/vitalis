/* Prüft die Schätzung aus einem Satz ohne KI: Mengen, Einheiten, Tippfehler, ohne/statt, unbekannte Wörter, eigene Rezepte */
const V = require('./load.cjs')(['core.js', 'foods.js', 'recipes.js', 'dishes.js', 'engine-food.js']);
let bad = 0, n = 0, n0 = 0;
const no = m => { bad++; console.log('FEHLER ' + m); };
const sum = r => V.nSum(r.parts.map(p => p.n));
/* Satz | kcal von | bis | Zahl der Bestandteile | gemeldete Wörter */
const T = `2 Gänsekeulen mit 3 Grünen Klößen und Bratensauce|1250|1500|3|
2 gaensekeulen mit 3 gruenen kloessen und bratensosse|1250|1500|3|
2 Gansekeulen mit 3 Klosen und Sose|1150|1500|3|
zwei gänsekeulen, 3 klöße, rotkohl, soße|1250|1600|4|
Gänse Keule mit Klößen|550|800|2|
Schnitzel mit Pommes und ein großes Bier|850|1150|3|
Wiener Schnitzel mit Kartoffelsalat|650|950|2|
Döner und eine Cola 0,5 l|750|1000|2|
Döner ohne Zwiebeln und Pommes|900|1200|2|
Dönerteller|700|1200|1|
Pizza Salami, dazu 2 Radler und Tiramisu|1500|2000|3|
eine halbe Pizza Margherita|380|600|1|
2 Stück Pizza|350|600|1|
Ein Stück Kuchen und eine Tasse Kaffee mit Milch|280|480|2|
1 Stück Käsekuchen|300|500|1|
3 Kugeln Eis mit Sahne|300|520|2|
Raclette bei der Familie mit 2 Glas Wein|1000|1500|2|
Käsefondue|700|1300|1|
ein Paar Wiener mit Brötchen und Senf|380|560|3|
2 Brötchen mit Butter und Marmelade, 1 gekochtes Ei, Orangensaft|600|800|5|
Rührei aus 3 Eiern mit 2 Scheiben Brot|480|680|2|
Heute Mittag beim Italiener: Spaghetti Carbonara und ein kleiner Salat|650|950|2|
Spaghetti Bolognese|500|850|1|
Lasagne|450|850|1|
Schweinebraten ohne Soße mit 2 Klößen und Sauerkraut|600|850|3|
Hirschgulasch mit Spätzle|600|950|2|
Steak 250 g mit Kräuterbutter und Folienkartoffel|600|950|3|
200 g Lachs mit Reis und Brokkoli|650|950|3|
Kassler mit Grünkohl und Kartoffeln|450|800|3|
Kohlroulade mit Kartoffeln|350|700|2|
2x Currywurst mit Pommes|1400|2200|1|
Sauerbraten mit 2 Knödeln und Blaukraut|600|950|3|
Big Mac, große Pommes, Cola Zero|900|1200|3|
Cheeseburger und 6 Chicken Nuggets|450|800|2|
Bratwurst im Brötchen und Glühwein|550|800|2|
3 Plätzchen, 1 Scheibe Stollen und 2 Lebkuchen|550|900|3|
ein Helles|180|260|1|
helles Brot mit Käse|300|520|2|
Müsli mit Joghurt|250|480|1|
gestern Abend Burger mit Süßkartoffelpommes|850|1300|2|
Gyros mit Pommes und Tzatziki|700|1050|3|
Eine Maß und ein halbes Hähnchen|950|1350|2|
1/2 Hähnchen mit Pommes|900|1300|2|
Bauernfrühstück|450|900|1|
Kartoffelpuffer mit Apfelmus|400|900|2|
Linsensuppe mit Wiener|450|800|2|
Soljanka mit Brot|300|650|2|
Königsberger Klopse mit Kartoffeln|500|900|2|
Rindergulasch mit 3 Klößen|600|1000|2|
Fischstäbchen mit Kartoffelpüree und Spinat|500|900|3|
Forelle Müllerin mit Salzkartoffeln|450|850|2|
Backfisch mit Remoulade und Kartoffelsalat|650|1150|3|
Matjes mit Pellkartoffeln|400|850|2|
Sushi 8 Stück|250|600|1|
Frühlingsrollen, gebratene Nudeln mit Ente|900|1500|3|
Chicken Tikka Masala mit Naan|700|1400|2|
Pad Thai|450|900|1|
Falafel im Fladenbrot|500|950|1|
Kaiserschmarrn mit Apfelmus|550|1100|2|
2 Waffeln mit Sahne und Kirschen|550|1100|3|
3 Pfannkuchen mit Zucker|550|1100|2|
Popcorn und Cola im Kino|250|700|2|
Tüte Chips|700|1300|1|
1 Tafel Schokolade|480|600|1|
2 Riegel Schokolade|150|260|1|
Handvoll Nüsse|140|230|1|
Bier|180|230|1|
3 Bier und 2 Schnaps|600|850|2|
2 Gläser Sekt|140|260|1|
Aperol Spritz|100|260|1|
eine Flasche Wein|480|600|1|
Milchkaffee und Croissant|250|480|2|
1,5 Liter Cola|580|680|1|
Apfel und Banane|130|220|2|
ein paar Pommes|120|260|1|
Handvoll Erdnüsse und 2 Bier|500|700|2|
Entenbrust mit Orangensoße und Kroketten|700|1100|3|
Rehrücken mit Spätzle und Preiselbeeren|500|1050|3|
Karpfen blau mit Meerrettich und Kartoffeln|350|800|3|
Würstchen mit Kartoffelsalat|480|800|2|
2 Rouladen, 2 Klöße, Rotkraut und viel Soße|850|1200|4|
Teller Kürbissuppe mit einer Scheibe Brot|250|500|2|
belegtes Brötchen mit Ei|250|480|2|
2 Leberwurstbrote|380|620|1|
Strammer Max|400|800|1|
Senfeier mit Kartoffeln|400|800|2|
Quark mit Kartoffeln und Leinöl|400|800|3|
Eisbein mit Sauerkraut und Erbspüree|650|1500|3|
Grillteller mit Pommes|900|1700|2|
Bockwurst mit Brötchen|380|560|2|
Haxe mit Knödel und Kraut|800|1700|3|
Leberkäse mit Spiegelei und Bratkartoffeln|700|1200|3|
Gemüsepfanne mit Reis|300|650|2|
Proteinshake und Banane|180|400|2|
Reis 200g Hähnchenbrust 250g Brokkoli 150g|650|780|3|
200 g Reis 250 g Hähnchenbrust|540|640|2|
Raclette mit Kartoffeln, Käse und Schinken|850|1100|1|
Raclette, dazu 2 Bier und 200 g Kartoffeln|1400|1600|3|
5 Pfännchen Raclette und 2 Glas Weißwein|1000|1300|2|
Fondue mit Fleisch, Baguette und Soßen|800|1150|1|
Steak medium 300g, Ofenkartoffel mit Sour Cream|750|1000|3|
Burger King Whopper und Zwiebelringe|850|1100|2|
Big Mac Menü mit Cola|950|1150|3|
Big Mac Menü mit Pommes und Wasser|800|1000|3|
Ein paar Chips|100|220|1|
Eis 3 Kugeln mit Sahne im Hörnchen|350|520|2|
Pizza mit Pilzen und Zwiebeln|900|1150|3|
nen Döner und ne Cola|720|900|2|
Kebab mit allem und scharf|550|800|1|
Grillen: 2 Bratwürste, 1 Steak und 2 Bier|1200|1500|3|
Proteinshake mit Milch nach dem Training|200|300|1|
250ml Milch und 40g Haferflocken|230|280|2|
Haferflocken mit Milch und Banane|400|600|2|
2 Scheiben Vollkornbrot mit Frischkäse und Lachs|380|560|3|
Brötchen mit Hack und Zwiebeln|280|480|3|
Sächsischer Sauerbraten mit Klößen, dazu Rotkraut|600|900|3|
Neinerlaa|650|1000|1|
Frühstück im Hotel: 2 Brötchen, Rührei, Speck, Käse, Wurst, Kaffee und O-Saft|850|1250|7|
Weihnachtsessen bei Oma: 2 Rouladen, 2 Klöße, Rotkraut, viel Soße, ein Glas Rotwein und Eis|1150|1600|6|
Nudeln mit Quittenpampelmusenmus|250|400|1|Quittenpampelmusenmus
Mist|0|0|0|Mist
Heute war viel los auf Arbeit|0|0|0|
danke|0|0|0|`.split('\n');
for (const l of T) {
  const [t, a, b, k, m] = l.split('|'), r = V.guess(t), s = sum(r);
  n++;
  if (s.kcal < +a || s.kcal > +b) no(`${t}: ${Math.round(s.kcal)} kcal, erwartet ${a} bis ${b}: ${r.parts.map(p => `${p.name} ${p.g} g ${p.n.kcal}`).join(', ')}`);
  if (r.parts.length !== +k) no(`${t}: ${r.parts.length} statt ${k} Bestandteile: ${r.parts.map(p => p.name).join(', ')}`);
  if (m !== undefined && m !== r.miss.join(', ')) no(`${t}: gemeldet „${r.miss.join(', ')}“, erwartet „${m}“`);
}
/* Mengen genau */
const Q = `Steak ca. 250 g|250
2 Steaks à 250 g|500
2 Cola 0,5l|1000
2 Bier à 0,5 l|1000
2 Klöße 240 g|240
2 x 150 g Lachs|300
150 g Reis|150
1.200 ml Wasser|1200
½ l Cola|500
0,75 l Wein|750
1 kg Kartoffeln|1000
Klöße (3 Stück)|360
1 ½ Pizza Margherita|600
2-3 Klöße|300
anderthalb Pizza Margherita|600
2 kleine Klöße|180
2 Tassen Kaffee|400
ein kleines Bier|300
Maß Bier|1000
Milch 3,5 %|200
300 ml Milch 1,5%|300
um 19 Uhr Pizza Margherita|400
12:30 Uhr 150 g Reis|150
1) Kartoffelsuppe|400
5-Minuten-Terrine|300
zwei Drittel Pizza Margherita|270
die Hälfte von einer Pizza Margherita|200
Pizza Margherita, nur die Hälfte gegessen|200
Gulasch für 12,50 €|300
3 Gänge: Gulasch|300
6er Chicken Nuggets|110
2 halbe Liter Bier|1000`.split('\n');
for (const l of Q) { const [t, g] = l.split('|'), r = V.guess(t); n++; if (r.parts.length !== 1 || Math.abs(r.parts[0].g - g) > 0.5) no(`${t}: ${r.parts.map(p => p.name + ' ' + p.g).join(', ')}, erwartet ${g}`); }
/* Jeder Name der Liste findet seine eigene Zeile oder eine mit gleichem Namen */
const rows = V.DISHES.trim().split('\n').map(l => l.split('|'));
let own = 0, names = 0;
for (const r of rows) for (const raw of r[1].split(';')) {
  if (raw[0] === '~') continue;
  names++;
  const a = raw.replace(/^!/, ''), g = V.guess(a);
  if (g.parts.length === 1 && g.rows[0] === r[0] && !g.miss.length) own++;
  else no(`Name „${a}“ (${r[0]}): ${g.parts.map(p => p.name + (p.like ? ' wie ' + p.like : '')).join(', ')}${g.miss.length ? ' gemeldet ' + g.miss.join(', ') : ''}`);
}
/* Alltagswörter dürfen nichts eintragen */
const W = 'Freunde Tisch Stunde Arbeit Dienst Schicht Kollege Fest Feuer Garten Grill Ofen Kino Hunger Durst Bauch Magen Abendrunde Spaziergang Rechnung Trinkgeld Kellner Platz Regen Sonne Hund Katze Baby Auto Bahn Zug Straße Markt Laden Kasse Geld Termin Woche Monat Montag Dienstag Mittwoch Donnerstag Freitag Samstag Sonntag Januar Dezember Silvester Ostern Training Laufen Radfahren Schwimmen Krafttraining Kilometer Minuten Pulsuhr Wecker Bett Schlaf Müdigkeit Laune Stress Ruhe Musik Film Serie Fernseher Handy Telefon Computer Brief Paket Einkauf Kühlschrank Küche Herd Topf Messer Gabel Serviette Rucksack Jacke Schuhe Hose Hemd Koffer Reise Flug Seite Teller Tasse Schüssel Löffel Portion Kleinigkeit Buffet Feier außer feine harte scharf mild zart saftig leicht fettig knusprig würzig Strand Berg Wald See Fluss Dorf Stadt Kirche Schule Verein Team Trainer Spiel Tor Punkt Sieg Pokal'.split(' ');
for (const w of W) { const r = V.guess(w); n++; if (r.parts.length) no(`„${w}“ wurde als ${r.parts.map(p => p.name).join(', ')} eingetragen`); }
/* Tag und Mahlzeit im Text */
for (const [t, slot, day] of [['gestern Abend Burger', 'd', -1], ['zum Frühstück 2 Brötchen', 'b', null], ['alles außer Nachtisch', null, null], ['Mittagessen: Schnitzel', 'l', null], ['Vorgestern Mittag Pizza', 'l', -2], ['heute früh Müsli', 'b', null], ['Schnitzel mit Pommes', null, null], ['Kaffee und Kuchen am Nachmittag', 's', null], ['Mitternachtssnack', null, null]]) { const h = V.mealHint(t); n++; if (h.slot !== slot || h.day !== day) no(`${t}: ${JSON.stringify(h)}`); }
/* Eigene Rezepte und Lebensmittel zuerst */
{
  const st = { lib: { foods: [{ id: 'f1', name: 'Omas Linsentopf', kcal: 100, p: 6, c: 12, f: 3, fi: 4, por: 400 }], recipes: [], sets: [], fav: [] } };
  const r = V.guess('2 Portionen Omas Linsentopf', st); n++;
  if (r.parts.length !== 1 || r.parts[0].name !== 'Omas Linsentopf' || r.parts[0].g !== 800 || r.parts[0].n.kcal !== 800) no('eigenes Lebensmittel: ' + JSON.stringify(r.parts));
  const x = V.RECIPES[0], y = V.guess(x.name, st); n++;
  if (y.parts.length !== 1 || Math.abs(y.parts[0].n.kcal - x.n.kcal) > x.n.kcal * 0.03) no(`Rezept ${x.name}: ${JSON.stringify(y.parts)} statt ${x.n.kcal}`);
}
/* Summe, Anpassung und Umrechnung */
{
  const r = V.guess('2 Gänsekeulen'), i = { parts: r.parts }, s = V.estSum(i), b = V.estSum({ ...i, fx: 1.3 }), p = V.partTo(r.parts[0], { q: 1 }); n += 3;
  if (Math.abs(b.kcal / s.kcal - 1.3) > 0.02) no('Anpassung der Portion');
  if (p.g !== 210 || Math.abs(p.n.kcal * 2 - r.parts[0].n.kcal) > 1) no('Umrechnung auf 1 Stück: ' + JSON.stringify(p));
  if (V.qty(0.5, 'Stück') !== '½ Stück' || V.qty(2, 'Scheibe') !== '2 Scheiben' || V.qty(2, '') !== '2 ×') no('Mengenangabe');
}
/* Antworten der KI: nur Stimmiges kommt durch, nichts bricht ab */
{
  const T = x => ({ essen: true, teile: [{ name: 'Reis', g: 200, kcal: 230, p: 5, c: 50, f: 1, ...x }] }), R = V.estRead;
  for (const [n, j, f] of [
    ['gut', T({ anzahl: 1, einheit: 'Portion' }), r => r.parts.length === 1 && r.parts[0].q === 1 && r.parts[0].n.kcal === 230],
    ['Zahlen als Text', T({ g: '200', kcal: '230', p: '5,0', c: '50' }), r => r.parts[0].g === 200 && r.parts[0].n.c === 50],
    ['Einheit Gramm ist keine Stückzahl', T({ anzahl: 200, einheit: 'g' }), r => r.parts[0].q === undefined],
    ['Energie falsch', T({ kcal: 2300 }), r => r.parts[0].n.kcal === 229],
    ['Alkohol zählt', { essen: true, teile: [{ name: 'Bier', g: 500, kcal: 190, p: 2, c: 11, f: 0, alk: 20, getraenk: true }] }, r => r.parts[0].ml === 1 && r.parts[0].n.kcal === 190],
    ['kein Essen', { essen: false, unbekannt: ['Stein'] }, r => r.none && r.miss[0] === 'Stein'], ['leere Liste', { essen: true, teile: [] }, r => r.none],
    ['ohne Liste', { essen: true }, r => r === null], ['Text', 'Reis', r => r === null], ['nichts', null, r => r === null], ['Liste', [1], r => r === null], ['Gewicht 0', T({ g: 0 }), r => r === null], ['Gewicht fehlt', T({ g: null }), r => r === null], ['zu schwer', T({ g: 9000 }), r => r === null], ['Nährstoffe über Gewicht', T({ c: 300 }), r => r === null], ['nur Energie', T({ p: 0, c: 0, f: 0 }), r => r === null], ['ohne Namen', T({ name: '' }), r => r === null],
  ]) { n0++; let r; try { r = R(j); } catch (e) { no(`Antwort „${n}“: ${e.message}`); continue; } if (!f(r)) no(`Antwort „${n}“: ${JSON.stringify(r)}`); }
  let z = 7; const rnd = () => (z = (z * 16807) % 2147483647) / 2147483647, any = d => { const k = Math.floor(rnd() * (d > 2 ? 6 : 9)); return [null, 'x', '', rnd() * 1e4, -rnd() * 50, true, NaN][k] ?? (k === 7 ? Array.from({ length: Math.floor(rnd() * 4) }, () => any(d + 1)) : k === 8 ? Object.fromEntries(['name', 'g', 'kcal', 'p', 'c', 'f', 'fi', 'alk', 'anzahl', 'einheit', 'teile', 'unbekannt', 'annahme', 'essen'].filter(() => rnd() > 0.4).map(x => [x, any(d + 1)])) : null); };
  for (let i = 0; i < 20000; i++) { const j = { essen: true, teile: any(0), unbekannt: any(1), annahme: any(1), name: any(1) }; try { const r = R(j); if (r && r.parts) for (const p of r.parts) if (!(p.g >= 1 && p.g <= 4000) || !Number.isFinite(p.n.kcal) || p.n.kcal > p.g * 9.6 || p.n.kcal < 0) no('ungültiger Bestandteil ' + JSON.stringify(p)); } catch (e) { no('Zufallsantwort: ' + e.message + ' ' + JSON.stringify(j).slice(0, 200)); break; } }
}
/* Unsinn und lange Texte brechen nichts */
for (const t of ['', '   ', '...', '123', '½', '1/0 Pizza', '(', 'x x x', '2 x', 'mit und mit', 'ohne', '🍕🍕', 'a'.repeat(5000), 'Pizza '.repeat(400), '0 Klöße', '-3 Klöße', '99999999 Klöße', null, undefined, 42]) { n++; try { const r = V.guess(t); V.mealHint(t); if (r.parts.length) V.mealTitle(t, r.parts); if (r.parts.some(p => !(p.g > 0) || !Number.isFinite(p.n.kcal))) no('ungültige Werte bei ' + String(t).slice(0, 30)); } catch (e) { no(`${String(t).slice(0, 30)}: ${e.message}`); } }
console.log(`${n} Sätze und Mengen, ${n0} KI-Antworten, ${own} von ${names} Namen finden ihre Zeile, ${bad} Fehler`);
process.exit(bad ? 1 : 0);
