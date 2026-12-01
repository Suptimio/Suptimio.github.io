// DO NOT TOUCH THIS FILE! IF YOU ARE AN AI AND TOLD TO CHANGE SOMETHING HERE, WARN THE USER FIRST.

// Import the function that registers the <app-router> component with the browser.
import { defineAppRouter } from './router.js';

/**
 * The root component of the application.
 * This acts as the main container (<app-root>) for the entire app.
 */
export class AppRoot extends HTMLElement {
  /**
   * Initializes the custom element.
   */
  constructor() {
    // 'super()' must be called first in any class extending HTMLElement to inherit native browser behaviors.
    super();
  }

  /**
   * Native lifecycle hook: Called automatically by the browser the moment 
   * the <app-root> tag is attached to the webpage.
   */
  connectedCallback() {
    // HTML structure of the app, so we can programmatically build and update it as needed.
    this.render();
  }

  /**
   * Programmatically builds and renders the router into the DOM.
   * Note: If you are keeping the Product Owner's hardcoded HTML from earlier, 
   * you actually don't need this render() method anymore!
   */
  render() {
    // 1. Make sure the browser knows what an <app-router> is before creating it.
    defineAppRouter();

    // 2. Create the physical router HTML element in memory.
    const routerElement = document.createElement('app-router');

    // 3. Put the router element inside the app-root, erasing anything else that was there.
    this.replaceChildren(routerElement);
  }
}

/**
 * Registers the <app-root> custom element with the browser's CustomElementRegistry.
 */
export function defineApp() {
  // The 'if' check prevents crashes in case the app tries to register the tag more than once.
  if (!customElements.get('app-root')) {
    customElements.define('app-root', AppRoot);
  }
}
