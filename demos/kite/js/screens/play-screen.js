import '../components/import-access.js';
import { NovelService, NOVEL_EVENT_TYPES } from '../services/novel-service.js';
import { SceneService } from '../services/scene-service.js';
import { SettingsService } from '../services/settings-service.js';
import StorageService from '../services/storage-service.js';
import SoundService from "../services/sound-service.js";
import { VerticalSnapDragController } from '../utils/vertical-snap-drag-controller.js';
import { ResultService } from '../services/result-service.js';
import { getCurrentAppScale } from '../utils/app-root-scaler.js';
import { SpeechService } from '../services/speech-service.js';

const PLAYER_BUBBLE_COMPLETION_PAUSE = 700;
const PLAY_DIALOG_AREA_HEIGHT = '45%';
const INTRO_NOVEL_ID = '13';
let playScreenAnimationSequence = 0;
const hasPlayedSceneLoad = false;

/**
 * Creates a mount-scoped animation key for dialog entrance/typewriter state.
 *
 * @returns {string} Unique animation scope for a play-screen render flow.
 */
function createPlayScreenAnimationScope() {
  playScreenAnimationSequence += 1;
  return `play-screen-${playScreenAnimationSequence}`;
}

/**
 * Page-level Web Component for the visual novel play route.
 *
 * The screen owns the route-to-service wiring for the play flow. It receives a
 * normalized `novelId` from the router, asks `NovelService` to load and start
 * the story, and passes prepared state into dedicated play UI components.
 */
export class PlayScreen extends HTMLElement {
  /**
   * Initializes the PlayScreen instance, sets up necessary services,
   * binds event handlers, and establishes the initial internal state.
   */
  constructor() {
    super();
    this.abortController = new AbortController();
    this.router = null;
    this.routeParams = {};
    this.novelService = new NovelService();
    this.sceneService = new SceneService();
    this.settingsService = new SettingsService();
    this.animationScope = createPlayScreenAnimationScope();
    this.state = null;
    this.sceneData = null;
    this.visualStage = null;
    this.isDialogTyping = false;
    this.dragController = null;
    this.lastDragAt = 0;
    this.choiceRevealTimer = null;
    this.isRevealingSelectedChoice = false;

    // Overlay state manager to prevent UI flickering and block background clicks
    this.currentOverlay = null;

    this.showRedoChoicePopup = false;
    this.handleAdvance = this.handleAdvance.bind(this);
    this.handleChoiceSelected = this.handleChoiceSelected.bind(this);
    this.handleRedoChoiceRequested = this.handleRedoChoiceRequested.bind(this);
    this.handleRedoChoiceCancelled = this.handleRedoChoiceCancelled.bind(this);
    this.handleRedoChoiceConfirmed = this.handleRedoChoiceConfirmed.bind(this);
    this.handleDialogTextCompleted = this.handleDialogTextCompleted.bind(this);
    this.handleDialogTypingStart = this.handleDialogTypingStart.bind(this);
    this.handleDialogTypingComplete = this.handleDialogTypingComplete.bind(this);
    this.handleScreenClick = this.handleScreenClick.bind(this);
    this.resultService = new ResultService();
    this.hasSavedResult = false;
    this.speechService = new SpeechService(this.settingsService);
    this.currentSpokenEventId = null;
    this.isTtsSpeaking = false;
  }

  /**
   * Lifecycle method invoked when the element is appended to the DOM.
   * Sets up global event listeners and triggers the initial start sequence.
   */
  connectedCallback() {
    this.classList.add('cursor-default');

    this.handleKeyDown = (event) => {
      // Developer shortcut for manually triggering the resume prompt
      if (event.shiftKey && event.key.toLowerCase() === 'r') {
        event.preventDefault();
        this.renderResumePrompt(this.routeParams?.novelId, "mock_test_data");
      }
    };
    document.addEventListener('keydown', this.handleKeyDown);

    this.start();

    this.playSceneLoadOnce();
  }

  /**
   * Cleans up drag and delayed-choice timers when the screen is unmounted.
   *
   * @returns {void}
   */
  disconnectedCallback() {
    document.removeEventListener('keydown', this.handleKeyDown);

    this.detachDialogDrag();
    this.clearChoiceRevealTimer();
    this.clearOverlay();

    this.speechService.stop();
    this.isTtsSpeaking = false;
    this.currentSpokenEventId = null;

    this.abortController.abort();
    SoundService.stopAll();
  }

  /**
   * Cleans up sound issue by only playing it, once DOM interaction works.
   *
   */
  playSceneLoadOnce() {
    if (this.hasPlayedSceneLoad) return;

    this.hasPlayedSceneLoad = true;

    requestAnimationFrame(() => {
      if (this.abortController.signal.aborted) {
        return;
      }
      SoundService.play('sceneLoad');
    });

    this.speechService.stop();
    this.isTtsSpeaking = false;
    this.currentSpokenEventId = null;
  }

  /**
   * Asynchronously begins the novel session. Fetches the novel data,
   * advances to the first interaction, and checks for existing saved progress.
   * * @returns {Promise<void>}
   */
  async start() {
    const novelId = this.routeParams?.novelId;

    this.error = null;
    this.isLoading = true;
    this.renderLoading();

    const result = await this.novelService.loadNovel(novelId);
    this.isLoading = false;

    if (!result.ok) {
      this.error = result;
      this.renderError(result);
      return;
    }

    try {
      this.state = this.novelService.startNovel(result.novel.id);
      this.state = this.advanceToNextInteractionWithSounds(this.state);
      this.handleCompletionIfNeeded();
      this.prepareSceneData({ syncAppearanceData: true });
      this.render();

      // Check for existing progress
      const rawSaveData = StorageService.get(`kite_save_${result.novel.id}`);
      // Safely read session flag using StorageService
      const autoResumeFlag = StorageService.getSession('kite_auto_resume');

      if (rawSaveData) {
        if (autoResumeFlag === String(result.novel.id)) {
          // 1. Clear the breadcrumb safely so it doesn't fire again
          StorageService.removeSession('kite_auto_resume');

          // 2. Silently restore the snapshot without the prompt
          const snapshot = JSON.parse(rawSaveData);
          this.state = this.novelService.restoreSnapshot(snapshot);
          this.render();
        } else {
          // 3. Otherwise, show the standard prompt
          this.renderResumePrompt(result.novel.id, rawSaveData);
        }
      }
    } catch (error) {
      this.error = {
        message: 'Visual novel could not be started.',
        details: error?.message ?? String(error)
      };
      this.renderError(this.error);
    }
  }

