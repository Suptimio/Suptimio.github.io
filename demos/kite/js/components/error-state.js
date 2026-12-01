/**
 * ErrorState
 * ----------
 * UI component for rendering structured error information.
 *
 * Responsibilities:
 * - Displays primary error message
 * - Optionally displays error details (debug / diagnostics)
 * - Re-renders automatically when `error` property changes
 *
 * Data contract:
 * - error: { message?: string, details?: string }
 *
 * Rendering model:
 * - Fully replaces children on each render call (imperative render)
 *
 * Custom Element: <error-state>
 */
export class ErrorState extends HTMLElement {
  /**
   * Sets error payload and triggers re-render.
   * @param {{message?: string, details?: string}} value
   */
  set error(value) {
    this._error = value;
    this.render();
  }

  /**
   * Renders error UI.
   * Creates a simple two-line structure:
   * - primary message
   * - optional details
   */
  render() {
    this.replaceChildren();

    const message = document.createElement('div');
    message.textContent = this._error?.message ?? 'Error';

    const details = document.createElement('div');
    details.textContent = this._error?.details ?? '';

    this.appendChild(message);
    this.appendChild(details);
  }
}

/**
 * Registers <error-state> custom element.
 */
if (!customElements.get('error-state')) {
  customElements.define('error-state', ErrorState);
}