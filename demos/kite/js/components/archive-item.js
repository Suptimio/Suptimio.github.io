import './novel-counter.js';

const NO_FEEDBACK_TEXT = 'KI-Feedback ist für diesen Durchlauf noch nicht verfügbar.';
const COPY_BUTTON_COLOR = '#11284e';
const APP_TEXT_COLOR = '#11284e';
const FONT_SIZE_REM_BY_ROLE = Object.freeze({
  row: 1.32,
  panelRow: 1.1,
  panelContent: 1.18,
  copyButton: 1.45
});

/**
 * Expandable archive entry for one novel and its completed playthroughs.
 * The component is intentionally service-free: screens load ResultService data
 * and pass the grouped results into this component. It renders a top-level row
 * for the novel title, which expands to reveal individual playthrough sessions.
 */
export class ArchiveItem extends HTMLElement {
  /**
   * Initializes component state, including expansion tracking and copy notification timers.
   */
  constructor() {
    super();
    this._title = '';
    this._results = [];
    this._color = '';
    this._fontScale = 1;
    this.isNovelExpanded = false;
    this.expandedResultIds = new Set();
    this.expandedPanels = new Set();
    this.copyNotificationTimeoutId = null;
    this.copyNotificationElement = null;
  }

  /**
   * Sets the display title for the top-level archive row and triggers a render.
   * @param {string} value The title of the novel.
   */
  set title(value) {
    this._title = this.normalizeText(value);
    this.render();
  }
  
  /**
   * Gets the current normalized title.
   * @returns {string}
   */
  get title() { return this._title; }

  /**
   * Sets the array of completed sessions (results) for this novel and triggers a render.
   * @param {Array<Object>} value Array of result objects.
   */
  set results(value) {
    this._results = Array.isArray(value) ? value.filter(Boolean) : [];
    this.render();
  }
  
  /**
   * Gets the array of completed sessions.
   * @returns {Array<Object>}
   */
  get results() { return this._results; }

  /**
   * Sets the accent color for the archive rows and triggers a render.
   * @param {string} value CSS color string.
   */
  set color(value) {
    this._color = this.normalizeText(value);
    this.render();
  }
  
  /**
   * Gets the current accent color.
   * @returns {string}
   */
  get color() { return this._color; }

  /**
   * Sets the font scaling multiplier and triggers a render.
   * @param {number|string} value The font scale factor.
   */
  set fontScale(value) {
    const scale = Number(value);
    this._fontScale = Number.isFinite(scale) ? scale : 1;
    this.render();
  }
  
  /**
   * Gets the current font scale factor.
   * @returns {number}
   */
  get fontScale() { return this._fontScale; }

  /**
   * Lifecycle hook called when the element is inserted into the DOM.
   * Triggers the initial render.
   */
  connectedCallback() {
    this.render();
  }

  /**
   * Lifecycle hook called when the element is removed from the DOM.
   * Cleans up any active notification timers or fixed DOM elements.
   */
  disconnectedCallback() {
    this.clearCopyNotificationTimeout();
    this.removeCopyNotification();
  }

  /**
   * Rebuilds the entire DOM structure of the archive item based on the current state.
   * Constructs the top-level row and conditionally renders nested session rows and panels.
   */
  render() {
    this.replaceChildren();
    this.style.setProperty('display', 'block');

    this.append(this.createStyles());

    const root = document.createElement('article');
    root.className = 'archive-item relative grid w-full gap-1.5';
    root.setAttribute('data-role', 'archive-item');
    root.style.color = '#0b1a2e';
    root.style.setProperty('--archive-item-color', this.getItemColor());

    root.append(this.createNovelRow());

    if (this.isNovelExpanded) {
      this.getSortedResults().forEach((result) => {
        root.append(this.createResultRow(result));

        if (this.expandedResultIds.has(this.getResultId(result))) {
          root.append(this.createResultMenu(result));
        }
      });
    }

    this.append(root);
  }

