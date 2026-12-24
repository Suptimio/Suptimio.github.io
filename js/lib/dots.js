// Ein Baustein als Haufen aus Punkten. Vorlage (site/), Schwarm und Test rechnen damit dasselbe aus.
export const PITCH = 9; // Abstand von Punkt zu Punkt
export const RADIUS = 2.9;

const columns = (count) => Math.ceil(Math.sqrt(count * 1.3));
export const heap = (count) => ({ width: columns(count) * PITCH, height: Math.ceil(count / columns(count)) * PITCH });

// up: der Haufen steht auf dem Gleis und wächst nach oben, sonst hängt er darunter.
export function dots(count, up) {
  const cols = columns(count), { height } = heap(count);
  return Array.from({ length: count }, (_, i) => {
    const y = (Math.floor(i / cols) + 0.5) * PITCH;
    return { x: (i % cols + 0.5) * PITCH, y: up ? height - y : y };
  });
}
// Ein Strich der Länge 0 mit runden Enden ist ein Punkt. So passen hunderte in einen einzigen Pfad.
export const dotPath = (list) => list.map(({ x, y }) => `M${x} ${y}h0`).join("");
