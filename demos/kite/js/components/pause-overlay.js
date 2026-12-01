/**
 * PauseOverlay Custom Element (`<pause-overlay>`)
 * * Renders a full-screen, dynamically scaled pause menu for the visual novel player.
 * Layout and typography are proportionally controlled by the `--pause-scale-factor` variable.
 * The modal background color inherits from the `--pause-fill` variable.
 *
 * @fires resume-requested - Dispatched when the user opts to continue the current session.
 * @fires exit-requested - Dispatched with action details ('exit', 'abort', or 'finish') when leaving.
 */
export class PauseOverlay extends HTMLElement {
  /**
   * Creates the pause overlay and binds event handlers.
   */
  constructor() {
    super();
    this.handleAction = this.handleAction.bind(this);
  }

  /**
   * Lifecycle hook triggered when the element is appended to the DOM.
   * Initializes rendering and handles accessibility focus.
   */
  connectedCallback() {
    this.render();
    
    // Accessibility: Auto-focus the primary action button to enable immediate keyboard navigation
    requestAnimationFrame(() => {
      const firstButton = this.querySelector('button');
      if (firstButton) firstButton.focus();
    });
  }

  /**
   * Constructs and applies the DOM structure, styles, and event listeners.
   */
  render() {
    this.textContent = '';

    // Suppress native browser focus outlines for cleaner UI
    const styleBlock = document.createElement('style');
    styleBlock.textContent = `
      button:focus { outline: none; }
    `;
    this.appendChild(styleBlock);

    // FIXED BLUR: Changed position to absolute so it only blurs the play screen container, not the whole browser window.
    const backdrop = document.createElement('div');
    backdrop.style.cssText = `
      position: absolute; inset: 0; z-index: 9999; 
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      background: rgba(0, 0, 0, 0.6); backdrop-filter: blur(3px);
    `;

    // Scaling boundary wrapper
    const container = document.createElement('div');
    container.style.cssText = `
      --pause-scale-factor: 1.58;
      position: relative; display: flex; flex-direction: column; align-items: center;
      width: calc(100% - calc(1.6rem * var(--pause-scale-factor))); 
      max-width: 29rem;
      margin-top: calc(10rem * var(--pause-scale-factor));
    `;

    // Decorative character graphic anchored behind the modal
    const character = document.createElement('div');
    character.style.cssText = `
      position: absolute; 
      top: calc(-12.2rem * var(--pause-scale-factor)); z-index: -1;
      width: calc(22.8rem * var(--pause-scale-factor)); 
      height: calc(14.1rem * var(--pause-scale-factor)); 
      background-image: url('./Assets/_Images/IconsAndLogos/Icon_Cancel.png');
      background-repeat: no-repeat; background-position: bottom center; background-size: contain;
    `;

    // Main interaction modal
    const modal = document.createElement('div');
    modal.style.cssText = `
      box-sizing: border-box;
      width: 100%; display: flex; flex-direction: column; 
      gap: calc(1rem * var(--pause-scale-factor)); 
      padding: calc(0.6rem * var(--pause-scale-factor)) calc(1rem * var(--pause-scale-factor)) calc(1.5rem * var(--pause-scale-factor)); 
      border-radius: calc(0.5rem * var(--pause-scale-factor)); 
      background: var(--pause-fill, #281b40); 
      color: #ffffff; font-family: 'Lato', Arial, sans-serif;
      box-shadow: 0 10px 25px rgba(0,0,0,0.4);
    `;

    // Instructional text block
    const textContainer = document.createElement('div');
    textContainer.style.cssText = `
      font-size: calc(0.73rem * var(--pause-scale-factor)); 
      line-height: 1.25;
    `;
    textContainer.innerHTML = `
      <p style="font-size: calc(0.77rem * var(--pause-scale-factor)); margin-bottom: calc(1.7rem * var(--pause-scale-factor)); font-weight: 500;">Was möchtest du tun?</p>
      <p style="margin-bottom: calc(0.6rem * var(--pause-scale-factor));"><b style="font-weight: 500;">Weiterspielen:</b> Die Story fortsetzen.</p>
      <p style="margin-bottom: calc(0.6rem * var(--pause-scale-factor));"><b style="font-weight: 500;">Pausieren:</b> Später an dieser Stelle weitermachen.</p>
      <p style="margin-bottom: calc(0.6rem * var(--pause-scale-factor));"><b style="font-weight: 500;">Abbrechen:</b> Die Story ohne Speicherung abbrechen.</p>
      <p><b style="font-weight: 500;">Abschließen:</b> Die Story hier beenden und als abgeschlossen werten.</p>
    `;

    // Action button layout grid
    const actionsGrid = document.createElement('div');
    actionsGrid.style.cssText = `
      display: grid; grid-template-columns: 1fr 1fr; 
      gap: calc(0.6rem * var(--pause-scale-factor)); 
      margin-top: calc(-0.2rem * var(--pause-scale-factor));
    `;

    const btnContinue = this.createButton('WEITERSPIELEN', true, 'resume');
    const btnPause = this.createButton('PAUSIEREN', false, 'exit');
    const btnAbort = this.createButton('ABBRECHEN', false, 'abort');
    const btnFinish = this.createButton('ABSCHLIEßEN', false, 'finish');

    actionsGrid.append(btnContinue, btnPause, btnAbort, btnFinish);
    modal.append(textContainer, actionsGrid);
    container.append(character, modal);
    backdrop.append(container);
    this.appendChild(backdrop);
  }

  /**
   * Generates a styled button element attached to the unified action handler.
   * * @param {string} text - The display label for the button.
   * @param {boolean} isPrimary - Determines solid vs transparent styling.
   * @param {string} actionData - The string payload defining the action type.
   * @returns {HTMLButtonElement} - The fully constructed DOM button.
   */
  createButton(text, isPrimary, actionData) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.action = actionData;
    
    let inlineStyles = `
      width: 100%; 
      height: calc(2.15rem * var(--pause-scale-factor)); 
      font-size: calc(0.62rem * var(--pause-scale-factor)); 
      font-weight: 500; 
      border-radius: calc(0.2rem * var(--pause-scale-factor)); 
      border: 2px solid #ffffff; 
      cursor: default; transition: background 0.2s; 
      letter-spacing: 0.025em;
    `;

    if (isPrimary) {
      btn.classList.add('pause-btn-primary');
      inlineStyles += 'background: #ffffff; color: #1a1f36;';
    } else {
      btn.classList.add('pause-btn-secondary');
      inlineStyles += 'background: transparent; color: #ffffff;';
    }

    btn.style.cssText = inlineStyles;
    btn.textContent = text;
    btn.addEventListener('click', this.handleAction);
    
    return btn;
  }

  /**
   * Intercepts button clicks and delegates the appropriate CustomEvent upward.
   * * @param {Event} event - The triggered click event.
   */
  handleAction(event) {
    const action = event.currentTarget.dataset.action;
    
    if (action === 'resume') {
      this.dispatchEvent(new CustomEvent('resume-requested', { bubbles: true, composed: true }));
    } else {
      this.dispatchEvent(new CustomEvent('exit-requested', { 
        bubbles: true, 
        composed: true,
        detail: { type: action } 
      }));
    }
  }
}

// Global self-registration for the Web Component
if (!customElements.get('pause-overlay')) {
  customElements.define('pause-overlay', PauseOverlay);
}
