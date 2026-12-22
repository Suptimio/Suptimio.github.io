# suptimio.github.io

Meine Website: https://suptimio.github.io

## Technik

- HTML, CSS und JavaScript-Module, ohne Framework und ohne Build-Schritt
- Ein kleines Programm liest acht Zettel und sortiert sie zum Lebenslauf: `js/read.js` erkennt Zeit, Tätigkeit und Ort, `js/main.js` zeigt jeden Schritt an. Dieselben Regeln lesen im Kontaktbereich die Nachricht mit
- Projekt-Demos in Sandbox-iframes, Content-Security-Policy
- GitHub Actions veröffentlicht die Seite und holt die neuesten Commits

## Lokal starten

Nötig ist nur Node.js ab Version 22.

```bash
npm run dev   # http://localhost:8080
npm test      # prüft, ob alle Zettel und Nachrichten richtig gelesen werden
```

## Lizenzen

Schriften: Martian Mono, Hanken Grotesk und Reenie Beanie, alle SIL Open Font License 1.1 (`assets/fonts/*-OFL.txt`). Hinweise zu den Demos stehen in `demos/*/NOTICE.txt` und unter `datenschutz.html#lizenzen`.
