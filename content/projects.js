// Ein Projekt je Eintrag. Neues Projekt: Eintrag ergänzen, Bilder nach assets/ legen, "npm run build".
// view, stratum: Szene davor und Schicht, die dort beginnt (site/view.js).
// repo: Name bei GitHub, dann stehen die letzten Commits dabei. shots: Bilder in assets/. demo: läuft auf der Seite im abgeschotteten iframe.
const POPUPS = "allow-scripts allow-popups allow-popups-to-escape-sandbox";

export const projects = [
  {
    id: "viewlive",
    title: "ViewLive",
    lead: "Markdown schreiben, ohne Sternchen und Rauten zu sehen.",
    text: "Normalerweise steht in VS Code links der Quelltext und rechts die Vorschau. ViewLive behält nur die Vorschau, und du schreibst direkt hinein, auch in Tabellen, Formeln und Code. Gespeichert wird weiter reines Markdown, Git merkt also keinen Unterschied. Fertige Dokumente gibt es als PDF.",
    from: "2026-11",
    repo: "ViewLive",
    facts: [
      ["Rolle", "Allein entwickelt"],
      ["Technik", "TypeScript, Tree-sitter als WebAssembly, KaTeX, Vite, esbuild"],
      ["Prüfung", "Typen, Lint und Tests in einer echten VS-Code-Instanz"],
    ],
    demo: { label: "Editor starten", src: "demos/viewlive/index.html", sandbox: `${POPUPS} allow-downloads`, allow: "clipboard-write", theme: true },
    shots: [
      { src: "viewlive-light.webp", dark: "viewlive-dark.webp", width: 1920, height: 1200, alt: "ViewLive mit einem geöffneten Dokument: Überschriften, ein Zitat und eine Tabelle, fertig formatiert." },
      { src: "viewlive-tabelle.webp", width: 1920, height: 1200, alt: "Weiter unten im Dokument: eine Tabelle, eine gesetzte Summenformel und ein Codeblock." },
      { src: "viewlive-mathe.webp", width: 1920, height: 1200, alt: "Dasselbe Dokument im dunklen Design mit Formel, farbigem Code und Aufgabenliste." },
    ],
    links: [
      { label: "Quellcode", href: "https://github.com/Suptimio/ViewLive" },
      { label: "Im eigenen Tab", href: "demos/viewlive/index.html" },
    ],
    keywords: "Markdown Editor Extension Erweiterung PDF",
  },
  {
    id: "kite",
    view: "ants", stratum: "sand",
    title: "KITE",
    lead: "Unfaire Gespräche üben, bevor sie wirklich stattfinden.",
    text: "Gründerinnen spielen Gespräche mit der Bank, der Presse oder den eigenen Eltern durch. Sie wählen Antworten, lernen diskriminierende Muster zu erkennen und bekommen am Schluss eine Auswertung. Die App gab es schon in Unity, im Software-Engineering-Labor haben wir sie fürs Web von Grund auf neu gebaut.",
    from: "2026-03",
    to: "2026-08",
    facts: [
      ["Rolle", "Teil eines internationalen, englischsprachigen Scrum-Teams, Sommersemester 2026"],
      ["Technik", "Web Components ohne Framework, eigener Router, Engine für Szenen aus JSON"],
      ["Prüfung", "GitLab CI testet jeden Push und veröffentlicht den Hauptzweig"],
    ],
    demo: { label: "App starten", src: "demos/kite/index.html", sandbox: POPUPS },
    shots: [
      { src: "kite.webp", width: 780, height: 1560, alt: "KITE auf dem Handy: Eine gezeichnete Figur begrüßt dich, darüber stehen drei Antworten zur Auswahl." },
      { src: "kite-bibliothek.webp", width: 780, height: 1560, alt: "Die Bibliothek: sechseckige Kacheln mit Geschichten wie „Kredit beantragen“ und „Investor überzeugen“." },
      { src: "kite-wissen.webp", width: 780, height: 1560, alt: "Der Bereich Wissen erklärt Biases im Gründungsprozess, mit Suche und aufklappbaren Themen." },
    ],
    links: [
      { label: "Offizielle App", href: "https://kite-app.de" },
      { label: "Forschungsprojekt", href: "https://www.hs-heilbronn.de/de/kite-II" },
      { label: "Im eigenen Tab", href: "demos/kite/index.html" },
    ],
    note: { text: "KITE ist ein Forschungsprojekt der Hochschule Heilbronn, hier läuft unser Stand aus dem Labor. Inhalte: Hochschule Heilbronn, Lab for Social Informatics,", link: { label: "CC BY-SA 4.0", href: "demos/kite/NOTICE.txt" } },
    keywords: "Visual Novel Gründerinnen Hochschule Labor Team HHN",
  },
  {
    id: "blackout",
    view: "metro", stratum: "lehm",
    title: "Blackout",
    lead: "Ein Sonnensturm hat das Internet ausgeschaltet. Du bist ein Datenpaket und machst es wieder an.",
    text: "Der Cyberspace ist eine Stadt ohne Strom, und jeder Stadtteil hat sein eigenes Problem: Hebel am Generator, die Binärzahlen sind, ein verschlüsseltes Archiv, ein Netz mit ausgefallenen Knoten. Vorwissen brauchst du keines. Eine Runde dauert 30 bis 45 Minuten, ab etwa 12 Jahren, allein oder zu viert.",
    from: "2026-10",
    facts: [
      ["Rolle", "Zu zweit mit Kevin Ganske, Kurs „MINT-Spiele entwickeln“, Wintersemester 2026/27"],
      ["Technik", "JavaScript, SVG und Canvas, Klang über Web Audio"],
      ["Algorithmik", "Dijkstra prüft, ob dein Weg durchs Netz der schnellste ist"],
    ],
    demo: { label: "Spiel starten", src: "demos/blackout/index.html", sandbox: "allow-scripts" },
    shots: [
      { src: "blackout.webp", width: 1920, height: 1200, alt: "Startbildschirm von Blackout: der Titel in Leuchtschrift vor einer dunklen Stadt." },
      { src: "blackout-karte.webp", width: 1920, height: 1200, alt: "Die Netzkarte im Spiel mit sechs Sektoren, rechts erklärt die Systemroutine ARIA den nächsten Schritt." },
    ],
    links: [
      { label: "Anleitung", href: "demos/blackout/material/anleitung.html" },
      { label: "Präsentation (PDF)", href: "demos/blackout/material/blackout-zwischenpraesentation.pdf" },
      { label: "Im eigenen Tab", href: "demos/blackout/index.html" },
    ],
    keywords: "Spiel Game Browser Rätsel MINT",
  },
  {
    id: "website",
    view: "relics", stratum: "ton",
    title: "Diese Website",
    lead: "Man kann sie in sich selbst öffnen. Und darin noch einmal.",
    text: "Projekte, Werdegang, Suche und der Lebenslauf zum Drucken kommen aus denselben kleinen Dateien. Ändere ich dort eine Zeile, stimmt sie überall. Es gibt kein Framework und keine Pakete, auch die Welt dahinter ist selbst geschrieben, aus kleinen Szenen, die über Wetter und Ereignisse zusammenhängen.",
    from: "2026-12",
    facts: [
      ["Rolle", "Eigenes Projekt, gebaut mit KI-Agenten"],
      ["Technik", "JavaScript-Module, Canvas, View Transitions, Node.js"],
      ["Prüfung", "Ein Test baut die Seite und prüft Verweise, Suche, Ameisen, Seile und die Ketten der Ereignisse"],
    ],
    demo: { label: "Website in der Website öffnen", src: "index.html", sandbox: `${POPUPS} allow-modals`, allow: "clipboard-write", nested: true },
    shots: [
      { src: "website-light.webp", dark: "website-dark.webp", width: 1920, height: 1200, alt: "Diese Website, wie du sie gerade vor dir hast, noch einmal in klein." },
    ],
    links: [{ label: "Quellcode", href: "https://github.com/Suptimio/Suptimio.github.io" }],
    keywords: "Portfolio Homepage Statisch",
  },
];
