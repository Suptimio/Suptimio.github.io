# suptimio.github.io

Meine Website: https://suptimio.github.io

## Technik

- HTML, CSS und JavaScript-Module, ohne Framework und ohne Build-Schritt
- Fünf Stränge zeichnen den Namen und laufen als Git-Graph durch die Seite: `js/lanes.js` rechnet die Linien, `js/strands.js` und `js/main.js` zeichnen sie als SVG
- Projekt-Demos in Sandbox-iframes, Content-Security-Policy
- GitHub Actions veröffentlicht die Seite und holt die neuesten Commits

## Lokal starten

Nötig ist nur Node.js ab Version 22.

```bash
npm run dev   # http://localhost:8080
npm test      # prüft die Geometrie der Linien
```

## Lizenzen

Schrift: Recursive, SIL Open Font License 1.1 (`assets/fonts/OFL.txt`). Hinweise zu den Demos stehen in `demos/*/NOTICE.txt` und unter `datenschutz.html#lizenzen`.