  // --- OVERLAY MANAGEMENT SYSTEM ---

  /**
   * Mounts a new overlay element onto the screen, ensuring it sits above all other content.
   * @param {HTMLElement} element The DOM element to be displayed as an overlay.
   */
  setOverlay(element) {
    this.clearOverlay();
    this.currentOverlay = element;

    // Safety Net: Force the overlay to cover the whole screen and sit on top
    this.currentOverlay.style.position = 'absolute';
    this.currentOverlay.style.top = '0';
    this.currentOverlay.style.left = '0';
    this.currentOverlay.style.width = '100%';
    this.currentOverlay.style.height = '100%';
    this.currentOverlay.style.zIndex = '9999';

    this.appendChild(element);
  }

  /**
   * Removes the currently active overlay from the DOM and clears the reference.
   */
  clearOverlay() {
    if (this.currentOverlay) {
      this.currentOverlay.remove();
      this.currentOverlay = null;
    }
  }

  /**
   * Instantiates the pause menu overlay and routes exit actions.
   */
  renderPauseOverlay() {
    const overlay = document.createElement('pause-overlay');
    const novelColor = this.state?.novel?.color || '#281b40';
    overlay.style.setProperty('--pause-fill', novelColor);

    overlay.addEventListener('resume-requested', () => {
      this.clearOverlay();
    });

    overlay.addEventListener('exit-requested', (event) => {
      const action = event.detail?.type;
      const novelId = this.routeParams?.novelId;

      this.clearOverlay();

      if (action === 'exit') {
        this.saveProgress();
        this.router?.navigate('/library');
      }
      else if (action === 'abort') {
        StorageService.remove(`kite_save_${novelId}`);
        this.router?.navigate('/library');
      }
      else if (action === 'finish') {
        const snapshot = this.novelService.getSnapshot();

        let preparedHistory = this.prepareResultHistory(snapshot);

        preparedHistory.push({
          type: 'dialog',
          text: 'Das Gespräch wurde vorzeitig beendet.',
          speaker: '',
          biases: []
        });

        const sessionId = this.resultService.saveResult({
          novelId: this.routeParams?.novelId,
          novelTitle: this.state?.novel?.title,
          history: preparedHistory
        });

        StorageService.clearKiteSave(this.routeParams?.novelId);

        this.router?.navigate(`/results/${sessionId}`);
      }
    });

    this.setOverlay(overlay);
  }

  /**
   * Generates the prompt allowing users to restore previous progress or restart.
   * @param {string|number} novelId The ID of the currently loaded novel.
   * @param {string} rawSaveData The serialized JSON string representing the saved state.
   */
  renderResumePrompt(novelId, rawSaveData) {
    const prompt = document.createElement('resume-novel');
    const novelColor = this.state?.novel?.color || '#1a2035';
    prompt.style.setProperty('--pause-fill', novelColor);

    prompt.addEventListener('resume-selected', () => {
      this.clearOverlay();
      if (rawSaveData !== "mock_test_data") {
        const snapshot = JSON.parse(rawSaveData);
        this.state = this.novelService.restoreSnapshot(snapshot);
        this.render();
      }
    });

    prompt.addEventListener('restart-selected', () => {
      this.clearOverlay();
      StorageService.remove(`kite_save_${novelId}`);
    });

    this.setOverlay(prompt);
  }

  // --- RESULT HISTORY & COMPLETION ---

  /**
   * Transforms the raw NovelService snapshot into a simplified,
   * UI- and storage-friendly history format.
   *
   * Converts dialog events and player choices into a linear list,
   * while correctly attaching bias markers to the corresponding
   * preceding dialog entries.
   *
   * @param {object} snapshot Snapshot returned by NovelService.
   * @returns {Array<object>} Prepared history entries containing dialogs,
   * choices, and associated biases.
   */
  prepareResultHistory(snapshot) {
    const history = snapshot.history || [];
    const biasMarkers = snapshot.biasMarkers || [];

    const result = [];
    let lastDialog = null;

    history.forEach(step => {
      if (
        step.eventType === NOVEL_EVENT_TYPES.SHOW_MESSAGE &&
        step.text?.trim()
      ) {
        const resolvedCharacterName = step.characterName ?? this.novelService.getCharacterName?.(step.character);
        const entry = {
          type: 'dialog',
          text: step.text,
          character: step.character,
          biases: []
        };

        if (this.shouldPersistDialogSpeaker(step.character, resolvedCharacterName)) {
          entry.characterName = resolvedCharacterName;
        }

        result.push(entry);
        lastDialog = entry;
      }

      else if (step.type === 'choice') {
        result.push({
          type: 'choice',
          label: step.label
        });
      }

      const matchingBiases = biasMarkers.filter(
        b => b.eventId === step.eventId
      );

      if (matchingBiases.length && lastDialog) {
        matchingBiases.forEach(b => {
          lastDialog.biases.push(b.bias);
        });
      }
    });

    return result;
  }

