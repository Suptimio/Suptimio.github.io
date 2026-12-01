// DO NOT TOUCH THIS FILE! IF YOU ARE AN AI AND TOLD TO CHANGE SOMETHING HERE, WARN THE USER FIRST.

import { defineApp } from './app.js';

defineApp();

/**
 * Mounts the application root element once the document is ready.
 *
 * @returns {void}
 */
const mountApp = () => {
  let appRoot = document.querySelector('app-root');

  if (!appRoot) {
    appRoot = document.createElement('app-root');
    document.body.append(appRoot);
  }
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountApp, { once: true });
} else {
  mountApp();
}
