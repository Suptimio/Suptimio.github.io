import StorageService from './storage-service.js';

/**
 * Manages user settings such as audio, font size, and accessibility options.
 * Responsible for persistence, defaults, normalization, and update notifications.
 */
export class SettingsService {
  /**
   * @param {object} options
   * @param {Storage} [options.storage] Browser storage implementation (for testing injection).
   * @param {Function} [options.emitter] Optional callback/event emitter for change notifications.
   */
  constructor({ storage = globalThis.localStorage, emitter = null } = {}) {
    this.storage = storage;
    this.emitter = emitter;

    this.defaultSettings = this.createDefaultSettings();
    this.currentSettings = this.loadFromStorage();
  }

  /**
   * Creates the default settings used when no saved data exists.
   */
  createDefaultSettings() {
    return {
      textToSpeech: false,
      soundEffects: true,
      soundVolume: 100,
      fontSize: 1.0
    };
  }

  /**
   * Returns the currently active settings object.
   */
  getSettings() {
    return { ...this.currentSettings };
  }

  /**
   * Updates settings with partial values and persists them.
   * Emits change notification if an emitter is available.
   */
  updateSettings(partialSettings) {
    const merged = {
      ...this.currentSettings,
      ...partialSettings
    };

    this.currentSettings = this.normalizeSettings(merged);

    this.saveToStorage(this.currentSettings);
    this.emitChange(this.currentSettings);

    return this.getSettings();
  }

  /**
   * Resets settings back to default values and persists them.
   */
  resetSettings() {
    this.currentSettings = this.createDefaultSettings();
    this.saveToStorage(this.currentSettings);
    this.emitChange(this.currentSettings);

    return this.getSettings();
  }

  /**
   * Loads settings from storage or falls back to defaults if none exist.
   */
  loadFromStorage() {
    try {
      const raw = StorageService.get(StorageService.KEYS.SETTINGS, null, this.storage);

      if (!raw) {
        return this.createDefaultSettings();
      }

      const parsed = JSON.parse(raw);
      return this.normalizeSettings(parsed);
    } catch {
      return this.createDefaultSettings();
    }
  }

  /**
   * Saves settings object into persistent storage.
   */
  saveToStorage(settings) {
    StorageService.set(
      StorageService.KEYS.SETTINGS,
      JSON.stringify(settings),
      this.storage
    );
  }

  /**
   * Normalizes incoming settings to ensure valid ranges and types.
   */
  normalizeSettings(settings) {
    const defaults = this.defaultSettings;

    return {
      textToSpeech: Boolean(settings.textToSpeech ?? defaults.textToSpeech),
      soundEffects: Boolean(settings.soundEffects ?? defaults.soundEffects),
      soundVolume: this.normalizeVolume(settings.soundVolume ?? defaults.soundVolume),
      fontSize: this.normalizeFontSize(settings.fontSize ?? defaults.fontSize)
    };
  }

  /**
   * Ensures sound volume stays within valid range (0–100).
   */
  normalizeVolume(value) {
    const num = Number(value);

    if (!Number.isFinite(num)) {
      return this.defaultSettings.soundVolume;
    }

    return Math.min(100, Math.max(0, Math.round(num)));
  }

  /**
   * Ensures font size stays within safe UI bounds.
   */
  normalizeFontSize(value) {
    const num = Number(value);

    if (!Number.isFinite(num)) {
      return this.defaultSettings.fontSize;
    }

    return Math.min(2.0, Math.max(1.0, Math.round(num * 100) / 100));
  }

  /**
   * Emits a settings-change event if an emitter callback is configured.
   */
  emitChange() {
    if (typeof this.emitter === 'function') {
      this.emitter(this.getSettings());
    }
  }
}
