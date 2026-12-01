/**
 * Original Unity frame sequences for clickable prop animations.
 *
 * @type {Readonly<Record<string, readonly string[]>>}
 */
const PROP_FRAMES = Object.freeze({
  glass: Object.freeze([
    '../../Assets/_Images/EventAnimations/Glass/Glass_7still@4x.png',
    '../../Assets/_Images/EventAnimations/Glass/Glass_6b@4x.png',
    '../../Assets/_Images/EventAnimations/Glass/Glass_1b@4x.png',
    '../../Assets/_Images/EventAnimations/Glass/Glass_2b@4x.png',
    '../../Assets/_Images/EventAnimations/Glass/Glass_3b@4x.png',
    '../../Assets/_Images/EventAnimations/Glass/Glass_4b@4x.png',
    '../../Assets/_Images/EventAnimations/Glass/Glass_5b@4x.png'
  ]),
  plant: Object.freeze([
    '../../Assets/_Images/EventAnimations/Plant/Plant_1@4x.png',
    '../../Assets/_Images/EventAnimations/Plant/Plant_2@4x.png',
    '../../Assets/_Images/EventAnimations/Plant/Plant_3@4x.png'
  ]),
  vase: Object.freeze([
    '../../Assets/_Images/EventAnimations/Vase/Vase_1@4x.png',
    '../../Assets/_Images/EventAnimations/Vase/Vase_2@4x.png',
    '../../Assets/_Images/EventAnimations/Vase/Vase_3@4x.png'
  ])
});

/**
 * Percent-based layout for the intro character sprite.
 *
 * @type {Readonly<Record<string, string>>}
 */
const INTRO_CHARACTER_LAYOUT = Object.freeze({
  left: '12.72%',
  bottom: '-57.00%',
  width: '74.56%',
  'aspect-ratio': '1001 / 2801'
});

/**
 * Percent-based parent sprite layouts for the Eltern scene.
 *
 * @type {Readonly<Record<string, Readonly<Record<string, string>>>>}
 */
const ELTERN_CHARACTER_LAYOUT = Object.freeze({
  vater: Object.freeze({
    left: '37.72%',
    bottom: '-61.00%',
    width: '74.56%',
    'aspect-ratio': '1001 / 2801',
    'z-index': '3'
  }),
  mutter: Object.freeze({
    left: '-12.28%',
    bottom: '-61.00%',
    width: '74.56%',
    'aspect-ratio': '1001 / 2801',
    'z-index': '4'
  })
});

/**
 * Percent-based single-character layouts for original story art scenes.
 *
 * @type {Readonly<Record<string, Readonly<Record<string, string>>>>}
 */
const NOVEL_ART_CHARACTER_LAYOUT = Object.freeze({
  honorar: Object.freeze({
    left: '2.72%',
    bottom: '-61.00%',
    width: '74.56%',
    'aspect-ratio': '1001 / 2801',
    'z-index': '4'
  }),
  investor: Object.freeze({
    left: '-7.28%',
    bottom: '-61.00%',

    width: '74.56%',
    'aspect-ratio': '1001 / 2801',
    'z-index': '4'
  }),
  bank: Object.freeze({
    left: '2.72%',
    bottom: '-61.00%',
    width: '74.56%',
    'aspect-ratio': '1001 / 2801',
    'z-index': '4'
  }),
  notarin: Object.freeze({
    left: '8.27%',
    bottom: '-51.25%',
    width: '63.46%',
    'aspect-ratio': '1001 / 2801',
    'z-index': '4'
  }),
  presse: Object.freeze({
    left: '12.72%',
    bottom: '-61.00%',
    width: '74.56%',
    'aspect-ratio': '1001 / 2801',
    'z-index': '4'
  }),
  vermieter: Object.freeze({
    left: '43.27%',
    bottom: '-46.00%',
    width: '63.46%',
    'aspect-ratio': '1001 / 2801',
    'z-index': '4'
  })
});

/**
 * Scene config for the "Mehr zu KITE" intro novel.
 *
 * @type {Readonly<object>}
 */
export const INTRO_SCENE_CONFIG = Object.freeze({
  type: 'intro',
  key: 'intro',
  novelIds: Object.freeze(['13']),
  fallbackCharacterNames: Object.freeze(['Intro']),
  background: '../../Assets/_Images/Background/Einstieg_BG.png',
  staticImages: Object.freeze([
    Object.freeze({
      name: 'desk',
      src: '../../Assets/_Images/Props/Einstieg_Desk.png',
      layout: Object.freeze({ left: '0', bottom: '-8%', width: '100%', height: '15%', 'z-index': '3' })
    })
  ]),
  layout: Object.freeze({
    characters: Object.freeze({
      Intro: INTRO_CHARACTER_LAYOUT
    })
  }),
  characterOverrides: Object.freeze({
    Intro: Object.freeze({
      role: 'intro',
      variant: 'intro',
      layout: INTRO_CHARACTER_LAYOUT
    })
  })
});