  /**
   * Generates the scoped CSS styles for the archive item and its nested components.
   * @returns {HTMLStyleElement} The style element containing the CSS rules.
   */
  createStyles() {
    const style = document.createElement('style');
    style.textContent = `
      archive-item { display: block; width: 100%; }
      .archive-item {
        --archive-item-color: #0b1a2e;
        font-family: 'Lato', Arial, sans-serif;
      }
      .archive-item__row {
        background: var(--archive-item-color);
        box-sizing: border-box;
        clip-path: polygon(0 50%, 4.1% 6%, 5% 0, 95% 0, 95.9% 6%, 100% 50%, 95.9% 94%, 95% 100%, 5% 100%, 4.1% 94%);
        -webkit-tap-highlight-color: transparent;
      }
      .archive-item__row:focus-visible { outline: 3px solid #ff6b00; outline-offset: 2px; }
      .archive-item__label { overflow-wrap: anywhere; }
      .archive-item__arrow {
        box-sizing: border-box;
        color: currentColor;
        display: inline-flex;
        flex: 0 0 auto;
        height: 14px;
        align-items: center;
        align-self: center;
        justify-content: center;
        justify-self: center;
        line-height: 0;
        position: relative;
        transform: translateY(-1px);
        width: 14px;
      }
      .archive-item__arrow::before {
        border-bottom: 2.5px solid currentColor; border-right: 2.5px solid currentColor;
        box-sizing: border-box; content: ''; display: block;
        height: 9px; position: relative; transform: rotate(135deg); width: 9px;
      }
      .archive-item__arrow--expanded::before { transform: translateY(-2px) rotate(45deg); }
      .archive-item__panel-row .archive-item__arrow { height: 22px; width: 22px; }
      .archive-item__panel-row {
        border-bottom: 3px solid var(--archive-item-color);
        box-sizing: border-box;
        color: var(--archive-item-color);
        -webkit-tap-highlight-color: transparent;
      }
      .archive-item__panel-row:focus-visible { outline: 3px solid #ff6b00; outline-offset: 2px; }
      .archive-item__copy-button { color: ${COPY_BUTTON_COLOR}; font-size: ${this.getScaledFontSize('copyButton')}; }
      .archive-item__copy-button:focus-visible { outline: 3px solid #ff6b00; outline-offset: 3px; }
      .archive-item__copy-icon { height: 18px; position: relative; width: 17px; }
      .archive-item__copy-icon::before, .archive-item__copy-icon::after {
        border: 2px solid ${COPY_BUTTON_COLOR}; border-radius: 2px;
        box-sizing: border-box; content: ''; position: absolute;
      }
      .archive-item__copy-icon::before { height: 13px; left: 5px; top: 0; width: 11px; }
      .archive-item__copy-icon::after { background: #edf3eb; height: 13px; left: 0; top: 5px; width: 11px; }
      .archive-item__bias { color: ${APP_TEXT_COLOR}; font-style: italic; }
      .archive-item__bias-label { font-weight: 800; }
    `;
    return style;
  }

  /**
   * Creates the top-level clickable row displaying the novel title and session count.
   * Clicking toggles the visibility of the individual session rows.
   * @returns {HTMLButtonElement} The constructed novel row element.
   */
  createNovelRow() {
    // Strictly map the counter to the amount of grouped results inside this ArchiveItem.
    const playCount = this._results.length;

    const button = this.createArchiveRow({
      label: this.getTitle(),
      role: 'archive-item-title',
      expanded: this.isNovelExpanded,
      controls: 'archive-item-results',
      playCount: playCount
    });

    button.addEventListener('click', () => {
      this.isNovelExpanded = !this.isNovelExpanded;
      if (!this.isNovelExpanded) {
        this.expandedResultIds.clear();
        this.expandedPanels.clear();
      }
      this.render();
    });

    if (this.justPlayed && playCount > 0) {
      console.log(`[ANIMATION TRIGGERED] for novel: ${this.getTitle()}`);
      
      // Increased to 50ms to ensure the row is fully built in memory
      setTimeout(() => {
        // 1. Find every single element inside the button that has no children (leaf nodes)
        const allLeafNodes = Array.from(button.querySelectorAll('*')).filter(el => el.children.length === 0);
        
        // 2. Find the one that contains our number
        const nativeBadge = allLeafNodes.find(el => el.textContent.trim() === String(playCount));

        if (!nativeBadge) {
          // If we STILL can't find it, print the entire button's HTML so we can see its secret structure
          console.error(`[BADGE NOT FOUND] Expected to find text "${playCount}". Here is the row's HTML:`);
          console.log(button.innerHTML);
          return;
        }

        console.log(`[BADGE FOUND!] Starting blink sequence.`, nativeBadge);

        const oldText = String(playCount - 1);
        const newText = String(playCount);

        // Run the text-blink animation
        nativeBadge.textContent = oldText;
        setTimeout(() => { nativeBadge.textContent = ""; }, 300);
        setTimeout(() => { nativeBadge.textContent = oldText; }, 600);
        setTimeout(() => { nativeBadge.textContent = ""; }, 900);
        setTimeout(() => { nativeBadge.textContent = newText; }, 1200);

      }, 50);
    }

    return button;
  }

