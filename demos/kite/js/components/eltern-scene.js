import { FrameAnimationController } from '../utils/frame-animation-controller.js';
import { applyLayout } from '../utils/layout.js';
import { createAnimatedPropButton } from '../utils/scene-animated-prop.js';
import SoundService from '../services/sound-service.js';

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
 * Renders prepared "Eltern informieren" scene data.
 */
export class ElternScene extends HTMLElement {
  /**
   * Creates the Eltern scene state and animation controller.
   */
  constructor() {
    super();
    this._sceneData = null;
    this.lampIsOn = false;
    this.lampImage = null;
    this.lampButton = null;
    this.characterSprites = new Map();
    this.frameAnimations = new FrameAnimationController();
    this.handleLampClick = this.handleLampClick.bind(this);
  }

  /**
   * Prepared Eltern scene data from SceneService.
   *
   * @returns {object|null}
   */
  get sceneData() {
    return this._sceneData;
  }

  /**
   * Stores prepared Eltern scene data and refreshes when connected.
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
   * Renders background, lamp, parent sprites, table, and clickable props.
   *
   * @returns {void}
   */
  render() {
    this.frameAnimations.stopAll();
    this.replaceChildren();
    this.classList?.add('eltern-scene');
    this.characterSprites = new Map();

    const sceneData = this._sceneData;

    if (!sceneData) {
      return;
    }

    preloadAssets(sceneData.preloadAssets);

    const scene = document.createElement('div');
    scene.className = 'eltern-scene__content relative block h-full w-full overflow-hidden bg-sky-300';

    const background = createImage(
      'eltern-scene__background absolute z-0 h-full w-full object-fill pointer-events-none select-none',
      sceneData.backgroundSrc
    );
    const lamp = this.createLamp(sceneData.lamp);
    const characters = (sceneData.characters ?? []).map(character => this.createCharacter(character));
    const table = createImage(
      'eltern-scene__table absolute w-full object-fill pointer-events-none select-none',
      sceneData.table?.src
    );
    applyLayout(table, sceneData.table?.layout);
    const props = (sceneData.props ?? [])
      .filter(prop => Array.isArray(prop.frames) && prop.frames.length > 0)
      .map(prop => this.createInteractiveProp(prop));
    const heldMugHotspot = this.createHeldMugHotspot(sceneData.props ?? []);

    scene.append(background, lamp, ...characters, table, ...props);

    if (heldMugHotspot) {
      scene.append(heldMugHotspot);
    }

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
   * Creates the clickable lamp layer that toggles between on/off art.
   *
   * @param {object} lampData Prepared lamp data.
   * @returns {HTMLButtonElement} Lamp button.
   */
  createLamp(lampData) {
    const button = document.createElement('button');
    button.className = 'eltern-scene__lamp absolute z-10 block h-full w-full border-0 bg-transparent p-0';
    button.type = 'button';
    button.setAttribute('aria-label', lampData.label);
    button.setAttribute('aria-pressed', String(this.lampIsOn));
    applyLayout(button, lampData.layout);
    button.addEventListener?.('click', this.handleLampClick);

    const image = createImage(
      'eltern-scene__lamp-image absolute h-full w-full object-fill pointer-events-none select-none',
      this.getLampSource(lampData)
    );
    applyLayout(image, lampData.imageLayout);
    button.append(image);

    this.lampButton = button;
    this.lampImage = image;

    return button;
  }

  /**
   * Creates one parent sprite container from prepared character data.
   *
   * @param {object} characterData Prepared character data.
   * @returns {HTMLDivElement} Positioned character container.
   */
  createCharacter(characterData) {
    const container = document.createElement('div');
    container.className = [
      'eltern-scene__character-container',
      `eltern-scene__character-container--${characterData.role}`,
      'absolute pointer-events-none'
    ].join(' ');

    applyLayout(container, characterData.layout);
    container.style ??= {};
    container.style.transform = `translateY(-${CHARACTER_TOP_LIFT})`;

    const character = document.createElement('character-sprite');
    character.className = [
      'eltern-scene__character',
      `eltern-scene__character--${characterData.role}`,
      'block h-full w-full'
    ].join(' ');
    character.variant = characterData.variant;
    character.appearance = characterData.appearance;
    character.expressionType = characterData.expressionType;
    character.speaking = characterData.speaking;
    character.eventAnimation = characterData.eventAnimation;

    this.characterSprites.set(characterData.role, character);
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
      baseClass: 'eltern-scene',
      zIndex: 20
    });
  }

  /**
   * Creates the transparent interaction target for the mug held by the mother sprite.
   *
   * @param {Array<object>} props Prepared scene prop data.
   * @returns {HTMLButtonElement|null} Held mug hotspot or null.
   */
  createHeldMugHotspot(props) {
    const heldMug = props.find(prop => prop.name === 'held-mug');

    if (!heldMug) {
      return null;
    }

    const button = document.createElement('button');
    button.className = 'eltern-scene__held-mug-hotspot absolute z-30 border-0 bg-transparent p-0';
    button.type = 'button';
    button.setAttribute('aria-label', `${heldMug.label} bewegen`);
    applyLayout(button, heldMug.layout);
    button.addEventListener?.('click', () => {
      SoundService.play('boilingWater');
      this.characterSprites.get(heldMug.targetRole)?.playLayerAnimation?.(heldMug.animationLayer);
    });

    return button;
  }

  /**
   * Toggles lamp state and updates the displayed lamp image.
   *
   * @returns {void}
   */
  handleLampClick() {
    this.lampIsOn = !this.lampIsOn;
    SoundService.play(this.lampIsOn ? 'lightOn' : 'lightOff');
    this.updateLampImage();
  }

  /**
   * Resolves the lamp image source for the current on/off state.
   *
   * @param {object} lampData Prepared lamp data.
   * @returns {string|undefined} Lamp image URL.
   */
  getLampSource(lampData = this._sceneData?.lamp) {
    return this.lampIsOn ? lampData?.onSrc : lampData?.offSrc;
  }

  /**
   * Applies the current lamp source and accessible pressed state.
   *
   * @returns {void}
   */
  updateLampImage() {
    if (this.lampImage) {
      this.lampImage.src = this.getLampSource();
    }

    this.lampButton?.setAttribute('aria-pressed', String(this.lampIsOn));
  }
}

/**
 * Registers the eltern-scene custom element once.
 */
export function defineElternScene() {
  if (!customElements.get('eltern-scene')) {
    customElements.define('eltern-scene', ElternScene);
  }
}

defineElternScene();
