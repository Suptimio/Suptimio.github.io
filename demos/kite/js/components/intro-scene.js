import { applyLayout } from '../utils/layout.js';

/**
 * Renders the prepared KITE intro background, static art, and starter character sprite.
 */
export class IntroScene extends HTMLElement {
  /**
   * Creates the intro scene state.
   */
  constructor() {
    super();
    this._sceneData = null;
  }

  /**
   * Prepared intro scene data from SceneService.
   *
   * @returns {object|null}
   */
  get sceneData() {
    return this._sceneData;
  }

  /**
   * Stores prepared intro scene data and refreshes when connected.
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
   * Renders the fixed intro background plus static images and the single layered character.
   *
   * @returns {void}
   */
  render() {
    this.replaceChildren();
    this.classList?.add('intro-scene');

    const sceneData = this._sceneData;

    if (!sceneData) {
      return;
    }

    const scene = document.createElement('div');
    scene.className = 'intro-scene__content relative h-full w-full overflow-hidden bg-sky-100';
    scene.setAttribute('aria-hidden', 'true');

    const background = document.createElement('img');
    background.className = 'intro-scene__background absolute h-full w-full object-fill pointer-events-none select-none';
    background.src = sceneData.backgroundSrc;
    background.alt = '';
    background.draggable = false;
    background.decoding = 'async';

    const staticImages = (sceneData.staticImages ?? []).map(staticImage => this.createStaticImage(staticImage));

    const characterData = sceneData.characters?.[0] ?? {};
    const characterContainer = document.createElement('div');
    characterContainer.className = 'intro-scene__character-container absolute pointer-events-none';
    applyLayout(characterContainer, characterData.layout ?? sceneData.layout?.characters?.Intro);

    const character = document.createElement('character-sprite');
    character.className = 'intro-scene__character block h-full w-full';
    character.variant = characterData.variant ?? 'intro';
    character.expressionType = characterData.expressionType;
    character.speaking = characterData.speaking;
    character.eventAnimation = characterData.eventAnimation;

    characterContainer.append(character);
    scene.append(background, ...staticImages, characterContainer);
    this.append(scene);
  }

  /**
   * Creates one fixed intro art layer.
   *
   * @param {object} staticImage Prepared static image data.
   * @returns {HTMLImageElement}
   */
  createStaticImage(staticImage) {
    const image = document.createElement('img');
    image.className = [
      'intro-scene__static-image',
      `intro-scene__static-image--${staticImage.name}`,
      'absolute pointer-events-none select-none'
    ].join(' ');
    image.src = staticImage.src;
    image.alt = '';
    image.draggable = false;
    image.decoding = 'async';
    applyLayout(image, staticImage.layout);

    return image;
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
}

/**
 * Registers the intro-scene custom element once.
 *
 * @returns {void}
 */
export function defineIntroScene() {
  if (!customElements.get('intro-scene')) {
    customElements.define('intro-scene', IntroScene);
  }
}

defineIntroScene();
