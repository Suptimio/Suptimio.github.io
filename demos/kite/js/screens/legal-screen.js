import { VerticalSnapDragController } from '../utils/vertical-snap-drag-controller.js';
import StorageService from '../services/storage-service.js';
import SoundService from "../services/sound-service.js";
import { SpeechService } from '../services/speech-service.js';
import { SettingsService } from '../services/settings-service.js';

/**
 * Legal screen component displaying Impressum, Datenschutz, and Nutzungsbedingungen.
 * 
 * Features:
 * - Display three legal info buttons (Impressum, Datenschutz, Nutzungsbedingungen)
 * - Load and display legal text files
 * - Reset app functionality with confirmation popup
 * - Information popup explaining the reset feature
 */
export class LegalScreen extends HTMLElement {
  /**
   * Creates the legal screen and prepares the router reference.
   */
  constructor() {
    super();
    this.router = null;
    this.isTextView = false;
    this.currentTextTitle = null;
    this.currentTextContent = null;
    this.versionText = 'Version: 1.6.3';
    this.versionFontSize = '1rem';
    this.handleClick = this.handleClick.bind(this);
    this.dragController = null;
    this.settingsService = new SettingsService();
    this.speechService = new SpeechService(this.settingsService);
  }

  /**
   * Renders the UI when the element enters the document.
   */
  connectedCallback() {
    this.render();
    document.addEventListener('click', this.handleClick, true);
  }

  /**
   * Cleanup when element is removed.
   */
  disconnectedCallback() {
    document.removeEventListener('click', this.handleClick, true);
    this.dragController?.detach?.();
    this.dragController = null;
    this.closeAllPopups();
    this.speechService.stop();
    this.isTtsSpeaking = false;
    this.currentSpokenEventId = null;
  }

  /**
   * Closes all open popups.
   */
  closeAllPopups() {
    document
      .querySelectorAll('.popup-overlay')
      .forEach(popup => popup.remove());
    this.setTopBarInteractive(true);
    this.resetTopBarBlur();
  }

  /**
   * Enables or disables interaction with the top navigation bar.
   *
   * When disabled, all buttons become non-interactive and their visual
   * appearance is adjusted to indicate the disabled state.
   *
   * @param {boolean} isInteractive - Whether the top bar should accept user interaction.
   */
  setTopBarInteractive(isInteractive) {
    const topBar = this.querySelector('top-bar');
    if (!topBar) return;

    topBar.style.pointerEvents = isInteractive ? 'auto' : 'none';
    topBar.style.opacity = isInteractive ? '1' : '0.9';

    const buttons = topBar.querySelectorAll('button');
    buttons.forEach(button => {
      button.disabled = !isInteractive;
      button.style.cursor = 'default';
    });
  }

  /**
  * Removes any blur and background effects previously applied to the top bar.
  *
  * This restores the top bar and its header to their default visual state.
  */
  resetTopBarBlur() {
    const topBar = this.querySelector('top-bar');
    const header = topBar?.querySelector('header[data-role="top-bar"]');
    if (!topBar) return;

    topBar.style.background = '';
    topBar.style.backdropFilter = '';
    topBar.style.webkitBackdropFilter = '';
    topBar.style.filter = 'none';
    if (header) {
      header.style.background = '';
      header.style.backdropFilter = '';
      header.style.webkitBackdropFilter = '';
      header.style.filter = 'none';
    }
  }

