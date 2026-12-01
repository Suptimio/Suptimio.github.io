import StorageService from './storage-service.js';

const STORAGE_KEY = "vn_results";

export class ResultService {
  // ---- Public API ----

  /**
   * Persists a completed playthrough as a result entry.
   *
   * Generates a unique session ID, attaches metadata such as
   * completion time and novel information, and stores the result
   * in LocalStorage.
   *
   * @param {object} param0 Result data.
   * @param {string} param0.novelId ID of the played novel.
   * @param {string} param0.novelTitle Display title of the novel.
   * @param {Array<object>} param0.history Prepared history including dialogs,
   * choices, and biases.
   * @returns {string} Generated session ID of the saved result.
   */
  saveResult({ novelId, novelTitle, history }) {
    const results = this.#loadAll();

    const sessionId = this.#generateId();

    const result = {
      id: sessionId,
      novelId,
      novelTitle,
      completedAt: Date.now(),
      history,
      hasFeedbackLoaded: false
    };

    results.push(result);
    this.#saveAll(results);

    const expiry = Date.now() + 5000; 
    localStorage.setItem('kite_play_incremented', JSON.stringify({
      novelId: String(novelId),
      expiry: expiry
    }));

    // Set a "trigger" flag for the library screen
    StorageService.setSession('kite_play_incremented', String(novelId));
    
    StorageService.incrementPlayCount(novelId);
    return sessionId;
  }

  /**
   * Updates a result entry and persists changes to LocalStorage.
   *
   * @param {string} sessionId ID of the result to update.
   * @param {object} updates Partial fields to update.
   */
  updateResult(sessionId, updates) {
    const results = this.#loadAll();

    const index = results.findIndex(r => r.id === sessionId);
    if (index === -1) return;

    results[index] = {
      ...results[index],
      ...updates
    };

    this.#saveAll(results);
  }

  /**
   * Retrieves all stored results from LocalStorage.
   *
   * @returns {Array<object>} List of saved results.
   */
  getAllResults() {
    return this.#loadAll();
  }

  /**
   * Retrieves a single result by its session ID.
   *
   * @param {string} sessionId Unique result/session ID.
   * @returns {object|null} Matching result or null if not found.
   */
  getResultById(sessionId) {
    const results = this.#loadAll();
    return results.find(r => r.id === sessionId) || null;
  }

  /**
   * Deletes a specific result by its session ID.
   *
   * @param {string} sessionId Unique result/session ID.
   * @returns {void}
   */
  deleteResult(sessionId) {
    const results = this.#loadAll().filter(r => r.id !== sessionId);
    this.#saveAll(results);
  }

  /**
   * Removes all stored results from LocalStorage.
   *
   * @returns {void}
   */
  clearAll() {
    localStorage.removeItem(STORAGE_KEY);
  }

  // ---- Private helpers ----

  /**
   * Loads all results from LocalStorage and parses them.
   *
   * Ensures that the stored data is valid JSON and an array.
   * Falls back to an empty array if data is missing, corrupted,
   * or of unexpected type.
   *
   * @returns {Array<object>} Parsed list of results.
   */
  #loadAll() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];

    try {
      const parsed = JSON.parse(raw);

      if (!Array.isArray(parsed)) {
        return [];
      }

      return parsed;

    } catch {
      return [];
    }
  }

  
  /**
   * Saves the provided results array to LocalStorage.
   *
   * @param {Array<object>} results List of result entries to persist.
   * @returns {void}
   */
  #saveAll(results) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(results));
  }

  
  /**
   * Generates a unique session ID for a result entry.
   *
   * @returns {string} Randomly generated session identifier.
   */
  #generateId() {
    return "session_" + Math.random().toString(36).slice(2, 10);
  }

  
  /**
   * Attaches feedback data to history entries based on selected choices.
   *
   * Maps each history step to include feedback information derived
   * from a lookup object keyed by choice ID.
   *
   * @param {Array<object>} history Base history steps.
   * @param {object} [feedbackByChoice={}] Mapping of choiceId to feedback text.
   * @returns {Array<object>} History enriched with feedback data.
   */
  #attachFeedback(history, feedbackByChoice = {}) {
    return history.map(step => ({
      nodeId: step.nodeId,
      choiceId: step.choiceId,
      feedback: feedbackByChoice[step.choiceId] || null
    }));
  }
}