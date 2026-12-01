import '../components/import-access.js';
import { NovelService } from '../services/novel-service.js';

export class NovelCardDemoScreen extends HTMLElement {
  /**
   * Creates the demo screen state and binds handlers.
   */
  constructor() {
    super();

    this.novelService = new NovelService();
    this.novels = [];
    this.selectedNovelId = null;
    this.statusText = 'Novels werden geladen...';
    this.loadError = '';

    this.handleNovelSelected = this.handleNovelSelected.bind(this);
    this.handlePlayRequested = this.handlePlayRequested.bind(this);
    this.handleBookmarkToggled = this.handleBookmarkToggled.bind(this);
    this.handleScreenClick = this.handleScreenClick.bind(this);
    this.handleResize = this.handleResize.bind(this);
  }

  /**
   * Registers listeners, renders the shell, and loads demo novels.
   *
   * @returns {void}
   */
  connectedCallback() {
    this.addEventListener('novel-selected', this.handleNovelSelected);
    this.addEventListener('play-requested', this.handlePlayRequested);
    this.addEventListener('bookmark-toggled', this.handleBookmarkToggled);
    this.addEventListener('click', this.handleScreenClick);
    window.addEventListener('resize', this.handleResize);
    this.render();
    this.loadDemoNovels();
  }

  /**
   * Removes listeners when the demo screen is detached.
   *
   * @returns {void}
   */
  disconnectedCallback() {
    this.removeEventListener('novel-selected', this.handleNovelSelected);
    this.removeEventListener('play-requested', this.handlePlayRequested);
    this.removeEventListener('bookmark-toggled', this.handleBookmarkToggled);
    this.removeEventListener('click', this.handleScreenClick);
    window.removeEventListener('resize', this.handleResize);
  }

  /**
   * Handles selecting or deselecting a demo novel card.
   *
   * @param {CustomEvent} event Novel selection event.
   * @returns {void}
   */
  handleNovelSelected(event) {
    const novelId = event.detail?.novelId ?? null;
    const isSameNovel = novelId && novelId === this.selectedNovelId;

    this.selectedNovelId = isSameNovel ? null : novelId;
    this.statusText = isSameNovel
      ? 'Beschreibung geschlossen'
      : `${this.getSelectedNovel()?.title ?? 'Novel'} ausgewaehlt`;
    this.render({ preserveGridScroll: true });

    if (novelId && !isSameNovel) {
      this.centerNovelCard(novelId);
    }
  }

  /**
   * Handles the play action emitted by a demo novel card.
   *
   * @param {CustomEvent} event Play request event.
   * @returns {void}
   */
  handlePlayRequested(event) {
    const novelId = event.detail?.novelId ?? null;
    const title = event.detail?.novel?.title ?? 'Novel';
    this.statusText = `${title} wuerde jetzt starten`;
    this.selectedNovelId = null;

    if (novelId) {
      this.render({ preserveGridScroll: true });
      this.centerNovelCard(novelId);
      return;
    }

    this.render({ preserveGridScroll: true });
  }

  /**
   * Toggles the bookmark state for a demo novel.
   *
   * @param {CustomEvent} event Bookmark toggle event.
   * @returns {void}
   */
  handleBookmarkToggled(event) {
    const novelId = event.detail?.novelId;
    const novel = this.novels.find((item) => item.id === novelId);

    if (!novel) {
      return;
    }

    novel.bookmarked = !novel.bookmarked;
    this.statusText = novel.bookmarked ? `${novel.title} gemerkt` : `${novel.title} nicht mehr gemerkt`;
    this.render({ preserveGridScroll: true });
  }

  /**
   * Loads novels for the interactive card demo.
   *
   * @returns {Promise<void>}
   */
  async loadDemoNovels() {
    try {
      const result = await this.novelService.loadNovels();

      if (!result.ok) {
        this.loadError = [result.message, result.details].filter(Boolean).join(' ');
        this.statusText = 'Novels konnten nicht geladen werden';
        this.render();
        return;
      }

      this.novels = result.novels.map((novel, index) => ({
        ...novel,
        action: index === 0 ? 'play' : 'select',
        bookmarked: false
      }));

      if (!this.novels.length) {
        this.loadError = 'Keine Novels verfügbar.';
        this.statusText = 'Keine Novels gefunden';
        this.render();
        return;
      }

      this.loadError = '';
      this.statusText = 'Bereit';
      this.render();
    } catch (error) {
      this.loadError = error?.message ?? String(error);
      this.statusText = 'Novels konnten nicht geladen werden';
      this.render();
    }
  }