  /**
   * Creates a clickable row representing a single completed session (playthrough).
   * Displays the completion timestamp and toggles the detailed result menu.
   * @param {Object} result The data object for a single session.
   * @returns {HTMLButtonElement} The constructed session row element.
   */
  createResultRow(result) {
    const resultId = this.getResultId(result);
    const isExpanded = this.expandedResultIds.has(resultId);
    const button = this.createArchiveRow({
      label: this.formatCompletedAt(result?.completedAt),
      role: 'archive-item-result',
      expanded: isExpanded,
      controls: `archive-item-result-menu-${resultId}`,
      playCount: 0 // Dropdown sessions don't need counters
    });
    button.setAttribute('data-result-id', resultId);

    button.addEventListener('click', () => {
      if (isExpanded) {
        this.expandedResultIds.delete(resultId);
        this.deleteExpandedPanelsForResult(resultId);
      } else {
        this.expandedResultIds.add(resultId);
      }
      this.render();
    });

    return button;
  }

  /**
   * Generates the container holding the toggleable 'Dialog' and 'Feedback' panels
   * for a specific expanded session.
   * @param {Object} result The data object for the session.
   * @returns {HTMLDivElement} The menu container element.
   */
  createResultMenu(result) {
    const resultId = this.getResultId(result);
    const menu = document.createElement('div');
    menu.className = 'archive-item__menu grid w-full gap-1';
    menu.id = `archive-item-result-menu-${resultId}`;
    menu.setAttribute('data-role', 'archive-item-result-menu');

    menu.append(
      this.createPanelRow(result, 'dialog', 'Dialog'),
      this.createPanelContent(result, 'dialog'),
      this.createPanelRow(result, 'feedback', 'KI-Feedback'),
      this.createPanelContent(result, 'feedback')
    );

    return menu;
  }

  /**
   * Creates a sub-menu toggle button (e.g., "Dialog" or "KI-Feedback") within a session.
   * @param {Object} result The session data object.
   * @param {string} panel The key identifying the panel type ('dialog' or 'feedback').
   * @param {string} label The display text for the toggle button.
   * @returns {HTMLButtonElement} The constructed panel toggle element.
   */
  createPanelRow(result, panel, label) {
    const resultId = this.getResultId(result);
    const key = this.getPanelKey(resultId, panel);
    const isExpanded = this.expandedPanels.has(key);
    const button = document.createElement('button');
    button.className = 'archive-item__panel-row relative mx-auto grid cursor-default items-center border-0 bg-transparent text-center font-extrabold';
    button.type = 'button';
    button.setAttribute('data-role', `archive-item-${panel}-toggle`);
    button.setAttribute('aria-expanded', String(isExpanded));
    button.setAttribute('aria-controls', `archive-item-${panel}-${resultId}`);
    button.style.gridTemplateColumns = '1fr';
    button.style.minHeight = '32px';
    button.style.width = '88%';
    button.style.padding = '0 16px';

    const labelElement = document.createElement('span');
    labelElement.className = 'archive-item__label block min-w-0 justify-self-center';
    labelElement.textContent = label;
    labelElement.style.fontSize = this.getScaledFontSize('panelRow');
    labelElement.style.lineHeight = '1.1';
    labelElement.style.transform = 'translateX(-1.85rem)';

    const arrow = this.createArrow(isExpanded);
    arrow.style.position = 'absolute';
    arrow.style.right = '0';

    button.append(labelElement, arrow);
    button.addEventListener('click', () => {
      if (isExpanded) {
        this.expandedPanels.delete(key);
      } else {
        this.expandedPanels.add(key);
      }
      this.render();
    });

    return button;
  }

