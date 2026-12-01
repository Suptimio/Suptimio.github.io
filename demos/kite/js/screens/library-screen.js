import '../components/import-access.js';
import { NovelService } from '../services/novel-service.js';
import StorageService from '../services/storage-service.js';
import { BookmarkService } from '../services/bookmark-service.js';
import { HorizontalSnapDragController } from '../utils/horizontal-snap-drag-controller.js';
import { getCurrentAppScale } from '../utils/app-root-scaler.js';

const BACKGROUND_LANDSCAPE = './Assets/_Images/FoundersBubble/ScrollingBehavior/Panorama_Landschaft.png';
const BACKGROUND_FOREGROUND = './Assets/_Images/FoundersBubble/ScrollingBehavior/Panorama.png';
const FONT_URL = './Assets/Fonts/Lato/Lato-Regular.ttf';
const KITE_ROUTE = '/mehr-zu-kite';
const DETAILS_PANEL_Y_OFFSET = '3.8rem';
const DETAILS_PANEL_RESTING_HALF_HEIGHT = '89px';
const KITE_CARD_BOTTOM_OFFSET = '3.5rem';
const KITE_CARD_SCALE = '1.05';
const GRID_LAYER_TOP_PADDING_CLASS = 'pt-24';
const BACKGROUND_IMAGE_SIZE = 'auto 112%';

/**
 * LibraryScreen
 * -------------
 * Custom Element responsible for rendering the visual novel library view.
 *
 * Responsibilities:
 * - Fetching and managing novel data via NovelService
 * - Rendering grid, loading/empty/error states
 * - Handling horizontal snap-based scrolling with parallax background
 * - Managing selection state and details overlay
 * - Delegating navigation via router (if available)
 *
 * Architecture notes:
 * - Uses imperative DOM rendering (no template system)
 * - Maintains internal scroll/drag animation state
 * - Separates "kite novel" (special featured item) from grid
 *
 * Custom Element: <library-screen>
 */
export class LibraryScreen extends HTMLElement {
  /**
   * Creates the library screen state, services, and bound handlers.
   */
  constructor() {
    super();

    /** For BookmarkService */
    this.bookmarkService = new BookmarkService({
      emitter: () => this.syncBookmarkState()
    });

    /** Root DOM references */
    this.viewport = null;
    this.track = null;
    this.landscapeLayer = null;
    this.foregroundLayer = null;
    this.parallaxFrame = null;

    /**
     * Drag controller abstraction (replaces manual pointer logic)
     * @type {HorizontalSnapDragController | null}
     */
    this._dragHandlers = null;

    /** Bound methods for event listeners / RAF stability */
    this.updateParallax = this.updateParallax.bind(this);
    this.applyDragFrame = this.applyDragFrame.bind(this);
    this.initializeViewportPosition = this.initializeViewportPosition.bind(this);
    this.animateMomentum = this.animateMomentum.bind(this);
    this.animateSnapBack = this.animateSnapBack.bind(this);

    /** Animation timing tracking */
    this.lastTime = 0;
    this.lastX = 0;

    /** Scroll animation RAF handle */
    this.scrollAnimationId = null;

    /** Layout / scroll boundaries */
    this.maxScrollLeft = 0;
    this.centerScroll = 0;
    this.boundaryRadius = 0;

    /**
     * Defines how far user can drag before snap-back behavior engages
     */
    this.snapBackFactor = 1.10;

    /** Initial resting scroll position (centered library) */
    this.startOffset = 400;
    this.restingScroll = 0;

    /** Initialization guard */
    this._initialized = false;

    /** Layout stabilization frame handling */
    this.initialLayoutFrame = null;
    this.initialLayoutAttempts = 0;

    /** UI state */
    this.detailVisible = false;

    /** Burger Menu */
    this.menuOpen = false;

    /** Data layer */
    this.novelService = new NovelService();
    this._novels = [];

    /** Loading state machine */
    this.loadState = 'loading'; // loading | ready | empty | error
    this.loadError = null;
  }

