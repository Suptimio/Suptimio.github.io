/**
 * Small test screen used to demonstrate router mounting.
 *
 * This screen is intentionally simple and exists only as a placeholder route
 * target while the real screens are being wired into the router.
 */
export class PlaceholderScreen extends HTMLElement {
  /**
   * Creates the placeholder screen and prepares the router reference.
   */
  constructor() {
    super();
    this.router = null;
  }

  /**
   * Renders the placeholder UI when the element enters the document.
   */
  connectedCallback() {
    this.render();
  }

  /**
   * Builds the visible placeholder content.
   */
  render() {
    this.replaceChildren();

    const screen = document.createElement('section');
    screen.className = 'placeholder-screen';

    const title = document.createElement('h1');
    title.textContent = 'Router placeholder';

    const text = document.createElement('p');
    text.textContent = 'This screen is mounted directly by AppRouter.';

    const homeButton = document.createElement('button');
    homeButton.type = 'button';
    homeButton.textContent = 'Back to home';
    homeButton.addEventListener('click', () => {
      this.router?.navigate('/');
    });

    screen.append(title, text, homeButton);
    this.append(screen);
  }
}

/**
 * Registers the placeholder-screen custom element once.
 */
export function definePlaceholderScreen() {
  if (!customElements.get('placeholder-screen')) {
    customElements.define('placeholder-screen', PlaceholderScreen);
  }
}

// Useless comment for testing purposes.