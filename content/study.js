// Fallstudie zu ViewLive. Alle Zahlen und beide Codestellen stehen in delayfix.md im Repository.
export const study = {
  project: "viewlive",
  title: "Von 400 auf 45 Millisekunden je Buchstabe",
  parts: [
    ["Beobachtung", "In langen Dokumenten kamen schnell getippte Buchstaben in Blöcken an. In kurzen fiel nichts auf, dort dauerte ein Buchstabe 2 ms."],
    ["Ursache", "Der Editor sucht die Markdown-Zeichen in der Zeile des Cursors. Dafür zählte er bei jedem Zeichen den Text wieder von ganz vorne. Doppelt so viel Text hieß etwa viermal so viel Arbeit."],
    ["Lösung", "Eine Schleife geht einmal durch den Text, zählt mit und hört nach der Zeile des Cursors auf. Außerdem liest der Parser nur noch Absätze neu, die sich geändert haben."],
    ["Beleg", "Über 7.000 zufällige Änderungen sahen danach genauso aus wie ein komplett neu eingelesenes Dokument. Die alte Fassung lag in einem der drei Testdokumente 154 von 3.000 Mal daneben."],
  ],
  typing: { before: 400, after: 45, sample: "Hier kann man selbst tippen." },
  // mark: um diese Zeile geht es
  code: {
    mark: ["range.toString()", "start < lineEnd"],
    before: `for (const marker of editor.querySelectorAll(markers)) {
  const range = document.createRange();
  range.selectNodeContents(editor);
  range.setEndBefore(marker);
  const start = range.toString().length;
  // …
}`,
    after: `let start = 0;
for (let node = walker.nextNode(); node && start < lineEnd;
     node = walker.nextNode()) {
  const end = start + node.textContent.length;
  // … Zeichen in der Zeile merken
  start = end;
}`,
  },
  note: "Gemessen in Edge an einem Dokument mit 500 Zeilen. Code gekürzt.",
  link: { label: "Ganze Analyse im Repository", href: "https://github.com/Suptimio/ViewLive/blob/main/delayfix.md" },
};
