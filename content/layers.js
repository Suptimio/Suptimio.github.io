// Die Ebenen der Karte. id: Name in js/map/draw.js und js/modules/map.js. how: wie sie entsteht.
export const layers = [
  { id: "relief", title: "Sonne und Schatten", how: "Dein Zeiger ist die Sonne. Hell wird, was sich zu ihr neigt.", keywords: "Relief Licht Perlin Rauschen Gelände" },
  { id: "lines", title: "Höhenlinien", how: "Alle 40 Meter eine Linie, gefunden mit Marching Squares.", keywords: "Marching Squares Isolinien" },
  { id: "water", title: "Fluss", how: "Sucht sich die tiefsten Täler bis zum Meer.", keywords: "Wasser Quelle Dijkstra" },
  { id: "trail", title: "Wanderweg und Bahn", how: "A* wählt die Strecke mit den wenigsten Höhenmetern.", keywords: "A* Stern Pfadsuche Zug Route" },
  { id: "forest", title: "Wald", how: "Jeder Baum rückt in seinem Feld zufällig zur Seite.", keywords: "Bäume Raster Zufall" },
  { id: "houses", title: "Häuser", how: "Bauland wird geteilt, bis genau ein Haus darauf passt.", keywords: "Orte Rekursion Teilung" },
];
