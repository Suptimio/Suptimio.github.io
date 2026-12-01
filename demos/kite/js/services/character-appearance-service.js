import {
  ELTERN_APPEARANCE_OPTIONS,
  ELTERN_SKIN_HAND_COLOR_INDEX,
  KITE2_SKIN_HAND_COLOR_INDEX,
  KITE2_SKIN_SPRITES,
  STORY_CHARACTER_APPEARANCE_OPTIONS
} from '../config/character-appearance-config.js';

/**
 * Returns a random valid index for an asset list length.
 *
 * @param {number} length Number of available options.
 * @param {Function} randomFn Random number source.
 * @returns {number} Random zero-based index.
 */
function randomIndex(length, randomFn) {
  return Math.floor(randomFn() * Math.max(length, 1));
}

/**
 * Clamps a stored index to the valid range for an asset list.
 *
 * @param {unknown} value Raw stored index.
 * @param {number} length Number of available options.
 * @param {number} fallback Fallback index when value is invalid.
 * @returns {number} Normalized index.
 */
function normalizeIndex(value, length, fallback = 0) {
  const index = Number(value);

  if (!Number.isInteger(index) || index < 0 || index >= length) {
    return fallback;
  }

  return index;
}

/**
 * Normalizes a novel id for appearance envelopes.
 *
 * @param {unknown} value Raw novel id.
 * @returns {string} Trimmed novel id.
 */
function normalizeNovelId(value) {
  return String(value ?? '').trim();
}

/**
 * Owns generated character appearance indices and normalization.
 *
 * This service has no browser persistence. NovelService stores the active
 * session snapshot and passes saved appearance data back through SceneService.
 */
export class CharacterAppearanceService {
  /**
   * @param {object} options Service options.
   * @param {Function} options.randomFn Random source used for testable Unity-style appearance rolls.
   */
  constructor({ randomFn = Math.random } = {}) {
    this.randomFn = randomFn;
  }

  /**
   * Resolves both Eltern parent appearances for a novel session.
   *
   * @param {string|number} novelId Active novel id.
   * @param {object|null} appearanceData Stored session appearance.
   * @returns {{novelId: number, vater: object, mutter: object}} Parent appearance data.
   */
  getElternAppearance(novelId, appearanceData = null) {
    const normalizedNovelId = normalizeNovelId(novelId || 2);
    const source = appearanceData && typeof appearanceData === 'object' ? appearanceData : {};

    return {
      novelId: Number(normalizedNovelId),
      vater: this.getElternCharacterAppearance('vater', source.vater),
      mutter: this.getElternCharacterAppearance('mutter', source.mutter)
    };
  }

  /**
   * Resolves a single-character story appearance for a novel session.
   *
   * @param {string|number} novelId Active novel id.
   * @param {string} variant Character asset variant.
   * @param {object|null} appearanceData Stored session appearance.
   * @returns {{novelId: number, character: object}} Story appearance data.
   */
  getStoryAppearance(novelId, variant, appearanceData = null) {
    const normalizedNovelId = normalizeNovelId(novelId);
    const source = appearanceData && typeof appearanceData === 'object' ? appearanceData : {};

    return {
      novelId: Number(normalizedNovelId),
      character: this.getStoryCharacterAppearance(variant, source.character)
    };
  }

  /**
   * Normalizes existing parent appearance data or creates a fresh randomized appearance.
   *
   * @param {string} role Parent role, either vater or mutter.
   * @param {object|null} appearance Existing appearance indices.
   * @returns {object} Normalized parent appearance.
   */
  getElternCharacterAppearance(role, appearance = null) {
    return appearance
      ? this.normalizeElternAppearance(role, appearance)
      : this.createRandomElternAppearance(role);
  }

  /**
   * Normalizes existing story appearance data or creates a fresh randomized appearance.
   *
   * @param {string} variant Character asset variant.
   * @param {object|null} appearance Existing appearance indices.
   * @returns {object} Normalized story appearance.
   */
  getStoryCharacterAppearance(variant, appearance = null) {
    return appearance
      ? this.normalizeStoryAppearance(variant, appearance)
      : this.createRandomStoryAppearance(variant);
  }

