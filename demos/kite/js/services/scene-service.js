import {
  getPreloadAssetPathsForConfig,
  getSceneConfigForNovel,
  isStoryArtNovel as isConfiguredStoryArtNovel
} from '../config/scene-config.js';
import { NOVEL_EVENT_TYPES } from './novel-service.js';
import { CharacterAppearanceService } from './character-appearance-service.js';
import { CharacterService } from './character-service.js';

/**
 * Resolves an asset path relative to this service module.
 *
 * @param {string} path Relative asset path.
 * @returns {string} Browser-loadable asset URL.
 */
function assetUrl(path) {
  return new URL(path, import.meta.url).href;
}

/**
 * Converts configured relative frame paths into browser-loadable URLs.
 *
 * @param {Array<string>} frames Relative frame paths.
 * @returns {Array<string>} Frame URLs.
 */
function mapFrames(frames = []) {
  return frames.map(frame => assetUrl(frame));
}

/**
 * Serializes appearance data for stable equality checks.
 *
 * @param {unknown} value Value to serialize.
 * @returns {string} JSON representation.
 */
function serialize(value) {
  return JSON.stringify(value ?? null);
}

/**
 * Prepares render-ready scene data from story state, scene config, and services.
 */
export class SceneService {
  /**
   * @param {object} options Service dependencies.
   * @param {CharacterAppearanceService} options.appearanceService Shared appearance generator.
   * @param {CharacterService|null} options.characterService Optional character resolver.
   */
  constructor({ appearanceService = new CharacterAppearanceService(), characterService = null } = {}) {
    this.appearanceService = appearanceService;
    this.characterService = characterService ?? new CharacterService({ appearanceService });
  }

  /**
   * Creates the complete data object consumed by the current scene component.
   *
   * @param {object} options Story render options.
   * @param {object|null} options.novel Active novel data.
   * @param {object|null} options.dialog Active dialog entry.
   * @param {Array<string|number>|undefined} options.activeCharacters Story active character ids.
   * @param {string|number|null} options.speakingCharacterId Character currently typing.
   * @param {object|null} options.activeAnimation Current event-triggered animation.
   * @param {object|null} options.characterAppearanceData Session appearance data.
   * @returns {object} Render-ready scene state.
   */
  createSceneState({
    novel = null,
    dialog = null,
    activeCharacters = undefined,
    speakingCharacterId = null,
    activeAnimation = null,
    characterAppearanceData = null
  } = {}) {
    const config = getSceneConfigForNovel(novel);

    if (config.type === 'eltern') {
      return this.createElternSceneState(
        config,
        novel,
        dialog,
        activeCharacters,
        speakingCharacterId,
        activeAnimation,
        characterAppearanceData
      );
    }

    if (config.type === 'novel-art') {
      return this.createNovelArtSceneState(
        config,
        novel,
        dialog,
        activeCharacters,
        speakingCharacterId,
        activeAnimation,
        characterAppearanceData
      );
    }

    return this.createIntroSceneState(
      config,
      novel,
      dialog,
      activeCharacters,
      speakingCharacterId,
      activeAnimation,
      characterAppearanceData
    );
  }

  /**
   * Creates scene data from the play-screen story state.
   *
   * @param {object} options Play state options.
   * @param {object|null} options.state Current NovelService state.
   * @param {string|number|null} options.speakingCharacterId Character currently typing.
   * @param {(characterId: string|number) => string|undefined} options.getCharacterName Character name resolver.
   * @returns {object} Render-ready scene state.
   */
  createSceneStateFromStory({
    state = null,
    speakingCharacterId = null,
    getCharacterName = () => undefined
  } = {}) {
    return this.createSceneState({
      novel: state?.novel ?? null,
      dialog: this.getSceneDialog(state, getCharacterName),
      activeCharacters: state?.activeCharacters,
      speakingCharacterId,
      activeAnimation: state?.activeAnimation ?? null,
      characterAppearanceData: state?.characterAppearanceData ?? null
    });
  }