  /**
   * Applies the visual blur and background styling of a popup overlay
   * to the top navigation bar so that both elements appear visually consistent.
   *
   * @param {HTMLElement} popup - The popup overlay providing the blur and background values.
   */
  applyTopBarBlurFromPopup(popup) {
    const topBar = this.querySelector('top-bar') ?? document.querySelector?.('top-bar');
    const header = topBar?.querySelector('header[data-role="top-bar"]');
    if (!topBar || !header || !popup) return;

    const blurValue = popup.style.backdropFilter || popup.style.webkitBackdropFilter || 'blur(6px)';
    const backgroundValue = popup.style.background || popup.style.backgroundColor || 'rgba(0, 0, 0, 0.35)';
    const normalizedBlur = blurValue.includes('blur(') ? blurValue : 'blur(6px)';
    const contentBlur = 'blur(2px)';

    topBar.style.position = 'relative';
    topBar.style.zIndex = '3';
    topBar.style.isolation = 'isolate';
    topBar.style.backgroundColor = 'transparent';
    topBar.style.backdropFilter = normalizedBlur;
    topBar.style.webkitBackdropFilter = normalizedBlur;

    header.style.position = 'relative';
    header.style.zIndex = '1';
    header.style.backgroundColor = backgroundValue;
    header.style.backdropFilter = normalizedBlur;
    header.style.webkitBackdropFilter = normalizedBlur;
    header.style.boxShadow = 'none';
    header.style.filter = contentBlur;

    topBar.style.background = backgroundValue;
    topBar.style.backdropFilter = normalizedBlur;
    topBar.style.webkitBackdropFilter = normalizedBlur;
  }

