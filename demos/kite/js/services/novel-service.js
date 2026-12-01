const DEFAULT_DATA_URLS = [
  new URL('../../Assets/StreamingAssets/novels.json', import.meta.url).href,
  './Assets/StreamingAssets/novels.json',
  '/Assets/StreamingAssets/novels.json'
];

/**
 * Event type ids exported by the original Unity KITE app.
 */
export const NOVEL_EVENT_TYPES = Object.freeze({
  NONE: 0,
  CHARACTER_JOIN: 2,
  CHARACTER_EXIT: 3,
  SHOW_MESSAGE: 4,
  ADD_CHOICE: 5,
  SHOW_CHOICES: 6,
  END_NOVEL: 10,
  PLAY_SOUND: 11,
  MARK_BIAS: 16
});

const SPECIAL_CHARACTER_NAMES = Object.freeze({
  0: 'narrator',
  1: 'player',
  4: 'narrator'
});

/**
 * Checks whether an object owns a property directly.
 *
 * @param {object} object Object to inspect.
 * @param {string|number|symbol} key Property key.
 * @returns {boolean} True when the key is an own property.
 */
function hasOwn(object, key) {
  return Object.prototype.hasOwnProperty.call(object, key);
}

/**
 * Deep clones JSON-compatible data.
 *
 * @param {unknown} value Value to clone.
 * @returns {unknown} Cloned value, or undefined when input is undefined.
 */
function clonePlain(value) {
  if (value === undefined) {
    return undefined;
  }

  return JSON.parse(JSON.stringify(value));
}

/**
 * Converts a value to trimmed text with an optional fallback.
 *
 * @param {unknown} value Raw text value.
 * @param {string} fallback Fallback when text is empty.
 * @returns {string} Normalized text.
 */
function normalizeText(value, fallback = '') {
  const text = String(value ?? '').trim();

  return text || fallback;
}

/**
 * Converts a value to the normalized story id representation.
 *
 * @param {unknown} value Raw id value.
 * @returns {string} Trimmed string id.
 */
function normalizeId(value) {
  return String(value ?? '').trim();
}

/**
 * Extracts the visual novel array from supported raw data shapes.
 *
 * @param {object|Array} data Raw novels payload.
 * @returns {Array<object>} Raw novel entries.
 */
function normalizeNovelInput(data) {
  if (Array.isArray(data)) {
    return data;
  }

  if (Array.isArray(data?.visualNovels)) {
    return data.visualNovels;
  }

  if (Array.isArray(data?.novels)) {
    return data.novels;
  }

  if (data?.novelEvents || data?.events) {
    return [data];
  }

  return [];
}

/**
 * Converts a Unity color channel from 0..1 to 0..255.
 *
 * @param {number} value Raw Unity color channel.
 * @returns {number} Rounded CSS color channel.
 */
function normalizeColorChannel(value) {
  return Math.round(Math.min(Math.max(value, 0), 1) * 255);
}

/**
 * Converts Unity color data or CSS strings into a CSS color value.
 *
 * @param {string|object|null|undefined} value Raw color value.
 * @returns {string} CSS color string or empty string.
 */
function normalizeColor(value) {
  if (typeof value === 'string') {
    return normalizeText(value);
  }

  if (!value || typeof value !== 'object') {
    return '';
  }

  const { r, g, b, a = 1 } = value;

  if (![r, g, b, a].every(channel => typeof channel === 'number' && Number.isFinite(channel))) {
    return '';
  }

  const alpha = Math.min(Math.max(a, 0), 1);

  return `rgba(${normalizeColorChannel(r)}, ${normalizeColorChannel(g)}, ${normalizeColorChannel(b)}, ${alpha})`;
}

/**
 * Normalizes a Unity animation type id.
 *
 * @param {unknown} value Raw animation type.
 * @returns {number} Numeric animation type, or 0 when invalid.
 */
function normalizeAnimationType(value) {
  const animationType = Number(value);

  return Number.isFinite(animationType) ? animationType : 0;
}

/**
 * Normalizes a Unity animation clip/layer name.
 *
 * @param {unknown} value Raw animation name.
 * @returns {string} Trimmed animation name.
 */
function normalizeAnimationName(value) {
  return String(value ?? '').trim();
}

/**
 * Checks whether a normalized event contains animation data.
 *
 * @param {object|null|undefined} event Story event.
 * @returns {boolean} True when the event should activate animation state.
 */
