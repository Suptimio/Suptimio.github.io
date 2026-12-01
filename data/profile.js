export const profile = {
  name: "Lukas Alischer",
  initials: "LA",
  handle: "suptimio.github.io",
  role: "Softwareentwickler",
  roleWords: [
    "Automatisierung für Everyday Tasks",
    "Projekte mit Liebe zum Detail",
    "Web-Apps",
    "Software, die lange hält",
    "Web-Games",
    "Long-term Maintainability",
    "VS-Code-Extensions",
    "Code, der auch morgen noch läuft",
    "Java-Plugins",
    "Lösungen, die mitwachsen",
    "Java & JavaFX",
    "Digitalisierung, die was bringt",
    "Clean Code",
  ],
  status: "Im Praxissemester · offen für Werkstudentenstellen",
  lead:
    "Ich studiere Software Engineering an der Hochschule Heilbronn und baue am liebsten Dinge, die man direkt ausprobieren kann: vom Markdown-Editor in VS Code bis zum Rätselspiel im Browser.",

  about: [
    "Ich bin Lukas und studiere Software Engineering an der Hochschule Heilbronn. Mich reizt Software, die man sofort ausprobieren kann, und Code, der auch in einem Jahr noch wartbar ist.",
    "Gerade bin ich im Praxissemester in der Softwareentwicklung bei [Mayer & Ott](https://mayerott.de) und arbeite nebenher als wissenschaftliche Hilfskraft an der Hochschule. Am liebsten begleite ich ein Projekt von der ersten Idee bis zum laufenden Betrieb und bleibe danach dran, um es Schritt für Schritt besser zu machen.",
    "Dabei arbeite ich gern im Team: Mit Scrum, Sprint Planning und User Stories habe ich in cross-funktionalen Teams gearbeitet, auch international und komplett auf Englisch. Ausgleich finde ich in Musik, Meditation und Strategiespielen mit Freunden, und wenn es abends ruhig wird, kommen mir oft die besten Ideen.",
  ],

  facts: [
    { label: "Studium", value: "Software Engineering (B.Sc.) · Hochschule Heilbronn" },
    { label: "Gerade", value: "Praxissemester in der Softwareentwicklung · Mayer & Ott" },
    { label: "Standort", value: "Heilbronn" },
    { label: "Sprachen", value: "Deutsch, Englisch (C1), Rumänisch (B1), Latinum" },
  ],

  timeline: [
    { when: "08/2026 – heute", what: "Praktikant in der Softwareentwicklung", where: "Mayer & Ott GbR · Praxissemester" },
    { when: "08/2025 – heute", what: "Wissenschaftliche Hilfskraft (HiWi)", where: "Hochschule Heilbronn · TechCampus" },
    { when: "05/2025 – 06/2025", what: "Nachhilfe in Scratch und Java", where: "Förderung durch Bildung – Sputnik e. V., für Kinder und Jugendliche" },
    { when: "03/2025 – 08/2025", what: "Mentoring und Betreuung von Studierenden", where: "Hochschule Heilbronn · TechCampus" },
    { when: "09/2024 – heute", what: "Studium Software Engineering (B.Sc.)", where: "Hochschule Heilbronn · TechCampus" },
    { when: "04/2024 – 08/2024", what: "Patiententransport", where: "SLK-Kliniken Heilbronn" },
    { when: "10/2023 – 04/2024", what: "Studium Physik (B.Sc.)", where: "Karlsruher Institut für Technologie (KIT)" },
    { when: "2015 – 2023", what: "Abitur", where: "Justinus-Kerner-Gymnasium, Heilbronn" },
  ],

  skills: [
    { group: "Sprachen", items: ["Java", "JavaScript", "TypeScript", "HTML & CSS", "Python", "SQL", "MATLAB"] },
    { group: "Frameworks & Web", items: ["React", "React Native", "Expo", "StyleX", "Tailwind CSS", "Web Components", "JavaFX", "JUnit", "VS Code API", "Canvas 2D", "Web Audio API", "WebAssembly"] },
    { group: "Tools & DevOps", items: ["Git", "GitLab CI", "GitHub Actions", "Gradle", "Vite", "esbuild", "pnpm", "PostgreSQL", "KI-Tools & AI-Agents"] },
    { group: "Methoden & Konzepte", items: ["Scrum", "TDD", "OOP", "MVVM", "Softwarearchitektur", "Clean Code", "UML & C4", "REST & GraphQL", "Testing", "Algorithmen & Graphen", "Lizenzen & Open Source"] },
  ],

  automation: {
    examples: [
      {
        icon: "branch",
        title: "Diese Seite",
        text: "Eine GitHub Action holt jeden Tag die öffentliche Aktivität, prüft die Daten und veröffentlicht die Seite neu. Skripte machen die Demos sandbox-fest und fotografieren die Vorschaubilder per Headless-Browser.",
        tag: "GitHub Actions",
      },
      {
        icon: "check",
        title: "KITE",
        text: "Jeder Push startet die Tests in der GitLab-CI und erzeugt einen JUnit-Report. Der Stand vom Hauptzweig wird automatisch als GitLab Page veröffentlicht.",
        tag: "GitLab CI",
      },
      {
        icon: "pen",
        title: "ViewLive",
        text: "Ein Befehl baut Webview (Vite) und Extension (esbuild), prüft Typen und Lint. Die Tests laufen automatisiert in einer echten VS-Code-Instanz.",
        tag: "vscode-test",
      },
      {
        icon: "gamepad",
        title: "BLACKOUT",
        text: "Digitales Lernen statt Arbeitsblatt: Binärzahlen, Logikgatter und Routing lernt man im Browser durch Ausprobieren, mit Hinweisen statt Frust.",
        tag: "Digitale Bildung",
      },
    ],
  },

  ticker: ["Automatisierung", "Digitalisierung", "Web-Apps", "Java & JavaFX", "CI/CD", "Scrum", "VS-Code-Extensions", "Clean Code", "Algorithmen", "Web Components", "TypeScript", "Web-Games", "Testing", "Open Source"],

  now: [
    { icon: "pen", title: "ViewLive", text: "WYSIWYG-Editor für erweitertes Markdown in VS Code: Tabellen, KaTeX-Mathe und Code direkt im Dokument bearbeiten, mit PDF-Export." },
    { icon: "briefcase", title: "Praxissemester", text: "Softwareentwicklung bei Mayer & Ott, daneben HiWi an der Hochschule Heilbronn." },
    { icon: "gamepad", title: "BLACKOUT", text: "Fertig und hier im Portfolio spielbar, als komplettes Spiel oder als einzelne Minigames." },
  ],

  contactText: "Fragen zu einem Projekt, eine Idee oder eine spannende Stelle? Schreib mir gerne.",
  contact: {
    email: "lukas.alischer04@gmail.com",
    github: "https://github.com/Suptimio",
    linkedin: "https://www.linkedin.com/in/Lukas-Alischer",
    cv: null,
  },

  github: {
    login: "Suptimio",
    richActiveDays: 40,
  },
};
