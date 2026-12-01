// screens/more-about-kite-screen.js

import { NovelService } from '../services/novel-service.js';
import { SettingsService } from '../services/settings-service.js'; 
import { VerticalSnapDragController } from '../utils/vertical-snap-drag-controller.js';
import '../components/top-bar.js';
import '../components/more-about-kite-buttons.js';
import '../components/novel-card.js';

const MORE_ABOUT_TEXT_COLOR = '#1d2e43';
const MORE_ABOUT_TEXT_SCALE = 1;
const MORE_ABOUT_MAIN_HEADLINE_SIZE = '1.2em';
const MORE_ABOUT_BLOCK_HEADLINE_SIZE = '1.13em';
const MORE_ABOUT_BODY_TEXT_SIZE = '1.18em';
const MORE_ABOUT_BODY_LINE_HEIGHT = '1.45';

/**
 * @class MoreAboutKiteScreen
 * @extends HTMLElement
 * @description Renders the "Mehr zu KITE" (More about KITE) information view.
 * It features a dynamically loaded featured novel card as a header and a 
 * scrollable list of Q&A blocks explaining the application's core concepts.
 */
export class MoreAboutKiteScreen extends HTMLElement {
  /**
   * Creates the screen state and services.
   */
  constructor() {
    super();
    this.router = null;
    this.novelService = new NovelService();
    this.kiteNovelData = null;

    this.dragController = null;
    this.previousBodyOverscroll = null;
    this.isScrolling = false;
    this.scrollEndTimer = null;
  }

  /** * @lifecycle 
   * @description Invoked when the element is appended to the document's DOM.
   * Renders the initial layout, fetches the header data, and re-renders to inject it.
   */
  async connectedCallback() {
    this.render();
    
    await this.loadKiteNovelData();
    this.render();
  }

  /** * @lifecycle 
   * @description Invoked when the element is removed from the DOM.
   * Safely detaches the drag controller and restores global body styles to prevent memory leaks.
   */
  disconnectedCallback() {
    this.dragController?.detach?.();
    this.dragController = null;

    if (this.previousBodyOverscroll !== null) {
      document.body.style.overscrollBehavior = this.previousBodyOverscroll;
      this.previousBodyOverscroll = null;
    }
  }

  /**
   * @async
   * @description Fetches the complete novel list from the service and isolates 
   * the data specifically required for the "Mehr zu KITE" visual header.
   */
  async loadKiteNovelData() {
    try {
      const result = await this.novelService.loadNovels();
      if (result.ok) {
        this.kiteNovelData = result.novels.find(n => n.title === 'Mehr zu KITE') || null;
      }
    } catch (error) {
      console.error("Failed to load Kite novel data for header", error);
    }
  }

  /**
   * @description Tracks active scroll state using a debounce timer. 
   * This ensures that drag interactions are not accidentally registered as button clicks.
   */
  handleScrollActivity() {
    this.isScrolling = true;
    if (this.scrollEndTimer) clearTimeout(this.scrollEndTimer);
    this.scrollEndTimer = setTimeout(() => {
      this.isScrolling = false;
    }, 120);
  }

