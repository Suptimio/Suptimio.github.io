/**
 * Startup screen for the root route of the application.
 *
 * Displays the KITE startup branding and allows the user
 * to continue into the application flow.
 */
export class StartupScreen extends HTMLElement {
  /**
   * Creates the startup screen instance.
   */
  constructor() {
    super();

    this.router = null;

    this.handleStartClick = this.handleStartClick.bind(this);
  }

  /**
   * Renders the screen when attached to the DOM.
   */
  connectedCallback() {
    this.render();
  }

  /**
   * Handles navigation to the next route.
   *
   * @returns {void}
   */
  handleStartClick() {
    this.router?.navigate('/play/13');
  }

  /**
   * Builds the startup screen UI using native DOM APIs
   * and Tailwind utility classes.
   *
   * @returns {void}
   */
  render() {
    // Prevent duplicate renders
    this.replaceChildren();

    // ---------------- SCREEN
    const screen = document.createElement('section');

    screen.className = [
      'startup-screen',
      'relative',
      'w-full',
      'h-full',
      'overflow-hidden',
      'flex',
      'items-center',
      'justify-center',
      'p-2'
    ].join(' ');

    screen.style.backgroundImage =
      'url("./Assets/_Images/SceneBase/Background_Blue_upside_down.png")';

    screen.style.backgroundSize = 'cover';
    screen.style.backgroundPosition = 'center';
    screen.style.backgroundRepeat = 'no-repeat';

    // ---------------- CONTAINER
    const container = document.createElement('div');

    container.className = [
      'startup-container',
      'w-full',
      'h-full',
      'flex',
      'flex-col',
      'items-center',
      'justify-center'
    ].join(' ');

    // ---------------- CIRCLE LOGO
    const logoCircle = document.createElement('img');

    logoCircle.src = './Assets/images/Kite_Logo_im_Kreis.png';
    logoCircle.alt = 'Kite Logo';
    logoCircle.draggable = false;

    logoCircle.className = [
      'startup-logo-circle',
      'object-contain',
      'select-none'
    ].join(' ');

    // ---------------- TEXT LOGO
    const logoText = document.createElement('img');

    logoText.src = './Assets/images/kite_logo_ohne_II.png';
    logoText.alt = 'Kite';
    logoText.draggable = false;

    logoText.className = [
      'startup-logo-text',
      'object-contain',
      'select-none'
    ].join(' ');

    // ---------------- BUTTON
    const startButton = document.createElement('button');

    startButton.type = 'button';
    startButton.textContent = 'STARTEN';

    startButton.className = [
      'startup-button',
      'box-border',
      'font-bold',
      'tracking-[0.04em]',
      'transition',
      'duration-150',
      'ease-in-out',
      'active:scale-95',
      'focus-visible:outline',
      'focus-visible:outline-2',
      'focus-visible:outline-offset-4',
      'focus-visible:outline-white'
    ].join(' ');

    startButton.addEventListener('click', this.handleStartClick);

    // ---------------- BUILD
    container.append(
      logoCircle,
      logoText,
      startButton
    );

    screen.append(container);
    this.append(screen);

    // ---------------- APPLY VISUAL STYLING AFTER MOUNT
    requestAnimationFrame(() => {
      // Container spacing
      container.style.gap = '4rem';

      // Circle logo sizing
      logoCircle.style.width = '32rem';
      logoCircle.style.maxWidth = '65%';

      // Text logo sizing
      logoText.style.width = '32rem';
      logoText.style.maxWidth = '70%';

      // Button styling
      startButton.style.minWidth = '118px';
      startButton.style.minHeight = '40px';

      startButton.style.padding = '0.45rem 1rem';
      startButton.style.marginTop = '20px';

      startButton.style.border =
        '2px solid rgba(240, 245, 250, 0.95)';

      startButton.style.borderRadius = '4px';

      startButton.style.background = 'transparent';

      startButton.style.color = '#f4f8fb';

      startButton.style.fontSize = '1rem';

      startButton.style.transformOrigin = 'center';
    });
  }

  /**
   * Cleanup when removed from the DOM.
   *
   * @returns {void}
   */
  disconnectedCallback() {
    const button = this.querySelector('.startup-button');

    button?.removeEventListener('click', this.handleStartClick);
  }
}

/**
 * Registers the startup-screen custom element once.
 *
 * @returns {void}
 */
export function defineStartupScreen() {
  if (!customElements.get('startup-screen')) {
    customElements.define('startup-screen', StartupScreen);
  }
}