  /**
   * Creates the top navigation bar.
   */
  createTopBar() {
    const bar = document.createElement('top-bar');
    bar.mode = 'back';

    bar.addEventListener('back-requested', () => {
      if (this.isTextView) {
        this.showLegal();
        return;
      }

      this.router?.back('/settings');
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
   * Creates the bottom navigation component.
   */
  createBottomNav() {
    const nav = document.createElement('bottom-nav');
    nav.active = 'settings';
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
      if (route) {
        this.router?.navigate(route);
      }
    });
    return nav;
  }

  /**
   * Returns whether the mandatory intro is still active for this app start.
   * While true, the legal screen keeps bottom navigation disabled so users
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
   * Main render method that structures the full layout with top bar and bottom nav.
   */
  render() {
    this.dragController?.detach?.();
    this.dragController = null;
    this.replaceChildren();

    const layout = document.createElement('div');
    layout.style.cssText = `
      display: flex;
      flex-direction: column;
      height: 100%;
      overflow: hidden;
    `;

    const topBar = this.createTopBar();
    topBar.style.flex = '0 0 auto';

    const screen = document.createElement('section');
    screen.className = 'legal-scroll-container';
    screen.style.cssText = `
      flex: 1 1 auto;
      min-height: 0;
      display: flex;
      justify-content: center;
      position: relative;
      background-image: url('Assets/_Images/SceneBase/Background_Bright.png');
      background-size: cover;
      background-position: center;
      background-repeat: no-repeat;
      overflow: hidden;
      user-select: none;
    `;

    const scrollViewport = document.createElement('div');
    scrollViewport.className = 'legal-scroll-viewport';
    scrollViewport.style.cssText = `
      flex: 1 1 auto;
      min-height: 0;
      width: 100%;
      display: flex;
      justify-content: center;
      overflow-y: auto;
      overflow-x: hidden;
      padding: 2.35rem 3.4rem 1.5rem;
      box-sizing: border-box;
      font-family: 'Lato', Arial, sans-serif;
      user-select: none;
      touch-action: pan-y;
      overscroll-behavior: none;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: none;
      -ms-overflow-style: none;
    `;
    scrollViewport.style.scrollbarWidth = 'none';
    scrollViewport.style.msOverflowStyle = 'none';

    const contentContainer = document.createElement('div');
    contentContainer.style.cssText = `
      width: 100%;
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
      min-height: 100%;
      padding-top: 0rem;
      padding-bottom: 1rem;
      user-select: none;
    `;

    // Initial view or text view
    if (!this.isTextView) {
      contentContainer.appendChild(this.createLegalMenu());
    } else {
      contentContainer.appendChild(this.createTextView());
    }

    scrollViewport.appendChild(contentContainer);
    screen.appendChild(scrollViewport);

    topBar.style.position = 'relative';
    topBar.style.zIndex = '2';

    const bottomNav = this.createBottomNav();
    bottomNav.style.flex = '0 0 auto';
    bottomNav.style.position = 'relative';
    bottomNav.style.zIndex = '2';
    bottomNav.style.display = this.isTextView ? 'none' : 'block';

    layout.append(topBar, screen, bottomNav);

    const scrollbarStyle = document.createElement('style');
    scrollbarStyle.textContent = `
      .legal-scroll-viewport::-webkit-scrollbar {
        display: none;
      }
    `;

    this.appendChild(layout);
    this.appendChild(scrollbarStyle);

    requestAnimationFrame(() => {
      this.setupDrag();
    });
  }

  /**
   * Creates the vertical drag controller and attaches it to the scroll container.
   */
  setupDrag() {
    const scrollContainer = this.querySelector('.legal-scroll-viewport');
    if (!scrollContainer) return;

    /**
     * Calculates vertical drag bounds for the legal content viewport.
     *
     * @returns {{min: number, max: number}} Drag bounds.
     */
    const calculateBounds = () => {
      const scrollHeight = scrollContainer.scrollHeight;
      const clientHeight = scrollContainer.clientHeight;
      const maxScroll = Math.max(0, scrollHeight - clientHeight);
      const overscrollAmount = clientHeight * 0.5;

      return {
        min: -overscrollAmount,
        max: maxScroll + overscrollAmount
      };
    };

    this.dragController = new VerticalSnapDragController(scrollContainer, {
      getBounds: calculateBounds,
      onScroll: () => {
        // Optional: Add effects here if needed
      }
    });

    this.dragController.attach();

    scrollContainer.style.overscrollBehavior = 'none';
    document.body.style.overscrollBehavior = 'none';
    scrollContainer.style.webkitOverflowScrolling = 'touch';

    scrollContainer.querySelectorAll('img').forEach(img => {
      img.draggable = false;
      img.style.webkitUserDrag = 'none';
      img.style.userDrag = 'none';
    });
  }

  /**
   * Creates the legal menu with three buttons.
   */
  createLegalMenu() {
    const inner = document.createElement('div');
    inner.className = 'text-center';

    let scale = 1;

    try {
      const raw = StorageService.get(StorageService.KEYS.SETTINGS, null);
      const settings = raw ? JSON.parse(raw) : null;

      if (settings?.fontSize) {
        scale = settings.fontSize;
      }
    } catch { }

    // Icon
    const icon = document.createElement('img');
    icon.src = 'Assets/_Images/IconsAndLogos/Icon_Legal_Big.png';
    icon.alt = 'Legal Icon';
    icon.draggable = false;
    icon.style.cssText = `
      width: 23.5%;
      margin: 0 auto 0.75rem;
      object-fit: contain;
      -webkit-user-drag: none;
      user-drag: none;
    `;

    // Title
    const title = document.createElement('h1');
    title.className = 'text-4xl font-semibold text-blue-900';
    title.style.fontFamily = 'Lato, Arial, sans-serif';
    title.style.fontSize = '1.75rem';
    title.style.margin = '0 0 3.75rem';
    title.textContent = 'Rechtliche Informationen';

    // Sponsor box
    const sponsorBox = document.createElement('div');
    sponsorBox.style.marginBottom = '4.1rem';
    const sponsorLogo = document.createElement('img');
    sponsorLogo.src = 'Assets/_Images/IconsAndLogos/Logo_Sponsor.png';
    sponsorLogo.alt = 'Sponsor';
    sponsorLogo.draggable = false;
    sponsorLogo.style.cssText = `
      width: 100%;
      max-width: 31.25rem;
      -webkit-user-drag: none;
      user-drag: none;
    `;
    sponsorBox.appendChild(sponsorLogo);

    // Buttons container
    const actionsDiv = document.createElement('div');
    actionsDiv.style.cssText = 'display: flex; flex-direction: column; gap: 1.85rem;';

    const buttons = [
      { label: 'IMPRESSUM', action: 'impressum' },
      { label: 'DATENSCHUTZ', action: 'datenschutz' },
      { label: 'NUTZUNGSBEDINGUNGEN', action: 'terms' }
    ];

    buttons.forEach(({ label, action }) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bg-blue-900 text-white font-semibold rounded tracking-wider hover:bg-blue-800 transition-colors';
      btn.style.cssText = `
        width: 100%;
        height: 3.55rem;
        padding: 0 1rem;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1.28rem;
        letter-spacing: 0.06rem;
        background-color: #11284e;
        cursor: default;
      `;
      const span = document.createElement('span');
      span.textContent = label;

      span.style.display = 'inline-block';
      span.style.fontSize = `${scale}em`;

      btn.appendChild(span);

      btn.dataset.action = action;
      actionsDiv.appendChild(btn);
    });

    inner.append(icon, title, sponsorBox, actionsDiv);

    const versionLabel = document.createElement('p');
    versionLabel.textContent = this.versionText;
    versionLabel.style.cssText = `
      margin-top: 1.8rem;
      color: #1d3f6f;
      font-size: ${this.versionFontSize};
      font-family: 'Lato', Arial, sans-serif;

    `;
    inner.appendChild(versionLabel);

    return inner;
  }

