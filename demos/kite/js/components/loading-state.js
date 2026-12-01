/**
 * LoadingState
 * ------------
 * Simple UI component indicating that asynchronous data is being fetched.
 *
 * Responsibilities:
 * - Displays loading status text
 * - No external dependencies or state
 *
 * Lifecycle:
 * - connectedCallback triggers render
 *
 * Custom Element: <loading-state>
 */
export class LoadingState extends HTMLElement {
  /**
   * Renders the loading message when attached.
   *
   * @returns {void}
   */
  connectedCallback() {
    this.render();
  }

  /**
   * Renders static loading message.
   */
  render() {
    this.textContent = 'Loading novels...';
  }
}

/**
 * Registers <loading-state> custom element.
 */
if (!customElements.get('loading-state')) {
  customElements.define('loading-state', LoadingState);
}