  /**
   * Starts text-to-speech for the current dialog when appropriate.
   *
   * @returns {void}
   */
  handleTtsForCurrentState() {
    if (!this.speechService.isSupported() || !this.speechService.isEnabled()) return;

    // Wait until the selected player choice bubble has finished revealing before
    // reading the next NPC line, so dialogue is spoken in chronological order.
    if (this.isRevealingSelectedChoice) return;

    const currentEventId = this.state?.dialog?.eventId;

    if (currentEventId && this.currentSpokenEventId === currentEventId) {
      return;
    }

    if (this.state?.dialog && !this.state.awaitingChoice) {
      const text = this.state.dialog.text;
      if (!text?.trim()) return;

      this.currentSpokenEventId = currentEventId;
      this.isTtsSpeaking = true;

      this.speechService.speakAsync(text).then(() => {
        this.isTtsSpeaking = false;
        this.advanceAfterSpeech(currentEventId);
      });

      return;
    }

    if (this.state?.awaitingChoice && Array.isArray(this.state.choices)) {

      if (this.currentSpokenEventId === 'choices') {
        return;
      }

      this.currentSpokenEventId = 'choices';
      this.isTtsSpeaking = true;

      const intro = "Folgende Antwortmöglichkeiten stehen dir zur Verfügung.";

      const options = this.state.choices
        .map((c, i) => {
          const label =
            i === 0 ? "Erste Option" :
              i === 1 ? "Zweite Option" :
                i === 2 ? "Dritte Option" :
                  i === 3 ? "Vierte Option" :
                    `Option ${i + 1}`;

          return `${label}: ${c.label}`;
        })
        .join(". ");

      const fullText = `${intro} ${options}`;

      this.speechService.speakAsync(fullText).then(() => {
        this.isTtsSpeaking = false;
      });

      return;
    }

  }

  /**
   * Continues to the next dialog interaction once a spoken line has finished.
   *
   * This keeps the visual novel auto-advancing while ensuring the next dialog
   * bubble only pops up after its predecessor's text-to-speech has completed.
   * It bails out if playback was interrupted (e.g. the user tapped to stop TTS,
   * picked a choice, or the story state moved on) so no line is skipped.
   *
   * @param {string} spokenEventId Event id of the dialog that was just spoken.
   * @returns {void}
   */
  advanceAfterSpeech(spokenEventId) {
    if (this.currentSpokenEventId !== spokenEventId) {
      return;
    }

    if (this.isRevealingSelectedChoice) {
      return;
    }

    if (!this.state?.dialog || this.state.awaitingChoice || this.state.completed || this.state.error) {
      return;
    }

    if (String(this.state.dialog.eventId ?? '') !== String(spokenEventId ?? '')) {
      return;
    }

    this.handleAdvance();
  }

  /**
   * Returns whether story advancement should wait for TTS to finish.
   *
   * @returns {boolean}
   */
  shouldGateAdvanceOnTts() {
    return this.speechService.isSupported() && this.speechService.isEnabled();
  }

  /**
   * Returns whether a resolved dialog speaker name should be persisted into the
   * stored archive history instead of letting archive-item use its built-in
   * `Du` / `Info` fallbacks.
   *
   * @param {string|number|null|undefined} character Character id from history.
   * @param {string|undefined} characterName Resolved display name.
   * @returns {boolean}
   */
  shouldPersistDialogSpeaker(character, characterName) {
    const normalizedCharacter = String(character ?? '');
    const normalizedName = String(characterName ?? '').trim();

    if (!normalizedName) {
      return false;
    }

    if (normalizedCharacter === '1') {
      return false;
    }

    if (normalizedCharacter === '0' || normalizedCharacter === '2' || normalizedCharacter === '3' || normalizedCharacter === '4') {
      return false;
    }

    return true;
  }

  /**
   * Finds the bias associated with a specific event ID.
   *
   * Searches through the provided bias markers and returns the
   * corresponding bias value if a matching event is found.
   *
   * @param {string} eventId Event ID to look up.
   * @param {Array<object>} biasMarkers List of bias marker objects.
   * @returns {string|null} The associated bias, or null if none exists.
   */
  findBiasForEvent(eventId, biasMarkers = []) {
    const marker = biasMarkers.find(b => b.eventId === eventId);
    return marker ? marker.bias : null;
  }

  /**
   * Handles the transition from an active play session to a completed result.
   *
   * When the novel state is marked as completed, this method:
   * - treats the intro novel as a one-app-start gate and returns to the library,
   * - prepares the final dialog and choice history (including biases),
   * - persists the completed session via ResultService,
   * - clears the temporary Kite save to prevent resuming a finished run,
   * - and navigates to the results screen.
   *
   * The intro novel is intentionally excluded from result persistence because
   * it is onboarding, not a completed user playthrough.
   *
   * Ensures that completion logic is executed only once per session.
   *
   * @returns {void}
   */
  handleCompletionIfNeeded() {
    if (!this.state?.completed || this.hasSavedResult) {
      return;
    }

    this.hasSavedResult = true;

    if (this.isIntroNovel()) {
      StorageService.setSession(StorageService.KEYS.INTRO_PLAYED, 'true');
      StorageService.clearKiteSave(this.routeParams?.novelId);
      this.router?.navigate('/library');
      return;
    }

    const snapshot = this.novelService.getSnapshot();

    const preparedHistory = this.prepareResultHistory(snapshot);

    const sessionId = this.resultService.saveResult({
      novelId: this.routeParams?.novelId,
      novelTitle: this.state?.novel?.title,
      history: preparedHistory
    });

    StorageService.clearKiteSave(this.routeParams?.novelId);

    this.router?.navigate(`/results/${sessionId}`);
  }

  /**
   * Advances the active story from the current dialog event to the next.
   *
   * @param {object} [options] Advance options.
   * @param {boolean} [options.force=false] Skip past active TTS when the user
   *   intentionally advances (e.g. tap to skip), but keep auto-advance blocked
   *   until speech has finished.
   * @returns {void}
   */
  handleAdvance({ force = false } = {}) {
    const previousState = this.state;
    if (!force && this.shouldGateAdvanceOnTts() &&
      (this.isTtsSpeaking || this.speechService.isSpeaking())) {
      return;
    }

    this.speechService.stop();
    this.isTtsSpeaking = false;
    this.currentSpokenEventId = null;

    this.novelService.clearActiveAnimation?.();
    this.setDialogTyping(null);

    this.state = this.novelService.advance();

    if (!this.state.awaitingChoice && !this.state.completed) {
      this.state = this.advanceToNextInteractionWithSounds(previousState);
    } else {
      this.playNovelSounds(previousState, this.state);
    }

    this.handleCompletionIfNeeded();
    this.prepareSceneData({ syncAppearanceData: true });
    this.render();
  }

