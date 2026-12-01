/**
 * Lightweight wrapper around the Web Storage API.
 * Provides safe access helpers with graceful fallback handling.
 */
export default class StorageService {
  /**
   * Shared storage keys used throughout the application.
   * @readonly
   * @enum {string}
   */
  static KEYS = Object.freeze({
    BOOKMARKS: 'bookmarks',
    SETTINGS: 'settings',
    TOS_ACCEPTED: 'tosAccepted',
    INTRO_PLAYED: 'introPlayed',
    PLAY_COUNTS: 'playCounts'
  });

  /**
   * Reads a value from storage.
   *
   * @param {string} key Storage entry key.
   * @param {*} [fallback=null] Value returned when the key does not exist
   * or storage access fails.
   * @param {Storage} [storage=globalThis.localStorage] Storage implementation.
   * @returns {*} Stored value or fallback.
   */
  static get(key, fallback = null, storage = globalThis.localStorage) {
    try {
      const raw = storage?.getItem?.(key);

      if (raw === null || raw === undefined) {
        return fallback;
      }

      return raw;
    } catch {
      return fallback;
    }
  }

  /**
   * Writes a value to storage.
   *
   * @param {string} key Storage entry key.
   * @param {*} value Value to persist.
   * @param {Storage} [storage=globalThis.localStorage] Storage implementation.
   * @returns {void}
   */
  static set(key, value, storage = globalThis.localStorage) {
    try {
      storage?.setItem?.(key, String(value));
    } catch {
      // Ignore storage failures in restricted environments.
    }
  }

  /**
   * Removes a value from storage.
   *
   * @param {string} key Storage entry key.
   * @param {Storage} [storage=globalThis.localStorage] Storage implementation.
   * @returns {void}
   */
  static remove(key, storage = globalThis.localStorage) {
    try {
      storage?.removeItem?.(key);
    } catch {
      // Ignore storage failures in restricted environments.
    }
  }

  /**
 * Reads a value from session storage.
 *
 * Session storage only persists for the lifetime
 * of the current browser tab.
 *
 * @param {string} key Storage entry key.
 * @param {*} [fallback=null] Fallback value returned when key is missing
 * or access fails.
 * @param {Storage} [storage=globalThis.sessionStorage] Storage implementation (mainly for testing).
 * @returns {*} Stored value or fallback.
 */
  static getSession(key, fallback = null, storage = globalThis.sessionStorage) {
    return this.get(key, fallback, storage);
  }

  /**
   * Stores a value in session storage.
   *
   * Session storage is cleared automatically when the
   * browser tab or window is closed.
   *
   * @param {string} key Storage entry key.
   * @param {*} value Value to persist.
   * @param {Storage} [storage=globalThis.sessionStorage] Storage implementation (mainly for testing).
   * @returns {void}
   */
  static setSession(key, value, storage = globalThis.sessionStorage) {
    this.set(key, value, storage);
  }

  /**
   * Removes a value from session storage.
   *
   * Session storage is cleared automatically when the
   * browser tab or window is closed, but this method
   * allows explicit removal during the current session.
   *
   * @param {string} key Storage entry key.
   * @param {Storage} [storage=globalThis.sessionStorage] Storage implementation (mainly for testing).
   * @returns {void}
   */
  static removeSession(key, storage = globalThis.sessionStorage) {
    this.remove(key, storage);
  }

  /**
   * Clears every entry from a storage area.
   *
   * @param {Storage} [storage=globalThis.localStorage] Storage implementation.
   * @returns {void}
   */
  static clear(storage = globalThis.localStorage) {
    try {
      storage?.clear?.();
    } catch {
      // Ignore storage failures in restricted environments.
    }
  }

  /**
   * Persists a novel snapshot using the Kite savegame format.
   *
   * @param {object} snapshot Novel snapshot returned by NovelService.
   * @param {Storage} [storage=globalThis.localStorage] Storage implementation.
   * @returns {void}
   */
  static setKiteSave(snapshot, storage = globalThis.localStorage) {
    if (!snapshot || !snapshot.novelId) return;

    if (snapshot.novelId == 13) {
      return; // No saving for intro novel
    }

    this.set(
      `kite_save_${snapshot.novelId}`,
      JSON.stringify(snapshot),
      storage
    );
  }

  /**
   * Removes the saved novel snapshot for a specific novel.
   *
   * @param {string|number} novelId ID of the novel.
   * @param {Storage} [storage=globalThis.localStorage]
   */
  static clearKiteSave(novelId, storage = globalThis.localStorage) {
    if (!novelId) return;

    try {
      storage?.removeItem?.(`kite_save_${novelId}`);
    } catch {
      // ignore storage errors
    }
  }

  /**
  * Removes all storage entries.
  *
  * @param {Storage} [localStorage=globalThis.localStorage]
  * @param {Storage} [sessionStorage=globalThis.sessionStorage]
  * @returns {void}
  */
  static clearAppData(localStorage = globalThis.localStorage, sessionStorage = globalThis.sessionStorage) {
    try {
      localStorage.clear?.();
      sessionStorage.clear?.();
    } catch {
      return;
    }
  }

  /**
   * Retrieves the current play count for a specific novel.
   * * @param {string|number} novelId The ID of the novel.
   * @returns {number} The amount of times the novel has been played.
   */
  static getPlayCount(novelId, storage = globalThis.localStorage) {
    if (!novelId) return 0;

    let indexedCount = 0;
    const data = this.get(this.KEYS.PLAY_COUNTS, '{}', storage);

    try {
      const counts = JSON.parse(data);
      indexedCount = Math.max(0, Number(counts?.[novelId] ?? 0));
    } catch {
      indexedCount = 0;
    }

    return Math.max(indexedCount, this.getResultPlayCount(novelId, storage));
  }

  /**
   * Counts completed result entries for a novel as a compatibility fallback.
   *
   * Older merged data may already contain completed sessions without the newer
   * playCounts index. Keeping this here lets the library badge reappear without
   * making UI components read result storage directly.
   *
   * @param {string|number} novelId ID of the novel.
   * @param {Storage} [storage=globalThis.localStorage] Storage implementation.
   * @returns {number} Number of stored completed sessions for the novel.
   */
  static getResultPlayCount(novelId, storage = globalThis.localStorage) {
    if (!novelId || String(novelId) === '13') return 0;

    const rawResults = this.get('vn_results', '[]', storage);

    try {
      const results = JSON.parse(rawResults);

      if (!Array.isArray(results)) {
        return 0;
      }

      return results.filter((result) => String(result?.novelId ?? '') === String(novelId)).length;
    } catch {
      return 0;
    }
  }

  /**
   * Increments the persistent play count for a specific novel by 1.
   * * @param {string|number} novelId The ID of the novel.
   * @returns {number} The new updated count.
   */
  static incrementPlayCount(novelId, storage = globalThis.localStorage) {
    if (!novelId || String(novelId) === '13') return 0; // Exclude Intro Novel if desired
    
    const data = this.get(this.KEYS.PLAY_COUNTS, '{}', storage);
    let counts = {};
    try {
      counts = JSON.parse(data);
    } catch {}
    
    counts[novelId] = (counts[novelId] || 0) + 1;
    this.set(this.KEYS.PLAY_COUNTS, JSON.stringify(counts), storage);
    return counts[novelId];
  }
}
