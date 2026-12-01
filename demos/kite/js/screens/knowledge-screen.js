import '../components/import-access.js';
import { KnowledgeService } from '../services/knowledge-service.js';
import { SettingsService } from '../services/settings-service.js';
import { VerticalSnapDragController } from '../utils/vertical-snap-drag-controller.js';

/**
 * @typedef {object} KnowledgeItem
 * @property {string} category Category used to group the entry.
 * @property {string} headline Short entry title.
 * @property {string} preview Summary shown inside preview cards.
 * @property {string} description Rich-text detail content.
 */

/** @type {string} Knowledge screen hero icon path. */
const KNOWLEDGE_ICON_SRC = './Assets/_Images/IconsAndLogos/Icon_Knowledge.png';
/** @type {string} Search icon path. */
const SEARCH_ICON_SRC = './Assets/_Images/IconsAndLogos/Icon_Search.png';
/** @type {string} Category arrow icon path. */
const ARROW_LEFT_SRC = './Assets/_Images/DropDown/Arrow_Left.png';
/** @type {string} Knowledge screen background path. */
const SCREEN_BACKGROUND_SRC = './Assets/_Images/SceneBase/Background_Bright.png';
/** @type {string} Bias-card background path. */
const CARD_BACKGROUND_SRC = './Assets/_Images/Buttons/Rounded42.png';
/** @type {Readonly<Record<string, number>>} Baseline rem sizes before settings scaling. */
const FONT_SIZE_REM_BY_ROLE = Object.freeze({
  default: 0.85,
  body: 1,
  cardPreview: 1.12,
  categoryHeading: 1.22,
  heading: 1.12,
  cardHeading: 1.32,
  detailHeading: 1.32,
  intro: 1.32,
  large: 1.4,
  overviewHeading: 1.5,
  title: 1.68
});

/** @type {string[]} Preferred order for knowledge categories. */
const CATEGORY_ORDER = [
  'Strukturelle wirtschaftliche Barrieren',
  'Gesellschaftliche Erwartungen & soziale Normen',
  'Wahrnehmung & Führungsrollen',
  'Psychologische Barrieren & kommunikative Hindernisse'
];

/**
 * KnowledgeScreen renders Kite's Wissensbasis as a native Web Component.
 *
 * The screen coordinates UI state only. KnowledgeService owns loading and
 * normalizing the static JSON data.
 */
export class KnowledgeScreen extends HTMLElement {
  /**
   * Creates the screen state and its service/controller references.
   */
  constructor() {
    super();

    /** @type {object|null} Router injected by the application shell. */
    this.router = null;
    /** @type {Record<string, string>} Normalized route parameters. */
    this.routeParams = {};
    /** @type {KnowledgeService} Static knowledge data service. */
    this.knowledgeService = new KnowledgeService();
    /** @type {SettingsService} User settings service. */
    this.settingsService = new SettingsService();
    /** @type {HTMLElement|null} Active scrollable viewport. */
    this.scrollContainer = null;
    /** @type {VerticalSnapDragController|null} Active drag-scroll controller. */
    this.dragController = null;
    /** @type {number|null} Pending scroll restoration animation frame. */
    this.scrollRestoreFrame = null;
    /** @type {{overview: number, detail: number}} Saved offsets for both views. */
    this.scrollPositions = {
      overview: 0,
      detail: 0
    };

    /** @type {KnowledgeItem[]} Loaded knowledge entries. */
    this.items = [];
    /** @type {Set<string>} Expanded category names. */
    this.openCategories = new Set();
    /** @type {KnowledgeItem|null} Entry displayed in the detail view. */
    this.currentDetail = null;
    /** @type {string} Current search query. */
    this.searchTerm = '';
    /** @type {'loading'|'ready'|'empty'|'error'} Current repository load state. */
    this.loadState = 'loading';
    /** @type {object|null} Repository error returned for the current load. */
    this.loadError = null;

    this.handleSearchInput = this.handleSearchInput.bind(this);
  }

  /**
   * Loads the knowledge base when the component enters the document.
   *
   * @returns {void}
   */
  connectedCallback() {
    this.loadKnowledgeBase();
  }

