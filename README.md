# suptimio.github.io

Meine Website: https://suptimio.github.io

## Technik

- HTML, CSS und JavaScript-Module, ohne Framework und ohne Build-Schritt
- Klangfiguren nach Ernst Chladni: `js/grains.js` rechnet die Sandkörner, `js/plate.js` zeichnet sie mit WebGL 2
- Projekt-Demos in Sandbox-iframes, Content-Security-Policy
- GitHub Actions veröffentlicht die Seite und holt die neuesten Commits

## Lokal starten

Nötig ist nur Node.js ab Version 22.

```bash
npm run dev   # http://localhost:8080
npm test      # prüft die Sand-Simulation
```

## Lizenzen

Schrift: Archivo, SIL Open Font License 1.1 (`assets/fonts/OFL.txt`). Hinweise zu den Demos stehen in `demos/*/NOTICE.txt` und unter `datenschutz.html#lizenzen`.
