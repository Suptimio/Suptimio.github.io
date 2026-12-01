const LOGO_SRC = './Assets/_Images/IconsAndLogos/Icon_Legal_Small.png';
const SETTINGS_SRC = './Assets/_Images/Buttons/settings.png';
const MENU_SRC = './Assets/_Images/Buttons/BurgerMenu/menu_4x.png';
const CLOSE_SRC = './Assets/_Images/Buttons/BurgerMenu/close_2x.png';
const BACK_ARROW_SRC = './Assets/_Images/DropDown/Arrow_Left.png';
const TOP_BAR_HEIGHT = '7.2rem';
const TOP_BAR_INLINE_PADDING = 'calc(1.6rem + var(--app-root-content-crop-inset-x, 0px))';
const TOP_BAR_ICON_SIZE = '2.05rem';
const TOP_BAR_ACTION_GAP = '2rem';
const TOP_BAR_TRANSLATE_Y = '1.35rem';
const TOP_BAR_BACK_LABEL_SIZE = '1.5rem';

/**
 * TopBar
 * ------
 * Application header component used across all screens.
 *
 * Modes:
 * - "menu" → shows burger menu button (used on library screen)
 * - "back" → shows back button (used on all other screens)
 * - "actions" → hides left navigation and keeps global actions
 *
 * @fires TopBar#menu-requested
 * @fires TopBar#back-requested
 * @fires TopBar#settings-requested
 * @fires TopBar#legal-requested
 */
export class TopBar extends HTMLElement {
  /**
   * Attributes mirrored into component state.
   * Mode controls left-side button behavior.
   */
  static get observedAttributes() {
    return ['mode', 'data-menu-open'];
  }

  /**
   * Creates the top bar state.
   */
  constructor() {
    super();

    /**
     * Current visual mode of the header.
     * Determines which primary action is shown.
     */
    this._mode = 'menu';
  }

  /**
   * Returns current header mode.
   */
  get mode() {
    return this._mode;
  }

  /**
   * Sets header mode and re-renders component.
   *
   * @param {'menu'|'back'|'actions'|string} value
   */
  set mode(value) {
    const normalized = this.normalizeText(value, 'menu');

    this._mode = normalized;
    this.setAttribute('mode', normalized);
    this.render();
  }

  /**
   * Lifecycle: component is attached to DOM.
   * Initial render is triggered here.
   */
  connectedCallback() {
    this.render();
  }

  /**
   * Syncs attribute changes to internal state.
   *
   * Ensures external attribute updates keep UI consistent.
   */
  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return;

    if (name === 'mode') {
      this._mode = this.normalizeText(newValue, 'menu');
    }

    if (name === 'data-menu-open') {
    }

    this.render();
  }

  /**
   * Main render function.
   *
   * Rebuilds the entire header DOM tree from current state.
   * This keeps rendering predictable and stateless.
   */
  render() {
    this.replaceChildren();

    const header = document.createElement('header');
    header.setAttribute('data-role', 'top-bar');

    header.className = [
      'flex',
      'justify-between',
      'items-center',
      'px-8',
      'h-app-bar',
      'bg-app-bar',
      'text-white',
      'border-b'
    ].join(' ');

    header.style.setProperty('height', TOP_BAR_HEIGHT);
    header.style.setProperty('padding-left', TOP_BAR_INLINE_PADDING);
    header.style.setProperty('padding-right', TOP_BAR_INLINE_PADDING);

    header.append(this.createLeftButton());
    header.append(this.createRightActions());

    this.append(header);
  }

  /**
   * Creates the left-side primary action button.
   *
   * Behavior depends on current mode:
   * - menu → burger menu icon
   * - back → back arrow + label
   * - actions → invisible spacer, no navigation event
   */
  createLeftButton() {
    if (this.mode === 'actions') {
      const spacer = document.createElement('div');
      spacer.setAttribute('aria-hidden', 'true');
      spacer.className = 'w-10 h-10 translate-y-8';

      return spacer;
    }

    const isBack = this.mode === 'back';

    const isMenuOpen = this.getAttribute('data-menu-open') === 'true';

    const button = document.createElement('button');
    button.type = 'button';

    button.setAttribute(
      'aria-label',
      isBack 
        ? 'Zurück' 
        : (isMenuOpen ? 'Menü schließen' : 'Menü öffnen')
    );

    button.className = [
      'flex',
      'items-center',
      'justify-center',
      'gap-2',
      'bg-transparent',
      'border-none',
      'cursor-default',
      'select-none',
      'text-white',
      'translate-y-8',
    ].join(' ');
    button.style.setProperty('transform', `translateY(${TOP_BAR_TRANSLATE_Y})`);

    if (isBack) {
      button.style.translate = '-7px';
    }

    const icon = document.createElement('img');
    icon.alt = '';

    icon.src = isBack
      ? BACK_ARROW_SRC
      : (isMenuOpen ? CLOSE_SRC : MENU_SRC);

    icon.className = 'w-10 h-10';
    icon.style.setProperty('width', TOP_BAR_ICON_SIZE);
    icon.style.setProperty('height', TOP_BAR_ICON_SIZE);

    button.appendChild(icon);

    if (isBack) {
      const label = document.createElement('span');
      label.textContent = 'Zurück';

      label.className = [
        'text-3xl',
        'text-white',
        'opacity-90'
      ].join(' ');
      label.style.setProperty('font-size', TOP_BAR_BACK_LABEL_SIZE);

      button.appendChild(label);
    }

    button.addEventListener('click', () => {
      this.dispatchEvent(
        new CustomEvent(
          isBack ? 'back-requested' : 'menu-requested',
          { bubbles: true }
        )
      );
    });

    return button;
  }

  /**
   * Creates right-side action icons.
   *
   * These are global app actions (not screen-specific).
   */
  createRightActions() {
    const wrapper = document.createElement('div');

    wrapper.className = [
      'flex',
      'items-center',
      'gap-8',
      'translate-y-8'
    ].join(' ');
    wrapper.style.setProperty('gap', TOP_BAR_ACTION_GAP);
    wrapper.style.setProperty('transform', `translateY(${TOP_BAR_TRANSLATE_Y})`);

    wrapper.append(
      this.createIconButton('legal-requested', LOGO_SRC, 'Rechtliches öffnen'),
      this.createIconButton('settings-requested', SETTINGS_SRC, 'Einstellungen öffnen')
    );

    return wrapper;
  }

  /**
   * Creates a simple icon button used for global actions.
   *
   * @param {string} eventName Event emitted on click
   * @param {string} src Icon source
   * @param {string} labelText Accessible button label.
   */
  createIconButton(eventName, src, labelText) {
    const button = document.createElement('button');

    button.type = 'button';

    button.setAttribute('aria-label', labelText);

    button.className = [
      'bg-transparent',
      'border-none',
      'p-0',
      'cursor-default',
      'flex',
      'items-center',
      'justify-center'
    ].join(' ');

    const img = document.createElement('img');
    img.src = src;
    img.alt = '';

    img.className = 'w-10 h-10';
    img.style.setProperty('width', TOP_BAR_ICON_SIZE);
    img.style.setProperty('height', TOP_BAR_ICON_SIZE);

    button.appendChild(img);

    button.addEventListener('click', () => {
      this.dispatchEvent(
        new CustomEvent(eventName, { bubbles: true })
      );
    });

    return button;
  }

  /**
   * Normalizes unknown input into safe string values.
   */
  normalizeText(value, fallback = '') {
    const text = String(value ?? '').trim();
    return text || fallback;
  }
}

if (!customElements.get('top-bar')) {
  customElements.define('top-bar', TopBar);
}