  /**
   * Removes listeners and drag behavior when the component is disconnected.
   *
   * @returns {void}
   */
  disconnectedCallback() {
    this.detachSearchListener();
    this.teardownDrag();
    this.cancelScrollRestore();
  }

  /**
   * Loads normalized knowledge entries through KnowledgeService and renders
   * the corresponding loading, error, empty, or ready state.
   *
   * @returns {Promise<void>}
   */
  async loadKnowledgeBase() {
    this.loadState = 'loading';
    this.loadError = null;
    this.render();

    const result = await this.knowledgeService.loadKnowledgeBase();

    if (!result.ok) {
      this.loadError = result;
      this.loadState = 'error';
      this.render();
      return;
    }

    this.items = result.items;
    this.loadState = this.items.length ? 'ready' : 'empty';
    this.render();
  }

  /**
   * Rebuilds the application bars, fixed background, and scrollable content.
   *
   * @returns {void}
   */
  render() {
    this.rememberScrollPosition();
    this.cancelScrollRestore();
    this.detachSearchListener();
    this.teardownDrag();
    this.replaceChildren();

    const layout = document.createElement('div');
    layout.className = 'knowledge-layout flex h-full flex-col overflow-hidden';

    const topBar = this.createTopBar();
    const content = document.createElement('main');
    content.className = 'knowledge-content min-h-0 flex-1 overflow-hidden bg-sky-100 text-blue-950';
    content.style.backgroundImage = `url("${SCREEN_BACKGROUND_SRC}")`;
    content.style.backgroundPosition = 'center';
    content.style.backgroundRepeat = 'no-repeat';
    content.style.backgroundSize = 'cover';

    const viewport = document.createElement('div');
    viewport.className = 'knowledge-scroll h-full overflow-y-auto';
    viewport.style.scrollbarWidth = 'none';
    viewport.style.msOverflowStyle = 'none';
    viewport.style.overscrollBehavior = 'none';
    viewport.style.overflowAnchor = 'none';
    viewport.style.webkitOverflowScrolling = 'touch';

    const bottomNav = this.createBottomNav();

    if (this.currentDetail) {
      viewport.append(this.createDetailScreen(this.currentDetail));
    } else if (this.loadState === 'ready') {
      viewport.append(this.createListScreen());
    } else {
      viewport.append(this.createStateScreen());
    }

    content.append(viewport);
    layout.append(topBar, content, bottomNav);
    this.append(this.createScrollbarStyle(), layout);
    this.attachSearchListener();
    this.setupDrag(viewport);
    this.restoreScrollPosition(viewport);
  }

