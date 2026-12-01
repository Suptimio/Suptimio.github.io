/**
 * Runs fixed-frame image animations without replacing DOM nodes.
 */
export class FrameAnimationController {
  /**
   * @param {object} options Animation options.
   * @param {number} options.frameDelay Delay between animation frames in milliseconds.
   */
  constructor({ frameDelay = 500 } = {}) {
    this.frameDelay = frameDelay;
    this.timers = new Map();
  }

  /**
   * Plays an image through its provided frame list and restores the first frame.
   *
   * @param {HTMLImageElement} image Image node whose src should be animated.
   * @param {Array<string>} frames Frame URLs, with index 0 as the resting frame.
   * @returns {boolean} True when an animation was started.
   */
  play(image, frames) {
    if (!image || !Array.isArray(frames) || frames.length < 2) {
      return false;
    }

    this.stop(image);

    let frameIndex = 1;
    image.src = frames[frameIndex];

    /**
     * Advances the image animation by one configured frame.
     *
     * @returns {void}
     */
    const advance = () => {
      frameIndex += 1;

      if (frameIndex >= frames.length) {
        image.src = frames[0];
        this.timers.delete(image);
        return;
      }

      image.src = frames[frameIndex];
      const timer = setTimeout(advance, this.frameDelay);
      timer.unref?.();
      this.timers.set(image, timer);
    };

    const timer = setTimeout(advance, this.frameDelay);
    timer.unref?.();
    this.timers.set(image, timer);

    return true;
  }

  /**
   * Stops the animation associated with one image node.
   *
   * @param {HTMLImageElement} image Animated image node.
   * @returns {void}
   */
  stop(image) {
    const timer = this.timers.get(image);

    if (timer) {
      clearTimeout(timer);
      this.timers.delete(image);
    }
  }

  /**
   * Stops all tracked animations.
   *
   * @returns {void}
   */
  stopAll() {
    for (const timer of this.timers.values()) {
      clearTimeout(timer);
    }

    this.timers.clear();
  }
}
