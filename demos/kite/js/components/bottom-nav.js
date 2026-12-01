const NAV_ITEMS = [
  {
    id: 'library',
    label: 'Start',
    action: 'home',
    icon: './Assets/_Images/Buttons/home_70.png',
    activeIcon: './Assets/_Images/Buttons/home.png'
  },
  {
    id: 'archive',
    label: 'Archiv',
    action: 'archive',
    icon: './Assets/_Images/Buttons/archive_70.png',
    activeIcon: './Assets/_Images/Buttons/archive.png'
  },
  {
    id: 'bookmarks',
    label: 'Gemerkt',
    action: 'bookmarks',
    icon: './Assets/_Images/Buttons/bookmark_70.png',
    activeIcon: './Assets/_Images/Buttons/Bookmark.png'
  },
  {
    id: 'links',
    label: 'Links',
    action: 'links',
    icon: './Assets/_Images/Buttons/weblinks_70.png',
    activeIcon: './Assets/_Images/Buttons/weblinks.png'
  },
  {
    id: 'knowledge',
    label: 'Wissen',
    action: 'knowledge',
    icon: './Assets/_Images/IconsAndLogos/Icon_Knowledge_White_70.png',
    activeIcon: './Assets/_Images/IconsAndLogos/Icon_Knowledge_White.png'
  }
];
const BOTTOM_NAV_HEIGHT = '7.2rem';
const BOTTOM_NAV_ICON_SIZE = '2.08rem';
const BOTTOM_NAV_LABEL_SIZE = '0.75rem';
const BOTTOM_NAV_GAP = '0.25rem';

/**
 * Bottom navigation bar shared across app screens.
 *
 * Screens set the active navigation item and react to emitted events.
 *
 * @fires BottomNav#navigation-requested
 */
export class BottomNav extends HTMLElement {
  /**
   * Lists attributes that should trigger a rerender.
   *
   * @returns {Array<string>} Observed attribute names.
   */
  static get observedAttributes() {
    return ['active', 'disabled'];
  }

  /**
   * Creates the navigation component state.
   */
  constructor() {
    super();
    this._active = '';
    this._disabled = false;
  }

  /**
   * Returns the currently active navigation id.
   *
   * @returns {string}
   */
  get active() {
    return this._active;
  }

  /**
   * Stores the active navigation id and rerenders the bar.
   *
   * @param {string} value Navigation item id.
   */
  set active(value) {
    const normalized = this.normalizeText(value);

    this._active = normalized;
    this.setAttribute('active', normalized);
    this.render();
  }

  /**
   * Returns whether bottom navigation is disabled.
   *
   * @returns {boolean}
   */
  get disabled() {
    return this._disabled;
  }

  /**
   * Enables or disables all navigation actions.
   *
   * @param {boolean|string} value Disabled state.
   */
  set disabled(value) {
    this._disabled = value === true || value === 'true';

    if (this._disabled) {
      this.setAttribute('disabled', '');
    } else {
      this.removeAttribute('disabled');
    }

    this.render();
  }

  /**
   * Renders the bar when attached to the DOM.
   *
   * @returns {void}
   */
  connectedCallback() {
    this.render();
  }

  /**
   * Synchronizes component state from observed attributes.
   *
   * @param {string} name Changed attribute name.
   * @param {string|null} oldValue Previous attribute value.
   * @param {string|null} newValue New attribute value.
   * @returns {void}
   */
  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return;

    if (name === 'active') {
      this._active = this.normalizeText(newValue);
      this.render();
    }

