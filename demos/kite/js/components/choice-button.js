import SoundService from "../services/sound-service.js";

/**
 * Button for one visual novel choice.
 */
const choiceEntranceStates = new Set();
const CHOICE_LABEL_BASE_REM = 1.32;

export class ChoiceButton extends HTMLElement {
  /**
   * Creates the choice button and initializes animation state.
   */
  constructor() {
    super();
    this._choice = null;
    this.pulseAnimation = null;
    this.entranceAnimation = null;
    this.selectionAnimation = null;
    this.isSelecting = false;
    this._fontScale = 1;
    this.handleClick = this.handleClick.bind(this);
  }

  /**
   * Stores the choice data to display.
   *
   * @param {object|null} value Prepared choice data.
   */
  set choice(value) {
    this._choice = value && typeof value === 'object' ? value : null;
    this.render();
  }

  /**
   * Returns the currently assigned choice data.
   *
   * @returns {object|null}
   */
  get choice() {
    return this._choice;
  }

  /**
   * Sets the text scaling factor.
   *
   * @param {number|string} value Scale factor.
   */
  set fontScale(value) {
    const scale = Number(value);
    this._fontScale = Number.isFinite(scale) ? scale : 1;
  }

  /**
   * Returns the text scaling factor.
   *
   * @returns {number}
   */
  get fontScale() {
    return this._fontScale;
  }

  /**
   * Applies host styling and renders when connected.
   *
   * @returns {void}
   */
  connectedCallback() {
    this.applyHostStyles();
    this.render();
  }

  /**
   * Stops running animations when disconnected.
   *
   * @returns {void}
   */
  disconnectedCallback() {
    this.stopPulseAnimation();
    this.stopEntranceAnimation();
    this.stopSelectionAnimation();
  }

  /**
   * Renders the current choice button.
   *
   * @returns {void}
   */
  render() {
    this.stopSelectionAnimation();
    this.isSelecting = false;
    this.textContent = '';

    if (!this._choice) {
      return;
    }

    const button = document.createElement('button');
    button.type = 'button';
    button.className = this.getButtonClassName();
    this.applyChoiceAssetStyle(button);

    const selectionFill = document.createElement('span');
    selectionFill.className = [
      'choice-button__selection-fill',
      'pointer-events-none absolute inset-0 z-0 rounded-2xl opacity-0'
    ].join(' ');
    this.applySelectionFillStyle(selectionFill);

    const label = document.createElement('span');
    label.className = 'choice-button__label relative z-10 w-full whitespace-normal text-3xl font-normal leading-tight';
    label.textContent = this._choice.label;
    this.applyChoiceLabelStyle(label);

    button.append(selectionFill, label);
    button.addEventListener('click', this.handleClick);

    this.append(button);
    this.startEntranceAnimation();
    this.startPulseAnimation(button);
  }

  /**
   * Handles selection clicks.
   *
   * @returns {void}
   */
  handleClick() {
    if (!this._choice || this.isSelecting) {
      return;
    }

    SoundService.play('decisionSelected');

    this.isSelecting = true;
    this.stopPulseAnimation();

    const button = this.querySelector('button');
    if (button) {
      button.disabled = true;
    }

    const animationFinished = this.playSelectionAnimation();

    if (!animationFinished) {
      this.dispatchChoiceSelected();
      return;
    }

    animationFinished.finally(() => {
      this.dispatchChoiceSelected();
    });
  }

  /**
   * Emits the selected choice event.
   *
   * @fires ChoiceButton#choice-selected
   * @returns {void}
   */
  dispatchChoiceSelected() {
    this.dispatchEvent(new CustomEvent('choice-selected', {
      bubbles: true,
      composed: true,
      detail: {
        optionId: this._choice.optionId,
        choice: this._choice
      }
    }));
  }

