import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { NOTES, WAS, WO, ZEIT, automatisiere, readMessage, slot } from "../js/read.js";

// Das Programm läuft hier genau wie auf der Seite, nur ohne Animation.
const rows = [];
const run = automatisiere(NOTES, {
  neu({ zeit, was, wo }) {
    rows.splice(slot(rows.map((r) => r[3]), zeit.key), 0, [zeit.value, was.value, wo.value, zeit.key]);
  },
});
for (let step = run.next(); !step.done; step = run.next(step.value));

// Die Tabelle im HTML ist die Fassung ohne JavaScript und muss dasselbe sagen.
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const table = html.slice(html.indexOf('<tbody id="rows">'), html.indexOf("</tbody>"));
const cells = [...table.matchAll(/<t[dh][^>]*>(.*?)<\/t[dh]>/g)].map((m) => m[1].replaceAll("&amp;", "&"));
assert.deepEqual(rows.flatMap((r) => r.slice(0, 3)), cells);

for (const note of NOTES) {
  for (const rule of [ZEIT, WAS, WO]) {
    const { index, length } = rule(note);
    assert.ok(length > 0 && index + length <= note.length, note);
  }
}
assert.equal(ZEIT("Ein Text ohne Datum, 30 Zettel"), null);

const read = (text) => Object.fromEntries(readMessage(text).filter((f) => f.hit).map((f) => [f.label, f.hit.value]));
assert.deepEqual(
  read("Hi Lukas, hier ist Mia Beispiel von der Firma Musterwerk. Wir suchen ab März 2027 einen Werkstudenten, so 20 Std die Woche. Meld dich: mia@musterwerk.example oder 07131 000000"),
  { Thema: "Werkstudentenstelle", Firma: "Musterwerk", Name: "Mia Beispiel", Beginn: "März 2027", Umfang: "20 Stunden pro Woche", "E-Mail": "mia@musterwerk.example", Telefon: "07131 000000" },
);
assert.deepEqual(read("Frage zu ViewLive\nGrüße\nTom"), { Thema: "Frage", Name: "Tom" });
assert.deepEqual(read("Praktikum ab 01.04.2027?"), { Thema: "Praktikum", Beginn: "01.04.2027" });
assert.deepEqual(read("Projekt ab sofort, 15h"), { Thema: "Projekt", Beginn: "sofort", Umfang: "15 Stunden pro Woche" });
assert.deepEqual(read(""), {});
console.log(`${rows.length} Zettel richtig gelesen und einsortiert, Nachrichten erkannt.`);
