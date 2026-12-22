// JavaScript, das anders antwortet als erwartet. Das Ergebnis rechnet tools/build.mjs aus, es steht nirgends von Hand.
export const facts = [
  { code: "0.1 + 0.2", why: "Binär sind 0,1 und 0,2 unendlich lange Brüche, wie 1/3 im Dezimalsystem. Der Rechner muss runden, und das sieht man." },
  { code: "[10, 9, 1].sort()", why: "Ohne Vergleichsfunktion sortiert sort() nach Text, und „10“ steht im Alphabet vor „9“." },
  { code: '"b" + "a" + +"a" + "a"', why: "+\"a\" will aus dem Buchstaben eine Zahl machen. Das klappt nicht, also kommt NaN heraus." },
  { code: "typeof NaN", why: "NaN heißt „keine Zahl“, ist im Standard IEEE 754 aber ein Wert vom Typ Gleitkommazahl." },
  { code: "Math.max() < Math.min()", why: "Ohne Argumente startet max bei minus unendlich und min bei plus unendlich. So stimmt der erste Vergleich immer." },
  { code: "2 ** 53 === 2 ** 53 + 1", why: "Eine Gleitkommazahl hat 53 Bit für die Ziffern. Danach werden die Lücken zwischen ganzen Zahlen größer als 1." },
  { code: '"👩‍💻".length', why: "Das Emoji besteht aus Frau, unsichtbarem Verbinder und Laptop. Gezählt werden 16-Bit-Einheiten, nicht Zeichen." },
  { code: "new Date(2 ** 31 * 1000).toISOString()", why: "Ab dieser Sekunde passt die Unixzeit nicht mehr in 32 Bit mit Vorzeichen. Alte Systeme landen dann im Jahr 1901." },
];
