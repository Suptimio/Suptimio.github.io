import StorageService from '../services/storage-service.js';
import { VerticalSnapDragController } from '../utils/vertical-snap-drag-controller.js';

/**
 * Custom Web Component representing the Terms of Service screen.
 * Handles rendering, interaction logic, and persistence of acceptance state.
 */
export class TosScreen extends HTMLElement {
  /**
   * Initializes internal state and binds event handlers.
   */
  constructor() {
    super();

    /** @type {Map<any, boolean>} Tracks open/closed state of link panels */
    this.openPanels = new Map();

    /** @type {any} Optional router instance for navigation */
    this.router = null;

    this.handleCheckboxChange =
      this.handleCheckboxChange.bind(this);

    this.handleContinue =
      this.handleContinue.bind(this);

    this.handleLinkClick =
      this.handleLinkClick.bind(this);

    this.dragController = null;
    this.dragStarted = false;

  }

  /**
   * Lifecycle hook called when element is added to DOM.
   * Redirects if TOS already accepted.
   */
  connectedCallback() {
    if (this.getTosAccepted()) {
      this.router?.navigate('/play/13');
      return;
    }

    this.render();

    requestAnimationFrame(() => {
      this.setupDrag();
    });
  }

  /**
   * Lifecycle hook called when element is removed from DOM.
   * Cleans up event listeners.
   */
  disconnectedCallback() {
    this.continueButton?.removeEventListener(
      'click',
      this.handleContinue
    );

    this.tosCheckbox?.removeEventListener(
      'change',
      this.handleCheckboxChange
    );

    this.privacyCheckbox?.removeEventListener(
      'change',
      this.handleCheckboxChange
    );

    this.linkButtons?.forEach(button => {
      button.removeEventListener(
        'click',
        this.handleLinkClick
      );
    });

    this.dragController?.detach?.();
    this.dragController = null;
  }

  /**
   * Checks whether the user has accepted the Terms of Service.
   * @returns {boolean}
   */
  getTosAccepted() {
    return StorageService.get(StorageService.KEYS.TOS_ACCEPTED, 'false') === 'true';
  }

  /**
   * Persists the Terms of Service acceptance state.
   * @param {boolean} value
   */
  setTosAccepted(value) {
    StorageService.set(
      StorageService.KEYS.TOS_ACCEPTED,
      value ? 'true' : 'false'
    );
  }

  /**
   * Updates the arrow icon of a link button depending on open state.
   * @param {HTMLElement} button
   * @param {boolean} isOpen
   */
  updateLinkIcon(button, isOpen) {
    const icon = button.querySelector('.tos-link-icon');
    if (!icon) return;

    icon.src = isOpen
      ? './Assets/_Images/DropDown/Arrow_Down.png'
      : './Assets/_Images/DropDown/Arrow_Right.png';
  }

  /**
   * Handles checkbox state changes and enables/disables continue button.
   */
  handleCheckboxChange() {
    const enabled =
      this.tosCheckbox.checked &&
      this.privacyCheckbox.checked;

    this.continueButton.disabled =
      !enabled;
  }

  /**
   * Handles continue button click: sets acceptance state and navigates.
   */
  handleContinue() {
    this.setTosAccepted(true);

    this.dispatchEvent(
      new CustomEvent('tos-accepted', {
        bubbles: true,
        composed: true
      })
    );

    this.router?.navigate('/play/13');
  }

  /**
   * Handles click on Terms/Privacy/Imprint links.
   * Loads and toggles corresponding text panels.
   * @param {MouseEvent} event
   */
  async handleLinkClick(event) {
    const button = event.currentTarget;
    const type = button.dataset.type;

    const existing = button.nextElementSibling;

    if (existing && existing.classList.contains('tos-panel')) {
      const isHidden = !existing.hidden;
      existing.hidden = isHidden;

      this.openPanels.set(button, !isHidden);
      this.updateLinkIcon(button, !isHidden);

      return;
    }

    this.linkButtons.forEach(btn => {
      const panel = btn.nextElementSibling;
      if (panel && panel.classList.contains('tos-panel')) {
        panel.hidden = true;
        this.updateLinkIcon(btn, false);
        this.openPanels.set(btn, false);
      }
    });

    const panel = document.createElement('div');
    panel.className = 'tos-panel';
    panel.hidden = false;

    panel.style.marginTop = '-1.25rem';
    panel.style.marginBottom = '4.25rem';
    panel.style.fontSize = '1.15rem';
    panel.style.lineHeight = '1.25';
    panel.style.letterSpacing = '0.02em';
    panel.style.whiteSpace = 'pre-wrap';
    panel.style.color = '#f4f8fb';
    panel.style.cursor = 'default';

    button.insertAdjacentElement('afterend', panel);

    const container = document.createElement('div');
    container.className = 'tos-text';
    panel.appendChild(container);

    const pathMap = {
      tos: './Assets/Resources/TermsOfUse.txt',
      privacy: './Assets/Resources/PrivacyPolicy.txt',
      imprint: './Assets/Resources/LegalNotice.txt'
    };

    try {
      const response = await fetch(pathMap[type]);

      if (!response.ok) throw new Error();

      const text = await response.text();
      this.renderTextInto(text, container);

      this.openPanels.set(button, true);
      this.updateLinkIcon(button, true);

    } catch {
      panel.textContent = 'Fehler beim Laden.';

      this.openPanels.set(button, true);
      this.updateLinkIcon(button, true);
    }
  }