  /**
   * Persists generated appearance data through the story service when changed.
   *
   * @param {object|null} currentAppearanceData Current session appearance data.
   * @param {object|null} nextAppearanceData Prepared scene appearance data.
   * @param {(appearanceData: object) => object|null} syncCharacterAppearanceData Persistence hook.
   * @returns {object|null} Updated story state when persistence succeeds.
   */
  syncCharacterAppearanceData(currentAppearanceData, nextAppearanceData, syncCharacterAppearanceData) {
    if (!nextAppearanceData || typeof syncCharacterAppearanceData !== 'function') {
      return null;
    }

    if (serialize(currentAppearanceData) === serialize(nextAppearanceData)) {
      return null;
    }

    try {
      return syncCharacterAppearanceData(nextAppearanceData) ?? null;
    } catch {
      return null;
    }
  }

  /**
   * Resolves the active visual dialog from current dialog or previous history.
   *
   * @param {object|null} state Current NovelService state.
   * @param {(characterId: string|number) => string|undefined} getCharacterName Character name resolver.
   * @returns {object|null} Dialog-like visual state.
   */
  getSceneDialog(state, getCharacterName = () => undefined) {
    if (state?.dialog) {
      return state.dialog;
    }

    return this.getLastVisibleHistoryDialog(state, getCharacterName);
  }

  /**
   * Finds the latest message that can drive character expression state.
   *
   * @param {object|null} state Current NovelService state.
   * @param {(characterId: string|number) => string|undefined} getCharacterName Character name resolver.
   * @returns {object|null} Dialog-like history entry.
   */
  getLastVisibleHistoryDialog(state, getCharacterName = () => undefined) {
    const history = Array.isArray(state?.history) ? state.history : [];

    for (let index = history.length - 1; index >= 0; index -= 1) {
      const entry = history[index];

      if (entry?.eventType !== NOVEL_EVENT_TYPES.SHOW_MESSAGE || !String(entry.text ?? '').trim()) {
        continue;
      }

      return {
        eventId: String(entry.eventId ?? ''),
        text: entry.text,
        character: entry.character,
        characterName: getCharacterName(entry.character),
        waitForUserConfirmation: entry.waitForUserConfirmation,
        expressionType: this.resolveHistoryExpressionType(state, entry)
      };
    }

    return null;
  }

  /**
   * Resolves expression data for snapshots whose history entries predate it.
   *
   * @param {object|null} state Current NovelService state.
   * @param {object} entry History entry.
   * @returns {number} Unity expression type id.
   */
  resolveHistoryExpressionType(state, entry) {
    const directExpressionType = Number(entry?.expressionType);

    if (Number.isFinite(directExpressionType)) {
      return directExpressionType;
    }

    const matchingEvent = state?.novel?.novelEvents?.find?.(event =>
      String(event?.id ?? '') === String(entry?.eventId ?? '')
    );
    const eventExpressionType = Number(matchingEvent?.expressionType);

    return Number.isFinite(eventExpressionType) ? eventExpressionType : 10;
  }

  /**
   * Checks whether a novel should use full-height original story art.
   *
   * @param {object|null} novel Active novel data.
   * @returns {boolean} True for the converted original art scenes.
   */
  isStoryArtNovel(novel) {
    return isConfiguredStoryArtNovel(novel);
  }

  /**
   * Builds render state for the intro scene.
   *
   * @param {object} config Intro scene config.
   * @param {object|null} novel Active novel data.
   * @param {object|null} dialog Active dialog entry.
   * @param {Array<string|number>|undefined} activeCharacters Story active character ids.
   * @param {string|number|null} speakingCharacterId Character currently typing.
   * @param {object|null} activeAnimation Current event-triggered animation.
   * @param {object|null} characterAppearanceData Session appearance data.
   * @returns {object} Intro scene state.
   */
  createIntroSceneState(
    config,
    novel,
    dialog,
    activeCharacters,
    speakingCharacterId,
    activeAnimation,
    characterAppearanceData
  ) {
    const preparedCharacters = this.prepareCharacters(
      config,
      novel,
      dialog,
      activeCharacters,
      speakingCharacterId,
      activeAnimation,
      characterAppearanceData
    );

    return {
      type: 'intro',
      componentTag: 'intro-scene',
      key: config.key,
      fullHeight: false,
      backgroundSrc: assetUrl(config.background),
      staticImages: (config.staticImages ?? []).map(image => ({
        name: image.name,
        src: assetUrl(image.src),
        layout: image.layout
      })),
      layout: config.layout,
      preloadAssets: getPreloadAssetPathsForConfig(config).map(assetUrl),
      characters: preparedCharacters.characters,
      characterAppearanceData: preparedCharacters.characterAppearanceData
    };
  }

