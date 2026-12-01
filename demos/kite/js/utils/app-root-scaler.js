export const APP_DESIGN_WIDTH = 360;
export const APP_DESIGN_HEIGHT = 720;

let currentAppScale = 1;

/**
 * Calculates the uniform canvas scale for the fixed app canvas.
 *
 * Wide viewports fill the available height. Narrow phone viewports cap the
 * scale by width so the transformed app never spills sideways.
 *
 * @param {number} viewportWidth Available viewport width in CSS pixels.
 * @param {number} viewportHeight Available viewport height in CSS pixels.
 * @returns {number} Positive scale value.
 */
export function calculateAppScale(viewportWidth, viewportHeight) {
  const width = Number(viewportWidth);
  const height = Number(viewportHeight);

  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return 1;
  }

  const heightScale = height / APP_DESIGN_HEIGHT;
  const widthScale = width / APP_DESIGN_WIDTH;
  const viewportRatio = width / height;
  const designRatio = APP_DESIGN_WIDTH / APP_DESIGN_HEIGHT;

  return viewportRatio < designRatio
    ? Math.min(heightScale, widthScale)
    : heightScale;
}

/**
 * Returns the currently applied app canvas scale.
 *
 * @returns {number} Active scale.
 */
export function getCurrentAppScale() {
  return currentAppScale;
}

/**
 * Starts syncing <app-root> to the viewport with proportional canvas scaling.
 *
 * @returns {Function} Cleanup callback.
 */
export function startAppRootScaler() {
  let appRoot = findAppRoot();
  let observer = null;

  /**
   * Recalculates and applies the app root scale.
   *
   * @returns {void}
   */
  const sync = () => {
    appRoot = appRoot?.isConnected === false ? findAppRoot() : appRoot ?? findAppRoot();

    if (!appRoot) {
      return;
    }

    applyAppRootScale(appRoot, getViewportSize());
  };

  /**
   * Watches for app-root to be mounted after scaler startup.
   *
   * @returns {void}
   */
  const observeAppRootMount = () => {
    if (appRoot || typeof globalThis.MutationObserver !== 'function' || !globalThis.document?.body) {
      return;
    }

    observer = new globalThis.MutationObserver(() => {
      appRoot = findAppRoot();

      if (appRoot) {
        sync();
        observer?.disconnect();
        observer = null;
      }
    });

    observer.observe(globalThis.document.body, { childList: true, subtree: true });
  };

  addViewportListeners(sync);
  observeAppRootMount();
  sync();

  return () => {
    removeViewportListeners(sync);
    observer?.disconnect();
  };
}

/**
 * Applies the calculated visual frame and scale variables to app-root.
 *
 * @param {HTMLElement} appRoot Root custom element.
 * @param {{width: number, height: number}} viewportSize Viewport size.
 * @returns {void}
 */
export function applyAppRootScale(appRoot, viewportSize) {
  const scale = calculateAppScale(viewportSize.width, viewportSize.height);
  const visualWidth = APP_DESIGN_WIDTH * scale;
  const visualHeight = APP_DESIGN_HEIGHT * scale;

  currentAppScale = scale;

  appRoot.dataset.appScale = formatScale(scale);
  appRoot.style.setProperty('--app-root-scale', formatScale(scale));
  appRoot.style.setProperty('--app-root-width', formatPixels(visualWidth));
  appRoot.style.setProperty('--app-root-height', formatPixels(visualHeight));
  appRoot.style.setProperty('--app-root-design-width', `${APP_DESIGN_WIDTH}px`);
  appRoot.style.setProperty('--app-root-design-height', `${APP_DESIGN_HEIGHT}px`);
  appRoot.style.setProperty('--app-root-content-crop-inset-x', '0px');
}

/**
 * Reads the browser viewport in CSS pixels.
 *
 * @returns {{width: number, height: number}} Viewport dimensions.
 */
export function getViewportSize() {
  const viewport = globalThis.window?.visualViewport;
  const documentElement = globalThis.document?.documentElement;
  const width = maxPositive(
    viewport?.width,
    globalThis.window?.innerWidth,
    documentElement?.clientWidth,
    APP_DESIGN_WIDTH
  );
  const height = maxPositive(
    viewport?.height,
    globalThis.window?.innerHeight,
    documentElement?.clientHeight,
    APP_DESIGN_HEIGHT
  );

  return { width, height };
}

/**
 * Finds the app root element in the document.
 *
 * @returns {HTMLElement|null}
 */
function findAppRoot() {
  return globalThis.document?.querySelector?.('app-root') ?? null;
}

/**
 * Registers viewport change listeners.
 *
 * @param {Function} listener Listener to register.
 * @returns {void}
 */
function addViewportListeners(listener) {
  globalThis.window?.addEventListener?.('resize', listener);
  globalThis.window?.addEventListener?.('orientationchange', listener);
  globalThis.window?.visualViewport?.addEventListener?.('resize', listener);
}

/**
 * Removes viewport change listeners.
 *
 * @param {Function} listener Listener to remove.
 * @returns {void}
 */
function removeViewportListeners(listener) {
  globalThis.window?.removeEventListener?.('resize', listener);
  globalThis.window?.removeEventListener?.('orientationchange', listener);
  globalThis.window?.visualViewport?.removeEventListener?.('resize', listener);
}

/**
 * Formats a number as a rounded CSS pixel value.
 *
 * @param {number} value Numeric value.
 * @returns {string}
 */
function formatPixels(value) {
  return `${round(value)}px`;
}

/**
 * Formats a scale value for CSS custom properties.
 *
 * @param {number} value Scale value.
 * @returns {string}
 */
function formatScale(value) {
  return String(round(value));
}

/**
 * Rounds a number to four decimal places.
 *
 * @param {number} value Numeric value.
 * @returns {number}
 */
function round(value) {
  return Math.round(Number(value) * 10000) / 10000;
}

/**
 * Returns the largest positive finite value from a list.
 *
 * @param {...number} values Candidate values.
 * @returns {number}
 */
function maxPositive(...values) {
  const positives = values
    .map(Number)
    .filter(value => Number.isFinite(value) && value > 0);

  return positives.length ? Math.max(...positives) : 0;
}
