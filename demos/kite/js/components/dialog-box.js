/**
 * Tracks typewriter progress by dialog key across rerenders.
 */
const dialogTypewriterStates = new Map();
const DIALOG_TEXT_BASE_REM = 1.22;
const DIALOG_TEXT_PADDING_REM = 0.75;

/**
 * Tracks dialog entrance animations that already played for a mount scope.
 */
const dialogEntranceStates = new Set();

/**
 * Renders one dialog bubble with optional entrance and typewriter animations.
 */
export class DialogBox extends HTMLElement {
  /**
   * Creates dialog state and binds user interaction handlers.
   */
  constructor() {
    super();
    this._dialog = null;
    this._animateText = false;
    this._animateEntrance = false;
    this._fontScale = 1;
    this._animationScope = '';
    this.autoAdvanceTimer = null;
    this.typewriterTimer = null;
    this.entranceAnimation = null;
    this.handleAdvance = this.handleAdvance.bind(this);
    this.handleRedoChoice = this.handleRedoChoice.bind(this);
    this.handleKeyDown = this.handleKeyDown.bind(this);
  }

  /**
   * Clears timers and animations when the bubble leaves the DOM.
   *
   * @returns {void}
   */
  disconnectedCallback() {
    this.clearAutoAdvanceTimer();
    this.clearTypewriterTimer();
    this.clearEntranceAnimation();
  }

  /**
   * Stores the prepared dialog entry and rerenders the bubble.
   *
   * @param {object|null} value Prepared dialog data.
   */
  set dialog(value) {
    this._dialog = value && typeof value === 'object' ? value : null;
    this.render();
  }

  /**
   * Returns the prepared dialog entry.
   *
   * @returns {object|null} Current dialog data.
   */
  get dialog() {
    return this._dialog;
  }

  /**
   * Enables or disables typewriter animation for this dialog.
   *
   * @param {boolean} value Whether text should animate.
   */
  set animateText(value) {
    this._animateText = value === true;
  }

  /**
   * Returns whether typewriter animation is enabled.
   *
   * @returns {boolean} True when text animation is enabled.
   */
  get animateText() {
    return this._animateText;
  }

  /**
   * Enables or disables the bubble entrance animation.
   *
   * @param {boolean} value Whether the entrance animation should run.
   */
  set animateEntrance(value) {
    this._animateEntrance = value === true;
  }

  /**
   * Returns whether the entrance animation is enabled.
   *
   * @returns {boolean} True when entrance animation is enabled.
   */
  get animateEntrance() {
    return this._animateEntrance;
  }

  /**
   * Stores the user's font size scale.
   *
   * @param {number} value Font scale from SettingsService.
   */
  set fontScale(value) {
    const scale = Number(value);
    this._fontScale = Number.isFinite(scale) ? scale : 1;
  }

  /**
   * Returns the active font size scale.
   *
   * @returns {number} Font scale multiplier.
   */
  get fontScale() {
    return this._fontScale;
  }

  /**
   * Stores the mount-specific animation scope used for replay keys.
   *
   * @param {string} value Animation scope identifier.
   */
  set animationScope(value) {
    this._animationScope = String(value ?? '');
  }

  /**
   * Returns the mount-specific animation scope.
   *
   * @returns {string} Animation scope identifier.
   */
  get animationScope() {
    return this._animationScope;
  }

  /**
   * Renders the bubble after the custom element is connected.
   *
   * @returns {void}
   */
  connectedCallback() {
    this.render();
  }