function hasEventAnimation(event) {
  return normalizeAnimationType(event?.animationType) !== 0 || Boolean(normalizeAnimationName(event?.animationToPlay));
}

/**
 * Creates the active animation payload stored in story state.
 *
 * @param {object} event Normalized story event.
 * @returns {{eventId: string, character: string|number|null, animationType: number, animationToPlay: string}} Active animation data.
 */
function createEventAnimation(event) {
  return {
    eventId: event.id,
    character: event.character ?? null,
    animationType: normalizeAnimationType(event.animationType),
    animationToPlay: normalizeAnimationName(event.animationToPlay)
  };
}

/**
 * Normalizes one raw Unity novel event into the service event shape.
 *
 * @param {object} event Raw event data.
 * @returns {object} Normalized event data.
 */
function normalizeEvent(event = {}) {
  if (!event || typeof event !== 'object') {
    return {
      id: '',
      nextId: '',
      onChoice: '',
      eventType: NOVEL_EVENT_TYPES.NONE,
      waitForUserConfirmation: false,
      character: null,
      text: '',
      show: true,
      relevantBias: '',
      audioClipToPlay: '',
      animationType: 0,
      animationToPlay: ''
    };
  }

  return {
    ...clonePlain(event),
    id: normalizeText(event.id),
    nextId: normalizeText(event.nextId),
    onChoice: normalizeText(event.onChoice),
    eventType: Number(event.eventType ?? NOVEL_EVENT_TYPES.NONE),
    waitForUserConfirmation: Boolean(event.waitForUserConfirmation),
    character: event.character ?? null,
    text: String(event.text ?? ''),
    show: event.show !== false,
    relevantBias: String(event.relevantBias ?? ''),
    audioClipToPlay: String(event.audioClipToPlay ?? ''),
    animationType: normalizeAnimationType(event.animationType),
    animationToPlay: normalizeAnimationName(event.animationToPlay)
  };
}

/**
 * Normalizes one raw novel and its event list.
 *
 * @param {object} novel Raw novel payload.
 * @param {number} index Position in the source list.
 * @returns {object|null} Normalized novel or null for malformed entries.
 */
function normalizeNovel(novel = {}, index = 0) {
  if (!novel || typeof novel !== 'object' || novel.id === undefined || novel.id === null) {
    return null;
  }

  const sourceEvents = Array.isArray(novel.novelEvents)
    ? novel.novelEvents
    : Array.isArray(novel.events)
      ? novel.events
      : [];
  const novelEvents = sourceEvents.map(normalizeEvent);
  const invalidEvent = novelEvents.find(event => !event.id);

  if (invalidEvent) {
    throw new Error(`Novel at index ${index} contains an event without an id.`);
  }

  return {
    id: normalizeId(novel.id),
    title: normalizeText(novel.title, `Visual Novel ${index + 1}`),
    description: normalizeText(novel.description),
    feedback: normalizeText(novel.feedback),
    context: normalizeText(novel.context),
    isKiteNovel: Boolean(novel.isKiteNovel),
    color: normalizeColor(novel.novelColor ?? novel.color),
    frameColor: normalizeColor(novel.novelFrameColor ?? novel.frameColor),
    characters: Array.isArray(novel.characters) ? clonePlain(novel.characters) : [],
    eventCount: novelEvents.length,
    events: clonePlain(novelEvents),
    novelEvents: clonePlain(novelEvents)
  };
}

/**
 * Creates a fresh empty story session state.
 *
 * @returns {object} Empty session state.
 */
function createEmptySession() {
  return {
    novel: null,
    eventMap: new Map(),
    currentEventId: null,
    pendingChoices: [],
    awaitingChoice: false,
    history: [],
    selectedChoices: [],
    playedPath: [],
    activeCharacters: [],
    characterAppearanceData: null,
    activeAnimation: null,
    biasMarkers: [],
    completed: false,
    outcome: null,
    error: null,
    redoChoiceCheckpoint: null
  };
}

/**
 * Creates a serializable history entry from a story event.
 *
 * @param {object} event Normalized story event.
 * @returns {object} History record.
 */
function createHistoryEntry(event) {
  return {
    eventId: event.id,
    eventType: event.eventType,
    character: event.character,
    text: event.text,
    nextId: event.nextId,
    onChoice: event.onChoice,
    audioClipToPlay: event.audioClipToPlay,
    animationType: event.animationType,
    animationToPlay: event.animationToPlay
  };
}