  /**
   * Closes the details panel when clicking outside demo novel UI.
   *
   * @param {MouseEvent} event Screen click event.
   * @returns {void}
   */
  handleScreenClick(event) {
    if (!this.selectedNovelId) {
      return;
    }

    const clickedInsideNovelUi = event.target.closest?.(
      'novel-card, novel-card-details, [data-role="novel-card-demo-grid"]'
    );

    if (clickedInsideNovelUi) {
      return;
    }

    this.selectedNovelId = null;
    this.statusText = 'Beschreibung geschlossen';
    this.render({ preserveGridScroll: true });
  }

  /**
   * Updates edge padding after viewport resizing.
   *
   * @returns {void}
   */
  handleResize() {
    const grid = this.querySelector('[data-role="novel-card-demo-grid"]');

    if (grid) {
      this.updateGridEdgePadding(grid);
    }
  }

  /**
   * Renders the demo screen.
   *
   * @param {object} options Render options.
   * @param {boolean} options.preserveGridScroll Whether to keep grid scroll.
   * @returns {void}
   */
  render({ preserveGridScroll = false } = {}) {
    const previousGridScrollLeft = preserveGridScroll
      ? this.querySelector('[data-role="novel-card-demo-grid"]')?.scrollLeft
      : null;

    this.replaceChildren();
    this.className = 'block';
    this.style.setProperty('container-type', 'inline-size');

    const screen = document.createElement('section');
    screen.className = [
      'box-border',
      'h-full',
      'min-h-full',
      'overflow-x-hidden',
      'overflow-y-auto',
      'bg-sky-950',
      'bg-cover',
      'bg-center',
      'bg-no-repeat',
      'text-slate-50'
    ].join(' ');
    screen.style.setProperty('background-image', 'url("./Assets/SceneBase/Background_Blue.png")');

    const header = document.createElement('header');
    header.className = [
      'mx-auto',
      'mb-8',
      'flex',
      'flex-wrap',
      'items-baseline',
      'gap-x-6',
      'gap-y-3'
    ].join(' ');

    const title = document.createElement('h1');
    title.className = 'm-0 text-2xl font-bold leading-tight text-slate-50';
    title.textContent = 'Novel Card Demo';

    const status = document.createElement('p');
    status.className = 'm-0 text-base font-bold text-slate-50/70';
    status.setAttribute('data-role', 'novel-card-demo-status');
    status.textContent = this.statusText;

    header.append(title, status);

    const grid = document.createElement('div');
    grid.className = [
      'mx-auto',
      'flex',
      'justify-start',
      'gap-10',
      'overflow-x-auto',
      'pb-4',
      'pt-2'
    ].join(' ');
    grid.setAttribute('data-role', 'novel-card-demo-grid');

    if (this.novels.length) {
      for (const novel of this.novels) {
        grid.append(this.createCardSlot(novel));
      }
    } else {
      grid.append(this.createEmptyState());
    }

    const detailsSlot = document.createElement('div');
    detailsSlot.className = [
      'mx-auto',
      'grid',
      'min-h-0',
      'w-full',
      'place-items-center',
      'justify-items-center'
    ].join(' ');
    detailsSlot.append(this.createDetailsPanel());

    screen.append(header, grid, detailsSlot);
    this.append(screen);
    this.updateGridEdgePadding(grid);

    if (previousGridScrollLeft !== null && previousGridScrollLeft !== undefined) {
      grid.scrollLeft = previousGridScrollLeft;
    }

  }

  /**
   * Updates the existing status text node.
   *
   * @returns {void}
   */
  renderStatus() {
    const status = this.querySelector('[data-role="novel-card-demo-status"]');

    if (status) {
      status.textContent = this.statusText;
    }
  }