  /**
   * Creates randomized Eltern appearance indices using skin-derived hand color.
   *
   * @param {string} role Parent role.
   * @returns {object} Randomized parent appearance.
   */
  createRandomElternAppearance(role) {
    const roleOptions = ELTERN_APPEARANCE_OPTIONS[role] ?? {};
    const skinIndex = randomIndex(ELTERN_APPEARANCE_OPTIONS.skinSprites.length, this.randomFn);
    const derivedColorIndex = ELTERN_SKIN_HAND_COLOR_INDEX[skinIndex] ?? 0;
    const handSprites = roleOptions.handSprites?.[derivedColorIndex] ?? [];

    return {
      skinIndex,
      handIndex: {
        colorIndex: derivedColorIndex,
        spriteIndex: randomIndex(handSprites.length || 1, this.randomFn)
      },
      clotheIndex: randomIndex(roleOptions.clothesSprites?.length ?? 1, this.randomFn),
      hairIndex: randomIndex(roleOptions.hairSprites?.length ?? 1, this.randomFn),
      glassIndex: randomIndex(roleOptions.glassesSprites?.length ?? 1, this.randomFn)
    };
  }

  /**
   * Clamps stored parent appearance indices to valid asset ranges.
   *
   * @param {string} role Parent role.
   * @param {object} appearance Stored appearance indices.
   * @returns {object} Normalized parent appearance.
   */
  normalizeElternAppearance(role, appearance) {
    const roleOptions = ELTERN_APPEARANCE_OPTIONS[role] ?? {};
    const source = appearance && typeof appearance === 'object' ? appearance : {};
    const handIndex = source.handIndex && typeof source.handIndex === 'object' ? source.handIndex : {};
    const handColorLength = roleOptions.handSprites?.length || 4;
    const colorIndex = normalizeIndex(handIndex.colorIndex, handColorLength, 0);
    const handSprites = roleOptions.handSprites?.[colorIndex] ?? [];

    return {
      skinIndex: normalizeIndex(source.skinIndex, ELTERN_APPEARANCE_OPTIONS.skinSprites.length, 0),
      handIndex: {
        colorIndex,
        spriteIndex: normalizeIndex(handIndex.spriteIndex, handSprites.length || 1, 0)
      },
      clotheIndex: normalizeIndex(source.clotheIndex, roleOptions.clothesSprites?.length ?? 1, 0),
      hairIndex: normalizeIndex(source.hairIndex, roleOptions.hairSprites?.length ?? 1, 0),
      glassIndex: normalizeIndex(source.glassIndex, roleOptions.glassesSprites?.length ?? 1, 0)
    };
  }

  /**
   * Creates randomized story appearance indices using skin-derived hand color.
   *
   * @param {string} variant Character asset variant.
   * @returns {object} Randomized story appearance.
   */
  createRandomStoryAppearance(variant) {
    const options = STORY_CHARACTER_APPEARANCE_OPTIONS[variant] ?? {};
    const skinIndex = randomIndex(KITE2_SKIN_SPRITES.length, this.randomFn);
    const derivedColorIndex = KITE2_SKIN_HAND_COLOR_INDEX[skinIndex] ?? 0;
    const handColorLength = options.handSprites?.length ?? 0;
    const colorIndex = handColorLength ? normalizeIndex(derivedColorIndex, handColorLength, 0) : 0;
    const handSprites = options.handSprites?.[colorIndex] ?? [];

    return {
      skinIndex,
      handIndex: {
        colorIndex,
        spriteIndex: randomIndex(handSprites.length || 1, this.randomFn)
      },
      clotheIndex: randomIndex(options.clothesSprites?.length ?? 1, this.randomFn),
      hairIndex: randomIndex(options.hairSprites?.length ?? 1, this.randomFn),
      glassIndex: randomIndex(options.glassesSprites?.length ?? 1, this.randomFn)
    };
  }

  /**
   * Clamps stored story appearance indices to valid asset ranges.
   *
   * @param {string} variant Character asset variant.
   * @param {object} appearance Stored appearance indices.
   * @returns {object} Normalized story appearance.
   */
  normalizeStoryAppearance(variant, appearance) {
    const options = STORY_CHARACTER_APPEARANCE_OPTIONS[variant] ?? {};
    const source = appearance && typeof appearance === 'object' ? appearance : {};
    const handIndex = source.handIndex && typeof source.handIndex === 'object' ? source.handIndex : {};
    const handColorLength = options.handSprites?.length ?? 0;
    const colorIndex = handColorLength ? normalizeIndex(handIndex.colorIndex, handColorLength, 0) : 0;
    const handSprites = options.handSprites?.[colorIndex] ?? [];

    return {
      skinIndex: normalizeIndex(source.skinIndex, KITE2_SKIN_SPRITES.length, 0),
      handIndex: {
        colorIndex,
        spriteIndex: normalizeIndex(handIndex.spriteIndex, handSprites.length || 1, 0)
      },
      clotheIndex: normalizeIndex(source.clotheIndex, options.clothesSprites?.length ?? 1, 0),
      hairIndex: normalizeIndex(source.hairIndex, options.hairSprites?.length ?? 1, 0),
      glassIndex: normalizeIndex(source.glassIndex, options.glassesSprites?.length ?? 1, 0)
    };
  }

}