  /**
   * Applies a selected choice and reveals the player bubble before the next NPC dialog.
   * * @param {CustomEvent} event The custom event containing the chosen option's ID.
   */
  handleChoiceSelected(event) {
    if (this.abortController.signal.aborted) {
      return;
    }
    SoundService.stopAll();
    SoundService.play('textPopup1');
    this.speechService.stop();
    this.isTtsSpeaking = false;
    this.currentSpokenEventId = null;
    this.clearChoiceRevealTimer();
    this.novelService.clearActiveAnimation?.();
    this.setDialogTyping(null);
    this.showRedoChoicePopup = false;
    this.state = this.novelService.chooseOption(event.detail?.optionId);

    if (this.state.error) {
      this.prepareSceneData({ syncAppearanceData: true });
      this.render();
      return;
    }

    this.isRevealingSelectedChoice = true;
    this.saveProgress();
    this.render();
  }

  /**
   * Opens the redo confirmation popup for the latest selected choice.
   *
   * @param {CustomEvent} event redo-choice-requested event.
   * @returns {void}
   */
  handleRedoChoiceRequested(event) {
    event?.stopPropagation?.();

    if (!this.canOpenRedoChoicePopup()) {
      return;
    }

    this.clearChoiceRevealTimer();
    this.setDialogTyping(null);
    this.showRedoChoicePopup = true;
    this.render();
  }

  /**
   * Closes the redo popup without changing story state or storage.
   *
   * @param {CustomEvent} event redo-cancelled event.
   * @returns {void}
   */
  handleRedoChoiceCancelled(event) {
    event?.stopPropagation?.();
    this.showRedoChoicePopup = false;
    this.render();
  }

  /**
   * Restores the story to the latest choice point for a replacement choice.
   *
   * @param {CustomEvent} event redo-confirmed event.
   * @returns {void}
   */
  handleRedoChoiceConfirmed(event) {
    event?.stopPropagation?.();
    this.clearChoiceRevealTimer();
    this.setDialogTyping(null);
    this.isRevealingSelectedChoice = false;
    this.showRedoChoicePopup = false;
    this.animationScope = createPlayScreenAnimationScope();
    this.state = this.novelService.restoreLastChoiceForRedo();
    this.prepareSceneData({ syncAppearanceData: true });
    this.saveProgress();
    this.render();
  }

  /**
   * Returns whether the redo confirmation can be opened in the current UI state.
   *
   * @returns {boolean}
   */
  canOpenRedoChoicePopup() {
    return this.novelService.canRedoLastChoice?.() === true &&
      this.state?.awaitingChoice === true &&
      Array.isArray(this.state?.choices) &&
      this.state.choices.length > 0 &&
      !this.isRevealingSelectedChoice &&
      !this.isDialogTyping;
  }

  /**
   * Continues after the selected player choice bubble finishes typewriting.
   *
   * @returns {void}
   */
  handleDialogTextCompleted() {
    if (this.isRevealingSelectedChoice) {
      if (this.isTtsSpeaking) return;
      this.scheduleNextInteractionAfterChoice();
    }
  }

  /**
   * Tracks which character is currently typing text for mouth animation.
   *
   * @param {CustomEvent} event Dialog typing lifecycle event.
   * @returns {void}
   */
  handleDialogTypingStart(event) {
    if (this.abortController.signal.aborted) {
      return;
    }
    SoundService.play('textPopup1');
    this.setDialogTyping(event.detail?.character ?? null);
  }

  /**
   * Clears speaking state when dialog typewriting completes.
   *
   * @returns {void}
   */
  handleDialogTypingComplete() {
    this.setDialogTyping(null);
  }

  /**
   * Stores the active speaking character and updates the visual scene.
   *
   * @param {string|number|null} characterId Character id that is currently typing.
   * @returns {void}
   */
  setDialogTyping(characterId) {
    const nextValue = characterId !== null && characterId !== undefined
      ? String(characterId)
      : null;

    if (this.isDialogTyping === nextValue) {
      return;
    }

    this.isDialogTyping = nextValue;
    this.updateVisualStageSceneData();
  }

  /**
   * Lets clicks on the play screen advance dialog unless the click came from a
   * choice control, a recent drag, an active overlay, or a typing animation.
   * * @param {Event} event The native DOM click event.
   */
  handleScreenClick(event) {
    // Block background clicks from advancing the story if a menu is open
    if (this.currentOverlay) {
      return;
    }

    if (this.isChoiceClick(event) || this.wasRecentlyDragged()) {
      return;
    }

    if (this.isRevealingSelectedChoice) {
      this.clearChoiceRevealTimer();
      this.skipLatestDialogAnimation();
      this.revealNextInteractionAfterChoice();
      return;
    }

    if (!this.canScreenClickAdvance()) {
      if (this.isTtsSpeaking || this.speechService.isSpeaking()) {
        this.speechService.stop();
        this.isTtsSpeaking = false;
        this.currentSpokenEventId = null;
      }

      return;
    }

    this.skipLatestDialogAnimation();
    this.handleAdvance({ force: true });
  }

  /**
   * Evaluates if the current state allows a general screen click to progress the dialogue.
   * * @returns {boolean} True if the dialogue can be advanced.
   */
  canScreenClickAdvance() {
    return Boolean(this.state?.dialog) &&
      !this.state.awaitingChoice &&
      !this.state.completed &&
      !this.state.error;
  }

  /**
   * Advances story progression to the next visible interaction and plays any
   * novel sound events crossed during the skipped non-interactive events.
   *
   * @param {object|null} previousState Story state before advancing.
   * @returns {object} Story state at the next interaction.
   */
  advanceToNextInteractionWithSounds(previousState) {
    const nextState = this.novelService.advanceToNextInteraction();
    this.playNovelSounds(previousState, nextState);

    return nextState;
  }

