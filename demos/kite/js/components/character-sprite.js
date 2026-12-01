import {
  ELTERN_APPEARANCE_OPTIONS,
  KITE2_SKIN_SPRITES,
  MUG_VIOLET_FRAMES,
  STORY_CHARACTER_APPEARANCE_OPTIONS
} from '../config/character-appearance-config.js';

/**
 * Unity expression index order used by stored novel expressionType values.
 *
 * @type {readonly string[]}
 */
const FACE_EXPRESSIONS = Object.freeze([
  'Scared',
  'Defeated',
  'Dissatisfied',
  'Rejecting',
  'Amazed',
  'Questioning',
  'Critical',
  'Smiling_Big',
  'Laughing',
  'Smiling',
  'Neutral_Relaxed',
  'Neutral',
  'Proud'
]);

/**
 * Eye animation frame assets shared by every character variant.
 *
 * @type {Readonly<Record<string, string>>}
 */
const EYE_FRAMES = Object.freeze({
  open: '../../Assets/_Images/Character/EyesImages/Eyes_Open.png',
  halfOpen: '../../Assets/_Images/Character/EyesImages/Eyes_Half_Open.png',
  closed: '../../Assets/_Images/Character/EyesImages/Eyes_Closed.png'
});

const SPEAKING_MOTION_OPTIONS = Object.freeze({
  duration: 2016,
  easing: 'linear',
  fill: 'both'
});

const SPEAKING_EXPRESSION_MOTIONS = Object.freeze({
  Scared: Object.freeze({
    name: 'scared',
    keyframes: Object.freeze([
      Object.freeze({ transform: 'translateY(0)' }),
      Object.freeze({ transform: 'translateY(2.5%)', offset: 0.08 }),
      Object.freeze({ transform: 'translateY(0)', offset: 0.17 }),
      Object.freeze({ transform: 'translateY(-2.5%)', offset: 0.33 }),
      Object.freeze({ transform: 'translateY(0)', offset: 0.5 }),
      Object.freeze({ transform: 'translateY(-2.5%)', offset: 0.67 }),
      Object.freeze({ transform: 'translateY(2.5%)', offset: 0.83 }),
      Object.freeze({ transform: 'translateY(0)' })
    ])
  }),
  Amazed: Object.freeze({
    name: 'amazed',
    keyframes: Object.freeze([
      Object.freeze({ transform: 'translateY(0)' }),
      Object.freeze({ transform: 'translateY(-10%)', offset: 0.17 }),
      Object.freeze({ transform: 'translateY(0)', offset: 0.33 }),
      Object.freeze({ transform: 'translateY(-10%)', offset: 0.5 }),
      Object.freeze({ transform: 'translateY(0)', offset: 0.67 }),
      Object.freeze({ transform: 'translateY(-10%)', offset: 0.83 }),
      Object.freeze({ transform: 'translateY(0)' })
    ])
  }),
  Questioning: Object.freeze({
    name: 'questioning',
    keyframes: Object.freeze([
      Object.freeze({ transform: 'rotate(0deg)' }),
      Object.freeze({ transform: 'rotate(5deg)', offset: 0.5 }),
      Object.freeze({ transform: 'rotate(0deg)' })
    ])
  }),
  Proud: Object.freeze({
    name: 'proud',
    keyframes: Object.freeze([
      Object.freeze({ transform: 'scale(1)' }),
      Object.freeze({ transform: 'scale(0.95)', offset: 0.08 }),
      Object.freeze({ transform: 'scale(1.05)', offset: 0.33 }),
      Object.freeze({ transform: 'scale(1)', offset: 0.5 }),
      Object.freeze({ transform: 'scale(1)' })
    ])
  })
});

const DEFAULT_ELTERN_APPEARANCE = Object.freeze({
  mutter: Object.freeze({
    skinIndex: 2,
    handIndex: Object.freeze({ colorIndex: 2, spriteIndex: 0 }),
    clotheIndex: 0,
    hairIndex: 0,
    glassIndex: 0
  }),
  vater: Object.freeze({
    skinIndex: 0,
    handIndex: Object.freeze({ colorIndex: 0, spriteIndex: 0 }),
    clotheIndex: 3,
    hairIndex: 1,
    glassIndex: 0
  })
});