  /**
   * Creates the shared top bar and wires its navigation events.
   *
   * @returns {HTMLElement} Configured top-bar element.
   */
  createTopBar() {
    const bar = document.createElement('top-bar');
    bar.mode = 'back';

    bar.addEventListener('back-requested', () => {
      if (this.currentDetail) {
        this.currentDetail = null;
        this.render();
        return;
      }

      if (typeof this.router?.back === 'function') {
        this.router.back('/library');
      } else {
        this.router?.navigate('/library');
      }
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
   * Creates the shared bottom navigation and maps its events to routes.
   *
   * @returns {HTMLElement} Configured bottom-nav element.
   */
  createBottomNav() {
    const nav = document.createElement('bottom-nav');
    nav.active = 'knowledge';

    nav.addEventListener('navigation-requested', (event) => {
      const routeMap = {
        library: '/library',
        archive: '/archive',
        bookmarks: '/bookmarks',
        links: '/links',
        knowledge: '/knowledge'
      };

      const route = routeMap[event.detail?.id];
      if (route) this.router?.navigate(route);
    });

    return nav;
  }

  /**
   * Creates the loading, empty, or error state shown before list content.
   *
   * @returns {HTMLElement} State section for the current load state.
   */
  createStateScreen() {
    const screen = document.createElement('section');
    screen.className = 'knowledge-screen knowledge-screen--state grid min-h-full select-none place-items-center text-blue-950';

    const state = document.createElement('div');
    state.className = 'knowledge-state mx-4 my-8 text-center font-bold';
    state.style.fontSize = this.getScaledFontSize('default');

    if (this.loadState === 'error') {
      state.classList.add('knowledge-state--error', 'text-red-900');
      state.textContent = 'Die Wissensbasis konnte nicht geladen werden.';
    } else if (this.loadState === 'empty') {
      state.textContent = 'Es sind noch keine Wissenseinträge vorhanden.';
    } else {
      state.textContent = 'Wissensbasis wird geladen...';
    }

    screen.append(state);
    return screen;
  }

  /**
   * Creates the main knowledge overview containing search and categories.
   *
   * @returns {HTMLElement} Overview section.
   */
  createListScreen() {
    const screen = document.createElement('section');
    screen.className = 'knowledge-screen min-h-full select-none text-blue-950';

    const inner = document.createElement('div');
    inner.className = 'knowledge-screen__inner mx-auto w-11/12 max-w-4xl px-1 pb-8 pt-8';

    inner.append(
      this.createHero(),
      this.createSearch(),
      this.createSubheadline(),
      this.createIntro(),
      this.createKnowledgeList()
    );

    screen.append(inner);
    return screen;
  }

  /**
   * Creates the knowledge logo and title displayed above the overview.
   *
   * @returns {HTMLElement} Hero header.
   */
  createHero() {
    const hero = document.createElement('header');
    hero.className = 'knowledge-hero mx-auto mb-5 grid w-full place-items-center gap-2 text-center';

    const icon = document.createElement('img');
    icon.className = 'knowledge-hero__icon mx-auto h-40 w-40 object-contain';
    icon.src = KNOWLEDGE_ICON_SRC;
    icon.alt = '';
    icon.draggable = false;

    const title = document.createElement('h1');
    title.className = 'm-0 text-4xl font-bold leading-tight tracking-normal text-blue-950';
    title.style.fontSize = this.getFixedFontSize('title');
    title.textContent = 'WISSEN';

    hero.append(icon, title);
    return hero;
  }

  /**
   * Creates the search field and mutually exclusive search/clear controls.
   *
   * @returns {HTMLElement} Search label containing all search controls.
   */
  createSearch() {
    const label = document.createElement('label');
    label.className = [
      'knowledge-search',
      'relative',
      'flex',
      'overflow-hidden',
      'items-center',
      'rounded-xl',
      'bg-white/90',
      'p-0',
      'transition',
      'hover:brightness-95',
      'focus-within:bg-slate-100'
    ].join(' ');
    label.style.height = '3.6rem';
    if (this.searchTerm) label.classList.add('is-searching');

    const input = document.createElement('input');
    input.type = 'text';
    input.setAttribute('role', 'searchbox');
    input.inputMode = 'search';
    input.className = 'knowledge-search__input h-full min-w-0 flex-1 bg-transparent py-0 pl-3 pr-0 text-3xl font-normal text-blue-950 caret-blue-950 outline-none placeholder:text-slate-400';
    input.placeholder = 'SUCHE';
    input.value = this.searchTerm;
    input.autocomplete = 'off';
    input.style.fontSize = this.getFixedFontSize('large');

    const searchIconSlot = document.createElement('span');
    searchIconSlot.className = [
      'knowledge-search__icon',
      'pointer-events-none',
      'flex',
      'h-full',
      'w-12',
      'flex-none',
      'items-center',
      'justify-center',
      'transition',
      this.searchTerm ? 'hidden' : 'flex'
    ].join(' ');

    const searchIcon = document.createElement('span');
    searchIcon.className = 'block h-6 w-6 bg-blue-950';
    searchIcon.style.mask = `url("${SEARCH_ICON_SRC}") center / contain no-repeat`;
    searchIcon.style.webkitMask = `url("${SEARCH_ICON_SRC}") center / contain no-repeat`;
    searchIconSlot.append(searchIcon);

    const clearButton = document.createElement('button');
    clearButton.type = 'button';
    clearButton.className = [
      'knowledge-search__clear',
      'relative',
      'h-full',
      'w-12',
      'flex-none',
      'items-center',
      'justify-center',
      'p-0',
      'transition',
      this.searchTerm ? 'is-visible flex' : 'hidden'
    ].join(' ');
    clearButton.setAttribute('aria-label', 'Suche löschen');

    const clearIcon = document.createElement('span');
    clearIcon.className = 'h-6 w-6';
    clearIcon.style.position = 'relative';

    const firstBar = document.createElement('span');
    firstBar.className = 'h-0.5 w-6 rounded-full bg-red-700';
    positionClearBar(firstBar, '45deg');

    const secondBar = document.createElement('span');
    secondBar.className = 'h-0.5 w-6 rounded-full bg-red-700';
    positionClearBar(secondBar, '-45deg');

    clearIcon.append(firstBar, secondBar);
    clearButton.append(clearIcon);
    clearButton.addEventListener('click', () => {
      this.searchTerm = '';
      input.value = '';
      this.updateSearchView();
      input.focus?.();
    });

    label.append(input, searchIconSlot, clearButton);
    attachPressedFeedback(label);
    return label;
  }

  /**
   * Creates the overview subheadline.
   *
   * @returns {HTMLElement} Subheadline element.
   */
  createSubheadline() {
    const headline = document.createElement('h2');
    headline.className = 'knowledge-subheadline mb-3 mt-7 text-center text-3xl font-bold leading-tight text-blue-950';
    headline.style.fontSize = this.getFixedFontSize('overviewHeading');
    headline.textContent = 'Biases im Gründungsprozess';
    return headline;
  }

  /**
   * Creates the introductory explanation shown above the knowledge list.
   *
   * @returns {HTMLElement} Introductory paragraph.
   */
  createIntro() {
    const intro = document.createElement('p');
    intro.className = 'knowledge-intro mb-5 px-3 text-left text-3xl leading-relaxed text-blue-950';
    intro.style.fontSize = this.getFixedFontSize('intro');
    intro.textContent = 'Wirst du anders bewertet, weil du eine Frau bist? Hier findest du die gängigsten Biases - einfach erklärt mit Beispielen aus echten Gründungssituationen.';
    return intro;
  }

  /**
   * Creates the list container for categories or filtered search results.
   *
   * @returns {HTMLElement} Knowledge list container.
   */
  createKnowledgeList() {
    const list = document.createElement('div');
    list.className = 'knowledge-list grid gap-2';
    list.append(...(this.searchTerm ? this.createSearchResults() : this.createCategories()));
    return list;
  }

  /**
   * Creates all category sections in their configured display order.
   *
   * @returns {HTMLElement[]} Category section elements.
   */
  createCategories() {
    return this.getCategories().map((category) => {
      const section = document.createElement('section');
      section.className = 'knowledge-category grid';

      const isOpen = this.openCategories.has(category);
      if (isOpen) section.classList.add('is-open');

      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-expanded', String(isOpen));
      button.className = 'knowledge-category__button flex min-h-12 w-full items-center gap-3 rounded-xl bg-orange-400 px-3 py-2 text-left text-2xl font-bold leading-tight text-white transition hover:brightness-95 active:brightness-90';
      button.style.fontSize = this.getScaledFontSize('categoryHeading');

      const label = document.createElement('span');
      label.className = 'min-w-0 flex-1';
      label.textContent = category;

      const arrow = document.createElement('img');
      arrow.className = 'h-7 w-7 flex-none object-contain';
      arrow.src = ARROW_LEFT_SRC;
      arrow.style.transform = isOpen ? 'rotate(-90deg)' : '';
      arrow.alt = '';
      arrow.draggable = false;

      button.append(label, arrow);
      attachPressedFeedback(button);
      button.addEventListener('click', () => this.toggleCategory(category, section));

      const items = document.createElement('div');
      items.className = 'knowledge-category__items grid gap-2 pt-2';

      if (isOpen) {
        const categoryItems = this.items.filter((item) => item.category === category);
        items.append(...categoryItems.map((item) => this.createBiasButton(item)));
      }

      section.append(button, items);
      return section;
    });
  }

  /**
   * Creates matching bias buttons or an empty search-result message.
   *
   * @returns {HTMLElement[]} Search-result elements.
   */
  createSearchResults() {
    const matches = this.getSearchMatches();

    if (!matches.length) {
      const empty = document.createElement('p');
      return [empty];
    }

    const results = document.createElement('div');
    results.className = 'knowledge-results grid gap-2';
    results.append(...matches.map((item) => this.createBiasButton(item)));
    return [results];
  }

  /**
   * Creates a button that opens one knowledge entry.
   *
   * @param {object} item Normalized knowledge entry.
   * @returns {HTMLButtonElement} Clickable bias summary.
   */
  createBiasButton(item) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'knowledge-bias flex w-full flex-col gap-1 overflow-hidden rounded-xl bg-white px-3 py-2 text-left text-blue-950 transition hover:brightness-95 active:brightness-90';
    button.style.backgroundImage = `url("${CARD_BACKGROUND_SRC}")`;
    button.style.backgroundSize = '100% 100%';

    const headline = document.createElement('strong');
    headline.className = 'text-2xl font-bold leading-tight';
    headline.textContent = item.headline ?? '';
    headline.style.fontSize = this.getScaledFontSize('cardHeading');
    applyLineClamp(headline, 2);

    const preview = document.createElement('span');
    preview.className = 'min-h-0 overflow-hidden text-xl text-blue-950/80';
    preview.textContent = item.preview ?? '';
    preview.style.fontSize = this.getScaledFontSize('cardPreview');
    preview.style.lineHeight = '1.4';
    applyLineClamp(preview, this.getBiasPreviewLineClamp());

    button.append(headline, preview);
    attachPressedFeedback(button);
    button.addEventListener('click', () => {
      this.rememberScrollPosition();
      this.scrollPositions.detail = this.scrollPositions.overview;
      this.currentDetail = item;
      this.render();
    });

    return button;
  }

  /**
   * Creates the detailed view for a selected knowledge entry.
   *
   * @param {object} item Normalized knowledge entry.
   * @returns {HTMLElement} Detail section.
   */
  createDetailScreen(item) {
    const screen = document.createElement('section');
    screen.className = 'knowledge-screen knowledge-screen--detail mx-auto min-h-full w-11/12 max-w-4xl select-none px-1 pb-8 pt-6 text-blue-950';

    const logo = document.createElement('div');
    logo.className = 'knowledge-detail-logo mx-auto mb-5 grid w-full place-items-center gap-2 text-center';

    const icon = document.createElement('img');
    icon.className = 'mx-auto h-40 w-40 object-contain';
    icon.src = KNOWLEDGE_ICON_SRC;
    icon.alt = '';
    icon.draggable = false;

    const logoText = document.createElement('span');
    logoText.className = 'text-4xl font-bold leading-tight text-blue-950';
    logoText.style.fontSize = this.getFixedFontSize('title');
    logoText.textContent = 'WISSEN';
    logo.append(icon, logoText);

    const article = document.createElement('article');
    article.className = 'knowledge-detail mx-auto w-full rounded-xl bg-white/95 px-5 pb-6 pt-5 shadow-lg';
    article.style.backgroundImage = `url("${CARD_BACKGROUND_SRC}")`;
    article.style.backgroundSize = '100% 100%';

    const title = document.createElement('h1');
    title.className = 'm-0 text-center text-3xl font-bold leading-tight text-blue-950';
    title.textContent = item.headline ?? '';
    title.style.fontSize = this.getScaledFontSize('detailHeading');

    const preview = document.createElement('p');
    preview.className = 'knowledge-detail__preview mt-4 text-2xl leading-relaxed text-blue-950';
    preview.textContent = item.preview ?? '';
    preview.style.fontSize = this.getScaledFontSize('heading');

    const body = document.createElement('div');
    body.className = 'knowledge-detail__body mt-5 text-2xl leading-relaxed text-blue-950';
    body.style.fontSize = this.getScaledFontSize('heading');
    body.append(...unityRichTextToNodes(item.description));

    article.append(title, preview, body);
    screen.append(logo, article);
    return screen;
  }

  /**
   * Reads the font-size scale configured through SettingsService.
   *
   * @returns {number} Configured application font-size scale.
   */
  getScaledFontSize(role) {
    const baseRem = FONT_SIZE_REM_BY_ROLE[role] ?? FONT_SIZE_REM_BY_ROLE.body;
    const scale = this.settingsService.getSettings().fontSize;
    const scaledSize = Math.round(baseRem * scale * 1000) / 1000;

    return `${scaledSize}rem`;
  }

  /**
   * Returns an original Kite size that is excluded from settings scaling.
   *
   * Unity marks overview labels such as WISSEN, search, subheadline, and intro
   * as NoResize, while category and knowledge-entry text remains scalable.
   *
   * @param {string} role Font-size role to resolve.
   * @returns {string} Fixed role size in rem.
   */
  getFixedFontSize(role) {
    const baseRem = FONT_SIZE_REM_BY_ROLE[role] ?? FONT_SIZE_REM_BY_ROLE.body;
    return `${baseRem}rem`;
  }

  /**
   * Returns a preview line limit appropriate for the configured font scale.
   *
   * @returns {number} Maximum number of visible preview lines.
   */
  getBiasPreviewLineClamp() {
    const scale = this.settingsService.getSettings().fontSize;

    if (scale >= 1.1) return 2;
    return 4;
  }

  /**
   * Attaches vertical drag scrolling to the inner content viewport.
   *
   * @param {HTMLElement} scrollContainer Scrollable viewport element.
   * @returns {void}
   */
  setupDrag(scrollContainer) {
    if (!scrollContainer || typeof window === 'undefined') return;
    if (typeof window.addEventListener !== 'function') return;
    if (typeof window.removeEventListener !== 'function') return;

    this.scrollContainer = scrollContainer;

    /**
     * Calculates vertical drag bounds for the knowledge viewport.
     *
     * @returns {{min: number, max: number}} Drag bounds.
     */
    const calculateBounds = () => {
      const scrollHeight = scrollContainer.scrollHeight ?? 0;
      const clientHeight = scrollContainer.clientHeight ?? 0;
      const maxScroll = Math.max(0, scrollHeight - clientHeight);
      const overscrollAmount = clientHeight * 0.5;

      return {
        min: -overscrollAmount,
        max: maxScroll + overscrollAmount
      };
    };

    this.dragController = new VerticalSnapDragController(scrollContainer, {
      getBounds: calculateBounds
    });
    this.dragController.attach();
  }

  /**
   * Stores the active viewport offset before a render replaces it.
   *
   * @returns {void}
   */
  rememberScrollPosition() {
    const viewport = this.querySelector('.knowledge-scroll') ?? this.scrollContainer;
    if (!viewport) return;

    const view = this.querySelector('.knowledge-screen--detail') ? 'detail' : 'overview';
    this.scrollPositions[view] = viewport.scrollTop ?? 0;
  }

  /**
   * Restores the offset belonging to the newly rendered view.
   *
   * @param {HTMLElement} scrollContainer Newly rendered scroll viewport.
   * @returns {void}
   */
  restoreScrollPosition(scrollContainer) {
    const view = this.currentDetail ? 'detail' : 'overview';
    const position = this.scrollPositions[view] ?? 0;
    /**
     * Applies the remembered scroll offset to the current viewport.
     *
     * @returns {void}
     */
    const restore = () => {
      scrollContainer.scrollTop = position;
    };

    restore();

    if (typeof requestAnimationFrame === 'function') {
      this.scrollRestoreFrame = requestAnimationFrame(() => {
        this.scrollRestoreFrame = null;
        restore();
      });
    }
  }

  /**
   * Cancels a pending post-layout scroll restoration.
   *
   * @returns {void}
   */
  cancelScrollRestore() {
    if (this.scrollRestoreFrame === null) return;
    if (typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.scrollRestoreFrame);
    }

    this.scrollRestoreFrame = null;
  }

  /**
   * Detaches the active drag controller and clears its references.
   *
   * @returns {void}
   */
  teardownDrag() {
    this.dragController?.detach?.();

    this.dragController = null;
    this.scrollContainer = null;
  }

  /**
   * Creates the browser-specific style that hides the viewport scrollbar.
   *
   * @returns {HTMLStyleElement} Scrollbar style element.
   */
  createScrollbarStyle() {
    const style = document.createElement('style');
    style.textContent = `
      knowledge-screen,
      knowledge-screen * {
        cursor: default !important;
      }

      .knowledge-scroll::-webkit-scrollbar {
        display: none;
      }
    `;
    return style;
  }

  /**
   * Expands or collapses a category and updates its rendered content in place.
   *
   * @param {string} category Category name to toggle.
   * @param {HTMLElement} [section] Rendered category section to update.
   * @returns {void}
   */
  toggleCategory(category, section) {
    const viewport = section?.closest?.('.knowledge-scroll') ?? this.querySelector('.knowledge-scroll');
    const scrollPosition = viewport?.scrollTop ?? 0;

    if (this.openCategories.has(category)) {
      this.openCategories.delete(category);
    } else {
      this.openCategories.add(category);
    }

    if (!section) {
      this.render();
      return;
    }

    const isOpen = this.openCategories.has(category);
    const button = section.querySelector('.knowledge-category__button');
    const arrow = button?.children[1];
    const items = section.querySelector('.knowledge-category__items');

    if (isOpen) {
      section.classList.add('is-open');
    } else {
      section.classList.remove('is-open');
    }
    button?.setAttribute('aria-expanded', String(isOpen));
    if (arrow) arrow.style.transform = isOpen ? 'rotate(-90deg)' : '';

    if (items) {
      const categoryItems = isOpen
        ? this.items.filter((item) => item.category === category)
        : [];

      items.replaceChildren(...categoryItems.map((item) => this.createBiasButton(item)));
    }

    if (viewport) {
      this.pinScrollPosition(viewport, scrollPosition);
    }
  }

  /**
   * Keeps a mounted viewport at one offset while its content changes layout.
   *
   * @param {HTMLElement} viewport Scroll viewport to pin.
   * @param {number} position Scroll offset to preserve.
   * @returns {void}
   */
  pinScrollPosition(viewport, position) {
    this.cancelScrollRestore();
    viewport.scrollTop = position;

    if (typeof requestAnimationFrame === 'function') {
      this.scrollRestoreFrame = requestAnimationFrame(() => {
        this.scrollRestoreFrame = null;
        viewport.scrollTop = position;
      });
    }
  }

  /**
   * Updates the active search term after user input.
   *
   * @param {Event} event Input event emitted by the search field.
   * @returns {void}
   */
  handleSearchInput(event) {
    this.searchTerm = event.target.value;
    this.updateSearchView();
  }

  /**
   * Updates search controls and results without replacing the focused input.
   *
   * @returns {void}
   */
  updateSearchView() {
    const search = this.querySelector('.knowledge-search');
    const clearButton = this.querySelector('.knowledge-search__clear');
    const searchIcon = this.querySelector('.knowledge-search__icon');
    const list = this.querySelector('.knowledge-list');
    const isSearching = Boolean(this.searchTerm);

    if (isSearching) {
      search?.classList.add('is-searching');
      clearButton?.classList.add('is-visible');
      clearButton?.classList.add('flex');
      clearButton?.classList.remove('hidden');
      searchIcon?.classList.add('hidden');
      searchIcon?.classList.remove('flex');
    } else {
      search?.classList.remove('is-searching');
      clearButton?.classList.remove('is-visible');
      clearButton?.classList.remove('flex');
      clearButton?.classList.add('hidden');
      searchIcon?.classList.remove('hidden');
      searchIcon?.classList.add('flex');
    }

    if (list) {
      list.replaceChildren(...(isSearching ? this.createSearchResults() : this.createCategories()));
    }
  }

  /**
   * Attaches the search input listener to the current rendered field.
   *
   * @returns {void}
   */
  attachSearchListener() {
    const input = this.querySelector('.knowledge-search__input');
    if (input) input.addEventListener('input', this.handleSearchInput);
  }

  /**
   * Removes the search input listener from the current rendered field.
   *
   * @returns {void}
   */
  detachSearchListener() {
    const input = this.querySelector('.knowledge-search__input');
    if (input) input.removeEventListener('input', this.handleSearchInput);
  }

  /**
   * Filters entries by the current term using headline and preview text.
   *
   * @returns {object[]} Matching normalized knowledge entries.
   */
  getSearchMatches() {
    const term = this.searchTerm.trim().toLowerCase();
    if (!term) return [];

    return this.items.filter((item) => {
      const headline = item.headline?.toLowerCase() ?? '';
      const preview = item.preview?.toLowerCase() ?? '';
      return headline.includes(term) || preview.includes(term);
    });
  }

  /**
   * Returns unique categories in the preferred Unity application order.
   *
   * @returns {string[]} Ordered category names.
   */
  getCategories() {
    const categories = [...new Set(this.items.map((item) => item.category).filter(Boolean))];

    return [
      ...CATEGORY_ORDER.filter((category) => categories.includes(category)),
      ...categories.filter((category) => !CATEGORY_ORDER.includes(category))
    ];
  }
}

/**
 * Converts supported Unity TextMeshPro rich-text markup into safe DOM nodes.
 *
 * Supported markup includes paragraphs, line breaks, bold text, and links.
 *
 * @param {string} value Unity rich-text content.
 * @returns {HTMLElement[]} Paragraph elements containing converted content.
 */
export function unityRichTextToNodes(value = '') {
  const nodes = [];
  const paragraphs = String(value)
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  for (const paragraphText of paragraphs) {
    const paragraph = document.createElement('p');
    paragraph.className = 'mb-4 last:mb-0';
    appendRichInlineNodes(paragraph, paragraphText);
    nodes.push(paragraph);
  }

  return nodes;
}

/**
 * Appends supported inline Unity rich-text tokens to a parent element.
 *
 * @param {HTMLElement} parent Element receiving converted inline nodes.
 * @param {string} value Inline Unity rich-text content.
 * @returns {void}
 */
function appendRichInlineNodes(parent, value) {
  const pattern = /<color=LINK_COLOR><link="([^"]+)">([\s\S]*?)<\/link><\/color>|<b>([\s\S]*?)<\/b>|\n/g;
  let lastIndex = 0;
  let match;

  while ((match = pattern.exec(value)) !== null) {
    appendText(parent, value.slice(lastIndex, match.index));

    if (match[1]) {
      const link = document.createElement('a');
      link.className = 'font-bold text-orange-500 underline underline-offset-2';
      link.href = match[1];
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = match[2] ?? '';
      parent.append(link);
    } else if (match[3]) {
      const strong = document.createElement('strong');
      strong.className = 'font-bold';
      strong.textContent = match[3];
      parent.append(strong);
    } else {
      parent.append(document.createElement('br'));
    }

    lastIndex = pattern.lastIndex;
  }

  appendText(parent, value.slice(lastIndex));
}

