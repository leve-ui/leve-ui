import {
  $,
  type Component,
  component$,
  type PropsOf,
  Slot,
  useComputed$,
  useContext,
} from '@builder.io/qwik';
import { dataAttr } from '@leve-ui/utils';
import { tourContextId } from './tour-context';

export type TourNextTriggerProps = PropsOf<'button'> & {
  /**
   * The element or component to render instead of `<button>`. A component must spread the props it receives onto one element.
   * @default 'button'
   */
  // biome-ignore lint/suspicious/noExplicitAny: Component props are contravariant, so only any accepts every component (adr/0038)
  as?: keyof HTMLElementTagNameMap | Component<any>;
  /**
   * Whether activating this button on the final step invokes `onComplete$` and closes the tour.
   * When `false`, the button is disabled on the final step instead.
   * @default true
   */
  closeOnLastStep?: boolean;
  [key: string]: unknown;
};

/**
 * Button that advances to the next tour step, or completes and closes the tour on the final step.
 */
export const TourNextTrigger = component$<TourNextTriggerProps>((allProps) => {
  const {
    as: Component = 'button',
    type,
    onClick$,
    disabled: _disabled,
    closeOnLastStep: _closeOnLastStep,
    ...restProps
  } = allProps;
  const context = useContext(tourContextId);
  const Element = Component as 'button';

  const closeOnLastStep = useComputed$(() => allProps.closeOnLastStep ?? true);
  const isDisabled = useComputed$(
    () =>
      context.totalSteps.value === 0 ||
      (!closeOnLastStep.value && context.isLastStep.value) ||
      Boolean(allProps.disabled),
  );
  const disabledAttr = useComputed$(() => dataAttr(isDisabled.value));
  const lastStepAttr = useComputed$(() => dataAttr(context.isLastStep.value));

  const handleClick$ = $(async () => {
    if (isDisabled.value) return;
    if (context.isLastStep.value) {
      await context.complete$();
      return;
    }
    await context.next$();
  });

  return (
    <Element
      {...restProps}
      type={Component === 'button' ? (type ?? 'button') : type}
      disabled={Component === 'button' ? isDisabled.value : undefined}
      aria-disabled={
        Component !== 'button' && isDisabled.value
          ? 'true'
          : (restProps['aria-disabled'] as PropsOf<'button'>['aria-disabled'])
      }
      onClick$={[handleClick$, onClick$]}
      data-leve-tour-next-trigger=""
      data-state={context.open.value ? 'open' : 'closed'}
      data-disabled={disabledAttr.value}
      data-last-step={lastStepAttr.value}
    >
      <Slot />
    </Element>
  );
});
