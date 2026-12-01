/**
 * NovelGrid
 * ---------
 * Custom element responsible for rendering a horizontal grid of <novel-card> components.
 *
 * Key characteristics:
 * - Purely presentational container (no data fetching)
 * - Renders a zig-zag vertical layout pattern for visual rhythm
 * - Re-renders fully on every data change (simple imperative render model)
 * - Delegates all interaction logic to child <novel-card> components
 *
 * Layout behavior:
 * - Horizontal flex row (`flex-row`)
 * - Alternating vertical offsets per item (zig-zag pattern)
 * - Responsive width grows with content (`w-max / min-w-max`)
 *
 * Custom Element: <novel-grid>
 */
const NOVEL_GRID_DOWN_OFFSET_CLASS = 'mt-24';

export class NovelGrid extends HTMLElement {
  /**
   * Creates the novel grid state.
   */
  constructor() {
    super();

    /**
     * Internal list of novels used for rendering.
     * @type {Array}
     */
    this._novels = [];
  }

  /**
   * Sets the dataset for the grid.
   * Triggers a full re-render.
   *
   * @param {Array} value - Array of novel objects
   */
  set novels(value) {
    this._novels = Array.isArray(value) ? value : [];
    this.render();
  }

  /**
   * Returns current dataset used for rendering.
   * @returns {Array}
   */
  get novels() {
    return this._novels;
  }

  /**
   * Lifecycle hook: element inserted into DOM.
   * Performs initial render.
   */
  connectedCallback() {
    this.render();
  }

  /**
   * Renders the full grid structure from scratch.
   *
   * Note:
   * This is a destructive render strategy:
   * - replaces all children on each call
   * - avoids diffing for simplicity and predictability
   */
  render() {
    this.replaceChildren();

    this.className = 'block h-full min-w-max';

    const root = document.createElement('div');
    root.className = [
      'novel-grid-root',
      'flex',
      'h-full',
      'w-max',
      'min-w-max',
      'flex-row',
      'items-start',
      'gap-14',
      'box-border',
      'pb-32'
    ].join(' ');

    root.setAttribute('data-role', 'novel-grid-root');

    this._novels.forEach((novel, i) => {
      const slot = document.createElement('div');

      /**
       * Zig-zag layout logic:
       * Even indices → aligned to top
       * Odd indices → offset downward
       */
      slot.className = [
        'flex',
        'flex-col',
        'items-center',
        'origin-top',
        i % 2 === 0 ? 'mt-0' : NOVEL_GRID_DOWN_OFFSET_CLASS
      ].join(' ');

      slot.setAttribute('data-role', 'novel-grid-slot');
      slot.setAttribute('data-zig-zag', i % 2 === 0 ? 'up' : 'down');
      slot.setAttribute('data-novel-id', String(novel?.id ?? ''));

      const card = document.createElement('novel-card');

      /**
       * Data binding:
       * Each card receives its corresponding novel object.
       */
      card.novel = novel;
      card.selected = Boolean(novel.selected);

      slot.appendChild(card);
      root.appendChild(slot);
    });

    this.appendChild(root);

    this.emitGridReady();
  }

  /**
   * Announces that the grid has finished rendering when the host environment
   * provides DOM event APIs.
   */
  emitGridReady() {
    if (typeof this.dispatchEvent !== 'function' || typeof CustomEvent !== 'function') {
      return;
    }

    this.dispatchEvent(new CustomEvent('grid-ready', {
      bubbles: true,
      composed: true
    }));
  }
}

/**
 * Registers <novel-grid> custom element if not already defined.
 */
if (!customElements.get('novel-grid')) {
  customElements.define('novel-grid', NovelGrid);
}