  /**
   * Creates the text view (for legal documents).
   */
  createTextView() {
    const inner = document.createElement('div');
    inner.className = 'w-full';
    inner.style.fontFamily = 'Lato, Arial, sans-serif';

    // Title
    const titleEl = document.createElement('h1');
    titleEl.className = 'text-3xl font-semibold text-blue-900 text-center mb-6';
    titleEl.style.cssText = `
      font-family: 'Lato', Arial, sans-serif;
      font-size: 1.65rem;
      line-height: 1.15;
      font-weight: 700;
      text-align: center;
      color: #11284e;
      margin-bottom: 3.25rem;
    `;
    titleEl.textContent = this.currentTextTitle || '';

    inner.appendChild(titleEl);

    // Actions bar (only on Datenschutz)
    if (this.currentTextTitle === 'Datenschutz') {
      const actionsBar = document.createElement('div');
      actionsBar.style.cssText = `
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 1rem;
        margin-bottom: 3.5rem;
      `;

      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';

      resetBtn.style.cssText = `
        height: 4.5rem;
        padding: 1rem 0.5rem;
        min-width: 17rem;
        border: 2px solid #11284e;
        background: transparent;
        color: #11284e;
        font-weight: 700;
        font-size: 1.05rem;
        border-radius: 0.5rem;
        cursor: default;
      `;
      resetBtn.textContent = 'APP ZURÜCKSETZEN';
      resetBtn.dataset.action = 'resetApp';

      const infoBtn = document.createElement('button');
      infoBtn.type = 'button';
      infoBtn.style.cssText = `
        position: absolute;
        right: 2rem;
        width: 3.5rem;
        height: 3.5rem;
        padding: 0;
        background: transparent;
        border: none;
        cursor: default;
      `;
      const infoImg = document.createElement('img');
      infoImg.src = 'Assets/_Images/Buttons/InfoCircle_1.png';
      infoImg.alt = 'Info';
      infoImg.style.cssText = 'width: 100%; height: 100%; object-fit: contain;';
      infoImg.draggable = false;
      infoBtn.dataset.action = 'showInfo';
      infoBtn.appendChild(infoImg);
      infoBtn.addEventListener('mouseenter', () => infoBtn.style.opacity = '1'); // For testing purposes
      infoBtn.addEventListener('mouseleave', () => infoBtn.style.opacity = '1');

      actionsBar.append(resetBtn, infoBtn);
      inner.appendChild(actionsBar);
    }

    // Content container
    const contentDiv = document.createElement('div');
    contentDiv.style.cssText = `
      font-size: 1rem;
      line-height: 1.75;
      margin-bottom: 2rem;
      width: 100%;
      overflow-y: visible;
      max-height: none;
      padding-bottom: 1rem;
      cursor: default;
    `;

    if (this.currentTextContent) {
      this.renderMarkdownInto(this.currentTextContent, contentDiv);
    }

    inner.appendChild(contentDiv);

    return inner;
  }

