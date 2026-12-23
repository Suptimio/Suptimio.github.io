import { draw, jump, react, seed, steer, swing } from "../js/lib/rules.js";

// Ein Bild je Eintrag. rule: die Funktion, die wirklich läuft und als Code daneben steht. Gezeichnet wird in js/pictures/<id>.js.
// params: Zahlen im Code, an denen man ziehen kann. from: Startwert, von dem die Zahl beim ersten Ansehen losläuft. text: true macht daraus ein Textfeld.
// layout: band (volle Breite) | left | right (Bild links oder rechts neben dem Text)
export const pictures = [
  {
    id: "fourier",
    title: "Mein Name aus Kreisen",
    about: "Jede geschlossene Linie lässt sich aus Kreisen zusammensetzen, die sich gleichmäßig drehen. Das geht auf Joseph Fourier zurück, 1822. Mit einem Kreis ist jeder Buchstabe ein Ei, mit vierzig kannst du ihn lesen.",
    hint: "Zieh an der Zahl oder schreib deinen eigenen Namen hinein.",
    alt: "Der Name wird von vielen ineinander sitzenden, rotierenden Kreisen gezeichnet.",
    rule: draw,
    params: [
      { name: "text", label: "Text, der gezeichnet wird", value: "Lukas Alischer", text: true },
      { name: "circles", label: "Kreise je Linie", value: 40, min: 1, max: 120, step: 1, from: 1 },
    ],
    keywords: "Fourier Epizykel Name Mathematik",
  },
  {
    id: "pattern",
    layout: "band",
    title: "Zwei Stoffe, die sich fressen",
    about: "Der eine wächst nach, der andere frisst ihn und zerfällt. Mehr passiert nicht, trotzdem entstehen Flecken und Labyrinthe wie auf einem Kugelfisch. Dass so Tierfelle zu ihrem Muster kommen könnten, hat Alan Turing 1952 vorgeschlagen.",
    hint: "Mal mit dem Zeiger hinein. Kleine Änderungen an den Zahlen machen aus Streifen Punkte.",
    alt: "Ein Muster aus Streifen und Flecken wächst langsam über die ganze Breite.",
    rule: react,
    params: [
      { name: "feed", label: "Nachwachsen", value: 0.037, min: 0.018, max: 0.062, step: 0.0005 },
      { name: "kill", label: "Zerfall", value: 0.06, min: 0.05, max: 0.066, step: 0.0005 },
    ],
    keywords: "Turing Gray-Scott Reaktion Diffusion Simulation Zellen",
  },
  {
    id: "flower",
    layout: "left",
    title: "Der Winkel der Sonnenblume",
    about: "Jeder Kern sitzt 137,5 Grad weiter als der vorige und ein kleines Stück weiter außen. Bei genau diesem Winkel bleibt nirgends eine Lücke. Ein Zehntelgrad daneben, und die Blüte zerfällt in Speichen.",
    hint: "Zieh langsam am Winkel, mit Umschalt geht es feiner.",
    alt: "Punkte in der Anordnung einer Sonnenblume.",
    rule: seed,
    params: [
      { name: "angle", label: "Winkel in Grad", value: 137.508, min: 136, max: 139, step: 0.001, from: 136.4 },
      { name: "seeds", label: "Kerne", value: 1100, min: 50, max: 2000, step: 10 },
    ],
    keywords: "Goldener Winkel Schnitt Phyllotaxis Fibonacci Spirale",
  },
  {
    id: "pendulum",
    layout: "right",
    title: "Sechzig Pendel, fast gleich",
    about: "Alle sechzig starten an derselben Stelle, auf ein paar Tausendstel genau. Ein paar Sekunden lang sehen sie aus wie ein einziges, dann geht jedes seinen eigenen Weg. Das ist Chaos: Alles ist berechenbar und trotzdem nicht vorherzusagen.",
    hint: "Greif die Pendel und lass sie los.",
    alt: "Sechzig Doppelpendel schwingen erst gemeinsam und fächern sich dann auf.",
    rule: swing,
    params: [{ name: "apart", label: "Unterschied beim Start", value: 0.004, min: 0.001, max: 0.3, step: 0.001 }],
    keywords: "Chaos Doppelpendel Physik Schmetterlingseffekt Runge-Kutta",
  },
  {
    id: "attractor",
    layout: "band",
    title: "Ein Punkt springt zwanzig Millionen Mal",
    about: "Vier Zahlen sagen, wohin ein Punkt als Nächstes springt. Wo er oft landet, wird es heller. Was dabei herauskommt, sieht man der Formel nicht an, man muss es ausrechnen. Erfunden hat sie Clifford Pickover.",
    hint: "Zieh im Bild oder an den Zahlen.",
    alt: "Feine, geschwungene Schleier aus Millionen Punkten.",
    rule: jump,
    params: [
      { name: "a", label: "a", value: -1.4, min: -2, max: 2, step: 0.01 },
      { name: "b", label: "b", value: 1.6, min: -2, max: 2, step: 0.01 },
      { name: "c", label: "c", value: 1, min: -1.5, max: 1.5, step: 0.01 },
      { name: "d", label: "d", value: 0.7, min: -1.5, max: 1.5, step: 0.01 },
    ],
    keywords: "Attraktor Clifford Pickover Chaos Iteration",
  },
  {
    id: "swarm",
    layout: "band",
    title: "Ein Schwarm ohne Anführer",
    about: "Jeder Vogel achtet nur auf seine sieben nächsten Nachbarn, bei echten Staren sind es ungefähr so viele. Drei Regeln reichen: nicht zu nah, gleiche Richtung, zusammenbleiben. Einen Schwarm hat niemand programmiert, er entsteht. Die Regeln stammen von Craig Reynolds, 1987.",
    hint: "Flieg mit dem Zeiger hinein. Setz align auf 0 und schau, was fehlt.",
    alt: "Ein Schwarm aus kleinen Pfeilen fliegt gemeinsam.",
    rule: steer,
    params: [
      { name: "apart", label: "Abstand", value: 1, min: 0, max: 4, step: 0.1 },
      { name: "align", label: "Gleiche Richtung", value: 1, min: 0, max: 3, step: 0.1 },
      { name: "together", label: "Zusammenhalt", value: 1, min: 0, max: 3, step: 0.1 },
    ],
    keywords: "Boids Vögel Fische Simulation Reynolds",
  },
];
