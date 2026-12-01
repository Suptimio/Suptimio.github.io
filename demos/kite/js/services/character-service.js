import { getCharacterIdForName, normalizeCharacterName } from '../config/character-mapping.js';
import { CharacterAppearanceService } from './character-appearance-service.js';

const SPECIAL_VISUAL_CHARACTER_IDS = Object.freeze(['0', '1', '4']);

/**
 * Deep clones plain JSON-compatible values.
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
 * Normalizes story ids for comparison.
 *
 * @param {unknown} value Raw id.
 * @returns {string} Trimmed string id.
 */
function normalizeId(value) {
  return String(value ?? '').trim();
}

/**
 * Converts a character name or role into a stable CSS/data role key.
 *
 * @param {unknown} value Raw role or display name.
 * @returns {string} Kebab-case role key.
 */
function normalizeRole(value) {
  return normalizeCharacterName(value)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'character';
}

/**
 * Checks whether the current dialog is being typed by a character.
 *
 * @param {object|null} dialog Active dialog.
 * @param {string|number} characterId Character id being rendered.
 * @param {string|number|null} speakingCharacterId Character id reported by dialog typing events.
 * @returns {boolean} True when this character is actively speaking.
 */
function isSpeaking(dialog, characterId, speakingCharacterId) {
  return (
    speakingCharacterId !== null &&
    speakingCharacterId !== undefined &&
    Number(dialog?.character) === Number(characterId) &&
    Number(speakingCharacterId) === Number(characterId)
  );
}

/**
 * Checks whether the current dialog belongs to a character.
 *
 * @param {object|null} dialog Active dialog.
 * @param {string|number} characterId Character id being rendered.
 * @returns {boolean} True when the character owns the active dialog.
 */
function isDialogCharacter(dialog, characterId) {
  return Number(dialog?.character) === Number(characterId);
}

/**
 * Checks whether an active story event carries animation data.
 *
 * @param {object|null|undefined} animation Active animation payload.
 * @returns {boolean} True when the payload can drive a visual animation.
 */
function hasEventAnimation(animation) {
  return Number(animation?.animationType ?? 0) !== 0 || Boolean(String(animation?.animationToPlay ?? '').trim());
}

/**
 * Resolves the concrete animated layer name for an event animation.
 *
 * @param {object|null|undefined} animation Active animation payload.
 * @param {object} character Prepared character config.
 * @returns {string} Layer animation name, or an empty string when none exists.
 */
function resolveAnimationToPlay(animation, character) {
  const explicitAnimation = String(animation?.animationToPlay ?? '').trim();

  if (explicitAnimation) {
    return explicitAnimation;
  }

  return Number(animation?.animationType ?? 0) !== 0
    ? normalizeId(character.animatedLayer)
    : '';
}

/**
 * Assigns event animation data to a matching rendered character.
 *
 * @param {object|null|undefined} animation Active animation payload from NovelService.
 * @param {object} character Prepared character config.
 * @returns {{eventId: string, character: string|number|null, animationType: number, animationToPlay: string}|null} Character animation data.
 */
function resolveEventAnimationForCharacter(animation, character) {
  if (!hasEventAnimation(animation)) {
    return null;
  }

  const animationCharacterId = normalizeId(animation.character);

  if (!animationCharacterId) {
    return null;
  }

  const renderCharacterIds = [
    normalizeId(character.characterId),
    ...(character.activeCharacterIds ?? []).map(normalizeId)
  ];

  if (!renderCharacterIds.includes(animationCharacterId)) {
    return null;
  }

  const animationToPlay = resolveAnimationToPlay(animation, character);

  if (!animationToPlay) {
    return null;
  }

  return {
    eventId: normalizeId(animation.eventId),
    character: animation.character ?? null,
    animationType: Number(animation.animationType ?? 0),
    animationToPlay
  };
}

/**
 * Resolves config overrides for a character by raw name, normalized name, or id.
 *
 * @param {object} config Scene config.
 * @param {string} characterName Source character name.
 * @param {string|number} characterId Mapped story character id.
 * @returns {object} Scene override or empty object.
 */
function resolveOverride(config, characterName, characterId) {
  const overrides = config.characterOverrides ?? {};

  return overrides[characterName]
    ?? overrides[normalizeCharacterName(characterName)]
    ?? overrides[normalizeId(characterId)]
    ?? {};
}

/**
 * Creates the per-novel appearance envelope stored in story state.
 *
 * @param {string|number} novelId Active novel id.
 * @param {object|null|undefined} source Existing appearance envelope.
 * @returns {{novelId: string, characters: object}} Normalized appearance envelope.
 */
function createAppearanceEnvelope(novelId, source) {
  const normalizedNovelId = normalizeId(source?.novelId ?? novelId);
  const sourceCharacters = source?.characters && typeof source.characters === 'object'
    ? source.characters
    : {};

  return {
    novelId: normalizedNovelId,
    characters: clonePlain(sourceCharacters) ?? {}
  };
}

/**
 * Resolves Unity-style novel character identities into render-ready scene data.
 *
 * CharacterService owns character identity, visibility, dialog expression state,
 * and session appearance envelopes. UI components receive its prepared output.
 */
export class CharacterService {
  /**
   * @param {object} options Service dependencies.
   * @param {CharacterAppearanceService} options.appearanceService Appearance generator and normalizer.
   */
  constructor({ appearanceService = new CharacterAppearanceService() } = {}) {
    this.appearanceService = appearanceService;
  }