/**
 * Creates a serializable selected-choice record.
 *
 * @param {object} option Choice option.
 * @param {number} index Selected option index.
 * @returns {object} Choice history record.
 */
function createChoiceRecord(option, index) {
  return {
    eventId: option.eventId,
    optionId: option.optionId,
    label: option.label,
    targetId: option.targetId,
    selectedIndex: index
  };
}

/**
 * Loads KITE visual novels and owns pure story progression state.
 *
 * The service owns story rules and choice state, but it does not access DOM,
 * routes, CSS, localStorage, or browser persistence APIs.
 */
export class NovelService {
  /**
   * @param {object|Array} options Service options or already loaded novel data.
   * @param {string} [options.dataUrl] URL of the existing novels JSON file.
   * @param {Function|null} [options.fetchFn] Fetch implementation, injectable for tests.
   * @param {object|Array} [options.novelData] Raw or normalized novel data.
   */
  constructor(options = {}) {
    const hasNoOptions = arguments.length === 0;
    const hasOptionsShape = hasNoOptions || (options &&
      typeof options === 'object' &&
      !Array.isArray(options) &&
      (
        hasOwn(options, 'dataUrl') ||
        hasOwn(options, 'fetchFn') ||
        hasOwn(options, 'novelData')
      ));
    const resolvedOptions = hasNoOptions
      ? {}
      : hasOptionsShape
        ? options
        : { novelData: options };

    this.dataUrls = resolvedOptions.dataUrl
      ? [resolvedOptions.dataUrl]
      : DEFAULT_DATA_URLS;
    this.dataUrl = this.dataUrls[0];
    this.fetchFn = hasOwn(resolvedOptions, 'fetchFn')
      ? resolvedOptions.fetchFn
      : globalThis.fetch?.bind(globalThis);
    this.cachedNovels = null;
    this.novels = [];
    this.session = createEmptySession();
    this.characterMap = {};

    if (resolvedOptions.novelData) {
      this.setNovels(resolvedOptions.novelData);
    }
  }

  /**
   * Loads all available novels and returns normalized objects for screens.
   *
   * @param {object} options
   * @param {boolean} [options.forceReload] Bypasses the cache when true.
   * @returns {Promise<{ok: true, novels: Array}|{ok: false, message: string, details: string}>}
   */
  async loadNovels({ forceReload = false } = {}) {
    if (Array.isArray(this.cachedNovels) && this.cachedNovels.length > 0 && !forceReload) {
      return { ok: true, novels: this.getAvailableNovels() };
    }

    if (typeof this.fetchFn !== 'function') {
      return this.createError(
        'Visual novels could not be loaded.',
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
        const validationError = this.validateRawData(rawData);

        if (validationError) {
          errors.push(`${dataUrl}: ${validationError.details}`);
          continue;
        }

        this.setNovels(rawData);

        return { ok: true, novels: this.getAvailableNovels() };
      } catch (error) {
        errors.push(`${dataUrl}: ${error?.message ?? String(error)}`);
      }
    }

    return this.createError(
      'Visual novels could not be loaded.',
      errors.join(' ')
    );
  }

  /**
   * Replaces the in-memory novel list with already loaded data.
   *
   * @param {object|Array} novelData Raw or normalized novel data.
   * @returns {Array<object>} Normalized novels.
   */
  setNovels(novelData) {
    const novels = normalizeNovelInput(novelData).map((novel, index) => {
      const normalizedNovel = normalizeNovel(novel, index);

      if (!normalizedNovel) {
        throw new Error(`Novel at index ${index} is malformed.`);
      }

      return normalizedNovel;
    });

    this.novels = novels;
    this.cachedNovels = novels;
    this.resetSession();

    return this.getAvailableNovels();
  }

  /**
   * Loads one novel by ID.
   *
   * @param {string|number} novelId Novel identifier from route params or data.
   * @returns {Promise<{ok: true, novel: object}|{ok: false, message: string, details: string}>}
   */
  async loadNovel(novelId) {
    const result = await this.loadNovels();

    if (!result.ok) {
      return result;
    }

    const normalizedId = normalizeId(novelId);
    const novel = result.novels.find(item => item.id === normalizedId);

    if (!novel) {
      return this.createError(
        'Visual novel could not be found.',
        `No novel exists with id "${normalizedId}".`
      );
    }

    return { ok: true, novel };
  }