const DEFAULT_STORY_APPEARANCE = Object.freeze({
  skinIndex: 0,
  handIndex: Object.freeze({ colorIndex: 0, spriteIndex: 0 }),
  clotheIndex: 0,
  hairIndex: 0,
  glassIndex: 0
});

const DEFAULT_BANK_APPEARANCE = Object.freeze({
  skinIndex: 3,
  handIndex: Object.freeze({ colorIndex: 3, spriteIndex: 0 }),
  clotheIndex: 0,
  hairIndex: 0,
  glassIndex: 0
});

/**
 * Applies inline styles in browsers and in the lightweight DOM test stubs.
 *
 * @param {HTMLElement} element Target element.
 * @param {Record<string, string>} styles CSS property map.
 * @returns {void}
 */
function applyInlineStyles(element, styles) {
  if (!element) {
    return;
  }

  element.style ??= {};
  Object.assign(element.style, styles);
}

/**
 * Resolves the Unity speaking expression motion for an expression id.
 *
 * @param {unknown} expressionType Raw Unity expression id.
 * @returns {object|null} Motion config or null for static expressions.
 */
function getSpeakingExpressionMotion(expressionType) {
  const expression = FACE_EXPRESSIONS[normalizeExpressionType(expressionType)];

  return SPEAKING_EXPRESSION_MOTIONS[expression] ?? null;
}

/**
 * Builds a layered sprite preset for one randomized story character role.
 *
 * @param {object} options Preset options.
 * @param {string} options.role Character appearance role key.
 * @param {string} options.faceStyle Unity face art style, such as Fine or Strong.
 * @param {number} [options.defaultExpressionType=10] Fallback expression index.
 * @param {object} [options.defaultAppearance] Fallback appearance indices.
 * @param {readonly object[]} [options.extraLayers] Additional fixed layers.
 * @returns {Readonly<object>} Character preset used by CharacterSprite.
 */
function createStoryCharacterPreset({
  role,
  faceStyle,
  defaultExpressionType = 10,
  defaultAppearance = DEFAULT_STORY_APPEARANCE,
  extraLayers = Object.freeze([])
}) {
  const roleOptions = STORY_CHARACTER_APPEARANCE_OPTIONS[role];
  const layers = [
    {
      name: 'head',
      appearanceSource: appearance => selectSprite(KITE2_SKIN_SPRITES, appearance.skinIndex)
    },
    {
      name: 'face',
      type: 'face'
    },
    {
      name: 'eyes',
      type: 'eyes'
    },
    {
      name: 'hair',
      appearanceSource: appearance => selectSprite(roleOptions.hairSprites, appearance.hairIndex)
    },
    {
      name: 'clothes',
      appearanceSource: appearance => selectSprite(roleOptions.clothesSprites, appearance.clotheIndex)
    }
  ];

  if (roleOptions.handSprites.length) {
    layers.push({
      name: 'hand',
      appearanceSource: appearance => getStoryHandSource(role, appearance)
    });
  }

  layers.push(...extraLayers);

  return Object.freeze({
    faceStyle,
    defaultExpressionType,
    defaultAppearance,
    layers: Object.freeze(layers)
  });
}

