import { dotPath, dots, heap, PITCH, RADIUS } from "../../js/lib/dots.js";
import { html } from "../html.js";

const number = (n) => n.toLocaleString("de-DE");

// Ein Haufen Punkte. Der Schwarm landet genau darauf (js/modules/flock.js), ohne JavaScript ist er einfach schon da.
const pile = (lines, perDot, up) => {
  const count = Math.max(1, Math.round(lines / perDot)), { width, height } = heap(count);
  return html`<svg class="pile" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" data-count="${count}" data-pitch="${PITCH}" aria-hidden="true"><path d="${dotPath(dots(count, up))}" stroke-width="${RADIUS * 2}"/></svg>`;
};

const line = (modules, perDot, up) => html`
        <ol class="line ${up ? "line-main" : "line-side"}">${modules.map((m) => html`
          <li data-module="${m.id}">${pile(m.lines, perDot, up)}<i class="stop"></i><div class="module-text"><b>${m.name}</b> <code>${m.files}</code> <span>${number(m.lines)} Zeilen</span></div></li>`)}
        </ol>`;

// Der Streckenplan eines Projekts: Hauptstrecke, Seitengleis, der Zug und was er unterwegs erlebt.
export const system = (id, { title, modules, flow, decision }, perDot, extra) => html`
    <div class="system" id="${id}-aufbau" data-system="${id}">
      <div class="system-head">
        <h4>${title}</h4>
        <button class="button" type="button" data-ride hidden>${flow.label}</button>
      </div>
      <div class="net">
        ${line(modules.filter((m) => m.row === 1), perDot, true)}
        <i class="branch"></i>
        ${line(modules.filter((m) => m.row === 2), perDot, false)}
        <i class="train" aria-hidden="true" hidden><i></i><i></i><i></i></i>
      </div>
      <ol class="steps">${flow.steps.map(({ at, text }) => html`
        <li data-at="${at}"><b>${modules.find((m) => m.id === at).name}</b> ${text}</li>`)}
      </ol>
      <dl class="decision">
        <div><dt>Entscheidung</dt><dd>${decision.what}</dd></div>
        <div><dt>Was es bringt</dt><dd>${decision.gain}</dd></div>
        <div><dt>Was es kostet</dt><dd>${decision.price}</dd></div>
      </dl>${extra}
    </div>`;