  /**
   * Checks the minimum JSON structure expected from StreamingAssets.
   *
   * @param {object} rawData Parsed JSON.
   * @returns {{ok: false, message: string, details: string}|null}
   */
  validateRawData(rawData) {
    if (!rawData || typeof rawData !== 'object') {
      return this.createError(
        'Visual novels could not be loaded.',
        'The novels data is missing or not an object.'
      );
    }

    if (!Array.isArray(rawData.visualNovels)) {
      return this.createError(
        'Visual novels could not be loaded.',
        'The novels data does not contain a visualNovels array.'
      );
    }

    return null;
  }

  /**
   * Clears the active story session and character lookup state.
   *
   * @returns {void}
   */
  resetSession() {
    this.session = createEmptySession();
    this.characterMap = {};
  }

  /**
   * Starts a novel and initializes story progression state.
   *
   * @param {string|number} novelQuery Novel id, title, or partial title.
   * @returns {object} Current story state after initialization.
   * @throws {Error} When no matching novel exists or the novel has no events.
   */
  startNovel(novelQuery) {
    const novel = this.findNovel(novelQuery);

    if (!novel) {
      throw new Error(`Novel "${novelQuery ?? ''}" was not found.`);
    }

    if (!novel.novelEvents.length) {
      throw new Error(`Novel "${novel.title || novel.id}" has no events.`);
    }

    this.session = {
      ...createEmptySession(),
      novel,
      eventMap: this.buildEventMap(novel),
      currentEventId: this.findRootEventId(novel)
    };
    this.characterMap = this.buildCharacterMap(novel);

    return this.getState();
  }

  /**
   * Advances the current story by one event.
   *
   * @returns {object} Current story state after applying the event.
   * @throws {Error} When no novel is active or the next event id is invalid.
   */
  advance() {
    this.assertActiveNovel();

    if (this.session.completed || this.session.awaitingChoice) {
      return this.getState();
    }

    const event = this.getCurrentEvent();

    if (!event) {
      return this.completeNovel();
    }

    this.clearChoiceError();
    this.session.history.push(createHistoryEntry(event));
    this.applyEventState(event);

    if (event.eventType === NOVEL_EVENT_TYPES.SHOW_CHOICES) {
      this.session.awaitingChoice = true;
      return this.getState();
    }

    if (event.eventType === NOVEL_EVENT_TYPES.END_NOVEL) {
      return this.completeNovel({ eventId: event.id });
    }

    if (!event.nextId) {
      return this.completeNovel({ eventId: event.id, reason: 'missing-next-event' });
    }

    if (!this.session.eventMap.has(event.nextId)) {
      throw new Error(`Next event "${event.nextId}" was not found.`);
    }

    this.session.currentEventId = event.nextId;

    return this.getState();
  }

  /**
   * Advances until a dialog, choice, completion, or safety limit is reached.
   *
   * @param {number} [maxSteps=1000] Maximum number of events to process.
   * @returns {object} Current story state at the next interaction.
   * @throws {Error} When no novel is active or the safety limit is exceeded.
   */
  advanceToNextInteraction(maxSteps = 1000) {
    this.assertActiveNovel();

    let steps = 0;

    while (!this.session.completed && !this.session.awaitingChoice && !this.getDialog()) {
      if (steps >= maxSteps) {
        throw new Error(`Novel progression exceeded ${maxSteps} steps without reaching an interaction.`);
      }

      this.advance();
      steps += 1;
    }

    return this.getState();
  }

  /**
   * Validates and applies a selected choice. Invalid selections stay on the
   * current choice event and are exposed through state.error.
   *
   * @param {string|number} optionId Option id, target id, label, or zero-based index.
   * @returns {object} Current story state.
   */
  chooseOption(optionId) {
    this.assertActiveNovel();

    const choices = this.getChoices();

    if (!this.session.awaitingChoice || !choices.length) {
      return this.setChoiceError(
        'No choices are available.',
        'NovelService.chooseOption was called while the current event is not waiting for a choice.'
      );
    }

    const resolvedChoice = this.resolveChoice(choices, optionId);

    if (!resolvedChoice) {
      return this.setChoiceError(
        'Selected choice is not available.',
        `No choice exists for option id "${optionId}".`
      );
    }

    const { choice, index } = resolvedChoice;
    if (!choice.targetId) {
      return this.setChoiceError(
        'Selected choice cannot be applied.',
        `Choice "${choice.optionId}" does not define an onChoice target.`
      );
    }

    if (!this.session.eventMap.has(choice.targetId)) {
      return this.setChoiceError(
        'Selected choice cannot be applied.',
        `Choice target "${choice.targetId}" was not found.`
      );
    }

    this.session.redoChoiceCheckpoint = {
      ...this.createSnapshotPayload(),
      redoChoiceCheckpoint: null
    };

    const choiceRecord = createChoiceRecord(choice, index);
    this.session.selectedChoices.push(choiceRecord);
    this.session.history.push({ type: 'choice', ...choiceRecord });
    this.session.playedPath.push(index);
    this.session.currentEventId = choice.targetId;
    this.session.pendingChoices = [];
    this.session.awaitingChoice = false;
    this.clearChoiceError();

    return this.getState();
  }

