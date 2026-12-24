# suptimio.github.io

Meine Website: https://suptimio.github.io

HTML, CSS und JavaScript-Module, ohne Framework und ohne Pakete. `tools/build.mjs` baut aus den Daten in `content/` und den Vorlagen in `site/` die fertige `index.html`.

## Aufbau

| Ordner | Inhalt |
| --- | --- |
| `content/` | Alle Inhalte als Daten: Profil, Projekte, ihr Aufbau, die Fallstudie, Werdegang, Kenntnisse |
| `site/` | Vorlagen, eine Datei je Abschnitt. Die Reihenfolge steht in `site/page.js` |
| `css/` | Eine Datei je Abschnitt, Farben und Schrift in `base.css` |
| `js/modules/` | Ein Modul je Verhalten. `js/main.js` ordnet sie den Elementen zu |
| `js/lib/` | Reine Rechnung ohne Seite: Suche, Editierdistanz, Schwarm, Punkthaufen, Tinten-Übergang und die Prüfungen |
| `demos/` | Die echten Projekte, laufen in Sandbox-iframes |

## Die Punkte

Jeder Punkt steht für 20 Zeilen Code. `tools/build.mjs` zählt die Zeilen der Bausteine beim Bauen (`path` in `content/systems.js`), bei ViewLive stehen sie fest in der Datei, weil der Code in einem anderen Repository liegt. Oben fliegen die Punkte als Schwarm, kommt der Plan eines Projekts ins Bild, landen sie darin (`js/modules/flock.js`). Der Zug fährt den Weg ab, der unter `flow` steht (`js/modules/ride.js`).

## Erweitern

- **Neues Projekt:** Eintrag in `content/projects.js` und sein Aufbau in `content/systems.js`, Bilder nach `assets/`, Linienfarbe in `css/base.css`. Schwarm, Kenntnisse und Suche übernehmen es.
- **Neue Station oder Kenntnis:** Eintrag in `content/stations.js` oder `content/skills.js`. Mit `in: ["viewlive"]` bekommt die Kenntnis einen Punkt in der Farbe des Projekts.
- **Neuer Abschnitt:** Vorlage in `site/sections/` und CSS-Datei anlegen, beide in `site/page.js` eintragen.
- **Neue Prüfung:** Zeile in `js/lib/tests.js`. Sie läuft vor jeder Veröffentlichung und über den Knopf auf der Seite.

Danach `npm run build` und `npm test`.

## Lokal starten

Nötig ist nur Node.js ab Version 22.

```bash
npm run dev        # http://localhost:8080
npm run build      # erzeugt index.html
npm test           # prüft Verweise, Bilder, Verknüpfungen, Suche und Schwarm
npm run previews   # fotografiert die Projekte neu, braucht den laufenden Server
```

## Lizenzen

Schriften: Mona Sans und Geist Mono, beide SIL Open Font License 1.1 (`assets/fonts/*-OFL.txt`). Hinweise zu den Demos stehen in `demos/*/NOTICE.txt` und unter `datenschutz.html#lizenzen`.