  /**
   * Generates the content container for a specific panel (Dialog or Feedback).
   * Populates it with text history or AI analysis, and appends a copy button.
   * @param {Object} result The session data object.
   * @param {string} panel The key identifying the panel type.
   * @returns {HTMLDivElement} The panel content container.
   */
  createPanelContent(result, panel) {
    const resultId = this.getResultId(result);
    const key = this.getPanelKey(resultId, panel);
    const content = document.createElement('div');
    content.className = 'archive-item__panel-content px-5 pb-3 pt-2.5';
    content.id = `archive-item-${panel}-${resultId}`;
    content.setAttribute('data-role', `archive-item-${panel}-content`);
    content.style.color = APP_TEXT_COLOR;
    content.style.fontSize = this.getScaledFontSize('panelContent');
    content.style.lineHeight = '1.45';

    if (!this.expandedPanels.has(key)) {
      content.hidden = true;
      return content;
    }

    if (panel === 'dialog') {
      this.appendDialogHistory(content, result?.history);
      content.append(
        this.createCopyButton('archive-item-dialog-copy', () =>
          this.copyDialogHistory(result?.history, 'Der Dialog wurde in die Zwischenablage kopiert.')
        )
      );
      return content;
    }

    const feedback = this.getFeedbackText(result);
    const paragraph = document.createElement('p');
    paragraph.textContent = feedback;
    content.append(paragraph);
    content.append(
      this.createCopyButton('archive-item-feedback-copy', () =>
        this.copyText(feedback, 'Das KI-Feedback wurde in die Zwischenablage kopiert.')
      )
    );

    return content;
  }

  /**
   * Iterates through the stored dialog history array and appends each message 
   * to the provided container element.
   * @param {HTMLElement} container The DOM element to append dialog entries to.
   * @param {Array<Object>} history The array of dialog history objects.
   */
  appendDialogHistory(container, history) {
    const entries = Array.isArray(history) ? history : [];
    if (!entries.length) {
      const empty = document.createElement('p');
      empty.textContent = 'Fuer diesen Durchlauf ist kein Dialog gespeichert.';
      container.append(empty);
      return;
    }

    entries.forEach((entry) => {
      const text = this.getHistoryText(entry);
      if (!text) return;

      const paragraph = document.createElement('p');
      paragraph.className = 'archive-item__dialog-entry';
      paragraph.setAttribute('data-role', 'archive-item-dialog-entry');
      if (container.children.length > 0) {
        paragraph.style.marginTop = '10px';
      }

      const message = document.createElement('span');
      message.textContent = text;

      if (entry?.speaker === '') {
        paragraph.append(message);
      } else {
        const speaker = document.createElement('span');
        speaker.className = 'font-extrabold';
        speaker.textContent = `${this.getSpeakerLabel(entry)}: `;
        paragraph.append(speaker, message);
      }

      container.append(paragraph);

      this.appendBiasNotes(container, entry);
    });
  }

  /**
   * Appends bias analysis notes directly below a specific dialog entry if they exist.
   * @param {HTMLElement} container The DOM element to append notes to.
   * @param {Object} entry The dialog history object containing potential biases.
   */
  appendBiasNotes(container, entry) {
    const biases = Array.isArray(entry?.biases) ? entry.biases.filter(Boolean) : [];
    biases.forEach((biasName) => {
      const bias = document.createElement('p');
      bias.className = 'archive-item__bias my-0 mt-3 mb-3.5';
      bias.setAttribute('data-role', 'archive-item-bias');
      bias.style.fontSize = this.getScaledFontSize('panelContent');
      const label = document.createElement('span');
      label.className = 'archive-item__bias-label';
      label.textContent = 'Hinweis: ';
      const text = document.createElement('span');
      text.textContent = biasName;
      bias.append(label, text);
      container.append(bias);
    });
  }

