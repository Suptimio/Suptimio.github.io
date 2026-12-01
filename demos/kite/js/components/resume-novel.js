/**
 * ResumeNovel Custom Element (`<resume-novel>`)
 * * Intercepts the novel loading sequence if an existing save state is detected.
 * Prompts the user to either restore their previous session or wipe it and start fresh.
 * Layout and typography are proportionally controlled by the `--prompt-scale` variable.
 *
 * @fires resume-selected - Dispatched when the user opts to load the existing save.
 * @fires restart-selected - Dispatched when the user opts to delete the save and restart.
 */
export class ResumeNovel extends HTMLElement {
  /**
   * Creates the resume prompt and binds event handlers.
   */
  constructor() {
    super();
    this.handleAction = this.handleAction.bind(this);
  }

  /**
   * Lifecycle hook triggered when the element is appended to the DOM.
   */
  connectedCallback() {
    this.render();
  }

  /**
   * Constructs and applies the DOM structure, styles, and event listeners.
   */
  render() {
    this.textContent = '';

    // Suppress native browser focus outlines for cleaner UI
    const styleBlock = document.createElement('style');
    styleBlock.textContent = `
      button:focus { outline: none !important; }
    `;
    this.appendChild(styleBlock);

    // Full-screen backdrop with blur effect
    const backdrop = document.createElement('div');
    backdrop.style.cssText = `
      position: fixed; inset: 0; z-index: 9999; 
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      background: rgba(0, 0, 0, 0.6); backdrop-filter: blur(3px);
    `;

    // Scaling boundary wrapper
    const container = document.createElement('div');
    container.style.cssText = `
      --prompt-scale: 1.8;
      position: relative; display: flex; flex-direction: column; align-items: center;
      width: calc(100% - calc(1.6rem * var(--prompt-scale))); 
      max-width: 33.2rem;
      margin-top: calc(10rem * var(--prompt-scale));
    `;

    // Decorative character graphic anchored behind the modal
    const character = document.createElement('div');
    character.style.cssText = `
      position: absolute; 
      top: calc(-12.2rem * var(--prompt-scale)); z-index: -1;
      width: calc(25rem * var(--prompt-scale)); 
      height: calc(15.5rem * var(--prompt-scale)); 
      background-image: url('./Assets/_Images/IconsAndLogos/Icon_Cancel.png');
      background-repeat: no-repeat; background-position: bottom center; background-size: contain;
    `;

    // Main interaction modal
    const modal = document.createElement('div');
    modal.style.cssText = `
      box-sizing: border-box;
      width: 100%; display: flex; flex-direction: column; 
      gap: calc(1.5rem * var(--prompt-scale)); 
      padding: calc(1.2rem * var(--prompt-scale)); 
      border-radius: calc(0.5rem * var(--prompt-scale)); 
      background: var(--pause-fill, #1a2035); 
      color: #ffffff; font-family: 'Lato', Arial, sans-serif;
      box-shadow: 0 10px 25px rgba(0,0,0,0.5);
      min-height: calc(18rem * var(--prompt-scale));
    `;

    // Instructional text block
    const textContainer = document.createElement('div');
    textContainer.style.cssText = `
      font-size: calc(0.85rem * var(--prompt-scale)); 
      line-height: 1.45;
    `;
    textContainer.textContent = "Es gibt einen gespeicherten Spielstand. Möchtest du die Novel dort fortsetzen oder möchtest du die Novel neu starten? Wenn du neu startest, wird der pausierte Spielstand gelöscht und die Novel startet am Anfang.";

    // Action button layout grid
    const actionsGrid = document.createElement('div');
    actionsGrid.style.cssText = `
      display: grid; grid-template-columns: 1fr 1fr; 
      gap: calc(0.8rem * var(--prompt-scale));
      margin-top: calc(1.5rem * var(--prompt-scale)); 
    `;

    const btnResume = this.createButton('WEITERSPIELEN', 'resume');
    const btnRestart = this.createButton('NEU STARTEN', 'restart');

    actionsGrid.append(btnResume, btnRestart);
    modal.append(textContainer, actionsGrid);
    container.append(character, modal);
    backdrop.append(container);
    this.appendChild(backdrop);
  }

  /**
   * Generates a styled action button for the prompt.
   * * @param {string} text - The display label for the button.
   * @param {string} actionData - The string payload defining the action type.
   * @returns {HTMLButtonElement} - The fully constructed DOM button.
   */
  createButton(text, actionData) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.action = actionData;
    
    btn.style.cssText = `
      width: 100%; 
      height: calc(2.5rem * var(--prompt-scale)); 
      font-size: calc(0.7rem * var(--prompt-scale)); 
      font-weight: bold; 
      border-radius: calc(0.2rem * var(--prompt-scale)); 
      border: 2px solid #ffffff; 
      cursor: default; 
      letter-spacing: 0.025em;
      background: #ffffff; color: #1a1f36;
    `;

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
      this.dispatchEvent(new CustomEvent('resume-selected', { bubbles: true, composed: true }));
    } else {
      this.dispatchEvent(new CustomEvent('restart-selected', { bubbles: true, composed: true }));
    }
  }
}

// Global self-registration for the Web Component
if (!customElements.get('resume-novel')) {
  customElements.define('resume-novel', ResumeNovel);
}