  /**
   * Plays the selected-state fill animation.
   *
   * @returns {Promise<void>|null} Animation completion promise or null.
   */
  playSelectionAnimation() {
    this.stopSelectionAnimation();

    const fill = this.querySelector('.choice-button__selection-fill');
    const label = this.querySelector('.choice-button__label');

    if (!fill || this.prefersReducedMotion()) {
      this.applyStyles(fill, {
        opacity: '0.95',
        transform: 'scaleX(1)'
      });
      this.applyStyles(label, {
        color: '#ffffff'
      });
      return null;
    }

    const schedule = globalThis.requestAnimationFrame ?? ((callback) => globalThis.setTimeout?.(callback, 0));
    const clearSchedule = globalThis.cancelAnimationFrame ?? globalThis.clearTimeout;
    let frameId = null;
    let timerId = null;

    this.applyStyles(fill, {
      opacity: '0',
      transform: 'scaleX(0.01)',
      transition: 'transform 420ms ease-out, opacity 120ms ease-out'
    });
    this.applyStyles(label, {
      color: '#0f172a',
      transition: 'color 190ms ease-out 120ms'
    });

    const finished = new Promise((resolve) => {
      frameId = schedule(() => {
        this.applyStyles(fill, {
          opacity: '0.95',
          transform: 'scaleX(1)'
        });
        this.applyStyles(label, {
          color: '#ffffff'
        });

        timerId = globalThis.setTimeout?.(resolve, 430);
      });
    });

    this.selectionAnimation = {
      cancel: () => {
        if (frameId !== null) {
          clearSchedule?.(frameId);
        }

        if (timerId !== null) {
          globalThis.clearTimeout?.(timerId);
        }
      }
    };

    return finished.finally(() => {
      this.selectionAnimation = null;
    });
  }

  /**
   * Starts the idle pulse animation.
   *
   * @param {HTMLElement} button Rendered button element.
   * @returns {void}
   */
  startPulseAnimation(button) {
    this.stopPulseAnimation();

    if (!button || this.prefersReducedMotion() || typeof button.animate !== 'function') {
      return;
    }

    this.pulseAnimation = button.animate([
      { filter: 'brightness(1)', transform: 'scale(1)', boxShadow: 'none' },
      { filter: 'brightness(1.04)', transform: 'scale(0.955)', boxShadow: 'none' },
      { filter: 'brightness(1)', transform: 'scale(1)', boxShadow: 'none' }
    ], {
      duration: 1150,
      easing: 'ease-in-out',
      iterations: Infinity
    });
  }

  /**
   * Stops the idle pulse animation.
   *
   * @returns {void}
   */
  stopPulseAnimation() {
    this.pulseAnimation?.cancel?.();
    this.pulseAnimation = null;
  }

  /**
   * Starts the first-render entrance animation.
   *
   * @returns {void}
   */
  startEntranceAnimation() {
    this.stopEntranceAnimation();

    if (!this.isConnected || this.prefersReducedMotion() || typeof this.animate !== 'function') {
      return;
    }

    const choiceKey = this.getChoiceKey();

    if (choiceEntranceStates.has(choiceKey)) {
      return;
    }

    choiceEntranceStates.add(choiceKey);
    this.style.transformOrigin = '50% 50%';

    this.entranceAnimation = this.animate([
      { opacity: 0, transform: 'scaleX(0.015) scaleY(0.12)', easing: 'ease-out' },
      { opacity: 1, transform: 'scaleX(1.16) scaleY(0.32)', offset: 0.32, easing: 'ease-out' },
      { opacity: 1, transform: 'scaleX(0.82) scaleY(1.18)', offset: 0.66, easing: 'ease-out' },
      { opacity: 1, transform: 'scaleX(1.08) scaleY(0.9)', offset: 0.86, easing: 'ease-out' },
      { opacity: 1, transform: 'scaleX(1) scaleY(1)' }
    ], {
      duration: 580,
      easing: 'linear',
      fill: 'both'
    });

    this.entranceAnimation.finished
      ?.catch?.(() => { })
      ?.finally?.(() => {
        this.entranceAnimation = null;
      });
  }