  /**
   * Renders the full Terms of Service screen UI.
   */
  render() {
    this.replaceChildren();
    this.linkButtons = [];

    if (!document.getElementById('kite-lato-font')) {
      const style = document.createElement('style');
      style.id = 'kite-lato-font';
      style.textContent = `@font-face {
        font-family: 'Lato';
        src: url('./Assets/Fonts/Lato/Lato-Regular.ttf') format('truetype');
        font-weight: 400;
        font-style: normal;
        font-display: swap;
      }`;
      document.head.appendChild(style);
    }

    const screen =
      document.createElement('section');

    screen.className = [
      'tos-screen',
      'w-full',
      'h-full',
      'flex',
      'items-center',
      'justify-center'
    ].join(' ');

    screen.style.backgroundImage =
      'url("./Assets/_Images/SceneBase/Background_Blue.png")';

    screen.style.backgroundSize =
      'cover';

    screen.style.backgroundPosition =
      'center';

    screen.style.boxSizing = 'border-box';
    screen.style.paddingLeft = '2rem';
    screen.style.paddingRight = '2rem';

    const frame =
      document.createElement('div');

    frame.className = [
      'w-full',
      'h-full',
      'max-w-[41rem]',
      'flex',
      'justify-center'
    ].join(' ');

    frame.style.height = '100%';
    frame.style.display = 'flex';
    frame.style.alignItems = 'center';
    frame.style.boxSizing = 'border-box';

    const content =
      document.createElement('div');

    content.className = [
      'flex',
      'flex-col',
      'w-full',
      'max-w-[25.5rem]',
      'tos-app'
    ].join(' ');

    content.style.flex = '1';
    content.style.height = '100%';
    content.style.overflowY = 'auto';
    content.style.scrollbarWidth = 'none';
    content.style.msOverflowStyle = 'none';

    content.style.scrollbarWidth = 'none';
    content.style.paddingTop = '1.5rem';
    content.style.paddingLeft = '1.5rem';
    content.style.paddingRight = '1.5rem';
    content.style.paddingBottom = '1.5rem';
    content.style.gap = '1.4rem';
    content.style.color = '#f4f8fb';
    content.style.fontFamily = "Lato, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial";
    content.style.display = 'flex';
    content.style.flexDirection = 'column';

    const logo =
      document.createElement('img');

    logo.src =
      './Assets/StreamingAssets/kite_logo_ohne_II.png';

    logo.alt = 'KITE';

    logo.style.width = '20%';
    logo.style.maxWidth = '10.625rem';
    logo.style.margin = '8.25rem auto -0.6rem auto';

    const links =
      document.createElement('div');

    links.className =
      'flex flex-col';

    links.style.gap =
      '0.625rem';
    links.style.paddingTop = '0.25rem';

    /**
     * Creates a clickable link button for a legal document.
     * @param {string} label
     * @param {string} type
     * @returns {HTMLButtonElement}
     */
    const createLinkButton = (label, type) => {
      const button = document.createElement('button');

      button.type = 'button';
      button.dataset.type = type;

      button.style.display = 'flex';
      button.style.justifyContent = 'space-between';
      button.style.alignItems = 'center';
      button.style.padding = '0.75rem 0';
      button.style.background = 'transparent';
      button.style.border = 'none';
      button.style.color = 'inherit';
      button.style.cursor = 'default';
      button.style.fontSize = '1.3rem';
      button.style.lineHeight = '2.0';
      button.style.width = '100%';
      button.style.borderBottom = 'none';
      button.style.textAlign = 'left';

      const text = document.createElement('span');
      text.textContent = label;

      const icon = document.createElement('img');
      icon.className = 'tos-link-icon';
      icon.src = './Assets/_Images/DropDown/Arrow_Right.png';
      icon.alt = '';

      icon.style.width = '2.7rem';
      icon.style.height = '2.7rem';

      button.append(text, icon);

      button.addEventListener('click', this.handleLinkClick);

      return button;
    };

    const tosLink =
      createLinkButton(
        'Nutzungsbedingungen',
        'tos'
      );

    const privacyLink =
      createLinkButton(
        'Datenschutzerklärung',
        'privacy'
      );

    const imprintLink =
      createLinkButton(
        'Impressum',
        'imprint'
      );

    this.linkButtons = [
      tosLink,
      privacyLink,
      imprintLink
    ];

    links.append(
      tosLink,
      privacyLink,
      imprintLink
    );

    links.style.display = 'flex';
    links.style.flexDirection = 'column';
    links.style.gap = '0.625rem';

    /**
     * Creates a custom checkbox UI element.
     * @param {string} id
     * @param {string} text
     * @returns {{label: HTMLLabelElement, input: HTMLInputElement}}
     */
    const createCheckbox = (id, text) => {
      const label = document.createElement('label');

      label.className = [
        'flex',
        'w-full',
        'items-center',
      ].join(' ');

      const input = document.createElement('input');
      input.type = 'checkbox';
      input.id = id;

      const textWrapper = document.createElement('span');
      const box = document.createElement('span');

      textWrapper.innerHTML = text;

      label.append(
        input,
        box,
        textWrapper
      );

      requestAnimationFrame(() => {
        label.style.gap = '5.8rem';
        label.style.width = '100%';
        label.style.maxWidth = '37rem';
        label.style.alignItems = 'center';
        label.style.color = '#f4f8fb';
        label.style.textAlign = 'left';

        input.style.position = 'absolute';
        input.style.opacity = '0';
        input.style.width = '0';
        input.style.height = '0';
        input.style.margin = '0';
        input.style.padding = '0';
        input.style.pointerEvents = 'none';

        box.style.display = 'inline-flex';
        box.style.alignItems = 'center';
        box.style.justifyContent = 'center';
        box.style.width = '2.25rem';
        box.style.height = '2.25rem';
        box.style.flexShrink = '0';
        box.style.backgroundColor = '#ffffff';
        box.style.color = '#000000';
        box.style.fontSize = '1.25rem';
        box.style.lineHeight = '1';
        box.style.fontWeight = '700';
        box.style.userSelect = 'none';

        /**
         * Updates the custom checkbox glyph to match the native input state.
         *
         * @returns {void}
         */
        const updateCheckboxVisual = () => {
          box.textContent = input.checked ? '✓' : '';
        };

        updateCheckboxVisual();
        input.addEventListener('change', updateCheckboxVisual);

        textWrapper.style.display = 'block';
        textWrapper.style.alignSelf = 'center';
        textWrapper.style.fontSize = '1.3rem';
        textWrapper.style.lineHeight = '1.5';
        textWrapper.style.letterSpacing = '0.02em';
        textWrapper.style.fontWeight = '300';
        textWrapper.style.textAlign = 'left';
      });

      return {
        label,
        input
      };
    };

    const tosCheckboxData =
      createCheckbox(
        'tos-checkbox',
        `
        Ich stimme den Nutzungsbedingungen zu.
        `
      );

    const privacyCheckboxData =
      createCheckbox(
        'privacy-checkbox',
        `
        Ich habe die Datenschutzerklärung zur Kenntnis genommen und gesehen, dass die App KITE maximal datensparsam ist.
        `
      );

    this.tosCheckbox = tosCheckboxData.input;

    this.privacyCheckbox = privacyCheckboxData.input;

    this.tosCheckbox.addEventListener(
      'change',
      this.handleCheckboxChange
    );

    tosCheckboxData.label.style.marginTop = '1.5rem';

    privacyCheckboxData.label.style.marginTop = '0.5rem';

    this.privacyCheckbox.addEventListener(
      'change',
      this.handleCheckboxChange
    );

    this.continueButton = document.createElement('button');
    this.continueButton.addEventListener(
      'click',
      this.handleContinue
    );

    this.continueButton.type = 'button';
    this.continueButton.textContent = 'WEITER';
    this.continueButton.disabled = true;
    this.continueButton.style.height = '44px';
    this.continueButton.style.border = '2px solid rgba(239,246,255,0.9)';
    this.continueButton.style.background = 'rgba(8,31,65,0.12)';
    this.continueButton.style.color = '#f4f8ff';
    this.continueButton.style.fontWeight = '400';
    this.continueButton.style.borderRadius = '4px';
    this.continueButton.style.fontSize = '1.25rem';
    this.continueButton.style.letterSpacing = '0.04em';
    this.continueButton.style.transition = 'transform 150ms ease';
    this.continueButton.style.marginTop = '1.2rem';
    this.continueButton.style.display = 'block';
    this.continueButton.style.width = '42%';
    this.continueButton.style.marginLeft = 'auto';
    this.continueButton.style.marginRight = 'auto';
    this.continueButton.style.textAlign = 'center';
    this.continueButton.style.padding = '0 1rem';
    this.continueButton.style.flexShrink = '0';
    this.continueButton.style.flexGrow = '0';

    content.append(
      logo,
      links,
      tosCheckboxData.label,
      privacyCheckboxData.label,
      this.continueButton
    );

    frame.append(content);
    screen.append(frame);
    this.append(screen);
  }

