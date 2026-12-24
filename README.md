# suptimio.github.io

Meine Website: https://suptimio.github.io

HTML, CSS und JavaScript-Module, ohne Framework und ohne Pakete. `tools/build.mjs` baut aus den Daten in `content/` und den Vorlagen in `site/` die fertige `index.html`.

## Aufbau

| Ordner | Inhalt |
| --- | --- |
| `content/` | Alle Inhalte als Daten: Profil, Projekte, Werdegang, Kenntnisse, Automatisierungen, Ebenen der Karte |
| `site/` | Vorlagen, eine Datei je Abschnitt. Die Reihenfolge steht in `site/page.js` |
| `css/` | Eine Datei je Abschnitt, Farben und Schrift in `base.css` |
| `js/modules/` | Ein Modul je Verhalten. `js/main.js` ordnet sie den Elementen zu |
| `js/map/` | Die Landkarte als reine Rechnung: Rauschen, Gelände, Höhenlinien, Wegsuche, Orte, Licht. `js/modules/map.js` setzt sie zusammen |
| `js/lib/` | Suche, Editierdistanz, Tinten-Übergang |
| `demos/` | Die echten Projekte, laufen in Sandbox-iframes |

## Erweitern

- **Neues Projekt:** Eintrag in `content/projects.js` ergänzen, Bilder nach `assets/` legen. Projektliste und Suche übernehmen es.
- **Neue Station oder Kenntnis:** Eintrag in `content/stations.js` oder `content/skills.js`. Mit `in: ["viewlive"]` findet die Suche die Projekte zu einer Kenntnis.
- **Neuer Abschnitt:** Vorlage in `site/sections/` und CSS-Datei anlegen, beide in `site/page.js` eintragen.
- **Die Karte steuern:** Sie liest Attribute aus dem HTML. `data-flat`: Text, hier wird es eben und kein Weg läuft durch. `data-peak`: dieses Wort wird ein Gebirge. `data-stop`: Halt am Wanderweg. `data-town`: Ort. `data-rail`: hier fährt der Zug. `data-spring`: Quelle des Flusses. `data-coast`: ab hier ist Meer.
- **Farben der Karte:** Linien, Bäume und Häuser in `css/map.css`, Gelände in `js/map/relief.js`.

Danach `npm run build` und `npm test`.

## Lokal starten

Nötig ist nur Node.js ab Version 22.

```bash
npm run dev        # http://localhost:8080
npm run build      # erzeugt index.html
npm test           # prüft Verweise, Bilder, Verknüpfungen, Suche und Karte
npm run previews   # fotografiert die Projekte neu, braucht den laufenden Server
```

## Lizenzen

Schrift: Archivo, SIL Open Font License 1.1 (`assets/fonts/archivo-OFL.txt`). Hinweise zu den Demos stehen in `demos/*/NOTICE.txt` und unter `datenschutz.html#lizenzen`.
