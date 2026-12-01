import { FrameAnimationController } from '../utils/frame-animation-controller.js';
import { applyLayout } from '../utils/layout.js';
import { createAnimatedPropButton } from '../utils/scene-animated-prop.js';

const preloadedImages = new Map();
const CHARACTER_TOP_LIFT = '0.9rem';

/**
 * Creates an inert scene image with shared asset attributes.
 *
 * @param {string} className CSS classes for the image.
 * @param {string} src Image URL.
 * @returns {HTMLImageElement} Prepared image element.
 */
function createImage(className, src) {
  const image = document.createElement('img');
  image.className = className;
  image.src = src;
  image.alt = '';
  image.draggable = false;
  image.decoding = 'async';

  return image;
}

/**
 * Warms image URLs used by scene animation without adding them to the DOM.
 *
 * @param {Array<string>} paths Image URLs to preload.
 * @returns {void}
 */
function preloadAssets(paths = []) {
  if (typeof Image === 'undefined') {
    return;
  }

  for (const path of paths) {
    if (!path || preloadedImages.has(path)) {
      continue;
    }

    const image = new Image();
    image.src = path;
    preloadedImages.set(path, image);
  }
}

/**
 * Renders prepared single-character KITE novel image scenes.
 */
export class NovelArtScene extends HTMLElement {
  /**
   * Creates the novel art scene state and animation controller.
   */
  constructor() {
    super();
    this._sceneData = null;
    this.frameAnimations = new FrameAnimationController();
  }

  /**
   * Prepared novel art scene data from SceneService.
   *
   * @returns {object|null}
   */
  get sceneData() {
    return this._sceneData;
  }

  /**
   * Stores prepared scene data and refreshes when connected.
   *
   * @param {object|null} value Prepared scene data.
   */
  set sceneData(value) {
    this._sceneData = value && typeof value === 'object' ? value : null;
    this.renderIfConnected();
  }

  /**
   * Renders the scene once the custom element is connected.
   *
   * @returns {void}
   */
  connectedCallback() {
    this.render();
  }

  /**
   * Stops running prop animations when the scene leaves the DOM.
   *
   * @returns {void}
   */
  disconnectedCallback() {
    this.frameAnimations.stopAll();
  }

  /**
   * Renders background art, static images, the character sprite, and clickable props.
   *
   * @returns {void}
   */
  render() {
    this.frameAnimations.stopAll();
    this.replaceChildren();
    this.classList?.add('novel-art-scene');

    const sceneData = this._sceneData;

    if (!sceneData) {
      return;
    }

    preloadAssets(sceneData.preloadAssets);

    const scene = document.createElement('div');
    scene.className = [
      'novel-art-scene__content',
      `novel-art-scene__content--${sceneData.key}`,
      'relative block h-full w-full overflow-hidden bg-sky-300'
    ].join(' ');

    const background = createImage(
      'novel-art-scene__background absolute z-0 h-full w-full object-fill pointer-events-none select-none',
      sceneData.backgroundSrc
    );
    const staticImages = (sceneData.staticImages ?? []).map(staticImage => this.createStaticImage(staticImage));
    const characters = (sceneData.characters ?? []).map(character => this.createCharacter(character, sceneData.key));
    const props = (sceneData.props ?? []).map(prop => this.createInteractiveProp(prop));

    scene.append(background, ...staticImages, ...characters, ...props);
    this.append(scene);
  }

  /**
   * Rerenders only after the custom element has entered the DOM.
   *
   * @returns {void}
   */
  renderIfConnected() {
    if (this.isConnected) {
      this.render();
    }
  }

  /**
   * Creates a non-interactive positioned image layer.
   *
   * @param {object} staticImage Prepared static image data.
   * @returns {HTMLImageElement} Static image layer.
   */
  createStaticImage(staticImage) {
    const image = createImage(
      [
        'novel-art-scene__static-image',
        `novel-art-scene__static-image--${staticImage.name}`,
        'absolute pointer-events-none select-none'
      ].join(' '),
      staticImage.src
    );
    applyLayout(image, staticImage.layout);

    return image;
  }

  /**
   * Creates the positioned layered sprite for the scene character.
   *
   * @param {object} characterData Prepared character data.
   * @param {string} sceneKey Scene key used for stable class names.
   * @returns {HTMLDivElement} Positioned character container.
   */
  createCharacter(characterData, sceneKey) {
    const container = document.createElement('div');
    container.className = [
      'novel-art-scene__character-container',
      `novel-art-scene__character-container--${sceneKey}`,
      'absolute pointer-events-none'
    ].join(' ');

    applyLayout(container, characterData.layout);
    container.style ??= {};
    container.style.transform = `translateY(-${CHARACTER_TOP_LIFT})`;

    const character = document.createElement('character-sprite');
    character.className = [
      'novel-art-scene__character',
      `novel-art-scene__character--${sceneKey}`,
      'block h-full w-full'
    ].join(' ');
    character.variant = characterData.variant;
    character.appearance = characterData.appearance;
    character.expressionType = characterData.expressionType;
    character.speaking = characterData.speaking;
    character.eventAnimation = characterData.eventAnimation;

    container.append(character);

    return container;
  }

  /**
   * Creates a clickable prop button that animates inside a fixed frame.
   *
   * @param {object} prop Prepared prop data with animation frames.
   * @returns {HTMLButtonElement} Interactive prop button.
   */
  createInteractiveProp(prop) {
    return createAnimatedPropButton({
      prop,
      frameAnimations: this.frameAnimations,
      baseClass: 'novel-art-scene'
    });
  }
}

/**
 * Registers the novel-art-scene custom element once.
 */
export function defineNovelArtScene() {
  if (!customElements.get('novel-art-scene')) {
    customElements.define('novel-art-scene', NovelArtScene);
  }
}

defineNovelArtScene();
