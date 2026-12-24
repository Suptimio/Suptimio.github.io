// Ereignisse nach dem Muster Publish/Subscribe: Wer etwas tut, ruft es aus. Wer zuhört, reagiert.
// So kennt der Regen die Wurzeln nicht, und ein neues Tier braucht keine Änderung an den alten.
export function createBus(chains) {
  const ears = new Map(), later = [];
  const bus = {
    on(name, react) { ears.set(name, [...ears.get(name) ?? [], react]); },
    // from: das Ereignis davor, damit das Protokoll die Kette zeigen kann.
    emit(name, from, at) {
      for (const react of [...ears.get(name) ?? [], ...ears.get("*") ?? []]) react({ name, from, at });
      for (const c of chains) if (c.when === name) later.push({ name: c.then, from: name, wait: c.after });
    },
    step(dt) {
      for (const next of later) next.wait -= dt;
      for (const next of later.filter((n) => n.wait <= 0)) {
        later.splice(later.indexOf(next), 1);
        bus.emit(next.name, next.from);
      }
    },
  };
  return bus;
}

// Die Kette ab einem Ereignis, immer der erste Nachfolger.
export function chainFrom(name, chains) {
  const path = [name];
  for (let next = name; (next = chains.find((c) => c.when === next)?.then) && !path.includes(next);) path.push(next);
  return path;
}
