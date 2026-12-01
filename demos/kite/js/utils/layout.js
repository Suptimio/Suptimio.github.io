/**
 * Applies scene-config layout values to a DOM element.
 *
 * @param {HTMLElement} element Element receiving inline layout values.
 * @param {Record<string, string|number>|null} layout CSS property/value map from scene config.
 * @returns {void}
 */
export function applyLayout(element, layout = null) {
  if (!element || !layout || typeof layout !== 'object') {
    return;
  }

  for (const [property, value] of Object.entries(layout)) {
    if (value === null || value === undefined) {
      continue;
    }

    if (element.style?.setProperty) {
      element.style.setProperty(property, String(value));
      continue;
    }

    element.style ??= {};
    element.style[property] = String(value);
  }
}