const CHARACTER_PRESETS = Object.freeze({
  intro: {
    faceStyle: 'Fine',
    defaultExpressionType: 10,
    layers: Object.freeze([
      {
        name: 'head',
        src: '../../Assets/_Images/Character/HeadImages/Einstieg_Head_1.png'
      },
      {
        name: 'face',
        type: 'face'
      },
      {
        name: 'eyes',
        type: 'eyes'
      },
      {
        name: 'hair',
        src: '../../Assets/_Images/Character/HairImages/Einstieg/Einstieg_Hair_1.png'
      },
      {
        name: 'clothes',
        src: '../../Assets/_Images/Character/ClothesImages/Einstieg/Einstieg_Clothes_1.png'
      }
    ])
  },
  'honorar-kundin': createStoryCharacterPreset({
    role: 'honorar-kundin',
    faceStyle: 'Fine'
  }),
  investor: createStoryCharacterPreset({
    role: 'investor',
    faceStyle: 'Strong'
  }),
  'bank-sachbearbeiter': createStoryCharacterPreset({
    role: 'bank-sachbearbeiter',
    faceStyle: 'Strong',
    defaultExpressionType: 11,
    defaultAppearance: DEFAULT_BANK_APPEARANCE
  }),
  notarin: createStoryCharacterPreset({
    role: 'notarin',
    faceStyle: 'Fine',
    extraLayers: Object.freeze([
      {
        name: 'headset',
        src: '../../Assets/_Images/Character/ClothesImages/Notarin/Notarin_Headset.png'
      }
    ])
  }),
  'presse-journalistin': createStoryCharacterPreset({
    role: 'presse-journalistin',
    faceStyle: 'Fine'
  }),
  vermieter: createStoryCharacterPreset({
    role: 'vermieter',
    faceStyle: 'Strong'
  }),
  'eltern-mutter': {
    faceStyle: 'Fine',
    defaultExpressionType: 10,
    defaultAppearance: DEFAULT_ELTERN_APPEARANCE.mutter,
    layers: Object.freeze([
      {
        name: 'head',
        appearanceSource: appearance => selectSprite(ELTERN_APPEARANCE_OPTIONS.skinSprites, appearance.skinIndex)
      },
      {
        name: 'face',
        type: 'face'
      },
      {
        name: 'eyes',
        type: 'eyes'
      },
      {
        name: 'hair',
        appearanceSource: appearance => selectSprite(ELTERN_APPEARANCE_OPTIONS.mutter.hairSprites, appearance.hairIndex)
      },
      {
        name: 'clothes',
        appearanceSource: appearance => selectSprite(ELTERN_APPEARANCE_OPTIONS.mutter.clothesSprites, appearance.clotheIndex)
      },
      {
        name: 'held-mug',
        src: MUG_VIOLET_FRAMES[0],
        frames: MUG_VIOLET_FRAMES,
        interval: 500
      },
      {
        name: 'hand',
        appearanceSource: getMotherHandSource
      }
    ])
  },
  'eltern-vater': {
    faceStyle: 'Strong',
    defaultExpressionType: 10,
    defaultAppearance: DEFAULT_ELTERN_APPEARANCE.vater,
    layers: Object.freeze([
      {
        name: 'head',
        appearanceSource: appearance => selectSprite(ELTERN_APPEARANCE_OPTIONS.skinSprites, appearance.skinIndex)
      },
      {
        name: 'face',
        type: 'face'
      },
      {
        name: 'eyes',
        type: 'eyes'
      },
      {
        name: 'glasses',
        appearanceSource: appearance => selectSprite(ELTERN_APPEARANCE_OPTIONS.vater.glassesSprites, appearance.glassIndex)
      },
      {
        name: 'hair',
        appearanceSource: appearance => selectSprite(ELTERN_APPEARANCE_OPTIONS.vater.hairSprites, appearance.hairIndex)
      },
      {
        name: 'clothes',
        appearanceSource: appearance => selectSprite(ELTERN_APPEARANCE_OPTIONS.vater.clothesSprites, appearance.clotheIndex)
      }
    ])
  }
});

/**
 * Resolves an asset path relative to this module.
 *
 * @param {string} path Relative asset path.
 * @returns {string} Browser-loadable asset URL.
 */
function assetUrl(path) {
  return new URL(path, import.meta.url).href;
}

/**
 * Normalizes Unity expression ids into the supported expression array range.
 *
 * @param {unknown} value Raw expression id.
 * @param {number} [fallback=10] Fallback expression id.
 * @returns {number} Valid expression array index.
 */
function normalizeExpressionType(value, fallback = 10) {
  const expressionType = Number(value);

  if (!Number.isFinite(expressionType)) {
    return fallback;
  }

  return ((Math.trunc(expressionType) % FACE_EXPRESSIONS.length) + FACE_EXPRESSIONS.length) % FACE_EXPRESSIONS.length;
}

/**
 * Builds the face layer source path for a given expression and mouth state.
 *
 * @param {string} faceStyle Unity face style folder prefix.
 * @param {unknown} expressionType Raw expression id.
 * @param {boolean} speaking Whether to use the speaking mouth art.
 * @returns {string} Relative face image path.
 */
