# Willkommen bei ViewLive 👋

Das hier ist das **echte Webview** der VS-Code-Extension, nur im Browser statt in VS Code. Klick irgendwo hinein und schreib los: Markdown wird *während des Tippens* gerendert.

> Tipp: Oben rechts kannst du zwischen hell und dunkel wechseln, Style-Profile ausprobieren oder das Dokument als **PDF exportieren**.

## Tabellen, die man anfassen kann

| Feature            | Status | Wo?            |
| ------------------ | :----: | -------------- |
| Live-Rendering     |   ✅   | überall        |
| Tabellen editieren |   ✅   | `+` / `-` Rand |
| KaTeX-Mathe        |   ✅   | `$…$`          |
| PDF-Export         |   ✅   | Toolbar        |

## Mathe

Inline: $E = mc^2$, und als Block:

$$
\sum_{i=1}^{n} i = \frac{n(n+1)}{2}
$$

Preise bleiben Text: 10$ und 20$ werden nicht als Formel erkannt.

## Code mit Syntax-Farben

```ts
type User = { name: string };

function greet(user: User): string {
  return `Hi ${user.name}`; // Hover zeigt Sprache + Kopieren
}
```

## Listen & Aufgaben

- [x] Markdown direkt bearbeiten
- [x] Änderungen landen als Markdown in der Datei
- [ ] Deine Idee hier eintragen …

1. Datei in VS Code öffnen
2. ViewLive als Editor wählen
3. Einfach schreiben

---

Änderungen in dieser Demo bleiben nur in diesem Tab. Quellcode: [github.com/Suptimio/ViewLive](https://github.com/Suptimio/ViewLive)