  /**
   * Shows the legal menu.
   */
  showLegal() {
    this.isTextView = false;
    this.currentTextTitle = null;
    this.currentTextContent = null;
    this.render();
  }

  /**
   * Shows information popup explaining the reset button.
   */
  showInfoPopup() {
    let scale = 1;

    try {
      const raw = StorageService.get(StorageService.KEYS.SETTINGS, null);
      const settings = raw ? JSON.parse(raw) : null;

      if (settings?.fontSize) {
        scale = settings.fontSize;
      }
    } catch { }

    this.setTopBarInteractive(false);
    const popup = document.createElement('div');
    popup.className = 'popup-overlay';
    popup.dataset.popup = 'info';
    popup.style.cssText = `
      position: absolute;
      inset: 0;
      display: flex;
      align-items: flex-start;
      justify-content: center;
      padding-top: 25rem;
      background: rgba(255, 255, 255, 0.5);
      backdrop-filter: blur(0px);
      -webkit-backdrop-filter: blur(0px);
      z-index: 9999;
      pointer-events: auto;
    `;

    this.applyTopBarBlurFromPopup(popup);

    const box = document.createElement('div');
    box.style.cssText = `
      width: 34rem;
      min-height: 21rem;
      background: #0b1a2d;
      color: #fff;
      border-radius: 1rem;
      padding: 2.35rem 2rem 2rem 2rem;
      text-align: center;
    `;

    box.style.display = 'flex';
    box.style.flexDirection = 'column';

    const scalable = document.createElement('div');
    scalable.style.fontSize = `${scale}em`;
    scalable.style.display = 'flex';
    scalable.style.flexDirection = 'column';
    scalable.style.alignItems = 'center';

    const title = document.createElement('h2');
    title.style.cssText = `
      font-size: 1.5rem;
      font-weight: 700;
      text-align: center;
      margin-top: -1.25rem;
      margin-bottom: 1.25rem;
      letter-spacing: 0.08rem;
    `;
    title.textContent = 'INFORMATION';

    const divider = document.createElement('div');
    divider.style.cssText = `
      width: 100%;
      height: 3px;
      background: rgba(255,255,255,1);
      margin-bottom: 1.5em;
    `;

    const text = document.createElement('p');
    text.style.cssText = `
      text-align: left;
      font-size: 1.1em;
      line-height: 1.6;
      margin-top: 1em;
      margin-bottom: 1.5em;
    `;
    text.textContent = 'Mit diesem Button kannst du deine App zurücksetzen. Sämtliche Daten, welche durch dein Spielen entstanden sind, werden gelöscht.';
    this.speechService.speak(text.textContent);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.style.cssText = `
      padding: 0.65rem 1.5rem;
      border: 0.1px solid #fff;
      color: #fff;
      background: transparent;
      border-radius: 4px; 
      font-weight: 700;
      font-size: 1.1em;
      min-width: 17rem;
      cursor: default;
    `;
    btn.textContent = 'OK';
    btn.dataset.action = 'closePopup';
    const screen = this.querySelector('.legal-scroll-container');

    box.append(title, divider);

    scalable.append(text, btn);

    box.append(scalable);
    popup.appendChild(box);
    screen.appendChild(popup);
    SoundService.play('textPopup2');
  }