/**
 * Scene config for the two-parent "Eltern informieren" visual scene.
 *
 * @type {Readonly<object>}
 */
export const ELTERN_SCENE_CONFIG = Object.freeze({
  type: 'eltern',
  key: 'eltern',
  novelIds: Object.freeze(['2']),
  fallbackCharacterNames: Object.freeze(['Vater', 'Mutter']),
  background: '../../Assets/_Images/Background/Eltern_bg.png',
  lamp: Object.freeze({
    label: 'Lampe ein- oder ausschalten',
    off: '../../Assets/_Images/EventAnimations/Lamp/BG parents_light off.png',
    on: '../../Assets/_Images/EventAnimations/Lamp/BG parents_light on.png',
    layout: Object.freeze({ inset: '0', 'z-index': '2' }),
    imageLayout: Object.freeze({ inset: '0', transform: 'translateY(-7.75%)' })
  }),
  table: Object.freeze({
    src: '../../Assets/_Images/Props/Eltern_Table.png',
    layout: Object.freeze({
      left: '0%',
      bottom: '-0.84%',
      width: '100%',
      height: '13.67%',
      'z-index': '5'
    })
  }),
  characterOverrides: Object.freeze({
    Vater: Object.freeze({
      role: 'vater',
      variant: 'eltern-vater',
      layout: ELTERN_CHARACTER_LAYOUT.vater
    }),
    Mutter: Object.freeze({
      role: 'mutter',
      variant: 'eltern-mutter',
      visibleWhenAny: Object.freeze(['Vater', 'Mutter']),
      animatedLayer: 'held-mug',
      layout: ELTERN_CHARACTER_LAYOUT.mutter
    })
  }),
  props: Object.freeze([
    Object.freeze({
      name: 'jug',
      label: 'Teekanne',
      layout: Object.freeze({
        left: '30.00%',
        bottom: '5.64%',
        width: '40.00%',
        'aspect-ratio': '1.2020833'
      }),
      frames: Object.freeze([
        '../../Assets/_Images/EventAnimations/Jug/Jug_1.png',
        '../../Assets/_Images/EventAnimations/Jug/Jug_2.png',
        '../../Assets/_Images/EventAnimations/Jug/Jug_3.png',
        '../../Assets/_Images/EventAnimations/Jug/Jug_4.png'
      ])
    }),
    Object.freeze({
      name: 'green-mug',
      label: 'Tasse',
      layout: Object.freeze({
        left: '60.00%',
        bottom: '2.79%',
        width: '40.00%',
        'aspect-ratio': '0.92171717'
      }),
      frames: Object.freeze([
        '../../Assets/_Images/EventAnimations/Mug_G/Mug_G1.png',
        '../../Assets/_Images/EventAnimations/Mug_G/Mug_G2.png',
        '../../Assets/_Images/EventAnimations/Mug_G/Mug_G3.png',
        '../../Assets/_Images/EventAnimations/Mug_G/Mug_G4.png'
      ])
    }),
    Object.freeze({
      name: 'held-mug',
      label: 'Tasse',
      targetRole: 'mutter',
      animationLayer: 'held-mug',
      layout: Object.freeze({
        left: '6.47%',
        bottom: '19.09%',
        width: '37.06%',
        height: '24.31%'
      })
    })
  ])
});

/**
 * Scene configs keyed by visual novel id for single-character story art scenes.
 *
 * @type {Readonly<Record<string, Readonly<object>>>}
 */
