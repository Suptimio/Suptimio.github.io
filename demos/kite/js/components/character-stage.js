/**
 * Passive visual stage container for story art.
 *
 * Screens pass prepared scene data; the stage mounts the declared scene tag.
 */
const STAGE_TOP_LIFT = '1.25rem';

export class CharacterStage extends HTMLElement {
  /**
   * Creates an empty stage and its mounted scene reference.
   */
  constructor() {
    super();
    this._sceneData = null;
    this.sceneElement = null;
  }

  /**
   * Stores prepared scene data and renders the matching scene component.
   *
   * @param {object|null} value Prepared scene data from PlayScreen.
   */
  set sceneData(value) {
    this._sceneData = value && typeof value === 'object' ? value : null;
    this.render();
  }

  /**
   * Returns the current prepared scene data.
   *
   * @returns {object|null} Prepared scene data or null.
   */
  get sceneData() {
    return this._sceneData;
  }

  /**
   * Returns prepared character entries for the mounted scene.
   *
   * @returns {Array<object>} Prepared character data.
   */
  get characters() {
    return this._sceneData?.characters ?? [];
  }

  /**
   * Renders the stage after the custom element is connected.
   *
   * @returns {void}
   */
  connectedCallback() {
    this.render();
  }

  /**
   * Mounts or updates the scene component declared by the prepared scene data.
   *
   * @returns {void}
   */
  render() {
    this.classList?.add('character-stage');
    Object.assign(this.style, {
      position: 'absolute',
      display: 'block',
      left: '0',
      right: '0',
      top: `-${STAGE_TOP_LIFT}`,
      bottom: '0',
      zIndex: '1',
      overflow: 'hidden'
    });

    if (!this._sceneData) {
      this.replaceChildren();
      this.sceneElement = null;
      return;
    }

    const sceneTag = this._sceneData.componentTag ?? 'intro-scene';

    if (String(this.sceneElement?.tagName ?? '').toLowerCase() === sceneTag) {
      this.sceneElement.sceneData = this._sceneData;
      return;
    }

    const sceneElement = document.createElement(sceneTag);
    sceneElement.sceneData = this._sceneData;
    this.replaceChildren(sceneElement);
    this.sceneElement = sceneElement;
  }
}

/**
 * Registers the character-stage custom element once.
 *
 * @returns {void}
 */
export function defineCharacterStage() {
  if (!customElements.get('character-stage')) {
    customElements.define('character-stage', CharacterStage);
  }
}

defineCharacterStage();