  /**
   * Shows confirmation popup before resetting the app.
   */
  showResetPopup() {
    const popup = document.createElement('div');
    popup.className = 'popup-overlay';
    popup.dataset.popup = 'reset';

    popup.style.cssText = `
    position: absolute;
    inset: 0;
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 0 0.4rem;
    background: rgba(0, 0, 0, 0.45);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    z-index: 9999;
    overflow: hidden;
    box-sizing: border-box;
  `;
    const viewport = document.createElement('div');
    viewport.style.cssText = `
    position: relative;
    width: 100%;
    max-width: 30rem;
    display: flex;
    justify-content: center;
    align-items: center;
    border-radius: 1rem;
  `;

    const wrapper = document.createElement('div');
    wrapper.style.cssText = `
    --reset-scale: 1.55;
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;
    max-width: 30rem;
    margin-top: calc(10rem * var(--reset-scale));
  `;

    const character = document.createElement('img');
    character.src = 'Assets/IconsAndLogos/Icon_Cancel.png';
    character.alt = 'Character';
    character.draggable = false;
    character.style.cssText = `
    position: absolute;
    top: calc(-12.2rem * var(--reset-scale));
    left: 50%;
    transform: translateX(-50%);
    width: calc(22rem * var(--reset-scale));
    height: calc(13.6rem * var(--reset-scale));
    object-fit: contain;
    z-index: 0;
    pointer-events: none;
  `;

    this.applyTopBarBlurFromPopup(popup);

    const box = document.createElement('div');
    box.style.cssText = `
    width: 100%;
    min-height: 21.5rem;
    background: #0b1a2d;
    color: #fff;
    border-radius: 1rem;
    box-shadow: 0 18px 48px rgba(0,0,0,0.35);
    margin-top: 0;
    display: flex;
    flex-direction: column;
    padding: 2rem 1.15rem 1.35rem;
    box-sizing: border-box;
    z-index: 2;
    position: relative;
  `;

    const textWrapper = document.createElement('div');
    textWrapper.style.cssText = `
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2rem;
    margin-top: 0;
    margin-bottom: 1rem;
  `;

    const text1 = document.createElement('p');
    text1.textContent = 'Wenn du fortfährst wird die App zurückgesetzt.';
    text1.style.cssText = `
      text-align: left;
      font-size: 1.35rem;
      letter-spacing: 0.01em;
      line-height: 1.35;
      font-weight: 350;
  `;

    const text2 = document.createElement('p');
    text2.textContent =
      'Wenn du dies möchtest, drücke auf "DATEN LÖSCHEN". Falls nicht, drücke auf "ABBRECHEN".';
    text2.style.cssText = `
      text-align: left;
      font-size: 1.35rem;
      letter-spacing: 0.015em;
      line-height: 1.35;
      font-weight: 350;
  `;
    textWrapper.append(text1, text2);

    const actions = document.createElement('div');
    actions.style.cssText = `
    display: flex;
    gap: 4.2rem;
    margin-top: 2rem;
    padding-top: 0.75rem;
    margin-bottom: 0;
  `;

    const cancelBtn = document.createElement('button');
    cancelBtn.textContent = 'ABBRECHEN';
    cancelBtn.dataset.action = 'closePopup';
    cancelBtn.style.cssText = `
    white-space: nowrap;
    flex: 1;
    padding: 0.85rem 1.1rem;
    background: #ffffff;
    color: #11284e;
    border: 0.1px solid #fff;
    border-radius: 2px; 
    font-size: 0.95rem;
    font-weight: 700;
    letter-spacing: 0.03em;
    cursor: default;
  `;

    const deleteBtn = document.createElement('button');
    deleteBtn.textContent = 'DATEN LÖSCHEN';
    deleteBtn.dataset.action = 'confirmReset';
    deleteBtn.style.cssText = `
    white-space: nowrap;
    flex: 1;
    padding: 0.85rem 1.1rem;
    background: transparent;
    color: #fff;
    border: 0.1px solid #fff;
    border-radius: 2px; 
    font-size: 0.95rem;
    font-weight: 700;
    letter-spacing: 0.03em;
    cursor: default;
  `;

    actions.append(cancelBtn, deleteBtn);
    box.append(textWrapper, actions);

    wrapper.append(character, box);
    viewport.appendChild(wrapper);
    popup.appendChild(viewport);

    const screen = this.querySelector('.legal-scroll-container');
    screen?.appendChild(popup);
    this.setTopBarInteractive(false);
    requestAnimationFrame(() => this.applyTopBarBlurFromPopup(popup));
  }