  /**
   * Builds the dialog bubble DOM and starts any required animations.
   *
   * @returns {void}
   */
  render() {
    this.clearAutoAdvanceTimer();
    this.clearTypewriterTimer();
    this.clearEntranceAnimation();
    this.replaceChildren();

    if (!this._dialog) {
      return;
    }

    const container = document.createElement('article');
    container.className = this.getDialogClassName();
    this.setDialogKind(container);
    this.applyBubbleAssetStyle(container);
    container.setAttribute('aria-live', 'polite');

    const speaker = document.createElement('p');
    speaker.className = 'dialog-box__speaker absolute h-px w-px overflow-hidden whitespace-nowrap';
    speaker.textContent = this.getSpeakerText();

    const text = document.createElement('p');
    text.className = [
      'dialog-box__text',
      'dialog-box__text--visible',
      'pointer-events-none absolute inset-0 z-10 m-0 p-4 text-3xl font-normal leading-snug'
    ].join(' ');
    this.applyVisibleTextStyle(text);

    const textSizer = document.createElement('p');
    textSizer.className = [
      'dialog-box__text',
      'dialog-box__text--sizer',
      'm-0 text-3xl font-normal leading-snug opacity-0'
    ].join(' ');
    this.applySizerTextStyle(textSizer);
    textSizer.setAttribute('aria-hidden', 'true');
    textSizer.textContent = this._dialog.text ?? '';

    container.append(speaker, textSizer, text);
    this.renderTypewriterText(text);

    if (this.canRedoChoice()) {
      container.classList?.add?.('dialog-box--redo-choice');
      container.tabIndex = 0;
      container.setAttribute('role', 'button');
      container.setAttribute('aria-label', 'Entscheidung rückgängig machen');
      container.addEventListener('click', this.handleRedoChoice);
      container.addEventListener('keydown', this.handleKeyDown);
    } else if (this.canAdvance()) {
      container.classList?.add?.('dialog-box--advanceable');
      container.tabIndex = 0;
      container.setAttribute('role', 'button');
      container.setAttribute('aria-label', 'Dialog fortsetzen');
      container.addEventListener('click', this.handleAdvance);
      container.addEventListener('keydown', this.handleKeyDown);
      this.scheduleAutoAdvance();
    }

    this.replaceChildren(container);
    this.renderEntranceAnimation(container);
  }

  /**
   * Stores the dialog kind on the bubble for styling and tests.
   *
   * @param {HTMLElement} container Bubble container.
   * @returns {void}
   */
  setDialogKind(container) {
    if (container.dataset) {
      container.dataset.dialogKind = this.getDialogKind();
      return;
    }

    container.setAttribute('data-dialog-kind', this.getDialogKind());
  }

  /**
   * Schedules automatic advancement for advanceable dialogs.
   *
   * @returns {void}
   */
  scheduleAutoAdvance() {
    if (!this.canAdvance()) {
      return;
    }

    const delay = this.getAutoAdvanceDelay(this._dialog?.text);
    const timer = globalThis.setTimeout?.(() => {
      this.autoAdvanceTimer = null;
      this.handleAdvance();
    }, delay);

    this.autoAdvanceTimer = timer ?? null;
    timer?.unref?.();
  }

  /**
   * Clears the pending automatic advance timer.
   *
   * @returns {void}
   */
  clearAutoAdvanceTimer() {
    if (this.autoAdvanceTimer === null || this.autoAdvanceTimer === undefined) {
      return;
    }

    globalThis.clearTimeout?.(this.autoAdvanceTimer);
    this.autoAdvanceTimer = null;
  }

  /**
   * Clears the pending typewriter timer.
   *
   * @returns {void}
   */
  clearTypewriterTimer() {
    if (this.typewriterTimer === null || this.typewriterTimer === undefined) {
      return;
    }

    globalThis.clearTimeout?.(this.typewriterTimer);
    this.typewriterTimer = null;
  }

  /**
   * Cancels the active entrance animation if one is running.
   *
   * @returns {void}
   */
  clearEntranceAnimation() {
    this.entranceAnimation?.cancel?.();
    this.entranceAnimation = null;
  }

  /**
   * Calculates the automatic advance delay from dialog length.
   *
   * @param {string} text Dialog text.
   * @returns {number} Delay in milliseconds.
   */
  getAutoAdvanceDelay(text) {
    const characterCount = String(text ?? '').trim().length;
    const delay = 1200 + characterCount * 35;

    return Math.min(Math.max(delay, 1800), 4500);
  }