  /**
   * Creates the library top bar and menu/settings/legal handlers.
   *
   * @returns {HTMLElement} Configured top bar.
   */
  createTopBar() {
    const bar = document.createElement('top-bar');

    bar.mode = 'menu';

    bar.setAttribute('data-menu-open', String(this.menuOpen));

    bar.addEventListener('menu-requested', () => {
      this.toggleMenu();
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
   * Opens or closes the burger menu overlay.
   *
   * @returns {void}
   */
  toggleMenu() {
    this.menuOpen = !this.menuOpen;

    if (this.menuOpen) {
      this.showMenuOverlay();
    } else {
      this._menuOverlay?.remove();
    }

    this.updateTopBar();
  }

  /**
   * Synchronizes the rendered top bar with the current menu state.
   *
   * @returns {void}
   */
  updateTopBar() {
    const bar = this.querySelector('top-bar');
    if (!bar) return;

    bar.setAttribute('data-menu-open', String(this.menuOpen));
  }

  /**
   * Closes the burger menu overlay.
   *
   * @returns {void}
   */
  closeMenu() {
    this.menuOpen = false;
    this._menuOverlay?.remove();
    this.updateTopBar();
  }

  /**
   * Renders the full-screen burger menu overlay.
   *
   * @returns {void}
   */
  showMenuOverlay() {
    const screen = this.querySelector('section');
    if (!screen) return;

    const menu = document.createElement('burger-menu');

    menu.novels = [...this.novels].sort((a, b) =>
      a.title.localeCompare(b.title)
    );

    Object.assign(menu.style, {
      position: 'absolute',
      inset: '0',
      zIndex: '9999'
    });

    menu.addEventListener('novel:selected', (e) => {
      const id = e.detail?.novelId;

      if (id) {
        this.router?.navigate(`/play/${encodeURIComponent(id)}`);
        this.closeMenu();
      }
    });

    menu.addEventListener('menu:close', () => {
      this.closeMenu();
    });

    screen.appendChild(menu);

    this._menuOverlay = menu;
  }

  /**
   * Creates the shared bottom navigation component.
   *
   * @returns {HTMLElement} Bottom navigation element.
   */
  createBottomNav() {
    const nav = document.createElement('bottom-nav');

    nav.active = 'library';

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
   * Sets the novel dataset and propagates it to grid if mounted.
   * @param {Array} value
   */
  set novels(value) {
    this._novels = Array.isArray(value) ? value : [];

    const grid = this.querySelector('novel-grid');
    if (grid) {
      grid.novels = this.getMappedGridNovels();
    }
  }

  /** @returns {Array} */
  get novels() {
    return this._novels ?? [];
  }

  /**
   * Special featured novel ("Mehr zu KITE")
   * Used for separate UI treatment outside grid.
   */
  get kiteNovel() {
    return this.novels.find(novel => novel?.title === 'Mehr zu KITE') ?? null;
  }

  /**
   * Returns all novels except the featured kite novel.
   */
  get gridNovels() {
    const kiteNovel = this.kiteNovel;

    return kiteNovel
      ? this.novels.filter(novel => novel !== kiteNovel)
      : this.novels;
  }

  /**
   * Lifecycle: element connected to DOM
   * Registers event listeners and triggers initial data load.
   */
  async connectedCallback() {
    this.addEventListener('novel-selected', (e) => this.handleNovelSelected(e));
    this.addEventListener('play-requested', (e) => this.handlePlayRequested(e));
    this.addEventListener('bookmark-toggled', (e) => this.handleBookmarkToggled(e));

    if (this._justPlayedNovelId) {
       // 2. THE FIX: Don't delete it instantly. Keep it alive for the exact duration of the 1200ms animation!
       setTimeout(() => {
         // Only clean it up if it hasn't already been overwritten by a new session
         if (StorageService.getSession('kite_play_incremented') === this._justPlayedNovelId) {
           StorageService.removeSession('kite_play_incremented');
         }
       }, 1200);
    }

    await this.loadNovels();
    this.initPlayAnimation();
  }

  /**
   * Loads novels from service and updates UI state machine.
   * Handles: loading / error / empty / ready.
   */
  async loadNovels() {
    this.loadState = 'loading';
    this.loadError = null;
    this.teardownDrag();
    this.render();
    this.setupDrag();

    try {
      const result = await this.novelService.loadNovels();

      const bookmarkedSet = new Set(this.bookmarkService.getBookmarks());

      this.novels = result.novels.map(novel => ({
        ...novel,
        bookmarked: bookmarkedSet.has(String(novel.id))
      }));

      if (!result.ok) {
        this.loadState = 'error';
        this.loadError = {
          message: result.message || 'Visual novels could not be loaded.',
          details: result.details || ''
        };
        this.teardownDrag();
        this.render();
        this.setupDrag();
        return;
      }

      this.loadState = this.novels.length > 0 ? 'ready' : 'empty';

      this.teardownDrag();
      this.render();
      this.setupDrag();
    } catch (error) {
      this.loadState = 'error';
      this.loadError = {
        message: 'Visual novels could not be loaded.',
        details: error?.message ?? String(error)
      };

      this.teardownDrag();
      this.render();
      this.setupDrag();
    }
  }

  /** Lifecycle cleanup */
  disconnectedCallback() {
    this.teardownDrag();
  }

  /**
   * Handles play requests from child components.
   * Navigates to player route.
   */
  handlePlayRequested(event) {
    event.stopPropagation();

    const novelId = event.detail?.novelId;
    if (novelId) {
      const route = `/play/${encodeURIComponent(novelId)}`;
      this.router?.navigate(route);
    }
  }

  /**
  * Handles bookmark toggle events from child components.
  *
  * Data flow:
  * event → BookmarkService → internal state (_novels)
  *       → novel-grid update → details panel update → DOM sync
  *
  * @param {CustomEvent} event - bookmark-toggled event from novel-card
  */
  handleBookmarkToggled(event) {
    event.stopPropagation();

    const novelId = event.detail?.novelId;
    if (!novelId) return;

    // Toggle bookmark state in centralized service
    const isBookmarked = this.bookmarkService.toggleBookmark(novelId);

    // Update local immutable dataset to reflect new bookmark state
    this._novels = this._novels.map(n =>
      n.id === novelId
        ? { ...n, bookmarked: isBookmarked }
        : n
    );

    // Propagate updated state to grid (ensures correct rendering of all cards)
    const grid = this.querySelector('novel-grid');
    if (grid) {
      grid.novels = this.getMappedGridNovels();
    }

    // If a details view is active, re-render it to reflect updated bookmark state
    if (this.selectedNovel === novelId || this.selectedNovel) {
      this.updateDetailsPanel();
    }

    // Final DOM synchronization pass (ensures card UI consistency)
    requestAnimationFrame(() => this.syncBookmarkState());

    // Notify external systems about bookmark state change
    this.dispatchEvent(
      new CustomEvent('bookmark-changed', {
        detail: { novelId, isBookmarked },
        bubbles: true,
        composed: true
      })
    );
  }

  /**
   * Synchronizes bookmark state directly on rendered novel-card elements.
   *
   * This acts as a safety net for cases where:
   * - child components do not fully react to property updates
   * - attribute/property bindings are not fully reactive
   *
   * It enforces consistency between BookmarkService state and DOM state.
   */
  syncBookmarkState() {
    const grid = this.querySelector('novel-grid');
    if (!grid) return;

    const bookmarks = new Set(this.bookmarkService.getBookmarks());

    grid.querySelectorAll('novel-card').forEach(card => {
      const id = String(card.novel?.id);
      const isBookmarked = bookmarks.has(id);

      card.bookmarked = isBookmarked;
      card.setAttribute('bookmarked', String(isBookmarked));
    });
  }
  /**
   * Maps internal novel dataset to the format expected by novel-grid component.
   */
  getMappedGridNovels() {
    return this.gridNovels.map(n => ({
      ...n,
      bookmarked: this.bookmarkService.isBookmarked(n.id),
      selected: n.id === this.selectedNovel
    }));
  }

  /**
   * Handles selection logic for a novel card.
   * - toggles selection
   * - handles special "KITE" routing
   * - updates details panel and scroll centering
   */
  handleNovelSelected(event) {
    const novelId = event.detail?.novelId;

    const alreadySelected = this.selectedNovel === novelId;
    if (alreadySelected) {
      this.clearSelection();
      return;
    }

    const selected = this.novels.find(n => n.id === novelId);

    if (selected && selected === this.kiteNovel) {
      this.handleKiteSelected(event);
      return;
    }

    this.selectedNovel = novelId;
    this.detailVisible = true;

    this.updateDetailsPanel();

    requestAnimationFrame(() => {
      this.syncCardSelection();
      this.centerToSelected();
    });
  }

  /** Clears current selection state */
  clearSelection() {
    this.selectedNovel = null;
    this.detailVisible = false;

    this.updateDetailsPanel();
    this.syncCardSelection();
  }

  /** Special routing behavior for KITE featured content */
  handleKiteSelected(event) {
    event.stopPropagation();
    this.router?.navigate(KITE_ROUTE);
  }

  /**
   * Synchronizes visual selection state on all grid cards.
   * Ensures DOM reflects internal selection model.
   */
  syncCardSelection() {
    const grid = this.querySelector('novel-grid');
    if (!grid) return;

    grid.querySelectorAll('novel-card').forEach(card => {
      card.selected = card.novel?.id === this.selectedNovel;
    });
  }

  /**
   * Updates details overlay panel based on selected novel.
   * Uses imperative DOM replacement.
   */
  updateDetailsPanel() {
    const slot = this.querySelector('.library-details-slot');
    if (!slot) return;

    slot.replaceChildren();

    const selected = this.novels.find(n => n.id === this.selectedNovel);

    if (selected) {
      const details = document.createElement('novel-card-details');
      details.classList.add('pointer-events-auto');
      details.style.pointerEvents = 'auto';
      details.novel = selected;
      slot.appendChild(details);
    }
  }

  /**
   * Centers viewport scroll on selected card using bounding rects.
   */
  centerToSelected() {
    const grid = this.querySelector('novel-grid');
    const viewport = this.viewport;
    if (!grid || !viewport) return;

    const selectedCard = [...grid.querySelectorAll('novel-card')]
      .find(c => c.novel?.id === this.selectedNovel);

    if (!selectedCard) return;

    const viewportRect = this.viewport.getBoundingClientRect();
    const cardRect = selectedCard.getBoundingClientRect();
    const appScale = this.getCoordinateScale();

    const offset = (cardRect.left - viewportRect.left) / appScale;
    const viewportWidth = viewportRect.width / appScale;
    const cardWidth = cardRect.width / appScale;
    const target =
      this.viewport.scrollLeft +
      offset -
      (viewportWidth / 2 - cardWidth / 2);

    this.animateScrollTo(Math.max(0, target));
  }

  /**
   * Smooth scroll animation using easing function (cubic in/out).
   * Cancels previous animation if active.
   */
  animateScrollTo(target) {
    if (!this.viewport) return;

    if (this.scrollAnimationId) {
      cancelAnimationFrame(this.scrollAnimationId);
      this.scrollAnimationId = null;
    }

    const start = this.viewport.scrollLeft;
    const distance = target - start;
    const duration = 700;
    const startedAt = performance.now();
    let lastFrameTime = startedAt;

    /**
     * Eases scroll progress with a cubic in/out curve.
     *
     * @param {number} value Linear progress from 0 to 1.
     * @returns {number} Eased progress.
     */
    const easeInOutCubic = (value) =>
      value < 0.5
        ? 4 * value * value * value
        : 1 - Math.pow(-2 * value + 2, 3) / 2;

    const step = (now = performance.now()) => {
      if (!this.viewport) return;

      if (now - lastFrameTime < 15) {
        now = lastFrameTime + 16;
      }
      lastFrameTime = now;

      const progress = Math.min(1, (now - startedAt) / duration);
      this.viewport.scrollLeft = start + distance * easeInOutCubic(progress);

      if (progress < 1) {
        this.scrollAnimationId = requestAnimationFrame(step);
        return;
      }

      this.viewport.scrollLeft = target;
      this.scrollAnimationId = null;
    };

    this.scrollAnimationId = requestAnimationFrame(step);
  }

  /**
   * Initializes drag controller with boundary constraints and scroll sync.
   */
  setupDrag() {
    this.dragController = new HorizontalSnapDragController(this.viewport, {
      getBounds: () => ({
        min: this.restingScroll - this.boundaryRadius,
        max: this.restingScroll + this.boundaryRadius
      }),
      onScroll: () => this.updateParallax(),
      getScale: () => this.getCoordinateScale()
    });

    this.dragController.attach();

    // Outside click closes selection
    this.onOutsideClick = (e) => {
      const clickedCard = e.composedPath?.().some(el =>
        el?.tagName === 'NOVEL-CARD'
      );

      if (!clickedCard && this.selectedNovel) {
        this.clearSelection();
      }
    };

    this.viewport.addEventListener('pointerdown', this.onOutsideClick);
  }

  /**
   * Removes drag controller, listeners, and all RAF animations.
   * Prevents memory leaks and stale references.
   */
  teardownDrag() {
    if (this._dragHandlers && this.viewport) {
      const { onPointerDown, onPointerMove, endDrag } = this._dragHandlers;
      this.viewport.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
      this._dragHandlers = null;
    }

    if (this.viewport) {
      this.viewport.removeEventListener('scroll', this.updateParallax);
    }

    if (this.parallaxFrame) cancelAnimationFrame(this.parallaxFrame);
    if (this.dragFrame) cancelAnimationFrame(this.dragFrame);
    if (this.initialLayoutFrame) cancelAnimationFrame(this.initialLayoutFrame);
    if (this.animationId) cancelAnimationFrame(this.animationId);

    this.parallaxFrame = null;
    this.dragFrame = null;
    this.initialLayoutFrame = null;
    this.animationId = null;
    this.pendingScrollLeft = null;

    if (this.dragController) {
      this.dragController.detach();
      this.dragController = null;
    }
  }

  /**
   * Renders full DOM tree (imperative rendering strategy).
   * Recreates viewport, grid, overlays, and state layers.
   */
  render() {
    const previousViewport = this.viewport;
    this.replaceChildren();

    const style = document.createElement('style');
    style.textContent = this.getStyles();

    const screen = document.createElement('section');
    screen.className = [
      'library-screen',
      'w-full',
      'h-full',
      'overflow-hidden',
      'relative'
    ].join(' ');

    Object.assign(screen.style, {
      backgroundColor: '#6d004c',
      fontFamily: 'Lato, system-ui, sans-serif',
    });

    const viewport = document.createElement('div');
    viewport.className = [
      'library-viewport',
      'relative',
      'w-full',
      'h-full',
      'overflow-x-auto',
      'overflow-y-hidden'
    ].join(' ');

    viewport.setAttribute('aria-label', 'Library background viewport');

    Object.assign(viewport.style, {
      touchAction: 'pan-x',
      userSelect: 'none',
      webkitUserSelect: 'none',
      webkitOverflowScrolling: 'touch'
    });

    const track = document.createElement('div');
    track.className = 'library-track relative h-full';
    Object.assign(track.style, { minWidth: '3000px' });

    const gridLayer = document.createElement('div');
    gridLayer.className = [
      'library-grid-layer',
      'relative',
      'z-10',
      'flex',
      'h-full',
      'box-border',
      'justify-center',
      GRID_LAYER_TOP_PADDING_CLASS
    ].join(' ');



    const stateLayer = this.createStateLayer();
    const grid = document.createElement('novel-grid');

    if (this.loadState === 'ready') {
      grid.novels = this.getMappedGridNovels();
      gridLayer.appendChild(grid);
    } else {
      gridLayer.appendChild(stateLayer);
    }

    const selected = this.novels.find(n => n.id === this.selectedNovel);

    const detailsSlot = document.createElement('div');
    detailsSlot.className = [
      'library-details-slot',
      'pointer-events-none',
      'absolute',
      'z-10',
      'grid'
    ].join(' ');

    Object.assign(detailsSlot.style, {
      alignItems: 'start',
      boxSizing: 'border-box',
      inset: '0',
      justifyItems: 'center',
      top: `calc(50% - ${DETAILS_PANEL_RESTING_HALF_HEIGHT} + ${DETAILS_PANEL_Y_OFFSET})`
    });

    if (selected) {
      const details = document.createElement('novel-card-details');
      details.classList.add('pointer-events-auto');
      details.style.pointerEvents = 'auto';
      details.novel = selected;
      detailsSlot.appendChild(details);
    }

    track.appendChild(gridLayer);
    viewport.appendChild(track);
    screen.appendChild(viewport);
    screen.appendChild(detailsSlot);

    if (this.loadState === 'ready' && this.kiteNovel) {
      screen.appendChild(this.createKiteCardLayer());
    }

    const topBar = this.createTopBar();
    const bottomNav = this.createBottomNav();

    const layout = document.createElement('div');

    layout.className = 'library-layout';

    Object.assign(layout.style, {
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      overflow: 'hidden'
    });

    /* Flex behavior */
    topBar.style.flex = '0 0 auto';
    bottomNav.style.flex = '0 0 auto';

    screen.style.flex = '1 1 auto';
    screen.style.minHeight = '0';

    /* Assemble layout */
    layout.appendChild(topBar);
    layout.appendChild(screen);
    layout.appendChild(bottomNav);

    /* Mount */
    this.appendChild(style);
    this.appendChild(layout);

    this.viewport = viewport;
    this.track = track;

    this.viewport.addEventListener('scroll', this.updateParallax);

    if (previousViewport !== this.viewport) {
      this._initialized = false;
    }

    grid.novels = this.getMappedGridNovels();
    requestAnimationFrame(() => this.syncBookmarkState());
    this.scheduleViewportInitialization();

    if (this.menuOpen) {
      this.showMenuOverlay();
    }
  }

  /**
   * Schedules initial scroll positioning after layout stabilizes.
   */
  scheduleViewportInitialization() {
    if (this.initialLayoutFrame) {
      cancelAnimationFrame(this.initialLayoutFrame);
    }

    this.initialLayoutAttempts = 0;
    this.initialLayoutFrame = requestAnimationFrame(this.initializeViewportPosition);
  }

  /**
   * Creates special "KITE" featured card overlay layer.
   */
  createKiteCardLayer() {
    const layer = document.createElement('div');
    layer.className = [
      'library-kite-card-layer',
      'pointer-events-none',
      'absolute',
      'z-20',
      'flex',
      'justify-center'
    ].join(' ');

    layer.setAttribute('data-role', 'library-kite-card-layer');

    Object.assign(layer.style, {
      left: '0',
      right: '0',
      bottom: KITE_CARD_BOTTOM_OFFSET
    });

    const card = document.createElement('novel-card');
    card.className = 'pointer-events-auto';
    card.novel = this.kiteNovel;
    card.setAttribute('data-role', 'library-kite-card');
    card.style.pointerEvents = 'auto';
    card.style.transform = `scale(${KITE_CARD_SCALE})`;
    card.style.transformOrigin = 'bottom center';

    card.addEventListener('novel-selected', (event) =>
      this.handleKiteSelected(event)
    );

    layer.appendChild(card);
    return layer;
  }

  /**
   * Computes and applies initial scroll position and parallax metrics.
   */
  initializeViewportPosition() {
    this.initialLayoutFrame = null;

    if (!this.viewport) return;

    const scrollWidth = this.viewport.scrollWidth;
    const clientWidth = this.viewport.clientWidth;

    const hasScrollableLayout = scrollWidth > clientWidth && clientWidth > 0;

    if (!hasScrollableLayout && this.initialLayoutAttempts < 8) {
      this.initialLayoutAttempts += 1;
      this.initialLayoutFrame = requestAnimationFrame(
        this.initializeViewportPosition
      );
      return;
    }

    this.maxScrollLeft = Math.max(0, scrollWidth - clientWidth);
    this.centerScroll = this.maxScrollLeft / 2;

    this.boundaryRadius = Math.min(
      this.centerScroll,
      Math.max(0, clientWidth * this.snapBackFactor)
    );

    this.restingScroll = this.centerScroll;

    if (!this._initialized) {
      this.viewport.scrollLeft = this.restingScroll;
      this._initialized = true;
    }

    this.updateParallax();
  }

  /**
   * Creates UI state layer depending on loading state.
   */
  createStateLayer() {
    const layer = document.createElement('div');
    layer.className = [
      'flex',
      'h-full',
      'w-screen',
      'items-center',
      'justify-center',
      'px-8',
      'text-center',
      'text-2xl',
      'font-bold',
      'text-white'
    ].join(' ');

    layer.setAttribute('data-role', 'library-state-layer');

    if (this.loadState === 'error') {
      const state = document.createElement('error-state');
      state.error = this.loadError;
      layer.appendChild(state);
      return layer;
    }

    if (this.loadState === 'empty') {
      layer.appendChild(document.createElement('empty-state'));
      return layer;
    }

    layer.appendChild(document.createElement('loading-state'));
    return layer;
  }

  /** Applies deferred scroll frame (legacy hook for drag system). */
  applyDragFrame() {
    this.dragFrame = null;

    if (!this.viewport || this.pendingScrollLeft === null) return;

    this.viewport.scrollLeft = this.pendingScrollLeft;
    this.pendingScrollLeft = null;
  }

  /**
   * Updates CSS variables used for parallax background movement.
   */
  updateParallax() {
    if (!this.viewport || !this.track) return;

    const scroll = this.viewport.scrollLeft;
    const offsetFromCenter = scroll - this.centerScroll;

    const landscapeOffset = offsetFromCenter * 0.55;
    const foregroundOffset = offsetFromCenter * 0.24;

    this.track.style.setProperty(
      '--landscape-parallax-offset',
      `${landscapeOffset}px`
    );

    this.track.style.setProperty(
      '--foreground-parallax-offset',
      `${foregroundOffset}px`
    );
  }

  /** Convenience alias for parallax update */
  applyParallaxNow() {
    this.updateParallax();
  }

  /**
   * Returns the current visual app scale for coordinate normalization.
   */
  getCoordinateScale() {
    return getCurrentAppScale();
  }

  /** Starts momentum animation loop (legacy physics system). */
  startMomentum() {
    if (this.animationId) cancelAnimationFrame(this.animationId);
    this.animationId = requestAnimationFrame(this.animateMomentum);
  }

  /**
   * Momentum-based inertial scrolling simulation.
   * Applies friction and boundary damping.
   */
  animateMomentum() {
    if (!this.viewport) return;

    this.velocity *= 0.95;
    this.viewport.scrollLeft -= this.velocity * 16;

    const minScroll = this.restingScroll - this.boundaryRadius;
    const maxScroll = this.restingScroll + this.boundaryRadius;
    const currentScroll = this.viewport.scrollLeft;

    if (currentScroll < minScroll || currentScroll > maxScroll) {
      this.velocity *= 0.3;
    }

    if (Math.abs(this.velocity) > 0.01) {
      this.animationId = requestAnimationFrame(this.animateMomentum);
    } else if (currentScroll < minScroll) {
      this.snapBackTarget = minScroll;
      this.startSnapBack();
    } else if (currentScroll > maxScroll) {
      this.snapBackTarget = maxScroll;
      this.startSnapBack();
    } else {
      this.animationId = null;
    }
  }

  /** Initiates snap-back animation */
  startSnapBack() {
    if (this.animationId) cancelAnimationFrame(this.animationId);
    this.animationId = requestAnimationFrame(this.animateSnapBack);
  }

  /**
   * Smoothly interpolates scroll position back into valid bounds.
   */
  animateSnapBack() {
    if (!this.viewport || this.snapBackTarget === null) return;

    const currentScroll = this.viewport.scrollLeft;
    const diff = this.snapBackTarget - currentScroll;
    const step = diff * 0.035;

    this.viewport.scrollLeft += step;

    if (Math.abs(diff) > 1) {
      this.animationId = requestAnimationFrame(this.animateSnapBack);
    } else {
      this.viewport.scrollLeft = this.snapBackTarget;
      this.snapBackTarget = null;
      this.animationId = null;
    }
  }

  /**
   * Returns component-scoped CSS including parallax background system.
   */
  getStyles() {
    return `
      @font-face {
        font-family: 'Lato';
        src: url('${FONT_URL}') format('truetype');
        font-weight: 400;
        font-style: normal;
      }

      .library-viewport {
        scrollbar-width: none;
        -ms-overflow-style: none;
        user-select: none;
        -webkit-user-select: none;
      }

      .library-viewport::-webkit-scrollbar {
        display: none;
      }

      .library-track {
        background-image:
          url('${BACKGROUND_FOREGROUND}'),
          url('${BACKGROUND_LANDSCAPE}');
        
        background-repeat: repeat-x, repeat-x;

        background-position:
          calc(50% + var(--foreground-parallax-offset, 0px)) top,
          calc(50% + var(--landscape-parallax-offset, 0px)) top;

        background-size: ${BACKGROUND_IMAGE_SIZE}, ${BACKGROUND_IMAGE_SIZE};
      }
    `;
  }

  /**
   * Looks for a just-played novel card and triggers its counter animation.
   *
   * @returns {void}
   */
  initPlayAnimation() {
    const justPlayedNovelId = StorageService.getSession('kite_play_incremented');
    if (!justPlayedNovelId) return;

    // Use a polling mechanism. The LibraryScreen will patiently check the DOM 
    // every 100ms until the grid finishes rendering the cards.
    const checkInterval = setInterval(() => {
      const card = this.querySelector(`[data-novel-id="${justPlayedNovelId}"]`);
      
      if (card) {
        const counter = card.querySelector('novel-counter');
        
        if (counter) {
          clearInterval(checkInterval); // Stop looking!
          StorageService.removeSession('kite_play_incremented'); // Clear flag safely
          
          this.executeFlash(counter);
        }
      }
    }, 100);

    // Safety fallback: Stop looking after 4 seconds to prevent infinite loops
    setTimeout(() => clearInterval(checkInterval), 4000);
  }

  /**
   * Plays the flash animation for a novel play counter.
   *
   * @param {HTMLElement} counter Counter element to animate.
   * @returns {void}
   */
  executeFlash(counter) {
    const finalCount = parseInt(counter.getAttribute('count') || '0', 10);
    if (finalCount <= 0) return;

    // 1. Temporarily roll back the text so it can "count up" at the end
    counter.textContent = String(finalCount - 1);

    // 2. Grab the current transform so we don't break the card's layout
    const currentTransform = counter.style.transform || 'translateX(-50%)';

    // 3. Native Browser Animation (No CSS classes needed)
    const flashAnim = counter.animate([
      { transform: `${currentTransform} scale(1)`, backgroundColor: '#ff5a00', offset: 0 },
      { transform: `${currentTransform} scale(1.3)`, backgroundColor: '#f97316', offset: 0.2 },
      { transform: `${currentTransform} scale(1)`, backgroundColor: '#ff5a00', offset: 0.4 },
      { transform: `${currentTransform} scale(1.3)`, backgroundColor: '#f97316', offset: 0.6 },
      { transform: `${currentTransform} scale(1)`, backgroundColor: '#ff5a00', offset: 0.8 },
      { transform: `${currentTransform} scale(1.15)`, backgroundColor: '#ff5a00', offset: 1 }
    ], {
      duration: 1200,
      easing: 'ease-in-out',
      fill: 'forwards'
    });

    // 4. When the flashing is done, pop the new number in
    flashAnim.onfinish = () => {
      counter.textContent = String(finalCount);
      
      counter.animate([
        { transform: `${currentTransform} scale(1.15)` },
        { transform: `${currentTransform} scale(1)` }
      ], { duration: 300, easing: 'ease-out', fill: 'forwards' });
    };
  }
}

/**
 * Registers <library-screen> custom element if not already defined.
 */
export function defineLibraryScreen() {
  if (!customElements.get('library-screen')) {
    customElements.define('library-screen', LibraryScreen);
  }
}