  /**
   * Shows success popup after the app has been reset.
   */
  showResetSuccessPopup() {
    this.setTopBarInteractive(false);
    const popup = document.createElement('div');
    popup.className = 'popup-overlay';
    popup.dataset.popup = 'success';
    popup.style.cssText = `
      position: absolute;
      inset: 0;
      display: flex;
      align-items: flex-start;
      justify-content: center;
      padding-top: 30rem;
      background: rgba(255, 255, 255, 0.5);
      backdrop-filter: blur(0px);
      -webkit-backdrop-filter: blur(0px);
      z-index: 9999;
      pointer-events: auto;
    `;

    this.applyTopBarBlurFromPopup(popup);

    const box = document.createElement('div');
    box.style.cssText = `
      width: 34rem;
      min-height: 17rem;
      background: #0b1a2d;
      color: #fff;
      border-radius: 1rem;
      padding: 2.35rem 2rem 2rem 2rem;
      text-align: center;
      box-shadow: 0 18px 48px rgba(0,0,0,0.35);
      box-sizing: border-box;
    `;

    const title = document.createElement('h2');
    title.textContent = 'INFORMATION';
    title.style.cssText = `
      font-size: 1.5rem;
      font-weight: 700;
      text-align: center;
      margin-top: -1.25rem;
      margin-bottom: 1.25rem;
      letter-spacing: 0.08rem;
    `;

    const divider = document.createElement('div');
    divider.style.cssText = `
      width: 100%;
      height: 3px;
      background: rgba(255,255,255,1);
      margin-bottom: 2.5rem;
    `;

    const text = document.createElement('p');
    text.textContent = 'Die App wurde erfolgreich zurückgesetzt.';
    text.style.cssText = `
      text-align: left;
      font-size: 1.1rem;
      line-height: 1.6;
      margin-bottom: 2rem;
      margin-top: 2rem;
    `;

    const btn = document.createElement('button');
    btn.textContent = 'OK';
    btn.dataset.action = 'closePopup';
    btn.style.cssText = `
      padding: 0.65rem 1.5rem;
      border: 1px solid #fff;
      color: #fff;
      background: transparent;
      border-radius: 4px;
      font-weight: 700;
      font-size: 1.1rem;
      min-width: 17rem;
    `;

    box.append(title, divider, text, btn);
    popup.appendChild(box);

    const screen = this.querySelector('.legal-scroll-container');
    screen?.appendChild(popup);
    SoundService.play('textPopup2');
  }