  /**
   * Marks the active novel session as completed.
   *
   * @param {object|null} [outcome=null] Optional completion metadata.
   * @returns {object} Completed story state.
   * @throws {Error} When no novel is active.
   */
  completeNovel(outcome = null) {
    this.assertActiveNovel();

    this.session.completed = true;
    this.session.outcome = outcome;
    this.session.currentEventId = null;
    this.session.pendingChoices = [];
    this.session.awaitingChoice = false;
    this.clearChoiceError();

    return this.getState();
  }

  /**
   * Restores a previously saved story snapshot.
   *
   * @param {object} snapshot Serialized session state.
   * @returns {object} Restored story state.
   * @throws {Error} When the snapshot is missing or references unknown data.
   */
  restoreSnapshot(snapshot) {
    if (!snapshot || !snapshot.novelId) {
      throw new Error('Cannot restore progress without a novelId.');
    }

    const novel = this.findNovel(snapshot.novelId);

    if (!novel) {
      throw new Error(`Novel "${snapshot.novelId}" was not found.`);
    }

    const eventMap = this.buildEventMap(novel);
    const currentEventId = normalizeText(snapshot.currentEventId);

    if (currentEventId && !eventMap.has(currentEventId)) {
      throw new Error(`Snapshot event "${currentEventId}" was not found.`);
    }

    this.session = {
      novel,
      eventMap,
      currentEventId: currentEventId || null,
      pendingChoices: clonePlain(snapshot.pendingChoices ?? []),
      awaitingChoice: Boolean(snapshot.awaitingChoice),
      history: clonePlain(snapshot.history ?? []),
      selectedChoices: clonePlain(snapshot.selectedChoices ?? []),
      playedPath: clonePlain(snapshot.playedPath ?? []),
      activeCharacters: clonePlain(snapshot.activeCharacters ?? []),
      characterAppearanceData: clonePlain(snapshot.characterAppearanceData ?? snapshot.characterPrefabData ?? null),
      activeAnimation: null,
      biasMarkers: clonePlain(snapshot.biasMarkers ?? []),
      completed: Boolean(snapshot.completed),
      outcome: clonePlain(snapshot.outcome ?? null),
      error: clonePlain(snapshot.error ?? null),
      redoChoiceCheckpoint: clonePlain(snapshot.redoChoiceCheckpoint ?? null)
    };
    this.characterMap = this.buildCharacterMap(novel);

    if (this.session.completed) {
      this.session.currentEventId = null;
    }

    return this.getState();
  }

  /**
   * Stores generated character appearance data in the active story session.
   *
   * @param {object|null} appearanceData Prepared character appearance envelope.
   * @returns {object} Current story state.
   */
  setCharacterAppearanceData(appearanceData) {
    this.assertActiveNovel();
    this.session.characterAppearanceData = clonePlain(appearanceData ?? null);

    return this.getState();
  }
  /**
   * Creates a serializable snapshot of the active story session.
   *
   * @returns {object} Snapshot suitable for persistence.
   * @throws {Error} When no novel is active.
   */
  getSnapshot() {
    this.assertActiveNovel();

    return this.createSnapshotPayload();
  }

  /**
   * Creates a serializable snapshot from the active session.
   *
   * @returns {object} Snapshot suitable for persistence.
   */
  createSnapshotPayload() {
    return {
      novelId: this.session.novel.id,
      currentEventId: this.session.currentEventId,
      pendingChoices: clonePlain(this.session.pendingChoices),
      awaitingChoice: this.session.awaitingChoice,
      history: clonePlain(this.session.history),
      selectedChoices: clonePlain(this.session.selectedChoices),
      playedPath: clonePlain(this.session.playedPath),
      activeCharacters: clonePlain(this.session.activeCharacters),
      characterAppearanceData: clonePlain(this.session.characterAppearanceData),
      biasMarkers: clonePlain(this.session.biasMarkers),
      completed: this.session.completed,
      outcome: clonePlain(this.session.outcome),
      error: clonePlain(this.session.error),
      redoChoiceCheckpoint: clonePlain(this.session.redoChoiceCheckpoint)
    };
  }

