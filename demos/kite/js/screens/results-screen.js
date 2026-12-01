import '../components/import-access.js';
import { ResultService } from '../services/result-service.js';
import { VerticalSnapDragController } from '../utils/vertical-snap-drag-controller.js';
import SoundService from "../services/sound-service.js";

const RESULTS_CONTENT_MAX_WIDTH = '34rem';

/**
 * Results screen (placeholder).
 * Displays a simple background, message, and button to return to library.
 */
export class ResultsScreen extends HTMLElement {
  /**
   * Initializes the results screen, router reference,
   * result service, and drag controller state.
   */
  constructor() {
    super();
    this.abortController = new AbortController();
    this.router = null;

    this.routeParam = null;

    this.routeParams = {};

    this.resultService = new ResultService();
    this.result = null;

    this.dragController = null;
    this.previousBodyOverscroll = null;

    this.isLoading = true;
    this.loadingTimer = null;
    this.loadingRotationInterval = null;
    this.loadingRotation = 0;
  }

  /**
   * Lifecycle hook triggered when the element is added to the DOM.
   * Loads the result data, renders the UI, and shows the intro popup.
   */
  connectedCallback() {
    this.loadResult();
    this.render();

    // only start loading if needed
    if (this.isLoading) {
      this.loadingTimer = setTimeout(() => {
        this.isLoading = false;

        if (this.result) {
          this.resultService.updateResult(this.result.id, {
            hasFeedbackLoaded: true
          });

          this.result.hasFeedbackLoaded = true;
        }

        this.render();

        requestAnimationFrame(() => {
          this.showIntroPopup();
        });
      }, 5000);
    }
  }

  /**
   * Cleanup when the element is removed from the DOM.
   * Detaches drag controller and restores overscroll behavior.
   */
  disconnectedCallback() {
    this.dragController?.detach?.();
    this.dragController = null;
    clearTimeout(this.loadingTimer);
    clearInterval(this.loadingRotationInterval);

    if (this.previousBodyOverscroll !== null) {
      document.body.style.overscrollBehavior = this.previousBodyOverscroll;
      this.previousBodyOverscroll = null;
    }
    this.abortController.abort();
    SoundService.stopAll();
  }

  /**
   * Creates the top navigation bar and wires navigation actions.
   * Includes back, settings, and legal navigation handlers.
   */
  createTopBar() {
    const bar = document.createElement('top-bar');

    bar.mode = 'back';

    bar.style.zIndex = '999';

    bar.addEventListener('back-requested', () => {
      this.router?.navigate('/library');
    });

    bar.addEventListener('settings-requested', () => {
      this.router?.navigate('/settings');
    });

    bar.addEventListener('legal-requested', () => {
      this.router?.navigate('/legal');
    });

    return bar;
  }

  /**
   * Enables or disables interaction with the top bar.
   * Used when popups are active to prevent user input.
   *
   * @param {boolean} isInteractive Whether the top bar should be clickable.
   */
  setTopBarInteractive(isInteractive) {
    const topBar = this.querySelector('top-bar');
    if (!topBar) return;

    topBar.style.pointerEvents = isInteractive ? 'auto' : 'none';
    topBar.style.opacity = isInteractive ? '1' : '0.9';

    const buttons = topBar.querySelectorAll('button');
    buttons.forEach(button => {
      button.disabled = !isInteractive;
      button.style.cursor = isInteractive ? 'pointer' : 'default';
    });
  }

  /**
   * Resets any blur or overlay styling applied to the top bar.
   * Restores it to its default visual appearance.
   */
  resetTopBarBlur() {
    const topBar = this.querySelector('top-bar');
    const header = topBar?.querySelector('header[data-role="top-bar"]');
    if (!topBar) return;

    topBar.style.background = '';
    topBar.style.backdropFilter = '';
    topBar.style.webkitBackdropFilter = '';

    if (header) {
      header.style.background = '';
      header.style.backdropFilter = '';
      header.style.webkitBackdropFilter = '';
    }
  }