  /**
   * Global click handler for all buttons inside the legal screen.
   */
  handleClick(event) {
    const path = event.composedPath?.() || [];
    const btn = path.find((node) => node instanceof HTMLElement && node.matches?.('button'))
      || event.target?.closest?.('button');

    if (!btn || !btn.dataset?.action) return;

    const action = btn.dataset.action;

    // Back button
    if (action === 'goBack') {
      event.stopPropagation();
      event.preventDefault();
      this.showLegal();
      return;
    }

    // Legal document buttons
    if (action === 'impressum') {
      this.showTextPageAsync('Assets/Resources/LegalNotice.txt', 'Impressum');
      return;
    }

    if (action === 'datenschutz') {
      this.showTextPageAsync('Assets/Resources/PrivacyPolicy.txt', 'Datenschutz');
      return;
    }

    if (action === 'terms') {
      this.showTextPageAsync('Assets/Resources/TermsOfUse.txt', 'Nutzungsbedingungen');
      return;
    }

    // Reset functionality
    if (action === 'resetApp') {
      this.showResetPopup();
      return;
    }

    if (action === 'showInfo') {
      this.showInfoPopup();
      return;
    }

    if (action === 'confirmReset') {
      event.stopPropagation();
      event.preventDefault();
      StorageService.clearAppData();
      const popup = event.target.closest('[data-popup="reset"]');
      if (popup) popup.remove();
      this.showResetSuccessPopup();
      return;
    }

    // Close popup
    if (action === 'closePopup') {
      event.stopPropagation();
      event.preventDefault();
      const popup = event.target.closest('[data-popup]');
      if (popup) popup.remove();
      this.setTopBarInteractive(true);
      this.resetTopBarBlur();
      return;
    }
  }

  /**
   * Loads and displays a legal text file asynchronously.
   */
  async showTextPageAsync(filePath, title) {
    try {
      const response = await fetch(filePath);
      const text = await response.text();

      this.isTextView = true;
      this.currentTextTitle = title;
      this.currentTextContent = text;
      this.render();
    } catch (err) {
      console.error('Error loading legal file:', err);
      alert(`Fehler beim Laden von ${title}`);
    }
  }

  /**
   * Parses a simplified markdown-like text format and renders it into
   * the provided container element.
   *
   * Supported features:
   * - Level-2 headings using "##"
   * - Empty line spacing
   * - Markdown-style links: [label](url)
   *
   * All other content is rendered as plain paragraphs with escaped HTML.
   *
   * @param {string} text - Source text to render.
   * @param {HTMLElement} container - Target container for the generated content.
   */
  renderMarkdownInto(text, container) {
    container.innerHTML = '';

    const lines = text.split(/\r?\n/);
    const linkRegex = /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g;

    lines.forEach(line => {
      const trimmed = line.trim();

      if (trimmed.startsWith('##')) {
        const heading = document.createElement('p');

        heading.style.fontSize = '1.3rem';
        heading.style.lineHeight = '1.18';
        heading.style.fontWeight = '700';
        heading.style.letterSpacing = '0.04em';
        heading.style.marginTop = '0.5rem';
        heading.style.marginBottom = '0.4rem';
        heading.style.color = '#11284e';

        const strong = document.createElement('strong');
        strong.textContent = trimmed.replace(/^#+\s*/, '');

        heading.appendChild(strong);
        container.appendChild(heading);
        return;
      }

      if (trimmed === '') {
        const empty = document.createElement('p');
        empty.innerHTML = '&nbsp;';
        container.appendChild(empty);
        return;
      }

      const paragraph = document.createElement('p');

      paragraph.style.fontSize = '1.2rem';
      paragraph.style.lineHeight = '1.0';
      paragraph.style.letterSpacing = '0.02em';
      paragraph.style.marginBottom = '0.25rem';
      paragraph.style.fontWeight = '500';

      let html = this.escapeHTML(line);

      html = html.replace(linkRegex, (_, label, url) => {
        return `
          <a
            href="${url}"
            target="_blank"
            rel="noopener noreferrer"
            style="
              color: #0000FF;
              text-decoration: underline;
            "
          >
            ${label}
          </a>
        `;
      });

      paragraph.innerHTML = html;
      container.appendChild(paragraph);
    });
  }

  /**
   * Escapes HTML-sensitive characters to prevent unintended HTML rendering.
   *
   * @param {string} str - Raw text that may contain HTML characters.
   * @returns {string} Escaped HTML-safe string.
   */
  escapeHTML(str) {
    return str
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }
}

/**
 * Registers the legal-screen custom element once.
 */
export function defineLegalScreen() {
  if (!customElements.get('legal-screen')) {
    customElements.define('legal-screen', LegalScreen);
  }
}
