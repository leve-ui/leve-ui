import { $, component$, type PropsOf, Slot, sync$, useContext } from '@builder.io/qwik';
import { dataAttr, getElementDirection, valueToPercent, withCssVars } from '@leve-ui/utils';
import { startChannelDrag } from './color-drag';
import { colorPickerChannelSliderContextId, colorPickerContextId } from './color-picker-context';
import {
  formatChannelAriaValueText,
  getChannelLabel,
  getChannelRange,
  getChannelThumbColor,
  getChannelValue,
  snapChannelValue,
} from './color-utils';

export type ColorPickerChannelSliderThumbProps = PropsOf<'div'>;

const preventChannelKeyScrollSync$ = sync$((event: KeyboardEvent, element: HTMLElement) => {
  if (
    element.getAttribute('aria-disabled') === 'true' ||
    element.getAttribute('aria-readonly') === 'true'
  ) {
    return;
  }
  const key = event.key;
  if (
    key === 'ArrowRight' ||
    key === 'ArrowLeft' ||
    key === 'ArrowUp' ||
    key === 'ArrowDown' ||
    key === 'PageUp' ||
    key === 'PageDown' ||
    key === 'Home' ||
    key === 'End'
  ) {
    event.preventDefault();
  }
});

/**
 * Draggable and keyboard-accessible 1D slider thumb (`role="slider"`) inside `ColorPicker.ChannelSlider`.
 *
 * Implements WAI-ARIA APG Slider keyboard navigation (`Arrow*`, `Shift+Arrow*`, `PageUp`/`PageDown`,
 * `Home`/`End`) and exposes `--leve-color-picker-channel-percent` and `--leve-color-picker-channel-color`.
 */
export const ColorPickerChannelSliderThumb = component$<ColorPickerChannelSliderThumbProps>(
  ({ onPointerDown$, onKeyDown$, ...props }) => {
    const context = useContext(colorPickerContextId);
    const slider = useContext(colorPickerChannelSliderContextId);

    const channel = slider.channel.value;
    const orientation = slider.orientation.value;
    const colorSpace = slider.colorSpace.value;
    const range = getChannelRange(channel);
    const val = getChannelValue(context.internalColor.value, channel, colorSpace);
    const percent = valueToPercent(val, range.min, range.max);
    const thumbColor = getChannelThumbColor(context.internalColor.value, channel);

    const disabled = context.disabled.value;
    const readOnly = context.readOnly.value;
    const invalid = context.invalid.value;

    const internalPointerDown$ = $((event: PointerEvent, element: HTMLElement) => {
      if (context.disabled.value || context.readOnly.value) return;
      if (event.button !== 0 && event.pointerType === 'mouse') return;

      const trackEl =
        slider.trackRef.value ??
        element
          .closest('[data-leve-color-picker-channel-slider]')
          ?.querySelector<HTMLElement>('[data-leve-color-picker-channel-slider-track]');
      if (!trackEl) return;

      const ownerEl =
        context.rootRef.value ??
        trackEl.closest<HTMLElement>('[data-leve-color-picker]') ??
        trackEl;

      element.focus();

      const curChannel = slider.channel.value;
      const curSpace = slider.colorSpace.value;
      const curVal = getChannelValue(context.internalColor.value, curChannel, curSpace);

      startChannelDrag({
        ownerEl,
        trackEl,
        pointerId: typeof event.pointerId === 'number' ? event.pointerId : undefined,
        controlId: slider.sliderId,
        channel: curChannel,
        colorSpace: curSpace,
        orientation: slider.orientation.value,
        step: slider.step.value,
        initialValue: curVal,
        activeControlSignal: context.activeControl,
        activeDragOwnerSignal: context.activeDragOwner,
        onUpdate$: context.setChannel$,
        onCommit$: context.commit$,
      });
    });

    const internalKeyDown$ = $(async (event: KeyboardEvent, element: HTMLElement) => {
      if (context.disabled.value || context.readOnly.value) return;

      const curChannel = slider.channel.value;
      const curSpace = slider.colorSpace.value;
      const curRange = getChannelRange(curChannel);
      const curVal = getChannelValue(context.internalColor.value, curChannel, curSpace);
      const step = event.shiftKey ? slider.largeStep.value : slider.step.value;
      const isRtl =
        slider.orientation.value === 'horizontal' && getElementDirection(element) === 'rtl';

      let target: number | undefined;
      switch (event.key) {
        case 'ArrowRight':
          target = curVal + (isRtl ? -step : step);
          break;
        case 'ArrowLeft':
          target = curVal + (isRtl ? step : -step);
          break;
        case 'ArrowUp':
          target = curVal + step;
          break;
        case 'ArrowDown':
          target = curVal - step;
          break;
        case 'PageUp':
          target = curVal + slider.largeStep.value;
          break;
        case 'PageDown':
          target = curVal - slider.largeStep.value;
          break;
        case 'Home':
          target = curRange.min;
          break;
        case 'End':
          target = curRange.max;
          break;
        default:
          return;
      }

      const nextVal = snapChannelValue(target, curRange.min, curRange.max, slider.step.value);
      if (nextVal !== curVal) {
        await context.setChannel$(curChannel, nextVal, curSpace);
        await context.commit$();
      }
    });

    const isDragging = context.activeControl.value === slider.sliderId;

    return (
      <div
        {...props}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={
          props['aria-label'] ?? (props['aria-labelledby'] ? undefined : getChannelLabel(channel))
        }
        aria-orientation={orientation}
        aria-valuemin={range.min}
        aria-valuemax={range.max}
        aria-valuenow={val}
        aria-valuetext={
          props['aria-valuetext'] ??
          formatChannelAriaValueText(context.internalColor.value, channel, colorSpace)
        }
        aria-disabled={disabled ? 'true' : undefined}
        aria-readonly={readOnly ? 'true' : undefined}
        aria-invalid={invalid ? 'true' : undefined}
        // Expose thumb position and preview color via CSS custom properties (per component-architecture.md)
        style={withCssVars(props.style, {
          '--leve-color-picker-channel-percent': `${percent}%`,
          '--leve-color-picker-channel-color': thumbColor,
        })}
        onPointerDown$={[internalPointerDown$, onPointerDown$]}
        onKeyDown$={[preventChannelKeyScrollSync$, internalKeyDown$, onKeyDown$]}
        data-leve-color-picker-channel-slider-thumb=""
        data-channel={channel}
        data-orientation={orientation}
        data-state={isDragging ? 'dragging' : 'idle'}
        data-disabled={dataAttr(disabled)}
        data-readonly={dataAttr(readOnly)}
      >
        <Slot />
      </div>
    );
  },
);
