const BACKGROUND = './Assets/_Images/SceneBase/Background_Bright.png';

/**
 * BurgerMenu
 * ----------
 * Custom Element representing the full-screen navigation overlay menu.
 *
 * Responsibilities:
 * - Rendering a list of available visual novels
 * - Filtering out special entries (e.g., "Mehr zu KITE")
 * - Emitting selection events when a novel is chosen
 * - Providing encapsulated UI and styling for the overlay
 *
 * Architecture notes:
 * - Acts as a pure presentation component (no routing logic)
 * - Receives data via the `novels` property
 * - Emits events upward instead of directly navigating
 *
 * Custom Element: <burger-menu>
 */
export class BurgerMenu extends HTMLElement {
  /**
   * Creates the burger menu component state.
   */
  constructor() {
    super();

    /**
     * Internal dataset of novels to display in the menu.
     * @type {Array}
     */
    this._novels = [];
  }

  /**
   * Sets the novel dataset and triggers a re-render.
   *
   * @param {Array} value - List of novels to display.
   */
  set novels(value) {
    this._novels = Array.isArray(value) ? value : [];
    this.render();
  }

  /**
   * Lifecycle: called when element is attached to the DOM.
   * Ensures the component is rendered.
   */
  connectedCallback() {
    this.render();
  }

  /**
   * Emits a custom event from the component.
   *
   * Used to notify parent components (e.g., LibraryScreen)
   * about user interactions such as selecting a novel.
   *
   * @param {string} name - Event name
   * @param {Object} detail - Event payload
   */
  emit(name, detail = {}) {
    this.dispatchEvent(new CustomEvent(name, {
      detail,
      bubbles: true,
      composed: true
    }));
  }

  /**
   * Renders the full menu UI.
   *
   * Responsibilities:
   * - Clears existing DOM (replaceChildren)
   * - Builds title and list structure
   * - Filters out special entries (e.g., KITE id 13)
   * - Creates clickable items with dividers
   * - Injects styles scoped to the component
   */
  render() {
    this.replaceChildren();

    const container = document.createElement('div');
    container.className = `
      absolute inset-0
      w-full h-full
      flex flex-col items-center
      z-50
    `;

    container.style.paddingTop = '40px';
    container.style.backgroundImage = `url('${BACKGROUND}')`;
    container.style.backgroundSize = 'cover';
    container.style.backgroundPosition = 'center';
    container.style.minHeight = '0';

    container.addEventListener('click', (e) => {
      if (e.target === container) {
        this.emit('menu:close');
      }
    });

    /** TITLE */
    const title = document.createElement('h2');
    title.textContent = 'NOVELS';
    title.className = `font-bold select-none`;
    title.style.fontSize = '16px';
    title.style.color = '#1c2a36';
    title.style.marginBottom = '24px';
    title.style.marginTop = '0';

    /** LIST */
    const list = document.createElement('div');
    list.className = `flex flex-col`;
    list.style.width = '86%';

    list.style.maxHeight = '70%';
    list.style.overflowY = 'auto';

    this._novels
      .filter(novel => String(novel.id) !== '13')
      .sort((a, b) => a.title.localeCompare(b.title))
      .forEach((novel) => {
        const item = document.createElement('button');

        item.className = `
          appearance-none
          bg-transparent
          border-0
          outline-none
          text-center
          font-bold
          select-none
        `;

        item.style.fontSize = '16px';
        item.style.padding = '8px 0';
        item.style.color = '#1c2a36';
        item.style.cursor = 'default';

        item.textContent = novel.title;

        item.addEventListener('click', () => {
          this.emit('novel:selected', { novelId: novel.id });
        });

        list.appendChild(item);

        const divider = document.createElement('div');

        divider.style.height = '2px';
        divider.style.width = '100%';
        divider.style.background = '#1c2a36';

        list.appendChild(divider);
      });

    container.append(title, list);
    this.append(container);
  }
}

if (!customElements.get('burger-menu')) {
  customElements.define('burger-menu', BurgerMenu);
}
