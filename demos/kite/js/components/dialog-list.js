/**
 * Renders the ordered visual novel dialog history as chat bubbles.
 *
 * DialogList owns only the chat list layout and alignment. It intentionally
 * does not import or register <dialog-box>; the application component registry
 * loads component modules before screens render.
 */
export class DialogList extends HTMLElement {
  /**
   * Creates the dialog list state.
   */
  constructor() {
    super();
    this._dialogs = [];
    this._fontScale = 1;
    this._animationScope = '';
  }

  /**
   * Stores the dialog entries to render.
   *
   * @param {Array<object>} value Prepared dialog states from the play screen.
   */
  set dialogs(value) {
    this._dialogs = Array.isArray(value) ? value : [];
    this.render();
  }

  /**
   * Returns the currently rendered dialog entries.
   *
   * @returns {Array<object>}
   */
  get dialogs() {
    return this._dialogs;
  }

  /**
   * Sets the scale applied to child dialog boxes.
   *
   * @param {number|string} value Font scale value.
   */
  set fontScale(value) {
    const scale = Number(value);
    this._fontScale = Number.isFinite(scale) ? scale : 1;
  }

  /**
   * Returns the dialog font scale.
   *
   * @returns {number}
   */
  get fontScale() {
    return this._fontScale;
  }

  /**
   * Stores the current animation scope for child dialog boxes.
   *
   * @param {string} value Scope key.
   */
  set animationScope(value) {
    this._animationScope = String(value ?? '');
  }

  /**
   * Returns the current animation scope.
   *
   * @returns {string}
   */
  get animationScope() {
    return this._animationScope;
  }

  /**
   * Renders the list when connected.
   *
   * @returns {void}
   */
  connectedCallback() {
    this.render();
  }

  /**
   * Renders the chat list in chronological top-to-bottom order.
   *
   * @returns {void}
   */
  render() {
    this.replaceChildren();

    if (!this._dialogs.length) {
      return;
    }

    const list = document.createElement('div');
    list.className = 'dialog-list grid w-full gap-4';
    list.setAttribute('aria-label', 'Dialogverlauf');

    this._dialogs.forEach((dialogState, index) => {
      const kind = this.getDialogKind(dialogState);
      const row = document.createElement('div');
      row.className = this.getDialogRowClassName(kind);

      const dialog = document.createElement('dialog-box');
      const isLatestDialog = index === this._dialogs.length - 1;
      dialog.className = this.getDialogBubbleClassName(kind);
      dialog.animateText = isLatestDialog;
      dialog.animateEntrance = isLatestDialog;
      dialog.fontScale = this.fontScale;
      dialog.animationScope = this.animationScope;
      dialog.dialog = dialogState;

      row.append(dialog);
      list.append(row);
    });

    this.append(list);
  }

  /**
   * Returns the row alignment classes for a dialog kind.
   *
   * @param {string} kind Dialog kind such as player, narrator, info, or character.
   * @returns {string}
   */
  getDialogRowClassName(kind) {
    if (kind === 'player') {
      return 'dialog-list__row flex w-full justify-end';
    }

    if (kind === 'narrator' || kind === 'info') {
      return 'dialog-list__row flex w-full justify-center';
    }

    return 'dialog-list__row flex w-full justify-start';
  }

  /**
   * Returns the sizing classes for the dialog bubble wrapper.
   *
   * @param {string} kind Dialog kind.
   * @returns {string}
   */
  getDialogBubbleClassName(kind) {
    if (kind === 'player') {
      return 'dialog-list__bubble dialog-list__bubble--player block w-10/12';
    }

    return 'dialog-list__bubble block w-11/12';
  }

  /**
   * Maps story character ids to presentation kinds.
   *
   * @param {object} dialogState Prepared dialog state.
   * @returns {string}
   */
  getDialogKind(dialogState) {
    const character = String(dialogState?.character ?? '');

    if (character === '1') {
      return 'player';
    }

    if (character === '0') {
      return 'narrator';
    }

    if (character === '2' || character === '3' || character === '4') {
      return 'info';
    }

    return 'character';
  }
}

if (!customElements.get('dialog-list')) {
  customElements.define('dialog-list', DialogList);
}
