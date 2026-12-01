import './novel-counter.js';
import StorageService from '../services/storage-service.js';

/** @type {string} Path to the hexagon mask shape image used for the card's visual outline. */
const CARD_SHAPE_SRC = './Assets/FoundersBubble/Novel_Shape.png';

/** @type {string} Path to the bookmark icon displayed on saved novels. */
const BOOKMARK_SIGN_SRC = './Assets/FoundersBubble/bookmark_sign.png';

/** @type {Set<string>} Allowed interactive states for the novel card. */
const CARD_ACTIONS = new Set(['select', 'play']);

/** @type {string} Default interaction state if none is provided. */
const DEFAULT_CARD_ACTION = 'select';
const CARD_WIDTH = '112px';
const CARD_TITLE_FONT_SIZE = '12.4px';
const CARD_FRAME_INSET = '8px';

/**
 * Compact selectable card for a visual novel.
 *
 * Renders a hexagonal button that displays the novel's title, color theme,
 * bookmark status, and the number of times it has been played.
 *
 * @fires NovelCard#novel-selected when the card is clicked in 'select' mode.
 * @fires NovelCard#play-requested when the card is clicked in 'play' mode.
 */
export class NovelCard extends HTMLElement {
  /**
   * Defines which DOM attributes should trigger `attributeChangedCallback` when modified.
   * @returns {string[]} List of observed attribute names.
   */
  static get observedAttributes() {
    return ['action', 'selected'];
  }

  /**
   * Initializes the novel card and sets up default internal state properties.
   */
  constructor() {
    super();
    this._novel = null;
    this._action = DEFAULT_CARD_ACTION;
    this._selected = false;
  }

  /**
   * Gets the current novel data object.
   * @returns {Object|null}
   */
  get novel() { return this._novel; }

  /**
   * Sets the novel data and triggers a re-render to update colors, title, and ID.
   * @param {Object|null} value The novel data payload.
   */
  set novel(value) {
    this._novel = value && typeof value === 'object' ? value : null;
    this.render();
  }

  /**
   * Gets the current interactive action mode of the card.
   * @returns {string} 'select' or 'play'
   */
  get action() { return this._action; }

  /**
   * Sets the interaction mode for the card, updates the DOM attribute, and re-renders.
   * @param {string} value The desired action mode.
   */
  set action(value) {
    const action = this.normalizeAction(value);
    this._action = action;
    this.setAttribute('action', action);
    this.render();
  }

  /**
   * Gets the current selection state of the card.
   * @returns {boolean}
   */
  get selected() { return this._selected; }

  /**
   * Toggles the visual selected state of the card, updates the DOM attribute, and re-renders.
   * @param {boolean} value Whether the card should be marked as selected.
   */
  set selected(value) {
    this._selected = Boolean(value);
    this.toggleAttribute('selected', this._selected);
    this.render();
  }

  /**
   * Lifecycle hook called when the element is appended to the document.
   * Triggers the initial render.
   */
  connectedCallback() {
    this.render();
  }

  /**
   * Lifecycle hook that synchronizes external DOM attribute changes with internal state.
   * @param {string} name The name of the attribute that changed.
   * @param {string|null} oldValue The previous value of the attribute.
   * @param {string|null} newValue The new value of the attribute.
   */
  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return;

    if (name === 'selected') {
      this._selected = newValue !== null;
      this.render();
      return;
    }

    const action = this.normalizeAction(newValue);
    this._action = action;

    if (newValue !== null && newValue !== action) {
      this.setAttribute('action', action);
      return;
    }

