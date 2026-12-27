import {
  component$,
  type NoSerialize,
  noSerialize,
  type PropsOf,
  type ReadonlySignal,
  type Signal,
  Slot,
  useComputed$,
  useContext,
  useSignal,
  useVisibleTask$,
} from '@builder.io/qwik';
import { dataAttr, type FloatingAlign, type FloatingSide } from '@leve-ui/utils';
import { tourContextId } from './tour-context';
import {
  createTourOverlaySession,
  isTourTargetSignal,
  type TourOverlaySession,
  updateTourOverlayStep,
} from './tour-overlay';

export type TourContentProps = PropsOf<'div'> & {
  /**
   * Default side of the target to place the tour dialog on. Flips when there is no room. Can be overridden per step.
   * @default 'bottom'
   */
  side?: FloatingSide;
  /**
   * Default alignment along that side. Can be overridden per step.
   * @default 'center'
   */
  align?: FloatingAlign;
  /**
   * Default distance from the target (or spotlight) in px. Can be overridden per step.
   * @default 0
   */
  sideOffset?: number;
  /**
   * Default offset along the side in px. Can be overridden per step.
   * @default 0
   */
  alignOffset?: number;
  /**
   * Whether to flip and shift the dialog to stay inside the viewport.
   * @default true
   */
  avoidCollisions?: boolean;
  /**
   * Padding from viewport edges when avoiding collisions or centering, in px.
   * @default 0
   */
  collisionPadding?: number;
  /**
   * Padding between `Tour.Arrow` and the corners of `Tour.Content`, in px.
   * @default 0
   */
  arrowPadding?: number;
  /**
   * Whether pressing Escape closes the tour.
   * @default true
   */
  closeOnEscape?: boolean;
  /**
   * Whether clicking outside `Tour.Content` (for example on `Tour.Backdrop`) closes the tour.
   * @default false
   */
  closeOnOutsideClick?: boolean;
};

interface TourFloatingDefaults {
  side: FloatingSide;
  align: FloatingAlign;
  sideOffset: number;
  alignOffset: number;
  avoidCollisions: boolean;
  collisionPadding: number;
  arrowPadding: number;
}

const TourController = component$<{
  elementRef: Signal<HTMLElement | undefined>;
  sessionSignal: Signal<NoSerialize<TourOverlaySession> | undefined>;
  floatingDefaults: ReadonlySignal<TourFloatingDefaults>;
  closeOnEscape: ReadonlySignal<boolean>;
  closeOnOutsideClick: ReadonlySignal<boolean>;
}>(({ elementRef, sessionSignal, floatingDefaults, closeOnEscape, closeOnOutsideClick }) => {
  const context = useContext(tourContextId);
  // biome-ignore lint/correctness/noQwikUseVisibleTask: mounted only while open; showPopover(), scroll lock, dismissable layer, and focus scope require the committed DOM (adr/0029)
  useVisibleTask$(
    ({ track, cleanup }) => {
      const open = track(() => context.open.value);
      const modal = track(() => context.modal.value);
      const element = elementRef.value;
      if (!element || !open) return;

      const session = createTourOverlaySession(element, {
        ids: context.ids,
        modal,
        open: context.open,
        setOpen$: context.setOpen$,
        closeOnEscape,
        closeOnOutsideClick,
      });
      if (!session) return;

      sessionSignal.value = noSerialize(session);
      cleanup(() => {
        sessionSignal.value = undefined;
        session.destroy();
      });
    },
    { strategy: 'document-ready' },
  );

  // biome-ignore lint/correctness/noQwikUseVisibleTask: mounted only while open; target resolution, spotlight cutout, Floating UI positioning, and live announcements require the committed DOM (adr/0030)
  useVisibleTask$(
    ({ track, cleanup }) => {
      const session = track(() => sessionSignal.value);
      const stepIndex = track(() => context.step.value);
      const step = track(() => context.currentStep.value);
      const defaults = track(() => floatingDefaults.value);
      const rootPadding = track(() => context.spotlightPadding.value);
      const rootRadius = track(() => context.spotlightRadius.value);
      const rootAllowInteraction = track(() => context.allowTargetInteraction.value);
      const scrollIntoView = track(() => context.scrollIntoView.value);
      const modal = track(() => context.modal.value);
      const stepTarget = step?.target;
      track(() => (isTourTargetSignal(stepTarget) ? stepTarget.value : null));

      if (!session) return;

      cleanup(
        updateTourOverlayStep(session, {
          stepIndex,
          step,
          side: step?.side ?? defaults.side,
          align: step?.align ?? defaults.align,
          sideOffset: step?.sideOffset ?? defaults.sideOffset,
          alignOffset: step?.alignOffset ?? defaults.alignOffset,
          avoidCollisions: defaults.avoidCollisions,
          collisionPadding: defaults.collisionPadding,
          arrowPadding: defaults.arrowPadding,
          spotlightPadding: step?.spotlightPadding ?? rootPadding,
          spotlightRadius: step?.spotlightRadius ?? rootRadius,
          allowTargetInteraction: step?.allowTargetInteraction ?? rootAllowInteraction ?? !modal,
          scrollIntoView,
        }),
      );
    },
    { strategy: 'document-ready' },
  );
  return null;
});

