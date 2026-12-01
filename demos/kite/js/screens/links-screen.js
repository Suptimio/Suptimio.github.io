import { VerticalSnapDragController } from '../utils/vertical-snap-drag-controller.js';

export class LinksScreen extends HTMLElement {
  /**
   * Initializes the links screen, router reference,
   * drag controller, and interaction handlers.
   */
  constructor() {
    super();
    this.router = null;

    this.handleRootClick = this.handleRootClick.bind(this);
    this.dragDistance = 0;

    this.dragController = null;
    this.previousBodyOverscroll = null;

    this.isScrolling = false;
    this.scrollEndTimer = null;
  }

  /**
   * Renders the screen when the component is attached to the DOM.
   */
  connectedCallback() {
    this.render();
  }

  /**
   * Cleans up the drag controller when the element is removed.
   */
  disconnectedCallback() {
    this.dragController?.detach?.();
    this.dragController = null;

    if (this.previousBodyOverscroll !== null) {
      document.body.style.overscrollBehavior = this.previousBodyOverscroll;
      this.previousBodyOverscroll = null;
    }
  }

  /**
   * Marks the screen as scrolling and resets the flag after a short delay.
   */
  handleScrollActivity() {
    this.isScrolling = true;

    if (this.scrollEndTimer) {
      clearTimeout(this.scrollEndTimer);
    }

    this.scrollEndTimer = setTimeout(() => {
      this.isScrolling = false;
    }, 120);
  }

