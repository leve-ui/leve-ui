import { $, component$, type PropsOf, Slot, useContext } from '@builder.io/qwik';
import { dataAttr, readPointerDragGeometry, withCssVars } from '@leve-ui/utils';
import { getPointerPercent1DFromGeometry, startChannelDrag } from './color-drag';
import { colorPickerChannelSliderContextId, colorPickerContextId } from './color-picker-context';
import { getChannelBackground, getChannelRange, snapChannelValue } from './color-utils';

export type ColorPickerChannelSliderTrackProps = PropsOf<'div'>;

/**
 * Interactive track for `ColorPicker.ChannelSlider`.
 *
 * Exposes `--leve-color-picker-channel-background` with the gradient for the active channel,
 * jumps to the pointer position on `pointerdown`, focuses the thumb, and starts dragging.
 */
export const ColorPickerChannelSliderTrack = component$<ColorPickerChannelSliderTrackProps>(
  ({ onPointerDown$, ...props }) => {
    const context = useContext(colorPickerContextId);
    const slider = useContext(colorPickerChannelSliderContextId);

    const channel = slider.channel.value;
    const orientation = slider.orientation.value;
    const colorSpace = slider.colorSpace.value;
    const background = getChannelBackground(
      context.internalColor.value,
      channel,
      orientation,
      colorSpace,
    );

    const internalPointerDown$ = $(async (event: PointerEvent, element: HTMLElement) => {
      if (context.disabled.value || context.readOnly.value) return;
      if (event.button !== 0 && event.pointerType === 'mouse') return;
      if (
        (event.target as HTMLElement | null)?.closest(
          '[data-leve-color-picker-channel-slider-thumb]',
        )
      ) {
        return;
      }

      const curChannel = slider.channel.value;
      const curOrientation = slider.orientation.value;
      const curSpace = slider.colorSpace.value;
      const range = getChannelRange(curChannel);
      const geometry = readPointerDragGeometry(element);
      const percent = getPointerPercent1DFromGeometry(
        event.clientX,
        event.clientY,
        geometry,
        curOrientation,
      );
      const raw = range.min + percent * (range.max - range.min);
      const nextVal = snapChannelValue(raw, range.min, range.max, slider.step.value);

      const initialUpdate = Promise.resolve(context.setChannel$(curChannel, nextVal, curSpace));

      const thumbEl = element
        .closest('[data-leve-color-picker-channel-slider]')
        ?.querySelector<HTMLElement>('[data-leve-color-picker-channel-slider-thumb]');
      thumbEl?.focus();

      const ownerEl =
        context.rootRef.value ??
        element.closest<HTMLElement>('[data-leve-color-picker]') ??
        element;

      startChannelDrag({
        ownerEl,
        trackEl: element,
        initialGeometry: geometry,
        pointerId: typeof event.pointerId === 'number' ? event.pointerId : undefined,
        controlId: slider.sliderId,
        channel: curChannel,
        colorSpace: curSpace,
        orientation: curOrientation,
        step: slider.step.value,
        initialValue: nextVal,
        activeControlSignal: context.activeControl,
        activeDragOwnerSignal: context.activeDragOwner,
        initialUpdate,
        onUpdate$: context.setChannel$,
        onCommit$: context.commit$,
      });

      await initialUpdate;
    });

    return (
      <div
        {...props}
        ref={slider.trackRef}
        // Expose channel gradient via CSS custom property (per component-architecture.md)
        style={withCssVars(props.style, {
          '--leve-color-picker-channel-background': background,
        })}
        onPointerDown$={[internalPointerDown$, onPointerDown$]}
        data-leve-color-picker-channel-slider-track=""
        data-channel={channel}
        data-orientation={orientation}
        data-disabled={dataAttr(context.disabled.value)}
        data-readonly={dataAttr(context.readOnly.value)}
      >
        <Slot />
      </div>
    );
  },
);
