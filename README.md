# suptimio.github.io

Meine Website: https://suptimio.github.io

HTML, CSS und JavaScript-Module, ohne Framework und ohne Pakete. `tools/build.mjs` baut aus den Daten in `content/` und den Vorlagen in `site/` die fertige `index.html`.

## Aufbau

| Ordner | Inhalt |
| --- | --- |
| `content/` | Alle Inhalte als Daten: Profil, Projekte, Werdegang, Kenntnisse, Automatisierungen, Texte zu den Hintergründen |
| `site/` | Vorlagen, eine Datei je Abschnitt. Die Reihenfolge steht in `site/page.js` |
| `css/` | Eine Datei je Abschnitt, Farben und Schrift in `base.css` |
| `js/modules/` | Ein Modul je Verhalten. `js/main.js` ordnet sie den Elementen zu |
| `js/scenes/` | Ein Hintergrund je Datei: Schleimpilz, See, Baum, Wiese |
| `js/lib/` | Der Schwarm als reine Rechnung (`flock.js`), schwingende Saiten (`string.js`), Suche, Editierdistanz, Tinten-Übergang |
| `demos/` | Die echten Projekte, laufen in Sandbox-iframes |

## Erweitern

- **Neues Projekt:** Eintrag in `content/projects.js` ergänzen, Bilder nach `assets/` legen. Projektliste und Suche übernehmen es.
- **Neue Station oder Kenntnis:** Eintrag in `content/stations.js` oder `content/skills.js`. Mit `in: ["viewlive"]` findet die Suche die Projekte zu einer Kenntnis.
- **Neuer Abschnitt:** Vorlage in `site/sections/` und CSS-Datei anlegen, beide in `site/page.js` eintragen.
- **Den Schwarm steuern:** Er richtet sich nach Attributen im HTML. `data-sky`: hier ist Platz zum Fliegen, mit `data-sky="away"` bleibt er über dem Bild. `data-calm`: Text, drum herum fliegen. `data-wire="0.4"`: Oberkante ist eine Saite zum Landen, die Zahl ist die Dichte. `data-flower`: als Sonnenblume landen.
- **Neuer Hintergrund:** Datei in `js/scenes/` anlegen und in `js/modules/scene.js` eintragen. Sie rechnet mit `step(pointer)` und zeichnet mit `draw(ctx)`. Im Abschnitt steht dann `<canvas class="scene" data-scene="name">`, Text und Suchwörter kommen in `content/scenes.js`.

Danach `npm run build` und `npm test`.

## Lokal starten

Nötig ist nur Node.js ab Version 22.

```bash
npm run dev        # http://localhost:8080
npm run build      # erzeugt index.html
npm test           # prüft Verweise, Bilder, Verknüpfungen, Suche und Regeln
npm run previews   # fotografiert die Projekte neu, braucht den laufenden Server
```

## Lizenzen

Schrift: Mona Sans, SIL Open Font License 1.1 (`assets/fonts/mona-sans-OFL.txt`). Hinweise zu den Demos stehen in `demos/*/NOTICE.txt` und unter `datenschutz.html#lizenzen`.