  /**
   * Converts novel state into visible render-ready character entries.
   *
   * @param {object} options Preparation options.
   * @param {object} options.config Scene config containing layout and visual overrides.
   * @param {object|null} options.novel Active novel data.
   * @param {object|null} options.dialog Active dialog entry.
   * @param {Array<string|number>|undefined} options.activeCharacters Current story character ids.
   * @param {string|number|null} options.speakingCharacterId Character currently typing dialog text.
   * @param {object|null} options.activeAnimation Current event-triggered animation.
   * @param {object|null} options.characterAppearanceData Session appearance data.
   * @returns {{characters: Array<object>, characterAppearanceData: object|null}} Prepared character data.
   */
  prepareCharacters({
    config,
    novel = null,
    dialog = null,
    activeCharacters = undefined,
    speakingCharacterId = null,
    activeAnimation = null,
    characterAppearanceData = null
  } = {}) {
    const resolvedCharacters = this.resolveSceneCharacters(config, novel);
    const novelId = normalizeId(novel?.id ?? config?.novelIds?.[0]);
    const appearanceData = createAppearanceEnvelope(novelId, characterAppearanceData);

    for (const character of resolvedCharacters) {
      if (character.variant === 'intro') {
        continue;
      }

      const characterId = normalizeId(character.characterId);
      appearanceData.characters[characterId] = this.resolveAppearance(
        character,
        appearanceData.characters[characterId]
      );
    }

    const characters = resolvedCharacters
      .filter(character => this.isVisibleCharacter(character, activeCharacters))
      .map(character => {
        const characterIsSpeaking = isSpeaking(dialog, character.characterId, speakingCharacterId);
        const characterHasActiveDialog = isDialogCharacter(dialog, character.characterId);
        const characterId = normalizeId(character.characterId);

        return {
          role: character.role,
          name: character.name,
          characterId: character.characterId,
          variant: character.variant,
          appearance: appearanceData.characters[characterId] ?? null,
          expressionType: characterHasActiveDialog ? dialog?.expressionType ?? 10 : 10,
          speaking: characterIsSpeaking,
          eventAnimation: resolveEventAnimationForCharacter(activeAnimation, character),
          animatedLayer: character.animatedLayer,
          layout: character.layout
        };
      });

    return {
      characters,
      characterAppearanceData: Object.keys(appearanceData.characters).length
        ? appearanceData
        : characterAppearanceData ?? null
    };
  }

  /**
   * Derives scene character identities from the novel before falling back to config defaults.
   *
   * @param {object} config Scene config.
   * @param {object|null} novel Active novel data.
   * @returns {Array<object>} Character configs for the scene.
   */
  resolveSceneCharacters(config, novel) {
    const characterNames = Array.isArray(novel?.characters) && novel.characters.length > 0
      ? novel.characters
      : Array.isArray(config?.fallbackCharacterNames)
        ? config.fallbackCharacterNames
        : [];

    return characterNames
      .map(characterName => this.createCharacterConfig(config, characterName))
      .filter(Boolean);
  }

  /**
   * Builds one render character config from a mapped novel character name.
   *
   * @param {object} config Scene config.
   * @param {string} characterName Name from novel.characters or fallback config.
   * @returns {object|null} Character config or null for unsupported special ids.
   */
  createCharacterConfig(config, characterName) {
    const characterId = getCharacterIdForName(characterName);

    if (characterId === null) {
      return null;
    }

    const override = resolveOverride(config, characterName, characterId);

    if (!override.renderSpecial && SPECIAL_VISUAL_CHARACTER_IDS.includes(normalizeId(characterId))) {
      return null;
    }

    return {
      name: characterName,
      characterId,
      role: override.role ?? normalizeRole(characterName),
      variant: override.variant ?? normalizeRole(characterName),
      activeCharacterIds: this.resolveActiveCharacterIds(override, characterName, characterId),
      animatedLayer: override.animatedLayer,
      layout: override.layout
    };
  }

  /**
   * Resolves story active-character ids that should make this visual character visible.
   *
   * @param {object} override Scene character override.
   * @param {string} characterName Source character name.
   * @param {string|number} characterId Mapped source character id.
   * @returns {Array<string>} Active ids that should show the sprite.
   */
  resolveActiveCharacterIds(override, characterName, characterId) {
    if (Array.isArray(override.visibleWhenAny)) {
      return override.visibleWhenAny
        .map(name => getCharacterIdForName(name))
        .filter(id => id !== null)
        .map(String);
    }

    if (Array.isArray(override.activeCharacterIds)) {
      return override.activeCharacterIds.map(String);
    }

    return [String(getCharacterIdForName(characterName) ?? characterId)];
  }

  /**
   * Checks whether the character should currently render on screen.
   *
   * @param {object} characterConfig Prepared character config.
   * @param {Array<string|number>|undefined} activeCharacters Story active character ids.
   * @returns {boolean} True when visible.
   */
  isVisibleCharacter(characterConfig, activeCharacters) {
    if (!Array.isArray(activeCharacters)) {
      return true;
    }

    if (!activeCharacters.length) {
      return false;
    }

    const activeIds = activeCharacters.map(normalizeId);

    return characterConfig.activeCharacterIds
      .map(normalizeId)
      .some(id => activeIds.includes(id));
  }

  /**
   * Generates or normalizes appearance data for one character.
   *
   * @param {object} character Character config.
   * @param {object|null} sourceAppearance Existing session appearance, when available.
   * @returns {object} Normalized appearance indices.
   */
  resolveAppearance(character, sourceAppearance) {
    if (character.role === 'vater' || character.role === 'mutter') {
      return this.appearanceService.getElternCharacterAppearance(character.role, sourceAppearance);
    }

    return this.appearanceService.getStoryCharacterAppearance(character.variant, sourceAppearance);
  }
}
