# VITALIS – Training, Ernährung und Erholung nach Dienstplan

Sport-App auf Deutsch, die sich nach Alltag und Dienst richtet: Trainingsplan in freien Zeitfenstern und passend zur eigenen Ausrüstung, geführte Workouts, Ernährung mit Rezepten, Einkaufsliste und Mahlzeiten, die man einfach beschreibt statt wiegt, Schlaf und Readiness, Krankheitspause mit langsamem Wiedereinstieg, Auswertungen. Bisherige Trainings und Nächte lassen sich aus Garmin, Strava und Apple Health mitbringen. Ohne Konto und ohne Server, alle Berechnungen laufen auf dem Gerät.

**App öffnen:** https://benshtl.github.io/vitalis/

## Zwei Fassungen

1. **In Claude** (Artifact): Das Profil liegt privat im Claude-Konto. KI-Coach, Rezepte und die Schätzung von Mahlzeiten aus Text oder Foto mit Claude, der direkte Abruf aus Strava und das iPhone-Widget gibt es nur hier.
2. **Als eigenständige Web-App** (Ordner `docs/`): Lässt sich auf dem iPhone oder Android-Handy zum Home-Bildschirm hinzufügen und läuft danach auch **offline**. Das Profil liegt nur auf dem Gerät, der Coach antwortet nach festen Regeln, beschriebene Mahlzeiten werden mit festen Richtwerten geschätzt.

Beide entstehen aus demselben Quelltext in `src/` und speichern getrennt. Mit dem **Sicherungscode** (Profil → Sicherungscode) wandert der Stand hin und zurück.

Zwei Farbschemata stehen unter *Profil → Darstellung* zur Wahl: **Lime** (dunkel, hell oder automatisch) und **Elfenbein** (hell, mit Petrolgrün und Korallenorange).

## Als App aufs Handy

1. https://benshtl.github.io/vitalis/ auf dem iPhone in **Safari** öffnen → **Teilen** → **Zum Home-Bildschirm**, „Als Web-App öffnen“ eingeschaltet lassen. Auf Android in Chrome: Menü → **App installieren**.
2. VITALIS über das neue Symbol öffnen. Die App dort hat einen eigenen Speicher, deshalb erst ablegen und dann einrichten.
3. Stand aus Claude mitnehmen: dort *Profil → Sicherungscode → Code kopieren*, in der App *Ich habe einen Sicherungscode → Code einfügen*.

## An Familie und Freunde weitergeben

Alle bekommen dieselbe Adresse und richten auf dem eigenen Gerät ihr eigenes Profil ein. Es gibt keine Konten und keinen Server, niemand sieht die Daten der anderen. Unter *Profil → VITALIS weitergeben* stehen Link, QR-Code und eine kurze Anleitung.

Die Fassung in Claude eignet sich dafür nicht: In einer geteilten Ansicht kann nur die Person dauerhaft speichern, der sie gehört. Gäste sehen dort einen Hinweis mit dem Weg zur Web-App.

## Daten aus Garmin, Strava und Apple Health

Unter *Profil → Daten importieren* wählt man Dateien aus, die diese Dienste selbst herausgeben. Eine direkte Verbindung gibt es nicht, denn ohne eigenen Server lassen Garmin und Strava das nicht zu.

| Datei | Enthält | Woher |
|---|---|---|
| Garmin-Export (ZIP) | Trainings, Schlaf, HRV, Ruhepuls, Gewicht, Maximalpuls, FTP, Bestzeiten | garmin.com, *Daten exportieren*, kommt per E-Mail |
| Garmin-Liste (CSV) | Trainings | connect.garmin.com, *Alle Aktivitäten → CSV exportieren* |
| Strava-Archiv (ZIP) | Trainings | strava.com, *Mein Konto*, kommt per E-Mail |
| Apple Health (ZIP) | Trainings, Schlaf, Ruhepuls, Gewicht | App „Health“ am iPhone, *Alle Gesundheitsdaten exportieren* |
| FIT, GPX, TCX | einzelne Trainings | Uhr oder Webseite |