  /**
   * Applies blur and background styling from a popup overlay
   * to the top bar so both appear visually consistent.
   *
   * @param {HTMLElement} popup The popup providing styling values.
   */
  applyTopBarBlurFromPopup(popup) {
    const topBar = this.querySelector('top-bar');
    const header = topBar?.querySelector('header[data-role="top-bar"]');
    if (!topBar || !header || !popup) return;

    const blurValue = 'blur(6px)';
    const backgroundValue = 'rgba(0,0,0,0.35)';

    topBar.style.position = 'relative';
    topBar.style.zIndex = '3';
    topBar.style.backgroundColor = 'transparent';
    topBar.style.backdropFilter = blurValue;
    topBar.style.webkitBackdropFilter = blurValue;

    header.style.backgroundColor = backgroundValue;
    header.style.backdropFilter = blurValue;
    header.style.webkitBackdropFilter = blurValue;
  }

  /**
   * Displays the initial popup when entering the results screen.
   * Disables top bar interaction and shows an informational message.
   */
  showIntroPopup() {
    this.setTopBarInteractive(false);

    const popup = document.createElement('div');
    popup.className = 'popup-overlay';

    popup.style.cssText = `
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(255, 255, 255, 0.5);
      backdrop-filter: blur(0px);
      -webkit-backdrop-filter: blur(0px);
      z-index: 9999;
      pointer-events: auto;
    `;

    this.applyTopBarBlurFromPopup(popup);

    const box = document.createElement('div');
    box.style.cssText = `
      width: 29rem;
      max-width: calc(100% - 4rem);
      height: auto;
      background: #0b1a2d;
      color: #fff;
      border-radius: 1rem;
      padding: 1.8rem 1.55rem 1.6rem 1.55rem;
      text-align: center;
    `;

    const title = document.createElement('h2');
    title.textContent = 'FEHLER-MELDUNG';
    title.style.cssText = `
      font-size: 1.55rem;
      font-weight: 700;
      margin-top: -0.75rem;
      margin-bottom: 1rem;
      letter-spacing: 0.08rem;
    `;

    const divider = document.createElement('div');
    divider.style.cssText = `
      width: 100%;
      height: 2px;
      background: rgba(255,255,255,1);
      margin-bottom: 1.15em;
    `;

    const text = document.createElement('p');
    text.textContent =
      'Ein unerwarteter Server-Fehler ist aufgetreten.';

    text.style.cssText = `
      text-align: left;
      font-size: 1.15rem;
      line-height: 1.45;
      margin-top: 1.45em;
      margin-bottom: 1.2em;
    `;

    const btn = document.createElement('button');
    btn.textContent = 'OK';

    btn.style.cssText = `
      padding: 0.45rem 4.75rem;
      border: 0.1px solid #fff;
      color: #fff;
      background: transparent;
      border-radius: 4px; 
      font-weight: 700;
      font-size: 1.15rem;
      cursor: default;
      
      min-width: auto;
      width: auto;
    `;

    btn.addEventListener('click', () => {
      popup.remove();
      this.setTopBarInteractive(true);
      this.resetTopBarBlur();
    });

    box.append(title, divider, text, btn);
    SoundService.play('aiResult');
    popup.appendChild(box);

    const screen = this.querySelector('.results-screen');
    screen?.appendChild(popup);
  }
  /**
   * Initializes vertical drag scrolling using the snap drag controller.
   *
   * @param {HTMLElement} container The scrollable container.
   */
  setupDrag(container) {
    if (!container) return;

    this.dragController?.detach?.();
    this.dragController = null;

    /**
     * Calculates vertical drag bounds for the results viewport.
     *
     * @returns {{min: number, max: number}} Drag bounds.
     */
    const calculateBounds = () => {
      const scrollHeight = container.scrollHeight;
      const clientHeight = container.clientHeight;
      const maxScroll = Math.max(0, scrollHeight - clientHeight);

      const overscrollAmount = clientHeight * 0.5;

      return {
        min: -overscrollAmount,
        max: maxScroll + overscrollAmount
      };
    };

    this.dragController = new VerticalSnapDragController(container, {
      getBounds: calculateBounds
    });

    this.dragController.attach();

    container.style.overscrollBehavior = 'none';

    if (this.previousBodyOverscroll === null) {
      this.previousBodyOverscroll = document.body.style.overscrollBehavior;
    }

    document.body.style.overscrollBehavior = 'none';
  }
  /**
   * Displays a temporary confirmation popup when text is copied.
   * Automatically disappears after a short delay.
   */
  showCopyPopup() {
    const popup = document.createElement('div');

    popup.textContent = 'Das Feedback wurde in die Zwischenablage kopiert.';

    popup.style.position = 'fixed';
    popup.style.top = '50%';
    popup.style.left = '50%';
    popup.style.transform = 'translate(-50%, -50%)';

    popup.style.background = '#162433';
    popup.style.color = 'white';

    popup.style.padding = '1.25rem 1.5rem';
    popup.style.borderRadius = '10px';

    popup.style.fontSize = '1.25rem';
    popup.style.fontWeight = '700';
    popup.style.textAlign = 'center';

    popup.style.maxWidth = '20rem';
    popup.style.lineHeight = '1.4';

    popup.style.zIndex = '1000';

    document.body.appendChild(popup);

    setTimeout(() => {
      popup.remove();
    }, 1500);
  }
  /**
   * Loads the result data based on the current route parameters.
   * Retrieves the stored session from the ResultService.
   */
  loadResult() {
    SoundService.play('aiThinking'); // this needs to be looped if feedback takes longer in an actual implementation
    const sessionId =
      this.routeParams?.sessionId ||
      this.routeParam;

    this.result = sessionId
      ? this.resultService.getResultById(sessionId)
      : null;

    this.isLoading = !this.result?.hasFeedbackLoaded;
  }