    this.render();
  }

  /**
   * Rebuilds the DOM structure of the card based on the current internal state.
   * Creates the visual hexagon, fetches the play count, and safely overlays the counter badge.
   */
  render() {
    this.replaceChildren();
    this.style.setProperty('display', 'block');

    const article = document.createElement('article');
    article.setAttribute('data-novel-id', this.getNovelId());
    // FIX: Add 'relative' to the wrapper so the absolute counter maps to it
    article.className = this.getCardClassName() + ' relative';
    article.setAttribute('data-role', 'novel-card-root');
    article.setAttribute('data-action', this.action);
    article.setAttribute('data-selected', String(this.selected));
    article.style.setProperty('--novel-color', this.getNovelColor());
    article.style.setProperty('--novel-frame-color', this.getNovelFrameColor());
    article.style.setProperty('color', '#0c1a2e');

    // 1. Append the untouched visual hexagon card
    article.append(this.createVisualCard());

    // 2. Overlay the counter ON TOP of the article, avoiding grid disruption
    const playCount = StorageService.getPlayCount(this.getNovelId());
    if (playCount > 0) {
      const counter = document.createElement('novel-counter');
      counter.setAttribute('count', String(playCount));
      counter.setAttribute('novel-id', this.getNovelId());
      counter.style.position = 'absolute';
      counter.style.zIndex = '30';
      counter.style.bottom = '1rem';
      counter.style.left = '50%';
      counter.style.pointerEvents = 'none';
      article.append(counter);
    }

    this.append(article);
  }

  /**
   * Constructs the main interactive hexagon button, complete with image masks, 
   * color backgrounds, the title text, and conditional bookmarks.
   * @returns {HTMLButtonElement} The fully styled card button.
   */
  createVisualCard() {
    const novel = this._novel ?? {};
    const button = document.createElement('button');
    button.className = [
      'relative', 'grid', 'justify-items-center', 'justify-self-center',
      'border-0', 'bg-transparent', 'p-0', 'text-white', 'outline-none'
    ].join(' ');
    button.type = 'button';
    button.setAttribute('data-role', 'novel-card-visual');
    button.setAttribute('aria-label', this.createCardLabel());
    button.style.setProperty('align-items', 'center');
    button.style.setProperty('aspect-ratio', '979 / 867');
    button.style.setProperty('box-sizing', 'border-box');
    button.style.setProperty('font', 'inherit');
    button.style.setProperty('-webkit-tap-highlight-color', 'transparent');
    button.style.setProperty('user-select', 'none');
    button.style.setProperty('-webkit-user-select', 'none');
    button.style.setProperty('width', CARD_WIDTH);

    button.addEventListener('click', () => this.handleCardClick());

    const frame = document.createElement('span');
    frame.className = 'pointer-events-none h-full w-full';
    frame.setAttribute('data-role', 'novel-card-frame');
    frame.setAttribute('aria-hidden', 'true');
    this.applyHexStyles(frame, {
      background: this.getNovelFrameColor(),
      display: this.shouldHideFrame() ? 'none' : 'block',
      filter: 'drop-shadow(0 0.35rem 0.45rem rgba(12, 26, 46, 0.18))'
    });
    button.append(frame);

    const fill = document.createElement('span');
    fill.className = 'pointer-events-none h-full w-full';
    fill.setAttribute('data-role', 'novel-card-fill');
    fill.setAttribute('aria-hidden', 'true');
    this.applyHexStyles(fill, {
      background: this.getNovelColor(),
      filter: this.shouldHideFrame() ? 'drop-shadow(0 0.35rem 0.45rem rgba(12, 26, 46, 0.18))' : 'none',
      height: this.shouldHideFrame() ? '100%' : `calc(100% - ${CARD_FRAME_INSET})`,
      width: this.shouldHideFrame() ? '100%' : `calc(100% - ${CARD_FRAME_INSET})`
    });
    button.append(fill);

    const title = document.createElement('span');
    title.className = 'relative z-10 text-center font-bold text-white';
    title.setAttribute('data-role', 'novel-card-title');
    title.textContent = this.getTitle();
    title.style.setProperty('align-self', 'center');
    title.style.setProperty('grid-area', '1 / 1');
    title.style.setProperty('font-size', CARD_TITLE_FONT_SIZE);
    title.style.setProperty('justify-self', 'center');
    title.style.setProperty('line-height', '1.35');
    title.style.setProperty('max-width', '76%');
    title.style.setProperty('user-select', 'none');
    title.style.setProperty('-webkit-user-select', 'none');
    title.style.setProperty('width', '76%');
    title.style.setProperty('overflow-wrap', 'anywhere');
    button.append(title);

    if (novel.bookmarked === true) {
      const bookmark = document.createElement('img');
      bookmark.className = 'absolute z-20 w-auto';
      bookmark.src = BOOKMARK_SIGN_SRC;
      bookmark.alt = '';
      bookmark.setAttribute('data-role', 'novel-card-bookmark');
      bookmark.setAttribute('aria-hidden', 'true');
      bookmark.style.setProperty('height', '30%');
      bookmark.style.setProperty('right', '27%');
      bookmark.style.setProperty('top', '4%');
      button.append(bookmark);
    }

    return button;
  }

  /**
   * Determines the base Tailwind layout classes for the root `<article>` element.
   * @returns {string} Class string.
   */
  getCardClassName() {
    return 'inline-grid justify-items-center';
  }

  /**
   * Applies inline CSS to create the hexagonal mask effect for a given element.
   * @param {HTMLElement} element The target DOM element.
   * @param {Record<string, string>} [styles={}] Additional CSS properties to assign.
   */
  applyHexStyles(element, styles = {}) {
    element.style.setProperty('grid-area', '1 / 1');
    element.style.setProperty('mask-image', `url("${CARD_SHAPE_SRC}")`);
    element.style.setProperty('mask-position', 'center');
    element.style.setProperty('mask-repeat', 'no-repeat');
    element.style.setProperty('mask-size', 'contain');
    element.style.setProperty('align-self', 'center');
    element.style.setProperty('justify-self', 'center');
    element.style.setProperty('-webkit-mask-image', `url("${CARD_SHAPE_SRC}")`);
    element.style.setProperty('-webkit-mask-position', 'center');
    element.style.setProperty('-webkit-mask-repeat', 'no-repeat');
    element.style.setProperty('-webkit-mask-size', 'contain');

    for (const [property, value] of Object.entries(styles)) {
      element.style.setProperty(property, value);
    }
  }

  /**
   * Evaluates if the outer frame element should be visually hidden based on the card's state.
   * @returns {boolean} True if the card is selected or in play mode.
   */
  shouldHideFrame() { return this.action === 'play' || this.selected; }

  /**
   * Dispatches the appropriate custom event when the main card area is clicked.
   */
  handleCardClick() {
    const eventType = this.action === 'play' ? 'play-requested' : 'novel-selected';
    this.emitNovelEvent(eventType);
  }

  /**
   * Constructs and dispatches a CustomEvent containing the novel's payload data.
   * @param {string} type The name of the event to fire.
   */
  emitNovelEvent(type) {
    this.dispatchEvent(new CustomEvent(type, {
      bubbles: true,
      detail: { novelId: this.getNovelId(), novel: this._novel }
    }));
  }

  /**
   * Retrieves the title of the current novel, falling back to a default placeholder if empty.
   * @returns {string} The normalized title string.
   */
  getTitle() { return this.normalizeText(this._novel?.title, 'Unbenannte Novel'); }

  /**
   * Retrieves the unique identifier of the current novel.
   * @returns {string} The normalized ID string.
   */
  getNovelId() { return this.normalizeText(this._novel?.id); }

  /**
   * Retrieves the primary theme color for the novel's central fill.
   * @returns {string} A CSS color value (e.g., HEX code).
   */
  getNovelColor() { return this.normalizeText(this._novel?.color, '#1c4b5c'); }

  /**
   * Retrieves the secondary theme color for the novel's outer frame.
   * @returns {string} A CSS color value (e.g., HEX code).
   */
  getNovelFrameColor() { return this.normalizeText(this._novel?.frameColor, '#0c1a2e'); }

  /**
   * Generates a localized, accessible ARIA label based on the card's current action mode.
   * @returns {string} The descriptive label.
   */
  createCardLabel() {
    const title = this.getTitle();
    return this.action === 'play' ? `${title} spielen` : `${title} auswählen`;
  }

  /**
   * Sanitizes external action input against the list of permitted actions.
   * @param {unknown} value The raw action input.
   * @returns {string} A valid action string ('select' or 'play').
   */
  normalizeAction(value) {
    const action = this.normalizeText(value, DEFAULT_CARD_ACTION);
    return CARD_ACTIONS.has(action) ? action : DEFAULT_CARD_ACTION;
  }

  /**
   * Safely converts arbitrary input into a trimmed string, returning a fallback if empty.
   * @param {unknown} value The value to process.
   * @param {string} [fallback=''] The string to return if the input is empty.
   * @returns {string} The clean string.
   */
  normalizeText(value, fallback = '') {
    const text = String(value ?? '').trim();
    return text || fallback;
  }
}

if (!customElements.get('novel-card')) {
  customElements.define('novel-card', NovelCard);
}
