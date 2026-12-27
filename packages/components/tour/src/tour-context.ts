import { createContextId, type QRL, type ReadonlySignal, useContext } from '@builder.io/qwik';
import type { FloatingAlign, FloatingSide } from '@leve-ui/utils';

/**
 * Target element for a tour step.
 * Can be a CSS selector string, a Qwik signal holding an element, a QRL returning an element, or `null` for a centered step.
 *
 * **Security:** String values are passed directly to `querySelector()` and must be
 * developer-controlled, not derived from untrusted user input.
 */
export type TourTarget =
  | string
  | ReadonlySignal<Element | null | undefined>
  | QRL<() => Element | null | undefined>
  | null;

/**
 * Definition of a single step in a Tour.
 */
export interface TourStep<T = unknown> {
  /** Optional unique identifier for the step, exposed as `data-step-id` on `Tour.Content`. */
  id?: string;
  /**
   * Target element selector, signal ref, QRL resolver, or `null`/omitted to center in the viewport.
   * String CSS selectors must be developer-controlled (never constructed from untrusted input).
   */
  target?: TourTarget;
  /** Step heading rendered inside `Tour.Title`. */
  title?: string;
  /** Step body description rendered inside `Tour.Description`. */
  description?: string;
  /** Preferred side of the target to place `Tour.Content` on. Overrides `Tour.Content`'s `side`. */
  side?: FloatingSide;
  /** Preferred alignment along the side. Overrides `Tour.Content`'s `align`. */
  align?: FloatingAlign;
  /** Distance from the target (or spotlight) in px. Overrides `Tour.Content`'s `sideOffset`. */
  sideOffset?: number;
  /** Offset along the side in px. Overrides `Tour.Content`'s `alignOffset`. */
  alignOffset?: number;
  /** Extra padding around the target for the spotlight cutout in px. Overrides `Tour.Root`'s `spotlightPadding`. */
  spotlightPadding?: number;
  /** Border radius of the spotlight cutout in px. Overrides `Tour.Root`'s `spotlightRadius`. */
  spotlightRadius?: number;
  /** Whether users can interact with the highlighted target element. Overrides `Tour.Root`'s `allowTargetInteraction`. */
  allowTargetInteraction?: boolean;
  /** Arbitrary serializable consumer metadata attached to the step. */
  data?: T;
}

/** Element IDs wired across Tour parts for accessibility relationships. */
export interface TourIds {
  trigger: string;
  backdrop: string;
  spotlight: string;
  content: string;
  title: string;
  description: string;
}

/** Internal context shared across Tour parts. */
export interface TourContext {
  ids: TourIds;
  open: ReadonlySignal<boolean>;
  setOpen$: QRL<(open: boolean) => Promise<void>>;
  steps: ReadonlySignal<TourStep[]>;
  step: ReadonlySignal<number>;
  currentStep: ReadonlySignal<TourStep | undefined>;
  totalSteps: ReadonlySignal<number>;
  isFirstStep: ReadonlySignal<boolean>;
  isLastStep: ReadonlySignal<boolean>;
  modal: ReadonlySignal<boolean>;
  spotlightPadding: ReadonlySignal<number>;
  spotlightRadius: ReadonlySignal<number>;
  allowTargetInteraction: ReadonlySignal<boolean | undefined>;
  scrollIntoView: ReadonlySignal<boolean | ScrollIntoViewOptions>;
  open$: QRL<() => Promise<void>>;
  close$: QRL<() => Promise<void>>;
  next$: QRL<() => Promise<void>>;
  prev$: QRL<() => Promise<void>>;
  goTo$: QRL<(index: number) => Promise<void>>;
  complete$: QRL<() => Promise<void>>;
}

/** Public tour state and actions returned by `useTour()`. */
export interface UseTourReturn<T = unknown> {
  /** Whether the tour is currently open. */
  open: ReadonlySignal<boolean>;
  /** Current 0-based step index. */
  step: ReadonlySignal<number>;
  /** All configured tour steps. */
  steps: ReadonlySignal<TourStep<T>[]>;
  /** Currently active step, or `undefined` when `steps` is empty. */
  currentStep: ReadonlySignal<TourStep<T> | undefined>;
  /** Total number of steps. */
  totalSteps: ReadonlySignal<number>;
  /** Whether the active step is the first step (`step <= 0`). */
  isFirstStep: ReadonlySignal<boolean>;
  /** Whether the active step is the last step (or `steps` is empty). */
  isLastStep: ReadonlySignal<boolean>;
  /** Opens the tour. */
  open$: QRL<() => Promise<void>>;
  /** Closes the tour without triggering `onComplete$`. */
  close$: QRL<() => Promise<void>>;
  /** Advances to the next step (clamped at the last step). */
  next$: QRL<() => Promise<void>>;
  /** Moves to the previous step (clamped at step 0). */
  prev$: QRL<() => Promise<void>>;
  /** Jumps to a specific 0-based step index (clamped within bounds). */
  goTo$: QRL<(index: number) => Promise<void>>;
}

export const tourContextId = createContextId<TourContext>('leve-ui.tour');

/**
 * Returns reactive state and navigation actions for the nearest `Tour.Root`.
 *
 * @example
 * const tour = Tour.useTour();
 * <button type="button" onClick$={() => tour.goTo$(0)}>Restart</button>
 */
export const useTour = <T = unknown>(): UseTourReturn<T> => {
  const {
    open,
    step,
    steps,
    currentStep,
    totalSteps,
    isFirstStep,
    isLastStep,
    open$,
    close$,
    next$,
    prev$,
    goTo$,
  } = useContext(tourContextId);

  return {
    open,
    step,
    steps,
    currentStep,
    totalSteps,
    isFirstStep,
    isLastStep,
    open$,
    close$,
    next$,
    prev$,
    goTo$,
  } as unknown as UseTourReturn<T>;
};