  /**
   * Stops the entrance animation.
   *
   * @returns {void}
   */
  stopEntranceAnimation() {
    this.entranceAnimation?.cancel?.();
    this.entranceAnimation = null;
  }

  /**
   * Stops the selected-state animation.
   *
   * @returns {void}
   */
  stopSelectionAnimation() {
    this.selectionAnimation?.cancel?.();
    this.selectionAnimation = null;
  }

  /**
   * Builds a stable key for entrance animation bookkeeping.
   *
   * @returns {string}
   */
  getChoiceKey() {
    return [
      this._choice?.optionId ?? '',
      this._choice?.eventId ?? '',
      this._choice?.targetId ?? '',
      this._choice?.label ?? ''
    ].join('|');
  }

  /**
   * Returns whether the user prefers reduced motion.
   *
   * @returns {boolean}
   */
  prefersReducedMotion() {
    return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches === true;
  }

  /**
   * Applies the image-backed choice button styling.
   *
   * @param {HTMLElement} button Button element to style.
   * @returns {void}
   */
  applyChoiceAssetStyle(button) {
    Object.assign(button.style, {
      backgroundImage: 'url("./Assets/Buttons/roundedarea.png")',
      backgroundSize: '100% 100%',
      backgroundRepeat: 'no-repeat',
      backgroundPosition: 'center center',
      backgroundColor: '#ffffff',
      color: '#101b2d',
      isolation: 'isolate'
    });
  }

  /**
   * Returns CSS classes for the button element.
   *
   * @returns {string}
   */
  getButtonClassName() {
    return [
      'choice-button__button',
      'relative flex min-h-12 w-full items-center overflow-hidden rounded-2xl border-0 px-3 py-2 text-left text-slate-900',
      'box-border cursor-default outline-none focus-visible:ring-4 focus-visible:ring-white/60'
    ].join(' ');
  }

  /**
   * Applies host element styles.
   *
   * @returns {void}
   */
  applyHostStyles() {
    this.style.setProperty('box-sizing', 'border-box');
    this.style.setProperty('contain', 'paint');
    this.style.setProperty('display', 'block');
    this.style.setProperty('overflow', 'hidden');
  }

  /**
   * Applies styling to the animated selection fill.
   *
   * @param {HTMLElement} fill Fill element.
   * @returns {void}
   */
  applySelectionFillStyle(fill) {
    Object.assign(fill.style, {
      position: 'absolute',
      inset: '0',
      backgroundColor: 'rgb(12, 68, 127)',
      opacity: '0',
      transform: 'scaleX(0.01)',
      transformOrigin: '50% 50%',
      zIndex: '1'
    });
  }

  /**
   * Applies styling to the choice label.
   *
   * @param {HTMLElement} label Label element.
   * @returns {void}
   */
  applyChoiceLabelStyle(label) {
    Object.assign(label.style, {
      position: 'relative',
      zIndex: '2',
      fontSize: this.getScaledLabelFontSize()
    });
  }

  /**
   * Calculates the scaled label font size.
   *
   * @returns {string}
   */
  getScaledLabelFontSize() {
    const size = Math.round(CHOICE_LABEL_BASE_REM * this.fontScale * 1000) / 1000;

    return `${size}rem`;
  }

  /**
   * Assigns style properties to an element when available.
   *
   * @param {HTMLElement} element Element to style.
   * @param {object} styles Style values.
   * @returns {void}
   */
  applyStyles(element, styles) {
    if (!element || typeof styles !== 'object') {
      return;
    }

    if (!element.style) {
      element.style = {};
    }

    Object.assign(element.style, styles);
  }
}

if (!customElements.get('choice-button')) {
  customElements.define('choice-button', ChoiceButton);
}