  /**
   * Creates one card slot for a demo novel.
   *
   * @param {object} novel Novel data.
   * @returns {HTMLElement}
   */
  createCardSlot(novel) {
    const slot = document.createElement('div');
    slot.className = [
      'grid',
      'flex-none',
      'items-center',
      'justify-items-center',
      'gap-2'
    ].join(' ');
    slot.setAttribute('data-role', 'novel-card-demo-card-slot');
    slot.setAttribute('data-novel-id', novel.id);

    if (novel.id === this.selectedNovelId) {
      slot.setAttribute('data-selected', 'true');
    }

    const card = document.createElement('novel-card');
    card.novel = novel;
    card.action = novel.action;
    card.selected = novel.id === this.selectedNovelId;

    const label = document.createElement('span');
    label.className = 'text-sm font-bold text-slate-50/70';
    label.textContent = novel.action === 'play' ? 'Direkt spielen' : 'Details anzeigen';

    slot.append(card, label);

    return slot;
  }

  /**
   * Creates the empty/loading state for the demo grid.
   *
   * @returns {HTMLParagraphElement}
   */
  createEmptyState() {
    const state = document.createElement('p');
    state.className = 'm-0 w-full text-center text-base font-bold text-slate-50/70';
    state.setAttribute('data-role', 'novel-card-demo-empty-state');
    state.textContent = this.loadError || 'Novels werden geladen...';

    return state;
  }

  /**
   * Creates the details panel for the selected demo novel.
   *
   * @returns {HTMLElement|DocumentFragment}
   */
  createDetailsPanel() {
    const selectedNovel = this.getSelectedNovel();

    if (!selectedNovel) {
      return document.createDocumentFragment();
    }

    const details = document.createElement('novel-card-details');
    details.novel = selectedNovel;
    details.setAttribute('data-novel-id', selectedNovel.id);

    return details;
  }

  /**
   * Returns the currently selected demo novel.
   *
   * @returns {object|null}
   */
  getSelectedNovel() {
    return this.novels.find((novel) => novel.id === this.selectedNovelId) ?? null;
  }

  /**
   * Scrolls the grid to center a specific novel card.
   *
   * @param {string|number} novelId Novel id to center.
   * @returns {void}
   */
  centerNovelCard(novelId) {
    requestAnimationFrame(() => {
      const grid = this.querySelector('[data-role="novel-card-demo-grid"]');
      const slot = this.querySelector(`[data-role="novel-card-demo-card-slot"][data-novel-id="${novelId}"]`);

      if (!grid || !slot) {
        return;
      }

      this.updateGridEdgePadding(grid);

      const gridRect = grid.getBoundingClientRect();
      const slotRect = slot.getBoundingClientRect();
      const centeredScrollLeft = grid.scrollLeft
        + slotRect.left
        - gridRect.left
        - ((gridRect.width - slotRect.width) / 2);

      grid.scrollTo({
        left: Math.max(0, centeredScrollLeft),
        behavior: 'smooth'
      });
    });
  }

  /**
   * Adds edge padding so first and last cards can center in the grid.
   *
   * @param {HTMLElement} grid Demo grid element.
   * @returns {void}
   */
  updateGridEdgePadding(grid) {
    const firstSlot = grid.querySelector('[data-role="novel-card-demo-card-slot"]');

    if (!firstSlot) {
      grid.style.removeProperty('padding-left');
      grid.style.removeProperty('padding-right');
      return;
    }

    const gridWidth = grid.getBoundingClientRect().width;
    const slotWidth = firstSlot.getBoundingClientRect().width;
    const edgePadding = Math.max(0, (gridWidth - slotWidth) / 2);

    grid.style.setProperty('padding-left', `${edgePadding}px`);
    grid.style.setProperty('padding-right', `${edgePadding}px`);
  }
}

/**
 * Registers the novel-card-demo-screen custom element once.
 *
 * @returns {void}
 */
export function defineNovelCardDemoScreen() {
  if (!customElements.get('novel-card-demo-screen')) {
    customElements.define('novel-card-demo-screen', NovelCardDemoScreen);
  }
}
