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
import type { TourIds, TourStep, TourTarget } from './tour-context';

/** Computed rectangle for the tour spotlight cutout in viewport coordinates. */
export interface SpotlightRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

function roundCoord(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Expands a target bounding rectangle by `padding` (clamped at 0).
 */
export function computeSpotlightRect(
  rect: Pick<DOMRectReadOnly, 'left' | 'top' | 'width' | 'height'>,
  padding: number,
): SpotlightRect {
  const pad = Math.max(0, padding);
  return {
    x: rect.left - pad,
    y: rect.top - pad,
    width: Math.max(0, rect.width + pad * 2),
    height: Math.max(0, rect.height + pad * 2),
  };
}

/**
 * Builds an SVG `path(...)` CSS `clip-path` string that covers the viewport and cuts out
 * the spotlight rectangle using the default nonzero winding rule (CW outer, CCW inner).
 */
export function buildBackdropClipPath(
  viewportWidth: number,
  viewportHeight: number,
  spotlight: SpotlightRect,
  radius: number,
): string {
  const vw = Math.max(0, roundCoord(viewportWidth));
  const vh = Math.max(0, roundCoord(viewportHeight));
  const x = roundCoord(spotlight.x);
  const y = roundCoord(spotlight.y);
  const w = Math.max(0, roundCoord(spotlight.width));
  const h = Math.max(0, roundCoord(spotlight.height));

  const outer = `M 0 0 H ${vw} V ${vh} H 0 Z`;
  if (w <= 0 || h <= 0) {
    return `path("${outer}")`;
  }

  const r = Math.max(0, Math.min(roundCoord(radius), roundCoord(w / 2), roundCoord(h / 2)));
  const x2 = roundCoord(x + w);
  const y2 = roundCoord(y + h);

  if (r <= 0) {
    const inner = `M ${x} ${y} V ${y2} H ${x2} V ${y} Z`;
    return `path("${outer} ${inner}")`;
  }

  const xR1 = roundCoord(x + r);
  const xR2 = roundCoord(x2 - r);
  const yR1 = roundCoord(y + r);
  const yR2 = roundCoord(y2 - r);

  // Counter-clockwise rounded rectangle (sweep-flag = 0) subtracts from CW outer rect
  const inner = [
    `M ${xR1} ${y}`,
    `A ${r} ${r} 0 0 0 ${x} ${yR1}`,
    `V ${yR2}`,
    `A ${r} ${r} 0 0 0 ${xR1} ${y2}`,
    `H ${xR2}`,
    `A ${r} ${r} 0 0 0 ${x2} ${yR2}`,
    `V ${yR1}`,
    `A ${r} ${r} 0 0 0 ${xR2} ${y}`,
    'Z',
  ].join(' ');

  return `path("${outer} ${inner}")`;
}

/**
 * Checks whether a bounding rectangle lies completely inside the viewport.
 */
export function isRectInViewport(
  rect: Pick<DOMRectReadOnly, 'top' | 'left' | 'bottom' | 'right'>,
  viewportWidth: number,
  viewportHeight: number,
): boolean {
  return (
    rect.top >= 0 && rect.left >= 0 && rect.bottom <= viewportHeight && rect.right <= viewportWidth
  );
}

/**
 * Checks whether a target descriptor is a Qwik signal-like object.
 */
export function isTourTargetSignal(
  target: TourTarget | undefined,
): target is ReadonlySignal<Element | null | undefined> {
  return typeof target === 'object' && target !== null && 'value' in target;
}

/**
 * Resolves a `TourTarget` to a connected DOM `Element`, or `null` when absent/disconnected.
 */
export async function resolveTourTarget(
  target: TourTarget | undefined,
  ownerEl: HTMLElement,
): Promise<Element | null> {
  if (target == null) return null;

  if (typeof target === 'string') {
    const trimmed = target.trim();
    if (!trimmed) return null;
    try {
      const tourRoot = ownerEl.closest('[data-leve-tour]');
      const root = ownerEl.getRootNode();
      const el =
        tourRoot?.querySelector(trimmed) ??
        (root && typeof (root as Document | ShadowRoot).querySelector === 'function'
          ? (root as Document | ShadowRoot).querySelector(trimmed)
          : null) ??
        ownerEl.ownerDocument.querySelector(trimmed);
      return el?.isConnected ? el : null;
    } catch {
      return null;
    }
  }

  if (typeof target === 'function') {
    const el = await target();
    return el?.isConnected ? el : null;
  }

  if (isTourTargetSignal(target)) {
    const el = target.value;
    return el?.isConnected ? el : null;
  }

  return null;
}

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

function setSpotlightVars(element: HTMLElement, spotlight: SpotlightRect, radius: number): void {
  element.style.setProperty('--leve-tour-spotlight-x', `${Math.round(spotlight.x)}px`);
  element.style.setProperty('--leve-tour-spotlight-y', `${Math.round(spotlight.y)}px`);
  element.style.setProperty('--leve-tour-spotlight-width', `${Math.round(spotlight.width)}px`);
  element.style.setProperty('--leve-tour-spotlight-height', `${Math.round(spotlight.height)}px`);
  element.style.setProperty('--leve-tour-spotlight-radius', `${Math.max(0, radius)}px`);
}

function createPaddedAnchor(targetEl: Element, padding: number): FloatingAnchor {
  return {
    contextElement: targetEl,
    getBoundingClientRect() {
      const s = computeSpotlightRect(targetEl.getBoundingClientRect(), padding);
      return {
        x: s.x,
        y: s.y,
        left: s.x,
        top: s.y,
        right: s.x + s.width,
        bottom: s.y + s.height,
        width: s.width,
        height: s.height,
        toJSON: () => s,
      };
    },
  };
}

/**
 * Updates Spotlight, Backdrop cutout, and Content positioning for the active step,
 * recovers focus if an interactive trigger became disabled, and announces step transitions.
 */
export function updateTourOverlayStep(
  session: TourOverlaySession,
  options: TourStepUpdateOptions,
): () => void {
  let cancelled = false;
  let stopPositioning: (() => void) | null = null;
  let transitionTimer: ReturnType<typeof setTimeout> | null = null;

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
    const { contentEl, backdropEl, spotlightEl } = session;
    const arrowEl = contentEl.querySelector<HTMLElement>('[data-leve-tour-arrow]');
    const targetEl = await resolveTourTarget(options.step?.target, contentEl);
    if (cancelled || session.destroyed) return;

    session.currentTarget = targetEl;
    session.allowTargetInteraction = options.allowTargetInteraction;

    if (targetEl) {
      contentEl.setAttribute('data-anchored', '');
      spotlightEl?.setAttribute('data-anchored', '');
    } else {
      contentEl.removeAttribute('data-anchored');
      spotlightEl?.removeAttribute('data-anchored');
    }

    if (targetEl) {
      const anchoredTarget = targetEl;
      if (options.scrollIntoView !== false && anchoredTarget !== session.lastScrolledTarget) {
        const rect = anchoredTarget.getBoundingClientRect();
        if (!isRectInViewport(rect, window.innerWidth, window.innerHeight)) {
          const reducedMotion =
            typeof window.matchMedia === 'function' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          const scrollOpts: ScrollIntoViewOptions =
            options.scrollIntoView === true
              ? {
                  behavior: reducedMotion ? 'instant' : 'smooth',
                  block: 'center',
                  inline: 'nearest',
                }
              : options.scrollIntoView;
          anchoredTarget.scrollIntoView?.(scrollOpts);
        }
        session.lastScrolledTarget = anchoredTarget;
      }

      const padding = Math.max(0, options.spotlightPadding);
      const radius = Math.max(0, options.spotlightRadius);

      function syncSpotlightAndBackdrop() {
        if (cancelled || session.destroyed) return;
        const spotlight = computeSpotlightRect(anchoredTarget.getBoundingClientRect(), padding);
        if (spotlightEl) {
          const isInitialPlacement = !spotlightEl.style.getPropertyValue('left');
          const savedTransition = isInitialPlacement
            ? spotlightEl.style.getPropertyValue('transition')
            : '';
          if (isInitialPlacement) {
            spotlightEl.style.setProperty('transition', 'none');
          }
          // Positioning styles are a functional exception per ADR 0009 / ADR 0030
          spotlightEl.style.removeProperty('visibility');
          spotlightEl.style.setProperty('position', 'fixed');
          spotlightEl.style.setProperty('left', `${Math.round(spotlight.x)}px`);
          spotlightEl.style.setProperty('top', `${Math.round(spotlight.y)}px`);
          spotlightEl.style.setProperty('right', 'auto');
          spotlightEl.style.setProperty('bottom', 'auto');
          spotlightEl.style.setProperty('width', `${Math.round(spotlight.width)}px`);
          spotlightEl.style.setProperty('height', `${Math.round(spotlight.height)}px`);
          spotlightEl.style.setProperty('margin', '0');
          spotlightEl.style.setProperty('box-sizing', 'border-box');
          spotlightEl.style.setProperty(
            'pointer-events',
            options.allowTargetInteraction ? 'none' : 'auto',
          );
          setSpotlightVars(spotlightEl, spotlight, radius);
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
          backdropEl.style.setProperty(
            'clip-path',
            buildBackdropClipPath(window.innerWidth, window.innerHeight, spotlight, radius),
          );
          setSpotlightVars(backdropEl, spotlight, radius);
        }
      }

      arrowEl?.style.removeProperty('visibility');
      syncSpotlightAndBackdrop();

      const anchor: FloatingAnchor =
        padding > 0 ? createPaddedAnchor(anchoredTarget, padding) : anchoredTarget;
      stopPositioning = startFloating(anchor, contentEl, {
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
          syncSpotlightAndBackdrop();
          session.ensureFocusScope();
        },
      });
    } else {
      session.lastScrolledTarget = null;

      if (spotlightEl) {
        spotlightEl.style.setProperty('visibility', 'hidden');
        spotlightEl.style.setProperty('pointer-events', 'none');
        clearProperties(spotlightEl, [
          'left',
          'top',
          'width',
          'height',
          '--leve-tour-spotlight-x',
          '--leve-tour-spotlight-y',
          '--leve-tour-spotlight-width',
          '--leve-tour-spotlight-height',
          '--leve-tour-spotlight-radius',
        ]);
      }
      if (backdropEl) {
        clearProperties(backdropEl, [
          'clip-path',
          '--leve-tour-spotlight-x',
          '--leve-tour-spotlight-y',
          '--leve-tour-spotlight-width',
          '--leve-tour-spotlight-height',
          '--leve-tour-spotlight-radius',
        ]);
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

      function centerContent() {
        if (cancelled || session.destroyed) return;
        const rect = contentEl.getBoundingClientRect();
        const pad = Math.max(0, options.collisionPadding);
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const x = Math.max(pad, Math.round((vw - rect.width) / 2));
        const y = Math.max(pad, Math.round((vh - rect.height) / 2));
        // Transform is intentionally avoided so consumer CSS transitions can use transform (adr/0030)
        contentEl.style.setProperty('position', 'fixed');
        contentEl.style.setProperty('left', `${x}px`);
        contentEl.style.setProperty('top', `${y}px`);
        contentEl.style.setProperty('right', 'auto');
        contentEl.style.setProperty('bottom', 'auto');
        contentEl.style.setProperty('margin', '0');
        contentEl.style.setProperty(
          '--leve-tour-available-width',
          `${Math.max(0, vw - pad * 2)}px`,
        );
        contentEl.style.setProperty(
          '--leve-tour-available-height',
          `${Math.max(0, vh - pad * 2)}px`,
        );
      }

      centerContent();
      window.addEventListener('resize', centerContent);
      const observer =
        typeof ResizeObserver === 'function' ? new ResizeObserver(centerContent) : null;
      observer?.observe(contentEl);
      stopPositioning = () => {
        window.removeEventListener('resize', centerContent);
        observer?.disconnect();
      };
      session.ensureFocusScope();
    }

    if (isStepTransition) {
      transitionTimer = setTimeout(() => {
        if (cancelled || session.destroyed) return;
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
          getElementByIdInContainer(contentEl, session.ids.title)?.textContent?.trim() ||
          options.step?.title ||
          '';
        const progressText =
          contentEl.querySelector('[data-leve-tour-progress]')?.textContent?.trim() || '';
        const message = [titleText, progressText].filter(Boolean).join('. ');
        if (message) {
          announce(message, { politeness: 'polite' });
        }
      }, 0);
    }
  }

  void applyStep();

  return cleanupStep;
}
