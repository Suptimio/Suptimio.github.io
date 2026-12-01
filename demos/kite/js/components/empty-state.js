/**
 * EmptyState
 * ----------
 * Lightweight UI component representing an empty dataset state.
 *
 * Responsibilities:
 * - Displays a static message when no novels are available
 * - No internal state beyond DOM text content
 *
 * Lifecycle:
 * - connectedCallback: sets static message immediately on insertion
 *
 * Custom Element: <empty-state>
 */
export class EmptyState extends HTMLElement {
  /**
   * Displays the empty-state text when attached.
   *
   * @returns {void}
   */
  connectedCallback() {
    this.textContent = 'No novels available.';

  }
}

/**
 * Registers <empty-state> custom element.
 */

if (!customElements.get('empty-state')) {
  customElements.define('empty-state', EmptyState);
}