- Gelesen wird auf dem Gerät. Aus einem Archiv mit mehreren Gigabyte lädt VITALIS nur das Inhaltsverzeichnis und die benötigten Dateien.
- Vor dem Übernehmen zeigt eine Vorschau alles mit Zeitraum und Auswahl. Danach lässt sich der ganze Import in einem Schritt rückgängig machen.
- Dasselbe Training aus mehreren Quellen zählt einmal. Selbst Eingetragenes bleibt, ergänzt werden nur Lücken.
- Fehlt die eigene Angabe zur Anstrengung, wird sie aus Relative Effort oder Puls geschätzt und gekennzeichnet.
- HRV aus Apple Health bleibt draußen, weil sie anders gemessen wird als bei Garmin.

Die Leser stehen in `src/js/engine-file.js`, die Oberfläche in `import.js`. `node test/dateien.cjs` prüft sie mit nachgebauten Exporten aus `test/exporte.cjs`.

## Was der Sicherungscode macht

Er enthält das eigene Profil gepackt als Text, ohne den Chat mit dem Coach. Beim Einfügen vergleicht VITALIS Eintrag für Eintrag mit dem Bestand auf dem Gerät und dem letzten gemeinsamen Stand:

- Was nur auf einer Seite neu oder geändert ist, bleibt erhalten. Was auf einer Seite gelöscht und auf der anderen unverändert ist, entfällt.
- Wurde dasselbe auf beiden Seiten geändert, gilt der Code.
- Dasselbe Training, auf beiden Seiten eingetragen, wird zu einem.

Vor der Übernahme zeigt eine Vorschau, was sich ändert, danach lässt sich der Schritt rückgängig machen. Der Code enthält persönliche Daten und gehört nicht in fremde Hände.

## Meine Ausrüstung

Unter *Training → Ausrüstung auswählen* tippt man an, was man nutzen kann: Rad, Rollentrainer, Ergometer, Laufband, Crosstrainer, Rudergerät, Schwimmbad und zwölf Kraftgeräte. Geräte können ein Datum haben („kommt später“), Fahrten draußen eine Saison.

- Der Plan legt eine Einheit nur dorthin, wo sie möglich ist: draußen bei Tageslicht, sonst auf der Rolle oder dem Ergometer.
- Fehlt etwas, sucht VITALIS erst einen anderen Termin und dann Ersatz, zum Beispiel einen kurzen Lauf, Beinkraft oder Schwimmen. Kommt das Gerät dazu, werden die Originale wieder vorgeschlagen.
- Krafteinheiten nutzen nur vorhandene Geräte. Für wenig Ausrüstung gibt es Varianten mit Band, Kettlebell oder Körpergewicht.
- Vor dem Übernehmen zeigt eine Vorschau jede Änderung zum Abwählen. Danach lässt sich alles in einem Schritt rückgängig machen.
- Ohne Auswahl plant VITALIS wie vorher.

Regeln und Ersatz stehen in `src/js/engine-kit.js`, die Seite in `kit.js`, die Piktogramme in `kit-art.js`. `node test/geraete.cjs` prüft das mit vielen zufälligen Profilen.

## Mahlzeit beschreiben

Im Tagebuch genügt ein Satz wie „2 Gänsekeulen mit 3 grünen Klößen und Bratensoße“. VITALIS schätzt Mengen und Nährwerte und trägt sie ein, danach lassen sich Portion und Bestandteile anpassen.

- `src/js/engine-food.js` erkennt rund 550 Speisen unter etwa 2.500 Alltagsnamen, dazu Anzahlen, Gewichte, Gläser, Scheiben, Größen, „ohne“, „geteilt“ und Tippfehler. Unbekanntes wird gemeldet, nicht geraten.
- In Claude schätzt Claude, die Richtwerte gehen als Anhalt mit. VITALIS prüft, ob Gewicht, Nährstoffe und Energie zusammenpassen, und rechnet sonst selbst.
- Ohne Wiegen sind 20 bis 30 % Abweichung normal. Geschätztes ist im Tagebuch gekennzeichnet.

