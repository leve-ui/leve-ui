import {
  $,
  component$,
  type PropsOf,
  type QRL,
  type Signal,
  Slot,
  useComputed$,
  useContextProvider,
  useId,
  useSignal,
  useTask$,
} from '@builder.io/qwik';
import { clamp } from '@leve-ui/utils';
import { useControllableState } from '@leve-ui/utils/qwik';
import { type TourIds, type TourStep, tourContextId } from './tour-context';

export type TourRootProps = PropsOf<'div'> & {
  /** Ordered list of steps to display in the tour. */
  steps: TourStep[];
  /** Overrides the element IDs of the parts. */
  ids?: Partial<TourIds>;
  /**
   * Whether the tour is open initially (uncontrolled). Opens when the page resumes.
   * @default false
   */
  defaultOpen?: boolean;
  /** A signal with the open state (controlled). */
  'bind:open'?: Signal<boolean>;
  /** Called when the tour opens or closes. */
  onOpenChange$?: QRL<(open: boolean) => void>;
  /**
   * Initial 0-based step index when uncontrolled. Also used as the reset step when reopening an uncontrolled tour.
   * @default 0
   */
  defaultStep?: number;
  /** A signal holding the active 0-based step index (controlled). */
  'bind:step'?: Signal<number>;
  /** Called when the active step changes. */
  onStepChange$?: QRL<(step: number) => void>;
  /** Called when the user activates `Tour.NextTrigger` on the final step (with `closeOnLastStep` enabled). */
  onComplete$?: QRL<() => void>;
  /**
   * Whether the tour acts as a modal dialog (traps focus, locks page scroll, blocks target interaction by default).
   * @default false
   */
  modal?: boolean;
  /**
   * Extra padding around the highlighted target element in px. Can be overridden per step.
   * @default 0
   */
  spotlightPadding?: number;
  /**
   * Border radius of the spotlight cutout in px. Can be overridden per step.
   * @default 0
   */
  spotlightRadius?: number;
  /**
   * Whether users can click and interact with the highlighted target element. Defaults to `!modal`. Can be overridden per step.
   */
  allowTargetInteraction?: boolean;
  /**
   * Whether to automatically scroll off-screen target elements into view when changing steps.
   * @default true
   */
  scrollIntoView?: boolean | ScrollIntoViewOptions;
};

function clampStep(step: number, total: number): number {
  const max = Math.max(0, total - 1);
  if (!Number.isFinite(step)) return 0;
  return clamp(Math.floor(step), 0, max);
}

/**
 * Root container for the Tour component. Holds open and active step state and provides Context to all parts.
 *
 * There is no WAI-ARIA APG pattern for Tour. Each step renders `Tour.Content` as a non-modal (or modal when
 * `modal` is set) `role="dialog"` in the top layer (`adr/0029`) anchored to the active target with Floating UI
 * (`adr/0030`) or centered in the viewport when no target is specified.
 */
export const TourRoot = component$<TourRootProps>((allProps) => {
  const {
    steps: _steps,
    ids: propIds,
    defaultOpen = false,
    'bind:open': bindOpen,
    onOpenChange$,
    defaultStep = 0,
    'bind:step': bindStep,
    onStepChange$,
    onComplete$,
    modal: _modal,
    spotlightPadding: _spotlightPadding,
    spotlightRadius: _spotlightRadius,
    allowTargetInteraction: _allowTargetInteraction,
    scrollIntoView: _scrollIntoView,
    ...restProps
  } = allProps;

  const stepsSignal = useComputed$(() => allProps.steps ?? []);
  const modalSignal = useComputed$(() => Boolean(allProps.modal));
  const spotlightPaddingSignal = useComputed$(() => allProps.spotlightPadding ?? 0);
  const spotlightRadiusSignal = useComputed$(() => allProps.spotlightRadius ?? 0);
  const allowTargetInteractionSignal = useComputed$(() => allProps.allowTargetInteraction);
  const scrollIntoViewSignal = useComputed$(() => allProps.scrollIntoView ?? true);

  const [open, setOpen$] = useControllableState({
    value: bindOpen,
    defaultValue: defaultOpen ?? false,
    onChange$: onOpenChange$,
  });

  const [rawStep, setRawStep$] = useControllableState<number>({
    value: bindStep,
    defaultValue: clampStep(defaultStep, allProps.steps?.length ?? 0),
    onChange$: onStepChange$,
  });

  const totalSteps = useComputed$(() => stepsSignal.value.length);
  const step = useComputed$(() => clampStep(rawStep.value, totalSteps.value));
  const currentStep = useComputed$(() => stepsSignal.value[step.value]);
  const isFirstStep = useComputed$(() => step.value <= 0);
  const isLastStep = useComputed$(
    () => totalSteps.value === 0 || step.value >= totalSteps.value - 1,
  );

  // Reset uncontrolled step to defaultStep when reopening so exit transitions do not flicker on close
  const prevOpen = useSignal(open.value);
  useTask$(async ({ track }) => {
    const isOpen = track(() => open.value);
    if (isOpen && !prevOpen.value && !bindStep) {
      await setRawStep$(clampStep(allProps.defaultStep ?? 0, totalSteps.value));
    }
    prevOpen.value = isOpen;
  });

  const open$ = $(async () => {
    await setOpen$(true);
  });
  const close$ = $(async () => {
    await setOpen$(false);
  });
  const goTo$ = $(async (index: number) => {
    if (totalSteps.value === 0) return;
    await setRawStep$(clampStep(index, totalSteps.value));
  });
  const prev$ = $(async () => {
    if (step.value <= 0) return;
    await setRawStep$(step.value - 1);
  });
  const next$ = $(async () => {
    if (step.value >= totalSteps.value - 1) return;
    await setRawStep$(step.value + 1);
  });
  const complete$ = $(async () => {
    await onComplete$?.();
    await setOpen$(false);
  });

  const base = useId();
  const ids: TourIds = {
    trigger: propIds?.trigger ?? `${base}-trigger`,
    backdrop: propIds?.backdrop ?? `${base}-backdrop`,
    spotlight: propIds?.spotlight ?? `${base}-spotlight`,
    content: propIds?.content ?? `${base}-content`,
    title: propIds?.title ?? `${base}-title`,
    description: propIds?.description ?? `${base}-description`,
  };

  useContextProvider(tourContextId, {
    ids,
    open,
    setOpen$,
    steps: stepsSignal,
    step,
    currentStep,
    totalSteps,
    isFirstStep,
    isLastStep,
    modal: modalSignal,
    spotlightPadding: spotlightPaddingSignal,
    spotlightRadius: spotlightRadiusSignal,
    allowTargetInteraction: allowTargetInteractionSignal,
    scrollIntoView: scrollIntoViewSignal,
    open$,
    close$,
    next$,
    prev$,
    goTo$,
    complete$,
  });

  return (
    <div {...restProps} data-leve-tour="" data-state={open.value ? 'open' : 'closed'}>
      <Slot />
    </div>
  );
});
