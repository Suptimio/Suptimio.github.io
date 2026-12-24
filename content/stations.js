// Eine Station je Eintrag, die neueste zuerst. from und to als "JJJJ-MM", ohne to läuft sie noch.
// kind: studium | arbeit | lehre. note: ein Satz dazu
export const stations = [
  { id: "praxissemester", kind: "arbeit", title: "Praktikum Softwareentwicklung", place: "Mayer & Ott", note: "Mein Praxissemester im Studium.", from: "2026-08", keywords: "Praxissemester Job Firma" },
  { id: "hiwi", kind: "arbeit", title: "Wissenschaftliche Hilfskraft", place: "Hochschule Heilbronn", note: "Am TechCampus, neben dem Studium.", from: "2025-08", keywords: "HiWi HHN Job" },
  { id: "nachhilfe", kind: "lehre", title: "Nachhilfe in Scratch und Java", place: "Sputnik e. V.", note: "Für Kinder und Jugendliche.", from: "2025-05", to: "2025-06", keywords: "Unterricht Kinder Jugendliche" },
  { id: "mentoring", kind: "lehre", title: "Mentoring für Studierende", place: "Hochschule Heilbronn", note: "Betreuung am TechCampus.", from: "2025-03", to: "2025-08", keywords: "HHN Betreuung Tutor" },
  { id: "studium", kind: "studium", title: "Software Engineering, B. Sc.", place: "Hochschule Heilbronn", note: "Hier bin ich geblieben.", from: "2024-09", keywords: "HHN Bachelor Informatik" },
  { id: "patiententransport", kind: "arbeit", title: "Patiententransport", place: "SLK-Kliniken Heilbronn", note: "Zwischen den beiden Studiengängen.", from: "2024-04", to: "2024-08", keywords: "Krankenhaus Job" },
  { id: "physik", kind: "studium", title: "Physik, B. Sc.", place: "KIT Karlsruhe", note: "Ein Semester, dann der Wechsel.", from: "2023-10", to: "2024-04", keywords: "Karlsruher Institut für Technologie" },
  { id: "abitur", kind: "studium", title: "Abitur", place: "Justinus-Kerner-Gymnasium", note: "Mit Latinum.", from: "2015", to: "2023", keywords: "Schule Heilbronn" },
];