  /**
   * @description Constructs and configures the top navigation bar.
   * Sets up event listeners for global routing actions (Back, Settings, Legal).
   * @returns {HTMLElement} The fully configured top-bar component.
   */
  createTopBar() {
    const bar = document.createElement('top-bar');
    bar.mode = 'back';

    bar.addEventListener('back-requested', () => {
      if (this.router?.back) {
        this.router.back();
        return;
      }

      if (typeof window !== 'undefined' && window.history?.length > 1) {
        window.history.back();
        return;
      }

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
   * @description Helper utility to generate uniformly styled Q&A text blocks.
   * @param {string} headline The question or section title.
   * @param {string} textContent The explanatory paragraph text.
   * @returns {HTMLElement} A container div holding the formatted text elements.
   */
  createTextBlock(headline, textContent) {
    const block = document.createElement('div');
    block.className = 'mb-8 w-full text-left';

    const title = document.createElement('h2');
    title.className = 'font-bold mb-2';
    title.style.color = MORE_ABOUT_TEXT_COLOR;
    title.style.fontSize = MORE_ABOUT_BLOCK_HEADLINE_SIZE;
    title.style.lineHeight = '1.3';
    title.textContent = headline;

    const paragraph = document.createElement('p');
    paragraph.className = 'leading-snug';
    paragraph.style.color = MORE_ABOUT_TEXT_COLOR;
    paragraph.style.fontSize = MORE_ABOUT_BODY_TEXT_SIZE;
    paragraph.style.lineHeight = MORE_ABOUT_BODY_LINE_HEIGHT;
    paragraph.textContent = textContent;

    block.append(title, paragraph);
    return block;
  }

  /**
   * @description Core rendering function. Builds the entire DOM tree for the screen 
   * procedurally, establishes the layout containers, and binds the navigation cluster.
   */
  render() {
    this.replaceChildren();

    const screen = document.createElement('section');
    screen.className = `
      more-about-kite-screen
      relative w-full h-full
      flex flex-col items-center
      overflow-hidden
      select-none
    `;

    screen.style.background = 'linear-gradient(to bottom, #ddeeff, #eff5ef)';

    const scrollContainer = document.createElement('div');
    scrollContainer.className = 'w-full h-full overflow-y-auto kite-scroll';
    scrollContainer.style.scrollbarWidth = 'none';
    scrollContainer.style.msOverflowStyle = 'none';
    scrollContainer.style.webkitOverflowScrolling = 'touch';

    const style = document.createElement('style');
    style.textContent = `
      .kite-scroll::-webkit-scrollbar { display: none; }
      .more-about-kite-screen button { cursor: default; }
    `;

    const inner = document.createElement('div');
    inner.className = 'mx-auto flex flex-col items-center w-full';
    inner.style.maxWidth = '64rem'; 
    inner.style.padding = '3rem 1.35rem'; 

    // 1. Header (Dynamic Novel Card)
    const header = document.createElement('div');
    header.className = 'text-center flex flex-col items-center w-full pointer-events-none';
    header.style.marginBottom = '3.25rem';

    if (this.kiteNovelData) {
      const card = document.createElement('novel-card');
      card.novel = this.kiteNovelData;
      card.style.pointerEvents = 'none'; 
      card.style.transform = 'scale(1)'; 
      this.applyKiteCardTitleReferenceLayout(card);
      header.appendChild(card);
    }

    // 2. The Text Blocks
    const textWrapper = document.createElement('div');
    textWrapper.className = 'w-full flex flex-col';

    // --- Apply font size setting ---
    const settingsService = new SettingsService();
    const settings = settingsService.getSettings();
    const fontSize = settings.fontSize || 1;
    textWrapper.style.fontSize = `${fontSize * MORE_ABOUT_TEXT_SCALE}em`;
    // ---------------------------------

    const mainHeadline = document.createElement('h2');
    mainHeadline.className = 'font-bold w-full text-left mb-8';
    mainHeadline.style.color = MORE_ABOUT_TEXT_COLOR;
    mainHeadline.style.fontSize = MORE_ABOUT_MAIN_HEADLINE_SIZE;
    mainHeadline.style.lineHeight = '1.3';
    mainHeadline.textContent = 'KITE - kurz erklärt';
    textWrapper.appendChild(mainHeadline);

    const qnaContent = [
      {
        q: "Was ist KITE?",
        a: "KITE ist eine gamifizierte Web-App. Du erlebst typische Situationen im Gründungsprozess - z.B. Bankgespräch oder Raumanmietung - und trainierst Reflexion, Handlungskompetenz und Resilienz im Umgang mit Bias."
      },
      {
        q: "Für wen ist KITE gedacht?",
        a: "KITE richtet sich an Gründerinnen, an Menschen, die mit Gründerinnen arbeiten - z.B. Investor*innen, Berater*innen, Journalist*innen, Vermietende - sowie an Interessierte, die durch Perspektivenübernahme lernen möchten."
      },
      {
        q: "Wozu dient KITE?",
        a: 'Die App hilft dir, Diskriminierung in Gründungssituationen zu erkennen, souverän zu reagieren und Resilienz aufzubauen. Ziel ist nicht, dass du dich "anpasst", sondern dass diskriminierende Muster sichtbar und benennbar werden und du deine Optionen reflektieren kannst.'
      },
      {
        q: "Wie funktionieren die Visual Novels?",
        a: "Du spielst realistische, von wahren Begebenheiten inspirierte Dialoge. Eine Visual Novel ist eine interaktive Erzählform aus Text und Bildern. Du triffst Dialogentscheidungen und bestimmst den Verlauf. Du schlüpfst in die Rolle einer Gründerin und erlebst ihre Herausforderungen."
      },
      {
        q: "Wie funktioniert das KI-Feedback?",
        a: "Nach jedem Dialog erhältst du ein KI-basiertes Feedback. Die KI analysiert die Gespräche, weist auf Vorurteile hin (z.B. Zweifel an Müttern, Technik-Stereotype) und zeigt Strategien mit Vor- und Nachteilen auf. Eine Übersicht und Erklärung der verschiedenen Biases findest du in der Wissensbasis."
      },
      {
        q: "Wie kannst du deinen Fortschritt verfolgen?",
        a: "Im Archiv findest du gespielte Dialoge und Analysen. Du kannst dir Novels merken, sie erneut spielen und sehen, welche Entscheidungen du schon ausprobiert hast."
      },
      {
        q: "Wer hat KITE entwickelt?",
        a: 'KITE wurde an der Hochschule Heilbronn im Lab für Sozioinformatik von einem Team unter Leitung von Prof. Dr. Nicola Marsden entwickelt. Die bundesweite gründerinnenagentur (bga) ist zentrale Partnerin für die App. Gefördert wurde die Entwicklung durch das Bundesministerium für Bildung, Familie, Senioren, Frauen und Jugend (BMBFSFJ) im Rahmen der Förderrichtlinie "Künstliche Intelligenz für das Gemeinwohl".'
      },
      {
        q: "Wie kann ich starten?",
        a: "Gehe zur Novel-Auswahl. Wähle eine Visual Novel und tauche in die Geschichte ein. Erlebe hautnah, was es bedeutet, gegen Diskriminierung anzutreten."
      },
      {
        q: "Wie kann ich mehr erfahren?",
        a: "Wenn du zunächst noch mehr über KITE erfahren möchtest, spiele die Einstiegs-Novel."
      }
    ];

    qnaContent.forEach((item) => {
      textWrapper.appendChild(this.createTextBlock(item.q, item.a));
    });

    // 3. Interactive Buttons Component
    const buttonsWrapper = document.createElement('more-about-kite-buttons');
    buttonsWrapper.className = 'w-full';
    buttonsWrapper.addEventListener('navigate', (event) => {
      if (this.isScrolling) return; 
      if (this.router && event.detail?.route) {
        this.router.navigate(event.detail.route);
      }
    });

    inner.append(header, textWrapper, buttonsWrapper);
    
    scrollContainer.append(inner);
    screen.append(style, scrollContainer);

    const topBar = this.createTopBar();

    const layout = document.createElement('div');
    Object.assign(layout.style, {
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      overflow: 'hidden'
    });

    topBar.style.flex = '0 0 auto';
    screen.style.flex = '1 1 auto';
    screen.style.minHeight = '0';

    layout.append(topBar, screen);
    this.append(layout);

    const schedule = globalThis.requestAnimationFrame ?? ((cb) => setTimeout(cb, 0));
    schedule(() => {
      this.setupDrag(scrollContainer);
    });
  }

  /**
   * Matches the original KITE information card title wrapping.
   *
   * @param {HTMLElement} card Featured KITE novel card.
   * @returns {void}
   */
  applyKiteCardTitleReferenceLayout(card) {
    const title = card.querySelector?.('[data-role="novel-card-title"]');

    if (!title) {
      return;
    }

    title.textContent = 'Mehr zu\nKITE';
    title.style.setProperty('white-space', 'pre-line');
    title.style.setProperty('max-width', '58%');
    title.style.setProperty('width', '58%');
  }

  /**
   * @description Initializes the custom snap-drag controller to apply physics-based
   * vertical scrolling constraints to the main content container.
   * @param {HTMLElement} container The scrollable parent div.
   */
  setupDrag(container) {
    if (!container) return;

    /**
     * Calculates vertical drag bounds for the information content.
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
      getBounds: calculateBounds,
      onScroll: () => this.handleScrollActivity()
    });

    this.dragController.attach();
    container.addEventListener('scroll', () => this.handleScrollActivity());

    container.style.overscrollBehavior = 'none';
    if (this.previousBodyOverscroll === null) {
      this.previousBodyOverscroll = document.body.style.overscrollBehavior;
    }
    document.body.style.overscrollBehavior = 'none';
  }
}

/**
 * @description Safely registers the <more-about-kite-screen> custom element
 * into the browser's CustomElementRegistry if it hasn't been defined yet.
 */
export function defineMoreAboutKiteScreen() {
  if (!customElements.get('more-about-kite-screen')) {
    customElements.define('more-about-kite-screen', MoreAboutKiteScreen);
  }
}
