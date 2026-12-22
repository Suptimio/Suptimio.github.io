import { createPlate } from "./plate.js";

const $ = (id) => document.getElementById(id);
try {
  const plate = createPlate($("sand"), $("slot"), { half: [2.2, 1], yaw: 0.2, pitch: 1.02, grains: 16000 });
  await document.fonts.load("800 100px Archivo");
  plate.setText("404");
} catch {
  document.documentElement.classList.add("no-plate");
}