  /**
   * Delegates newly reached visual-novel sound events to the shared sound service.
   *
   * @param {object|null} previousState Story state before progression.
   * @param {object|null} nextState Story state after progression.
   * @returns {void}
   */
  playNovelSounds(previousState, nextState) {
    const previousHistoryLength = Array.isArray(previousState?.history)
      ? previousState.history.length
      : 0;
    const nextHistory = Array.isArray(nextState?.history)
      ? nextState.history
      : [];

    nextHistory.slice(previousHistoryLength).forEach(event => {
      this.playNovelSoundEvent(event);
    });
  }

  /**
   * Plays one normalized visual-novel sound event when it contains a clip key.
   *
   * @param {object} event Story history event.
   * @returns {void}
   */
  playNovelSoundEvent(event) {
    if (event?.eventType !== NOVEL_EVENT_TYPES.PLAY_SOUND) {
      return;
    }

    const soundName = String(event.audioClipToPlay ?? '').trim();

    if (!soundName || soundName.toLowerCase() === 'none') {
      return;
    }

    if (this.abortController.signal.aborted) {
      return;
    }
    SoundService.play(soundName);
  }

  /**
   * Determines if a click event originated from a choice interaction element.
   * * @param {Event} event The native DOM event to inspect.
   * @returns {boolean} True if the click path includes a choice component.
   */
  isChoiceClick(event) {
    const path = typeof event.composedPath === 'function'
      ? event.composedPath()
      : [];

    return path.some(element => {
      const tagName = String(element?.tagName ?? '').toLowerCase();

      return tagName === 'choice-list' ||
        tagName === 'choice-button' ||
        tagName === 'redo-choice-popup' ||
        tagName === 'button';
    });
  }

  /**
   * Checks if a drag interaction has occurred recently to prevent accidental clicks.
   * * @returns {boolean} True if the container was dragged within the threshold time.
   */
  wasRecentlyDragged() {
    return Date.now() - this.lastDragAt < 220;
  }

  /**
   * Attempts to skip the typewriter animation of the most recent dialogue box.
   * * @returns {boolean} True if a text animation was successfully skipped.
   */
  skipLatestDialogAnimation() {
    const dialogs = this.querySelectorAll?.('dialog-box');

    if (!dialogs?.length) {
      return false;
    }

    const latestDialog = dialogs[dialogs.length - 1];
    return latestDialog?.skipTextAnimation?.() === true;
  }

  /**
   * Captures the current state machine snapshot and delegates it to the StorageService
   * for persistence across sessions.
   */
  saveProgress() {
    if (!this.novelService || !this.state) return;

    if (this.state) {
      this.prepareSceneData({ syncAppearanceData: true });
    }
    const snapshot = this.novelService.getSnapshot();
    StorageService.setKiteSave(snapshot);
  }

  /**
   * Creates the shared application header for the play screen.
   * The intro novel uses the actions-only mode so users cannot navigate around
   * the mandatory onboarding flow with a back/menu button.
   *
   * @returns {HTMLElement} Configured top bar.
   */
  createTopBar() {
    const bar = document.createElement('top-bar');

    bar.mode = this.isIntroNovel() ? 'actions' : 'back';
    bar.addEventListener('back-requested', () => {
      if (!this.currentOverlay) {
        this.renderPauseOverlay();
      } else {
        this.clearOverlay();
      }
    });

    bar.addEventListener('settings-requested', () => {
      this.saveProgress();
      // Set a temporary flag indicating we are leaving for settings using StorageService
      StorageService.setSession('kite_auto_resume', String(this.routeParams?.novelId));
      this.router?.navigate('/settings');
    });

    bar.addEventListener('legal-requested', () => {
      this.saveProgress();
      // Set a temporary flag indicating we are leaving for legal using StorageService
      StorageService.setSession('kite_auto_resume', String(this.routeParams?.novelId));
      this.router?.navigate('/legal');
    });
    return bar;
  }

  /**
   * Returns whether this play screen is running the mandatory intro novel.
   * The intro route has special completion, persistence, and navigation rules.
   *
   * @returns {boolean}
   */
  isIntroNovel() {
    return String(this.routeParams?.novelId ?? '') === INTRO_NOVEL_ID;
  }

  /**
   * Creates the modal overlay shown when a player confirms a choice redo.
   *
   * @returns {HTMLElement} Configured redo popup.
   */
  createRedoChoicePopup() {
    const popup = document.createElement('redo-choice-popup');
    popup.fontScale = this.settingsService.getSettings().fontSize;
    popup.themeColor = this.getNovelThemeColor();
    popup.addEventListener('redo-cancelled', this.handleRedoChoiceCancelled);
    popup.addEventListener('redo-confirmed', this.handleRedoChoiceConfirmed);

    return popup;
  }

  /**
   * Resolves the active novel color for modal UI.
   *
   * @returns {string} CSS color value.
   */
  getNovelThemeColor() {
    return String(
      this.state?.novel?.color ??
      this.state?.novel?.frameColor ??
      ''
    ).trim() || '#07192d';
  }

  /**
   * Wraps play content below the top bar without including navigation clicks
   * in the story's click-to-advance area.
   *
   * @param {HTMLElement} content Play screen content.
   * @returns {HTMLElement} Full play layout.
   */
  createLayout(content) {
    const layout = document.createElement('div');
    layout.className = 'play-screen__layout relative flex h-full min-h-0 w-full flex-col overflow-hidden';
    layout.append(this.createTopBar(), content);

    if (this.showRedoChoicePopup) {
      layout.append(this.createRedoChoicePopup());
    }

    return layout;
  }

  /**
   * Renders a loading state indicator to the screen during data fetching.
   */
  renderLoading() {
    const overlay = this.currentOverlay;
    this.textContent = '';

    const screen = document.createElement('section');
    screen.className = 'flex min-h-0 flex-1 items-center justify-center bg-slate-50 p-6 text-slate-700';
    screen.textContent = 'Loading...';

    this.appendChild(this.createLayout(screen));
    if (overlay) this.appendChild(overlay);
  }

