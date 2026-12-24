# Dienstplan aus dem Handy-Kalender nach VITALIS

Diese Anleitung ist für Claude im Chat. Eine Artifact-Seite kann den Kalender des Handys nicht öffnen. Die Schaltfläche „Dienstplan aktualisieren“ in VITALIS öffnet deshalb einen Chat mit dem Satz „Aktualisiere den Dienstplan in meiner VITALIS-App …“. Claude liest den Kalender aus und legt das Ergebnis als ein einziges Dokument in der Datenbank dieses Artifacts ab. VITALIS vergleicht es mit dem Dienstplan, und erst die Person übernimmt es.

## Ablauf

1. **Kalender lesen.** Dafür gibt es die Kalender-Werkzeuge der Claude-App auf dem Handy (`calendar_search_v0`, `event_search_v0`). Sie laufen nur, wenn die Person aus der Handy-App schreibt. Fehlen sie, sag das und leg nichts ab.
2. **Den richtigen Kalender nehmen.** Es gilt der im Satz genannte. Gibt es mehrere mit diesem Namen, nimm den mit den Diensten (Einträge mit Uhrzeit, oft nur Kürzel). Ist keiner genannt und keiner eindeutig, frag nach.
3. **Zeitraum:** von heute an ein halbes Jahr. Sind weniger Termine zurückgekommen als gefunden wurden (`events_returned` und `events_matched`), lies in kürzeren Abschnitten.
4. **Auswählen.** Hinein gehören Dienste, Urlaub, Lehrgänge und alles andere, was Arbeitszeit belegt oder freimacht. Private Termine und unbestätigter Urlaub bleiben weg, nenne sie in der Antwort. Ergänze nichts, was nicht im Kalender steht.
5. **Ablegen.** Als `slug` dient die Adresse aus dem Satz. Hol die eigene Kennung mit `db_whoami` und schreib mit `db_write` genau ein Dokument: `data/users/<Kennung>/inbox`, Operation `set`. Gibt es das Dokument schon, lies es vorher mit `db_get` und gib seine Version als `ifVersion` mit. Alle anderen Dokumente gehören dem Profil: nicht lesen, nicht ändern.
6. **Antworten.** Sag kurz, was du gefunden hast, bis wann Dienste eingetragen sind und welche Einträge keine Uhrzeit haben. Schick die Person dann zurück zu VITALIS: Dort öffnet sich die Prüfung, und übernommen ist erst, was sie bestätigt.

## Aufbau von `inbox`

Beispiel mit erfundenen Terminen:

```json
{
  "v": 1,
  "at": 1767225600000,
  "cal": "Dienst",
  "from": "2026-01-01",
  "to": "2026-06-30",
  "list": [
    { "x": "A1B2C3D4", "t": "Früh", "d": "2026-01-05", "a": "06:00", "b": "14:00" },
    { "x": "B2C3D4E5", "t": "Nacht", "d": "2026-01-08", "a": "22:00", "b": "06:00" },
    { "x": "C3D4E5F6", "t": "Urlaub", "d": "2026-02-02", "e": "2026-02-06" }
  ]
}
```

- `at`: Zeitpunkt des Auslesens in Millisekunden seit 1970. Er muss später liegen als beim letzten Mal, sonst zeigt VITALIS nichts Neues an.
- `cal`: Name des Kalenders.
- `from`, `to`: gelesener Zeitraum. Was VITALIS daraus schon kennt und in `list` fehlt, gilt als entfallen. Leg deshalb immer den ganzen Zeitraum ab, nie nur die Änderungen.
- `list`: ein Eintrag je Termin, höchstens 500.
  - `x`: die ersten acht Zeichen hinter dem letzten Doppelpunkt der `event_id`. Derselbe Termin braucht jedes Mal dieselbe Kennung.
  - `t`: Titel wie im Kalender. Notizen, Orte und Teilnehmer bleiben weg.
  - `d`: Datum, an dem der Termin beginnt.
  - `a`, `b`: Beginn und Ende in Ortszeit als `HH:MM`. Endet ein Dienst nach Mitternacht, bleibt `d` der Tag des Beginns.
  - `e`: nur bei ganztägigen Terminen, statt `a` und `b`: der letzte Tag, er zählt mit. So liefert ihn das Werkzeug als `end_time`.
- Serientermine: jeder Tag als eigener Eintrag mit derselben Kennung.