  /**
   * Returns whether the latest selected choice can be restored.
   *
   * @returns {boolean} True when a redo checkpoint is available.
   */
  canRedoLastChoice() {
    return Boolean(
      this.session.novel &&
      this.session.redoChoiceCheckpoint &&
      this.session.selectedChoices.length > 0 &&
      !this.session.completed
    );
  }

  /**
   * Restores the active session to the latest choice checkpoint.
   *
   * @returns {object} Current story state after restoring, or unchanged state.
   */
  restoreLastChoiceForRedo() {
    this.assertActiveNovel();

    if (!this.canRedoLastChoice()) {
      return this.getState();
    }

    const checkpoint = clonePlain(this.session.redoChoiceCheckpoint);

    return this.restoreSnapshot({
      ...checkpoint,
      redoChoiceCheckpoint: null
    });
  }

  /**
   * Returns the full public story state for screens and components.
   *
   * @returns {object} Current story state.
   */
  getState() {
    return {
      novel: this.getCurrentNovel(),
      currentEventId: this.session.currentEventId,
      currentEvent: this.getCurrentEvent(),
      dialog: this.getDialog(),
      choices: this.getChoices(),
      awaitingChoice: this.session.awaitingChoice,
      pendingChoices: clonePlain(this.session.pendingChoices),
      history: clonePlain(this.session.history),
      selectedChoices: clonePlain(this.session.selectedChoices),
      playedPath: clonePlain(this.session.playedPath),
      activeCharacters: clonePlain(this.session.activeCharacters),
      characterAppearanceData: clonePlain(this.session.characterAppearanceData),
      activeAnimation: clonePlain(this.session.activeAnimation),
      biasMarkers: clonePlain(this.session.biasMarkers),
      completed: this.session.completed,
      outcome: clonePlain(this.session.outcome),
      error: clonePlain(this.session.error),
      canRedoLastChoice: this.canRedoLastChoice()
    };
  }

  /**
   * Returns all loaded novels as cloned screen-safe objects.
   *
   * @returns {Array<object>} Available novels.
   */
  getAvailableNovels() {
    return this.novels.map(novel => clonePlain(novel));
  }

  /**
   * Returns the currently active novel.
   *
   * @returns {object|null} Active novel or null when no session exists.
   */
  getCurrentNovel() {
    if (!this.session.novel) {
      return null;
    }

    return clonePlain(this.session.novel);
  }

  /**
   * Returns the current raw story event.
   *
   * @returns {object|null} Current event or null when none is active.
   */
  getCurrentEvent() {
    if (!this.session.currentEventId) {
      return null;
    }

    return clonePlain(this.session.eventMap.get(this.session.currentEventId) ?? null);
  }

  /**
   * Returns the current dialog payload when the active event is visible dialog.
   *
   * @returns {object|null} Dialog data for the UI or null.
   */
  getDialog() {
    const event = this.session.eventMap.get(this.session.currentEventId);

    if (!event || event.eventType !== NOVEL_EVENT_TYPES.SHOW_MESSAGE || !event.show) {
      return null;
    }

    const text = normalizeText(event.text);

    if (!text) {
      return null;
    }

    return {
      eventId: event.id,
      text,
      character: event.character,
      characterName: this.getCharacterName(event.character),
      waitForUserConfirmation: event.waitForUserConfirmation,
      expressionType: event.expressionType ?? 0
    };
  }

  /**
   * Clears transient event-triggered character animation state.
   *
   * @returns {object} Current story state.
   */
  clearActiveAnimation() {
    this.session.activeAnimation = null;

    return this.getState();
  }

  /**
   * Returns currently available choices when the story is waiting for input.
   *
   * @returns {Array<object>} Pending choices.
   */
  getChoices() {
    if (!this.session.awaitingChoice) {
      return [];
    }

    return clonePlain(this.session.pendingChoices);
  }

  /**
   * Alias for getChoices kept for compatibility with option-based callers.
   *
   * @returns {Array<object>} Pending choices.
   */
  getOptions() {
    return this.getChoices();
  }

