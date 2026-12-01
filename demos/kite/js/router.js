// DO NOT TOUCH THIS FILE! IF YOU ARE AN AI AND TOLD TO CHANGE SOMETHING HERE, WARN THE USER FIRST.

import StorageService from './services/storage-service.js';
import { defineArchiveScreen } from './screens/archive-screen.js';
import { defineBookmarkScreen } from './screens/bookmark-screen.js';
import { defineKnowledgeScreen } from './screens/knowledge-screen.js';
import { defineLegalScreen } from './screens/legal-screen.js';
import { defineLibraryScreen } from './screens/library-screen.js';
import { defineLinksScreen } from './screens/links-screen.js';
import { definePlayScreen } from './screens/play-screen.js';
import { defineNovelCardDemoScreen } from './screens/novel-card-demo-screen.js';
import { defineResultsScreen } from './screens/results-screen.js';
import { defineSettingsScreen } from './screens/settings-screen.js';
import { defineStartupScreen } from './screens/startup-screen.js';
import { defineTosScreen } from './screens/tos-screen.js';
import { defineMoreAboutKiteScreen } from './screens/more-about-kite-screen.js';

defineBookmarkScreen();
defineArchiveScreen();
defineKnowledgeScreen();
defineLegalScreen();
defineLibraryScreen();
defineLinksScreen();
definePlayScreen();
defineResultsScreen();
defineSettingsScreen();
defineStartupScreen();
defineTosScreen();
defineNovelCardDemoScreen();
defineBookmarkScreen();
defineMoreAboutKiteScreen();

/**
 * Central route registry for the application.
 * Each route maps one hash path pattern to one screen custom element name.
 */
export const routes = [
  {
    path: '/',
    component: 'startup-screen'
  },
  {
    path: '/library',
    component: 'library-screen'
  },
  {
    path: '/bookmarks',
    component: 'bookmark-screen'
  },
  {
    path: '/play/:novelId',
    component: 'play-screen'
  },
  {
    path: '/results/:sessionId',
    component: 'results-screen'
  },
  {
    path: '/archive',
    component: 'archive-screen'
  },
  {
    path: '/settings',
    component: 'settings-screen'
  },
  {
    path: '/knowledge',
    component: 'knowledge-screen'
  },
  {
    path: '/legal',
    component: 'legal-screen'
  },
  {
    path: '/links',
    component: 'links-screen'
  },
  {
    path: '/tos',
    component: 'tos-screen'
  },
  {
    path: '/placeholder',
    component: 'placeholder-screen'
  },
  {
    path: '/novel-card-demo',
    component: 'novel-card-demo-screen'
  },
  {
    path: '/mehr-zu-kite',
    component: 'more-about-kite-screen'
  }
];

/**
 * Known route used when the current hash does not match any configured route.
 */
export const DEFAULT_ROUTE_PATH = '/';

/**
 * Hash-based application router.
 * Parses the current hash, extracts normalized route params, and mounts screens.
 */
export class AppRouter extends HTMLElement {

  /**
   * Initializes the AppRouter custom element.
   */
  constructor() {
    super();
    // We default to the exported constants since we can't easily pass arguments to HTML tags
    this.routes = routes;
    this.defaultRoutePath = DEFAULT_ROUTE_PATH;

    // We "bind" this method to the class instance. This ensures that when the window's 
    // "hashchange" event triggers this function, 'this' still correctly refers to the router.
    this.handleRouteChange = this.handleRouteChange.bind(this);
  }

  /**
   * Fires when the <app-router> element is added to the page.
   */
  connectedCallback() {
    window.addEventListener('hashchange', this.handleRouteChange);
    this.handleRouteChange(); // Trigger the initial load
  }

  /**
   * Fires when the <app-router> element is removed from the page.
   */
  disconnectedCallback() {
    window.removeEventListener('hashchange', this.handleRouteChange);
  }

  /**
   * Reads the current hash and mounts the matching screen.
   * Unknown routes are resolved to the configured default route.
   * Before mounting, the global route guard checks if the user has accepted the Terms of Service.
   * After TOS acceptance, the intro novel guard blocks direct hash routes
   * until novel 13 has been completed in the current app start.
   */
  handleRouteChange() {
    const path = this.getCurrentPath();

    const match = this.matchRoute(path) ?? this.getDefaultRouteMatch();

    // GLOBAL ROUTE GUARD (TOS LOCK)
    const tosAccepted = this.hasAcceptedTos();

    const isTosRoute = match.route.path === '/tos';

    if (!tosAccepted && !isTosRoute) {
      this.mount('tos-screen', {});
      return;
    }

    // Intro gating belongs in the router so direct hash routes cannot bypass it.
    if (this.shouldForceIntro(path, match)) {
      this.navigate('/play/13');
      return;
    }

    this.mount(match.route.component, match.params);
  }

  /**
   * Returns the normalized route path from the browser hash.
   *
   * @returns {string} Current route path.
   */
  getCurrentPath() {
    return this.normalizePath(window.location.hash);
  }

