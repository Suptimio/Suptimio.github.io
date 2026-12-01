import StorageService from '../services/storage-service.js'; // Ensure path is correct

/**
 * @class NovelCounter
 * @extends HTMLElement
 * @description A visual badge that displays the number of times a novel has been played.
 * Renders as an orange circle with white text, matching the design specifications.
 */
export class NovelCounter extends HTMLElement {
  /**
   * Lists attributes that affect the rendered counter.
   *
   * @returns {Array<string>} Observed attribute names.
   */
  static get observedAttributes() {
    // We added 'novel-id' so the counter knows who it belongs to
    return ['count', 'novel-id', 'placement'];
  }

  /**
   * Creates the counter animation state.
   */
  constructor() {
    super();
    this._isAnimating = false; // Prevents render() from interrupting the animation
  }

  /**
   * Renders the counter when attached to the DOM.
   *
   * @returns {void}
   */
  connectedCallback() {
    this.render();
  }

  /**
   * Rerenders when observed attributes change outside an active animation.
   *
   * @param {string} name Changed attribute name.
   * @param {string|null} oldValue Previous attribute value.
   * @param {string|null} newValue New attribute value.
   * @returns {void}
   */
  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue !== newValue) {
      // Do not re-render if we are in the middle of a flash animation
      if (!this._isAnimating) {
        this.render();
      }
    }
  }

  /**
   * Renders the visible play-count badge.
   *
   * @returns {void}
   */
  render() {
    if (!this.isConnected) return;
    
    // 1. Self-Awareness Logic:
    const isBookmarkContext = this.closest('bookmark-screen') !== null || 
      this.closest('[data-role="bookmark-list"]') !== null;
    
    const count = parseInt(this.getAttribute('count') || '0', 10);
    
    // 2. Hide if count is 0 OR if we are in the bookmark screen
    if (count <= 0 || isBookmarkContext) {
      this.style.display = 'none';
      return;
    }

    // 3. Compact self-contained badge styles
    this.style.display = 'inline-flex';
    this.className = 'novel-counter items-center justify-center text-white font-bold rounded-full shadow-sm';
    
    this.style.backgroundColor = '#ff5a00'; 
    this.style.alignItems = 'center';
    this.style.justifyContent = 'center';
    this.style.borderRadius = '9999px';
    this.style.boxShadow = '0 0.12rem 0.24rem rgba(12, 26, 46, 0.28)';
    this.style.color = '#ffffff';
    this.style.fontWeight = '700';
    this.style.width = '1.85rem';
    this.style.height = '1.85rem';
    this.style.fontSize = '1.05rem';
    this.style.lineHeight = '1';
    this.style.zIndex = '30';
    
    // Absolute card badges need horizontal centering; inline archive badges do not.
    this.style.transform = this.getAttribute('placement') === 'inline'
      ? 'scale(1)'
      : 'translateX(-50%) scale(1)';
    
    this.textContent = count;

    // 4. Check if we need to animate
    this.checkAnimation(count);
  }

  /**
   * Starts the count animation when the current novel was just incremented.
   *
   * @param {number} currentCount Current visible play count.
   * @returns {void}
   */
  checkAnimation(currentCount) {
    const myNovelId = String(this.getAttribute('novel-id'));
    const sessionFlag = String(StorageService.getSession('kite_play_incremented'));

    // The flag could be "4" (first render) or "4_animating" (the second rapid render)
    const isMatch = (sessionFlag === myNovelId || sessionFlag === `${myNovelId}_animating`);

    if (myNovelId && myNovelId !== 'null' && isMatch) {
      
      // 1. SURVIVAL TACTIC: Don't delete it yet! Mark it as animating.
      // This ensures if LibraryScreen double-renders, the new card still sees it.
      StorageService.setSession('kite_play_incremented', `${myNovelId}_animating`);

      // 2. Safely clean it up after 2 seconds (when the animation is completely finished)
      setTimeout(() => {
        if (StorageService.getSession('kite_play_incremented') === `${myNovelId}_animating`) {
          StorageService.removeSession('kite_play_incremented');
        }
      }, 4000);

      // 3. Trigger the animation
      setTimeout(() => {
        this.triggerFlashSequence(currentCount);
      }, 50);
    }
  }

  /**
   * Flashes from the old count to the new final count.
   *
   * @param {number} finalCount Final play count.
   * @returns {void}
   */
  triggerFlashSequence(finalCount) {
    this._isAnimating = true; // Lock rendering

    const oldCount = finalCount - 1;
    const oldText = String(oldCount);
    const newText = String(finalCount);

    // Initial state: show the old number
    this.textContent = oldText;

    // 1st Blink: Text disappears
    setTimeout(() => {
      this.textContent = ""; 
    }, 300);

    // 1st Blink: Text reappears (still old number)
    setTimeout(() => {
      this.textContent = oldText; 
    }, 600);

    // 2nd Blink: Text disappears again
    setTimeout(() => {
      this.textContent = ""; 
    }, 900);

    setTimeout(() => {
      this.textContent = oldText; 
    }, 1200);

    // 2nd Blink: Text disappears again
    setTimeout(() => {
      this.textContent = ""; 
    }, 1500);


    // Final state: Text appears updated and unlocks
    setTimeout(() => {
      this.textContent = newText;
      this._isAnimating = false; // Unlock rendering
    }, 1800);
  }
}

if (!customElements.get('novel-counter')) {
  customElements.define('novel-counter', NovelCounter);
}