  /**
   * Renders an error message state to the screen if novel loading fails.
   * * @param {Object} error An object containing the error message and details.
   */
  renderError(error) {
    const overlay = this.currentOverlay;
    this.textContent = '';

    const screen = document.createElement('section');
    screen.className = 'flex min-h-0 flex-1 items-center justify-center bg-slate-50 p-6';

    const title = document.createElement('h1');
    title.className = 'text-2xl font-bold text-slate-900';
    title.textContent = error.message ?? 'Visual novel could not be loaded.';

    const details = document.createElement('p');
    details.className = 'mt-3 max-w-xl text-slate-600';
    details.textContent = error.details ?? '';

    screen.append(title, details);
    this.appendChild(this.createLayout(screen));
    if (overlay) this.appendChild(overlay);
  }

  /**
   * Extracts and formats the currently active dialogue data for rendering.
   * * @returns {Object|null} A mapped object with eventId, text, and characterName, or null.
   */
  prepareDialogData() {
    if (!this.state?.dialog) {
      return null;
    }
    return {
      eventId: this.state.dialog.eventId,
      text: this.state.dialog.text,
      characterName: this.state.dialog.characterName
    };
  }

  /**
   * Retrieves the currently active characters from state and resolves their names.
   * * @returns {Array<Object>} An array of objects representing active character IDs and names.
   */
  prepareCharacterData() {
    const activeCharacters = Array.isArray(this.state?.activeCharacters)
      ? this.state.activeCharacters
      : [];

    return activeCharacters.map(characterId => ({
      id: characterId,
      name: this.resolveCharacterName(characterId)
    }));
  }

  /**
   * Formats the available choices for the current interaction state into UI-ready data.
   * * @returns {Array<Object>} An array of available option records.
   */
  prepareChoiceData() {
    return Array.isArray(this.state?.choices)
      ? this.state.choices.map(choice => ({
        optionId: choice.optionId,
        label: choice.label,
        targetId: choice.targetId
      }))
      : [];
  }

  /**
   * Resolves the display name of a character using their specific character ID.
   * * @param {string|number} characterId The ID of the character to resolve.
   * @returns {string} The resolved name, or a fallback string.
   */
  resolveCharacterName(characterId) {
    const dialog = this.state?.dialog;

    if (String(dialog?.character ?? '') === String(characterId) && dialog?.characterName) {
      return dialog.characterName;
    }

    const characters = this.state?.novel?.characters;
    const character = Array.isArray(characters)
      ? characters.find((item, index) =>
        String(item?.id ?? index) === String(characterId) ||
        String(item) === String(characterId)
      )
      : null;

    if (typeof character === 'string') {
      return character;
    }

    return character?.name ?? `Char ${characterId}`;
  }

  /**
   * Renders the current play state by composing dedicated play components.
   * Rebuilds the DOM tree for the dialogue area based on the novel state.
   */
  render() {
    const shouldKeepDialogPinned = this.isDialogAreaAtBottom();
    this.detachDialogDrag();

    // Preserve any active overlay before clearing the screen
    const overlay = this.currentOverlay;
    this.textContent = '';
    this.visualStage = null;
    this.isDialogTyping = false;
    const sceneData = this.state ? this.sceneData : null;

    const screen = document.createElement('section');
    screen.className = sceneData?.fullHeight
      ? 'play-screen play-screen--story-art relative flex h-full min-h-0 w-full flex-1 cursor-default flex-col overflow-hidden bg-[#07192d] p-4 text-white'
      : 'play-screen relative flex h-full min-h-0 w-full flex-1 cursor-default flex-col overflow-hidden bg-[#07192d] p-4 text-white';
    screen.addEventListener('click', this.handleScreenClick);

    if (!this.state) {
      this.appendChild(this.createLayout(screen));
      if (overlay) this.appendChild(overlay);
      return;
    }

    const visualStage = document.createElement('character-stage');
    visualStage.sceneData = sceneData;
    this.visualStage = visualStage;
    screen.append(visualStage);

    const dialogArea = document.createElement('div');
    dialogArea.className = [
      'play-screen__dialog-area',
      'min-h-0 flex-none overflow-y-auto pr-1'
    ].join(' ');
    this.applyDialogAreaStyles(dialogArea);
    dialogArea.setAttribute('aria-label', 'Dialogverlauf');

    const dialogContent = document.createElement('div');
    dialogContent.className = [
      'play-screen__dialog-content',
      'flex min-h-full w-full flex-col justify-start gap-4'
    ].join(' ');

    const fontScale = this.settingsService.getSettings().fontSize;
    const dialogs = document.createElement('dialog-list');
    dialogs.fontScale = fontScale;
    dialogs.animationScope = this.animationScope;
    dialogs.dialogs = this.getVisibleDialogs();
    dialogs.addEventListener('dialog-advanced', (event) => {
      const isUserTrigger = event.detail?.trigger === 'user';

      if (!isUserTrigger && this.shouldGateAdvanceOnTts() &&
        (this.isTtsSpeaking || this.speechService.isSpeaking())) {
        return;
      }

      this.handleAdvance({ force: isUserTrigger });
    });
    dialogs.addEventListener('redo-choice-requested', this.handleRedoChoiceRequested);
    dialogs.addEventListener('dialog-text-completed', this.handleDialogTextCompleted);
    dialogs.addEventListener('dialog-typing-start', this.handleDialogTypingStart);
    dialogs.addEventListener('dialog-typing-complete', this.handleDialogTypingComplete);
    dialogContent.append(dialogs);

    if (this.state.awaitingChoice) {
      const choices = document.createElement('choice-list');
      choices.fontScale = fontScale;
      choices.choices = this.state.choices;
      choices.addEventListener('choice-selected', this.handleChoiceSelected);
      dialogContent.appendChild(choices);
    }

    if (this.state.error) {
      const error = document.createElement('p');
      error.className = 'rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700';
      error.textContent = this.state.error.message;
      dialogContent.appendChild(error);
    }

    if (this.state.completed) {
      const completed = document.createElement('p');
      completed.className = 'rounded-md border border-teal-200 bg-teal-50 p-3 text-sm font-semibold text-teal-800';
      completed.textContent = 'Abgeschlossen';
      dialogContent.appendChild(completed);
    }

    dialogArea.appendChild(dialogContent);
    screen.appendChild(dialogArea);

    this.appendChild(this.createLayout(screen));

    // Re-attach the active overlay
    if (overlay) this.appendChild(overlay);

    this.scrollDialogToBottomWhenNeeded(shouldKeepDialogPinned);
    this.setupDialogDrag(dialogArea);
    this.handleTtsForCurrentState();
  }

