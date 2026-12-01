import '../components/import-access.js';
import { SettingsService } from '../services/settings-service.js';
import SoundService from '../services/sound-service.js';
import StorageService from '../services/storage-service.js';
import { VerticalSnapDragController } from '../utils/vertical-snap-drag-controller.js';
import { SpeechService } from '../services/speech-service.js';

const SETTINGS_SECTION_TITLE_SIZE = '1.35rem';
const SETTINGS_CARD_HEADING_SIZE = '1.45em';
const SETTINGS_BODY_TEXT_SIZE = '1.18em';
const SETTINGS_ACTION_TEXT_SIZE = '1.18em';

export class SettingsScreen extends HTMLElement {
  /**
   * Initializes the settings screen, services and temporary state.
   */
  constructor() {
    super();
    this.abortController = new AbortController();

    this.router = null;
    this.settingsService = new SettingsService();
    this.speechService = new SpeechService(this.settingsService);
    this.dragController = null;

    this.pendingFontSize = 1.0;
  }

  /**
   * Called when the component is added to the DOM.
   * Loads settings, renders the UI and enables scrolling.
   */
  connectedCallback() {
    this.settings = this.settingsService.getSettings();
    this.pendingFontSize = this.settings.fontSize;
    SoundService.applySettings(this.settings);

    this.render();
  }

  /**
   * Cleans up the drag controller when the component is removed.
   */
  disconnectedCallback() {
    this.dragController?.detach?.();
    this.dragController = null;
    this.abortController.abort();
    SoundService.stopAll();
    this.speechService.stop();
    this.isTtsSpeaking = false;
    this.currentSpokenEventId = null;
  }

  /**
   * Shows a simple confirmation popup when a setting is changed.
   */
  showConfirmPopup(message, onConfirm) {
    SoundService.play('textPopup2');
    const popup = document.createElement('div');
    popup.className = 'popup-overlay';

    popup.style.position = 'absolute';
    popup.style.inset = '0';
    popup.style.display = 'flex';
    popup.style.alignItems = 'center';
    popup.style.justifyContent = 'center';
    popup.style.paddingTop = '0';
    popup.style.background = 'rgba(255,255,255,0.5)';
    popup.style.zIndex = '9999';

    // ---------- BOX
    const box = document.createElement('div');
    const scale = this.settings?.fontSize || 1;
    const scalable = document.createElement('div');
    scalable.style.fontSize = `${scale}em`;

    box.style.background = '#132034';
    box.style.color = '#fff';
    box.style.borderRadius = '1rem';
    box.style.width = '34rem';
    box.style.padding = '2.35rem 2rem 2rem 2rem';
    box.style.textAlign = 'center';

    // ---------- TITLE
    const title = document.createElement('h2');
    title.textContent = 'INFORMATION';
    title.style.fontSize = '1.6rem';
    title.style.fontWeight = '400';
    title.style.letterSpacing = '0.08rem';
    title.style.marginTop = '-1.25rem';
    title.style.marginBottom = '1.25rem';

    // ---------- DIVIDER
    const divider = document.createElement('div');
    divider.style.width = '100%';
    divider.style.height = '3px';
    divider.style.background = '#fff';
    divider.style.marginBottom = '2.5rem';

    // ---------- TEXT
    const text = document.createElement('p');
    text.textContent = message;
    text.style.textAlign = 'left';
    text.style.fontSize = '1.15em';
    text.style.opacity = '85%';
    text.style.lineHeight = '1.6';
    text.style.marginTop = '2.6rem';
    text.style.marginBottom = '3rem';

    // ---------- BUTTON
    const button = document.createElement('button');
    button.textContent = 'OK';
    button.style.padding = '0.8rem 1.5rem';
    button.style.border = '1px solid #fff';
    button.style.color = '#fff';
    button.style.background = 'transparent';
    button.style.borderRadius = '4px';
    button.style.fontWeight = '400';
    button.style.fontSize = '1.1em';
    button.style.minWidth = '17rem';
    button.style.cursor = 'default';

    button.addEventListener('click', () => {
      popup.remove();
      onConfirm?.();
    });

    box.append(title, divider);

    scalable.append(text, button);

    box.append(scalable);
    popup.appendChild(box);

    const screen = this.querySelector('section');
    screen?.appendChild(popup);
  }

