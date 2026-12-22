// Die Verfahren im Vergleich. id: Name in js/lib/sorts.js
export const algorithms = [
  { id: "insertion", title: "Insertion Sort", cost: "O(n²)", text: "Schiebt jede Zahl so weit nach vorn, bis sie passt." },
  { id: "merge", title: "Merge Sort", cost: "O(n log n)", text: "Teilt die Liste, sortiert die Hälften und fügt sie zusammen." },
  { id: "quick", title: "Quicksort", cost: "O(n²)", text: "Teilt an der letzten Zahl in kleinere und größere." },
  { id: "heap", title: "Heapsort", cost: "O(n log n)", text: "Baut einen Baum im Array und nimmt immer den größten Wert." },
];
