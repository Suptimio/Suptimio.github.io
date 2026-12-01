/**
 * HorizontalSnapDragController
 * ----------------------------
 * Low-level pointer interaction controller for horizontal scrolling UIs
 * with inertial momentum and bounded snap-back behavior.
 *
 * Design goals:
 * - Decouple drag physics from UI components
 * - Provide smooth horizontal pan interaction (like carousels / galleries)
 * - Support bounded scrolling with elastic edge resistance
 * - Support momentum continuation after pointer release
 * - Support snap-to-boundary correction
 */
export class HorizontalSnapDragController {
  /**
   * @param {HTMLElement} viewport - Scroll container element
   * @param {Object} options
   * @param {Function} [options.getBounds] - Returns scroll bounds {min, max}
   * @param {Function} [options.onScroll] - Callback invoked during scroll updates
   * @param {Function} [options.getScale] - Returns visual scale applied to the viewport
   */
  constructor(viewport, options = {}) {
    /** @type {HTMLElement} */
    this.viewport = viewport;

    /** Function returning scroll constraints */
    this.getBounds = options.getBounds;

    /** Scroll update callback */
    this.onScroll = options.onScroll;

    /** Visual scale lookup used to normalize pointer movement */
    this.getScale = options.getScale;

    /** Drag state flag */
    this.isDragging = false;

    /** Whether the active pointer interaction moved enough to count as a drag */
    this.hasDragged = false;

    /** Minimum internal-coordinate movement before click/tap becomes drag */
    this.dragThreshold = options.dragThreshold ?? 4;

    /** Initial pointer X position at drag start */
    this.startX = 0;

    /** Scroll position at drag start */
    this.startScroll = 0;

    /** Previous pointer X (for velocity calculation) */
    this.lastX = 0;

    /** Timestamp of last pointer sample */
    this.lastTime = 0;

    /**
     * Velocity in px/ms (derived from pointer movement)
     * Used for momentum simulation after release
     */
    this.velocity = 0;

    /**
     * Deferred scroll value applied on next animation frame
     * Used to batch DOM writes
     */
    this.pendingScroll = null;

    /** RAF handles */
    this.animationId = null;
    this.dragFrame = null;

    /**
     * Snap target scroll position (used for boundary correction)
     */
    this.snapTarget = null;
  }

  /**
   * Attaches pointer event listeners to enable dragging.
   * Uses window-level move/up listeners for robust tracking.
   */
  attach() {
    if (!this.viewport) return;

    this.onPointerDown = this.handleDown.bind(this);
    this.onPointerMove = this.handleMove.bind(this);
    this.onPointerUp = this.handleUp.bind(this);

    this.viewport.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
  }

  /**
   * Detaches all event listeners and stops ongoing animations.
   */
  detach() {
    if (!this.viewport) return;

    this.viewport.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);

