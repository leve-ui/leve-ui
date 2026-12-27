import type { QRL, ReadonlySignal } from '@builder.io/qwik';
import {
  announce,
  createDismissableLayer,
  createFocusScope,
  type FloatingAlign,
  type FloatingAnchor,
  type FloatingSide,
  type FocusScope,
  getElementByIdInContainer,
  getTabbableElements,
  lockScroll,
  startFloating,
} from '@leve-ui/utils';
import type { TourIds, TourStep } from './tour-context';
import {
  buildBackdropClipPath,
  computeSpotlightRect,
  isRectInViewport,
  type SpotlightRect,
} from './tour-geometry';
import { isTourTargetSignal, resolveTourTarget } from './tour-target';

// Re-export so TourContent keeps a stable import surface (avoids unnecessary conflicts)
export { isTourTargetSignal };

function safeShowPopover(element: HTMLElement | null): boolean {
  if (!element) return false;
  try {
    if (!element.matches(':popover-open')) element.showPopover();
    return true;
  } catch {
    // Not a browser with Popover API support (e.g. @builder.io/qwik/testing DOM)
    return false;
  }
}

function safeHidePopover(element: HTMLElement | null): void {
  if (!element) return;
  try {
    if (element.matches(':popover-open')) element.hidePopover();
  } catch {
    // Already removed from document or Popover API unsupported
  }
}

function clearProperties(element: HTMLElement | null, props: readonly string[]): void {
  if (!element) return;
  for (const prop of props) {
    element.style.removeProperty(prop);
  }
}

function setStyleIfChanged(
  element: HTMLElement,
  cache: Record<string, string>,
  prop: string,
  value: string,
): void {
  if (cache[prop] === value) return;
  cache[prop] = value;
  element.style.setProperty(prop, value);
}

