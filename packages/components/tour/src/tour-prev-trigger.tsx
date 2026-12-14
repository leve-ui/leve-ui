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

export type TourPrevTriggerProps = PropsOf<'button'> & {
  /**
   * The element or component to render instead of `<button>`. A component must spread the props it receives onto one element.
   * @default 'button'
   */
  // biome-ignore lint/suspicious/noExplicitAny: Component props are contravariant, so only any accepts every component (adr/0038)
  as?: keyof HTMLElementTagNameMap | Component<any>;
  [key: string]: unknown;
};

/**
 * Button that navigates to the previous tour step. Automatically disabled on the first step.
 */
export const TourPrevTrigger = component$<TourPrevTriggerProps>((allProps) => {
  const { as: Component = 'button', type, onClick$, disabled: _disabled, ...restProps } = allProps;
  const context = useContext(tourContextId);
  const Element = Component as 'button';

  const isDisabled = useComputed$(
    () => context.totalSteps.value === 0 || context.isFirstStep.value || Boolean(allProps.disabled),
  );
  const disabledAttr = useComputed$(() => dataAttr(isDisabled.value));

  const handleClick$ = $(async () => {
    if (isDisabled.value) return;
    await context.prev$();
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
      data-leve-tour-prev-trigger=""
      data-state={context.open.value ? 'open' : 'closed'}
      data-disabled={disabledAttr.value}
    >
      <Slot />
    </Element>
  );
});
