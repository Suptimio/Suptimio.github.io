/**
 * Component Registry Entry Point
 * ------------------------------
 *
 * This module acts as the single initialization and export hub
 * for all Web Components used in the application.
 *
 * Architecture role:
 * - Ensures every component is registered exactly once
 *   via side-effect imports.
 * - Provides a single import surface for screens and services.
 * - Prevents duplicate custom element definitions.
 *
 * Notes:
 * - TODO components are not yet fully integrated or stabilized.
 */
import './bias-summary.js'; //TODO
import './archive-item.js';
import './bottom-nav.js';
import './burger-menu.js';
import './character-sprite.js';
import './character-stage.js';
import './choice-button.js';
import './choice-list.js';
import './dialog-box.js';
import './dialog-list.js';
import './eltern-scene.js';
import './empty-state.js';
import './error-state.js';
import './history-timeline.js'; //TODO
import './intro-scene.js';
import './loading-state.js';
import './novel-art-scene.js';
import './novel-card-details.js';
import './novel-card.js';
import './novel-counter.js'; //TODO
import './novel-grid.js';
import './pause-overlay.js';
import './progress-indicator.js'; //TODO
import './redo-choice-popup.js';
import './result-card.js'; //TODO
import './settings-range.js'; //TODO
import './settings-section.js'; //TODO
import './settings-toggle.js'; //TODO
import './resume-novel.js';
import './top-bar.js';
import './more-about-kite-buttons.js';
import './novel-counter.js';

export { BottomNav } from './bottom-nav.js';
export { ArchiveItem } from './archive-item.js';
export { ChoiceButton } from './choice-button.js';
export { ChoiceList } from './choice-list.js';
export { DialogBox } from './dialog-box.js';
export { DialogList } from './dialog-list.js';
export { EmptyState } from './empty-state.js';
export { ErrorState } from './error-state.js';
export { LoadingState } from './loading-state.js';
export { NovelCardDetails } from './novel-card-details.js';
export { NovelCard } from './novel-card.js';
export { NovelGrid } from './novel-grid.js';
export { NovelCounter } from './novel-counter.js';
export { MoreAboutKiteButtons } from './more-about-kite-buttons.js';
export { RedoChoicePopup } from './redo-choice-popup.js';
export { PauseOverlay } from './pause-overlay.js';
export { ResumeNovel } from './resume-novel.js';
export { TopBar } from './top-bar.js';