  /**
   * Resolves a character id to a display name.
   *
   * @param {string|number|null} characterId Character id from a story event.
   * @returns {string} Display name.
   */
  getCharacterName(characterId) {
    if (hasOwn(SPECIAL_CHARACTER_NAMES, characterId)) {
      return SPECIAL_CHARACTER_NAMES[characterId];
    }

    return this.characterMap[characterId] ?? `Char ${characterId}`;
  }

  /**
   * Returns the played event and choice history.
   *
   * @returns {Array<object>} Session history entries.
   */
  getHistory() {
    return clonePlain(this.session.history);
  }

  /**
   * Returns choices selected during the active session.
   *
   * @returns {Array<object>} Selected choice records.
   */
  getSelectedChoices() {
    return clonePlain(this.session.selectedChoices);
  }

  /**
   * Returns the current completion outcome.
   *
   * @returns {object|null} Outcome metadata or null.
   */
  getOutcome() {
    return clonePlain(this.session.outcome);
  }

  /**
   * Returns the current recoverable session error.
   *
   * @returns {{ok: false, message: string, details: string}|null} Error result or null.
   */
  getError() {
    return clonePlain(this.session.error);
  }

  /**
   * Checks whether the active session is complete.
   *
   * @returns {boolean} True when completed.
   */
  isComplete() {
    return this.session.completed;
  }

  /**
   * Alias for isComplete kept for compatibility.
   *
   * @returns {boolean} True when completed.
   */
  isDone() {
    return this.isComplete();
  }

  /**
   * Finds a loaded novel by id, exact title, partial title, or default fallback.
   *
   * @param {string|number|null|undefined} query Novel lookup value.
   * @returns {object|null} Matching novel or null.
   */
  findNovel(query) {
    if (!this.novels.length) {
      return null;
    }

    if (query === undefined || query === null || query === '') {
      return this.novels[0];
    }

    const normalizedQuery = normalizeText(query).toLowerCase();

    return this.novels.find(novel => novel.id === normalizeId(query))
      ?? this.novels.find(novel => novel.title.toLowerCase() === normalizedQuery)
      ?? this.novels.find(novel => novel.title.toLowerCase().includes(normalizedQuery))
      ?? null;
  }

  /**
   * Builds a map of story events keyed by event id.
   *
   * @param {object} novel Normalized novel.
   * @returns {Map<string, object>} Event lookup map.
   * @throws {Error} When duplicate event ids are found.
   */
  buildEventMap(novel) {
    const eventMap = new Map();

    for (const event of novel.novelEvents) {
      if (eventMap.has(event.id)) {
        throw new Error(`Duplicate event id "${event.id}" in novel "${novel.title || novel.id}".`);
      }

      eventMap.set(event.id, event);
    }

    return eventMap;
  }

  /**
   * Finds the best starting event for a novel.
   *
   * @param {object} novel Normalized novel.
   * @returns {string|null} Root event id or null.
   */
  findRootEventId(novel) {
    const incoming = new Set();

    for (const event of novel.novelEvents) {
      if (event.nextId) {
        incoming.add(event.nextId);
      }

      if (event.onChoice) {
        incoming.add(event.onChoice);
      }
    }

    return novel.novelEvents.find(event => !incoming.has(event.id))?.id
      ?? novel.novelEvents[0]?.id
      ?? null;
  }

  /**
   * Builds a lookup from story character ids to configured character data.
   *
   * @param {object} novel Normalized novel.
   * @returns {object} Character id to character metadata map.
   */
  buildCharacterMap(novel) {
    const characterIds = [...new Set(novel.novelEvents.map(event => event.character))]
      .filter(characterId => characterId !== null && !hasOwn(SPECIAL_CHARACTER_NAMES, characterId))
      .sort((a, b) => Number(a) - Number(b));

    return characterIds.reduce((map, characterId, index) => {
      if (novel.characters[index]) {
        map[characterId] = novel.characters[index];
      }

      return map;
    }, {});
  }

  /**
   * Resolves a selected choice by index, option id, event id, target id, or label.
   *
   * @param {Array<object>} choices Available choices.
   * @param {string|number} optionId Selection identifier.
   * @returns {{choice: object, index: number}|null} Resolved choice and index.
   */
  resolveChoice(choices, optionId) {
    if (Number.isInteger(optionId)) {
      const choice = choices[optionId];

      return choice ? { choice, index: optionId } : null;
    }

    const normalizedOptionId = normalizeText(optionId);
    const index = choices.findIndex(choice =>
      choice.optionId === normalizedOptionId ||
      choice.eventId === normalizedOptionId ||
      choice.targetId === normalizedOptionId ||
      choice.label === normalizedOptionId
    );

    if (index === -1) {
      return null;
    }

    return { choice: choices[index], index };
  }