  /**
   * Escapes HTML special characters to prevent injection issues.
   * @param {string} str
   * @returns {string}
   */
  escapeHTML(str) {
    return str
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  /**
   * Renders formatted text (including headings and links) into a container.
   * @param {string} text
   * @param {HTMLElement} container
   */
  renderTextInto(text, container) {
    container.innerHTML = '';

    const lines = text.split(/\r?\n/);
    const linkRegex = /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g;

    lines.forEach(line => {
      const trimmed = line.trim();

      if (trimmed.startsWith('##')) {
        const heading = document.createElement('p');
        heading.className = 'tos-text-heading';

        heading.style.fontSize = '1.25rem';
        heading.style.lineHeight = '1.25';
        heading.style.fontWeight = '400';
        heading.style.letterSpacing = '0.10em';
        heading.style.marginTop = '1.2rem';
        heading.style.marginBottom = '0.4rem';

        const strong = document.createElement('strong');
        strong.textContent = trimmed.replace(/^#+\s*/, '');

        heading.appendChild(strong);
        container.appendChild(heading);
        return;
      }

      if (trimmed === '') {
        const empty = document.createElement('p');
        empty.innerHTML = '&nbsp;';
        container.appendChild(empty);
        return;
      }

      const paragraph = document.createElement('p');
      paragraph.className = 'tos-text-line';

      let html = this.escapeHTML(line);

      html = html.replace(linkRegex, (_, label, url) => {
        return `
          <a
            href="${url}"
            target="_blank"
            rel="noopener noreferrer"
            style="
              color: #0000FF;
              text-decoration: underline;
            "
          >
            ${label}
          </a>
        `;
      });

      paragraph.innerHTML = html;
      container.appendChild(paragraph);
    });
  }
  /**
   * Sets the drag event up using the VerticalSnapDragController.
   * The controller handles all drag logic, including momentum and snapping.
   * Entire screen is draggable with vertical snap-back behavior (like mobile).
   */
  setupDrag() {
    const scrollContainer = this.querySelector('.tos-app');
    if (!scrollContainer) return;

    // Bounds with overscroll allowance for mobile-like snap-back
    /**
     * Calculates vertical drag bounds for the TOS viewport.
     *
     * @returns {{min: number, max: number}} Drag bounds.
     */
    const calculateBounds = () => {
      const scrollHeight = scrollContainer.scrollHeight;
      const clientHeight = scrollContainer.clientHeight;
      const maxScroll = Math.max(0, scrollHeight - clientHeight);

      // Allow overscroll of ~50% viewport height in both directions
      const overscrollAmount = clientHeight * 0.5;

      return {
        min: -overscrollAmount,          // Allow pulling down beyond top
        max: maxScroll + overscrollAmount // Allow pulling up beyond bottom
      };
    };

    this.dragController = new VerticalSnapDragController(scrollContainer, {
      getBounds: calculateBounds,
      onScroll: () => {
        // Optional: Add effects here if needed
      }
    });

    this.dragController.attach();

    // Add visual feedback for dragging

    scrollContainer.style.overscrollBehavior = 'none';
    document.body.style.overscrollBehavior = 'none';
    scrollContainer.style.webkitOverflowScrolling = 'touch';
  }
}

/**
 * Defines the <tos-screen> custom element if not already registered.
 */
export function defineTosScreen() {
  if (!customElements.get('tos-screen')) {
    customElements.define(
      'tos-screen',
      TosScreen
    );
  }
}
