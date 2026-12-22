# suptimio.github.io

Meine Website: https://suptimio.github.io

HTML, CSS und JavaScript-Module, ohne Framework und ohne Pakete. `tools/build.mjs` baut aus den Daten in `content/` und den Vorlagen in `site/` die fertige `index.html`.

## Aufbau

| Ordner | Inhalt |
| --- | --- |
| `content/` | Alle Inhalte als Daten: Profil, Projekte, Werdegang, Kenntnisse, Automatisierungen, Algorithmen, Fun Facts |
| `site/` | Vorlagen, eine Datei je Abschnitt. Die Reihenfolge steht in `site/page.js` |
| `css/` | Eine Datei je Abschnitt, Farben und Schrift in `base.css` |
| `js/modules/` | Ein Modul je Verhalten. `js/main.js` ordnet sie den Elementen zu |
| `js/lib/` | Suche, Editierdistanz, Sortierverfahren, Game of Life, Zeitrechnung, Tinten-Übergang |
| `demos/` | Die echten Projekte, laufen in Sandbox-iframes |

## Erweitern

- **Neues Projekt:** Eintrag in `content/projects.js` ergänzen, Bilder nach `assets/` legen. Zeitachse, Projektliste und Suche übernehmen es.
- **Neue Station oder Kenntnis:** Eintrag in `content/stations.js` oder `content/skills.js`. Mit `in: ["viewlive"]` wird eine Kenntnis mit einem Projekt verknüpft.
- **Neuer Fun Fact:** Ausdruck und Erklärung in `content/facts.js`. Das Ergebnis rechnet das Bauskript aus.
- **Neuer Abschnitt:** Vorlage in `site/sections/` und CSS-Datei anlegen, beide in `site/page.js` eintragen.

Danach `npm run build` und `npm test`.

## Lokal starten

Nötig ist nur Node.js ab Version 22.

```bash
npm run dev        # http://localhost:8080
npm run build      # erzeugt index.html
npm test           # prüft Verweise, Bilder, Verknüpfungen, Suche und Algorithmen
npm run previews   # fotografiert die Projekte neu, braucht den laufenden Server
```

## Lizenzen

Schriften: Hubot Sans und Geist Mono, SIL Open Font License 1.1 (`assets/fonts/*-OFL.txt`). Hinweise zu den Demos stehen in `demos/*/NOTICE.txt` und unter `datenschutz.html#lizenzen`.