  /**
   * A helper factory to generate the geometric, colored row buttons used for 
   * both top-level novels and nested session entries.
   * @param {Object} options Configuration parameters for the row.
   * @param {string} options.label The main text displayed on the row.
   * @param {string} options.role The data-role attribute value.
   * @param {boolean} options.expanded Whether the row's content is currently visible.
   * @param {string} [options.controls] The ID of the element this row controls (for accessibility).
   * @param {number} [options.playCount=0] The number to display in the optional counter badge.
   * @returns {HTMLButtonElement} The constructed row element.
   */
  createArchiveRow({ label, role, expanded, controls, playCount = 0 }) {
    const button = document.createElement('button');
    button.className = 'archive-item__row grid w-full cursor-default items-center border-0 bg-transparent text-left font-bold text-white';
    button.type = 'button';
    button.setAttribute('data-role', role);
    button.setAttribute('aria-expanded', String(expanded));
    
    button.style.gridTemplateColumns = playCount > 0 ? 'minmax(0, 1fr) auto auto' : 'minmax(0, 1fr) auto';
    button.style.gap = '2.1rem'; 
    button.style.minHeight = '34px';
    button.style.padding = '0 20px 0 14px';

    if (controls) {
      button.setAttribute('aria-controls', controls);
    }

    const labelElement = document.createElement('span');
    labelElement.className = 'archive-item__label block min-w-0';
    labelElement.textContent = label;
    labelElement.style.fontSize = this.getBaseFontSize('row');
    labelElement.style.lineHeight = '1.2';

    button.append(labelElement);

    if (playCount > 0) {
      const counter = document.createElement('novel-counter');
      counter.setAttribute('count', String(playCount));
      counter.setAttribute('placement', 'inline');
     if (this.justPlayed) {
          counter.setAttribute('animate-on-mount', 'true');
      }
      
      // Now append it! It will wake up, see the attribute, and blink.
      button.append(counter);
    }

    button.append(this.createArrow(expanded));

    return button;
  }

  /**
   * Generates a styled "Copy" button used to move panel content to the clipboard.
   * @param {string} role The data-role attribute for the button.
   * @param {Function} onClick The callback executed when the button is clicked.
   * @returns {HTMLButtonElement} The constructed copy button.
   */
  createCopyButton(role, onClick) {
    const button = document.createElement('button');
    button.className = 'archive-item__copy-button mx-auto mb-12 mt-20 flex w-fit cursor-default items-center gap-2.5 border-0 bg-transparent font-extrabold';
    button.type = 'button';
    button.setAttribute('data-role', role);
    button.style.lineHeight = '1.2';

    const icon = document.createElement('span');
    icon.className = 'archive-item__copy-icon';
    icon.setAttribute('aria-hidden', 'true');

    const label = document.createElement('span');
    label.textContent = 'Kopieren';

    button.append(icon, label);
    button.addEventListener('click', onClick);

    return button;
  }

  /**
   * Generates the visual chevron arrow used to indicate expansion state.
   * @param {boolean} expanded True if the arrow should point down, false for left.
   * @returns {HTMLSpanElement} The constructed arrow element.
   */
  createArrow(expanded) {
    const arrow = document.createElement('span');
    arrow.className = expanded ? 'archive-item__arrow archive-item__arrow--expanded' : 'archive-item__arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.setAttribute('data-role', 'archive-item-arrow');
    return arrow;
  }

  /**
   * Returns a copy of the results array sorted descending by completion date.
   * @returns {Array<Object>} The sorted results array.
   */
  getSortedResults() {
    return [...this._results].sort((left, right) =>
      this.toTimestamp(right?.completedAt) - this.toTimestamp(left?.completedAt)
    );
  }

  /**
   * Formats a raw timestamp into a localized German date/time string (e.g., "Mo | 15.05.2024 | 14:30").
   * @param {string|number|Date} value The raw timestamp.
   * @returns {string} The formatted date string.
   */
  formatCompletedAt(value) {
    const timestamp = this.toTimestamp(value);
    if (!Number.isFinite(timestamp)) return 'Unbekanntes Datum';

    const date = new Date(timestamp);
    const weekday = new Intl.DateTimeFormat('de-DE', { weekday: 'short', timeZone: 'Europe/Berlin' }).format(date).replace('.', '');
    const day = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Berlin' }).format(date);
    const time = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Europe/Berlin' }).format(date);

    return `${weekday} | ${day} | ${time}`;
  }

  /**
   * Converts various date inputs into a standardized epoch integer.
   * @param {string|number|Date} value The input date representation.
   * @returns {number} Epoch milliseconds, or NaN if invalid.
   */
  toTimestamp(value) {
    if (typeof value === 'number') return value;
    if (value instanceof Date) return value.getTime();
    const parsed = Date.parse(String(value ?? ''));
    return Number.isNaN(parsed) ? NaN : parsed;
  }

  /**
   * Extracts or generates a stable unique identifier for a specific result object.
   * @param {Object} result The session data object.
   * @returns {string} The unique ID.
   */
  getResultId(result) { return this.normalizeText(result?.id, `result-${this._results.indexOf(result)}`); }
  