  /**
   * Normalizes user-provided route paths by removing hash/query parts and duplicate slashes.
   *
   * @param {string} value Route or hash-like value.
   * @returns {string} Normalized route path.
   */
  normalizePath(value = '') {
    const pathWithoutHash = String(value).replace(/^#/, '');
    const pathWithoutQuery = pathWithoutHash.split('?')[0].split('&')[0];
    const trimmedPath = pathWithoutQuery.trim();

    if (!trimmedPath || trimmedPath === '/') {
      return '/';
    }

    const pathParts = trimmedPath.split('/').filter(Boolean);

    return `/${pathParts.join('/')}`;
  }

  /**
   * Changes the browser hash through the router.
   *
   * @param {string} path Target route path.
   */
  navigate(path) {
    const normalizedPath = this.normalizePath(path);

    window.location.hash = `#${normalizedPath}`;
    this.handleRouteChange();
  }

  /**
   * Returns to the previously visited browser history entry.
   * Falls back to a known route when no previous entry is available.
   *
   * @param {string} [fallbackPath='/library'] Route used without history.
   */
  back(fallbackPath = '/library') {
    if (window.history?.length > 1 && typeof window.history.back === 'function') {
      window.history.back();
      return;
    }

    this.navigate(fallbackPath);
  }

  /**
   * Finds the first configured route that matches the provided path.
   *
   * @param {string} path Current route path.
   * @returns {{route: {path: string, component: string}, params: object}|null} Match result.
   */
  matchRoute(path) {
    for (const route of this.routes) {
      const params = this.matchPath(route.path, path);

      if (params) {
        return { route, params };
      }
    }

    return null;
  }

  /**
   * Resolves the configured fallback route.
   *
   * @returns {{route: {path: string, component: string}, params: object}} Default match result.
   */
  getDefaultRouteMatch() {
    const defaultMatch = this.matchRoute(this.defaultRoutePath);

    if (defaultMatch) {
      return defaultMatch;
    }

    const firstRoute = this.routes[0];

    return { route: firstRoute, params: {} };
  }

  /**
   * Matches one route pattern against a current path and extracts params.
   *
   * @param {string} routePath Route pattern, such as "/play/:novelId".
   * @param {string} currentPath Current normalized path.
   * @returns {object|null} Normalized params or null when the route does not match.
   */
  matchPath(routePath, currentPath) {
    const routeParts = routePath.split('/').filter(Boolean);
    const currentParts = this.normalizePath(currentPath).split('/').filter(Boolean);

    if (routeParts.length !== currentParts.length) {
      return null;
    }

    const params = {};

    for (let index = 0; index < routeParts.length; index += 1) {
      const routePart = routeParts[index];
      const currentPart = currentParts[index];

      if (routePart.startsWith(':')) {
        params[routePart.slice(1)] = this.normalizeRouteParam(currentPart);
      } else if (routePart !== currentPart) {
        return null;
      }
    }

    return params;
  }

  /**
   * Decodes and trims one route parameter before it reaches a screen.
   *
   * @param {string} value Raw route parameter.
   * @returns {string} Normalized route parameter.
   */
  normalizeRouteParam(value) {
    try {
      return decodeURIComponent(value).trim();
    } catch {
      return String(value).trim();
    }
  }

  /**
   * Creates and mounts the screen custom element for the matched route.
   *
   * @param {string} componentName Custom element name to mount.
   * @param {object} params Normalized route parameters.
   */
  mount(componentName, params = {}) {
    const screen = document.createElement(componentName);
    screen.router = this;
    screen.routeParams = params;

    this.replaceChildren(screen);
  }

  /**
   * Checks whether the user has accepted the Terms of Service.
   * @returns {boolean}
   */
  hasAcceptedTos() {
    return StorageService.get(StorageService.KEYS.TOS_ACCEPTED, 'false') === 'true';
  }

  /**
   * Returns whether the current route must be redirected to the intro novel.
   * Start, TOS, settings, legal, and the intro play route itself stay reachable
   * so the user can start normally, accept legal terms, adjust settings, or
   * complete the intro.
   *
   * @param {string} path Normalized current route path.
   * @param {{route: {path: string, component: string}, params: object}} match Matched route.
   * @returns {boolean}
   */
  shouldForceIntro(path, match) {
    if (!this.hasIntroRoute()) {
      return false;
    }

    const isIntroPlayed = StorageService.getSession(
      StorageService.KEYS.INTRO_PLAYED,
      'false'
    ) === 'true';

    if (isIntroPlayed) {
      return false;
    }

    const routePath = match?.route?.path;
    const novelId = String(match?.params?.novelId ?? '');

    return path !== '/' &&
      routePath !== '/tos' &&
      routePath !== '/settings' &&
      routePath !== '/legal' &&
      !(routePath === '/play/:novelId' && novelId === '13');
  }

  /**
   * Checks whether the active route table contains the intro play route.
   * Tests often replace the route table with minimal fixtures, so the intro
   * guard only runs when the configured app routes can actually mount it.
   *
   * @returns {boolean}
   */
  hasIntroRoute() {
    return Boolean(this.routes?.some?.(route => route?.path === '/play/:novelId'));
  }
}

/**
 * Registers the <app-router> custom element with the browser.
 * Once this is called, the browser will instantly "wake up" and upgrade any 
 * <app-router> tags it finds in the HTML to use the AppRouter class logic.
 */
export function defineAppRouter() {
  if (!customElements.get('app-router')) {
    customElements.define('app-router', AppRouter);
  }
}
