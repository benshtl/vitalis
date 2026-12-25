/* VITALIS – versteht einen Satz wie „2 Gänsekeulen mit 3 grünen Klößen und Bratensoße“ und schätzt Mengen und Nährwerte, ohne KI.
   Speisen und Portionsgrößen stehen in dishes.js, dazu kommen eigene Lebensmittel und Rezepte. Was nicht erkannt wird, wird gemeldet und nicht geraten. */
(() => {
  /* ---------- Wörter vergleichbar machen: Umlaute, ß, Soße/Sauce, Mehrzahl ---------- */
  const fold = w =>
    w
      .toLowerCase()
      .replace(/ß/g, 'ss')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/ae/g, 'a')
      .replace(/oe/g, 'o')
      .replace(/ue/g, 'u')
      .replace(/(sosse|sose|sauce|sausse)[ns]?$/, 'sosse');
  /** Stämme eines Listenworts: Klöße – Kloß, Nudeln – Nudel, Nuggets – Nugget. „Kuchen“ und „Hähnchen“ bleiben, wie sie sind */
  const KA = w => {
    const o = [w];
    if (/(chen|eis|ais)$/.test(w)) return o;
    if (w.length > 4 && /[en]$/.test(w)) o.push(w.slice(0, -1));
    if (w.length > 5 && w.endsWith('en')) o.push(w.slice(0, -2));
    if (w.length > 4 && /[dgklnprt]s$/.test(w)) o.push(w.slice(0, -1));
    return o;
  };
  /** Formen eines Worts im Text: Mehrzahl und Beugung, bei Beiwörtern auch grüner, grünes, grünem */
  const KT = (w, adj) => {
    const o = [w];
    for (const e of adj ? ['en', 'er', 'es', 'em', 'e', 'n', 's'] : ['en', 'e', 'n', 's'])
      if (w.endsWith(e) && w.length - e.length >= 3) o.push(w.slice(0, -e.length));
    return o;
  };
  const words = s => (s.match(/[A-Za-zÀ-ÖØ-öø-ÿŒœ]+|\d+/g) || []).map(fold);

  /* ---------- Liste der Speisen ---------- */
  const row = l => {
    const a = l.split('|'),
      por = (a[10] || '').split('/').filter(Boolean).map(Number);
    return {
      name: a[0],
      al: a[1].split(';'),
      v: a.slice(2, 8).map(x => +x || 0),
      st: +a[8] || 0,
      n: +a[9] || 0,
      por: por.length === 1 ? [por[0] * 0.7, por[0], por[0] * 1.35] : por,
      u: a[11] || '',
      ml: a[12] === '1',
      teil: +a[13] || 0,
    };
  };
  const add = (ix, r, raw) => {
    const solo = raw[0] === '!',
      tail = raw[0] === '~',
      toks = words(raw).map(KA);
    if (!toks.length) return;
    const e = { r, toks, solo, len: raw.length, al: raw.replace(/^!/, '') };
    if (toks.length === 1 && !solo) ix.one.push({ r, w: toks[0][0], al: raw.replace(/^~/, '') });
    if (tail) return;
    for (const k of toks[0]) (ix.by[k] = ix.by[k] || []).push(e);
  };
  let base = null;
  const mine = new WeakMap();
  /** Verzeichnis aus der festen Liste, eigenen Lebensmitteln und Rezepten */
  const index = st => {
    if (!base) {
      base = { by: Object.create(null), one: [], name: Object.create(null) };
      for (const l of V.DISHES.split('\n')) {
        const r = row(l);
        base.name[r.name] = r;
        for (const a of r.al) add(base, r, a);
      }
    }
    if (!st || !st.lib) return [base];
    if (!mine.has(st.lib)) {
      const ix = { by: Object.create(null), one: [], own: true };
      for (const f of st.lib.foods || []) {
        const p = f.por || 100;
        add(
          ix,
          { name: f.name, v: [f.kcal, f.p, f.c, f.f, f.fi, 0].map(x => x || 0), st: 0, n: 0, por: [p * 0.7, p, p * 1.35], u: '', ref: f.id },
          f.name,
        );
      }
      for (const r of V.allRecipes ? V.allRecipes(st) : []) {
        const g = r.weight || 100,
          k = 100 / g;
        add(
          ix,
          {
            name: r.name,
            v: [r.n.kcal * k, r.n.p * k, r.n.c * k, r.n.f * k, (r.n.fi || 0) * k, 0],
            st: 0,
            n: 0,
            por: [g * 0.7, g, g * 1.35],
            u: '',
            ref: r.id,
          },
          r.name,
        );
      }
      ix.one = [];
      mine.set(st.lib, ix);
    }
    return [mine.get(st.lib), base];
  };

  /* ---------- Zahlen, Einheiten, Größen ---------- */
  const PART = { Drittel: 1 / 3, Viertel: 0.25, Achtel: 0.125 };
  const NUM = {
    ein: 1,
    eins: 1,
    zwei: 2,
    zwo: 2,
    beide: 2,
    drei: 3,
    vier: 4,
    funf: 5,
    sechs: 6,
    sieben: 7,
    acht: 8,
    neun: 9,
    zehn: 10,
    elf: 11,
    zwolf: 12,
    zwanzig: 20,
    dutzend: 12,
  };
  Object.assign(NUM, { anderthalb: 1.5, eineinhalb: 1.5, zweieinhalb: 2.5, dreieinhalb: 3.5, dreiviertel: 0.75, halfte: 0.5 });
  const FRAC = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 0.33, '⅔': 0.67 },
    G = {
      g: 1,
      gr: 1,
      gramm: 1,
      kg: 1000,
      kilo: 1000,
      kilogramm: 1000,
      pfund: 500,
      ml: 1,
      milliliter: 1,
      cl: 10,
      dl: 100,
      l: 1000,
      lt: 1000,
      liter: 1000,
    };
  const UNIT = {
    stuck: 'Stück',
    stucke: 'Stück',
    stucken: 'Stück',
    stk: 'Stück',
    scheibe: 'Scheibe',
    scheiben: 'Scheibe',
    scheibchen: 'Scheibe',
    kugel: 'Kugel',
    kugeln: 'Kugel',
    portion: 'Portion',
    portionen: 'Portion',
    teller: 'Teller',
    tellern: 'Teller',
    schussel: 'Schüssel',
    schusseln: 'Schüssel',
    schale: 'Schale',
    schalen: 'Schale',
    schalchen: 'Schale',
    glas: 'Glas',
    glaser: 'Glas',
    glasern: 'Glas',
    glaschen: 'Glas',
    becher: 'Becher',
    bechern: 'Becher',
    tasse: 'Tasse',
    tassen: 'Tasse',
    pott: 'Tasse',
    dose: 'Dose',
    dosen: 'Dose',
    buchse: 'Dose',
    flasche: 'Flasche',
    flaschen: 'Flasche',
    flaschchen: 'Flasche',
    krug: 'Krug',
    kruge: 'Krug',
    mass: 'Maß',
    handvoll: 'Handvoll',
    hand: 'Handvoll',
    hande: 'Handvoll',
    kelle: 'Kelle',
    kellen: 'Kelle',
    loffel: 'EL',
    essloffel: 'EL',
    el: 'EL',
    teeloffel: 'TL',
    tl: 'TL',
    riegel: 'Riegel',
    tafel: 'Tafel',
    tafeln: 'Tafel',
    reihe: 'Riegel',
    rippe: 'Riegel',
    packung: 'Packung',
    packungen: 'Packung',
    packchen: 'Packung',
    tute: 'Packung',
    tuten: 'Packung',
    beutel: 'Packung',
    ecke: 'Ecke',
    ecken: 'Ecke',
    drittel: 'Drittel',
    viertel: 'Viertel',
    achtel: 'Achtel',
    kannchen: 'Kännchen',
    pfannchen: 'Pfännchen',
    stange: 'Stange',
    stangen: 'Stange',
    bissen: 'Bissen',
    happen: 'Bissen',
  };
  const SIZE = [
    [/^(klein|mini|winzig)(e|er|es|en|em|st\w*)?$|^(kinderportion|kinderteller|seniorenteller|probierportion)$/, 0],
    [/^(normal|mittel|mittelgross)(e|er|es|en|em)?$/, 1],
    [/^(gross|xl|uppig|kraftig|dick)(e|er|es|en|em)?$/, 2],
    [/^(riesig|riesen|xxl|gigantisch)(e|er|es|en|em)?$/, 3],
  ];
  const MUCH = {
    viel: 1.5,
    viele: 1.5,
    reichlich: 1.5,
    ordentlich: 1.4,
    extra: 1.3,
    jede: 1.5,
    wenig: 0.5,
    etwas: 0.5,
    bisschen: 0.5,
    bissel: 0.5,
    bisserl: 0.5,
    klecks: 0.5,
    schuss: 0.3,
    hauch: 0.3,
    einige: 1.3,
  };
  const NEG = /^(ohne|kein|keine|keinen|keinerlei|statt|anstatt|ausser)$/,
    STOP = new Set(
      `ich wir hab habe haben hatte hatten gab gabs gibt es gegessen getrunken gehabt ass assen esse trank genommen bestellt gegonnt verputzt verspeist probiert war waren bin sind ist
       heute gestern vorgestern fruh morgen morgens vormittag vormittags mittag mittags nachmittag nachmittags abend abends nacht nachts spat zum zur zu fruhstuck mittagessen abendessen abendbrot vesper kaffeetrinken snack zwischendurch
       nachtisch nachspeise dessert vorspeise vorweg hauptgang hauptspeise hauptgericht beilage beilagen danach davor dann dazu spater noch auch einmal nochmal wieder und mit im in beim bei am an auf aus vom von fur um uhr
       der die das den dem des er sie so all alla alle' al con di los danke bis ca circa etwa ungefahr rund plus sowie als oder nur aber sondern je pro alle allem alles jeweils insgesamt zusammen uns mir mich mein meine meiner meinem unser unsere
       restaurant gasthaus gasthof gaststatte wirtshaus kantine mensa familie verwandte oma opa eltern mutti mama mutter vater papa schwiegereltern schwester bruder freunde freunden freundin freund kollegen italiener italienisch grieche griechen chinese chinesen asiate inder turke imbiss weihnachtsmarkt weihnachten weihnachtsfeier feier party geburtstag buffet bufett
       grill ofen backofen topf pfanne airfryer fritteuse mikrowelle tisch arbeit dienst schicht fruhschicht spatschicht nachtschicht pause buro wache kino stadion urlaub hotel hochzeit brunch weihnachtsessen festessen grillabend abendkarte speisekarte
       hinterher zuerst anschliessend ausserdem unterwegs daheim hause zuhause draussen selbst selber fertig dick duenn dunn
       grillen gegrillt training sport workout gym fitnessstudio wettkampf lauf rennen heiligabend silvester neujahr ostern pfingsten advent adventskaffee scharf mild wurzig salzig knusprig zart saftig cremig suss sauer allem
       medium blutig rosa englisch durchgebraten durch original hausfrauenart
       lecker leckere leckerem leckeren leckerer sehr ganz frisch frische frischer frischem frischen warm warme warmer warmem warmen kalt kalte kalter kaltem kalten hausgemacht hausgemachte hausgemachten hausgemachter selbstgemacht selbstgemachte selbstgemachten selbstgemachter klassisch natur pur drauf drin dran dabei art nach style
       gebraten gebratene gebratener gebratenes gebratenen gebratenem gekocht gekochte gekochter gekochtes gekochten gegrillt gegrillte gegrillter gegrilltes gegrillten gebacken gebackene gebackener gebackenes gebackenen frittiert frittierte frittierten gedunstet gedunstete gedunstetes gedunsteten geschmort geschmorte geschmorten gerauchert geraucherte uberbacken uberbackene uberbackenen paniert panierte panierten gefullt gefullte gefullten belegt belegte belegten
       voll volle voller geteilt teilen zweit dritt allein satt menu tagesgericht gericht essen getrank mahlzeit kleinigkeit nahrwerte kalorien bitte eintragen paar stk`
        .split(/\s+/)
        .filter(Boolean),
    );
  const LINK =
    /^(und|mit|dazu|danach|dann|plus|sowie|oder|auf|in|im|zum|zur|aus|von|vom|fur|bei|beim|nach|davor|als|ohne|kein|keine|keinen|statt|anstatt|ausser)$/;
  /* Was in diesen Gerichten schon enthalten ist, zählt ohne eigene Menge nicht noch einmal */
  const HAS = [
    [
      /^Raclette/,
      /^(Kartoffeln|Käse|Raclettekäse|Weichkäse|Mozzarella|Kochschinken|Rohschinken|Salami|Speck|Aufschnitt|Gemüse|Paprika|Pilze|Mais|Zwiebeln|Tomate|Gewürzgurke|Gurke|Ananas|Baguette|Weißbrot|Hackfleisch|Hähnchen|Schweinesteak|Rind|Garnelen)/,
    ],
    [
      /^Fleischfondue/,
      /^(Schweinesteak|Rind|Hähnchen|Baguette|Kräuterbaguette|Weißbrot|Brot|Bratensoße|Grillsoße|Remoulade|Aioli|Tzatziki|Ketchup|Mayonnaise|Kartoffeln|Gemüse)/,
    ],
    [/^Käsefondue/, /^(Brot|Baguette|Weißbrot|Käse|Kartoffeln|Gewürzgurke)/],
    [
      /auflauf|gratin|^Lasagne|^Cannelloni/i,
      /^(Käse|Mozzarella|Kochschinken|Speck|Hackfleisch|Tomate|Spinat|Brokkoli|Gemüse|Pilze|Zwiebeln|Rahmsoße|Tomatensoße|Bolognese|Schlagsahne)/,
    ],
    [/^Eis$|^Eisbecher/, /^(Croissant|Waffel|Eis am Stiel)/],
  ];
  /* Belag: auf der Pizza liegt weniger davon als auf dem Teller */
  const TOPPING =
    /^(Käse|Mozzarella|Feta|Weichkäse|Kochschinken|Rohschinken|Salami|Speck|Thunfisch|Pilze|Zwiebeln|Paprika|Oliven|Tomate|Spinat|Ananas|Mais|Garnelen|Brokkoli|Hackfleisch|Hähnchenfleisch|Gemüse|Ei,|Räucherlachs)/;
  const BASE = new Set([
      'Brötchen',
      'Vollkornbrötchen',
      'Laugengebäck',
      'Brot',
      'Vollkornbrot',
      'Toast',
      'Weißbrot',
      'Knäckebrot',
      'Reiswaffel',
      'Croissant',
      'Eierkuchen',
      'Waffel',
    ]),
    TOP = new Set([
      'Butter',
      'Margarine',
      'Käse',
      'Weichkäse',
      'Frischkäse',
      'Aufschnitt',
      'Salami',
      'Kochschinken',
      'Rohschinken',
      'Leberwurst',
      'Mett',
      'Marmelade',
      'Honig',
      'Nuss-Nougat-Creme',
      'Erdnussbutter',
      'Räucherlachs',
    ]),
    ON = { 'Lachs, gebraten': 'Räucherlachs', 'Hackfleisch, gebraten': 'Mett' },
    HOT = /^(Kaffee|Tee|Espresso|Cappuccino)/,
    INTO = { Milch: 40, Haferdrink: 40, Schlagsahne: 20, Zucker: 5 };

  /* ---------- Text zerlegen ---------- */
  const RX = /(\d{1,3}\.\d{3}(?!\d)|\d+(?:[.,]\d+)?)|([½¼¾⅓⅔])|([A-Za-zÀ-ÖØ-öø-ÿŒœ]+)|(\S)/g;
  const NOAMT = /^(minuten?|min|uhr|stunden?|euro|prozent|grad|km|personen|leute|mann|kcal|kalorien|gange?)$/;
  /* Ketten und Läden sind keine Speisen („Burger King Whopper“) */
  const SHOP = /\b(burger king|mc ?donald'?s?|mä?cces|mcces|kfc|nordsee|ikea|starbucks|subway|vapiano|edeka|rewe|lidl|aldi|netto|kaufland)\b/gi;
  const tokens = text => {
    const T = [];
    for (const m of text.replace(SHOP, ' ').replace(/\n+/g, ' ; ').matchAll(RX)) {
      if (m[1]) T.push({ t: 'n', v: /^\d{1,3}\.\d{3}$/.test(m[1]) ? +m[1].replace('.', '') : +m[1].replace(',', '.'), w: m[1] });
      else if (m[2]) T.push({ t: 'n', v: FRAC[m[2]], w: m[2], fr: true });
      else if (m[3]) T.push({ t: 'w', w: m[3], f: fold(m[3]) });
      else T.push({ t: 'p', w: m[4] });
    }
    /* 1/2, 1 ½, 2–3 und 2 bis 3. „1/2 Hähnchen“ wie „halbes Hähnchen“ */
    const O = [],
      half = { t: 'w', w: 'halbes', f: 'halbes' };
    for (let i = 0; i < T.length; i++) {
      const a = T[i],
        b = T[i + 1],
        c = T[i + 2],
        l = O[O.length - 1];
      /* Uhrzeit, Preis, Prozent, Aufzählung und „5-Minuten-…“ sind keine Mengen */
      if (a.t === 'n' && b && ((b.w === ':' && c && c.t === 'n') || /^[%€$°]$/.test(b.w) || (b.w === ')' && !(l && l.w === '(')))) {
        i += b.w === ':' ? 2 : 1;
        if (b.w === ')') O.push({ t: 'p', w: ',' });
      } else if (a.t === 'n' && b && NOAMT.test(b.w === '-' && c ? c.f || '' : b.f || '')) i += b.w === '-' ? 2 : 1;
      else if (a.t === 'n' && b && c && c.t === 'n' && b.w === '/' && c.v) {
        const v = a.v / c.v;
        if (l && l.t === 'n' && v < 1) l.v += v;
        else O.push(v === 0.5 ? half : { t: 'n', v, w: '' });
        i += 2;
      } else if (a.t === 'n' && a.fr && l && l.t === 'n') l.v += a.v;
      else if (a.t === 'n' && a.fr && a.v === 0.5) O.push(half);
      else if (a.t === 'n' && b && c && c.t === 'n' && (b.w === '-' || b.w === '–' || b.f === 'bis') && c.v > a.v) {
        O.push({ t: 'n', v: (a.v + c.v) / 2, w: '' });
        i += 2;
      } else if (a.t === 'p' && a.w === '.' && l && l.t === 'w' && l.w.length <= 3) continue;
      else if (a.t === 'p' && ((a.w === '-' && l && l.t === 'w' && b && b.t === 'w') || a.w === '&')) continue;
      else O.push(a);
    }
    return O;
  };

  /* ---------- Speise an einer Stelle finden ---------- */
  /** Alltagswörter, die einer Speise nur ähnlich sehen */
  const NOPE =
    /^(reisen?|küchen?|münzen?|kirchen?|weinen|sollen|solle|müssen|stellen?|stillen?|stühle|ställe|klassen?|kämpfen?|waffen?|schicken?|kochen|kochte|schlagen|schläge|sammeln?|träumen?|trauen|trauer|schenken|bahnen|bühnen?|massen?|schmecken|schmeckte?|rosen|stolze?r?|tempel|router|schmale[nrs]?|spritzen?|wecken|weckt|wecker|böhmen|rühren|knacken|hacken|abreise|anreise|einreise|ausreise|bittere[nrs]?|butler|bohren|besser|kessler|fristen|linden|linke[nrs]?|rocker|schätzen|schlitten|muster|mütze|stirn|feige|mangel|mantel|mänteln?|lange[nrs]?|länge|wegen|weges|geschnitten|feinen?|seiten|seltene?[nrs]?|beraten|äußere?n?|außen|harte[nrs]?|härter|flocken|fischer|enge|geschnittene[nrs]?|aufgeschnitten|abgeschnitten|abschnitte?|ausschnitte?|schritte?n?|chance|kasse|teichen?|gucken?|laufen|auslaufen|kaufen?|haufen|halbieren|probieren?|ausprobieren|spezifische?[nr]?|geräucherte?[nrs]?|gemischte?[nrs]?|spinnt|brauen|braune?[nrs]?|schwarze[nrs]?|rote[nrs]?|kontaktlinsen|knirschen|schminken|pfannen?|pfennige?|pannen?|stollenschuhe|schnitzer|plätzen|kinderbuch|weltreise|dienstreise|rundreise|hochzeitsreise|zeitreise|heimreise|rückreise|durchreise|butzen|putzen|pfunde?n?|kreisen?|preisen?|kindern?|spielen?|spiels?)$/i;
  const hit = (ka, f) => KT(f, true).some(k => ka.includes(k));
  const exact = (IX, T, i) => {
    let b = null;
    for (const ix of IX) {
      const seen = new Set(),
        noun = KT(T[i].f);
      for (const k of KT(T[i].f, true))
        for (const e of ix.by[k] || []) {
          if (seen.has(e) || (e.toks.length === 1 && !noun.includes(k))) continue;
          seen.add(e);
          const n = e.toks.length;
          if (b && n < b.n) continue;
          let ok = true,
            x = 0;
          for (let j = 1; ok && j < n; j++) {
            const t = T[i + j];
            ok = !!t && (t.t === 'w' || t.t === 'n') && (t.t === 'n' ? e.toks[j].includes(t.w) : hit(e.toks[j], t.f));
          }
          for (let j = 0; ok && j < n; j++) if ((T[i + j].f || T[i + j].w) === e.toks[j][0]) x++;
          if (ok && (!b || n > b.n || x > b.x || (x === b.x && e.len > b.len))) b = { r: e.r, n, x, len: e.len, solo: e.solo, al: e.al };
        }
      if (b && ix.own && b.n < 2 && b.len < 6) b = null; // kurze eigene Namen nicht vor die Liste stellen
    }
    return b && b.n === 1 && NOPE.test(T[i].w) ? null : b;
  };
  /** Zusammengesetztes, das getrennt geschrieben wurde: „Gänse Keulen“ */
  const joined = (IX, T, i) => {
    const a = T[i],
      b = T[i + 1];
    if (!b || b.t !== 'w' || a.f.length < 3 || b.f.length < 3) return null;
    const m = exact(IX, [{ t: 'w', w: a.w + b.w, f: fold(a.w + b.w) }], 0);
    return m && !m.solo ? { ...m, n: 2, joined: true } : null;
  };
  /** Wortende: „Kalbsgulasch“ zählt wie Gulasch, „Walnusseis“ wie Eis. Kurze Wörter nur, wenn sie eindeutig sind */
  const SHORT = new Set(['brot', 'reis', 'bier', 'wein', 'saft', 'kase', 'eis', 'tee']),
    TAILNO =
      /(kreis|preis|greis|gleis|weis|schwein|komitee|(salz|augs|frei|wurz|magde|branden|regens|duis|luxem|mar|olden|lune|flens|strass|peters|merse|rothen|staats|mit|reichs|bundes|welt|spiess|wut|klein|bildungs)burger)$/;
  const tail = (f, w0) => {
    if (f.length < 6 || NOPE.test(w0) || KT(f).some(w => TAILNO.test(w))) return null;
    let b = null;
    for (const w of KT(f))
      for (const e of base.one) {
        const k = e.w;
        if ((k.length >= 5 || (w === f && SHORT.has(k))) && w.length - k.length >= 3 && w.endsWith(k) && (!b || k.length > b.k))
          b = { r: e.r, n: 1, k: k.length, like: true };
      }
    return b;
  };
  /** Tippfehler: ein vertauschter, fehlender oder falscher Buchstabe, bei langen Wörtern zwei */
  const dist = (a, b, max) => {
    if (Math.abs(a.length - b.length) > max) return 99;
    let p = [],
      q = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const r = [i];
      for (let j = 1; j <= b.length; j++) {
        r[j] = Math.min(q[j] + 1, r[j - 1] + 1, q[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) r[j] = Math.min(r[j], p[j - 2] + 1);
      }
      p = q;
      q = r;
    }
    return q[b.length];
  };
  const typo = (f, w0) => {
    if (f.length < 6 || NOPE.test(w0)) return null;
    const max = f.length >= 12 ? 2 : 1;
    let b = null;
    for (const e of base.one)
      if (e.w.length >= 6 && e.w[0] === f[0]) {
        const d = Math.min(...KT(f).map(w => dist(w, e.w, max)));
        if (d <= max && (!b || d < b.d)) b = { r: e.r, n: 1, d, typo: true, al: e.al };
      }
    return b;
  };

  /** Steht das Wort schon im Listennamen (Klöße – Kartoffelklöße, Kassler – Kasseler)? */
  const kin = (al, name) => {
    const N = words(name).flatMap(KA);
    return words(al).every(
      w => /^(mit|im|in|und|vom|a|la)$/.test(w) || KA(w).some(k => N.some(n => n.includes(k) || (k.length >= 5 && dist(k, n, 2) <= 2))),
    );
  };

  /** Alle Wörter des Listennamens stehen im Alias: „Dresdner Stollen“ ist Stollen */
  const whole = (al, name) => {
    const A = words(al).flatMap(w => KT(w));
    return words(name.split(',')[0]).every(w => KA(w).some(k => A.includes(k)));
  };

  /* ---------- Menge ---------- */
  const fresh = () => ({ num: null, art: false, times: null, g: null, unit: null, size: 1, much: 1 });
  const plain = c => c.num == null && c.times == null && c.g == null && !c.unit;
  const amount = (r, c) => {
    const S = r.st ? r.st * [0.75, 1, 1.3, 1.6][c.size] : 0,
      P = r.por.length ? (c.size === 3 ? r.por[2] * 1.2 : r.por[c.size]) : 0,
      one = P || S * (r.n || 1),
      n = c.num != null ? c.num * (c.times || 1) : c.times,
      k = n == null ? 1 : n;
    if (c.g != null) return { g: c.g * (c.times || 1), exact: true };
    const out = (g, q, u) => ({ g: g * c.much, q, u });
    const U = c.unit;
    if (U === 'Paar')
      return S >= 8 || (S && !P)
        ? out(S * (r.n === 2 ? 2 : 3) * k, (r.n === 2 ? 2 : 3) * k, r.u || 'Stück')
        : r.ml
          ? out(P * 3, 3, '')
          : out(P * 0.5, null, null);
    if (r.ml) {
      const big = r.v[5] >= 7 && r.v[5] < 16 && r.por[1] >= 100;
      const m = {
        Glas: r.por[1] >= 100 ? (c.size === 1 ? Math.min(r.por[1], 300) : P) : P,
        Tasse: c.size === 2 ? 300 : 200,
        Becher: 300,
        Dose: 330,
        Flasche: big ? 750 : 500,
        Krug: 500,
        Maß: 1000,
        Kännchen: 400,
        Viertel: 250,
        Achtel: 125,
        EL: 15,
        TL: 5,
      }[U];
      return out((m || P) * k, U && m ? k : n, U && m ? U : n == null ? null : '');
    }
    if (U === 'EL' || U === 'TL') return out((U === 'TL' ? 5 : one >= 150 ? 30 : 15) * k, k, U);
    if (U === 'Kelle') return out((one >= 150 ? 120 : 60) * k, k, U);
    if (U === 'Handvoll') return out((one >= 100 ? 80 : Math.min(one, 30)) * k, k, U);
    if (U === 'Riegel') return out((r.name === 'Schokolade' ? 17 : one) * k, k, U);
    if (U === 'Tafel') return out(100 * k, k, U);
    if (U === 'Packung') return out(Math.min(one * 3, 250) * k, k, U);
    if (PART[U]) return out((S || one) * PART[U] * k, null, null);
    if (U === 'Scheibe' || U === 'Ecke' || U === 'Stück') {
      const w = r.teil || (U === 'Stück' ? S || one : r.u === 'Scheibe' || (S && S <= 160) ? S : one >= 150 ? 80 : Math.min(one, 60));
      return out(w * k, k, U === 'Ecke' ? 'Stück' : U);
    }
    if (U === 'Kugel') return out((r.u === 'Kugel' ? S : 60) * k, k, U);
    if (U === 'Pfännchen') return out(110 * k, k, U);
    if (U === 'Bissen') return out(20 * k, k, U);
    if (U === 'Stange') return out((S || one) * k, k, U);
    if (U === 'Tasse') return out(Math.min(one, one >= 300 ? 250 : 150) * k, k, U);
    if (U) return out(one * k, k, U);
    if (S && (n != null || !P)) return out(S * (n == null ? r.n || 1 : n), n == null ? r.n || 1 : n, r.u || 'Stück');
    return out(P * k, n, n == null ? null : 'Portion');
  };
  const rnd = g => (g >= 100 ? Math.round(g / 10) * 10 : g >= 20 ? Math.round(g / 5) * 5 : Math.max(1, Math.round(g)));
  const nutr = (v, g) => ({ kcal: (v[0] * g) / 100, p: (v[1] * g) / 100, c: (v[2] * g) / 100, f: (v[3] * g) / 100, fi: (v[4] * g) / 100 });
  const tidy = n => Object.fromEntries(Object.entries(n).map(([k, x]) => [k, k === 'kcal' ? Math.round(x) : Math.round(x * 10) / 10]));
  V.nTidy = tidy;

  /**
   * Text zu Bestandteilen. Ergebnis: { parts: [{ name, q, u, g, ml, n, exact, like }], miss: [nicht erkannte Wörter], ref: [Richtwerte für die KI], share }
   */
  V.guess = (text, st) => {
    const IX = index(st),
      T = tokens(String(text || '').slice(0, 600)),
      parts = [],
      miss = [],
      ref = [];
    let c = fresh(),
      neg = false,
      seg = 0,
      i = 0,
      gap = true; // zuletzt nichts Unbekanntes
    const lone = j => !T[j] || T[j].t === 'p' || (T[j].t === 'w' && /^(und|mit|dazu|plus|sowie|danach|dann|x)$/.test(T[j].f));
    const find = j => {
      const t = T[j];
      let m = exact(IX, T, j);
      const z = !m || m.n < 2 ? joined(IX, T, j) : null;
      if (z) m = z;
      return m;
    };
    /** Bestandteil direkt vor dieser Stelle, dazwischen höchstens „(“, „à“ oder „ca.“ */
    const before = () => {
      const p = parts[parts.length - 1];
      if (!p || p.seg !== seg) return null;
      for (let j = p.end; j < i; j++)
        if (
          T[j].t === 'p'
            ? !/[(:=]/.test(T[j].w)
            : T[j].t !== 'w' || (!/^(a|je|ca|circa|etwa|ungefahr|rund)$/.test(T[j].f) && (LINK.test(T[j].f) || !STOP.has(T[j].f)))
        )
          return null;
      return p;
    };
    /** Endet dieser Teil des Satzes mit einem Gewicht („Reis 200 g Hähnchen 250 g“), gehören Gewichte zur Speise davor */
    const after = () => {
      let e = i;
      while (T[e] && !(T[e].t === 'p' && /[,;+.!?]/.test(T[e].w))) e++;
      const u = T[e - 1],
        n = T[e - 2];
      return !!(u && u.t === 'w' && G[u.f] && n && n.t === 'n');
    };
    const each = p => T.slice(p.end, i).some(t => t.f === 'a' || t.f === 'je');
    /** „2 Cola 0,5 l“ und „2 Steaks à 250 g“ je Stück, „2 Klöße 240 g“ zusammen */
    const weigh = (p, g) => {
      const n = p.c.art ? 1 : p.c.num || 1,
        st = p.r.st || p.r.por[1] || g,
        one = n === 1 || each(p) || p.r.ml || Math.abs(Math.log(g / st)) <= Math.abs(Math.log(g / n / st));
      redo(p, { g: one ? g * n : g, times: null });
    };
    const put = (r, m, words) => {
      /* auf Brot und Brötchen: Räucherlachs statt Lachsfilet, Mett statt gebratenem Hack */
      const bread = plain(c) && ON[r.name] && parts.some(p => p.seg === seg && BASE.has(p.r.name));
      if (bread) {
        r = base.name[ON[r.name]];
        m = { ...m, al: null };
      }
      const a = amount(r, c),
        syn = !m.like && m.al && !kin(m.al, r.name) ? m.al : null,
        prev = parts[parts.length - 1],
        same = prev && prev.seg === seg ? prev : null,
        auto = plain(c);
      if (auto && parts.some(p => (p.seg === seg || /^Raclette|fondue/i.test(p.r.name)) && HAS.some(h => h[0].test(p.r.name) && h[1].test(r.name)))) {
        c = fresh();
        gap = true;
        return;
      }
      if (auto && TOPPING.test(r.name) && parts.some(p => p.seg === seg && /^Pizza/.test(p.r.name)))
        Object.assign(a, { g: Math.min(a.g, 40), q: null, u: null });
      if (auto && same && INTO[r.name] && HOT.test(same.name)) a.g = INTO[r.name] * c.much;
      if (auto && TOP.has(r.name)) {
        const b = parts.filter(p => p.seg === seg && BASE.has(p.r.name)).pop();
        if (b && b.q > 1) {
          a.g *= Math.min(b.q, 4);
          if (a.q) a.q *= Math.min(b.q, 4);
        }
      }
      parts.push({
        r,
        seg,
        auto,
        open: auto || (c.art && !c.unit && c.g == null && c.times == null),
        end: i + m.n,
        name: m.like ? words : syn || r.name,
        like: m.like || (syn && !whole(syn, r.name)) ? r.name : null,
        c: { ...c },
        ...a,
      });
      c = fresh();
      gap = true;
    };
    const redo = (p, over) => {
      const a = amount(p.r, { ...p.c, ...over });
      Object.assign(p, { q: null, u: null, exact: false }, a, { auto: false, open: false });
    };
    while (i < T.length) {
      const t = T[i];
      if (t.t === 'p') {
        if (/[,;+.!?]/.test(t.w)) {
          neg = false;
          if (/[,;.!?]/.test(t.w)) seg++;
          c = fresh();
          gap = true;
        } else if (/[x×*]/.test(t.w) && c.num != null) {
          c.times = c.num;
          c.num = null;
        }
        i++;
        continue;
      }
      if (t.t === 'n') {
        /* nachgestellte Menge: „Cola 0,5 l“, „Klöße (3 Stück)“, „Steak ca. 250 g“ */
        const p = c.num == null && c.g == null ? before() : null,
          u = T[i + 1];
        if (p && p.c.g == null && u && u.t === 'w' && G[u.f] && (lone(i + 2) || (p.open && after()))) {
          weigh(p, t.v * G[u.f]);
          i += 2;
          continue;
        }
        if (p && p.open && u && u.t === 'w' && UNIT[u.f] && lone(i + 2)) {
          redo(p, { num: t.v, art: false, unit: UNIT[u.f] });
          i += 2;
          continue;
        }
        if (p && p.open && lone(i + 1)) {
          if (p.r.ml && t.v < 3 && t.v % 1) redo(p, { g: t.v * 1000 });
          else redo(p, { num: t.v, art: false });
          i++;
          continue;
        }
        c.num = c.num != null && !c.art && i > 0 && T[i - 1].t === 'n' ? c.num : t.v;
        c.art = false;
        i++;
        continue;
      }
      /* Wort: zuerst ganze Namen aus mehreren Wörtern, dann Zahlen und Einheiten, dann einzelne Speisen */
      const f = t.f;
      let m = neg || !STOP.has(f) || (T[i + 1] && T[i + 1].t === 'w') ? find(i) : null;
      if (m && m.n < 2 && STOP.has(f)) m = null;
      if (m && m.solo) {
        const x = T[i + m.n];
        if (x && x.t === 'w' && !STOP.has(x.f) && (exact(IX, T, i + m.n) || tail(x.f, x.w))) m = null;
      }
      if (!m || m.n < 2) {
        if (NEG.test(f)) {
          neg = true;
          i++;
          continue;
        }
        if (/^(mit|dazu|danach|dann|aber|sondern|plus|sowie)$/.test(f)) neg = false;
        if (/^(mit|und|dazu|danach|dann|sowie|plus)$/.test(f) && !plain(c)) c = fresh();
        if (/^halb(e|er|es|en|em)?$/.test(f)) {
          c.num = c.num == null || c.art ? 0.5 : c.num * 0.5;
          c.art = false;
          i++;
          continue;
        }
        if (/^doppelt(e|er|es|en|em)?$/.test(f)) {
          c.num = (c.num == null ? 1 : c.num) * 2;
          c.art = false;
          i++;
          continue;
        }
        const nm = f.replace(/^(ein(e|en|em|er|es)|ne|nen|nem|ner)$/, 'ein'),
          xm = f.match(/^(ein|zwei|drei|vier)mal$/);
        if (nm === 'ein' && c.num != null) {
          i++;
          continue;
        }
        if (NUM[nm]) {
          c.num = NUM[nm];
          c.art = nm === 'ein';
          i++;
          continue;
        }
        if (xm) {
          c.num = NUM[xm[1]];
          i++;
          continue;
        }
        if (/^(x|mal|a|je)$/.test(f) && c.num != null) {
          c.times = c.num;
          c.num = null;
          i++;
          continue;
        }
        if (f === 'paar') {
          c.num = null;
          c.unit = 'Paar';
          if (T[i + 1] && T[i + 1].t === 'w' && UNIT[T[i + 1].f]) {
            c.unit = UNIT[T[i + 1].f];
            c.num = 3;
            i++;
          }
          i++;
          continue;
        }
        if (G[f] && c.num != null && !c.art) {
          c.g = c.num * G[f];
          c.num = null;
          i++;
          continue;
        }
        if (UNIT[f] && (f.length > 2 || c.num != null)) {
          if (!(f === 'mass' && m && lone(i + 1))) {
            c.unit = UNIT[f];
            i++;
            continue;
          }
          c.unit = 'Maß'; // „eine Maß“ allein ist Bier
        }
        const s = SIZE.find(x => x[0].test(f));
        if (s) {
          c.size = s[1];
          i++;
          continue;
        }
        if (MUCH[f]) {
          c.much = MUCH[f];
          i++;
          continue;
        }
      }
      /* „Big Mac Menü“: Pommes gehören dazu, das Getränk nur, wenn es genannt ist */
      if (
        !m &&
        f === 'menu' &&
        parts.length &&
        /burger|^Döner$|Chicken Nuggets/i.test(parts[parts.length - 1].r.name) &&
        !/pommes|wedges|twister|ecken/i.test(text)
      ) {
        c = fresh();
        put(base.name['Pommes frites'], { n: 1 }, '');
        i++;
        continue;
      }
      if (!m && !STOP.has(f)) m = tail(f, t.w) || typo(f, t.w);
      if (m) {
        if (!neg) {
          const had = parts.length;
          put(m.r, m, m.joined ? m.r.name : t.w[0].toUpperCase() + t.w.slice(1));
          /* „Rührei aus 3 Eiern“ */
          const a = T[i + m.n],
            b = T[i + m.n + 1],
            e = T[i + m.n + 2],
            q = b && (b.t === 'n' ? b.v : NUM[b.f]);
          if (parts.length > had && m.r.u === 'Ei' && a && a.t === 'w' && /^(aus|von|mit)$/.test(a.f) && q && e && /^ei(er|ern)?$/.test(e.f || '')) {
            redo(parts[parts.length - 1], { num: q });
            i += 3;
          }
        } else {
          c = fresh();
          const x = T[i + m.n];
          neg = !!x && x.f === 'oder'; // „ohne Zwiebeln und Pommes“: die Pommes zählen
        }
        i += m.n;
        continue;
      }
      /* unbekannt: Füllwörter und Beiwörter überspringen, alles andere melden */
      const next = T[i + 1],
        adj = next && next.t === 'w' && /(e|en|er|es|em|t)$/.test(f), // „Sächsischer Sauerbraten“, „knuspriges Schnitzel“
        soft = STOP.has(f) || f.length < 3 || (adj && (t.w[0] === t.w[0].toLowerCase() || !!exact(IX, T, i + 1) || !!tail(next.f, next.w)));
      if (/^(und|mit|dazu|danach|dann|sowie|plus)$/.test(f)) gap = true;
      if (!soft && neg) neg = false;
      else if (!soft) {
        if (!gap && miss.length) miss[miss.length - 1] += ' ' + t.w;
        else miss.push(t.w);
        gap = false;
      }
      i++;
    }
    /* „Pizza, nur die Hälfte gegessen“ */
    if (parts.length && /(nur|davon|aber|habe?)\s+(etwa |ca\.? |ungefähr |knapp )?die hälfte/i.test(String(text))) parts[parts.length - 1].g *= 0.5;
    const low = fold(String(text || '')),
      share = /\b(zu zweit|geteilt|haben? uns .* teilen)\b/.test(low) ? 0.5 : /\bzu dritt\b/.test(low) ? 1 / 3 : /\bzu viert\b/.test(low) ? 0.25 : 1;
    const seen = new Set();
    for (const p of parts)
      if (!seen.has(p.r)) {
        seen.add(p.r);
        const v = p.r.v.map(x => Math.round(x * 10) / 10);
        ref.push(
          `${p.r.name}: ${p.r.st ? `1 ${p.r.u || 'Stück'} etwa ${p.r.st} g` : `1 Portion etwa ${Math.round(p.r.por[1])} ${p.r.ml ? 'ml' : 'g'}`}, je 100 ${p.r.ml ? 'ml' : 'g'} ${v[0]} kcal, P ${v[1]}, K ${v[2]}, F ${v[3]}, Ba ${v[4]}`,
        );
      }
    return {
      parts: parts
        .map(p => {
          const g = p.exact ? p.g * share : rnd(p.g * share);
          return {
            name: p.name,
            ...(p.q ? { q: Math.round(p.q * share * 100) / 100, u: p.u } : {}),
            g,
            ...(p.r.ml ? { ml: 1 } : {}),
            n: tidy(nutr(p.r.v, g)),
            ...(p.exact ? { exact: 1 } : {}),
            ...(p.like && p.like !== p.name ? { like: p.like } : {}),
          };
        })
        .filter(p => p.g > 0),
      rows: parts.map(p => p.r.name),
      miss,
      ref,
      share,
    };
  };

  const MANY = {
    Scheibe: 'Scheiben',
    Kugel: 'Kugeln',
    Portion: 'Portionen',
    Schüssel: 'Schüsseln',
    Schale: 'Schalen',
    Glas: 'Gläser',
    Tasse: 'Tassen',
    Dose: 'Dosen',
    Flasche: 'Flaschen',
    Krug: 'Krüge',
    Kelle: 'Kellen',
    Stange: 'Stangen',
    Tafel: 'Tafeln',
    Packung: 'Packungen',
    Ei: 'Eier',
  };
  /** „2 Scheiben“, „½ Stück“, ohne Einheit „2 ×“ */
  V.qty = (q, u) => {
    const n = q === 0.5 ? '½' : V.F.n(q, 2);
    return u ? n + ' ' + (q > 1 ? MANY[u] || u : u) : n + ' ×';
  };

  /** Hinweise auf Mahlzeit und Tag im Text: { slot, day }, sonst null */
  V.mealHint = text => {
    const s =
        ' ' +
        String(text || '')
          .split(/[^A-Za-zÀ-ÿ]+/)
          .map(fold)
          .join(' ') +
        ' ',
      slot = / (fruhstuck|gefruhstuckt|morgens|fruhs) | heute (morgen|fruh) | gestern (morgen|fruh) /.test(s)
        ? 'b'
        : / (mittag|mittags|mittagessen|mittagspause) /.test(s)
          ? 'l'
          : / (abend|abends|abendessen|abendbrot) /.test(s)
            ? 'd'
            : / (snack|zwischendurch|nachmittag|nachmittags|kaffeetrinken|vesper) /.test(s)
              ? 's'
              : null,
      day = / vorgestern /.test(s) ? -2 : / gestern /.test(s) ? -1 : null;
    return { slot, day };
  };
  /** Titel aus den Bestandteilen: „Gänsekeule, Rotkohl und Bratensoße“ */
  V.partsTitle = parts => {
    const n = parts.map(p => p.name.split(',')[0]).filter((x, i, a) => a.indexOf(x) === i),
      s = n.length > 3 ? n.slice(0, 3).join(', ') + ' und mehr' : n.length > 1 ? n.slice(0, -1).join(', ') + ' und ' + n[n.length - 1] : n[0] || '';
    return s.length > 70 ? s.slice(0, 67).trimEnd() + ' …' : s;
  };
  /** Titel des Eintrags: kurze Beschreibungen wörtlich, Erzähltes als Titel der KI oder aus den Bestandteilen */
  V.mealTitle = (text, parts, alt) => {
    const t = String(text)
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/[\s.!?,;:]+$/, ''),
      h = V.mealHint(t);
    if (
      t.length > 1 &&
      t.length <= 58 &&
      !h.slot &&
      h.day == null &&
      !/(^|\s)(ich|wir|hab|habe|hatte|hatten|gab|gabs|gegessen|getrunken|heute|beim|bei der|bei)(\s|$)/i.test(t)
    )
      return t[0].toUpperCase() + t.slice(1);
    return alt || V.partsTitle(parts) || t.slice(0, 60);
  };
  /** Summe eines geschätzten Eintrags, Anpassung der Portion eingerechnet */
  V.estSum = i => {
    const s = V.nSum(i.parts.map(p => p.n)),
      x = i.fx || 1;
    return { ...Object.fromEntries(['p', 'c', 'f', 'fi'].map(k => [k, Math.round(s[k] * x * 10) / 10])), kcal: Math.round((s.kcal * x) / 5) * 5 };
  };
  /** Bestandteil auf eine neue Anzahl oder Menge umrechnen */
  V.partTo = (p, o) => {
    const k = o.q != null ? o.q / p.q : o.g / p.g;
    if (!(k > 0)) return p;
    return {
      ...p,
      ...(p.q ? { q: Math.round(p.q * k * 100) / 100 } : {}),
      ...(p.g ? { g: o.g != null ? o.g : Math.round(p.g * k) } : {}),
      n: Object.fromEntries(Object.entries(p.n).map(([a, x]) => [a, Math.round(x * k * 100) / 100])),
    };
  };

  /**
   * Antwort der KI prüfen: { parts, name, miss, note }, { none } bei nichts Essbarem, null bei Unbrauchbarem.
   * Menge, Nährstoffe und Energie müssen zusammenpassen. Weicht nur die Energie ab, zählt die Rechnung aus den Nährstoffen.
   */
  V.estRead = j => {
    if (!j || typeof j !== 'object' || Array.isArray(j)) return null;
    const str = (x, n) =>
        String(x == null || typeof x === 'object' ? '' : x)
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, n),
      num = x => {
        const n = typeof x === 'number' ? x : V.num(x);
        return Number.isFinite(n) ? n : null;
      },
      list = x => (Array.isArray(x) ? x : []),
      miss = list(j.unbekannt)
        .map(x => str(x, 40))
        .filter(Boolean)
        .slice(0, 5);
    if (j.essen === false) return { none: true, miss };
    if (!Array.isArray(j.teile)) return null;
    const parts = [];
    for (const t of j.teile.slice(0, 12)) {
      if (!t || typeof t !== 'object') return null;
      const g = num(t.g),
        name = str(t.name, 60),
        [p, c, f, fi, alk] = ['p', 'c', 'f', 'fi', 'alk'].map(k => Math.max(0, num(t[k]) || 0)),
        e = 4 * p + 4 * c + 9 * f + 2 * fi + 7 * alk;
      let kcal = num(t.kcal);
      if (!name || !(g >= 1) || g > 4000 || p + c + f + fi + alk > g * 1.06) return null;
      if (e < 5 && kcal > 30) return null;
      if (kcal == null || kcal < 0 || Math.abs(kcal - e) > Math.max(30, Math.max(kcal, e) * 0.25)) kcal = e;
      const q = num(t.anzahl),
        u = str(t.einheit, 14);
      parts.push({
        name: name[0].toUpperCase() + name.slice(1),
        ...(q > 0 && q <= 200 && u && !/^(g|gr|gramm|kg|ml|cl|l|liter)$/i.test(u) ? { q: Math.round(q * 100) / 100, u } : {}),
        g: Math.round(g),
        ...(t.getraenk === true ? { ml: 1 } : {}),
        n: tidy({ kcal, p, c, f, fi }),
      });
    }
    if (!parts.length) return { none: true, miss };
    return { parts, name: str(j.name, 60), miss, note: str(j.annahme, 220) };
  };
})();
