/**
 * Confirmation popup shown before restoring the latest visual novel choice.
 */
export class RedoChoicePopup extends HTMLElement {
  /**
   * Creates popup state and binds action handlers.
   */
  constructor() {
    super();
    this._fontScale = 1;
    this._themeColor = '#07192d';
    this.handleCancel = this.handleCancel.bind(this);
    this.handleConfirm = this.handleConfirm.bind(this);
  }

  /**
   * Renders the popup when it is attached to the DOM.
   *
   * @returns {void}
   */
  connectedCallback() {
    this.render();
  }

  /**
   * Stores the settings font scale used by popup copy and actions.
   *
   * @param {number} value Font scale from SettingsService.
   */
  set fontScale(value) {
    const scale = Number(value);
    this._fontScale = Number.isFinite(scale) ? scale : 1;
    this.render();
  }

  /**
   * Returns the active font scale multiplier.
   *
   * @returns {number} Font scale from settings, or 1 by default.
   */
  get fontScale() {
    return this._fontScale;
  }

  /**
   * Stores the active novel accent color.
   *
   * @param {string} value CSS color value.
   */
  set themeColor(value) {
    const color = String(value ?? '').trim();
    this._themeColor = color || '#07192d';
    this.render();
  }

  /**
   * Returns the popup accent color.
   *
   * @returns {string} CSS color value used for the dialog panel.
   */
  get themeColor() {
    return this._themeColor;
  }

  /**
   * Renders the modal-style confirmation popup.
   *
   * @returns {void}
   */
  render() {
    this.replaceChildren();
    this.classList?.add?.('redo-choice-popup');

    Object.assign(this.style, {
      position: 'absolute',
      inset: '0',
      zIndex: '50',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '1rem 0.4rem',
      backgroundColor: 'rgba(7, 25, 45, 0.52)',
      backdropFilter: 'blur(4px)',
      boxSizing: 'border-box',
      overflowY: 'auto',
      pointerEvents: 'auto'
    });

    const icon = this.createIcon();
    const dialog = document.createElement('section');
    dialog.className = 'redo-choice-popup__dialog';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'redo-choice-popup-title');
    Object.assign(dialog.style, {
      width: '100%',
      maxWidth: '30rem',
      borderRadius: '1rem',
      backgroundColor: this.themeColor,
      color: '#ffffff',
      minHeight: '24rem',
      padding: '3.5rem 1.8rem 1.3rem',
      boxSizing: 'border-box',
      position: 'relative',
      zIndex: '2',
      marginTop: '15.5rem'
    });

    const message = document.createElement('p');
    message.id = 'redo-choice-popup-title';
    message.className = 'redo-choice-popup__message';
    message.textContent = 'Bist du sicher, dass Du deine Entscheidung rückgängig machen möchtest?';
    Object.assign(message.style, {
      margin: '0px 0px 6.2rem',
      fontSize: this.getScaledRem(1.35),
      lineHeight: '1.45',
      fontWeight: '400'
    });

    const actions = document.createElement('div');
    actions.className = 'redo-choice-popup__actions';
    Object.assign(actions.style, {
      display: 'grid',
      justifyItems: 'center',
      gap: '1.7rem'
    });

    const cancelButton = this.createButton('WEITERSPIELEN', 'cancel');
    const confirmButton = this.createButton('RÜCKGÄNGIG MACHEN', 'confirm');

    actions.append(cancelButton, confirmButton);
    dialog.append(message, actions);
    this.append(icon, dialog);
  }

  /**
   * Creates the static cancel icon shown above the confirmation card.
   *
   * @returns {HTMLImageElement} Static popup icon.
   */
  createIcon() {
    const icon = document.createElement('img');
    icon.className = 'redo-choice-popup__icon';
    icon.src = 'Assets/IconsAndLogos/Icon_Cancel.png';
    icon.alt = '';
    icon.draggable = false;
    Object.assign(icon.style, {
      position: 'absolute',
      top: '5.2rem',
      left: '50%',
      zIndex: '1',
      width: '30rem',
      height: '30rem',
      objectFit: 'contain',
      transform: 'translateX(-50%)',
      pointerEvents: 'none'
    });

    return icon;
  }

  /**
   * Creates one popup action button.
   *
   * @param {string} label Button label.
   * @param {'cancel'|'confirm'} action Button action.
   * @returns {HTMLButtonElement} Configured button.
   */
  createButton(label, action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `redo-choice-popup__button redo-choice-popup__button--${action}`;
    button.textContent = label;
    Object.assign(button.style, {
      width: '17.2rem',
      minHeight: '3.8rem',
      borderRadius: '1rem',
      border: action === 'cancel' ? '0' : '0.15rem solid #ffffff',
      backgroundColor: action === 'cancel' ? '#ffffff' : 'transparent',
      color: action === 'cancel' ? '#101b2d' : '#ffffff',
      fontSize: this.getScaledRem(1.1),
      fontWeight: '900',
      letterSpacing: '0',
      cursor: 'default'
    });

    button.addEventListener('click', action === 'cancel' ? this.handleCancel : this.handleConfirm);

    return button;
  }

  /**
   * Returns a rounded rem value scaled by the current font setting.
   *
   * @param {number} baseRem Base rem size.
   * @returns {string} CSS rem value.
   */
  getScaledRem(baseRem) {
    const value = Math.round(baseRem * this.fontScale * 1000) / 1000;
    return `${value}rem`;
  }

  /**
   * Emits the cancellation event.
   *
   * @param {Event} event Click event.
   * @returns {void}
   */
  handleCancel(event) {
    event?.stopPropagation?.();
    this.dispatchEvent(new CustomEvent('redo-cancelled', {
      bubbles: true,
      composed: true
    }));
  }

  /**
   * Emits the confirmation event.
   *
   * @param {Event} event Click event.
   * @returns {void}
   */
  handleConfirm(event) {
    event?.stopPropagation?.();
    this.dispatchEvent(new CustomEvent('redo-confirmed', {
      bubbles: true,
      composed: true
    }));
  }
}

if (!customElements.get('redo-choice-popup')) {
  customElements.define('redo-choice-popup', RedoChoicePopup);
}