  /**
   * Initializes drag-based scrolling with overscroll behavior.
   */
  setupDrag() {
    const el = this.scrollContainer;
    if (!el) return;

    /**
     * Calculates vertical drag bounds for the settings viewport.
     *
     * @returns {{min: number, max: number}} Drag bounds.
     */
    const getBounds = () => {
      const max = Math.max(0, el.scrollHeight - el.clientHeight);
      const overscroll = el.clientHeight * 0.5;

      return {
        min: -overscroll,
        max: max + overscroll
      };
    };

    this.dragController = new VerticalSnapDragController(el, { getBounds });
    this.dragController.attach();

    el.style.overscrollBehavior = 'none';
    document.body.style.overscrollBehavior = 'none';
  }

  /**
   * Enables mouse wheel scrolling without overscroll.
   */
  setupWheel() {
    const el = this.scrollContainer;

    if (this._wheelHandler) {
      el.removeEventListener('wheel', this._wheelHandler);
    }

    this._wheelHandler = (e) => {
      e.preventDefault();

      const maxScroll = el.scrollHeight - el.clientHeight;

      let next = el.scrollTop + e.deltaY;

      if (next < 0) next = 0;
      if (next > maxScroll) next = maxScroll;

      el.scrollTop = next;
    };

    el.addEventListener('wheel', this._wheelHandler);
  }

  /**
   * Creates the top navigation bar and attaches navigation logic.
   */
  createTopBar() {
    const bar = document.createElement('top-bar');

    bar.mode = 'back';

    bar.addEventListener('back-requested', () => {
      if (this.router?.back) {
        this.router.back();
        return;
      }

      if (typeof window !== 'undefined' && window.history?.length > 1) {
        window.history.back();
        return;
      }

      this.router?.navigate('/library');
    });

    bar.addEventListener('settings-requested', () => {
      this.router?.navigate('/settings');
    });

    bar.addEventListener('legal-requested', () => {
      this.router?.navigate('/legal');
    });

    return bar;
  }

  /**
   * Creates the bottom navigation bar and maps navigation events to routes.
   */
  createBottomNav() {
    const nav = document.createElement('bottom-nav');

    nav.active = '';
    nav.disabled = this.isIntroIncomplete();

    nav.addEventListener('navigation-requested', (event) => {
      const routeMap = {
        library: '/library',
        archive: '/archive',
        bookmarks: '/bookmarks',
        links: '/links',
        knowledge: '/knowledge'
      };

      const route = routeMap[event.detail?.id];
      if (route) this.router?.navigate(route);
    });

    return nav;
  }

  /**
   * Returns whether the mandatory intro is still active for this app start.
   * While true, the settings screen keeps bottom navigation disabled so users
   * cannot use it to bypass the intro novel.
   *
   * @returns {boolean}
   */
  isIntroIncomplete() {
    return StorageService.getSession(
      StorageService.KEYS.INTRO_PLAYED,
      'false'
    ) !== 'true';
  }

  /**
   * Renders the full settings screen layout including all sections and cards.
   */
  render() {
    this.dragController?.detach();
    this.dragController = null

    this.replaceChildren();

    const layout = document.createElement('div');
    layout.style.display = 'flex';
    layout.style.flexDirection = 'column';
    layout.style.height = '100%';
    layout.style.overflow = 'hidden';

    const screen = document.createElement('section');
    screen.style.flex = '1 1 auto';
    screen.style.minHeight = '0';
    screen.style.overflow = 'hidden';

    screen.style.backgroundImage =
      'url("./Assets/_Images/SceneBase/Background_Bright.png")';
    screen.style.backgroundSize = 'cover';
    screen.style.backgroundPosition = 'center';

    const inner = document.createElement('div');
    inner.style.height = '100%';
    inner.style.overflow = 'hidden';
    inner.style.touchAction = 'none';
    inner.style.willChange = 'transform';

    this.scrollContainer = inner;

    inner.style.display = 'flex';
    inner.style.flexDirection = 'column';
    inner.style.alignItems = 'center';
    inner.style.padding = '2.05rem 1.8rem 2rem';

    const content = document.createElement('div');
    content.style.width = '100%';
    content.style.maxWidth = '465px';

    const scalable = document.createElement('div');

    const scale = this.settings.fontSize || 1;
    scalable.style.fontSize = `${scale}em`;

    const hero = document.createElement('img');
    hero.src = './Assets/ui/icons/settings-hero.png';
    hero.style.width = '104px';
    hero.style.height = '104px';
    hero.style.margin = '0 auto 0.2rem';
    hero.draggable = false;

    const title = document.createElement('h1');
    title.textContent = 'EINSTELLUNGEN';
    title.style.textAlign = 'center';
    title.style.fontSize = '1.7rem';
    title.style.fontWeight = '700';
    title.style.color = '#14305d';
    title.style.marginBottom = '1.35rem';

    content.append(hero, title);

    scalable.append(
      this.sectionTitle('Audio-Optionen'),
      this.createTtsCard(),
      this.createSoundCard(),
      this.sectionTitle('Textdarstellung'),
      this.createFontCard()
    );

    const version = document.createElement('p');
    version.textContent = 'Version: 1.6.3';

    version.style.textAlign = 'center';
    version.style.fontSize = '1rem';
    version.style.color = '#14305d';
    version.style.marginTop = '25px';
    version.style.marginBottom = '20px';
    version.style.opacity = '0.8';

    content.append(scalable);
    content.append(version);

    inner.append(content);
    screen.append(inner);

    layout.append(
      this.createTopBar(),
      screen,
      this.createBottomNav()
    );

    this.append(layout);

    requestAnimationFrame(() => {
      this.setupDrag();
      this.setupWheel();
    });
  }