    if (name === 'disabled') {
      this._disabled = newValue !== null;
      this.render();
    }
  }

  /**
   * Renders the complete bottom navigation markup.
   *
   * @returns {void}
   */
  render() {
    this.replaceChildren();

    const nav = document.createElement('nav');
    nav.setAttribute('aria-label', 'Hauptnavigation');
    nav.setAttribute('data-role', 'bottom-nav');

    if (this.disabled) {
      nav.setAttribute('aria-disabled', 'true');
    }

    /* ─────────────────────────────
     * NAV CONTAINER STYLING
     * ───────────────────────────── */
    nav.style.setProperty('display', 'grid');
    nav.style.setProperty('grid-template-columns', 'repeat(5, 1fr)');
    nav.style.setProperty('align-items', 'stretch');

    nav.style.setProperty('background', '#0b1a2d');
    nav.style.setProperty(
      'border-top',
      '0.0625rem solid rgba(255, 255, 255, 0.12)'
    );

    nav.style.setProperty('height', BOTTOM_NAV_HEIGHT);

    for (const item of NAV_ITEMS) {
      nav.append(this.createNavButton(item));
    }

    this.append(nav);
  }

  /**
   * Creates one navigation button.
   *
   * @param {object} item Navigation item configuration.
   * @returns {HTMLButtonElement}
   */
  createNavButton(item) {
    const isActive = item.id === this.active;

    const button = document.createElement('button');
    button.type = 'button';

    button.setAttribute('data-role', 'bottom-nav-button');
    button.setAttribute('data-nav-id', item.id);
    button.setAttribute('aria-label', item.label);

    if (this.disabled) {
      button.setAttribute('aria-disabled', 'true');
    }

    button.style.setProperty('background', 'transparent');
    button.style.setProperty('border', 'none');

    button.style.setProperty('width', '100%');
    button.style.setProperty('height', '100%');

    button.style.setProperty('display', 'flex');
    button.style.setProperty('flex-direction', 'column');
    button.style.setProperty('align-items', 'center');
    button.style.setProperty('justify-content', 'center');

    button.style.setProperty('gap', BOTTOM_NAV_GAP);

    button.style.setProperty('cursor', 'default');
    button.style.setProperty('user-select', 'none');
    button.style.setProperty('-webkit-tap-highlight-color', 'transparent');

    button.style.setProperty('color', 'rgba(255, 255, 255, 0.5)');
    button.style.setProperty('opacity', '1');

    button.style.setProperty('font-size', BOTTOM_NAV_LABEL_SIZE);
    button.style.setProperty('font-family', 'inherit');

    button.addEventListener('click', () => {
      if (this.disabled) {
        return;
      }

      this.handleNavigation(item);
    });

    button.addEventListener('pointerdown', () => {
      if (this.disabled) {
        return;
      }

      button.style.setProperty('opacity', '0.7');
    });

    button.addEventListener('pointerup', () => {
      if (this.disabled) {
        return;
      }

      button.style.removeProperty('opacity');
    });

    button.addEventListener('pointerleave', () => {
      if (this.disabled) {
        return;
      }

      button.style.removeProperty('opacity');
    });

    /* ICON */
    const icon = document.createElement('img');
    icon.src = isActive ? item.activeIcon : item.icon;
    icon.alt = '';
    icon.setAttribute('aria-hidden', 'true');

    icon.style.setProperty('width', BOTTOM_NAV_ICON_SIZE);
    icon.style.setProperty('height', BOTTOM_NAV_ICON_SIZE);
    icon.style.setProperty('object-fit', 'contain');

    button.append(icon);

    const label = document.createElement('span');
    label.textContent = item.label;

    button.append(label);

    return button;
  }

  /**
   * Emits a navigation request for the selected item.
   *
   * @param {object} item Navigation item configuration.
   * @returns {void}
   */
  handleNavigation(item) {
    if (this.disabled) {
      return;
    }

    this.dispatchEvent(
      new CustomEvent('navigation-requested', {
        bubbles: true,
        detail: {
          id: item.id,
          action: item.action
        }
      })
    );
  }

  /**
   * Normalizes text input with a fallback value.
   *
   * @param {unknown} value Value to normalize.
   * @param {string} fallback Fallback when value is empty.
   * @returns {string}
   */
  normalizeText(value, fallback = '') {
    const text = String(value ?? '').trim();
    return text || fallback;
  }
}

if (!customElements.get('bottom-nav')) {
  customElements.define('bottom-nav', BottomNav);
}
