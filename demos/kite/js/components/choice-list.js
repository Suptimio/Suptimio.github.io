import SoundService from "../services/sound-service.js";

/**
 * Renders the current choice state prepared by NovelService.
 *
 * ChoiceList owns only the list layout. It intentionally does not import or
 * register <choice-button>; the application component registry is responsible
 * for loading component modules before screens render.
 */
export class ChoiceList extends HTMLElement {
  /**
   * Creates the choice list state.
   */
  constructor() {
    super();
    this._choices = null;
    this._fontScale = 1;
  }

  /**
   * Stores the choices to render.
   *
   * @param {Array<object>} value Prepared choice records from the play screen.
   */
  set choices(value) {
    this._choices = Array.isArray(value) ? value : [];
    this.render();
  }

  /**
   * Returns the currently rendered choices.
   *
   * @returns {Array<object>}
   */
  get choices() {
    return this._choices ?? [];
  }

  /**
   * Sets the scale applied to child choice labels.
   *
   * @param {number|string} value Font scale value.
   */
  set fontScale(value) {
    const scale = Number(value);
    this._fontScale = Number.isFinite(scale) ? scale : 1;
  }

  /**
   * Returns the child choice font scale.
   *
   * @returns {number}
   */
  get fontScale() {
    return this._fontScale;
  }

  /**
   * Renders choices when the component connects.
   *
   * @returns {void}
   */
  connectedCallback() {
    this.render();
  }

  /**
   * Renders a light-DOM list of <choice-button> elements.
   *
   * @returns {void}
   */
  render() {
    this.classList?.add?.('choice-list', 'block', 'w-full');
    this.setAttribute('role', 'group');

    if (this._choices === null) {
      return;
    }

    this.replaceChildren();

    if (!this._choices.length) {
      return;
    }

    const list = document.createElement('div');
    list.className = this.getListClassName();
    list.setAttribute('role', 'presentation');

    for (const choice of this._choices) {
      const choiceButton = document.createElement('choice-button');
      choiceButton.fontScale = this.fontScale;
      choiceButton.choice = choice;
      list.append(choiceButton);
    }

    this.append(list);
    if (!this.isConnected) {
      return;
    }
    SoundService.play('selectionLoad');
  }

  /**
   * Returns CSS classes for the choice list wrapper.
   *
   * @returns {string}
   */
  getListClassName() {
    return 'choice-list__items grid w-full gap-3';
  }
}

if (!customElements.get('choice-list')) {
  customElements.define('choice-list', ChoiceList);
}

