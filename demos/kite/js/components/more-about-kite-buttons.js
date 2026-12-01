// components/more-about-kite-buttons.js

/**
 * @class MoreAboutKiteButtons
 * @extends HTMLElement
 * @description Renders the navigation cluster for the "Mehr zu KITE" view.
 * Generates a primary action button and secondary ghost buttons for application routing.
 */
const MORE_ABOUT_BUTTON_FONT_SIZE = '1.25rem';
const MORE_ABOUT_BUTTON_LINE_HEIGHT = '1.35';

export class MoreAboutKiteButtons extends HTMLElement {
  /**
   * Initializes the component and binds the event handler context.
   */
  constructor() {
    super();
    this.handleAction = this.handleAction.bind(this);
  }

  /**
   * Lifecycle callback invoked when the element is inserted into the DOM.
   * Triggers the initial render of the button group.
   */
  connectedCallback() {
    this.render();
  }

  /**
   * Clears existing content and renders the container with all navigation buttons.
   */
  render() {
    this.replaceChildren();

    const container = document.createElement('div');
    container.className = 'w-full flex flex-col mb-12';
    container.style.marginTop = '2.1rem'; 
    container.style.gap = '1.05rem';

    const btnLibrary = this.createButton('ZUR NOVEL-AUSWAHL', '/library', 0);
    const btnIntro = this.createButton('ZUR EINSTIEGSNOVEL', '/play/13', 1); 
    const btnKnowledge = this.createButton('ZUR WISSENSBASIS', '/knowledge', 2);

    container.append(btnLibrary, btnIntro, btnKnowledge);
    this.appendChild(container);
  }

  /**
   * Creates a custom styled button element for navigation.
   * Note: A <div> with role="button" is used to ensure consistent cross-browser 
   * styling by avoiding native <button> user-agent styles.
   * * @param {string} text - The display label of the button.
   * @param {string} route - The target application route.
   * @param {number} index - The index of the button to determine its visual hierarchy (0 is primary).
   * @returns {HTMLDivElement} The constructed button element.
   */
  createButton(text, route, index) {
    const button = document.createElement('div');
    
    // Accessibility and interaction attributes
    button.setAttribute('role', 'button'); 
    button.tabIndex = 0; 
    button.dataset.route = route;
    
    button.className = 'flex items-center justify-center transition-transform active:scale-[0.98]';
    
    // Core layout and typography styles
    button.style.setProperty('width', '28%');
    button.style.setProperty('min-width', '170px');
    button.style.setProperty('margin', '0 auto');
    button.style.setProperty('padding', '0.85rem 0.8rem');
    button.style.setProperty('border-radius', '2px');
    button.style.setProperty('border', '1.5px solid #3D4855');
    button.style.setProperty('letter-spacing', '0.03em');
    button.style.setProperty('cursor', 'pointer');
    button.style.setProperty('font-weight', '700');
    button.style.setProperty('font-size', MORE_ABOUT_BUTTON_FONT_SIZE);
    button.style.setProperty('line-height', MORE_ABOUT_BUTTON_LINE_HEIGHT);
    button.style.setProperty('opacity', '1');

    // Conditional visual styling based on button hierarchy
    if (index === 0) {
      button.style.setProperty('background', '#132034', 'important'); 
      button.style.setProperty('color', '#ffffff', 'important'); 
    } else {
      button.style.setProperty('background', 'transparent', 'important');
      button.style.setProperty('color', '#132034', 'important');
    }

    button.textContent = text;
    button.addEventListener('click', this.handleAction);
    
    return button;
  }

  /**
   * Handles click events on the buttons by extracting the target route 
   * and dispatching a custom 'navigate' event to the parent container.
   * * @param {Event} event - The triggered click event.
   */
  handleAction(event) {
    const route = event.currentTarget.dataset.route;
    if (route) {
      this.dispatchEvent(new CustomEvent('navigate', {
        bubbles: true,
        composed: true,
        detail: { route }
      }));
    }
  }
}

/**
 * Registers the <more-about-kite-buttons> custom element with the browser.
 */
if (!customElements.get('more-about-kite-buttons')) {
  customElements.define('more-about-kite-buttons', MoreAboutKiteButtons);
}