  /**
   * Generates a composite key used to track the expansion state of sub-panels.
   * @param {string} resultId The parent result ID.
   * @param {string} panel The panel type.
   * @returns {string} The composite key.
   */
  getPanelKey(resultId, panel) { return `${resultId}:${panel}`; }
  
  /**
   * Removes all tracked panel expansions associated with a specific session ID.
   * @param {string} resultId The ID of the session being collapsed.
   */
  deleteExpandedPanelsForResult(resultId) {
    [...this.expandedPanels].forEach((panelKey) => {
      if (panelKey.startsWith(`${resultId}:`)) {
        this.expandedPanels.delete(panelKey);
      }
    });
  }

  /**
   * Determines the fallback display title using internal result data if necessary.
   * @returns {string} The novel title.
   */
  getTitle() { return this.normalizeText(this._title || this._results[0]?.novelTitle, 'Unbenannte Novel'); }
  
  /**
   * Determines the fallback CSS color using internal result data if necessary.
   * @returns {string} The HEX color code.
   */
  getItemColor() { return this.normalizeText(this._color || this._results[0]?.color || this._results[0]?.novelColor, '#0b1a2e'); }

  /**
   * Calculates the final CSS font size by multiplying the base REM by the user's scale factor.
   * @param {string} role The typographical role determining the base size.
   * @returns {string} The calculated CSS value (e.g., '1.8rem').
   */
  getScaledFontSize(role) {
    const baseRem = FONT_SIZE_REM_BY_ROLE[role] ?? FONT_SIZE_REM_BY_ROLE.panelContent;
    const scaledSize = Math.round(baseRem * this.fontScale * 1000) / 1000;
    return `${scaledSize}rem`;
  }

  /**
   * Retrieves the raw, unscaled REM font size for static UI elements.
   * @param {string} role The typographical role.
   * @returns {string} The base CSS value (e.g., '1.5rem').
   */
  getBaseFontSize(role) {
    const baseRem = FONT_SIZE_REM_BY_ROLE[role] ?? FONT_SIZE_REM_BY_ROLE.panelContent;
    return `${baseRem}rem`;
  }

  /**
   * Extracts the display text from a single history entry object, handling both dialog and choices.
   * @param {Object} entry The history entry.
   * @returns {string} The extracted text content.
   */
  getHistoryText(entry) { return entry?.type === 'choice' ? this.normalizeText(entry?.label) : this.normalizeText(entry?.text); }

  /**
   * Determines the appropriate speaker label (e.g., 'Du', 'Info', or character name) for a history entry.
   * @param {Object} entry The history entry.
   * @returns {string} The speaker label.
   */
  getSpeakerLabel(entry) {
    if (entry?.type === 'choice') return 'Du';
    const explicitLabel = this.normalizeText(entry?.characterName || entry?.speaker || entry?.name);
    if (explicitLabel) return explicitLabel;
    const character = String(entry?.character ?? '');
    if (character === '1') return 'Du';
    if (character === '0' || character === '2' || character === '3' || character === '4') return 'Info';
    return 'Gegenueber';
  }

  /**
   * Retrieves the AI feedback string or falls back to a default "not available" message.
   * @param {Object} result The session data object.
   * @returns {string} The feedback text.
   */
  getFeedbackText(result) { return this.normalizeText(result?.feedback || result?.aiFeedback || result?.analysis, NO_FEEDBACK_TEXT); }

  /**
   * Formats the dialog history and executes the clipboard copy action.
   * @param {Array<Object>} history The session history array.
   * @param {string} successMessage The text to show in the confirmation popup.
   */
  copyDialogHistory(history, successMessage) { this.copyText(this.getDialogCopyText(history), successMessage); }

  /**
   * Parses the history array into a readable plain-text format suitable for external pasting.
   * @param {Array<Object>} history The session history array.
   * @returns {string} The formatted text string.
   */
  getDialogCopyText(history) {
    const entries = Array.isArray(history) ? history : [];
    if (!entries.length) return 'Fuer diesen Durchlauf ist kein Dialog gespeichert.';

    const lines = [];
    entries.forEach((entry) => {
      const text = this.getHistoryText(entry);
      if (!text) return;
      lines.push(`${this.getSpeakerLabel(entry)}: ${text}`);
      const biases = Array.isArray(entry?.biases) ? entry.biases.filter(Boolean) : [];
      biases.forEach((biasName) => { lines.push(`Hinweis: ${biasName}`); });
    });
    return lines.join('\n\n');
  }

