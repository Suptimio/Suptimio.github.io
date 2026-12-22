import { drawWords } from "./strands.js";

const svg = document.getElementById("lost");
drawWords(svg, ["404"]);
addEventListener("resize", () => drawWords(svg, ["404"]));
