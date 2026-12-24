# suptimio.github.io

Meine Website: https://suptimio.github.io

HTML, CSS und JavaScript-Module, ohne Framework und ohne Pakete. `tools/build.mjs` baut aus den Daten in `content/` und den Vorlagen in `site/` die fertige `index.html`.

## Aufbau

| Ordner | Inhalt |
| --- | --- |
| `content/` | Alle Inhalte als Daten: Profil, Projekte, Werdegang, Kenntnisse, Automatisierungen, Fundstücke, Ketten der Welt |
| `site/` | Vorlagen, eine Datei je Abschnitt. Die Reihenfolge steht in `site/page.js` |
| `css/` | Eine Datei je Abschnitt, Farben und Schrift in `base.css` |
| `js/modules/` | Ein Modul je Verhalten. `js/main.js` ordnet sie den Elementen zu |
| `js/world/` | Die Welt als reine Rechnung: Ereignisse, Wetter, Schwarm, Seil, Baum, Ameisen, kürzeste Wege. In `scenes/` malt je eine Datei einen Ort. `js/modules/world.js` setzt alles zusammen |
| `js/lib/` | Suche, Editierdistanz, Tinten-Übergang |
| `demos/` | Die echten Projekte, laufen in Sandbox-iframes |

## Erweitern

- **Neues Projekt:** Eintrag in `content/projects.js` ergänzen, Bilder nach `assets/` legen. Projektliste und Suche übernehmen es.
- **Neue Station oder Kenntnis:** Eintrag in `content/stations.js` oder `content/skills.js`. Mit `in: ["viewlive"]` findet die Suche die Projekte zu einer Kenntnis.
- **Neuer Abschnitt:** Vorlage in `site/sections/` und CSS-Datei anlegen, beide in `site/page.js` eintragen.
- **Neue Kette:** Zeile in `content/chains.js`, etwa `{ when: "zug", then: "welle", after: 60 }`. Die Knöpfe auf der Seite zeigen sie von selbst.
- **Neues Fundstück:** Eintrag in `content/finds.js`, Zeichnung in `site/relics.js`.
- **Neue Szene:** Datei in `js/world/scenes/` mit `paint` (steht still, wird einmal gemalt), `step` und `draw` (lebt) und `poke` (antippen), alle freiwillig. In `scenes/index.js` eintragen. `world.on("regen", …)` hört zu, `world.emit("welle")` ruft aus.
- **Die Welt steuern:** Sie liest Attribute aus dem HTML. `data-stratum`: hier beginnt eine Schicht. `data-scene`: Platz für eine Szene. `data-flat`: Text, dem weicht alles aus. `data-perch`: auf diesen Buchstaben sitzen Vögel. `data-trigger`: Knopf, der ein Ereignis auslöst.
- **Farben der Welt:** `css/world.css`, alle Variablen mit `--w-`, einmal hell und einmal dunkel.

Danach `npm run build` und `npm test`.

## Lokal starten

Nötig ist nur Node.js ab Version 22.

```bash
npm run dev        # http://localhost:8080
npm run build      # erzeugt index.html
npm test           # prüft Verweise, Bilder, Verknüpfungen, Suche und Welt
npm run previews   # fotografiert die Projekte neu, braucht den laufenden Server
```

## Lizenzen

Schrift: Recursive, SIL Open Font License 1.1 (`assets/fonts/recursive-OFL.txt`). Hinweise zu den Demos stehen in `demos/*/NOTICE.txt` und unter `datenschutz.html#lizenzen`.
