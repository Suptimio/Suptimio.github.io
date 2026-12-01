import StorageService from './storage-service.js';

/**
 * Manages bookmarking of visual novels.
 * Responsible for persistence, normalization, and bookmark queries.
 */
export class BookmarkService {
  /**
   * @param {object} options
   * @param {Storage} [options.storage] Storage implementation (injectable for testing).
   * @param {Function} [options.emitter] Optional callback for change events.
   */
  constructor({ storage = globalThis.localStorage, emitter = null } = {}) {
    this.storage = storage;
    this.emitter = emitter;

    this.bookmarks = this.loadFromStorage();
  }

  /**
   * Returns all bookmarked novel IDs as an array.
   */
  getBookmarks() {
    return Array.from(this.bookmarks);
  }

  /**
   * Checks whether a given novel ID is bookmarked.
   */
  isBookmarked(novelId) {
    const id = this.normalizeId(novelId);
    return this.bookmarks.has(id);
  }

  /**
   * Adds a novel ID to bookmarks and persists the change.
   */
  addBookmark(novelId) {
    const id = this.normalizeId(novelId);

    if (!id) return this.getBookmarks();

    this.bookmarks.add(id);
    this.persist();

    return this.getBookmarks();
  }

  /**
   * Removes a novel ID from bookmarks and persists the change.
   */
  removeBookmark(novelId) {
    const id = this.normalizeId(novelId);

    this.bookmarks.delete(id);
    this.persist();

    return this.getBookmarks();
  }

  /**
   * Toggles bookmark state for a novel ID.
   * Returns true if now bookmarked, false otherwise.
   */
  toggleBookmark(novelId) {
    const id = this.normalizeId(novelId);

    if (!id) return false;

    if (this.bookmarks.has(id)) {
      this.bookmarks.delete(id);
      this.persist();
      return false;
    }

    this.bookmarks.add(id);
    this.persist();
    return true;
  }

  /**
   * Returns a list of bookmarked novels from a provided novel list.
   */
  getBookmarkedNovels(novels = []) {
    if (!Array.isArray(novels)) return [];

    return novels.filter(novel =>
      novel && this.bookmarks.has(this.normalizeId(novel.id))
    );
  }

  /**
   * Clears all bookmarks.
   */
  clearBookmarks() {
    this.bookmarks.clear();
    this.persist();

    return this.getBookmarks();
  }

  /**
   * Loads bookmark data from storage and normalizes it into a Set.
   */
  loadFromStorage() {
    try {
      const raw = StorageService.get(StorageService.KEYS.BOOKMARKS, null, this.storage);

      if (!raw) return new Set();

      const parsed = JSON.parse(raw);

      if (!parsed || !Array.isArray(parsed.favorites)) {
        return new Set();
      }

      return new Set(
        parsed.favorites
          .map(id => this.normalizeId(id))
          .filter(Boolean)
      );
    } catch {
      return new Set();
    }
  }

  /**
   * Persists the current bookmark state to storage and emits change.
   */
  persist() {
    const favorites = Array.from(this.bookmarks);

    StorageService.set(
      StorageService.KEYS.BOOKMARKS,
      JSON.stringify({ favorites }),
      this.storage
    );

    this.emitChange();
  }

  /**
   * Normalizes IDs into consistent string format.
   */
  normalizeId(value) {
    return String(value ?? '').trim();
  }

  /**
   * Emits a change event when bookmarks are updated.
   */
  emitChange() {
    if (typeof this.emitter === 'function') {
      this.emitter(this.getBookmarks());
    }
  }
}