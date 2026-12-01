import '../components/import-access.js';
import { NovelService } from '../services/novel-service.js';
import { BookmarkService } from '../services/bookmark-service.js';
import { VerticalSnapDragController } from '../utils/vertical-snap-drag-controller.js';

const INTRO_NOVEL_ID = '13';
const BOOKMARK_CARD_WIDTH_REM = 10.5;
const BOOKMARK_GRID_X_OFFSET_REM = 8.65;
const BOOKMARK_GRID_Y_STEP_REM = 4.9;

/**
 * Screen component that displays all bookmarked novels
 * in a honeycomb-style favorites layout.
 */
export class BookmarkScreen extends HTMLElement {
  /**
   * Creates the bookmark screen and initializes services,
   * router references, and bound event handlers.
   */
  constructor() {
    super();

    this.router = null;
    this.novelService = null;
    this.bookmarkService = null;
    this.dragController = null;

    this.handlePlayRequested = this.handlePlayRequested.bind(this);
    this.handleBookmarkToggle = this.handleBookmarkToggle.bind(this);
  }

  /**
   * Loads novels, registers event listeners,
   * and renders the screen when attached to the DOM.
   *
   * @returns {Promise<void>}
   */
  async connectedCallback() {
    this.ensureServices();

    this.addEventListener('play-requested', this.handlePlayRequested);
    await this.novelService.loadNovels();

    this.render();

    requestAnimationFrame(() => {
      this.setupDrag();
    });
  }