Die Speisenliste steht in `tools/gerichte.txt`, die verwendeten Nährwerte in `tools/bls-auszug.tsv`. `node tools/dishes.mjs` baut daraus `src/js/dishes.js`.

## Daten

- In diesem Repository liegen nur der Quelltext und ein erfundenes Demo-Profil.
- Die Web-App lädt nichts von fremden Servern und sendet nichts. Eine Content-Security-Policy in der Seite stellt das sicher.
- „Dienstplan aktualisieren“ öffnet auf Wunsch einen Chat in der Claude-App. Übernommen wird erst, was man hier einfügt und bestätigt.
- VITALIS stellt keine Diagnosen und ersetzt keine ärztliche Beratung. Formeln, Quellen und Grenzen stehen in der App unter *Profil → Berechnungsgrundlagen*.

## Entwickeln

```bash
npm install
npm run build   # baut die Web-App aus src/ nach docs/
npm test        # Zeitlogik, Planung über viele Tage, Krankheitspause, Ausrüstung, Sicherungscode, Schätzung aus Text, Import
npm start       # docs/ lokal ansehen
```

GitHub Pages: *Settings → Pages → Deploy from a branch → main, Ordner /docs*. Jede neue Fassung bekommt eine Kennung aus ihrem Inhalt. Installierte Apps laden sie im Hintergrund und bieten „Neu laden“ an.

## Aufbau

- `src/` – die App: klassische Skripte ohne Bauschritt, React und htm. Die Fassung in Claude läuft direkt aus diesem Ordner.
  - `look.js` – stellt vor dem ersten Bild das gewählte Farbschema ein. Die Farben selbst stehen am Anfang von `css/app.css`.
  - `core.js`, `engine-time.js`, `engine-plan.js`, `engine-kit.js`, `engine-body.js`, `engine-ill.js`, `engine-file.js` – Datum und Dienste, Trainingsplanung, Ausrüstung und Ersatz, Belastung und Energie, Krankheitspause, Dateien lesen.
  - `store.js` – Datenbestand, Speicherung, Navigation. `transfer.js` – Sicherungscode. `widgets.js` – Tagesplan für das iPhone-Widget.
  - `home.js`, `training.js`, `live.js`, `calendar.js`, `nutrition.js`, `recovery.js`, `insights.js`, `coach.js`, `profile.js`, `onboarding.js` – die Bereiche.
  - `kit.js`, `kit-art.js` – Meine Ausrüstung: Auswahl, Vorschau der Planänderungen, eigene Piktogramme.
  - `import.js` – Daten importieren: Auswahl, Vorschau, Anleitungen. `share.js` – Weitergeben und Hinweis für Gäste. `strava.js` – Abruf über Claude, nur dort.
  - `describe.js`, `engine-food.js`, `dishes.js` – Mahlzeit beschreiben: Eingabe und Ergebnis, Erkennung, Speisen mit Richtwerten.
  - `foods.js`, `recipes.js`, `exercises.js`, `figures.js`, `art.js` – Inhalte und eigene Zeichnungen.
  - `dienstplan.md`, `widget.md` – Abläufe für Claude im Chat, nur für die Fassung in Claude.
- `web/` – nur für die Web-App: Installation, Offline-Betrieb, Aktualisierung, Dateien.
- `tools/` – Speisenliste, Nährwertauszug und das Skript, das daraus `dishes.js` baut.
- `assets/` – Symbole, Schriften und Lizenzen.

## Freie Bausteine

React, htm, ZXing und Tabler Icons, Schriften Archivo und Geist. Die Lizenztexte stehen in `assets/lizenzen.txt`.

Nährwerte der beschriebenen Mahlzeiten: Max Rubner-Institut (2025): Bundeslebensmittelschlüssel (BLS), Version 4.0. Karlsruhe. [DOI 10.25826/Data20251217-134202-0](https://doi.org/10.25826/Data20251217-134202-0), Lizenz [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Geändert: Auswahl, Alltagsnamen, gerundet, einzelne Gerichte aus mehreren Einträgen gemischt, ein eigener Richtwert für Proteinpulver. Stück- und Portionsgewichte stammen nicht aus dem BLS.