function buildFaceSource(faceStyle, expressionType, speaking) {
  const expression = FACE_EXPRESSIONS[normalizeExpressionType(expressionType)];
  const speakingSuffix = speaking ? '_Speaking' : '';

  return `../../Assets/_Images/Character/FaceImages/${expression}/${faceStyle}_${expression}${speakingSuffix}.png`;
}

/**
 * Normalizes an appearance array index with bounds checking.
 *
 * @param {unknown} value Raw index.
 * @param {number} length Available option count.
 * @param {number} [fallback=0] Fallback index.
 * @returns {number} Valid option index.
 */
function normalizeIndex(value, length, fallback = 0) {
  const index = Number(value);

  if (!Number.isInteger(index) || index < 0 || index >= length) {
    return fallback;
  }

  return index;
}

/**
 * Selects a sprite from an appearance sprite array.
 *
 * @param {readonly string[]} sprites Sprite path options.
 * @param {unknown} index Raw option index.
 * @param {number} [fallback=0] Fallback index.
 * @returns {string|null} Selected sprite path or null when unavailable.
 */
function selectSprite(sprites, index, fallback = 0) {
  if (!sprites?.length) {
    return null;
  }

  return sprites[normalizeIndex(index, sprites.length, fallback)] ?? null;
}

/**
 * Merges stored appearance indices with a preset's defaults.
 *
 * @param {object} defaultAppearance Fallback appearance indices.
 * @param {object|null|undefined} appearance Stored or generated appearance indices.
 * @returns {object} Complete normalized appearance object.
 */
function normalizeAppearance(defaultAppearance, appearance) {
  const source = appearance && typeof appearance === 'object' ? appearance : {};
  const defaultHandIndex = defaultAppearance?.handIndex ?? {};
  const handIndex = source.handIndex && typeof source.handIndex === 'object' ? source.handIndex : {};

  return {
    skinIndex: source.skinIndex ?? defaultAppearance?.skinIndex ?? 0,
    handIndex: {
      colorIndex: handIndex.colorIndex ?? defaultHandIndex.colorIndex ?? 0,
      spriteIndex: handIndex.spriteIndex ?? defaultHandIndex.spriteIndex ?? 0
    },
    clotheIndex: source.clotheIndex ?? defaultAppearance?.clotheIndex ?? 0,
    hairIndex: source.hairIndex ?? defaultAppearance?.hairIndex ?? 0,
    glassIndex: source.glassIndex ?? defaultAppearance?.glassIndex ?? 0
  };
}

/**
 * Normalizes an event-triggered animation payload for sprite playback.
 *
 * @param {object|null|undefined} value Raw event animation data.
 * @returns {{eventId: string, animationType: number, animationToPlay: string}|null} Normalized animation or null.
 */
function normalizeEventAnimation(value) {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const animationType = Number(value.animationType ?? 0);
  const animationToPlay = String(value.animationToPlay ?? '').trim();

  if (!Number.isFinite(animationType) || (animationType === 0 && !animationToPlay)) {
    return null;
  }

  return {
    eventId: String(value.eventId ?? '').trim(),
    animationType,
    animationToPlay
  };
}

/**
 * Builds a stable key used to avoid replaying the same active event animation.
 *
 * @param {{eventId: string, animationType: number, animationToPlay: string}} animation Normalized event animation.
 * @returns {string} Stable animation identity key.
 */
function getEventAnimationKey(animation) {
  return [
    animation.eventId,
    animation.animationType,
    animation.animationToPlay
  ].join(':');
}

/**
 * Resolves the Mutter hand sprite from nested hand appearance indices.
 *
 * @param {object} appearance Normalized Mutter appearance.
 * @returns {string|null} Selected hand sprite path.
 */
function getMotherHandSource(appearance) {
  const handIndex = appearance.handIndex ?? {};
  const colorIndex = normalizeIndex(handIndex.colorIndex, ELTERN_APPEARANCE_OPTIONS.mutter.handSprites.length, 0);
  const selectedHandSprites = ELTERN_APPEARANCE_OPTIONS.mutter.handSprites[colorIndex];

  return selectSprite(selectedHandSprites, handIndex.spriteIndex);
}

