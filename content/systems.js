// Der Aufbau jedes Projekts. Eine Station je Baustein, row 1 liegt an der Hauptstrecke, row 2 am Seitengleis.
// lines: Zeilen Code. path: liegt der Code in diesem Repository, zählt tools/build.mjs selbst.
// flow: der Weg, den der Zug fährt. at ist die Station, an der er hält.
export const LINES_PER_DOT = 20;

export const systems = {
  viewlive: {
    title: "Der Weg eines Buchstabens",
    // Gezählt am 21.12.2026 in github.com/Suptimio/ViewLive, Stand 6927abe
    modules: [
      { id: "editor", name: "Eingabe", files: "editor.ts, selection.ts", lines: 1011, row: 1 },
      { id: "markdown", name: "Parser", files: "markdown.ts", lines: 1038, row: 1 },
      { id: "preview", name: "Darstellung", files: "vdom.ts, preview.ts", lines: 741, row: 1 },
      { id: "host", name: "Brücke", files: "host/", lines: 170, row: 1 },
      { id: "extension", name: "VS Code", files: "extension.ts", lines: 554, row: 1 },
      { id: "tools", name: "Werkzeuge", files: "actions/, ui/, paper/", lines: 1449, row: 2 },
      { id: "extras", name: "Formeln, Diagramme, Links", files: "math.ts, mermaid.ts, links.ts …", lines: 1440, row: 2 },
      { id: "export", name: "PDF-Export", files: "export/", lines: 230, row: 2 },
    ],
    flow: {
      label: "Buchstaben losschicken",
      steps: [
        { at: "editor", text: "Der Editor liest den neuen Text und merkt sich, wo der Cursor steht." },
        { at: "markdown", text: "Tree-sitter zerlegt das Markdown. Absätze ohne Änderung behalten ihr altes Ergebnis." },
        { at: "preview", text: "Nur geänderte Stellen werden neu gezeichnet, der Cursor bleibt stehen." },
        { at: "host", text: "Nach 100 ms Tipppause geht der Text als Nachricht an VS Code, zusammen mit der Fassung davor." },
        { at: "extension", text: "Passt die Fassung davor noch zur Datei, wird sie ersetzt. Sonst bekommt der Editor den neueren Stand." },
      ],
    },
    decision: {
      what: "Die Markdown-Datei bleibt das Original. Editor und VS Code laufen getrennt und schicken sich nur Nachrichten.",
      gain: "Speichern, Rückgängig und Git funktionieren wie bei jeder anderen Datei.",
      price: "Bei jeder Änderung muss geprüft werden, ob die Datei inzwischen jemand anderes geändert hat.",
    },
  },
  kite: {
    title: "Der Weg einer Antwort",
    modules: [
      { id: "components", name: "Komponenten", files: "components/", path: "demos/kite/js/components", row: 1 },
      { id: "screens", name: "Bildschirme", files: "screens/", path: "demos/kite/js/screens", row: 1 },
      { id: "services", name: "Dienste", files: "services/", path: "demos/kite/js/services", row: 1 },
      { id: "router", name: "Router", files: "router.js", path: "demos/kite/js/router.js", row: 2 },
      { id: "utils", name: "Skalierung und Gesten", files: "utils/", path: "demos/kite/js/utils", row: 2 },
      { id: "config", name: "Figuren und Szenen", files: "config/", path: "demos/kite/js/config", row: 2 },
    ],
    flow: {
      label: "Antwort losschicken",
      steps: [
        { at: "components", text: "Ein Antwortknopf meldet nur, dass er gewählt wurde. Was das bedeutet, weiß er nicht." },
        { at: "screens", text: "Der Spielbildschirm nimmt die Meldung an und gibt sie weiter." },
        { at: "services", text: "Der Dienst für Geschichten springt zur passenden Stelle und liest, was als Nächstes passiert." },
        { at: "screens", text: "Aus dem neuen Zustand entsteht die Szene: Figur, Ausdruck, Ton." },
        { at: "components", text: "Die Dialogbox zeigt den nächsten Satz." },
      ],
    },
    decision: {
      what: "Kein Framework. Jeder Bildschirm und jeder Knopf ist eine eigene Web Component.",
      gain: "Der Browser versteht alles direkt, und jeder Teil lässt sich für sich ändern.",
      price: "Router, Zustand und Skalierung mussten wir selbst schreiben.",
    },
  },
  blackout: {
    title: "Der Weg eines gelösten Rätsels",
    modules: [
      { id: "puzzles", name: "Sechs Rätsel", files: "puzzles/", path: "demos/blackout/js/puzzles", row: 1 },
      { id: "main", name: "Spielsteuerung", files: "main.js", path: "demos/blackout/js/main.js", row: 1 },
      { id: "storage", name: "Spielstand", files: "storage.js", path: "demos/blackout/js/storage.js", row: 1 },
      { id: "background", name: "Stadt", files: "background.js", path: "demos/blackout/js/background.js", row: 1 },
      { id: "ui", name: "Dialoge", files: "ui.js", path: "demos/blackout/js/ui.js", row: 2 },
      { id: "audio", name: "Klang", files: "audio.js", path: "demos/blackout/js/audio.js", row: 2 },
      { id: "characters", name: "Figuren", files: "characters.js", path: "demos/blackout/js/characters.js", row: 2 },
    ],
    flow: {
      label: "Lösung losschicken",
      steps: [
        { at: "puzzles", text: "Im Netzwerk-Rätsel rechnet Dijkstra den schnellsten Weg aus und vergleicht ihn mit dem gewählten." },
        { at: "main", text: "Stimmt er, meldet das Rätsel nur: gelöst. Die Steuerung schaltet den nächsten Sektor frei." },
        { at: "storage", text: "Der Spielstand wird im Browser gespeichert." },
        { at: "background", text: "In der Stadt gehen mehr Lichter an." },
      ],
    },
    decision: {
      what: "Jedes Rätsel ist ein Objekt mit denselben Funktionen, etwa mount und unmount.",
      gain: "Die Steuerung kennt kein Rätsel im Einzelnen. Ein neues ist eine Datei und ein Eintrag in der Reihenfolge.",
      price: "Jedes Rätsel baut seine Oberfläche selbst auf, Kopfzeile und Status stehen dadurch mehrfach im Code.",
    },
  },
  website: {
    title: "Der Weg einer Änderung",
    modules: [
      { id: "fetch", name: "Commits holen", files: "fetch-github.mjs", path: "tools/fetch-github.mjs", row: 1 },
      { id: "content", name: "Inhalte", files: "content/", path: "content", row: 1 },
      { id: "site", name: "Vorlagen", files: "site/", path: "site", row: 1 },
      { id: "check", name: "Prüfung", files: "check.mjs", path: "tools/check.mjs", row: 1 },
      { id: "pages", name: "Veröffentlichung", files: "pages.yml", path: ".github/workflows/pages.yml", row: 1 },
      { id: "js", name: "Punkte, Suche, Demos", files: "js/", path: "js", row: 2 },
      { id: "css", name: "Gestaltung", files: "css/", path: "css", row: 2 },
    ],
    flow: {
      label: "Änderung losschicken",
      steps: [
        { at: "fetch", text: "Bei jedem Push und alle drei Stunden holt eine GitHub Action die neuesten Commits." },
        { at: "content", text: "Alle Inhalte liegen als Daten vor, auch dieser Satz." },
        { at: "site", text: "Ein Skript setzt daraus fertiges HTML zusammen." },
        { at: "check", text: "Fehlt ein Bild, zeigt ein Verweis ins Leere oder findet die Suche das Falsche, ist hier Schluss." },
        { at: "pages", text: "Nur wenn alles stimmt, geht die Seite online." },
      ],
    },
    decision: {
      what: "Ein eigenes kleines Bauskript statt eines Frameworks.",
      gain: "Keine Pakete, die veralten. Der Browser bekommt fertiges HTML.",
      price: "Was ein Framework mitbringt, etwa automatisch passende Bildgrößen, fehlt.",
    },
  },
};