  /**
   * Builds render state for the Eltern scene, including lamp, table, and props.
   *
   * @param {object} config Eltern scene config.
   * @param {object|null} novel Active novel data.
   * @param {object|null} dialog Active dialog entry.
   * @param {Array<string|number>|undefined} activeCharacters Story active character ids.
   * @param {string|number|null} speakingCharacterId Character currently typing.
   * @param {object|null} activeAnimation Current event-triggered animation.
   * @param {object|null} characterAppearanceData Session appearance data.
   * @returns {object} Eltern scene state.
   */
  createElternSceneState(
    config,
    novel,
    dialog,
    activeCharacters,
    speakingCharacterId,
    activeAnimation,
    characterAppearanceData
  ) {
    const preparedCharacters = this.prepareCharacters(
      config,
      novel,
      dialog,
      activeCharacters,
      speakingCharacterId,
      activeAnimation,
      characterAppearanceData
    );

    return {
      type: 'eltern',
      componentTag: 'eltern-scene',
      key: config.key,
      fullHeight: true,
      backgroundSrc: assetUrl(config.background),
      table: {
        src: assetUrl(config.table.src),
        layout: config.table.layout
      },
      lamp: {
        label: config.lamp.label,
        offSrc: assetUrl(config.lamp.off),
        onSrc: assetUrl(config.lamp.on),
        layout: config.lamp.layout,
        imageLayout: config.lamp.imageLayout
      },
      characters: preparedCharacters.characters,
      props: config.props.map(prop => ({
        name: prop.name,
        label: prop.label,
        targetRole: prop.targetRole,
        animationLayer: prop.animationLayer,
        frames: mapFrames(prop.frames),
        layout: prop.layout
      })),
      characterAppearanceData: preparedCharacters.characterAppearanceData,
      preloadAssets: getPreloadAssetPathsForConfig(config).map(assetUrl)
    };
  }

  /**
   * Builds render state for the shared one-character original art scenes.
   *
   * @param {object} config Novel art scene config.
   * @param {object|null} novel Active novel data.
   * @param {object|null} dialog Active dialog entry.
   * @param {Array<string|number>|undefined} activeCharacters Story active character ids.
   * @param {string|number|null} speakingCharacterId Character currently typing.
   * @param {object|null} activeAnimation Current event-triggered animation.
   * @param {object|null} characterAppearanceData Session appearance data.
   * @returns {object} Novel art scene state.
   */
  createNovelArtSceneState(
    config,
    novel,
    dialog,
    activeCharacters,
    speakingCharacterId,
    activeAnimation,
    characterAppearanceData
  ) {
    const preparedCharacters = this.prepareCharacters(
      config,
      novel,
      dialog,
      activeCharacters,
      speakingCharacterId,
      activeAnimation,
      characterAppearanceData
    );

    return {
      type: 'novel-art',
      componentTag: 'novel-art-scene',
      key: config.key,
      fullHeight: true,
      backgroundSrc: assetUrl(config.background),
      staticImages: config.staticImages.map(image => ({
        name: image.name,
        src: assetUrl(image.src),
        layout: image.layout
      })),
      characters: preparedCharacters.characters,
      props: config.props.map(prop => ({
        name: prop.name,
        label: prop.label,
        frames: mapFrames(prop.frames),
        layout: prop.layout
      })),
      characterAppearanceData: preparedCharacters.characterAppearanceData,
      preloadAssets: getPreloadAssetPathsForConfig(config).map(assetUrl)
    };
  }

  /**
   * Delegates character identity, appearance, expression, and visibility decisions.
   *
   * @param {object} config Scene config.
   * @param {object|null} novel Active novel data.
   * @param {object|null} dialog Active dialog entry.
   * @param {Array<string|number>|undefined} activeCharacters Story active character ids.
   * @param {string|number|null} speakingCharacterId Character currently typing.
   * @param {object|null} activeAnimation Current event-triggered animation.
   * @param {object|null} characterAppearanceData Session appearance data.
   * @returns {{characters: Array<object>, characterAppearanceData: object|null}} Prepared characters.
   */
  prepareCharacters(config, novel, dialog, activeCharacters, speakingCharacterId, activeAnimation, characterAppearanceData) {
    return this.characterService.prepareCharacters({
      config,
      novel,
      dialog,
      activeCharacters,
      speakingCharacterId,
      activeAnimation,
      characterAppearanceData
    });
  }
}
