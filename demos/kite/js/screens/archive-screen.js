import '../components/import-access.js';
import StorageService from '../services/storage-service.js'; 
import { NovelService } from '../services/novel-service.js';
import { ResultService } from '../services/result-service.js';
import { SettingsService } from '../services/settings-service.js';
import { VerticalSnapDragController } from '../utils/vertical-snap-drag-controller.js';

/**
 * Stored completed playthrough entry as returned by ResultService.
 *
 * @typedef {object} ArchiveResult
 * @property {string} [id] Stable session/result identifier.
 * @property {string|number} [novelId] ID of the played novel.
 * @property {string} [novelTitle] Display title of the played novel.
 * @property {string} [title] Fallback display title for legacy result data.
 * @property {string|number|Date} [completedAt] Completion timestamp.
 * @property {Array<object>} [history] Saved dialog and choice history.
 * @property {string} [color] Optional stored novel accent color.
 * @property {string} [novelColor] Optional stored novel accent color alias.
 */

/**
 * Archive entry view model passed from the screen into <archive-item>.
 *
 * @typedef {object} ArchiveEntry
 * @property {string} title Novel title shown in the archive row.
 * @property {string} color Accent color used by the archive item.
 * @property {ArchiveResult[]} results Finished games for this novel.
 */

/** @type {string} Archive hero icon shown above the screen title. */
const ARCHIVE_ICON_SRC = './Assets/_Images/IconsAndLogos/Icon_GameArchive.png';

/** @type {string} Bright app background used by archive-like content screens. */
const SCREEN_BACKGROUND_SRC = './Assets/_Images/SceneBase/Background_Bright.png';

/** @type {string} Novel id for the introductory "Mehr zu KITE" flow hidden from the archive. */
const INTRO_NOVEL_ID = '13';

/** @type {string} Novel title for the introductory "Mehr zu KITE" flow hidden from the archive. */
const INTRO_NOVEL_TITLE = 'Mehr zu KITE';

/** @type {Readonly<Record<string, number>>} Baseline rem sizes before settings scaling. */
const FONT_SIZE_REM_BY_ROLE = Object.freeze({
  title: 1.58,
  intro: 1.26,
  empty: 1.4
});

/**
 * Archive screen for completed visual novel sessions.
 *
 * The screen reads finished games from ResultService, groups them by novel,
 * and passes each novel with its completed games into one archive-item component.
 */
export class ArchiveScreen extends HTMLElement {
  /**
   * Creates the archive screen and prepares service/controller references.
   */
  constructor() {
    super();

    /** @type {object|null} Router injected by the application shell. */
    this.router = null;

    /** @type {Record<string, string>} Normalized route params injected by the router. */
    this.routeParams = {};

    /** @type {NovelService} Service for loading novel metadata such as accent colors. */
    this.novelService = new NovelService();

    /** @type {ResultService} Service that owns completed-game persistence. */
    this.resultService = new ResultService();

    /** @type {SettingsService} Service for reading user display settings. */
    this.settingsService = new SettingsService();

    /** @type {VerticalSnapDragController|null} Active drag-scroll controller. */
    this.dragController = null;

    /** @type {HTMLElement|null} Current scrollable archive viewport. */
    this.scrollContainer = null;

    /** @type {Map<string, string>} Novel id to accent color lookup. */
    this.novelColors = new Map();
  }

  /**
   * Renders the archive and starts best-effort novel metadata loading.
   *
   * @returns {void}
   */
  connectedCallback() {
    const raw = localStorage.getItem('kite_play_incremented');
    if (raw) {
      const data = JSON.parse(raw);
      // Only use the flag if it hasn't expired
      if (data.expiry > Date.now()) {
        this._justPlayedNovelId = data.novelId;
      } else {
        localStorage.removeItem('kite_play_incremented');
      }
    }
    
    this.render();
    this.loadNovelColors();
  }