  /**
   * Prepares visual scene data from the current story state.
   *
   * @returns {object} Scene data consumed by intro, Eltern, or story-art components.
   */
  createSceneData() {
    return this.sceneService.createSceneStateFromStory({
      state: this.state,
      speakingCharacterId: this.isDialogTyping,
      getCharacterName: characterId => this.novelService.getCharacterName?.(characterId)
    });
  }

  /**
   * Coordinates scene data preparation and optional story appearance syncing
   * before render consumes the prepared data.
   *
   * @param {object} options Preparation options.
   * @param {boolean} [options.syncAppearanceData=false] Persist generated appearance data into NovelService.
   * @returns {object|null} Prepared scene data, or null when no story state exists.
   */
  prepareSceneData({ syncAppearanceData = false } = {}) {
    if (!this.state) {
      this.sceneData = null;
      return null;
    }

    let sceneData = this.createSceneData();

    if (syncAppearanceData) {
      const syncedState = this.sceneService.syncCharacterAppearanceData(
        this.state.characterAppearanceData ?? null,
        sceneData.characterAppearanceData,
        appearanceData => this.novelService.setCharacterAppearanceData(appearanceData)
      );

      if (syncedState) {
        this.state = syncedState;
        sceneData = this.createSceneData();
      }
    }

    this.sceneData = sceneData;
    return sceneData;
  }

  /**
   * Refreshes scene data without rebuilding the full screen.
   *
   * @returns {void}
   */
  updateVisualStageSceneData() {
    if (this.visualStage) {
      this.visualStage.sceneData = this.prepareSceneData();
    }
  }

  /**
   * Computes the complete chronological list of dialogue messages and choices
   * to be displayed in the history container.
   * * @returns {Array<Object>} The prepared history payload.
   */
  createSceneData() {
    return this.sceneService.createSceneStateFromStory({
      state: this.state,
      speakingCharacterId: this.isDialogTyping,
      getCharacterName: characterId => this.novelService.getCharacterName?.(characterId)
    });
  }

  /**
   * Coordinates scene data preparation and optional story appearance syncing
   * before render consumes the prepared data.
   *
   * @param {object} options Preparation options.
   * @param {boolean} [options.syncAppearanceData=false] Persist generated appearance data into NovelService.
   * @returns {object|null} Prepared scene data, or null when no story state exists.
   */
  prepareSceneData({ syncAppearanceData = false } = {}) {
    if (!this.state) {
      this.sceneData = null;
      return null;
    }

    let sceneData = this.createSceneData();

    if (syncAppearanceData) {
      const syncedState = this.sceneService.syncCharacterAppearanceData(
        this.state.characterAppearanceData ?? null,
        sceneData.characterAppearanceData,
        appearanceData => this.novelService.setCharacterAppearanceData(appearanceData)
      );

      if (syncedState) {
        this.state = syncedState;
        sceneData = this.createSceneData();
      }
    }

    this.sceneData = sceneData;
    return sceneData;
  }

  /**
   * Refreshes scene data without rebuilding the full screen.
   *
   * @returns {void}
   */
  updateVisualStageSceneData() {
    if (this.visualStage) {
      this.visualStage.sceneData = this.prepareSceneData();
    }
  }

  /**
   * Computes the complete chronological list of dialogue messages and choices
   * to be displayed in the history container.
   * * @returns {Array<Object>} The prepared history payload.
   */
  getVisibleDialogs() {
    if (!this.state) {
      return [];
    }

    const messages = [];
    const history = this.state.history ?? [];
    const lastChoiceIndex = this.getLastChoiceHistoryIndex(history);
    const canRedoLastChoice = this.canOpenRedoChoicePopup();

    for (let index = 0; index < history.length; index += 1) {
      const entry = history[index];

      if (entry?.type === 'choice') {
        const text = String(entry.label ?? '').trim();

        if (!text) {
          continue;
        }

        messages.push({
          eventId: String(entry.eventId ?? entry.optionId ?? `choice-${messages.length}`),
          text,
          character: 1,
          characterName: this.novelService.getCharacterName?.(1) ?? 'player',
          canAdvance: false,
          hasChoices: false,
          canRedoChoice: canRedoLastChoice && index === lastChoiceIndex
        });
        continue;
      }

      if (entry?.eventType !== NOVEL_EVENT_TYPES.SHOW_MESSAGE || !String(entry.text ?? '').trim()) {
        continue;
      }

      messages.push({
        eventId: String(entry.eventId ?? ''),
        text: entry.text,
        character: entry.character,
        characterName: this.novelService.getCharacterName?.(entry.character),
        expressionType: this.sceneService.resolveHistoryExpressionType(this.state, entry),
        canAdvance: false,
        hasChoices: false
      });
    }

    if (this.state.dialog && !this.isRevealingSelectedChoice) {
      const lastMessage = messages[messages.length - 1];
      const isDuplicateCurrentDialog = Boolean(lastMessage &&
        lastMessage.eventId === String(this.state.dialog.eventId ?? '') &&
        lastMessage.text === this.state.dialog.text &&
        lastMessage.character === this.state.dialog.character
      );

      if (!isDuplicateCurrentDialog) {
        messages.push({
          ...this.state.dialog,
          hasChoices: this.state.awaitingChoice,
          canAdvance: !this.state.awaitingChoice,
          ...(this.shouldGateAdvanceOnTts() ? { autoAdvance: false } : {})
        });
      }
    }

    return messages;
  }

