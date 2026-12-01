const BUBBLE_HEAD_SRC = './Assets/Buttons/Bubble_Head_Big.png';
const BUBBLE_BODY_SRC = './Assets/Buttons/roundedarea.png';
const PLAY_BUTTON_SRC = './Assets/Buttons/button_play.png';
const REMEMBER_BUTTON_SRC = './Assets/Buttons/Button_Remeber.png';
const FORGET_BUTTON_SRC = './Assets/Buttons/Button_Forget.png';
const UNITY_REFERENCE_WIDTH = 1080;
const UNITY_TEXTBOX_HORIZONTAL_INSET = 200;
const TEXTBOX_WIDTH_RATIO = (UNITY_REFERENCE_WIDTH - UNITY_TEXTBOX_HORIZONTAL_INSET) / UNITY_REFERENCE_WIDTH;
const DETAILS_GAP = '12px';
const DETAILS_MARGIN_TOP = '24px';
const DETAILS_PADDING = '14px 17px 18px';
const DETAILS_MIN_HEIGHT = '128px';
const DETAILS_TEXT_SIZE = '11.2px';
const DETAILS_TEXT_WEIGHT = '500';
const DETAILS_HEAD_HEIGHT = '32px';
const DETAILS_HEAD_TOP = '-26px';
const DETAILS_HEAD_WIDTH = '25px';
const DETAILS_ACTION_GAP = '12px';
const DETAILS_ACTION_FONT_SIZE = '9.8px';
const DETAILS_ACTION_FONT_WEIGHT = '600';
const DETAILS_ACTION_HEIGHT = '26px';
const DETAILS_ACTION_PADDING = '4px 8px';
const DETAILS_ACTION_WIDTH = '82px';

/**
 * Detail panel for a selected visual novel.
 *
 * @fires NovelCardDetails#play-requested when the play action is clicked.
 * @fires NovelCardDetails#bookmark-toggled when the bookmark action is clicked.
 */
export class NovelCardDetails extends HTMLElement {
  /**
   * Attributes mirrored into component state.
   *
   * @returns {string[]} Observed attribute names.
   */
  static get observedAttributes() {
    return ['show-bookmark-action'];
  }

  /**
   * Creates the novel detail panel state.
   */
  constructor() {
    super();

    this._novel = null;
    this._showBookmarkAction = true;
  }

  /**
   * Returns the current novel data.
   *
   * @returns {object|null}
   */
  get novel() {
    return this._novel;
  }

  /**
   * Sets the novel data used by the detail panel.
   *
   * @param {object|null} value Novel-like data object.
   */
  set novel(value) {
    this._novel = value && typeof value === 'object' ? value : null;
    this.render();
  }

  /**
   * Returns whether the bookmark action is visible.
   *
   * @returns {boolean}
   */
  get showBookmarkAction() {
    return this._showBookmarkAction;
  }

  /**
   * Controls whether the bookmark action button is rendered.
   *
   * @param {boolean} value Whether the bookmark action should be visible.
   */
  set showBookmarkAction(value) {
    this._showBookmarkAction = Boolean(value);
    this.render();
  }

  /**
   * Renders the detail panel when it is attached to the document.
   *
   * @returns {void}
   */
  connectedCallback() {
    this.render();
  }