  /**
   * Tears down drag behavior when the screen leaves the document.
   *
   * @returns {void}
   */
  disconnectedCallback() {
    this.teardownDrag();
  }

  /**
   * Builds the full screen with shared app bars and scrollable archive content.
   *
   * @returns {void}
   */
  render() {
    this.teardownDrag();
    this.replaceChildren();

    const layout = document.createElement('div');
    layout.className = 'archive-layout flex h-full flex-col overflow-hidden';

    const topBar = this.createTopBar();
    const content = document.createElement('main');
    content.className = 'archive-content min-h-0 flex-1 overflow-hidden';
    content.style.color = '#183a68';
    content.style.backgroundImage = `url("${SCREEN_BACKGROUND_SRC}")`;
    content.style.backgroundPosition = 'center';
    content.style.backgroundRepeat = 'no-repeat';
    content.style.backgroundSize = 'cover';

    const viewport = document.createElement('div');
    viewport.className = 'archive-scroll h-full overflow-x-hidden overflow-y-auto';
    viewport.style.scrollbarWidth = 'none';
    viewport.style.msOverflowStyle = 'none';
    viewport.style.webkitOverflowScrolling = 'touch';
    viewport.style.overscrollBehavior = 'none';
    viewport.style.overflowAnchor = 'none';
    viewport.style.touchAction = 'none';

    viewport.append(this.createArchiveSection());
    content.append(viewport);

    const bottomNav = this.createBottomNav();
    layout.append(topBar, content, bottomNav);

    this.append(this.createScrollbarStyle(), layout);
    this.setupDrag(viewport);
  }

