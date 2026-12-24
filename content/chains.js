// Wer löst was aus? when passiert, nach after Bildern (60 je Sekunde) passiert then.
// Daraus lebt die Welt (js/world/bus.js), und die Knöpfe auf der Seite zeigen dieselben Ketten.
export const chains = [
  { when: "wind", then: "strom", after: 60 },
  { when: "strom", then: "pumpe", after: 80 },
  { when: "pumpe", then: "wolke", after: 110 },
  { when: "wolke", then: "regen", after: 90 },
  { when: "regen", then: "bluete", after: 150 },
  { when: "bluete", then: "tropfen", after: 120 },
  { when: "tropfen", then: "welle", after: 70 },
  { when: "blitz", then: "ausfall", after: 8 },
  { when: "blitz", then: "vogel", after: 1 },
  { when: "ausfall", then: "licht", after: 200 },
  { when: "beben", then: "kristall", after: 20 },
  { when: "beben", then: "vogel", after: 30 },
  { when: "kristall", then: "blasen", after: 40 },
  { when: "blasen", then: "welle", after: 160 },
];
export const events = {
  wind: "Wind", strom: "Strom", pumpe: "Pumpe", wolke: "Wolke", regen: "Regen", bluete: "Blüten", tropfen: "Tropfen", welle: "Wellen",
  blitz: "Blitz", ausfall: "Stromausfall", licht: "Licht an", beben: "Beben", kristall: "Kristalle", blasen: "Blasen",
  zug: "Zug", ubahn: "U-Bahn", vogel: "Vögel", ameisen: "Ameisen",
};
// Damit fängt jemand an. how: was man statt des Knopfs auch tun kann.
export const triggers = [
  { id: "wind", title: "Wind machen", how: "Oder den Zeiger schnell bewegen.", keywords: "Windrad Strom Zug" },
  { id: "regen", title: "Regnen lassen", how: "Oder eine Wolke antippen.", keywords: "Wolke Wurzeln Blumen" },
  { id: "blitz", title: "Blitz", how: "Er trifft gern den Drachen.", keywords: "Gewitter Stromausfall" },
  { id: "beben", title: "Beben", how: "Oder ganz unten den Kern antippen.", keywords: "Erdkern Kristalle Blasen" },
];