/**
 * Dialog panel for the active tour step (`role="dialog"`, `popover="manual"`).
 *
 * Coordinates top-layer visibility for `Tour.Backdrop`, `Tour.Spotlight`, and `Tour.Content` (`adr/0029`),
 * positions itself next to the target via Floating UI (`adr/0030`) or centered in the viewport when no target
 * is set, and manages focus and dismissal.
 */
export const TourContent = component$<TourContentProps>(
  ({
    side,
    align,
    sideOffset,
    alignOffset,
    avoidCollisions,
    collisionPadding,
    arrowPadding,
    closeOnEscape,
    closeOnOutsideClick,
    ...props
  }) => {
    const context = useContext(tourContextId);
    const ref = useSignal<HTMLElement>();
    const sessionSignal = useSignal<NoSerialize<TourOverlaySession>>();

    const closeOnEscapeSignal = useComputed$(() => closeOnEscape ?? true);
    const closeOnOutsideClickSignal = useComputed$(() => closeOnOutsideClick ?? false);
    const floatingDefaults = useComputed$<TourFloatingDefaults>(() => ({
      side: side ?? 'bottom',
      align: align ?? 'center',
      sideOffset: sideOffset ?? 0,
      alignOffset: alignOffset ?? 0,
      avoidCollisions: avoidCollisions ?? true,
      collisionPadding: collisionPadding ?? 0,
      arrowPadding: arrowPadding ?? 0,
    }));

    const currentStep = context.currentStep.value;
    const anchored = Boolean(currentStep?.target);

    return (
      <div
        tabIndex={-1}
        {...props}
        ref={ref}
        id={context.ids.content}
        role="dialog"
        popover="manual"
        aria-modal={context.modal.value ? 'true' : undefined}
        aria-labelledby={
          props['aria-labelledby'] ?? (props['aria-label'] ? undefined : context.ids.title)
        }
        aria-describedby={props['aria-describedby'] ?? context.ids.description}
        data-leve-tour-content=""
        data-state={context.open.value ? 'open' : 'closed'}
        data-step={context.step.value}
        data-step-id={currentStep?.id}
        data-anchored={dataAttr(anchored)}
      >
        <Slot />
        {context.open.value && (
          <TourController
            elementRef={ref}
            sessionSignal={sessionSignal}
            floatingDefaults={floatingDefaults}
            closeOnEscape={closeOnEscapeSignal}
            closeOnOutsideClick={closeOnOutsideClickSignal}
          />
        )}
      </div>
    );
  },
);