    this.stopAll();
  }

  /**
   * Cancels all running animation frames.
   */
  stopAll() {
    cancelAnimationFrame(this.dragFrame);
    cancelAnimationFrame(this.animationId);

    this.dragFrame = null;
    this.animationId = null;
  }

  /**
   * Pointer down handler.
   * Initializes drag state and resets physics.
   */
  handleDown(event) {
    this.isDragging = true;
    this.hasDragged = false;

    const pointerX = this.getPointerX(event);

    this.startX = pointerX;
    this.startScroll = this.viewport.scrollLeft;

    this.lastX = pointerX;
    this.lastTime = Date.now();
    this.velocity = 0;

    this.viewport.classList.add('dragging');

    this.stopAll();
  }

  /**
   * Pointer move handler.
   * Computes scroll offset + velocity estimation.
   */
  handleMove(event) {
    if (!this.isDragging) return;

    const now = Date.now();
    const dt = now - this.lastTime;
    const pointerX = this.getPointerX(event);

    if (dt > 0) {
      const dx = pointerX - this.lastX;

      // instantaneous velocity (px/ms)
      this.velocity = dx / dt;

      this.lastX = pointerX;
      this.lastTime = now;
    }

    const x = pointerX;

    if (!this.hasDragged && Math.abs(x - this.startX) < this.dragThreshold) {
      return;
    }

    this.hasDragged = true;

    // drag amplification factor (tuned for UX responsiveness)
    const walk = (x - this.startX) * 1.2;

    let desired = this.startScroll - walk;

    const bounds = this.getBounds?.();
    if (bounds) {
      const { min, max } = bounds;

      // elastic edge resistance (soft clamp)
      if (desired < min) desired = min + (desired - min) * 0.15;
      if (desired > max) desired = max + (desired - max) * 0.15;
    }

    this.pendingScroll = desired;

    if (!this.dragFrame) {
      this.dragFrame = requestAnimationFrame(() => this.apply());
    }
  }

  /**
   * Pointer up handler.
   * Decides whether to:
   * - snap back to bounds
   * - continue momentum scrolling
   */
  handleUp() {
    this.isDragging = false;
    this.viewport.classList.remove('dragging');

    if (!this.hasDragged) {
      return;
    }

    const current = this.viewport.scrollLeft;
    const bounds = this.getBounds?.();

    if (!bounds) return;

    if (current < bounds.min) {
      this.startSnap(bounds.min);
    } else if (current > bounds.max) {
      this.startSnap(bounds.max);
    } else if (Math.abs(this.velocity) > 0.1) {
      this.startMomentum();
    }
  }

  /**
   * Applies pending scroll value in a RAF batch.
   */
  apply() {
    this.dragFrame = null;

    if (this.pendingScroll === null || this.pendingScroll === undefined) return;

    this.viewport.scrollLeft = this.pendingScroll;
    this.onScroll?.(this.pendingScroll);

    this.pendingScroll = null;
  }

  /**
   * Starts momentum animation after drag release.
   */
  startMomentum() {
    this.animationId = requestAnimationFrame(() => this.animateMomentum());
  }

  /**
   * Inertial scrolling simulation with friction + boundary damping.
   */
  animateMomentum() {
    this.velocity *= 0.95;

    this.viewport.scrollLeft -= this.velocity * 16; // ~frame delta

    const bounds = this.getBounds?.();
    if (bounds) {
      if (
        this.viewport.scrollLeft < bounds.min ||
        this.viewport.scrollLeft > bounds.max
      ) {
        this.velocity *= 0.3;
      }
    }

    if (Math.abs(this.velocity) > 0.01) {
      this.animationId = requestAnimationFrame(() => this.animateMomentum());
    } else {
      this.animationId = null;
    }
  }

  /**
   * Initiates snap animation toward a target scroll position.
   * @param {number} target
   */
  startSnap(target) {
    this.snapTarget = target;
    this.animationId = requestAnimationFrame(() => this.animateSnap());
  }

  /**
   * Smooth elastic snap interpolation (exponential decay style).
   */
  animateSnap() {
    const diff = this.snapTarget - this.viewport.scrollLeft;
    const step = diff * 0.035;

    this.viewport.scrollLeft += step;

    if (Math.abs(diff) > 1) {
      this.animationId = requestAnimationFrame(() => this.animateSnap());
    } else {
      this.viewport.scrollLeft = this.snapTarget;
      this.snapTarget = null;
      this.animationId = null;
    }
  }

  /**
   * Converts a screen-space pointer position into internal scroll coordinates.
   */
  getPointerX(event) {
    const pageX = Number(event?.clientX ?? event?.pageX ?? 0);
    const offsetLeft = Number(
      this.viewport?.getBoundingClientRect?.().left ??
      this.viewport?.offsetLeft ??
      0
    );
    const scale = this.getCoordinateScale();

    return (pageX - offsetLeft) / scale;
  }

  /**
   * Returns a safe positive coordinate scale.
   */
  getCoordinateScale() {
    const scale = Number(this.getScale?.());

    return Number.isFinite(scale) && scale > 0 ? scale : 1;
  }
}