export const NOVEL_ART_SCENES = Object.freeze({
  11: Object.freeze({
    type: 'novel-art',
    key: 'honorar',
    novelIds: Object.freeze(['11']),
    fallbackCharacterNames: Object.freeze(['Kundin']),
    background: '../../Assets/_Images/Background/WallAndWindow.png',
    staticImages: Object.freeze([
      Object.freeze({
        name: 'drawer-cabinet',
        src: '../../Assets/_Images/Props/DrawerCabinet.png',
        layout: Object.freeze({ left: '67.18%', bottom: '5.00%', width: '40.65%', 'aspect-ratio': '2.2863157', 'z-index': '1' })
      }),
      Object.freeze({
        name: 'table-foreground',
        src: '../../Assets/_Images/Props/Table_FG.png',
        layout: Object.freeze({ left: '0.00%', bottom: '-1.02%', width: '100.00%', height: '7.03%', 'z-index': '5' })
      })
    ]),
    characterOverrides: Object.freeze({
      Kundin: Object.freeze({ role: 'character', variant: 'honorar-kundin', layout: NOVEL_ART_CHARACTER_LAYOUT.honorar })
    }),
    props: Object.freeze([
      Object.freeze({
        name: 'vase',
        label: 'Vase',
        frames: PROP_FRAMES.vase,
        layout: Object.freeze({ left: '76.83%', bottom: '13.00%', width: '21.33%', 'aspect-ratio': '0.6000', 'z-index': '3' })
      })
    ])
  }),
  9: Object.freeze({
    type: 'novel-art',
    key: 'investor',
    novelIds: Object.freeze(['9']),
    fallbackCharacterNames: Object.freeze(['Investor']),
    background: '../../Assets/_Images/Background/Investor_BG.png',
    staticImages: Object.freeze([]),
    characterOverrides: Object.freeze({
      Investor: Object.freeze({ role: 'character', variant: 'investor', layout: NOVEL_ART_CHARACTER_LAYOUT.investor })
    }),
    props: Object.freeze([
      Object.freeze({
        name: 'plant',
        label: 'Pflanze',
        frames: PROP_FRAMES.plant,
        layout: Object.freeze({ left: '67.22%', bottom: '5.00%', width: '35.56%', 'aspect-ratio': '0.6667', 'z-index': '2' })
      })
    ])
  }),
  10: Object.freeze({
    type: 'novel-art',
    key: 'bank',
    novelIds: Object.freeze(['10']),
    fallbackCharacterNames: Object.freeze(['Sachbearbeiter']),
    background: '../../Assets/_Images/Background/Bank_BG.png',
    staticImages: Object.freeze([
      Object.freeze({
        name: 'desk',
        src: '../../Assets/_Images/Props/Desk.png',
        layout: Object.freeze({ left: '0.00%', bottom: '0.00%', width: '100.00%', height: '6.25%', 'z-index': '5' })
      })
    ]),
    characterOverrides: Object.freeze({
      Sachbearbeiter: Object.freeze({ role: 'character', variant: 'bank-sachbearbeiter', layout: NOVEL_ART_CHARACTER_LAYOUT.bank })
    }),
    props: Object.freeze([
      Object.freeze({
        name: 'glass',
        label: 'Glas',
        frames: PROP_FRAMES.glass,
        layout: Object.freeze({ left: '2.50%', bottom: '1.82%', width: '15.00%', 'aspect-ratio': '0.8142', 'z-index': '6' })
      }),
      Object.freeze({
        name: 'plant',
        label: 'Pflanze',
        frames: PROP_FRAMES.plant,
        layout: Object.freeze({ left: '66.40%', bottom: '13.25%', width: '37.20%', 'aspect-ratio': '0.7342', 'z-index': '2' })
      })
    ])
  }),
  4: Object.freeze({
    type: 'novel-art',
    key: 'notarin',
    novelIds: Object.freeze(['4']),
    fallbackCharacterNames: Object.freeze(['Notarin']),
    background: '../../Assets/_Images/Background/Notarin_BG.png',
    staticImages: Object.freeze([
      Object.freeze({
        name: 'notarin-cabinet',
        src: '../../Assets/_Images/Props/Notarin_Cabinet.png',
        layout: Object.freeze({ inset: '0', 'z-index': '1', width: '100%', height: '100%', 'object-fit': 'fill', transform: 'translateY(2.50%)' })
      }),
      Object.freeze({
        name: 'desk',
        src: '../../Assets/_Images/Props/Desk.png',
        layout: Object.freeze({ left: '0.00%', bottom: '0.00%', width: '100.00%', height: '6.25%', 'z-index': '5' })
      })
    ]),
    characterOverrides: Object.freeze({
      Notarin: Object.freeze({ role: 'character', variant: 'notarin', layout: NOVEL_ART_CHARACTER_LAYOUT.notarin })
    }),
    props: Object.freeze([
      Object.freeze({
        name: 'glass',
        label: 'Glas',
        frames: PROP_FRAMES.glass,
        layout: Object.freeze({ left: '7.76%', bottom: '0.00%', width: '14.47%', 'aspect-ratio': '0.8142', 'z-index': '6' })
      }),
      Object.freeze({
        name: 'plant',
        label: 'Pflanze',
        frames: PROP_FRAMES.plant,
        layout: Object.freeze({ left: '67.22%', bottom: '10.00%', width: '35.56%', 'aspect-ratio': '0.6667', 'z-index': '2' })
      })
    ])
  }),
  3: Object.freeze({
    type: 'novel-art',
    key: 'presse',
    novelIds: Object.freeze(['3']),
    fallbackCharacterNames: Object.freeze(['Journalistin']),
    background: '../../Assets/_Images/Background/Presse_BG.png',
    staticImages: Object.freeze([
      Object.freeze({
        name: 'presse-desk',
        src: '../../Assets/_Images/Props/Presse_Desk.png',
        layout: Object.freeze({ left: '-9.26%', bottom: '-14.32%', width: '118.52%', height: '21.35%', 'z-index': '5' })
      })
    ]),
    characterOverrides: Object.freeze({
      Journalistin: Object.freeze({ role: 'character', variant: 'presse-journalistin', layout: NOVEL_ART_CHARACTER_LAYOUT.presse })
    }),
    props: Object.freeze([
      Object.freeze({
        name: 'vase',
        label: 'Vase',
        frames: PROP_FRAMES.vase,
        layout: Object.freeze({ left: '40.00%', bottom: '0.00%', width: '20.00%', 'aspect-ratio': '0.6000', 'z-index': '6' })
      }),
      Object.freeze({
        name: 'glass',
        label: 'Glas',
        frames: PROP_FRAMES.glass,
        layout: Object.freeze({ left: '17.63%', bottom: '0.00%', width: '11.85%', 'aspect-ratio': '0.6667', 'z-index': '6' })
      })
    ])
  }),
  6: Object.freeze({
    type: 'novel-art',
    key: 'vermieter',
    novelIds: Object.freeze(['6']),
    fallbackCharacterNames: Object.freeze(['Vermieter']),
    background: '../../Assets/_Images/Background/Vermieter_BG.png',
    staticImages: Object.freeze([]),
    characterOverrides: Object.freeze({
      Vermieter: Object.freeze({ role: 'character', variant: 'vermieter', layout: NOVEL_ART_CHARACTER_LAYOUT.vermieter })
    }),
    props: Object.freeze([
      Object.freeze({
        name: 'plant',
        label: 'Pflanze',
        frames: PROP_FRAMES.plant,
        layout: Object.freeze({ left: '11.15%', bottom: '13.00%', width: '23.70%', 'aspect-ratio': '0.6667', 'z-index': '6' })
      })
    ])
  })
});

