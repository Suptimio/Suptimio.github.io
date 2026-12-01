/**
 * Controller providing vertical drag scrolling with:
 * - momentum scrolling
 * - rubberband overscroll
 * - snapping support
 * - pointer-based dragging
 */
export class VerticalSnapDragController {

  /**
   * Creates a new drag controller instance.
   *
   * @param {HTMLElement} viewport Scroll container element.
   * @param {Object} [options={}] Optional configuration.
   * @param {Function} [options.getBounds] Callback returning scroll bounds.
   * @param {Function} [options.onScroll] Callback triggered on scroll updates.
   * @param {Function} [options.getScale] Callback returning current visual scale.
   */
  constructor(viewport, options = {}) {

    /**
     * Scrollable viewport element.
     * @type {HTMLElement}
     */
    this.viewport = viewport;

    /**
     * Callback returning scroll boundaries.
     * Expected shape:
     * { min: number, max: number }
     *
     * @type {Function|undefined}
     */
    this.getBounds = options.getBounds;

    /**
     * Callback fired whenever scrolling changes.
     *
     * @type {Function|undefined}
     */
    this.onScroll = options.onScroll;

    /**
     * Visual scale lookup used to normalize pointer movement.
     *
     * @type {Function}
     */
    this.getScale = options.getScale ?? (() => 1);

    /**
     * Indicates whether dragging is active.
     * @type {boolean}
     */
    this.isDragging = false;

    /**
     * Current overscroll offset used for rubberband effect.
     * @type {number}
     */
    this.overscroll = 0;

    /**
     * Initial pointer Y position.
     * @type {number}
     */
    this.startY = 0;

    /**
     * Initial scrollTop value at drag start.
     * @type {number}
     */
    this.startScroll = 0;

    /**
     * Last tracked pointer Y position.
     * @type {number}
     */
    this.lastY = 0;

    /**
     * Timestamp of last movement sample.
     * @type {number}
     */
    this.lastTime = 0;

    /**
     * Current drag velocity.
     * @type {number}
     */
    this.velocity = 0;

    /**
     * Scroll position waiting to be applied.
     * @type {number|null}
     */
    this.pendingScroll = null;

    /**
     * requestAnimationFrame id for drag rendering.
     * @type {number|null}
     */
    this.dragFrame = null;

    /**
     * requestAnimationFrame id for active animation.
     * @type {number|null}
     */
    this.animationId = null;

    /**
     * Current snap target position.
     * @type {number|null}
     */
    this.snapTarget = null;

    /**
     * Prevents the click generated after a completed drag.
     * @type {boolean}
     */
    this.suppressNextClick = false;
  }

  /**
   * Attaches all pointer event listeners.
   */
  attach() {
    this.onPointerDown = this.handleDown.bind(this);
    this.onPointerMove = this.handleMove.bind(this);
    this.onPointerUp = this.handleUp.bind(this);
    this.onClick = this.handleClick.bind(this);

    this.viewport.addEventListener('pointerdown', this.onPointerDown);
    this.viewport.addEventListener('click', this.onClick, true);

    window.addEventListener('pointermove', this.onPointerMove);

    window.addEventListener('pointerup', this.onPointerUp);

    window.addEventListener('pointercancel', this.onPointerUp);
  }

  /**
   * Removes all event listeners and cancels animations.
   */
  detach() {
    this.viewport.removeEventListener('pointerdown', this.onPointerDown);
    this.viewport.removeEventListener('click', this.onClick, true);

    window.removeEventListener('pointermove', this.onPointerMove);

    window.removeEventListener('pointerup', this.onPointerUp);

    window.removeEventListener('pointercancel', this.onPointerUp);

    cancelAnimationFrame(this.dragFrame);
    cancelAnimationFrame(this.animationId);
  }

  /**
   * Handles pointer press start.
   *
   * @param {PointerEvent} e
   */
  handleDown(e) {
    this.isDragging = true;
    this.dragStarted = false;
    this.suppressNextClick = false;

    this.startY = this.getPointerY(e);
    this.startScroll = this.viewport.scrollTop;

    this.lastY = this.startY;
    this.lastTime = performance.now();

    this.velocity = 0;

    this.stop();
  }

  /**
   * Handles pointer movement during drag.
   *
   * @param {PointerEvent} e
   */
  handleMove(e) {
    if (!this.isDragging) return;

    const dragDistance =
      Math.abs(this.getPointerY(e) - this.startY);

    // erst ab 6px als drag behandeln
    if (!this.dragStarted) {
      if (dragDistance < 6) {
        return;
      }

      this.dragStarted = true;
    }

    // ERST JETZT clicks blockieren
    e.preventDefault();

    const now = performance.now();
    const dt = now - this.lastTime;

    if (dt > 0) {
      const pointerY = this.getPointerY(e);
      const dy = pointerY - this.lastY;

      this.velocity = dy / dt;

      this.lastY = pointerY;
      this.lastTime = now;
    }

    const dragOffset = this.getPointerY(e) - this.startY;

    const bounds = this.getBounds?.();
    if (!bounds) return;

    const realMin = 0;

    const realMax = Math.max(
      0,
      this.viewport.scrollHeight -
      this.viewport.clientHeight
    );

    let desired =
      this.startScroll - dragOffset;

    this.overscroll = 0;

    // TOP RUBBERBAND
    if (desired < realMin) {
      this.pendingScroll = realMin;

      const excess =
        desired - realMin;

      this.overscroll =
        excess * 0.35;
    }

    // BOTTOM RUBBERBAND
    else if (desired > realMax) {
      this.pendingScroll = realMax;

      const excess =
        desired - realMax;

      this.overscroll =
        excess * 0.35;
    }

    // NORMAL SCROLL
    else {
      this.pendingScroll = desired;
    }

    if (!this.dragFrame) {
      this.dragFrame =
        requestAnimationFrame(() =>
          this.apply()
        );
    }
  }