  /**
   * Creates the top bar and wires navigation actions.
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
   * Creates the bottom navigation and maps navigation events to routes.
   */
  createBottomNav() {
    const nav = document.createElement('bottom-nav');

    nav.active = 'links';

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
   * Builds and mounts the full layout including
   * scroll container, content, and navigation bars.
   */
  render() {
    this.replaceChildren();

    const screen = document.createElement('section');

    screen.className = `
      links-screen
      relative w-full h-full
      flex flex-col items-center
      overflow-hidden
      text-[#2f4a6d]
      select-none
    `;

    screen.style.background = 'linear-gradient(to bottom, #ddeeff, #eff5ef)';

    const scrollContainer = document.createElement('div');
    scrollContainer.className = 'w-full h-full overflow-y-auto links-scroll';

    scrollContainer.style.scrollbarWidth = 'none';
    scrollContainer.style.msOverflowStyle = 'none';
    scrollContainer.style.webkitOverflowScrolling = 'touch';

    const style = document.createElement('style');
    style.textContent = `
      .links-scroll::-webkit-scrollbar {
        display: none;
      }

      .links-screen button {
      cursor: default;
      }
    `;

    const inner = document.createElement('div');
    inner.className = `mx-auto`;
    inner.style.maxWidth = '50rem';
    inner.style.padding = '3.4rem 3.6rem 4.3rem';

    const header = document.createElement('div');
    header.className = 'text-center mb-16';

    const logo = document.createElement('img');
    logo.src = './Assets/_Images/IconsAndLogos/Icon_Linklist.png';
    logo.alt = 'Links Icon';
    logo.draggable = false;
    logo.className = 'block mx-auto';
    logo.style.width = '10.5rem';

    const title = document.createElement('h1');
    title.className = 'font-bold text-kite-blue';
    title.style.fontSize = '1.9rem';
    title.textContent = 'WEITERFÜHRENDE LINKS';

    header.append(logo, title);

    const list = document.createElement('div');

    list.append(
      this.createBlock({
        title: 'KITE auf Linkedin',
        text: 'Raum für Austausch, Rückmeldungen und weitere Informationen rund um die KITE App.',
        image: './Assets/_Images/IconsAndLogos/Linkedin-Triffuns.png',
        url: 'https://www.linkedin.com/groups/16301070/'
      }),
      this.createBlock({
        title: 'Bundesweite Gründerinnenagentur',
        text: 'Die bga ist das zentrale Netzwerk für Gründerinnen in Deutschland. Auf dem Netzwerkportal findest du Informationen, Beratungsmöglichkeiten, Veranstaltungen und Kontakte zu Expert*innen. Ob du dich gerade in der Planung befindest oder bereits gegründet hast - die bga unterstützt dich mit Wissen, Inspiration und Vernetzung.',
        image: './Assets/_Images/IconsAndLogos/Logo_BGA.png',
        url: 'https://www.gruenderinnenagentur.de/home',
        isSmaller: true
      }),
      this.createBlock({
        title: 'HHN Lab für Sozioinformatik',
        text: 'Das Lab für Sozioinformatik erforscht, wie digitale Technologien unser Zusammenleben prägen - und wie sie gesellschaftlich verantwortungsvoll gestaltet werden können. In Projekten zu Themen wie KI, Gender und Partizipation entwickelt das Team praxisnahe Anwendungen, die soziale Wirkung entfalten.',
        image: './Assets/_Images/IconsAndLogos/logo_hhn_lab.png',
        url: 'https://www.hs-heilbronn.de/de/lab-sozioinformatik'
      }),
      this.createBlock({
        title: 'KITE-Projektseite',
        text: 'Hier erfährst du mehr über die Hintergründe der App. KITE wurde im Rahmen eines Forschungsprojekts entwickelt, um Gründerinnen mit KI-gestütztem Feedback zu unterstützen. Ziel ist es, Barrieren im Gründungsprozess sichtbar zu machen und Wege aufzuzeigen, sie zu überwinden. Gefördert vom Bundesministerium für Bildung, Familie, Senioren, Frauen und Jugend - gemeinsam mit der Hochschule Heilbronn und der bga.',
        image: './Assets/IconsAndLogos/Logo_Kite.png',
        url: 'https://kite-bga.de/home',
        isSpecial: true
      })
    );

    inner.append(header, list);
    scrollContainer.append(inner);
    screen.append(style, scrollContainer);

    const topBar = this.createTopBar();
    const bottomNav = this.createBottomNav();

    const layout = document.createElement('div');

    Object.assign(layout.style, {
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      overflow: 'hidden'
    });

    topBar.style.flex = '0 0 auto';
    bottomNav.style.flex = '0 0 auto';

    screen.style.flex = '1 1 auto';
    screen.style.minHeight = '0';

    layout.append(topBar, screen, bottomNav);

    this.append(layout);

    const schedule = globalThis.requestAnimationFrame ??
      ((cb) => setTimeout(cb, 0));

    schedule(() => {
      this.removeEventListener('click', this.handleRootClick);
      this.addEventListener('click', this.handleRootClick);

      this.setupDrag(scrollContainer);
    });
  }

  /**
   * Initializes vertical drag scrolling using the snap drag controller.
   */
  setupDrag(container) {
    if (!container) {
      return;
    }

    /**
     * Calculates vertical drag bounds for the links viewport.
     *
     * @returns {{min: number, max: number}} Drag bounds.
     */
    const calculateBounds = () => {
      const scrollHeight = container.scrollHeight;
      const clientHeight = container.clientHeight;
      const maxScroll = Math.max(0, scrollHeight - clientHeight);

      const overscrollAmount = clientHeight * 0.5;

      return {
        min: -overscrollAmount,
        max: maxScroll + overscrollAmount
      };
    };

    this.dragController = new VerticalSnapDragController(container, {
      getBounds: calculateBounds,
      onScroll: () => {
        this.handleScrollActivity();
      }
    });

    this.dragController.attach();
    container.addEventListener('scroll', () => {
      this.handleScrollActivity();
    });

    container.style.overscrollBehavior = 'none';
    if (this.previousBodyOverscroll === null) {
      this.previousBodyOverscroll = document.body.style.overscrollBehavior;
    }

    document.body.style.overscrollBehavior = 'none';
  }

  /**
   * Creates a single link block with title, description,
   * and clickable image button.
   */
  createBlock({ title, text, image, url, isSpecial = false, isSmaller = false }) {
    const block = document.createElement('div');
    block.className = 'mb-14';

    const heading = document.createElement('h2');
    heading.className = 'font-bold text-kite-blue';
    heading.style.fontSize = '1.65rem';
    heading.textContent = title;

    const paragraph = document.createElement('p');
    paragraph.className = 'mb-6 text-kite-blue leading-tight';
    paragraph.style.marginTop = '0.1rem';
    paragraph.style.fontSize = '1.25rem';
    paragraph.textContent = text;

    const button = document.createElement('button');
    button.dataset.url = url;
    button.className = 'w-full';

    if (isSpecial) {
      Object.assign(button.style, {
        background: '#ffffff',
        borderRadius: '0.65rem',
        height: '16rem',
        padding: '2.5rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      });
    } else if (isSmaller) {
      Object.assign(button.style, {
        background: '#ffffff',
        borderRadius: '0.65rem',
        padding: '1rem'
      });
    } else {
      button.style.background = 'none';
      button.style.border = 'none';
      button.style.padding = '0';
    }

    const img = document.createElement('img');
    img.src = image;
    img.alt = title;
    img.draggable = false;

    if (isSpecial) {
      Object.assign(img.style, {
        maxWidth: '100%',
        maxHeight: '100%',
        objectFit: 'contain',
        transform: 'scale(1.5)'
      });
    } else if (isSmaller) {
      Object.assign(img.style, {
        width: '85%',
        display: 'block',
        margin: '0 auto',
        borderRadius: '0.65rem'
      });
    } else {
      Object.assign(img.style, {
        width: '100%',
        borderRadius: '0.65rem'
      });
    }

    button.append(img);
    block.append(heading, paragraph, button);

    return block;
  }

  /**
   * Handles click events and opens links unless a drag occurred.
   */
  handleRootClick(event) {
    if (this.isScrolling) {
      return;
    } 

    const btn = event.target.closest('button');
    if (!btn) {
      return;
    }

    const url = btn.dataset.url;
    if (url) {
      window.open(url, '_blank');
    }
  }
}

/**
 * Registers the links-screen custom element.
 */
export function defineLinksScreen() {
  if (!customElements.get('links-screen')) {
    customElements.define('links-screen', LinksScreen);
  }
}