/**
 * Resolves a story character hand sprite from role-specific options.
 *
 * @param {string} role Story appearance role key.
 * @param {object} appearance Normalized character appearance.
 * @returns {string|null} Selected hand sprite path.
 */
function getStoryHandSource(role, appearance) {
  const roleOptions = STORY_CHARACTER_APPEARANCE_OPTIONS[role] ?? {};
  const handIndex = appearance.handIndex ?? {};
  const colorIndex = normalizeIndex(handIndex.colorIndex, roleOptions.handSprites?.length ?? 0, 0);
  const selectedHandSprites = roleOptions.handSprites?.[colorIndex] ?? [];

  return selectSprite(selectedHandSprites, handIndex.spriteIndex);
}

/**
 * Layered character sprite from the original Unity prefabs.
 *
 * The component renders fixed art layers, generated appearance layers, blinking
 * eyes, optional prop-layer animations, and a speaking mouth loop.
 */
export class CharacterSprite extends HTMLElement {
  /**
   * Attributes mirrored into component properties.
   *
   * @returns {string[]} Observed attribute names.
   */
  static get observedAttributes() {
    return ['variant', 'expression-type', 'speaking'];
  }

  /**
   * Creates local animation state for a layered character sprite.
   */
  constructor() {
    super();
    this._variant = 'intro';
    this._expressionType = null;
    this._speaking = false;
    this._eventAnimation = null;
    this._appearance = null;
    this.spriteWrapper = null;
    this.eyeImage = null;
    this.faceImage = null;
    this.blinkTimer = null;
    this.frameTimers = [];
    this.layerAnimationTimers = new Map();
    this.animatedLayers = [];
    this.speakingMotionAnimation = null;
    this.activeSpeakingMotionKey = '';
    this.mouthTimer = null;
    this.mouthOpen = true;
    this.lastEventAnimationKey = '';
  }

  /**
   * Current sprite preset key.
   *
   * @returns {string}
   */
  get variant() {
    return this._variant;
  }

  /**
   * Selects a sprite preset and rerenders if mounted.
   *
   * @param {string} value Preset key.
   */
  set variant(value) {
    this._variant = CHARACTER_PRESETS[value] ? value : 'intro';
    this.renderIfConnected();
  }

  /**
   * Current generated appearance data.
   *
   * @returns {object|null}
   */
  get appearance() {
    return this._appearance;
  }

  /**
   * Stores generated appearance data and rerenders if mounted.
   *
   * @param {object|null} value Appearance indices.
   */
  set appearance(value) {
    this._appearance = value && typeof value === 'object' ? value : null;
    this.renderIfConnected();
  }

  /**
   * Current Unity expression id.
   *
   * @returns {unknown}
   */
  get expressionType() {
    return this._expressionType;
  }

  /**
   * Updates the face expression without rebuilding static layers.
   *
   * @param {unknown} value Unity expression id.
   */
  set expressionType(value) {
    this._expressionType = value;
    this.updateFaceFrame();
  }

  /**
   * Whether the character should animate its speaking mouth.
   *
   * @returns {boolean}
   */
  get speaking() {
    return this._speaking;
  }

  /**
   * Starts or stops mouth animation based on the incoming value.
   *
   * @param {boolean|string} value Speaking state.
   */
  set speaking(value) {
    this._speaking = value === true || value === 'true';
    this.mouthOpen = true;
    this.updateFaceFrame();

    if (this.isConnected) {
      this.startMouthAnimation();
    }
  }

  /**
   * Current story event animation assigned to this character.
   *
   * @returns {object|null}
   */
  get eventAnimation() {
    return this._eventAnimation;
  }

  /**
   * Stores and plays the latest event-triggered character animation.
   *
   * @param {object|null} value Event animation data from SceneService.
   */
  set eventAnimation(value) {
    this._eventAnimation = normalizeEventAnimation(value);

    if (!this._eventAnimation) {
      this.lastEventAnimationKey = '';
      return;
    }

    if (this.children?.length) {
      this.playEventAnimationIfNeeded();
    }
  }