  /**
   * Finds the latest selected choice entry in story history.
   *
   * @param {Array<object>} history Story history entries.
   * @returns {number} Latest choice index, or -1.
   */
  getLastChoiceHistoryIndex(history = []) {
    for (let index = history.length - 1; index >= 0; index -= 1) {
      if (history[index]?.type === 'choice') {
        return index;
      }
    }

    return -1;
  }

  /**
   * Reveals the next interaction after the selected player choice bubble has
   * finished typing or was intentionally skipped.
   *
   * @returns {void}
   */
  revealNextInteractionAfterChoice() {
    if (!this.isRevealingSelectedChoice) {
      return;
    }

    this.isRevealingSelectedChoice = false;

    if (!this.state?.error && !this.state?.completed && !this.state?.awaitingChoice) {
      this.novelService.clearActiveAnimation?.();
      this.state = this.advanceToNextInteractionWithSounds(this.state);
      this.saveProgress();
    }

    this.handleCompletionIfNeeded();
    this.render();
  }

  /**
   * Schedules revealing the next story interaction after a player choice bubble.
   *
   * @returns {void}
   */
  scheduleNextInteractionAfterChoice() {
    this.clearChoiceRevealTimer();

    /**
     * Waits for TTS to finish before revealing the next interaction.
     *
     * @returns {void}
     */
    const waitUntilSpeechDone = () => {
      if (this.isTtsSpeaking) {
        this.choiceRevealTimer = setTimeout(waitUntilSpeechDone, 100);
        return;
      }

      this.choiceRevealTimer = setTimeout(() => {
        this.choiceRevealTimer = null;
        this.revealNextInteractionAfterChoice();
      }, PLAYER_BUBBLE_COMPLETION_PAUSE);
    };

    waitUntilSpeechDone();
  }

  /**
   * Clears any pending delayed reveal after a selected choice.
   *
   * @returns {void}
   */
  clearChoiceRevealTimer() {
    if (this.choiceRevealTimer === null || this.choiceRevealTimer === undefined) {
      return;
    }

    globalThis.clearTimeout?.(this.choiceRevealTimer);
    this.choiceRevealTimer = null;
  }

  /**
   * Conditionally aligns the dialogue container scrollbar to the bottom to keep
   * new entries visible.
   * * @param {boolean} force Overrides condition checks to guarantee bottom alignment.
   */
  scrollDialogToBottomWhenNeeded(force = false) {
    if (!force && !this.shouldPinDialogScrollToBottom()) {
      return;
    }

    const schedule = globalThis.requestAnimationFrame ?? ((callback) => globalThis.setTimeout?.(callback, 0));

    schedule(() => {
      const dialogArea = this.querySelector?.('.play-screen__dialog-area');

      if (dialogArea) {
        dialogArea.scrollTop = dialogArea.scrollHeight;
      }
    });
  }

  /**
   * Verifies if the dialogue scroll container is currently scrolled to the very bottom.
   * * @returns {boolean} True if the scrollbar is at its lowest possible point.
   */
  isDialogAreaAtBottom() {
    const dialogArea = this.querySelector?.('.play-screen__dialog-area');

    if (!dialogArea || typeof dialogArea.scrollTop !== 'number' || typeof dialogArea.scrollHeight !== 'number') {
      return false;
    }

    const visibleHeight = typeof dialogArea.clientHeight === 'number'
      ? dialogArea.clientHeight
      : 0;

    return dialogArea.scrollHeight - dialogArea.scrollTop <= visibleHeight + 4;
  }

  /**
   * Determines if the scroll position should be aggressively pinned to the bottom 
   * based on the current system state (e.g. choices pending, novel completion).
   * * @returns {boolean} True if the view should be pinned.
   */
  shouldPinDialogScrollToBottom() {
    return Boolean(this.state?.choices?.length || this.state?.completed || this.state?.error);
  }

  /**
   * Attaches a vertical snap drag controller to the specified container, implementing
   * physics-based touch scrolling with overscroll bounds.
   * * @param {HTMLElement} dialogArea The scrollable DOM node to attach behaviors to.
   */
  setupDialogDrag(dialogArea) {
    if (!dialogArea || typeof window === 'undefined') {
      return;
    }

    const dialogContent = dialogArea.querySelector?.('.play-screen__dialog-content');

    /**
     * Calculates vertical drag bounds from the current dialog content height.
     *
     * @returns {{min: number, max: number}} Scroll bounds.
     */
    const calculateBounds = () => ({
      min: 0,
      max: Math.max(
        0,
        (dialogContent?.scrollHeight ?? dialogArea.scrollHeight) - dialogArea.clientHeight
      )
    });

    this.dragController = new VerticalSnapDragController(dialogArea, {
      getBounds: calculateBounds,
      onScroll: () => {
        this.lastDragAt = Date.now();
      },
      getScale: () => getCurrentAppScale()
    });

    this.dragController.attach();
  }

  /**
   * Applies CSS styles to the dialogue scroll container to manage overflow,
   * hide native scrollbars, and prevent default overscroll behaviors.
   * * @param {HTMLElement} dialogArea The target container element.
   */
  applyDialogAreaStyles(dialogArea) {
    Object.assign(dialogArea.style, {
      position: 'relative',
      zIndex: '3',
      scrollbarWidth: 'none',
      msOverflowStyle: 'none',
      height: PLAY_DIALOG_AREA_HEIGHT,
      overscrollBehavior: 'none',
      touchAction: 'none',
      webkitOverflowScrolling: 'touch'
    });
  }

  /**
   * Detaches and nullifies the current vertical drag controller, cleaning up
   * event listeners tied to the drag mechanics.
   */
  detachDialogDrag() {
    this.dragController?.detach?.();
    this.dragController = null;
  }
}

/**
 * Registers the PlayScreen custom element with the browser.
 */
export function definePlayScreen() {
  if (!customElements.get('play-screen')) {
    customElements.define('play-screen', PlayScreen);
  }
}