  /**
   * Attempts to copy text to the user's clipboard using the modern asynchronous API.
   * Falls back to `document.execCommand` if the modern API is unavailable.
   * @param {string} text The content to copy.
   * @param {string} [successMessage] The text to show in the confirmation popup.
   */
  copyText(text, successMessage = 'Der Text wurde in die Zwischenablage kopiert.') {
    const normalizedText = this.normalizeText(text);
    if (!normalizedText) return;
    if (globalThis.navigator?.clipboard?.writeText) {
      globalThis.navigator.clipboard.writeText(normalizedText)
        .then(() => { this.showCopyNotification(successMessage); })
        .catch(() => { this.copyTextWithFallback(normalizedText, successMessage); });
      return;
    }
    this.copyTextWithFallback(normalizedText, successMessage);
  }

  /**
   * Legacy method for copying text to the clipboard using an invisible textarea.
   * @param {string} text The content to copy.
   * @param {string} successMessage The text to show in the confirmation popup.
   */
  copyTextWithFallback(text, successMessage) {
    if (typeof document?.execCommand !== 'function') return;
    const textarea = document.createElement('textarea');
    textarea.value = text;
    if (typeof textarea.select === 'function') textarea.select();
    document.execCommand('copy');
    this.showCopyNotification(successMessage);
  }

  /**
   * Spawns a floating notification confirming that text was copied successfully.
   * Manages a timeout to automatically dismiss the notification after a delay.
   * @param {string} message The text to display inside the notification.
   */
  showCopyNotification(message) {
    const notification = this.ensureCopyNotificationElement();
    notification.textContent = this.normalizeText(message);
    notification.style.fontSize = this.getScaledFontSize('panelContent');
    this.clearCopyNotificationTimeout();
    this.copyNotificationTimeoutId = globalThis.setTimeout?.(() => {
      this.copyNotificationTimeoutId = null;
      this.removeCopyNotification();
    }, 1800) ?? null;
  }

  /**
   * Cancels the active timer responsible for dismissing the copy notification.
   */
  clearCopyNotificationTimeout() {
    if (this.copyNotificationTimeoutId === null) return;
    globalThis.clearTimeout?.(this.copyNotificationTimeoutId);
    this.copyNotificationTimeoutId = null;
  }

  /**
   * Constructs the fixed, screen-overlay DOM element used for copy notifications,
   * injecting it into the document body to escape localized clipping/overflow rules.
   * @returns {HTMLElement} The notification element.
   */
  ensureCopyNotificationElement() {
    if (this.copyNotificationElement?.parentNode) return this.copyNotificationElement;
    const notification = document.createElement('div');
    notification.className = 'archive-item__copy-notification fixed flex items-center justify-center text-center font-extrabold text-white';
    notification.setAttribute('data-role', 'archive-item-copy-notification');
    notification.style.background = 'rgba(11, 26, 46, 0.96)';
    notification.style.borderRadius = '24px';
    notification.style.left = '50%';
    notification.style.top = '50%';
    notification.style.position = 'fixed';
    notification.style.transform = 'translate(-50%, -50%)';
    notification.style.zIndex = '999';
    notification.style.minHeight = '9rem';
    notification.style.width = 'calc(100% - 3rem)';
    notification.style.maxWidth = '28rem';
    notification.style.padding = '1.5rem 1.75rem';
    notification.style.lineHeight = '1.35';

    const host = document.body ?? this;
    host.append(notification);
    this.copyNotificationElement = notification;
    return notification;
  }

  /**
   * Forcibly removes the copy notification DOM element from the document.
   */
  removeCopyNotification() {
    if (!this.copyNotificationElement) return;
    this.copyNotificationElement.remove?.();
    this.copyNotificationElement = null;
  }

  /**
   * Utility to safely convert null, undefined, or un-trimmed strings into clean strings.
   * @param {unknown} value The raw input value.
   * @param {string} [fallback=''] The fallback string returned if the input is empty.
   * @returns {string} The normalized string.
   */
  normalizeText(value, fallback = '') {
    const text = String(value ?? '').trim();
    return text || fallback;
  }
}

if (!customElements.get('archive-item')) {
  customElements.define('archive-item', ArchiveItem);
}