  /**
   * Extracts all unique biases from the result history.
   *
   * @returns {string[]} List of distinct bias names.
   */
  getBiases() {
    if (!this.result?.history) return [];

    const allBiases = this.result.history
      .filter(step => step.type === 'dialog' && step.biases?.length)
      .flatMap(step => step.biases);

    return [...new Set(allBiases)];
  }

  /**
   * Renders the entire results screen including layout,
   * analysis text, biases, disclaimer, and action buttons.
   * Also sets up drag scrolling after render.
   */
  render() {
    this.replaceChildren();

    const layout = document.createElement('div');
    layout.style.display = 'flex';
    layout.style.flexDirection = 'column';
    layout.style.height = '100%';
    layout.style.overflow = 'hidden';

    const topBar = this.createTopBar();
    topBar.style.flex = '0 0 auto';

    const screen = document.createElement('section');
    screen.className = 'results-screen';
    screen.style.flex = '1 1 auto';
    screen.style.minHeight = '0';
    screen.style.display = 'flex';
    screen.style.flexDirection = 'column';

    screen.style.backgroundImage =
      "url('Assets/_Images/SceneBase/Background_Bright.png')";
    screen.style.backgroundSize = 'cover';
    screen.style.backgroundPosition = 'center';
    screen.style.backgroundRepeat = 'no-repeat';

    const inner = document.createElement('div');
    inner.style.width = '100%';
    inner.style.maxWidth = RESULTS_CONTENT_MAX_WIDTH;
    inner.style.margin = '0 auto';
    inner.style.padding = '3rem 1.25rem';
    inner.style.boxSizing = 'border-box';
    inner.style.display = 'flex';
    inner.style.flexDirection = 'column';
    inner.style.alignItems = 'center';

    const title = document.createElement('h1');
    title.textContent = 'KI-Analyse';
    title.style.fontSize = '1.85rem';
    title.style.fontWeight = '700';
    title.style.color = '#2f3e55';
    title.style.marginBottom = '1.4rem';
    title.style.marginTop = '0.5rem';
    title.style.textAlign = 'center';

    const button = document.createElement('button');
    button.textContent = this.isLoading
      ? 'FEEDBACK SPÄTER IM ARCHIV LESEN'
      : 'SCHLIESSEN UND IM ARCHIV SPEICHERN';
    button.style.padding = '0.1rem 0.8rem';
    button.style.borderRadius = '4px';
    button.style.width = '15rem';
    button.style.maxWidth = '15rem';
    button.style.border = '2px solid #2f3e55';
    button.style.background = 'transparent';
    button.style.color = '#2f3e55';
    button.style.fontWeight = '600';
    button.style.fontSize = '1.05rem';
    button.style.lineHeight = '1.5';
    button.style.marginBottom = '2rem';
    button.style.cursor = 'default';

    button.addEventListener('click', () => {
      this.router?.navigate('/library');
    });

    inner.append(title, button);

    const scrollContainer = document.createElement('div');
    scrollContainer.style.flex = '1 1 auto';
    scrollContainer.style.minHeight = '0';
    scrollContainer.style.overflowY = 'auto';

    scrollContainer.style.scrollbarWidth = 'none';
    scrollContainer.style.msOverflowStyle = 'none';
    scrollContainer.style.webkitOverflowScrolling = 'touch';

    scrollContainer.appendChild(inner);

    if (this.isLoading) {
      const loadingText = document.createElement('p');
      loadingText.textContent = 'Das Feedback wird gerade geladen. Dies dauert durchschnittlich zwischen 30 und 60 Sekunden. Solltest du nicht so lange warten wollen, kannst du dir das Feedback einfach im Archiv anschauen, sobald es fertig ist.';
      loadingText.style.fontSize = '1.15rem';
      loadingText.style.fontWeight = '400';
      loadingText.style.lineHeight = '1.5';
      loadingText.style.color = '#3d4b5f';
      loadingText.style.textAlign = 'left';
      loadingText.style.width = '100%';
      loadingText.style.maxWidth = RESULTS_CONTENT_MAX_WIDTH;

      const disclaimer = document.createElement('p');
      disclaimer.textContent =
        'Hinweis: Analyse und Feedback wurden durch KI künstlich erzeugt. Eine individuelle Beratung wird hierdurch nicht ersetzt.';
      disclaimer.style.fontSize = '1.15rem';
      disclaimer.style.fontStyle = 'italic';
      disclaimer.style.lineHeight = '1.5';
      disclaimer.style.fontWeight = '400';
      disclaimer.style.color = '#3d4b5f';
      disclaimer.style.textAlign = 'center';
      disclaimer.style.width = '100%';
      disclaimer.style.maxWidth = RESULTS_CONTENT_MAX_WIDTH;
      disclaimer.style.marginTop = '2rem';

      const loadingIcon = document.createElement('img');
      loadingIcon.src = 'Assets/_Images/IconsAndLogos/Icon_Load.png';
      loadingIcon.style.width = '5rem';
      loadingIcon.style.marginTop = '2rem';
      loadingIcon.style.transition = 'transform 0.2s linear';
      loadingIcon.style.animation = "spin 12s steps(12) infinite";

      inner.append(loadingText, disclaimer, loadingIcon);

    } else {
      clearInterval(this.loadingRotationInterval);

      const text = document.createElement('p');
      text.textContent =
        `Leider ist aktuell keine KI-Analyse verfügbar.`;

      text.style.fontSize = '1.15rem';
      text.style.fontWeight = '400';
      text.style.lineHeight = '1.5';
      text.style.color = '#3d4b5f';
      text.style.textAlign = 'left';
      text.style.width = '100%';
      text.style.maxWidth = RESULTS_CONTENT_MAX_WIDTH;
      text.style.whiteSpace = 'pre-line';

      inner.append(text);

      const biases = this.getBiases();

      if (biases.length > 0) {
        const biasTitle = document.createElement('h2');
        biasTitle.textContent = 'Erkannte Biases';
        biasTitle.style.marginTop = '1.5rem';
        biasTitle.style.fontSize = '1.55rem';
        biasTitle.style.fontWeight = '700';
        biasTitle.style.color = '#2f3e55';

        const list = document.createElement('ol');
        list.style.marginTop = '0.65rem';
        list.style.paddingLeft = '1.5rem';
        list.style.fontSize = '1.25rem';
        list.style.fontWeight = '400';
        list.style.lineHeight = '1.5';
        list.style.color = '#3d4b5f';
        list.style.textAlign = 'left';
        list.style.width = '100%';
        list.style.maxWidth = RESULTS_CONTENT_MAX_WIDTH;
        list.style.listStyleType = 'decimal';

        biases.forEach(bias => {
          const item = document.createElement('li');
          item.textContent = bias;
          list.appendChild(item);
        });

        inner.append(biasTitle, list);
      }

      const disclaimer = document.createElement('p');
      disclaimer.textContent =
        'Hinweis: Analyse und Feedback wurden durch KI künstlich erzeugt. Eine individuelle Beratung wird hierdurch nicht ersetzt.';

      disclaimer.style.fontSize = '1.15rem';
      disclaimer.style.fontStyle = 'italic';
      disclaimer.style.lineHeight = '1.5';
      disclaimer.style.fontWeight = '400';
      disclaimer.style.color = '#3d4b5f';
      disclaimer.style.textAlign = 'center';
      disclaimer.style.width = '100%';
      disclaimer.style.maxWidth = RESULTS_CONTENT_MAX_WIDTH;
      disclaimer.style.marginTop = '2rem';

      const copyButton = document.createElement('button');

      const icon = document.createElement('img');
      icon.src = 'Assets/_Images/Buttons/copy.png';
      icon.alt = '';
      icon.style.width = '1.25rem';
      icon.style.height = '1.25rem';
      icon.style.marginRight = '2rem';
      icon.style.position = 'absolute';
      icon.style.left = '0';
      icon.style.top = '50%';
      icon.style.transform = 'translateY(-50%)';

      const label = document.createElement('span');
      label.textContent = 'Kopieren';

      copyButton.append(icon, label);

      copyButton.style.display = 'flex';
      copyButton.style.alignItems = 'center';
      copyButton.style.justifyContent = 'center';
      copyButton.style.position = 'relative';
      copyButton.style.textAlign = 'center';

      copyButton.style.background = 'none';
      copyButton.style.border = 'none';
      copyButton.style.padding = '0 3em';

      copyButton.style.color = '#3d4b5f';
      copyButton.style.fontSize = '1.2rem';
      copyButton.style.fontWeight = '600';
      copyButton.style.cursor = 'default';

      copyButton.style.marginBottom = '2rem';
      copyButton.style.marginTop = '2rem';
      copyButton.style.alignSelf = 'center';

      copyButton.addEventListener('click', async () => {
        let textToCopy = text.textContent;

        if (biases.length > 0) {
          textToCopy += '\n\nErkannte Biases:\n';
          biases.forEach((bias, index) => {
            textToCopy += `${index + 1}. ${bias}\n`;
          });
        }

        try {
          await navigator.clipboard.writeText(textToCopy);
          this.showCopyPopup();
        } catch (err) {
          console.error('Copy failed', err);
        }
      });

      const bottomButton = document.createElement('button');
      bottomButton.textContent = 'SCHLIESSEN UND IM ARCHIV SPEICHERN';

      bottomButton.style.padding = '0.1rem 0.8rem';
      bottomButton.style.borderRadius = '4px';
      bottomButton.style.width = '15rem';
      bottomButton.style.maxWidth = '15rem';
      bottomButton.style.border = '2px solid #2f3e55';
      bottomButton.style.background = 'transparent';
      bottomButton.style.color = '#2f3e55';
      bottomButton.style.fontWeight = '600';
      bottomButton.style.fontSize = '1.05rem';
      bottomButton.style.lineHeight = '1.5';
      bottomButton.style.cursor = 'default';
      bottomButton.style.alignSelf = 'center';

      bottomButton.addEventListener('click', () => {
        this.router?.navigate('/library');
      });

      inner.append(disclaimer, copyButton, bottomButton);
    }

    screen.appendChild(scrollContainer);
    layout.appendChild(topBar);
    layout.appendChild(screen);
    this.appendChild(layout);

    const schedule = globalThis.requestAnimationFrame ??
      (cb => setTimeout(cb, 0));

    schedule(() => {
      this.setupDrag(scrollContainer);
    });
  }
}

/**
 * Registers the results-screen custom element once.
 */
export function defineResultsScreen() {
  if (!customElements.get('results-screen')) {
    customElements.define('results-screen', ResultsScreen);
  }
}
