/* =========================================================
   Geschichte: Intro, Hub-Kommentare, Finale
   ========================================================= */
(function (BO) {
  'use strict';

  BO.story = {
    // Boot-Terminal zu Beginn. [cls, text, pause in ms]
    terminal: [
      ['dim', '> CYBERSPACE NETZWERK v9.4.1 · Zentralknoten', 300],
      ['', '> Taktzyklus 4.294.967.295 ... OK', 250],
      ['', '> Datenverkehr: 1,8 Zettabyte/Tag ... normal', 250],
      ['warn', '> WARNUNG: Sonnenaktivität stark erhöht', 500],
      ['warn', '> WARNUNG: Geomagnetischer Sturm Klasse X erkannt', 500],
      ['err', '> SPANNUNGSSPITZE IN ALLEN SEKTOREN', 350],
      ['err', '> Energiekern ........ AUSFALL', 160],
      ['err', '> Logikfabrik ........ AUSFALL', 160],
      ['err', '> Krypto-Archiv ...... AUSFALL', 160],
      ['err', '> Router-Knoten ...... AUSFALL', 160],
      ['err', '> Pixelviertel ....... AUSFALL', 160],
      ['err', '> KERNEL ............. GESPERRT', 700],
      ['', '', 300],
      ['err', '>>> TOTALER BLACKOUT <<<', 1400],
      ['', '', 600],
      ['dim', '> ...', 900],
      ['dim', '> Notstrom: 0,3 %. Suche nach aktiven Datenpaketen ...', 900],
      ['', '> 1 Paket gefunden: PING', 700]
    ],

    intro: [
      { who: 'aria', text: 'Ping? ... Ping! Kannst du mich hören? Gut. Du bist wach.' },
      { who: 'aria', text: 'Ich bin *ARIA*, eine sehr alte Systemroutine. Ich habe schon das Modem-Zeitalter überlebt – aber so etwas habe ich noch nie gesehen.' },
      { who: 'aria', text: 'Ein Sonnensturm hat das gesamte Netz lahmgelegt. Die Bewohner nennen es schon jetzt *den Großen Blackout*.' },
      { who: 'aria', text: 'Hier im Cyberspace leben wir Daten wie Menschen in einer Stadt. Aber ohne Strom und Verbindung *verblassen* wir – erst flackern wir, dann zerfallen wir zu Rauschen.' },
      { who: 'aria', text: 'Du bist nur ein kleines Datenpaket. Aber du bist das Einzige, das sich noch bewegen kann. Also bist du unsere Hoffnung.' },
      { who: 'aria', text: 'Im Zentrum liegt der *KERNEL*. Er kann das ganze Internet neu starten – doch er ist gesperrt und verlangt ein Anmeldewort.' },
      { who: 'aria', text: 'Das Anmeldewort ist in *fünf Fragmente* zerlegt. Jeder Sektor der Stadt hütet eines davon.' },
      { who: 'aria', text: 'Hilf den Bewohnern, ihre Systeme zu reparieren. Dann geben sie dir ihr Fragment.' },
      { who: 'aria', text: 'Fang beim *Energiekern* an. Ohne Strom läuft gar nichts. Ich warte auf der Netzkarte auf dich.' }
    ],

    // Kurzer Kommentar von ARIA beim Betreten der Karte, je nach Fortschritt
    hubComments: {
      s1: 'Der Energiekern liefert wieder Strom. Die Logikfabrik müsste jetzt anlaufen können!',
      s2: 'Die Schaltungen rechnen wieder. Das Krypto-Archiv öffnet seine Türen – aber Krypta ist ... etwas eigen.',
      s3: 'Das Archiv ist entschlüsselt. Jetzt müssen die Datenwege wieder funktionieren: auf zu Hop am Router-Knoten!',
      s4: 'Pakete fließen wieder! Nur das Pixelviertel liegt noch im Dunkeln.',
      s5: 'Alle fünf Fragmente! Bring sie zum KERNEL in der Mitte der Karte.'
    },

    finaleOutro: [
      { who: 'kernel', text: 'ANMELDUNG ERFOLGREICH. WILLKOMMEN ZURÜCK, NETZ.' },
      { who: 'aria', text: 'Ping ... schau dich um. Die Lichter gehen an. Überall!' },
      { who: 'watt', text: 'Alle Generatoren auf Volllast! Das hab ich seit Jahrzehnten nicht gesehen!' },
      { who: 'bool', text: 'Status der Fabrik: WAHR. Status meiner Laune: SEHR WAHR.' },
      { who: 'krypta', text: 'Das Archiv ist gesichert. Und ich habe mir mein Passwort diesmal ... aufgeschrieben. Verschlüsselt, natürlich.' },
      { who: 'hop', text: 'Die Pakete rasen wieder auf den schnellsten Wegen! Hop, hop, hop!' },
      { who: 'pixel', text: 'Farben! Endlich wieder Farben! Ich male dir ein Denkmal, Ping – in #3DE0FF.' },
      { who: 'aria', text: 'Weißt du übrigens, warum das Anmeldewort *LOGIN* war? Am 29. Oktober 1969 wurde die allererste Nachricht im ARPANET verschickt – dem Vorläufer des Internets.' },
      { who: 'aria', text: 'Man wollte *LOGIN* senden. Nach den ersten zwei Buchstaben *L* und *O* stürzte das System ab. Die erste Nachricht des Internets war also: „LO“.' },
      { who: 'aria', text: 'Diesmal haben wir es ganz geschafft. Danke, kleines Paket. Ohne dich wären wir alle nur noch Rauschen.' }
    ],

    endText: 'Der Große Blackout ist vorbei. Dank dir fließt wieder Strom durch den Energiekern, die Logikfabrik rechnet, das Archiv ist entschlüsselt, Pakete finden den schnellsten Weg und das Pixelviertel leuchtet in allen Farben.'
  };
})(window.BO);