  /**
   * Creates the top bar for the bookmark screen.
   *
   * @returns {HTMLElement} Configured top bar.
   */
  createTopBar() {
    const bar = document.createElement('top-bar');

    bar.mode = 'back';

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
   * Creates the bottom navigation for the bookmark screen.
   *
   * @returns {HTMLElement} Configured bottom navigation.
   */
  createBottomNav() {
    const nav = document.createElement('bottom-nav');

    nav.active = 'bookmarks';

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
   * Enables vertical drag scrolling for the bookmark list.
   *
   * @returns {void}
   */
  setupDrag() {
    const scrollContainer = this.querySelector('section > div');
    if (!scrollContainer) return;

    /**
     * Calculates the draggable scroll bounds for the bookmark viewport.
     *
     * @returns {{min: number, max: number}} Drag bounds.
     */
    const calculateBounds = () => {
      const scrollHeight = scrollContainer.scrollHeight;
      const clientHeight = scrollContainer.clientHeight;
      const maxScroll = Math.max(0, scrollHeight - clientHeight);

      const overscrollAmount = clientHeight * 0.5;

      return {
        min: -overscrollAmount,
        max: maxScroll + overscrollAmount
      };
    };

    this.dragController = new VerticalSnapDragController(scrollContainer, {
      getBounds: calculateBounds,
      onScroll: () => {
        // optional hook
      }
    });

    this.dragController.attach();

    scrollContainer.style.overscrollBehavior = 'none';
    document.body.style.overscrollBehavior = 'none';
    scrollContainer.style.webkitOverflowScrolling = 'touch';
  }

  /**
   * Lazily creates service instances when they
   * have not yet been initialized.
   *
   * @returns {void}
   */
  ensureServices() {
    if (!this.novelService) this.novelService = new NovelService();
    if (!this.bookmarkService) this.bookmarkService = new BookmarkService();
  }

  /**
   * Removes all registered event listeners when
   * the component is detached from the DOM.
   *
   * @returns {void}
   */
  disconnectedCallback() {
    this.removeEventListener('play-requested', this.handlePlayRequested);
    this.removeEventListener('bookmark-toggled', this.handleBookmarkToggle);


    this.dragController?.detach?.();
    this.dragController = null;
  }

  /**
   * Returns all bookmarked novels except the intro novel,
   * while marking them as bookmarked for rendering.
   *
   * @returns {Array<object>} Filtered bookmarked novels.
   */
  getBookmarkedNovels() {
    const novels = this.novelService?.getAvailableNovels?.() ?? [];

    return (
      this.bookmarkService
        ?.getBookmarkedNovels(novels)
        ?.filter(novel => String(novel?.id) !== INTRO_NOVEL_ID)
        ?.map(novel => ({ ...novel, bookmarked: true })) ?? []
    );
  }

  /**
   * Navigates to the play screen for the selected novel.
   *
   * @param {CustomEvent} event Play request event.
   * @returns {void}
   */
  handlePlayRequested(event) {
    const novelId = event.detail?.novelId;
    if (!novelId) return;
    this.router?.navigate(`/play/${novelId}`);
  }

  /**
   * Removes a bookmarked novel and re-renders the screen.
   *
   * @param {CustomEvent} event Bookmark toggle event.
   * @returns {void}
   */
  handleBookmarkToggle(event) {
    const novelId = event.detail?.novelId;
    if (!novelId) return;
    this.bookmarkService?.removeBookmark(novelId);
    this.render();
  }

  /**
   * Ensures the honeycomb layout exactly like the reference.
   * If a novel already has x/y we keep it. Otherwise we assign a fixed honeycomb.
   *
   * x/y are in rem because your transform logic uses `${offset}rem`.
   *
   * @param {Array<object>} novels Novels to position.
   * @returns {Array<object>} Novels with guaranteed layout coordinates.
   */
  applyHoneycombLayout(novels) {
    const POS = [
      { x: -BOOKMARK_GRID_X_OFFSET_REM, y: 0.0 },    // top-left
      { x: BOOKMARK_GRID_X_OFFSET_REM, y: 0.0 },    // top-right

      { x: 0, y: BOOKMARK_GRID_Y_STEP_REM },         // center

      { x: -BOOKMARK_GRID_X_OFFSET_REM, y: BOOKMARK_GRID_Y_STEP_REM * 2 },     // middle-left
      { x: BOOKMARK_GRID_X_OFFSET_REM, y: BOOKMARK_GRID_Y_STEP_REM * 2 },     // middle-right

      { x: 0.0, y: BOOKMARK_GRID_Y_STEP_REM * 3 },      // bottom-center

      { x: -BOOKMARK_GRID_X_OFFSET_REM, y: BOOKMARK_GRID_Y_STEP_REM * 4 },     // bottom-left
    ];

    return novels.map((n, i) => {
      if (typeof n?.x === 'number' && typeof n?.y === 'number') {
        return n;
      }
      return { ...n, ...POS[i] };
    });
  }

  /**
   * Rebuilds the full bookmark screen UI including
   * the hero icon, title, honeycomb grid, and cards.
   *
   * @returns {void}
   */
  render() {
    this.replaceChildren();

    const bookmarksRaw = this.getBookmarkedNovels();
    const bookmarks = this.applyHoneycombLayout(bookmarksRaw);

    // --- OUTER SCREEN: gradient like screenshot
    const screen = document.createElement('section');
    screen.className = [
      'relative w-full h-full overflow-hidden',
      'text-[#28456d]'
    ].join(' ');

    // Use a soft gradient instead of the hard background image to match the picture
    screen.style.background =
      'linear-gradient(180deg, #dbe9fb 0%, #e9f1f1 55%, #edf2e8 100%)';

    const scrollbarStyle = document.createElement('style');
    scrollbarStyle.textContent = `
      .bookmark-scroll::-webkit-scrollbar {
        display: none;
      }
    `;

    // --- INNER LAYOUT: everything centered, similar spacing as screenshot
    const inner = document.createElement('div');
    inner.className = [
      'bookmark-scroll',
      'relative w-full h-full',
      'flex flex-col items-center',
      'pt-[3.4rem]',
      'px-6 pb-10',
      'overflow-y-auto'
    ].join(' ');
    inner.style.scrollbarWidth = 'none';
    inner.style.msOverflowStyle = 'none';

    // ---------------- HERO ICON
    const hero = document.createElement('div');
    hero.className = [
      'w-[4.6rem] h-[4.6rem]',
      'mx-auto',
      'mb-[1.3rem]',
    ].join(' ');

    const heroImg = document.createElement('img');
    heroImg.className = 'block w-full h-full object-contain';
    heroImg.src = './Assets/_Images/IconsAndLogos/Icon_Favorites.png';
    heroImg.alt = '';
    hero.style.marginBottom = '1.4rem';
    heroImg.draggable = false;
    hero.append(heroImg);

    // ---------------- TITLE
    const title = document.createElement('h1');
    title.className = [
      'm-0',
      'text-center',
      'uppercase',
      'tracking-[0.05em]',
      'font-bold',
      'mb-[2.2rem]'
    ].join(' ');

    title.style.fontSize = '1.65rem';
    title.style.color = '#2f4f7f';
    title.style.lineHeight = '1.1';
    title.style.paddingBottom = '2.4rem';

    title.textContent = 'GEMERKTE NOVELS';

    // ---------------- GRID
    const grid = document.createElement('div');
    grid.className = [
      'relative',
      'w-full',
      'max-w-[22rem]',
      'h-[30rem]',
      'mx-auto',
    ].join(' ');

    grid.style.overflow = 'visible';

    // ---------------- EMPTY STATE
    if (!bookmarks.length) {
      const empty = document.createElement('empty-state');
      empty.className = [
        'block w-full',
        'text-center',
        'pt-6',
        'text-[1rem]',
        'font-bold',
        'text-[#28456d]/65'
      ].join(' ');
      empty.textContent = '';
      grid.append(empty);
    } else {
      // ---------------- CARDS
      bookmarks.forEach((novel) => {
        const card = document.createElement('novel-card');

        card.className = 'absolute';

        const offsetX = novel?.x ?? 0;
        const offsetY = novel?.y ?? 0;

        card.style.left = `calc(50% + ${offsetX}rem)`;
        card.style.top = `${offsetY}rem`;
        card.style.transform = 'translateX(-50%)';

        card.style.width = `${BOOKMARK_CARD_WIDTH_REM}rem`;

        card.novel = {
          ...novel,
          bookmarked: false
        };

        card.action = 'play';

        grid.append(card);
      });

      requestAnimationFrame(() => {
        const cards = grid.querySelectorAll('novel-card');

        cards.forEach((card) => {
          const button = card.querySelector('button');
          const fill = card.querySelector('[data-role="novel-card-fill"]');
          const title = card.querySelector('[data-role="novel-card-title"]');

          if (button) {
            button.style.width = `${BOOKMARK_CARD_WIDTH_REM}rem`;
            button.style.height = 'auto';
          }

          if (fill) {
            fill.style.width = '100%';
            fill.style.height = '100%';
          }

          if (title) {
            title.style.maxWidth = '88%';
            title.style.width = '88%';
          }
        });
      });
    }

    inner.append(hero, title, grid);
    screen.append(scrollbarStyle, inner);

    const topBar = this.createTopBar();
    const bottomNav = this.createBottomNav();

    const layout = document.createElement('div');

    layout.style.display = 'flex';
    layout.style.flexDirection = 'column';
    layout.style.height = '100%';
    layout.style.overflow = 'hidden';

    /* Ensure correct flex behavior */
    topBar.style.flex = '0 0 auto';
    bottomNav.style.flex = '0 0 auto';

    screen.style.flex = '1 1 auto';
    screen.style.minHeight = '0';
    screen.style.paddingTop = '3rem';

    /* Assemble layout */
    layout.appendChild(topBar);
    layout.appendChild(screen);
    layout.appendChild(bottomNav);

    this.appendChild(layout);

    requestAnimationFrame(() => {
      hero.style.width = '9.8rem';
      hero.style.height = '9.8rem';
    });
  }
}

/**
 * Registers the bookmark-screen custom element
 * if it has not already been defined.
 *
 * @returns {void}
 */
export function defineBookmarkScreen() {
  if (!customElements.get('bookmark-screen')) {
    customElements.define('bookmark-screen', BookmarkScreen);
  }
}
