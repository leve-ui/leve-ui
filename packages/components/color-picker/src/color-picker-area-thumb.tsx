import { $, component$, type PropsOf, Slot, sync$, useContext } from '@builder.io/qwik';
import { dataAttr, getElementDirection, valueToPercent, withCssVars } from '@leve-ui/utils';
import { startAreaDrag } from './color-drag';
import { colorPickerAreaContextId, colorPickerContextId } from './color-picker-context';
import {
  formatChannelAriaValueText,
  getChannelLabel,
  getChannelRange,
  getChannelValue,
  snapChannelValue,
} from './color-utils';

export type ColorPickerAreaThumbProps = PropsOf<'div'>;

const preventAreaKeyScrollSync$ = sync$((event: KeyboardEvent, element: HTMLElement) => {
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
 * Keyboard-accessible and draggable 2D thumb inside `ColorPicker.Area`.
 *
 * Implements a 2D slider (`role="slider"`, `aria-roledescription="2D slider"`) supporting
 * Arrow keys (`Shift` for larger steps), `PageUp`/`PageDown`, and `Home`/`End`, and exposes
 * `--leve-color-picker-area-x`, `--leve-color-picker-area-y`, and `--leve-color-picker-value`.
 */
export const ColorPickerAreaThumb = component$<ColorPickerAreaThumbProps>(
  ({ onPointerDown$, onKeyDown$, ...props }) => {
    const context = useContext(colorPickerContextId);
    const area = useContext(colorPickerAreaContextId);

    const xChannel = area.xChannel.value;
    const yChannel = area.yChannel.value;
    const colorSpace = area.colorSpace.value;
    const xRange = getChannelRange(xChannel);
    const yRange = getChannelRange(yChannel);
    const xVal = getChannelValue(context.internalColor.value, xChannel, colorSpace);
    const yVal = getChannelValue(context.internalColor.value, yChannel, colorSpace);
    const xPercent = valueToPercent(xVal, xRange.min, xRange.max);
    const yPercent = valueToPercent(yVal, yRange.min, yRange.max);

    const disabled = context.disabled.value;
    const readOnly = context.readOnly.value;
    const invalid = context.invalid.value;

    const internalPointerDown$ = $((event: PointerEvent, element: HTMLElement) => {
      if (context.disabled.value || context.readOnly.value) return;
      if (event.button !== 0 && event.pointerType === 'mouse') return;

      const areaEl =
        area.areaRef.value ?? element.closest<HTMLElement>('[data-leve-color-picker-area]');
      if (!areaEl) return;

      const ownerEl =
        context.rootRef.value ?? areaEl.closest<HTMLElement>('[data-leve-color-picker]') ?? areaEl;

      element.focus();

      const curXChannel = area.xChannel.value;
      const curYChannel = area.yChannel.value;
      const curSpace = area.colorSpace.value;
      const curX = getChannelValue(context.internalColor.value, curXChannel, curSpace);
      const curY = getChannelValue(context.internalColor.value, curYChannel, curSpace);

      startAreaDrag({
        ownerEl,
        areaEl,
        pointerId: typeof event.pointerId === 'number' ? event.pointerId : undefined,
        controlId: area.areaId,
        xChannel: curXChannel,
        yChannel: curYChannel,
        colorSpace: curSpace,
        xStep: area.xStep.value,
        yStep: area.yStep.value,
        initialX: curX,
        initialY: curY,
        activeControlSignal: context.activeControl,
        activeDragOwnerSignal: context.activeDragOwner,
        onUpdate$: context.setAreaChannels$,
        onCommit$: context.commit$,
      });
    });

    const internalKeyDown$ = $(async (event: KeyboardEvent, element: HTMLElement) => {
      if (context.disabled.value || context.readOnly.value) return;

      const curXChannel = area.xChannel.value;
      const curYChannel = area.yChannel.value;
      const curSpace = area.colorSpace.value;
      const curXRange = getChannelRange(curXChannel);
      const curYRange = getChannelRange(curYChannel);
      const curX = getChannelValue(context.internalColor.value, curXChannel, curSpace);
      const curY = getChannelValue(context.internalColor.value, curYChannel, curSpace);

      const xDelta = event.shiftKey ? area.xLargeStep.value : area.xStep.value;
      const yDelta = event.shiftKey ? area.yLargeStep.value : area.yStep.value;
      const isRtl = getElementDirection(element) === 'rtl';

      let targetX = curX;
      let targetY = curY;

      switch (event.key) {
        case 'ArrowRight':
          targetX = curX + (isRtl ? -xDelta : xDelta);
          break;
        case 'ArrowLeft':
          targetX = curX + (isRtl ? xDelta : -xDelta);
          break;
        case 'ArrowUp':
          targetY = curY + yDelta;
          break;
        case 'ArrowDown':
          targetY = curY - yDelta;
          break;
        case 'PageUp':
          targetY = curY + area.yLargeStep.value;
          break;
        case 'PageDown':
          targetY = curY - area.yLargeStep.value;
          break;
        case 'Home':
          targetX = curXRange.min;
          break;
        case 'End':
          targetX = curXRange.max;
          break;
        default:
          return;
      }

      const nextX = snapChannelValue(targetX, curXRange.min, curXRange.max, area.xStep.value);
      const nextY = snapChannelValue(targetY, curYRange.min, curYRange.max, area.yStep.value);

      if (nextX !== curX || nextY !== curY) {
        await context.setAreaChannels$(curXChannel, nextX, curYChannel, nextY, curSpace);
        await context.commit$();
      }
    });

    const xLabel = getChannelLabel(xChannel);
    const yLabel = getChannelLabel(yChannel);
    const xText = formatChannelAriaValueText(context.internalColor.value, xChannel, colorSpace);
    const yText = formatChannelAriaValueText(context.internalColor.value, yChannel, colorSpace);
    const isDragging = context.activeControl.value === area.areaId;

    return (
      <div
        {...props}
        role="slider"
        aria-roledescription={props['aria-roledescription'] ?? '2D slider'}
        tabIndex={disabled ? -1 : 0}
        aria-label={
          props['aria-label'] ?? (props['aria-labelledby'] ? undefined : `${xLabel} and ${yLabel}`)
        }
        aria-valuemin={xRange.min}
        aria-valuemax={xRange.max}
        aria-valuenow={xVal}
        aria-valuetext={props['aria-valuetext'] ?? `${xLabel} ${xText}, ${yLabel} ${yText}`}
        aria-disabled={disabled ? 'true' : undefined}
        aria-readonly={readOnly ? 'true' : undefined}
        aria-invalid={invalid ? 'true' : undefined}
        // Expose 2D thumb coordinates and color preview via CSS custom properties (per component-architecture.md)
        style={withCssVars(props.style, {
          '--leve-color-picker-area-x': `${xPercent}%`,
          '--leve-color-picker-area-y': `${100 - yPercent}%`,
          '--leve-color-picker-value': context.cssValue.value,
        })}
        onPointerDown$={[internalPointerDown$, onPointerDown$]}
        onKeyDown$={[preventAreaKeyScrollSync$, internalKeyDown$, onKeyDown$]}
        data-leve-color-picker-area-thumb=""
        data-state={isDragging ? 'dragging' : 'idle'}
        data-disabled={dataAttr(disabled)}
        data-readonly={dataAttr(readOnly)}
        data-invalid={dataAttr(invalid)}
      >
        <Slot />
      </div>
    );
  },
);