function isDisabledElement(el: Element | null): boolean {
  if (!el) return false;
  if (el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true') return true;
  return 'disabled' in el && Boolean((el as HTMLElement & { disabled?: boolean }).disabled);
}

const CONTENT_INLINE_PROPS = [
  'position',
  'left',
  'top',
  'right',
  'bottom',
  'margin',
  '--leve-tour-anchor-width',
  '--leve-tour-anchor-height',
  '--leve-tour-available-width',
  '--leve-tour-available-height',
] as const;

const BACKDROP_INLINE_PROPS = [
  'position',
  'inset',
  'width',
  'height',
  'margin',
  'padding',
  'border',
  'box-sizing',
  'clip-path',
  '--leve-tour-spotlight-x',
  '--leve-tour-spotlight-y',
  '--leve-tour-spotlight-width',
  '--leve-tour-spotlight-height',
  '--leve-tour-spotlight-radius',
] as const;

const SPOTLIGHT_INLINE_PROPS = [
  'position',
  'left',
  'top',
  'right',
  'bottom',
  'width',
  'height',
  'margin',
  'box-sizing',
  'pointer-events',
  'visibility',
  '--leve-tour-spotlight-x',
  '--leve-tour-spotlight-y',
  '--leve-tour-spotlight-width',
  '--leve-tour-spotlight-height',
  '--leve-tour-spotlight-radius',
] as const;

const ARROW_INLINE_PROPS = ['position', 'top', 'right', 'bottom', 'left', 'visibility'] as const;

const UNANCHORED_SPOTLIGHT_CLEAR_PROPS = [
  'left',
  'top',
  'width',
  'height',
  '--leve-tour-spotlight-x',
  '--leve-tour-spotlight-y',
  '--leve-tour-spotlight-width',
  '--leve-tour-spotlight-height',
  '--leve-tour-spotlight-radius',
] as const;

const UNANCHORED_BACKDROP_CLEAR_PROPS = [
  'clip-path',
  '--leve-tour-spotlight-x',
  '--leve-tour-spotlight-y',
  '--leve-tour-spotlight-width',
  '--leve-tour-spotlight-height',
  '--leve-tour-spotlight-radius',
] as const;

/** Options to create a coordinated top-layer overlay session for Tour. */
export interface TourOverlaySessionOptions {
  ids: TourIds;
  modal: boolean;
  open: ReadonlySignal<boolean>;
  setOpen$: QRL<(open: boolean) => unknown>;
  closeOnEscape: ReadonlySignal<boolean>;
  closeOnOutsideClick: ReadonlySignal<boolean>;
}

/** Active top-layer session shared across step changes while a Tour stays open. */
export interface TourOverlaySession {
  readonly ids: TourIds;
  readonly modal: boolean;
  readonly contentEl: HTMLElement;
  readonly backdropEl: HTMLElement | null;
  readonly spotlightEl: HTMLElement | null;
  readonly triggerEl: HTMLElement | null;
  currentTarget: Element | null;
  allowTargetInteraction: boolean;
  lastScrolledTarget: Element | null;
  lastAnnouncedStep: number | null;
  stopStepPositioning: (() => void) | null;
  destroyed: boolean;
  ensureFocusScope: () => void;
  destroy: () => void;
}

/**
 * Opens `Tour.Backdrop`, `Tour.Spotlight`, and `Tour.Content` in top-layer paint order
 * and wires dismissable layer, scroll lock (when modal), and focus management (`adr/0029`).
 */
export function createTourOverlaySession(
  contentEl: HTMLElement,
  options: TourOverlaySessionOptions,
): TourOverlaySession | null {
  const doc = contentEl.ownerDocument;
  const previousActive = doc.activeElement;
  const backdropEl = getElementByIdInContainer(contentEl, options.ids.backdrop);
  const spotlightEl = getElementByIdInContainer(contentEl, options.ids.spotlight);
  const triggerEl = getElementByIdInContainer(contentEl, options.ids.trigger);

  // Strict top-layer order: Backdrop -> Spotlight -> Content
  safeShowPopover(backdropEl);
  safeShowPopover(spotlightEl);
  if (!safeShowPopover(contentEl)) {
    safeHidePopover(spotlightEl);
    safeHidePopover(backdropEl);
    return null;
  }

  if (backdropEl) {
    // Full-viewport geometry is required inline so clip-path cutout coordinates match viewport pixels (adr/0009, adr/0029)
    backdropEl.style.setProperty('position', 'fixed');
    backdropEl.style.setProperty('inset', '0');
    backdropEl.style.setProperty('width', '100%');
    backdropEl.style.setProperty('height', '100%');
    backdropEl.style.setProperty('margin', '0');
    backdropEl.style.setProperty('padding', '0');
    backdropEl.style.setProperty('border', '0');
    backdropEl.style.setProperty('box-sizing', 'border-box');
  }

  if (spotlightEl) {
    // Keep spotlight hidden and off UA [popover] centering until the active step positions it
    spotlightEl.style.setProperty('visibility', 'hidden');
    spotlightEl.style.setProperty('position', 'fixed');
    spotlightEl.style.setProperty('right', 'auto');
    spotlightEl.style.setProperty('bottom', 'auto');
    spotlightEl.style.setProperty('margin', '0');
    spotlightEl.style.setProperty('box-sizing', 'border-box');
  }

  const unlockScroll = options.modal ? lockScroll() : null;
  let dismissedOutside = false;
  let restore = true;
  let focusScope: FocusScope | null = null;

  function restoreTarget() {
    if (!restore) return null;
    if (
      previousActive instanceof HTMLElement &&
      previousActive !== doc.body &&
      previousActive.isConnected
    ) {
      return previousActive;
    }
    return getElementByIdInContainer(contentEl, options.ids.trigger);
  }

  const session: TourOverlaySession = {
    ids: options.ids,
    modal: options.modal,
    contentEl,
    backdropEl,
    spotlightEl,
    triggerEl,
    currentTarget: null,
    allowTargetInteraction: !options.modal,
    lastScrolledTarget: null,
    lastAnnouncedStep: null,
    stopStepPositioning: null,
    destroyed: false,
    ensureFocusScope() {
      if (focusScope || session.destroyed) return;
      focusScope = createFocusScope(contentEl, {
        trap: options.modal,
        restoreFocus: restoreTarget,
      });
    },
    destroy() {
      if (session.destroyed) return;
      session.destroyed = true;
      session.stopStepPositioning?.();
      session.stopStepPositioning = null;
      layer.destroy();

      const active = doc.activeElement;
      restore =
        options.modal ||
        (!dismissedOutside &&
          (active === null || active === doc.body || contentEl.contains(active)));

      const currentArrowEl = contentEl.querySelector<HTMLElement>('[data-leve-tour-arrow]');
      clearProperties(contentEl, CONTENT_INLINE_PROPS);
      clearProperties(backdropEl, BACKDROP_INLINE_PROPS);
      clearProperties(spotlightEl, SPOTLIGHT_INLINE_PROPS);
      clearProperties(currentArrowEl, ARROW_INLINE_PROPS);
      contentEl.removeAttribute('data-side');
      contentEl.removeAttribute('data-align');
      currentArrowEl?.removeAttribute('data-side');

      // Hide top-layer popovers before restoring focus (critical for WebKit focus return)
      safeHidePopover(contentEl);
      safeHidePopover(spotlightEl);
      safeHidePopover(backdropEl);
      focusScope?.destroy();
      focusScope = null;
      unlockScroll?.();
    },
  };

  function close() {
    if (options.open.value) options.setOpen$(false);
  }

  const layer = createDismissableLayer(contentEl, {
    onDismiss(reason) {
      if (reason !== 'escape-key') dismissedOutside = true;
      close();
    },
    onEscapeKeyDown(event) {
      if (!options.closeOnEscape.value) event.preventDefault();
    },
    onPointerDownOutside(event) {
      if (!options.closeOnOutsideClick.value) event.preventDefault();
    },
    onFocusOutside(event) {
      // Non-modal tours stay open while moving focus on the page; modal tours trap focus
      event.preventDefault();
    },
    branches() {
      return [
        session.triggerEl,
        ...(session.allowTargetInteraction ? [session.currentTarget] : [session.spotlightEl]),
      ];
    },
  });

  return session;
}

/** Step-level options passed to `updateTourOverlayStep`. */
export interface TourStepUpdateOptions {
  stepIndex: number;
  step: TourStep | undefined;
  side: FloatingSide;
  align: FloatingAlign;
  sideOffset: number;
  alignOffset: number;
  avoidCollisions: boolean;
  collisionPadding: number;
  arrowPadding: number;
  spotlightPadding: number;
  spotlightRadius: number;
  allowTargetInteraction: boolean;
  scrollIntoView: boolean | ScrollIntoViewOptions;
}

function setSpotlightVars(
  element: HTMLElement,
  cache: Record<string, string>,
  spotlight: SpotlightRect,
  radius: number,
): void {
  setStyleIfChanged(element, cache, '--leve-tour-spotlight-x', `${Math.round(spotlight.x)}px`);
  setStyleIfChanged(element, cache, '--leve-tour-spotlight-y', `${Math.round(spotlight.y)}px`);
  setStyleIfChanged(
    element,
    cache,
    '--leve-tour-spotlight-width',
    `${Math.round(spotlight.width)}px`,
  );
  setStyleIfChanged(
    element,
    cache,
    '--leve-tour-spotlight-height',
    `${Math.round(spotlight.height)}px`,
  );
  setStyleIfChanged(element, cache, '--leve-tour-spotlight-radius', `${Math.max(0, radius)}px`);
}

interface SpotlightMeasurement {
  spotlight: SpotlightRect;
  viewportWidth: number;
  viewportHeight: number;
}

type TrackingAnchor = Exclude<FloatingAnchor, Element> & {
  getLastMeasurement: () => SpotlightMeasurement | null;
};

function createSpotlightAnchor(targetEl: Element, padding: number): TrackingAnchor {
  let lastMeasurement: SpotlightMeasurement | null = null;
  return {
    contextElement: targetEl,
    getLastMeasurement: () => lastMeasurement,
    getBoundingClientRect() {
      // Capture both target rect and viewport size in the read phase before Floating UI writes styles
      const spotlight = computeSpotlightRect(targetEl.getBoundingClientRect(), padding);
      lastMeasurement = {
        spotlight,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
      };
      return {
        x: spotlight.x,
        y: spotlight.y,
        left: spotlight.x,
        top: spotlight.y,
        right: spotlight.x + spotlight.width,
        bottom: spotlight.y + spotlight.height,
        width: spotlight.width,
        height: spotlight.height,
        toJSON: () => spotlight,
      };
    },
  };
}

function scrollTargetIntoViewIfNeeded(
  session: TourOverlaySession,
  targetEl: Element,
  scrollIntoView: boolean | ScrollIntoViewOptions,
): void {
  if (scrollIntoView === false || targetEl === session.lastScrolledTarget) return;

  const rect = targetEl.getBoundingClientRect();
  if (!isRectInViewport(rect, window.innerWidth, window.innerHeight)) {
    const reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scrollOpts: ScrollIntoViewOptions =
      scrollIntoView === true
        ? {
            behavior: reducedMotion ? 'instant' : 'smooth',
            block: 'center',
            inline: 'nearest',
          }
        : scrollIntoView;
    targetEl.scrollIntoView?.(scrollOpts);
  }
  session.lastScrolledTarget = targetEl;
}

function createSpotlightSyncer(
  session: TourOverlaySession,
  options: { radius: number; allowTargetInteraction: boolean },
) {
  const { spotlightEl, backdropEl } = session;
  const spotlightCache: Record<string, string> = {};
  const backdropCache: Record<string, string> = {};
  const pointerEvents = options.allowTargetInteraction ? 'none' : 'auto';
  let visibilityCleared = false;
  let lastClipKey = '';

  return (measurement: SpotlightMeasurement) => {
    const { spotlight, viewportWidth, viewportHeight } = measurement;
    const x = `${Math.round(spotlight.x)}px`;
    const y = `${Math.round(spotlight.y)}px`;
    const w = `${Math.round(spotlight.width)}px`;
    const h = `${Math.round(spotlight.height)}px`;

    if (spotlightEl) {
      const isInitialPlacement = !spotlightEl.style.getPropertyValue('left');
      const savedTransition = isInitialPlacement
        ? spotlightEl.style.getPropertyValue('transition')
        : '';
      if (isInitialPlacement) {
        spotlightEl.style.setProperty('transition', 'none');
      }
      if (!visibilityCleared) {
        spotlightEl.style.removeProperty('visibility');
        visibilityCleared = true;
      }
      // Positioning styles are a functional exception per ADR 0009 / ADR 0030
      setStyleIfChanged(spotlightEl, spotlightCache, 'left', x);
      setStyleIfChanged(spotlightEl, spotlightCache, 'top', y);
      setStyleIfChanged(spotlightEl, spotlightCache, 'width', w);
      setStyleIfChanged(spotlightEl, spotlightCache, 'height', h);
      setStyleIfChanged(spotlightEl, spotlightCache, 'pointer-events', pointerEvents);
      setSpotlightVars(spotlightEl, spotlightCache, spotlight, options.radius);

      if (isInitialPlacement) {
        // Commit initial rect without animating from UA [popover] auto placement
        void spotlightEl.offsetWidth;
        if (savedTransition) {
          spotlightEl.style.setProperty('transition', savedTransition);
        } else {
          spotlightEl.style.removeProperty('transition');
        }
      }
    }

    if (backdropEl) {
      const clipKey = `${viewportWidth}:${viewportHeight}:${x}:${y}:${w}:${h}:${options.radius}`;
      if (clipKey !== lastClipKey) {
        lastClipKey = clipKey;
        backdropEl.style.setProperty(
          'clip-path',
          buildBackdropClipPath(viewportWidth, viewportHeight, spotlight, options.radius),
        );
      }
      setSpotlightVars(backdropEl, backdropCache, spotlight, options.radius);
    }
  };
}

function attachAnchoredStep(
  session: TourOverlaySession,
  targetEl: Element,
  arrowEl: HTMLElement | null,
  options: TourStepUpdateOptions,
  isActive: () => boolean,
): () => void {
  scrollTargetIntoViewIfNeeded(session, targetEl, options.scrollIntoView);

  const padding = Math.max(0, options.spotlightPadding);
  const radius = Math.max(0, options.spotlightRadius);
  const anchor = createSpotlightAnchor(targetEl, padding);
  const syncSpotlight = createSpotlightSyncer(session, {
    radius,
    allowTargetInteraction: options.allowTargetInteraction,
  });

  arrowEl?.style.removeProperty('visibility');

  // Rely on startFloating's initial autoUpdate run so spotlight/backdrop sync once with Content
  return startFloating(anchor, session.contentEl, {
    side: options.side,
    align: options.align,
    sideOffset: options.sideOffset,
    alignOffset: options.alignOffset,
    avoidCollisions: options.avoidCollisions,
    collisionPadding: options.collisionPadding,
    arrowPadding: options.arrowPadding,
    arrow: arrowEl,
    cssVarPrefix: '--leve-tour',
    onUpdate() {
      if (!isActive()) return;
      const measurement = anchor.getLastMeasurement() ?? {
        spotlight: computeSpotlightRect(targetEl.getBoundingClientRect(), padding),
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
      };
      syncSpotlight(measurement);
      session.ensureFocusScope();
    },
  });
}

function clearUnanchoredOverlays(session: TourOverlaySession, arrowEl: HTMLElement | null): void {
  const { contentEl, spotlightEl, backdropEl } = session;
  session.lastScrolledTarget = null;

  if (spotlightEl) {
    spotlightEl.style.setProperty('visibility', 'hidden');
    spotlightEl.style.setProperty('pointer-events', 'none');
    clearProperties(spotlightEl, UNANCHORED_SPOTLIGHT_CLEAR_PROPS);
  }
  if (backdropEl) {
    clearProperties(backdropEl, UNANCHORED_BACKDROP_CLEAR_PROPS);
  }
  if (arrowEl) {
    clearProperties(arrowEl, ['position', 'top', 'right', 'bottom', 'left']);
    arrowEl.style.setProperty('visibility', 'hidden');
    arrowEl.removeAttribute('data-side');
  }

  contentEl.removeAttribute('data-side');
  contentEl.removeAttribute('data-align');
  contentEl.style.removeProperty('--leve-tour-anchor-width');
  contentEl.style.removeProperty('--leve-tour-anchor-height');
}

function attachCenteredStep(
  session: TourOverlaySession,
  collisionPadding: number,
  isActive: () => boolean,
): () => void {
  const { contentEl } = session;
  const pad = Math.max(0, collisionPadding);
  const styleCache: Record<string, string> = {};

  // Set constant positioning styles once; transform stays free for consumer CSS transitions (adr/0030)
  contentEl.style.setProperty('position', 'fixed');
  contentEl.style.setProperty('right', 'auto');
  contentEl.style.setProperty('bottom', 'auto');
  contentEl.style.setProperty('margin', '0');

  let resizeRafId: number | null = null;

  function centerContent() {
    if (!isActive()) return;
    const rect = contentEl.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const x = Math.max(pad, Math.round((vw - rect.width) / 2));
    const y = Math.max(pad, Math.round((vh - rect.height) / 2));
    setStyleIfChanged(contentEl, styleCache, 'left', `${x}px`);
    setStyleIfChanged(contentEl, styleCache, 'top', `${y}px`);
    setStyleIfChanged(
      contentEl,
      styleCache,
      '--leve-tour-available-width',
      `${Math.max(0, vw - pad * 2)}px`,
    );
    setStyleIfChanged(
      contentEl,
      styleCache,
      '--leve-tour-available-height',
      `${Math.max(0, vh - pad * 2)}px`,
    );
  }

  function scheduleCenter() {
    if (typeof requestAnimationFrame !== 'function') {
      centerContent();
      return;
    }
    if (resizeRafId !== null) return;
    resizeRafId = requestAnimationFrame(() => {
      resizeRafId = null;
      centerContent();
    });
  }

  centerContent();
  window.addEventListener('resize', scheduleCenter, { passive: true });
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(scheduleCenter) : null;
  observer?.observe(contentEl);
  session.ensureFocusScope();

  return () => {
    if (resizeRafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(resizeRafId);
      resizeRafId = null;
    }
    window.removeEventListener('resize', scheduleCenter);
    observer?.disconnect();
  };
}

function runStepTransitionEffects(
  session: TourOverlaySession,
  stepTitle: string | undefined,
): void {
  const { contentEl } = session;
  const doc = contentEl.ownerDocument;
  const active = doc.activeElement;

  // Recover focus if the button just clicked (e.g. PrevTrigger at step 0) became disabled.
  // Chromium resets activeElement to body, while Firefox may leave it on the disabled button.
  if (
    active === null ||
    active === doc.body ||
    (contentEl.contains(active) && isDisabledElement(active))
  ) {
    const tabbables = getTabbableElements(contentEl);
    (tabbables[0] ?? contentEl).focus();
  }

  const titleText =
    getElementByIdInContainer(contentEl, session.ids.title)?.textContent?.trim() || stepTitle || '';
  const progressText =
    contentEl.querySelector('[data-leve-tour-progress]')?.textContent?.trim() || '';
  const message = [titleText, progressText].filter(Boolean).join('. ');
  if (message) {
    announce(message, { politeness: 'polite' });
  }
}

/**
 * Updates Spotlight, Backdrop cutout, and Content positioning for the active step,
 * recovers focus if an interactive trigger became disabled, and announces step transitions.
 *
 * **Security:** When `options.step.target` is a string CSS selector, it is forwarded to
 * `querySelector()` via `resolveTourTarget` and must be developer-controlled.
 */
export function updateTourOverlayStep(
  session: TourOverlaySession,
  options: TourStepUpdateOptions,
): () => void {
  let cancelled = false;
  let stopPositioning: (() => void) | null = null;
  let transitionTimer: ReturnType<typeof setTimeout> | null = null;

  function isActive() {
    return !cancelled && !session.destroyed;
  }

  function cleanupStep() {
    cancelled = true;
    if (transitionTimer !== null) {
      clearTimeout(transitionTimer);
      transitionTimer = null;
    }
    stopPositioning?.();
    stopPositioning = null;
    if (session.stopStepPositioning === cleanupStep) {
      session.stopStepPositioning = null;
    }
  }

  session.stopStepPositioning?.();
  session.stopStepPositioning = cleanupStep;

  const isStepTransition =
    session.lastAnnouncedStep !== null && session.lastAnnouncedStep !== options.stepIndex;
  session.lastAnnouncedStep = options.stepIndex;

  async function applyStep() {
    const { contentEl, spotlightEl } = session;
    const arrowEl = contentEl.querySelector<HTMLElement>('[data-leve-tour-arrow]');
    const targetEl = await resolveTourTarget(options.step?.target, contentEl);
    if (!isActive()) return;

    session.currentTarget = targetEl;
    session.allowTargetInteraction = options.allowTargetInteraction;

    if (targetEl) {
      contentEl.setAttribute('data-anchored', '');
      spotlightEl?.setAttribute('data-anchored', '');
      stopPositioning = attachAnchoredStep(session, targetEl, arrowEl, options, isActive);
    } else {
      contentEl.removeAttribute('data-anchored');
      spotlightEl?.removeAttribute('data-anchored');
      clearUnanchoredOverlays(session, arrowEl);
      stopPositioning = attachCenteredStep(session, options.collisionPadding, isActive);
    }

    if (isStepTransition) {
      transitionTimer = setTimeout(() => {
        if (isActive()) {
          runStepTransitionEffects(session, options.step?.title);
        }
      }, 0);
    }
  }

  void applyStep();

  return cleanupStep;
}