  /**
   * Handles pointer release and starts
   * momentum or rubberband recovery.
   */
  handleUp() {
    this.isDragging = false;
    this.suppressNextClick = Boolean(this.dragStarted);

    const bounds = this.getBounds?.();
    if (!bounds) return;

    const current = this.viewport.scrollTop;

    // reset velocity effect
    const hasMomentum = Math.abs(this.velocity) > 0.1;

    if (this.overscroll !== 0) {
      this.startRubberBack();
    } else if (hasMomentum) {
      this.startMomentum();
    }
  }

  /**
   * Blocks activation clicks produced immediately after dragging.
   *
   * @param {MouseEvent} event Click event emitted inside the viewport.
   */
  handleClick(event) {
    if (!this.suppressNextClick) return;

    event.preventDefault();
    event.stopPropagation();
    this.suppressNextClick = false;
  }

  /**
   * Applies pending scroll updates to the viewport.
   */
  apply() {
    this.dragFrame = null;

    if (this.pendingScroll == null) return;

    this.viewport.scrollTop = this.pendingScroll;

    this.viewport.style.transform =
      `translateY(${-this.overscroll}px)`;

    this.onScroll?.(this.pendingScroll);

    this.pendingScroll = null;
  }

  /**
   * Animates the rubberband effect back to resting position.
   */
  startRubberBack() {
    /**
     * Advances one rubberband animation frame.
     *
     * @returns {void}
     */
    const animate = () => {
      this.overscroll *= 0.82;

      if (Math.abs(this.overscroll) < 0.5) {
        this.overscroll = 0;
        this.viewport.style.transform = '';
        return;
      }

      this.viewport.style.transform =
        `translateY(${-this.overscroll}px)`;

      this.animationId =
        requestAnimationFrame(animate);
    };

    animate();
  }

  /**
   * Starts momentum scrolling animation.
   */
  startMomentum() {
    this.animationId =
      requestAnimationFrame(() =>
        this.animateMomentum()
      );
  }

  /**
   * Performs one momentum animation frame.
   */
  animateMomentum() {
    const bounds = this.getBounds?.();
    if (!bounds) return;

    const { min, max } = bounds;

    this.velocity *= 0.95;

    let next =
      this.viewport.scrollTop -
      this.velocity * 16;

    // bounds clamp
    if (next < min) {
      next = min;
      this.velocity *= 0.5;
    }

    if (next > max) {
      next = max;
      this.velocity *= 0.5;
    }

    this.viewport.scrollTop = next;

    if (Math.abs(this.velocity) > 0.01) {
      this.animationId =
        requestAnimationFrame(() =>
          this.animateMomentum()
        );
    }
  }

  /**
   * Starts snapping animation toward a target position.
   *
   * @param {number} target Target scroll position.
   */
  startSnap(target) {
    this.snapTarget = target;

    this.animationId =
      requestAnimationFrame(() =>
        this.animateSnap()
      );
  }

  /**
   * Performs one snap animation frame.
   */
  animateSnap() {
    const diff =
      this.snapTarget - this.viewport.scrollTop;

    const step = diff * 0.035;

    this.viewport.scrollTop += step;

    if (Math.abs(diff) > 1) {
      this.animationId =
        requestAnimationFrame(() =>
          this.animateSnap()
        );
    } else {
      this.viewport.scrollTop = this.snapTarget;
      this.animationId = null;
    }
  }

  /**
   * Stops all active animations.
   */
  stop() {
    cancelAnimationFrame(this.dragFrame);
    cancelAnimationFrame(this.animationId);
  }

  /**
   * Converts a screen-space pointer position into app canvas coordinates.
   *
   * @param {PointerEvent} event Pointer event.
   * @returns {number} Normalized pointer y coordinate.
   */
  getPointerY(event) {
    const pageY = Number(event?.clientY ?? event?.pageY ?? 0);
    const offsetTop = Number(
      this.viewport?.getBoundingClientRect?.().top ??
      this.viewport?.offsetTop ??
      0
    );
    const scale = this.getCoordinateScale();

    return (pageY - offsetTop) / scale;
  }

  /**
   * Returns a safe positive coordinate scale.
   *
   * @returns {number} Active scale.
   */
  getCoordinateScale() {
    const scale = Number(this.getScale?.());

    return Number.isFinite(scale) && scale > 0 ? scale : 1;
  }
}