  /**
   * Creates a styled section title for grouping settings.
   */
  sectionTitle(text) {
    const el = document.createElement('h2');
    el.textContent = text;

    el.style.width = '100%';
    el.style.padding = '5px 10px';
    el.style.marginBottom = '11px';
    el.style.borderRadius = '8px';
    el.style.fontSize = SETTINGS_SECTION_TITLE_SIZE;
    el.style.fontWeight = '400';
    el.style.color = '#fff';
    el.style.background = '#f5944e';

    return el;
  }

  /**
   * Creates a base card container used by all setting cards.
   */
  baseCard() {
    const card = document.createElement('div');

    card.style.width = '100%';
    card.style.padding = '10px 10px';
    card.style.marginBottom = '11px';
    card.style.borderRadius = '8px';
    card.style.background = 'rgba(255,255,255,0.97)';
    card.style.display = 'grid';
    card.style.gap = '9px';

    return card;
  }

  /**
   * Creates a fully custom slider with drag interaction and icons.
   */
  createCustomSlider({ value, min, max, step = 1, onChange, onCommit, iconSrc }) {
    const wrapper = document.createElement('div');
    wrapper.style.display = 'flex';
    wrapper.style.justifyContent = 'center';
    wrapper.style.width = '100%';

    const row = document.createElement('div');
    row.style.display = 'flex';
    row.style.alignItems = 'center';
    row.style.gap = '42px';

    const leftIcon = document.createElement('img');
    leftIcon.src = iconSrc;
    leftIcon.style.width = '12px';
    leftIcon.style.height = 'auto';
    leftIcon.draggable = false;

    const track = document.createElement('div');
    track.style.position = 'relative';
    track.style.width = '118px';
    track.style.height = '6px';
    track.style.background = '#000';
    track.style.cursor = 'default';

    const thumb = document.createElement('div');
    thumb.style.position = 'absolute';
    thumb.style.top = '50%';
    thumb.style.transform = 'translate(-50%, -50%)';
    thumb.style.width = '19px';
    thumb.style.height = '19px';
    thumb.style.background = '#000';
    thumb.style.borderRadius = '50%';
    thumb.style.cursor = 'default';

    /**
     * Moves the slider thumb to match a numeric setting value.
     *
     * @param {number} val Setting value.
     * @returns {void}
     */
    const setPositionFromValue = (val) => {
      const percent = (val - min) / (max - min);
      thumb.style.left = `${percent * 100}%`;
    };

    let currentValue = value;
    setPositionFromValue(currentValue);

    /**
     * Converts a pointer x-position into a snapped setting value.
     *
     * @param {number} clientX Pointer x-coordinate.
     * @returns {void}
     */
    const updateFromPosition = (clientX) => {
      const rect = track.getBoundingClientRect();
      let percent = (clientX - rect.left) / rect.width;

      percent = Math.max(0, Math.min(1, percent));

      thumb.style.left = `${percent * 100}%`;

      let rawValue = min + percent * (max - min);
      let snappedValue = Math.round(rawValue / step) * step;

      currentValue = snappedValue;

      onChange?.(currentValue);
    };

    let dragging = false;

    /**
     * Updates the slider while dragging.
     *
     * @param {PointerEvent} e Pointer move event.
     * @returns {void}
     */
    const onMove = (e) => {
      if (!dragging) return;
      updateFromPosition(e.clientX);
    };

    /**
     * Commits the slider value and removes drag listeners.
     *
     * @returns {void}
     */
    const onUp = () => {
      dragging = false;
      onCommit?.(currentValue);

      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    track.addEventListener('pointerdown', (e) => {
      dragging = true;
      updateFromPosition(e.clientX);

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });

    track.append(thumb);

    const rightIcon = document.createElement('img');
    rightIcon.src = iconSrc;
    rightIcon.style.width = '22px';
    rightIcon.draggable = false;

    row.append(leftIcon, track, rightIcon);
    wrapper.append(row);

    return wrapper;
  }

  /**
   * Creates a row with icon, label and toggle button.
   */
  toggleRow(icon, text, enabled, onClick) {
    const row = document.createElement('div');
    row.style.display = 'flex';
    row.style.paddingRight = '32px';
    row.style.gap = '12px';
    row.style.alignItems = 'center';

    const left = document.createElement('div');
    left.style.display = 'flex';
    left.style.alignItems = 'center';
    left.style.gap = '6px';

    const img = document.createElement('img');
    img.src = icon;
    img.style.width = '22px';
    img.draggable = false;

    const label = document.createElement('h3');
    label.textContent = text;
    label.style.fontSize = SETTINGS_CARD_HEADING_SIZE;
    label.style.marginLeft = '0.45rem';
    label.style.marginBottom = '0.5rem';
    label.style.fontWeight = '700';
    label.style.color = '#14305d';

    const toggle = document.createElement('img');

    toggle.src = enabled
      ? './Assets/_Images/IconsAndLogos/Icon_Settings_Active.png'
      : './Assets/_Images/IconsAndLogos/Icon_Settings_Inactive.png';

    toggle.style.width = '46px';
    toggle.style.marginLeft = 'auto';
    toggle.draggable = false;

    toggle.addEventListener('click', () => {
      onClick();

      toggle.src = toggle.src.includes('Inactive')
        ? './Assets/_Images/IconsAndLogos/Icon_Settings_Active.png'
        : './Assets/_Images/IconsAndLogos/Icon_Settings_Inactive.png';
    });

    left.append(img, label);
    row.append(left, toggle);

    return row;
  }

  /**
   * Creates the text-to-speech settings card.
   */
  createTtsCard() {
    const card = this.baseCard();

    const enabled = this.settings.textToSpeech;

    card.append(
      this.toggleRow(
        './Assets/ui/icons/dialogue.png',
        'Dialoge vorlesen',
        enabled,
        () => {
          const scrollY = this.scrollContainer?.scrollTop ?? 0;

          const newSettings = this.settingsService.updateSettings({
            textToSpeech: !this.settings.textToSpeech
          });

          this.settings = newSettings;

          if (this.settings.textToSpeech) {
            this.speechService.speak('Text wird nun vorgelesen');
          }

          this.showConfirmPopup(
            this.settings.textToSpeech
              ? 'Text wird dir nun vorgelesen.'
              : 'Text wird dir nun nicht länger vorgelesen.',

            () => {
              this.dragController?.detach();
              this.render();

              requestAnimationFrame(() => {
                this.scrollContainer.scrollTop = scrollY;
              });
            }
          );
        }
      )
    );

    const text = document.createElement('p');
    text.textContent =
      'Dieser Button schaltet die Sprachausgabe in den Visual Novels an bzw. aus. Ist die Sprachausgabe aktiviert, werden die Dialoge vertont und der Text, auf welchen du drückst, wird dir vorgelesen.';
    text.style.fontSize = SETTINGS_BODY_TEXT_SIZE;
    text.style.letterSpacing = '0.02rem';
    text.style.lineHeight = '1.6';
    text.style.color = '#14305d';
    text.style.maxWidth = '410px';
    text.style.marginRight = 'auto';

    card.append(text);
    return card;
  }

  /**
   * Creates the sound settings card including toggle and volume slider.
   */
  createSoundCard() {
    const card = this.baseCard();

    const row = this.toggleRow(
      './Assets/ui/icons/soundeffect.png',
      'Sounds aktivieren',
      this.settings.soundEffects,
      () => {
        const scrollY = this.scrollContainer?.scrollTop ?? 0;

        this.settings = this.settingsService.updateSettings({
          soundEffects: !this.settings.soundEffects
        });
        SoundService.applySettings(this.settings);

        this.showConfirmPopup(
          this.settings.soundEffects
            ? 'Sämtliche Soundeffekte der App wurden aktiviert. Dies ist unabhängig von der Vorlesefunktion.'
            : 'Sämtliche Soundeffekte der App wurden deaktiviert. Dies ist unabhängig von der Vorlesefunktion.',

          () => {
            this.dragController?.detach();
            this.render();

            requestAnimationFrame(() => {
              this.scrollContainer.scrollTop = scrollY;
            });
          }
        );
      }
    );

    const icon = row.querySelector('img');
    icon.style.width = '13px';

    card.append(row);

    const text = document.createElement('p');
    text.textContent =
      'Hier kannst du Soundeffekte der gesamten App aktivieren und ihre Lautstärke steuern, unabhängig von der Vorleselautstärke.\nHinweis: Ist die Systemlautstärke auf 0 gestellt, oder der Stumm-Modus von iOS-Geräten aktiv, sind die Soundeffekte nicht hörbar.';
    text.style.fontSize = SETTINGS_BODY_TEXT_SIZE;
    text.style.lineHeight = '1.6';
    text.style.letterSpacing = '0.02rem';
    text.style.color = '#14305d';
    text.style.whiteSpace = 'pre-line';
    text.style.maxWidth = '410px';
    text.style.marginRight = 'auto';

    const slider = this.createCustomSlider({
      value: this.settings.soundVolume,
      min: 0,
      max: 100,
      step: 1,
      iconSrc: './Assets/ui/icons/soundeffect.png',
      onChange: (val) => {
        this.settings = this.settingsService.updateSettings({
          soundVolume: val
        });
        SoundService.applySettings(this.settings);
      },
      onCommit: () => {
        SoundService.play('soundCheck');
      }
    });

    card.append(text, slider);
    return card;
  }

  /**
   * Creates the font size settings card including preview and apply button.
   */
  createFontCard() {
    const card = this.baseCard();

    const header = document.createElement('div');
    header.style.display = 'flex';
    header.style.alignItems = 'center';
    header.style.gap = '6px';

    const icon = document.createElement('img');
    icon.src = './Assets/_Images/IconsAndLogos/Icon_Typesize.png';
    icon.style.width = '28px';
    icon.draggable = false;

    const title = document.createElement('h3');
    title.textContent = 'Schriftgröße anpassen';
    title.style.fontSize = SETTINGS_CARD_HEADING_SIZE;
    title.style.marginLeft = '0.45rem';
    title.style.marginBottom = '0.5rem';
    title.style.fontWeight = '700';
    title.style.color = '#14305d';

    header.append(icon, title);

    const slider = this.createCustomSlider({
      value: this.pendingFontSize,
      min: 1.0,
      max: 1.25,
      step: 0.02,
      iconSrc: './Assets/_Images/IconsAndLogos/Icon_Typesize_Single_Letter.png',
      onChange: (val) => {
        this.pendingFontSize = val;
        preview.style.fontSize = `${val * 15}px`;
      }
    });

    const preview = document.createElement('p');
    preview.textContent = 'Beispieltext';
    preview.style.textAlign = 'center';
    preview.style.fontSize = `${this.pendingFontSize * 15}px`;

    const desc = document.createElement('p');
    desc.textContent =
      'Mit dem Regler kannst du die Schriftgröße für die meisten Texte in der App anpassen. An dem Beispieltext kannst du sehen, wie groß die Texte angezeigt werden, sobald du bestätigst.';
    desc.style.fontSize = SETTINGS_BODY_TEXT_SIZE;
    desc.style.lineHeight = '1.6';
    desc.style.letterSpacing = '0.02rem';
    desc.style.color = '#14305d';
    desc.style.maxWidth = '410px';
    desc.style.marginRight = 'auto';

    const button = document.createElement('button');
    button.textContent = 'SCHRIFTGRÖSSE FESTLEGEN';
    button.style.padding = '10px';
    button.style.width = '100%';
    button.style.background = '#132e59';
    button.style.color = '#fff';
    button.style.fontWeight = '400';
    button.style.fontSize = SETTINGS_ACTION_TEXT_SIZE;
    button.style.cursor = 'default';

    button.addEventListener('click', () => {
      const scrollY = this.scrollContainer?.scrollTop ?? 0;

      this.settings = this.settingsService.updateSettings({
        fontSize: this.pendingFontSize
      });

      this.showConfirmPopup(
        'Die Schriftgröße wurde angepasst.',
        () => {
          this.dragController?.detach();
          this.render();

          requestAnimationFrame(() => {
            this.scrollContainer.scrollTop = scrollY;
          });
        }
      );
    });

    card.append(header, slider, preview, desc, button);

    return card;
  }
}

/**
 * Registers the settings-screen custom element once.
 *
 * @returns {void}
 */
export function defineSettingsScreen() {
  if (!customElements.get('settings-screen')) {
    customElements.define('settings-screen', SettingsScreen);
  }
}