  /**
   * Mirrors observed attribute updates into component properties.
   *
   * @param {string} name Attribute name.
   * @param {string|null} oldValue Previous value.
   * @param {string|null} newValue Next value.
   * @returns {void}
   */
  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) {
      return;
    }

    if (name === 'variant') {
      this.variant = newValue;
    }

    if (name === 'expression-type') {
      this.expressionType = newValue;
    }

    if (name === 'speaking') {
      this.speaking = newValue !== null && newValue !== 'false';
    }
  }

  /**
   * Renders the sprite and starts idle blink animation.
   *
   * @returns {void}
   */
  connectedCallback() {
    this.render();
    this.startBlinking();
  }

  /**
   * Stops timers when the sprite leaves the DOM.
   *
   * @returns {void}
   */
  disconnectedCallback() {
    this.stopBlinking();
    this.stopLayerAnimations();
    this.stopMouthAnimation();
    this.stopSpeakingExpressionMotion();
  }

  /**
   * Rebuilds all visual layers for the current preset and appearance.
   *
   * @returns {void}
   */
  render() {
    this.stopLayerAnimations();
    this.stopMouthAnimation();
    this.stopSpeakingExpressionMotion();
    this.replaceChildren();
    this.classList?.add('character-sprite');
    applyInlineStyles(this, {
      display: 'block',
      width: '100%',
      height: '100%'
    });
    this.spriteWrapper = null;
    this.eyeImage = null;
    this.faceImage = null;
    this.animatedLayers = [];

    const preset = this.getPreset();

    const wrapper = document.createElement('div');
    wrapper.className = 'character-sprite__wrapper';
    wrapper.setAttribute('aria-hidden', 'true');
    applyInlineStyles(wrapper, {
      position: 'relative',
      display: 'block',
      width: '100%',
      height: '100%'
    });
    this.spriteWrapper = wrapper;

    for (const layer of preset.layers) {
      const source = this.getLayerSource(layer, preset);

      if (!source) {
        continue;
      }

      const image = document.createElement('img');
      image.className = `character-sprite__layer character-sprite__layer--${layer.name}`;
      image.src = assetUrl(source);
      image.alt = '';
      image.draggable = false;
      image.decoding = 'async';
      applyInlineStyles(image, {
        position: 'absolute',
        inset: '0',
        width: '100%',
        height: '100%',
        objectFit: 'contain',
        userSelect: 'none',
        pointerEvents: 'none'
      });

      if (layer.name === 'held-mug') {
        applyInlineStyles(image, {
          inset: 'auto auto 59.65% 25.15%',
          width: '49.7%',
          height: 'auto',
          aspectRatio: '0.8586'
        });
      }

      if (layer.name === 'eyes') {
        this.eyeImage = image;
      }

      if (layer.name === 'face') {
        this.faceImage = image;
      }

      if (layer.frames) {
        this.animatedLayers.push({
          name: layer.name,
          image,
          frames: layer.frames,
          frameIndex: 0,
          interval: layer.interval ?? 500
        });
      }

      wrapper.append(image);
    }

    this.append(wrapper);
    this.applySpeakingExpressionMotion();

    if (this.isConnected) {
      this.startMouthAnimation();
    }

    this.playEventAnimationIfNeeded();
  }

  /**
   * Renders only when connected, used by property setters.
   *
   * @returns {void}
   */
  renderIfConnected() {
    if (this.isConnected) {
      this.render();
      this.startBlinking();
    }
  }

  /**
   * Returns the current preset, falling back to intro.
   *
   * @returns {object} Character preset.
   */
  getPreset() {
    return CHARACTER_PRESETS[this._variant] ?? CHARACTER_PRESETS.intro;
  }

  /**
   * Resolves the image source for one configured layer.
   *
   * @param {object} layer Layer config.
   * @param {object} preset Current character preset.
   * @returns {string|null} Relative layer image path.
   */
  getLayerSource(layer, preset) {
    if (layer.type === 'face') {
      return this.getFaceSource(this._speaking && this.mouthOpen);
    }

    if (layer.type === 'eyes') {
      return EYE_FRAMES.open;
    }

    if (layer.appearanceSource) {
      return layer.appearanceSource(this.getAppearance(preset));
    }

    return layer.src;
  }

  /**
   * Returns normalized appearance indices for the current preset.
   *
   * @param {object} [preset=this.getPreset()] Character preset.
   * @returns {object} Normalized appearance data.
   */
  getAppearance(preset = this.getPreset()) {
    return normalizeAppearance(preset.defaultAppearance, this._appearance);
  }

  /**
   * Returns the current face layer source.
   *
   * @param {boolean} [forceSpeaking=false] Whether to force speaking art.
   * @returns {string} Relative face image path.
   */
  getFaceSource(forceSpeaking = false) {
    const preset = this.getPreset();
    const expressionType = this._expressionType ?? preset.defaultExpressionType;

    return buildFaceSource(preset.faceStyle, expressionType, forceSpeaking);
  }

  /**
   * Starts the random blink loop.
   *
   * @returns {void}
   */
  startBlinking() {
    this.stopBlinking();
    this.scheduleNextBlink();
  }

  /**
   * Stops the random blink loop and pending blink frames.
   *
   * @returns {void}
   */
  stopBlinking() {
    if (this.blinkTimer) {
      clearTimeout(this.blinkTimer);
      this.blinkTimer = null;
    }

    for (const timer of this.frameTimers) {
      clearTimeout(timer);
    }

    this.frameTimers = [];
  }

  /**
   * Schedules the next random blink.
   *
   * @returns {void}
   */
  scheduleNextBlink() {
    const nextBlinkDelay = 3000 + Math.random() * 2000;

    this.blinkTimer = setTimeout(() => {
      this.triggerBlink();
      this.scheduleNextBlink();
    }, nextBlinkDelay);
    this.blinkTimer.unref?.();
  }

  /**
   * Plays one blink and occasionally a second quick blink.
   *
   * @returns {void}
   */
  triggerBlink() {
    this.playBlinkFrames();

    if (Math.random() < 0.2) {
      const timer = setTimeout(() => {
        this.playBlinkFrames();
      }, 700);
      timer.unref?.();
      this.frameTimers.push(timer);
    }
  }

  /**
   * Runs the eye close/open frame sequence.
   *
   * @returns {void}
   */
  playBlinkFrames() {
    this.setEyesFrame('open');

    const frames = [
      ['halfOpen', 83],
      ['closed', 250],
      ['halfOpen', 333],
      ['open', 500]
    ];

    for (const [frameName, delay] of frames) {
      const timer = setTimeout(() => {
        this.setEyesFrame(frameName);
      }, delay);
      timer.unref?.();
      this.frameTimers.push(timer);
    }
  }

  /**
   * Sets the eye image to one named blink frame.
   *
   * @param {string} frameName Eye frame key.
   * @returns {void}
   */
  setEyesFrame(frameName) {
    if (!this.eyeImage || !EYE_FRAMES[frameName]) {
      return;
    }

    this.eyeImage.src = assetUrl(EYE_FRAMES[frameName]);
  }

  /**
   * Plays an animation configured on one sprite layer.
   *
   * @param {string} layerName Animated layer name.
   * @returns {boolean} True when an animation started.
   */
  playLayerAnimation(layerName) {
    const animatedLayer = this.animatedLayers.find(layer => layer.name === layerName);

    if (!animatedLayer?.image || animatedLayer.frames.length < 2) {
      return false;
    }

    this.stopLayerAnimation(layerName);

    animatedLayer.frameIndex = 1;
    animatedLayer.image.src = assetUrl(animatedLayer.frames[animatedLayer.frameIndex]);

    /**
     * Advances the active layer animation by one image frame.
     *
     * @returns {void}
     */
    const advance = () => {
      animatedLayer.frameIndex += 1;

      if (animatedLayer.frameIndex >= animatedLayer.frames.length) {
        animatedLayer.frameIndex = 0;
        animatedLayer.image.src = assetUrl(animatedLayer.frames[animatedLayer.frameIndex]);
        this.layerAnimationTimers.delete(layerName);
        return;
      }

      animatedLayer.image.src = assetUrl(animatedLayer.frames[animatedLayer.frameIndex]);
      const timer = setTimeout(advance, animatedLayer.interval);
      timer.unref?.();
      this.layerAnimationTimers.set(layerName, timer);
    };

    const timer = setTimeout(advance, animatedLayer.interval);
    timer.unref?.();
    this.layerAnimationTimers.set(layerName, timer);

    return true;
  }

  /**
   * Stops one running layer animation.
   *
   * @param {string} layerName Animated layer name.
   * @returns {void}
   */
  stopLayerAnimation(layerName) {
    const timer = this.layerAnimationTimers.get(layerName);

    if (timer) {
      clearTimeout(timer);
      this.layerAnimationTimers.delete(layerName);
    }
  }

  /**
   * Stops all running layer animations.
   *
   * @returns {void}
   */
  stopLayerAnimations() {
    for (const timer of this.layerAnimationTimers.values()) {
      clearTimeout(timer);
    }

    this.layerAnimationTimers.clear();
  }

  /**
   * Starts mouth frame toggling while speaking.
   *
   * @returns {void}
   */
  startMouthAnimation() {
    this.stopMouthAnimation();
    this.updateFaceFrame();

    if (!this._speaking || !this.faceImage) {
      return;
    }

    this.mouthTimer = setInterval(() => {
      this.mouthOpen = !this.mouthOpen;
      this.updateFaceFrame();
    }, 180);
    this.mouthTimer.unref?.();
  }

  /**
   * Stops mouth frame toggling.
   *
   * @returns {void}
   */
  stopMouthAnimation() {
    if (this.mouthTimer) {
      clearInterval(this.mouthTimer);
      this.mouthTimer = null;
    }
  }

  /**
   * Starts a one-shot visual event animation if it has not already played.
   *
   * @returns {void}
   */
  playEventAnimationIfNeeded() {
    if (!this._eventAnimation) {
      return;
    }

    const animationKey = getEventAnimationKey(this._eventAnimation);

    if (animationKey === this.lastEventAnimationKey) {
      return;
    }

    this.lastEventAnimationKey = animationKey;

    if (this._eventAnimation.animationToPlay) {
      this.playLayerAnimation(this._eventAnimation.animationToPlay);
    }
  }

  /**
   * Updates the face image for the current expression and mouth state.
   *
   * @returns {void}
   */
  updateFaceFrame() {
    if (!this.faceImage) {
      return;
    }

    this.faceImage.src = assetUrl(this.getFaceSource(this._speaking && this.mouthOpen));
    this.applySpeakingExpressionMotion();
  }

  /**
   * Applies the original Unity speaking motion to animated face expressions.
   *
   * @returns {void}
   */
  applySpeakingExpressionMotion() {
    if (!this.spriteWrapper) {
      return;
    }

    const expressionType = this._expressionType ?? this.getPreset().defaultExpressionType;
    const motion = this._speaking ? getSpeakingExpressionMotion(expressionType) : null;
    const motionKey = motion?.name ?? '';

    if (motionKey === this.activeSpeakingMotionKey) {
      return;
    }

    this.stopSpeakingExpressionMotion();

    if (!motion) {
      return;
    }

    applyInlineStyles(this.spriteWrapper, {
      transformOrigin: '50% 50%'
    });

    this.activeSpeakingMotionKey = motionKey;
    this.speakingMotionAnimation = this.spriteWrapper.animate?.(
      motion.keyframes.map(keyframe => ({ ...keyframe })),
      { ...SPEAKING_MOTION_OPTIONS }
    ) ?? null;
  }

  /**
   * Stops the active whole-sprite speaking motion.
   *
   * @returns {void}
   */
  stopSpeakingExpressionMotion() {
    this.speakingMotionAnimation?.cancel?.();
    this.speakingMotionAnimation = null;
    this.activeSpeakingMotionKey = '';

    if (this.spriteWrapper) {
      applyInlineStyles(this.spriteWrapper, {
        transformOrigin: '',
        transform: ''
      });
    }
  }
}

/**
 * Registers the character-sprite custom element once.
 */
export function defineCharacterSprite() {
  if (!customElements.get('character-sprite')) {
    customElements.define('character-sprite', CharacterSprite);
  }
}

defineCharacterSprite();
