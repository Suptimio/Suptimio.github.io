export class SpeechService {
  /**
   * Creates the speech service and initializes browser speech integration.
   *
   * @param {object|null} settingsService Optional settings service.
   */
  constructor(settingsService = null) {
    this.synthesis = typeof window !== 'undefined' ? window.speechSynthesis : null;
    this.supported = !!this.synthesis;

    this.currentUtterance = null;
    this.voice = null;

    this.settingsService = settingsService;
    this.enabled = true;

    this._initVoices();
    this._initSettingsIntegration();

    this.queue = [];
    this.isSpeakingInternal = false;
    this.currentKey = null;
  }

  /**
   * Hook into SettingsService
   */
  _initSettingsIntegration() {
    if (!this.settingsService) return;

    // Apply initial setting
    const settings = this.settingsService.getSettings();
    this.setEnabled(settings.textToSpeech);

    // Subscribe to changes using emitter
    const originalEmitter = this.settingsService.emitter;

    this.settingsService.emitter = (updatedSettings) => {
      if (typeof originalEmitter === 'function') {
        originalEmitter(updatedSettings);
      }

      this.setEnabled(updatedSettings.textToSpeech);
    };
  }

  /**
   * Initialize voices (prefer German)
   */
  _initVoices() {
    if (!this.supported) return;

    /**
     * Selects the best available German voice.
     *
     * @returns {void}
     */
    const setVoice = () => {
      const voices = this.synthesis.getVoices();

      this.voice =
        voices.find(v => v.lang === 'de-DE') ||
        voices.find(v => v.lang?.startsWith('de')) ||
        voices[0] || null;
    };

    if (this.synthesis.getVoices().length > 0) {
      setVoice();
    } else {
      this.synthesis.onvoiceschanged = setVoice;
    }
  }

  /**
   * Check if TTS is available
   */
  isSupported() {
    return this.supported;
  }

  /**
   * Check whether TTS playback is currently enabled via settings.
   */
  isEnabled() {
    return this.enabled;
  }

  /**
   * Enable / disable via settings
   */
  setEnabled(enabled) {
    this.enabled = !!enabled;

    if (!this.enabled) {
      this.stop();
    }
  }

  /**
   * Queue text for sequential playback using the internal queue system.
   *
   * Ensures:
   * - only one utterance plays at a time
   * - duplicate items (same key) are not re-enqueued
   *
   * @param {string} text Text to speak
   * @param {string|null} key Optional deduplication key
   */
  speak(text, key = null) {
    if (!this.supported || !this.enabled) return;
    if (!text || typeof text !== 'string') return;

    if (key && this.currentKey === key) {
      return;
    }

    this.queue.push({ text, key });

    this._processQueue();
  }

  /**
   * Speak text immediately as a Promise-based one-shot utterance.
   *
   * This bypasses the queue and cancels any ongoing speech before starting.
   * Used when callers need to await completion (e.g. dialog progression).
   *
   * @param {string} text Text to speak
   * @returns {Promise<void>} Resolves when speech ends or fails
   */
  speakAsync(text) {
    if (!this.supported || !this.enabled) return Promise.resolve();
    if (!text || typeof text !== 'string') return Promise.resolve();

    return new Promise((resolve) => {
      // Cancel any ongoing speech to prevent overlap
      this.synthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);

      if (this.voice) {
        utterance.voice = this.voice;
      }

      utterance.lang = 'de-DE';

      // Resolve regardless of success or failure
      utterance.onend = () => resolve();
      utterance.onerror = () => resolve();

      this.synthesis.speak(utterance);
    });
  }

  /**
   * Processes the internal speech queue sequentially.
   *
   * Ensures:
   * - only one utterance plays at a time
   * - each item is spoken fully before moving to the next
   *
   * Automatically continues processing when an utterance finishes or errors.
   */
  _processQueue() {
    if (!this.supported || !this.enabled) return;
    if (this.isSpeakingInternal) return;
    if (!this.queue.length) return;

    const { text, key } = this.queue.shift();

    this.currentKey = key;
    this.isSpeakingInternal = true;

    const utterance = new SpeechSynthesisUtterance(text);

    if (this.voice) {
      utterance.voice = this.voice;
    }

    utterance.lang = 'de-DE';

    utterance.onend = () => {
      this.isSpeakingInternal = false;
      this.currentKey = null;
      this._processQueue();
    };

    utterance.onerror = () => {
      this.isSpeakingInternal = false;
      this.currentKey = null;
      this._processQueue();
    };

    this.synthesis.speak(utterance);
  }

  /**
   * Stop playback
   */
  stop() {
    if (!this.supported) return;

    this.synthesis.cancel();

    this.queue = [];
    this.isSpeakingInternal = false;
    this.currentKey = null;
  }

  /**
   * Temporarily pauses the current speech playback.
   *
   * Has no effect if nothing is currently speaking.
   */
  pause() {
    if (!this.supported) return;
    if (this.synthesis.speaking) {
      this.synthesis.pause();
    }
  }

  /**
   * Resumes previously paused speech playback.
   *
   * Has no effect if speech is not paused.
   */
  resume() {
    if (!this.supported) return;
    if (this.synthesis.paused) {
      this.synthesis.resume();
    }
  }

  /**
   * Returns whether the browser is currently speaking an utterance.
   *
   * Note:
   * This reflects the native speech engine state, not the internal queue state.
   *
   * @returns {boolean}
   */
  isSpeaking() {
    if (!this.supported) return false;
    return this.synthesis.speaking;
  }
}
