// Liest unordentlichen Text und macht Daten daraus. Reine Rechnung ohne DOM, geprüft in tools/check-read.mjs.

const MONTHS = ["Jan(?:uar)?", "Feb(?:ruar)?", "März|Mrz", "Apr(?:il)?", "Mai", "Juni?", "Juli?", "Aug(?:ust)?", "Sep(?:t|tember)?", "Okt(?:ober)?", "Nov(?:ember)?", "Dez(?:ember)?"];
const MONTH = `(?:(?:${MONTHS.join("|")})\\b\\.?|\\d{1,2}[./])`;
const YEAR = "(?:20)?\\d\\d\\b";
const RANGE = new RegExp(`(?:\\b(seit|ab)\\s+)?(?<![\\d./])(${MONTH})\\s*(${YEAR})?(?:\\s*(?:bis|–|-|\\+)\\s*(${MONTH})\\s*(${YEAR}))?`, "i");
const YEARS = /\b(20\d\d)\s*(?:bis|–|-)\s*(20\d\d)\b/;

const two = (n) => String(n).padStart(2, "0");
const monthNumber = (text) => {
  const digits = parseInt(text, 10);
  return digits || MONTHS.findIndex((m) => new RegExp(`^(?:${m})\\.?$`, "i").test(text)) + 1;
};
const fullYear = (text) => (text.length === 2 ? `20${text}` : text);

function findPeriod(text) {
  const years = YEARS.exec(text);
  if (years) return { index: years.index, length: years[0].length, value: `${years[1]} bis ${years[2]}`, key: years[1] };
  const m = RANGE.exec(text);
  if (!m || !(m[3] || m[5])) return null;
  const from = `${two(monthNumber(m[2]))}/${fullYear(m[3] ?? m[5])}`;
  const until = m[4] && `${two(monthNumber(m[4]))}/${fullYear(m[5])}`;
  return {
    index: m.index, length: m[0].trimEnd().length,
    value: until ? `${from} bis ${until}` : `seit ${from}`,
    key: from.split("/").reverse().join("-"),
  };
}

const findRule = (rules) => (text) => {
  for (const [pattern, value] of rules) {
    const m = pattern.exec(text);
    if (!m) continue;
    const found = value ? m[0] : m[1] ?? m[0];
    return { index: m.index + m[0].lastIndexOf(found), length: found.length, value: value ?? found };
  }
  return null;
};

export const ZEIT = findPeriod;
export const WAS = findRule([
  [/Praxissemester/i, "Praktikum Softwareentwicklung"],
  [/HiWi/i, "Wissenschaftliche Hilfskraft"],
  [/Nachhilfe Scratch\/Java/i, "Nachhilfe in Scratch und Java"],
  [/Mentoring/i, "Mentoring für Studierende"],
  [/SE-Studium/i, "Software Engineering, B. Sc."],
  [/Patiententransport/i, "Patiententransport"],
  [/Physik/i, "Physik, B. Sc."],
  [/Abi\b/i, "Abitur"],
]);
export const WO = findRule([
  [/Mayer & Ott/i, "Mayer & Ott"],
  [/HHN|Hochschule HN/i, "Hochschule Heilbronn"],
  [/Sputnik/i, "Sputnik e. V."],
  [/SLK/i, "SLK-Kliniken Heilbronn"],
  [/KIT\b/, "KIT Karlsruhe"],
  [/Kerner-Gym/i, "Justinus-Kerner-Gymnasium"],
]);

export const lies = (text, regel) => regel(text);

// Dieser Quelltext steht auch auf der Seite. Jedes yield gibt der Animation einen Schritt.
export function* automatisiere(zettel, tabelle) {
  for (const text of zettel) {
    const zeit = yield lies(text, ZEIT);
    const was = yield lies(text, WAS);
    const wo = yield lies(text, WO);
    yield tabelle.neu({ zeit, was, wo });
  }
}

export const NOTES = [
  "HiWi an der HHN seit August 2025",
  "April bis Aug 24: Patiententransport, SLK",
  "SE-Studium!! Hochschule HN, ab 09.2024",
  "Mai + Juni 2025 Nachhilfe Scratch/Java (Sputnik)",
  "Physik am KIT, Okt 23 bis Apr 24",
  "Praxissemester bei Mayer & Ott!! seit Aug 2026",
  "Abi, Kerner-Gym, 2015 bis 2023",
  "Mentoring HHN 3/25 – 8/25",
];

// Neueste zuerst: Stelle, an die eine Zeile gehört.
export const slot = (keys, key) => {
  const i = keys.findIndex((k) => k < key);
  return i < 0 ? keys.length : i;
};

/* Nachrichten im Kontaktbereich */
const WORD = "[A-ZÄÖÜ][\\wÄÖÜäöüß&.-]*[\\wÄÖÜäöüß]";
const FIELDS = [
  ["Thema", findRule([
    [/Werkstudent\w*/i, "Werkstudentenstelle"], [/Praktik\w+/i, "Praktikum"], [/Festanstellung|Vollzeit/i, "Festanstellung"],
    [/Projekt\w*/i, "Projekt"], [/\b(?:Stelle|Job)\b/i, "Stelle"], [/\bFrage\w*/i, "Frage"],
  ])],
  ["Firma", findRule([[new RegExp(`\\b(?:(?:[Ww]ir|[Ii]ch bin|[Hh]ier ist)(?: ${WORD}){0,2} von(?: der)?(?: Firma)?|[Bb]ei der|Firma) (${WORD}(?: (?:& )?${WORD}){0,3})`)]])],
  ["Name", findRule([[new RegExp(`(?:ich bin|hier ist|mein Name ist|Grüße[,\\s]+|Gruß[,\\s]+|LG[,\\s]+)\\s*(?:von )?(?!von\\b)(${WORD}(?: ${WORD})?)`)]])],
  ["Beginn", findRule([
    [new RegExp(`\\b(?:ab|zum|im) ((?:\\d{1,2}\\. ?)?(?:${MONTHS.join("|")})\\b(?: 20\\d\\d)?|\\d{1,2}\\.\\d{1,2}\\.(?:20\\d\\d)?)`, "i")],
    [/\b(?:ab )?(sofort|nächste Woche|nächsten Monat)\b/i],
  ])],
  ["Umfang", (text) => {
    const m = /(\d{1,2})\s*(?:h\b|Std\b\.?|Stunden)(?:\s*(?:\/|pro|die|in der)\s*Woche)?/i.exec(text);
    return m && { index: m.index, length: m[0].length, value: `${m[1]} Stunden pro Woche` };
  }],
  ["E-Mail", findRule([[/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/]])],
  ["Telefon", findRule([[/(?:\+\d{2}|\b0)[\d ()/-]{6,}\d/]])],
];

export const readMessage = (text) => FIELDS.map(([label, find]) => ({ label, hit: find(text) }));
