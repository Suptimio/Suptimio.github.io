// Was ohne mein Zutun läuft. trigger: was es auslöst. project: id aus projects.js
export const automations = [
  { when: "Alle drei Stunden", trigger: "17 */3 * * *", what: "Eine GitHub Action holt meine neuesten Commits, baut diese Website und veröffentlicht sie.", project: "website",
    link: { label: "Workflow ansehen", href: "https://github.com/Suptimio/Suptimio.github.io/blob/main/.github/workflows/pages.yml" } },
  { when: "Bei jedem Push", trigger: "git push", what: "GitLab CI lässt die Tests laufen und veröffentlicht den Hauptzweig.", project: "kite" },
  { when: "Auf einen Befehl", what: "Editor und Erweiterung werden gebaut, Typen und Stil geprüft. Die Tests laufen in einer echten VS-Code-Instanz.", project: "viewlive" },
  { when: "Auf einen Befehl", trigger: "npm run previews", what: "Ein Skript öffnet die Projekte in einem unsichtbaren Browser und fotografiert die Bilder für diese Seite.", project: "website" },
];
