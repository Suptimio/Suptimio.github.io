// Der Zustand der Welt: wie viel Wind, Strom, Wasser. Alle Szenen lesen ihn, geändert wird er nur hier.
export function createWeather({ on, emit }) {
  const w = { time: 0, wind: 0.5, gust: 0, power: 0.7, surge: 0, dark: 0, rain: 0, wet: 0.4, quake: 0, calm: 0 };
  on("wind", () => { w.gust = 1.6; });
  on("strom", () => { w.surge = 1; });
  on("ausfall", () => { w.dark = 200; });
  on("licht", () => { w.dark = 0; w.surge = 0.6; });
  on("regen", () => { w.rain = 420; });
  on("beben", () => { w.quake = 1; });
  return Object.assign(w, {
    // Schnelle Zeigerbewegung schiebt Luft an.
    blow(speed) {
      w.gust = Math.min(1.6, w.gust + speed * 0.0011);
      if (w.gust > 1.1 && w.calm <= 0) { w.calm = 1500; emit("wind"); }
    },
    step(dt) {
      w.time += dt; w.calm -= dt; w.dark -= dt; w.rain = Math.max(0, w.rain - dt);
      w.gust *= 0.985 ** dt; w.surge *= 0.994 ** dt; w.quake *= 0.965 ** dt;
      w.wind = 0.5 + 0.2 * Math.sin(w.time / 310) + 0.1 * Math.sin(w.time / 117) + w.gust;
      w.wet = Math.max(0.3, Math.min(1, w.wet + (w.rain ? 0.0035 : -0.0002) * dt));
      const goal = w.dark > 0 ? 0 : 0.35 + 0.5 * Math.min(1.4, w.wind) + 0.5 * w.surge;
      w.power += (goal - w.power) * Math.min(1, (w.dark > 0 ? 0.09 : 0.03) * dt);
    },
  });
}