const NOVEL_ART_SCENE_IDS = Object.freeze(Object.keys(NOVEL_ART_SCENES));
const STORY_ART_SCENE_IDS = Object.freeze([
  ...ELTERN_SCENE_CONFIG.novelIds,
  ...NOVEL_ART_SCENE_IDS
]);

/**
 * Normalizes ids from route params, JSON data, or numeric config keys.
 *
 * @param {unknown} value Raw id value.
 * @returns {string} Trimmed string id.
 */
function normalizeId(value) {
  return String(value ?? '').trim();
}

/**
 * Checks whether a novel should use the Eltern scene renderer.
 *
 * @param {object|null|undefined} novel Novel metadata.
 * @returns {boolean} True when the novel maps to the Eltern scene.
 */
export function isElternSceneNovel(novel) {
  const novelId = normalizeId(novel?.id);
  const title = String(novel?.title ?? '').toLowerCase();

  return ELTERN_SCENE_CONFIG.novelIds.includes(novelId) || title.includes('eltern informieren');
}

/**
 * Checks whether a novel should use one of the single-character art scenes.
 *
 * @param {object|null|undefined} novel Novel metadata.
 * @returns {boolean} True when the novel id has a configured art scene.
 */
export function isNovelArtSceneNovel(novel) {
  return Boolean(NOVEL_ART_SCENES[normalizeId(novel?.id)]);
}

/**
 * Checks whether a novel uses full-height original story artwork.
 *
 * @param {object|null|undefined} novel Novel metadata.
 * @returns {boolean} True when the play screen should use story-art layout.
 */
export function isStoryArtNovel(novel) {
  return STORY_ART_SCENE_IDS.includes(normalizeId(novel?.id)) || isElternSceneNovel(novel);
}

/**
 * Returns the scene config that should render a novel's visual stage.
 *
 * @param {object|null|undefined} novel Novel metadata.
 * @returns {Readonly<object>} Matching scene config or intro fallback.
 */
export function getSceneConfigForNovel(novel) {
  if (isElternSceneNovel(novel)) {
    return ELTERN_SCENE_CONFIG;
  }

  return NOVEL_ART_SCENES[normalizeId(novel?.id)] ?? INTRO_SCENE_CONFIG;
}

/**
 * Collects image paths that should be preloaded for a scene config.
 *
 * @param {object|null|undefined} config Scene config.
 * @returns {string[]} Image paths referenced by the config.
 */
export function getPreloadAssetPathsForConfig(config) {
  if (!config) {
    return [];
  }

  const paths = [
    config.background,
    config.table?.src,
    config.lamp?.off,
    config.lamp?.on,
    ...(config.staticImages ?? []).map(image => image.src),
    ...(config.props ?? []).flatMap(prop => prop.frames ?? [])
  ];

  return paths.filter(Boolean);
}
