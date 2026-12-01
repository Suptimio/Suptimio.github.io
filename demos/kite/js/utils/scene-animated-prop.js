import { applyLayout } from './layout.js';
import SoundService from '../services/sound-service.js';

const PROP_SOUND_NAMES = Object.freeze({
  glass: 'waterGlass',
  'green-mug': 'boilingWater',
  jug: 'boilingWater',
  plant: 'plant',
  vase: 'vase'
});

/**
 * Creates a non-interactive image used inside an animated prop button.
 *
 * @param {string} className CSS classes applied to the image.
 * @param {string} src Initial frame image URL.
 * @returns {HTMLImageElement} Prepared inert image element.
 */
function createImage(className, src) {
  const image = document.createElement('img');
  image.className = className;
  image.src = src;
  image.alt = '';
  image.draggable = false;
  image.decoding = 'async';

  return image;
}

/**
 * Builds a reusable interactive prop button used by scene components.
 *
 * @param {object} options Prop builder options.
 * @param {object} options.prop Prepared prop data with animation frames.
 * @param {FrameAnimationController} options.frameAnimations Shared frame animation controller.
 * @param {string} options.baseClass Component-specific base class (e.g. novel-art-scene).
 * @param {number} [options.zIndex=0] Optional z-index layer for scene-specific stacking.
 * @returns {HTMLButtonElement} Interactive animated prop button.
 */
export function createAnimatedPropButton({ prop, frameAnimations, baseClass, zIndex = 0 }) {
  const button = document.createElement('button');
  button.className = [
    `${baseClass}__prop-frame`,
    `${baseClass}__prop-frame--${prop.name}`,
    'absolute block overflow-visible border-0 bg-transparent p-0 pointer-events-auto select-none'
  ].join(' ');
  button.type = 'button';
  button.setAttribute('aria-label', `${prop.label} bewegen`);
  applyLayout(button, prop.layout);

  if (zIndex) {
    if (button.style?.setProperty) {
      button.style.setProperty('z-index', String(zIndex));
    } else {
      button.style ??= {};
      button.style['z-index'] = String(zIndex);
    }
  }

  const image = createImage(
    [
      `${baseClass}__prop-image`,
      `${baseClass}__prop-image--${prop.name}`,
      'block h-full w-full object-fill pointer-events-none select-none'
    ].join(' '),
    prop.frames[0]
  );

  /**
   * Plays the prop sound and frame animation.
   *
   * @returns {void}
   */
  const activate = () => {
    const soundName = prop.soundName ?? PROP_SOUND_NAMES[prop.name];

    if (soundName) {
      SoundService.play(soundName);
    }

    frameAnimations.play(image, prop.frames);
  };

  button.addEventListener('click', activate);

  button.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      activate();
    }
  });

  button.append(image);

  return button;
}
