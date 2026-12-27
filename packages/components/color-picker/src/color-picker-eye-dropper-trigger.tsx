import {
  $,
  component$,
  type PropsOf,
  Slot,
  useContext,
  useSignal,
  useVisibleTask$,
} from '@builder.io/qwik';
import { dataAttr } from '@leve-ui/utils';
import { colorPickerContextId } from './color-picker-context';

interface EyeDropperInstance {
  open(options?: { signal?: AbortSignal }): Promise<{ sRGBHex: string }>;
}

type EyeDropperConstructor = new () => EyeDropperInstance;

export type ColorPickerEyeDropperTriggerProps = PropsOf<'button'>;

/**
 * Button (`<button type="button">`) that activates the browser EyeDropper API to sample an on-screen color.
 *
 * Automatically hides (`hidden` + `data-unsupported`) when `window.EyeDropper` is unavailable,
 * and silently ignores cancellation errors (`AbortError`).
 */
export const ColorPickerEyeDropperTrigger = component$<ColorPickerEyeDropperTriggerProps>(
  ({ type, onClick$, ...props }) => {
    const context = useContext(colorPickerContextId);
    const supported = useSignal(true);
    const picking = useSignal(false);

    // biome-ignore lint/correctness/noQwikUseVisibleTask: checking browser EyeDropper API availability requires window when visible
    useVisibleTask$(
      () => {
        supported.value = typeof window !== 'undefined' && 'EyeDropper' in window;
      },
      { strategy: 'intersection-observer' },
    );

    const isDisabled =
      context.disabled.value ||
      context.readOnly.value ||
      Boolean(props.disabled) ||
      !supported.value;

    const handleClick$ = $(async () => {
      if (context.disabled.value || context.readOnly.value || props.disabled) return;
      if (typeof window === 'undefined' || !('EyeDropper' in window)) {
        supported.value = false;
        return;
      }

      const EyeDropperCtor = (window as unknown as { EyeDropper: EyeDropperConstructor })
        .EyeDropper;
      const dropper = new EyeDropperCtor();
      picking.value = true;
      try {
        const result = await dropper.open();
        if (result?.sRGBHex) {
          const updated = await context.setColorFromString$(result.sRGBHex, true);
          if (updated && context.closeOnSelect.value) {
            await context.setOpen$(false);
          }
        }
      } catch {
        // User cancellation (AbortError) or browser abort leaves the current color untouched
      } finally {
        picking.value = false;
      }
    });

    return (
      <button
        {...props}
        type={type ?? 'button'}
        hidden={!supported.value}
        disabled={isDisabled}
        onClick$={[handleClick$, onClick$]}
        data-leve-color-picker-eye-dropper-trigger=""
        data-state={picking.value ? 'picking' : 'idle'}
        data-disabled={dataAttr(isDisabled)}
        data-unsupported={dataAttr(!supported.value)}
      >
        <Slot />
      </button>
    );
  },
);
