/**
 * Web mirror of Assets/StreamingAssets/CharacterMapping.txt.
 *
 * Character identity is derived from novel.characters and this mapping. Scene
 * config may override rendering assets and layout, but not the source identity.
 */
export const CHARACTER_ID_BY_NAME = Object.freeze({
  None: 0,
  Player: 1,
  Intro: 2,
  Outro: 3,
  Info: 4,
  Journalistin: 5,
  Vermieter: 6,
  Vater: 7,
  Mutter: 8,
  Investor: 9,
  Notarin: 10,
  Sachbearbeiter: 11,
  Kundin: 12
});

const NORMALIZED_CHARACTER_IDS = Object.freeze(
  Object.entries(CHARACTER_ID_BY_NAME).reduce((map, [name, id]) => {
    map[normalizeCharacterName(name)] = id;

    return map;
  }, {})
);

/**
 * Normalizes a Unity character name for stable lookup.
 *
 * @param {string} value Character name from novel data or scene config.
 * @returns {string} Lowercase trimmed name.
 */
export function normalizeCharacterName(value) {
  return String(value ?? '').trim().toLowerCase();
}

/**
 * Looks up the Unity character id for a character name.
 *
 * @param {string} value Character name.
 * @returns {number|null} Character id, or null when unknown.
 */
export function getCharacterIdForName(value) {
  const normalizedName = normalizeCharacterName(value);

  return Object.prototype.hasOwnProperty.call(NORMALIZED_CHARACTER_IDS, normalizedName)
    ? NORMALIZED_CHARACTER_IDS[normalizedName]
    : null;
}