  /**
   * Creates the shared top bar and routes its emitted events.
   *
   * @returns {HTMLElement}
   */
  createTopBar() {
    const bar = document.createElement('top-bar');
    bar.mode = 'back';

    bar.addEventListener('back-requested', () => {
      if (typeof this.router?.back === 'function') {
        this.router.back('/library');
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
   * Creates the shared bottom navigation and maps item ids to app routes.
   *
   * @returns {HTMLElement}
   */
  createBottomNav() {
    const nav = document.createElement('bottom-nav');
    nav.active = 'archive';

    nav.addEventListener('navigation-requested', (event) => {
      const routeMap = {
        library: '/library',
        archive: '/archive',
        bookmarks: '/bookmarks',
        links: '/links',
        knowledge: '/knowledge'
      };

      const route = routeMap[event.detail?.id];
      if (route) {
        this.router?.navigate(route);
      }
    });

    return nav;
  }

  /**
   * Creates the archive header and result list.
   *
   * @returns {HTMLElement}
   */
  createArchiveSection() {
    const section = document.createElement('section');
    section.className = 'archive-screen min-h-full select-none';

    const inner = document.createElement('div');
    inner.className = 'archive-screen__inner mx-auto w-full max-w-4xl px-5 pb-12 pt-14';

    inner.append(
      this.createHero(),
      this.createIntro(),
      this.createArchiveList()
    );

    section.append(inner);
    return section;
  }

  /**
   * Creates the archive icon and title.
   *
   * @returns {HTMLElement}
   */
  createHero() {
    const hero = document.createElement('header');
    hero.className = 'archive-hero mx-auto mb-9 grid w-full place-items-center gap-1 text-center';

    const icon = document.createElement('img');
    icon.className = 'archive-hero__icon mx-auto h-40 w-40 object-contain';
    icon.src = ARCHIVE_ICON_SRC;
    icon.alt = '';
    icon.draggable = false;

    const title = document.createElement('h1');
    title.className = 'm-0 text-4xl font-bold leading-tight tracking-normal';
    title.style.fontSize = this.getFixedFontSize('title');
    title.textContent = 'SPIEL-ARCHIV';

    hero.append(icon, title);
    return hero;
  }

  /**
   * Creates the archive explanation text.
   *
   * @returns {HTMLParagraphElement}
   */
  createIntro() {
    const intro = document.createElement('p');
    intro.className = 'archive-intro mb-8 px-2 text-left text-3xl';
    intro.style.fontSize = this.getFixedFontSize('intro');
    intro.style.lineHeight = '1.35';
    intro.textContent = 'Hier findest du deine gespielten Dialoge und Analysen in chronologischer Reihenfolge zum Nachlesen. Du kannst sie in die Zwischenablage kopieren, um sie auch an anderer Stelle zu verwenden.';

    return intro;
  }

  /**
   * Creates the novel-grouped archive item list or an empty state.
   *
   * @returns {HTMLElement}
   */
  createArchiveList() {
    const list = document.createElement('div');
    list.className = 'archive-list grid gap-1.5 px-3';
    list.setAttribute('data-role', 'archive-list');

    const entries = this.getArchiveEntriesForDisplay();

    if (!entries.length) {
      list.append(this.createEmptyState());
      return list;
    }

    entries.forEach((entry) => {
      const archiveItem = document.createElement('archive-item');
      archiveItem.justPlayed = entry.justPlayed;
      archiveItem.title = entry.title;
      archiveItem.results = entry.results;
      archiveItem.color = entry.color;
      archiveItem.fontScale = this.getArchiveFontScale();
      list.append(archiveItem);
    });

    return list;
  }

  /**
   * Creates the message shown when no finished games exist.
   *
   * @returns {HTMLElement}
   */
  createEmptyState() {
    const empty = document.createElement('p');
    empty.className = 'archive-empty mx-auto my-8 px-3 text-center text-3xl';
    empty.setAttribute('data-role', 'archive-empty');
    empty.style.fontSize = this.getFixedFontSize('empty');
    empty.style.lineHeight = '1.45';
    empty.style.maxWidth = '50rem';
    empty.textContent = 'Spiele eine Novel, um hier deinen ersten Eintrag zu sehen.';

    return empty;
  }

  /**
   * Loads completed playthroughs from ResultService for archive display.
   *
   * Groups results by novelId so a single novel row contains multiple
   * playthrough sessions inside its dropdown menu.
   *
   * @returns {ArchiveEntry[]}
   */
  getArchiveEntriesForDisplay() {
    const results = this.loadStoredResults()
      .filter((result) => !this.shouldHideArchiveResult(result))
      .sort((left, right) => this.toTimestamp(right?.completedAt) - this.toTimestamp(left?.completedAt));

    // FIX: Group results by novelId to prevent duplicate top-level rows
    const groupedMap = new Map();

    results.forEach(result => {
      const novelId = String(result.novelId);
      if (!groupedMap.has(novelId)) {
        groupedMap.set(novelId, {
          title: this.getNovelTitle(result),
          color: this.resolveNovelColor(result),
          results: [], // Will hold multiple sessions
          justPlayed: novelId === String(this._justPlayedNovelId)
        });
      }
      groupedMap.get(novelId).results.push(result);
    });

    return Array.from(groupedMap.values());
  }

  /**
   * Determines whether a result should be hidden from the archive.
   *
   * @param {ArchiveResult} result Stored result entry.
   * @returns {boolean}
   */
  shouldHideArchiveResult(result) {
    const novelId = String(result?.novelId ?? '').trim();
    const novelTitle = String(result?.novelTitle ?? result?.title ?? '').trim();

    return novelId === INTRO_NOVEL_ID || novelTitle === INTRO_NOVEL_TITLE;
  }

  /**
   * Reads archive results through the service boundary.
   *
   * @returns {ArchiveResult[]}
   */
  loadStoredResults() {
    try {
      const results = this.resultService?.getAllResults?.();

      return Array.isArray(results) ? results.filter(Boolean) : [];
    } catch {
      return [];
    }
  }

  /**
   * Loads novel metadata so archive entries can reuse novel colors.
   *
   * @returns {Promise<void>}
   */
  async loadNovelColors() {
    try {
      const result = await this.novelService.loadNovels();

      if (!result?.ok) {
        return;
      }

      this.novelColors = new Map(
        (result.novels ?? []).map((novel) => [String(novel.id), novel.color || ''])
      );
      this.render();
    } catch {
      // Archive results remain usable without metadata colors.
    }
  }

  /**
   * Resolves the visible title for one archive result.
   *
   * @param {ArchiveResult} result Stored result entry.
   * @returns {string}
   */
  getNovelTitle(result) {
    const title = String(result?.novelTitle ?? result?.title ?? '').trim();

    return title || 'Unbenannte Novel';
  }

  /**
   * Resolves the display color for one archive result.
   *
   * @param {ArchiveResult} result Stored result entry.
   * @returns {string}
   */
  resolveNovelColor(result) {
    const explicitColor = String(result?.color ?? result?.novelColor ?? '').trim();

    if (explicitColor) {
      return explicitColor;
    }

    return this.novelColors.get(String(result?.novelId ?? '')) || '#0b1a2e';
  }

  /**
   * Converts a timestamp-like value into epoch milliseconds.
   *
   * @param {string|number|Date} value Input timestamp.
   * @returns {number}
   */
  toTimestamp(value) {
    if (typeof value === 'number') {
      return value;
    }

    if (value instanceof Date) {
      return value.getTime();
    }

    const parsed = Date.parse(String(value ?? ''));

    return Number.isNaN(parsed) ? NaN : parsed;
  }

  /**
   * Applies the user font-size setting to one scalable archive role.
   *
   * @param {string} role Font role key.
   * @returns {string}
   */
  getScaledFontSize(role) {
    const baseRem = FONT_SIZE_REM_BY_ROLE[role] ?? FONT_SIZE_REM_BY_ROLE.empty;
    const scale = this.getArchiveFontScale();
    const scaledSize = Math.round(baseRem * scale * 1000) / 1000;

    return `${scaledSize}rem`;
  }

  /**
   * Returns one unscaled archive font size.
   *
   * @param {string} role Font role key.
   * @returns {string}
   */
  getFixedFontSize(role) {
    const baseRem = FONT_SIZE_REM_BY_ROLE[role] ?? FONT_SIZE_REM_BY_ROLE.intro;

    return `${baseRem}rem`;
  }

  /**
   * Returns the font scale passed into nested archive-item components.
   *
   * @returns {number}
   */
  getArchiveFontScale() {
    return this.settingsService.getSettings().fontSize;
  }

  /**
   * Attaches drag-based scrolling to the archive viewport.
   *
   * @param {HTMLElement} scrollContainer Scrollable viewport element.
   * @returns {void}
   */
  setupDrag(scrollContainer) {
    if (!scrollContainer || typeof window === 'undefined') {
      return;
    }

    if (typeof window.addEventListener !== 'function' || typeof window.removeEventListener !== 'function') {
      return;
    }

    this.scrollContainer = scrollContainer;

    /**
     * Calculates vertical drag bounds for the archive viewport.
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
   * Detaches the active drag controller and clears viewport references.
   *
   * @returns {void}
   */
  teardownDrag() {
    this.dragController?.detach?.();
    this.dragController = null;
    this.scrollContainer = null;
  }

  /**
   * Creates browser-specific CSS for the archive viewport.
   *
   * @returns {HTMLStyleElement}
   */
  createScrollbarStyle() {
    const style = document.createElement('style');
    style.textContent = `
      archive-screen,
      archive-screen * {
        cursor: default !important;
      }

      .archive-scroll::-webkit-scrollbar {
        display: none;
      }
    `;

    return style;
  }
}

/**
 * Registers the archive-screen custom element once.
 */
export function defineArchiveScreen() {
  if (!customElements.get('archive-screen')) {
    customElements.define('archive-screen', ArchiveScreen);
  }
}
