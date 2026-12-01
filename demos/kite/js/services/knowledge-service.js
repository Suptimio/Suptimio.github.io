/** @type {string[]} Fallback URLs used to locate the knowledge-base JSON file. */
const DEFAULT_DATA_URLS = [
  new URL('../../Assets/Resources/KnowledgeBase.json', import.meta.url).href,
  './Assets/Resources/KnowledgeBase.json',
  '/Assets/Resources/KnowledgeBase.json'
];

/**
 * Checks whether an object defines a property directly.
 *
 * @param {object} object Object to inspect.
 * @param {string} key Property name.
 * @returns {boolean} Whether the property belongs directly to the object.
 */
function hasOwn(object, key) {
  return Object.prototype.hasOwnProperty.call(object, key);
}

/**
 * Creates a detached JSON-compatible copy.
 *
 * @param {*} value Value to clone.
 * @returns {*} Cloned value, or undefined when the input is undefined.
 */
function clonePlain(value) {
  if (value === undefined) {
    return undefined;
  }

  return JSON.parse(JSON.stringify(value));
}

/**
 * Converts a value into trimmed text with an optional fallback.
 *
 * @param {*} value Value to normalize.
 * @param {string} [fallback=''] Text returned when the normalized value is empty.
 * @returns {string} Normalized text.
 */
function normalizeText(value, fallback = '') {
  const text = String(value ?? '').trim();

  return text || fallback;
}

/**
 * Validates and normalizes one knowledge-base item.
 *
 * @param {object} [item={}] Raw knowledge item.
 * @param {number} [index=0] Source index used in validation errors.
 * @returns {object|null} Normalized item, or null when the input is not an object.
 * @throws {Error} When a required field is missing.
 */
function normalizeKnowledgeItem(item = {}, index = 0) {
  if (!item || typeof item !== 'object') {
    return null;
  }

  const type = normalizeText(item.type);
  const category = normalizeText(item.category);
  const headline = normalizeText(item.headline);

  if (!type || !category || !headline) {
    throw new Error(`Knowledge item at index ${index} is missing required fields.`);
  }

  return {
    type,
    category,
    headline,
    bias: normalizeText(item.bias),
    preview: normalizeText(item.preview),
    description: String(item.description ?? '')
  };
}

/**
 * Loads and normalizes the static Wissensbasis data.
 *
 * The service owns data access and JSON validation. Screens receive clean data
 * and only decide how to render it.
 */
export class KnowledgeService {
  /**
   * @param {object} [options={}] Service configuration.
   * @param {string} [options.dataUrl] Custom knowledge-base JSON URL.
   * @param {Function|null} [options.fetchFn] Fetch implementation, injectable for tests.
   * @param {object} [options.knowledgeData] Already loaded knowledge-base data.
   */
  constructor(options = {}) {
    this.dataUrls = options.dataUrl
      ? [options.dataUrl]
      : DEFAULT_DATA_URLS;
    this.dataUrl = this.dataUrls[0];
    this.fetchFn = hasOwn(options, 'fetchFn')
      ? options.fetchFn
      : globalThis.fetch?.bind(globalThis);
    this.cachedData = null;

    if (options.knowledgeData) {
      this.cachedData = this.normalizeKnowledgeData(options.knowledgeData);
    }
  }

  /**
   * Loads the knowledge base from cache or the configured fallback URLs.
   *
   * @param {object} [options={}] Load options.
   * @param {boolean} [options.forceReload=false] Whether to bypass cached data.
   * @returns {Promise<object>} Successful knowledge data or a screen-friendly error.
   */
  async loadKnowledgeBase({ forceReload = false } = {}) {
    if (this.cachedData && !forceReload) {
      return {
        ok: true,
        title: this.cachedData.title,
        items: clonePlain(this.cachedData.items)
      };
    }

    if (typeof this.fetchFn !== 'function') {
      return this.createError(
        'Die Wissensbasis konnte nicht geladen werden.',
        'No fetch implementation is available.'
      );
    }

    const errors = [];

    for (const dataUrl of this.dataUrls) {
      this.dataUrl = dataUrl;

      try {
        const response = await this.fetchFn(dataUrl);

        if (!response?.ok) {
          errors.push(`${dataUrl}: request failed with status ${response?.status ?? 'unknown'}.`);
          continue;
        }

        const rawData = await response.json();
        this.cachedData = this.normalizeKnowledgeData(rawData);

        return {
          ok: true,
          title: this.cachedData.title,
          items: clonePlain(this.cachedData.items)
        };
      } catch (error) {
        errors.push(`${dataUrl}: ${error?.message ?? String(error)}`);
      }
    }

    return this.createError(
      'Die Wissensbasis konnte nicht geladen werden.',
      errors.join(' ')
    );
  }

  /**
   * Validates and normalizes the complete knowledge-base payload.
   *
   * @param {object} data Raw knowledge-base data.
   * @returns {{title: string, items: object[]}} Normalized knowledge-base data.
   * @throws {Error} When the payload or its items collection is invalid.
   */
  normalizeKnowledgeData(data) {
    if (!data || typeof data !== 'object') {
      throw new Error('The knowledge base data is missing or not an object.');
    }

    if (!Array.isArray(data.items)) {
      throw new Error('The knowledge base data does not contain an items array.');
    }

    return {
      title: normalizeText(data.title, 'Wissensbasis'),
      items: data.items.map(normalizeKnowledgeItem)
    };
  }

  /**
   * Validates and normalizes one knowledge-base item.
   *
   * @param {object} item Raw knowledge item.
   * @param {number} [index=0] Source index used in validation errors.
   * @returns {object|null} Normalized item, or null when the input is invalid.
   */
  normalizeKnowledgeItem(item, index = 0) {
    return normalizeKnowledgeItem(item, index);
  }

  /**
   * Creates a consistent error result for screens.
   *
   * @param {string} message User-facing error message.
   * @param {string} [details=''] Technical error details.
   * @returns {{ok: false, message: string, details: string}} Error result.
   */
  createError(message, details = '') {
    return {
      ok: false,
      message,
      details
    };
  }
}