  /**
   * Synchronizes observed attribute changes with component state.
   *
   * @param {string} name Changed attribute name.
   * @param {string|null} oldValue Previous attribute value.
   * @param {string|null} newValue Current attribute value.
   * @returns {void}
   */
  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) {
      return;
    }

    if (name === 'show-bookmark-action') {
      this._showBookmarkAction = newValue !== null;
      this.render();
    }
  }

  /**
   * Rebuilds the detail panel DOM from current component state.
   *
   * @returns {void}
   */
  render() {
    this.replaceChildren();
    this.applyHostStyles();

    const details = document.createElement('section');
    details.className = [
      'relative',
      'grid',
      'w-full',
      'max-w-full',
      'justify-items-start',
      'text-white'
    ].join(' ');
    details.setAttribute('data-role', 'novel-card-details');
    details.setAttribute('aria-label', `${this.getTitle()} Details`);
    details.style.setProperty('--novel-color', this.getNovelColor());
    details.style.setProperty('box-sizing', 'border-box');
    details.style.setProperty('gap', DETAILS_GAP);
    details.style.setProperty('margin-top', DETAILS_MARGIN_TOP);
    details.style.setProperty('padding', DETAILS_PADDING);
    details.style.setProperty('isolation', 'isolate');
    details.style.setProperty('min-height', DETAILS_MIN_HEIGHT);
    details.style.setProperty('overflow', 'visible');
    details.style.setProperty('position', 'relative');

    const description = this.createDescription();

    details.append(this.createBubbleBody(), this.createBubbleHead());

    if (description) {
      details.append(description);
    }

    details.append(this.createActions());
    this.append(details);
  }

  /**
   * Creates the description paragraph when the novel has summary text.
   *
   * @returns {HTMLParagraphElement|null} Description element or null.
   */
  createDescription() {
    const description = this.getDescription();

    if (!description) {
      return null;
    }

    const summary = document.createElement('p');
    summary.className = 'relative z-10 m-0 max-w-full';
    summary.setAttribute('data-role', 'novel-card-details-summary');
    summary.textContent = description;
    summary.style.setProperty('font-size', DETAILS_TEXT_SIZE);
    summary.style.setProperty('font-weight', DETAILS_TEXT_WEIGHT);
    summary.style.setProperty('line-height', '1.45');
    summary.style.setProperty('overflow-wrap', 'anywhere');

    return summary;
  }

  /**
   * Creates the colored bubble body behind the detail content.
   *
   * @returns {HTMLSpanElement} Background body element.
   */
  createBubbleBody() {
    const bubble = document.createElement('span');
    bubble.className = 'pointer-events-none absolute inset-0 z-0';
    bubble.setAttribute('aria-hidden', 'true');
    bubble.setAttribute('data-role', 'novel-card-details-background');
    bubble.setAttribute('data-asset-src', BUBBLE_BODY_SRC);
    bubble.style.setProperty('background', this.getNovelColor());
    bubble.style.setProperty('display', 'block');
    bubble.style.setProperty('inset', '0');
    bubble.style.setProperty('position', 'absolute');
    bubble.style.setProperty('border-radius', '8px');
    bubble.style.setProperty('z-index', '0');

    return bubble;
  }

  /**
   * Creates the bubble pointer above the detail panel.
   *
   * @returns {HTMLSpanElement} Bubble head element.
   */
  createBubbleHead() {
    const head = document.createElement('span');
    head.className = 'pointer-events-none absolute z-0';
    head.setAttribute('aria-hidden', 'true');
    head.setAttribute('data-role', 'novel-card-details-head');
    head.setAttribute('data-asset-src', BUBBLE_HEAD_SRC);
    head.style.setProperty('background', this.getNovelColor());
    head.style.setProperty('display', 'block');
    head.style.setProperty('height', DETAILS_HEAD_HEIGHT);
    head.style.setProperty('left', '50%');
    head.style.setProperty('mask-image', `url("${BUBBLE_HEAD_SRC}")`);
    head.style.setProperty('mask-position', 'center bottom');
    head.style.setProperty('mask-repeat', 'no-repeat');
    head.style.setProperty('mask-size', '100% 100%');
    head.style.setProperty('position', 'absolute');
    head.style.setProperty('top', DETAILS_HEAD_TOP);
    head.style.setProperty('transform', 'translateX(-50%)');
    head.style.setProperty('width', DETAILS_HEAD_WIDTH);
    head.style.setProperty('-webkit-mask-image', `url("${BUBBLE_HEAD_SRC}")`);
    head.style.setProperty('-webkit-mask-position', 'center bottom');
    head.style.setProperty('-webkit-mask-repeat', 'no-repeat');
    head.style.setProperty('-webkit-mask-size', '100% 100%');

    return head;
  }

  /**
   * Creates the play and optional bookmark actions.
   *
   * @returns {HTMLDivElement} Actions container.
   */
  createActions() {
    const actions = document.createElement('div');
    actions.className = 'relative z-10 flex w-full justify-center';
    actions.setAttribute('data-role', 'novel-card-details-actions');
    actions.style.setProperty('flex-wrap', 'nowrap');
    actions.style.setProperty('gap', DETAILS_ACTION_GAP);

    const playButton = document.createElement('button');
    playButton.className = this.getActionButtonClassName();
    playButton.type = 'button';
    playButton.setAttribute('data-role', 'novel-card-details-play');
    playButton.setAttribute('data-asset-src', PLAY_BUTTON_SRC);
    playButton.setAttribute('aria-label', `${this.getTitle()} spielen`);
    this.applyActionButtonStyles(playButton);
    this.applyButtonSprite(playButton, PLAY_BUTTON_SRC);
    playButton.append(this.createActionLabel('SPIELEN'));
    playButton.addEventListener('click', () => this.emitNovelEvent('play-requested'));
    actions.append(playButton);

    if (this.showBookmarkAction) {
      const isBookmarked = Boolean(this._novel?.bookmarked);
      const bookmarkButton = document.createElement('button');
      bookmarkButton.className = this.getActionButtonClassName();
      bookmarkButton.type = 'button';
      bookmarkButton.setAttribute('data-role', 'novel-card-details-bookmark');
      bookmarkButton.setAttribute('data-asset-src', this.getBookmarkButtonSprite());
      bookmarkButton.setAttribute('data-bookmarked', String(isBookmarked));
      bookmarkButton.setAttribute('aria-label', `${this.getTitle()} merken`);
      this.applyActionButtonStyles(bookmarkButton);
      bookmarkButton.style.setProperty('color', isBookmarked ? '#ffffff' : this.getNovelColor());
      this.applyButtonSprite(bookmarkButton, this.getBookmarkButtonSprite());
      bookmarkButton.append(
        this.createActionLabel(isBookmarked ? 'GEMERKT' : 'MERKEN', 'bookmark')
      );
      bookmarkButton.addEventListener('click', () => this.emitNovelEvent('bookmark-toggled'));
      actions.append(bookmarkButton);
    }

    return actions;
  }

  /**
   * Creates a text label for an action button.
   *
   * @param {string} text Label text.
   * @param {string} [actionType=''] Optional action type for specialized spacing.
   * @returns {HTMLSpanElement} Label element.
   */
  createActionLabel(text, actionType = '') {
    const label = document.createElement('span');
    label.className = 'relative z-10';
    label.textContent = text;

    if (actionType === 'bookmark') {
      label.style.setProperty('margin-left', '18px');
    }

    return label;
  }

  /**
   * Emits a bubbling event containing the current novel and normalized id.
   *
   * @param {string} type Event name to dispatch.
   * @returns {void}
   */
  emitNovelEvent(type) {
    this.dispatchEvent(new CustomEvent(type, {
      bubbles: true,
      detail: {
        novelId: this.getNovelId(),
        novel: this._novel
      }
    }));
  }

  /**
   * Gets the display title for the current novel.
   *
   * @returns {string} Normalized novel title.
   */
  getTitle() {
    return this.normalizeText(this._novel?.title, 'Unbenannte Novel');
  }

  /**
   * Gets the normalized description or summary for the current novel.
   *
   * @returns {string} Description text or an empty string.
   */
  getDescription() {
    return this.normalizeText(this._novel?.description || this._novel?.summary);
  }

  /**
   * Gets the normalized id for the current novel.
   *
   * @returns {string} Novel id or an empty string.
   */
  getNovelId() {
    return this.normalizeText(this._novel?.id);
  }

  /**
   * Gets the detail panel theme color.
   *
   * @returns {string} CSS color value.
   */
  getNovelColor() {
    return this.normalizeText(this._novel?.color, '#1c4b5c');
  }

  /**
   * Chooses the bookmark button sprite for the current bookmark state.
   *
   * @returns {string} Sprite asset path.
   */
  getBookmarkButtonSprite() {
    return this._novel?.bookmarked ? FORGET_BUTTON_SRC : REMEMBER_BUTTON_SRC;
  }

  /**
   * Converts a value to trimmed text with an optional fallback.
   *
   * @param {unknown} value Value to normalize.
   * @param {string} [fallback=''] Text returned when the value is empty.
   * @returns {string} Normalized text.
   */
  normalizeText(value, fallback = '') {
    const text = String(value ?? '').trim();

    return text || fallback;
  }

  /**
   * Applies host sizing that matches the original Unity textbox proportions.
   *
   * @returns {void}
   */
  applyHostStyles() {
    this.style.setProperty('display', 'block');
    this.style.setProperty('justify-self', 'center');
    this.style.setProperty('margin-inline', 'auto');
    this.style.setProperty('max-width', '100%');
    this.style.setProperty('width', `${TEXTBOX_WIDTH_RATIO * 100}%`);
  }

  /**
   * Returns shared action button classes.
   *
   * @returns {string} Space-separated class names.
   */
  getActionButtonClassName() {
    return [
      'inline-flex',
      'items-center',
      'justify-center',
      'border-0',
      'bg-transparent',
      'font-semibold'
    ].join(' ');
  }

  /**
   * Applies the shared inline action button sizing and typography.
   *
   * @param {HTMLButtonElement} button Button to style.
   * @returns {void}
   */
  applyActionButtonStyles(button) {
    button.style.setProperty('box-sizing', 'border-box');
    button.style.setProperty('color', this.getNovelColor());
    button.style.setProperty('font', 'inherit');
    button.style.setProperty('font-size', DETAILS_ACTION_FONT_SIZE);
    button.style.setProperty('font-weight', DETAILS_ACTION_FONT_WEIGHT);
    button.style.setProperty('line-height', '1');
    button.style.setProperty('height', DETAILS_ACTION_HEIGHT);
    button.style.setProperty('min-height', '0');
    button.style.setProperty('min-width', '0');
    button.style.setProperty('padding', DETAILS_ACTION_PADDING);
    button.style.setProperty('position', 'relative');
    button.style.setProperty('width', DETAILS_ACTION_WIDTH);
  }

  /**
   * Applies a sprite asset as a full-size button background.
   *
   * @param {HTMLButtonElement} button Button to style.
   * @param {string} spriteSrc Sprite asset path.
   * @returns {void}
   */
  applyButtonSprite(button, spriteSrc) {
    button.style.setProperty('background-image', `url("${spriteSrc}")`);
    button.style.setProperty('background-position', 'center');
    button.style.setProperty('background-repeat', 'no-repeat');
    button.style.setProperty('background-size', '100% 100%');
  }
}

if (!customElements.get('novel-card-details')) {
  customElements.define('novel-card-details', NovelCardDetails);
}