  /**
   * Applies side effects from one story event to the active session state.
   *
   * @param {object} event Normalized story event.
   * @returns {void}
   */
  applyEventState(event) {
    if (hasEventAnimation(event)) {
      this.session.activeAnimation = createEventAnimation(event);
    }

    if (event.eventType === NOVEL_EVENT_TYPES.ADD_CHOICE) {
      this.session.pendingChoices.push({
        optionId: event.id,
        eventId: event.id,
        label: normalizeText(event.text || event.onChoice || `Option ${this.session.pendingChoices.length + 1}`),
        targetId: event.onChoice,
        nextId: event.nextId,
        showAfterSelection: event.show,
        waitForUserConfirmation: event.waitForUserConfirmation
      });
    }

    if (event.eventType === NOVEL_EVENT_TYPES.CHARACTER_JOIN && event.character !== null) {
      const characterId = String(event.character);

      if (!this.session.activeCharacters.includes(characterId)) {
        this.session.activeCharacters.push(characterId);
      }
    }

    if (event.eventType === NOVEL_EVENT_TYPES.CHARACTER_EXIT) {
      const characterId = String(event.character ?? '');

      if (!characterId || characterId === '0') {
        this.session.activeCharacters = [];
        return;
      }

      this.session.activeCharacters = this.session.activeCharacters.filter(id => id !== characterId);
    }

    if (event.eventType === NOVEL_EVENT_TYPES.MARK_BIAS && normalizeText(event.relevantBias)) {
      this.session.biasMarkers.push({
        eventId: event.id,
        bias: normalizeText(event.relevantBias)
      });
    }
  }

  /**
   * Stores a recoverable choice-selection error on the session.
   *
   * @param {string} message User-facing error message.
   * @param {string} [details=''] Technical details.
   * @returns {object} Current story state including the error.
   */
  setChoiceError(message, details = '') {
    this.session.error = this.createError(message, details);

    return this.getState();
  }

  /**
   * Clears the current recoverable choice-selection error.
   *
   * @returns {void}
   */
  clearChoiceError() {
    this.session.error = null;
  }

  /**
   * Public wrapper for novel normalization, mainly used by tests.
   *
   * @param {object} novel Raw novel.
   * @param {number} [index=0] Position in the source list.
   * @returns {object|null} Normalized novel or null.
   */
  normalizeNovel(novel, index = 0) {
    return normalizeNovel(novel, index);
  }

  /**
   * Public wrapper for event normalization, mainly used by tests.
   *
   * @param {object} event Raw story event.
   * @returns {object} Normalized event.
   */
  normalizeEvent(event) {
    return normalizeEvent(event);
  }

  /**
   * Public wrapper for id normalization, mainly used by tests.
   *
   * @param {unknown} value Raw id value.
   * @returns {string} Normalized id.
   */
  normalizeId(value) {
    return normalizeId(value);
  }

  /**
   * Public wrapper for text normalization, mainly used by tests.
   *
   * @param {unknown} value Raw text value.
   * @param {string} [fallback=''] Fallback for empty values.
   * @returns {string} Normalized text.
   */
  normalizeText(value, fallback = '') {
    return normalizeText(value, fallback);
  }

  /**
   * Public wrapper for color normalization, mainly used by tests.
   *
   * @param {string|object|null|undefined} value Raw CSS string or Unity color object.
   * @returns {string} CSS color value or empty string.
   */
  normalizeColor(value) {
    return normalizeColor(value);
  }

  /**
   * Public wrapper for Unity color channel normalization, mainly used by tests.
   *
   * @param {number} value Color channel in the 0..1 range.
   * @returns {number} Color channel in the 0..255 range.
   */
  normalizeColorChannel(value) {
    return normalizeColorChannel(value);
  }

  /**
   * Creates the common screen-friendly error result.
   *
   * @param {string} message User-facing message.
   * @param {string} details Technical details.
   * @returns {{ok: false, message: string, details: string}}
   */
  createError(message, details = '') {
    return {
      ok: false,
      message,
      details
    };
  }

  /**
   * Ensures that a novel session has been started.
   *
   * @returns {void}
   * @throws {Error} When no novel is active.
   */
  assertActiveNovel() {
    if (!this.session.novel) {
      throw new Error('No novel has been started.');
    }
  }
}