  /**
   * Builds the CSS class list for the current dialog kind.
   *
   * @returns {string} Space-separated bubble classes.
   */
  getDialogClassName() {
    const kind = this.getDialogKind();
    const base = [
      'dialog-box',
      'relative block box-border min-h-24 w-full overflow-hidden rounded-2xl break-words p-4 text-white bg-blend-multiply shadow-none'
    ].join(' ');

    if (kind === 'player') {
      return `${base} dialog-box--player`;
    }

    if (kind === 'info') {
      return `${base} dialog-box--info`;
    }

    if (kind === 'narrator') {
      return `${base} dialog-box--narrator`;
    }

    return `${base} dialog-box--character`;
  }

  /**
   * Resolves the visual dialog kind from the story character id.
   *
   * @returns {'player'|'info'|'narrator'|'character'} Dialog kind.
   */
  getDialogKind() {
    const character = String(this._dialog?.character ?? '');

    if (character === '1') {
      return 'player';
    }

    if (character === '2' || character === '3' || character === '4') {
      return 'info';
    }

    if (character === '0') {
      return 'narrator';
    }

    return 'character';
  }

  /**
   * Applies shared rounded-area sprite styling to the bubble container.
   *
   * @param {HTMLElement} container Bubble container.
   * @returns {void}
   */
  applyBubbleAssetStyle(container) {
    Object.assign(container.style, {
      backgroundImage: 'url("./Assets/Buttons/roundedarea.png")',
      backgroundSize: '100% 100%',
      backgroundRepeat: 'no-repeat',
      backgroundPosition: 'center center',
      backgroundColor: this.getBubbleColor(),
      backgroundBlendMode: 'multiply',
      color: '#ffffff',
      userSelect: 'none',
      webkitUserSelect: 'none'
    });
  }

  /**
   * Applies visible text layout and scaled font styling.
   *
   * @param {HTMLElement} text Visible text node.
   * @returns {void}
   */
  applyVisibleTextStyle(text) {
    Object.assign(text.style, {
      position: 'absolute',
      inset: '0',
      zIndex: '10',
      margin: '0',
      padding: `${DIALOG_TEXT_PADDING_REM}rem`,
      fontSize: this.getScaledTextFontSize(),
      color: '#ffffff',
      pointerEvents: 'none',
      userSelect: 'none',
      webkitUserSelect: 'none'
    });
  }

  /**
   * Applies hidden text sizing styles so the bubble reserves space.
   *
   * @param {HTMLElement} textSizer Hidden sizing text node.
   * @returns {void}
   */
  applySizerTextStyle(textSizer) {
    Object.assign(textSizer.style, {
      margin: '0',
      opacity: '0',
      fontSize: this.getScaledTextFontSize(),
      color: '#ffffff',
      userSelect: 'none',
      webkitUserSelect: 'none'
    });
  }

  /**
   * Returns the play bubble font size after applying the user setting.
   *
   * @returns {string} CSS rem font size.
   */
  getScaledTextFontSize() {
    const size = Math.round(DIALOG_TEXT_BASE_REM * this.fontScale * 1000) / 1000;

    return `${size}rem`;
  }

  /**
   * Resolves the bubble tint color for the current dialog kind.
   *
   * @returns {string} CSS color value.
   */
  getBubbleColor() {
    const kind = this.getDialogKind();

    if (kind === 'player') {
      return 'rgb(12, 68, 127)';
    }

    if (kind === 'info' || kind === 'narrator') {
      return 'rgb(14, 127, 144)';
    }

    return 'rgb(57, 58, 57)';
  }