/**
 * Appends plain text as a safe span element.
 *
 * @param {HTMLElement} parent Element receiving the text span.
 * @param {string} value Text to append.
 * @returns {void}
 */
function appendText(parent, value) {
  if (!value) return;

  const text = document.createElement('span');
  text.textContent = value;
  parent.append(text);
}

/**
 * Applies a multi-line ellipsis to text that exceeds its visible line limit.
 *
 * @param {HTMLElement} element Text element to clamp.
 * @param {number} lines Maximum number of visible lines.
 * @returns {void}
 */
function applyLineClamp(element, lines) {
  element.style.display = '-webkit-box';
  element.style.overflow = 'hidden';
  element.style.textOverflow = 'ellipsis';
  element.style.webkitBoxOrient = 'vertical';
  element.style.webkitLineClamp = String(lines);
}

/**
 * Positions one bar of the custom clear-search icon around its center.
 *
 * @param {HTMLElement} bar Bar element to position.
 * @param {string} rotation CSS rotation value, such as "45deg".
 * @returns {void}
 */
function positionClearBar(bar, rotation) {
  bar.style.position = 'absolute';
  bar.style.left = '50%';
  bar.style.top = '50%';
  bar.style.transform = `translate(-50%, -50%) rotate(${rotation})`;
}

/**
 * Keeps a button darkened while the pointer is held down.
 *
 * @param {HTMLElement} button Button receiving pressed-state feedback.
 * @returns {void}
 */
function attachPressedFeedback(button) {
  /**
   * Applies the pressed visual state.
   *
   * @returns {void}
   */
  const showPressedState = () => {
    button.style.filter = 'brightness(0.85)';
  };

  /**
   * Clears the pressed visual state.
   *
   * @returns {void}
   */
  const clearPressedState = () => {
    button.style.filter = '';
  };

  button.addEventListener('pointerdown', showPressedState);
  button.addEventListener('pointerup', clearPressedState);
  button.addEventListener('pointercancel', clearPressedState);
  button.addEventListener('pointerleave', clearPressedState);
}

/**
 * Registers the knowledge-screen custom element once.
 */
export function defineKnowledgeScreen() {
  if (!customElements.get('knowledge-screen')) {
    customElements.define('knowledge-screen', KnowledgeScreen);
  }
}
