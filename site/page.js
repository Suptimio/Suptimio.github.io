import { html } from "./html.js";
import { algorithms } from "./sections/algorithms.js";
import { automation } from "./sections/automation.js";
import { contact, footer } from "./sections/contact.js";
import { facts } from "./sections/facts.js";
import { header } from "./sections/header.js";
import { hero } from "./sections/hero.js";
import { projectList } from "./sections/projects.js";
import { search } from "./sections/search.js";
import { timeline } from "./sections/timeline.js";

// Reihenfolge der Abschnitte. Neuer Abschnitt: Datei in sections/ anlegen, hier eintragen, CSS-Datei in STYLES ergänzen.
const SECTIONS = [hero, timeline, projectList, algorithms, facts, automation, contact];
export const STYLES = ["base", "header", "hero", "timeline", "projects", "algorithms", "facts", "automation", "contact", "search", "print"];

const TITLE = "Lukas Alischer, Softwareentwickler aus Heilbronn";
const DESCRIPTION = "Lukas Alischer studiert Software Engineering an der Hochschule Heilbronn. Projekte zum Ausprobieren, Algorithmen mit einer Aufgabe und ein Name, der lebt.";
const URL = "https://suptimio.github.io/";
const CSP = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-src 'self'; worker-src 'none'; object-src 'none'; base-uri 'self'; form-action 'none'";

// icon: steckt direkt in der Seite, damit der Tab es nie nachladen muss.
// modules: Pfade aller Module, damit der Browser sie gleichzeitig lädt statt eins nach dem anderen.
export const page = ({ modules, icon, ...content }) => html`<!doctype html>
<!-- Erzeugt von tools/build.mjs aus content/ und site/. Nicht von Hand ändern. -->
<html lang="de" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta http-equiv="Content-Security-Policy" content="${CSP}">
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <meta name="color-scheme" content="light dark">
  <meta name="theme-color" content="#f3f6f4">
  <title>${TITLE}</title>
  <meta name="description" content="${DESCRIPTION}">
  <link rel="canonical" href="${URL}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="de_DE">
  <meta property="og:url" content="${URL}">
  <meta property="og:title" content="${TITLE}">
  <meta property="og:description" content="${DESCRIPTION}">
  <meta property="og:image" content="${URL}assets/share.png">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="${icon}" type="image/svg+xml">
  ${["hubot-sans", "geist-mono"].map((name) => html`<link rel="preload" href="assets/fonts/${name}.woff2" as="font" type="font/woff2" crossorigin>
  `)}  ${STYLES.map((name) => html`<link rel="stylesheet" href="css/${name}.css">
  `)}${modules.map((path) => html`<link rel="modulepreload" href="${path}">
  `)}<script src="js/theme.js"></script>
  <script type="module" src="js/main.js"></script>
</head>
<body>
  <a class="skip" href="#inhalt">Zum Inhalt springen</a>
${header(content)}
  <main id="inhalt">${SECTIONS.map((section) => section(content))}
  </main>
${footer(content)}
${search(content)}
</body>
</html>
`;
