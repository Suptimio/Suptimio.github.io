import { SettingsService } from './settings-service.js';

const AUDIO_PATH = new URL('../../Assets/_AudioResources/', import.meta.url).href;
const RESOURCE_AUDIO_PATH = new URL('../../Assets/Resources/_AudioResources/', import.meta.url).href;

/**
 * Centralized audio playback service used throughout the application.
 *
 * The service provides:
 * - lazy loading of audio assets,
 * - sound name normalization and alias resolution,
 * - global volume management,
 * - settings integration,
 * - safe playback in environments where audio APIs are unavailable.
 *
 * Audio files are instantiated only when first requested and are reused
 * afterwards to avoid unnecessary allocations.
 */
class SoundService {
  /**
   * Creates the shared sound service instance and initializes audio settings.
   *
   * Loads persisted user settings when available and falls back to
   * sensible defaults when settings cannot be read.
   */
  constructor() {
    this.enabled = true;
    this.volume = 1;

    this.soundSources = {
      buttonClick: `${AUDIO_PATH}SFX_InteractionButton_2.wav`,
      sceneLoad: `${AUDIO_PATH}SFX_LoadScene.wav`,
      decisionSelected: `${AUDIO_PATH}SFX_SelectionDescision.wav`,
      selectionLoad: `${AUDIO_PATH}SFX_SelectionLoad.wav`,
      error: `${AUDIO_PATH}SFX_Error_BadChoice.wav`,
      textPopup1: `${AUDIO_PATH}SFX_Textpopup_1.wav`,
      textPopup2: `${AUDIO_PATH}SFX_Textpopup_2.wav`,
      aiThinking: `${AUDIO_PATH}SFX_KIThinksLoop.wav`,
      aiResult: `${AUDIO_PATH}SFX_ResultKI.wav`,
      lightOn: `${AUDIO_PATH}LightSwitch_on.wav`,
      lightOff: `${AUDIO_PATH}LightSwitch_off.wav`,
      plant: `${AUDIO_PATH}PlantSound.wav`,
      vase: `${AUDIO_PATH}VaseSound.wav`,
      boilingWater: `${AUDIO_PATH}BoilingWater.wav`,
      waterGlass: `${AUDIO_PATH}WaterGlass.wav`,

      waterPouring: `${RESOURCE_AUDIO_PATH}WaterPouring.wav`,
      leaveScene: `${RESOURCE_AUDIO_PATH}LeaveScene.wav`,
      telephoneCall: `${RESOURCE_AUDIO_PATH}TelephoneCall.wav`,
      paperRustling: `${RESOURCE_AUDIO_PATH}PaperRustling.wav`,
      manLaughing: `${RESOURCE_AUDIO_PATH}ManLaughing.wav`,

      soundCheck: `${AUDIO_PATH}SFX_InteractionButton_2.wav`
    };

    this.aliases = {
      waterpouring: 'waterPouring',
      leavescene: 'leaveScene',
      telephonecall: 'telephoneCall',
      paperrustling: 'paperRustling',
      paper: 'paperRustling',
      manlaughing: 'manLaughing',
      soundcheck: 'soundCheck'
    };

    this.sounds = {};

    try {
      this.applySettings(new SettingsService().getSettings());
    } catch {
      this.applySettings({
        soundEffects: true,
        soundVolume: 100
      });
    }
  }

  /**
   * Resolves a requested sound identifier into a canonical sound key.
   *
   * Supports:
   * - direct sound source names,
   * - case-insensitive aliases,
   * - optional external naming conventions,
   * - special "none" values that intentionally disable playback.
   *
   * @param {string} soundName Requested sound identifier.
   * @returns {string} Normalized sound key or an empty string when playback should be skipped.
   */
  normalizeSoundName(soundName) {
    const rawName = String(soundName ?? '').trim();

    if (!rawName || rawName.toLowerCase() === 'none') {
      return '';
    }

    if (this.soundSources[rawName]) {
      return rawName;
    }

    return this.aliases[rawName.toLowerCase()] ?? rawName;
  }

  /**
   * Returns a cached Audio instance for a sound.
   *
   * Audio objects are created lazily on first access and then reused
   * for subsequent playback requests.
   *
   * Returns null when:
   * - the sound name cannot be resolved,
   * - no source is registered,
   * - the current runtime does not support the Audio API.
   *
   * @param {string} soundName Requested sound identifier.
   * @returns {HTMLAudioElement|null} Cached audio instance or null.
   */
  getSound(soundName) {
    const key = this.normalizeSoundName(soundName);

    if (!key || !this.soundSources[key]) {
      return null;
    }

    if (!this.sounds[key]) {
      if (typeof Audio !== 'function') {
        return null;
      }

      this.sounds[key] = new Audio(this.soundSources[key]);
    }

    return this.sounds[key];
  }

  /**
   * Applies sound-related user preferences to the service.
   *
   * Updates:
   * - sound enabled/disabled state,
   * - global playback volume.
   *
   * Disabling sound immediately stops all currently playing audio.
   *
   * @param {object} [settings={}] User settings object.
   * @param {boolean} [settings.soundEffects=true] Whether sound effects are enabled.
   * @param {number} [settings.soundVolume=100] Volume percentage from 0–100.
   * @returns {void}
   */
  applySettings(settings = {}) {
    this.enabled = settings.soundEffects !== false;
    this.setVolume(Number(settings.soundVolume ?? 100) / 100);

    if (!this.enabled) {
      this.stopAll();
    }
  }

  /**
   * Updates the global sound volume.
   *
   * The provided value is clamped into the valid browser audio range
   * between 0 and 1 and immediately applied to all cached sounds.
   *
   * @param {number} volume Volume multiplier between 0 and 1.
   * @returns {void}
   */
  setVolume(volume) {
    const normalizedVolume = Number(volume);

    this.volume = Number.isFinite(normalizedVolume)
      ? Math.min(1, Math.max(0, normalizedVolume))
      : 1;

    Object.values(this.sounds).forEach(sound => {
      sound.volume = this.volume;
    });
  }

  /**
   * Stops every currently cached sound and rewinds playback to the beginning.
   *
   * Useful when:
   * - disabling sound effects,
   * - changing scenes,
   * - aborting active playback.
   * Does no prohibit subsequent playback of sound in the same session.
   *
   * @returns {void}
   */
  stopAll() {
    Object.values(this.sounds).forEach(sound => {
      sound.pause();
      sound.currentTime = 0;
    });
  }

  /**
   * Plays a sound effect from the beginning.
   *
   * Playback is skipped when:
   * - sound effects are disabled,
   * - the sound cannot be resolved,
   * - the runtime environment does not support audio playback.
   *
   * The sound is always restarted from time position 0 before playback
   * so repeated interactions immediately replay the effect.
   *
   * Playback failures are intentionally swallowed because browsers may
   * reject audio requests due to autoplay restrictions or platform policies.
   *
   * @param {string} soundName Sound identifier or alias.
   * @returns {void}
   */
  play(soundName) {
    if (!this.enabled) {
      return;
    }

    const sound = this.getSound(soundName);

    if (!sound) {
      return;
    }

    try {
      sound.currentTime = 0;
      sound.volume = this.volume;

      sound.play().catch(err => {
        // console.warn(err);
      });
    } catch (err) {
      // console.warn(err);
    }
  }
}

/**
 * Shared instance used across the application.
 *
 * All components import the same SoundService instance to ensure
 * consistent volume, settings, and audio cache behavior.
 */
export default new SoundService();