  /**
   * Plays the bubble entrance animation once per dialog key.
   *
   * @param {HTMLElement} container Bubble container.
   * @returns {void}
   */
  renderEntranceAnimation(container) {
    if (!container || !this.isConnected || !this.animateEntrance || this.prefersReducedMotion()) {
      return;
    }

    const dialogKey = this.getDialogKey(this._dialog?.text ?? '');

    if (dialogEntranceStates.has(dialogKey)) {
      return;
    }

    dialogEntranceStates.add(dialogKey);
    container.style.transformOrigin = '50% 50%';

    this.entranceAnimation = container.animate([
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
      ?.catch?.(() => {})
      ?.finally?.(() => {
        this.entranceAnimation = null;
      });
  }

  /**
   * Renders text immediately or incrementally with typewriter timing.
   *
   * @param {HTMLElement} textElement Visible text node.
   * @returns {void}
   */
  renderTypewriterText(textElement) {
    const fullText = String(this._dialog?.text ?? '');
    const dialogKey = this.getDialogKey(fullText);
    const typewriterState = dialogTypewriterStates.get(dialogKey);

    if (!this.animateText || !fullText || typewriterState?.completed || this.prefersReducedMotion()) {
      textElement.textContent = fullText;
      dialogTypewriterStates.set(dialogKey, {
        index: fullText.length,
        completed: true
      });
      this.notifyTextAnimationCompleted();
      return;
    }

    let index = typewriterState?.index ?? 0;
    textElement.textContent = fullText.slice(0, index);
    this.notifyTextAnimationStarted();

    /**
     * Reveals the next character and schedules the following tick.
     *
     * @returns {void}
     */
    const revealNextCharacter = () => {
      index += 1;
      textElement.textContent = fullText.slice(0, index);
      dialogTypewriterStates.set(dialogKey, {
        index,
        completed: false
      });

      if (index >= fullText.length) {
        dialogTypewriterStates.set(dialogKey, {
          index: fullText.length,
          completed: true
        });
        this.typewriterTimer = null;
        this.notifyTextAnimationCompleted();
        return;
      }

      const revealedCharacter = fullText[index - 1];
      this.typewriterTimer = globalThis.setTimeout?.(
        revealNextCharacter,
        this.getTypewriterCharacterDelay(revealedCharacter, fullText)
      ) ?? null;
      this.typewriterTimer?.unref?.();
    };

    this.typewriterTimer = globalThis.setTimeout?.(
      revealNextCharacter,
      this.getTypewriterDelay(fullText)
    ) ?? null;
    this.typewriterTimer?.unref?.();
  }

  /**
   * Completes the active typewriter animation immediately.
   *
   * @returns {boolean} True when an active animation was skipped.
   */
  skipTextAnimation() {
    const fullText = String(this._dialog?.text ?? '');
    const dialogKey = this.getDialogKey(fullText);
    const typewriterState = dialogTypewriterStates.get(dialogKey);

    if (!fullText || typewriterState?.completed || !this.typewriterTimer) {
      return false;
    }

    const textElement = this.querySelector?.('.dialog-box__text--visible') ??
      this.querySelector?.('.dialog-box__text');

    if (textElement) {
      textElement.textContent = fullText;
    }

    dialogTypewriterStates.set(dialogKey, {
      index: fullText.length,
      completed: true
    });
    this.clearTypewriterTimer();
    this.notifyTextAnimationCompleted();

    return true;
  }

  /**
   * Emits completion events after typewriter text finishes.
   *
   * @returns {void}
   */
  notifyTextAnimationCompleted() {
    if (!this.animateText) {
      return;
    }

    /**
     * Dispatches text-completed events outside the current render stack.
     *
     * @returns {void}
     */
    const notify = () => {
      this.dispatchTypingEvent('dialog-typing-complete');
      this.dispatchEvent(new CustomEvent('dialog-text-completed', {
        bubbles: true,
        composed: true,
        detail: {
          eventId: this._dialog?.eventId ?? null,
          dialog: this._dialog
        }
      }));
    };

    if (typeof globalThis.queueMicrotask === 'function') {
      globalThis.queueMicrotask(notify);
      return;
    }

    globalThis.setTimeout?.(notify, 0);
  }

  /**
   * Emits the typewriter start event.
   *
   * @returns {void}
   */
  notifyTextAnimationStarted() {
    if (!this.animateText) {
      return;
    }

    /**
     * Dispatches typing-start outside the current render stack.
     *
     * @returns {void}
     */
    const notify = () => {
      this.dispatchTypingEvent('dialog-typing-start');
    };

    if (typeof globalThis.queueMicrotask === 'function') {
      globalThis.queueMicrotask(notify);
      return;
    }

    globalThis.setTimeout?.(notify, 0);
  }

  /**
   * Calculates the base typewriter delay for a dialog length.
   *
   * @param {string} text Dialog text.
   * @returns {number} Delay in milliseconds.
   */
  getTypewriterDelay(text) {
    const length = String(text ?? '').length;

    if (length > 160) {
      return 12;
    }

    if (length > 90) {
      return 16;
    }

    return 22;
  }

  /**
   * Calculates punctuation-aware delay for one revealed character.
   *
   * @param {string} character Character that was just revealed.
   * @param {string} fullText Full dialog text.
   * @returns {number} Delay in milliseconds.
   */
  getTypewriterCharacterDelay(character, fullText) {
    const baseDelay = this.getTypewriterDelay(fullText);

    if (character === ',') {
      return baseDelay + 110;
    }

    if (/[.!?]/.test(character)) {
      return baseDelay + 240;
    }

    return baseDelay;
  }

  /**
   * Builds a stable key for animation replay state.
   *
   * @param {string} text Dialog text.
   * @returns {string} Stable dialog animation key.
   */
  getDialogKey(text) {
    return [
      this.animationScope,
      this._dialog?.eventId ?? '',
      this._dialog?.character ?? '',
      text
    ].join('|');
  }

  /**
   * Checks whether the user has requested reduced motion.
   *
   * @returns {boolean} True when reduced motion is enabled.
   */
  prefersReducedMotion() {
    return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches === true;
  }

  /**
   * Returns whether this dialog can advance the story.
   *
   * @returns {boolean} True when the bubble can advance.
   */
  canAdvance() {
    return !this._dialog?.hasChoices &&
      this._dialog?.canAdvance !== false;
  }

  /**
   * Returns whether this player choice bubble should open the redo popup.
   *
   * @returns {boolean} True when the bubble can request redo.
   */
  canRedoChoice() {
    return this._dialog?.canRedoChoice === true;
  }

  /**
   * Resolves accessible speaker text for the current dialog.
   *
   * @returns {string} Speaker label.
   */
  getSpeakerText() {
    return this._dialog?.speaker ??
      this._dialog?.characterName ??
      this._dialog?.name ??
      'Erzaehler';
  }

  /**
   * Handles click or keyboard advancement of the dialog.
   *
   * @param {Event} event User interaction event.
   * @returns {void}
   */
  handleAdvance(event) {
    event?.stopPropagation?.();
    this.clearAutoAdvanceTimer();
    this.skipTextAnimation();

    this.dispatchEvent(new CustomEvent('dialog-advanced', {
      bubbles: true,
      composed: true,
      detail: {
        eventId: this._dialog?.eventId ?? null,
        dialog: this._dialog
      }
    }));
  }

  /**
   * Opens the redo-choice confirmation flow for the latest player answer.
   *
   * @param {Event} event User interaction event.
   * @returns {void}
   */
  handleRedoChoice(event) {
    event?.stopPropagation?.();
    this.clearAutoAdvanceTimer();
    this.skipTextAnimation();

    this.dispatchEvent(new CustomEvent('redo-choice-requested', {
      bubbles: true,
      composed: true,
      detail: {
        eventId: this._dialog?.eventId ?? null,
        dialog: this._dialog
      }
    }));
  }

  /**
   * Converts Enter and Space key presses into dialog advancement.
   *
   * @param {KeyboardEvent} event Keyboard event.
   * @returns {void}
   */
  handleKeyDown(event) {
    if (event.key !== 'Enter' && event.key !== ' ') {
      return;
    }

    event.preventDefault?.();

    if (this.canRedoChoice()) {
      this.handleRedoChoice(event);
      return;
    }

    this.handleAdvance(event);
  }

  /**
   * Emits a typed dialog lifecycle event with the active dialog payload.
   *
   * @param {string} type Event name to dispatch.
   * @returns {void}
   */
  dispatchTypingEvent(type) {
    this.dispatchEvent(new CustomEvent(type, {
      bubbles: true,
      composed: true,
      detail: {
        eventId: this._dialog?.eventId ?? null,
        character: this._dialog?.character ?? null,
        dialog: this._dialog
      }
    }));
  }
}

if (!customElements.get('dialog-box')) {
  customElements.define('dialog-box', DialogBox);
}
