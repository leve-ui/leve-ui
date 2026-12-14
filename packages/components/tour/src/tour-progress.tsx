import { component$, type PropsOf, Slot, useContext } from '@builder.io/qwik';
import { withCssVars } from '@leve-ui/utils';
import { tourContextId } from './tour-context';

export type TourProgressProps = PropsOf<'span'> & {
  /**
   * Template string for the step progress label (`{current}` and `{total}` placeholders),
   * or `false` to render only slotted children.
   * @default 'Step {current} of {total}'
   */
  format?: string | false;
};

/**
 * Displays the current step progress (e.g. `"Step 2 of 5"`) and exposes `--leve-tour-progress` as a CSS variable.
 */
export const TourProgress = component$<TourProgressProps>(({ format, ...props }) => {
  const context = useContext(tourContextId);
  const total = context.totalSteps.value;
  const step = context.step.value;
  const current = total > 0 ? step + 1 : 0;
  const percent = total > 0 ? `${Math.round((current / total) * 100)}%` : '0%';
  const text =
    format !== false && total > 0
      ? (format ?? 'Step {current} of {total}')
          .replace(/\{current\}/g, String(current))
          .replace(/\{total\}/g, String(total))
      : undefined;

  return (
    <span
      {...props}
      style={withCssVars(props.style, { '--leve-tour-progress': percent })}
      data-leve-tour-progress=""
      data-state={context.open.value ? 'open' : 'closed'}
      data-step={step}
      data-total={total}
    >
      {text}
      <Slot />
    </span>
  );
});
