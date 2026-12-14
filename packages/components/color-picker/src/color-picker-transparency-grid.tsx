import { component$, type PropsOf } from '@builder.io/qwik';
import { withCssVars } from '@leve-ui/utils';

export type ColorPickerTransparencyGridProps = PropsOf<'div'> & {
  /**
   * Checkerboard cell size exposed as `--leve-color-picker-grid-size`.
   * @default '12px'
   */
  size?: string;
};

/**
 * Decorative checkerboard placeholder (`aria-hidden="true"`) rendered behind alpha sliders and swatches.
 *
 * Exposes `--leve-color-picker-grid-size` for consumer CSS checkerboard styling.
 */
export const ColorPickerTransparencyGrid = component$<ColorPickerTransparencyGridProps>(
  ({ size = '12px', ...props }) => {
    return (
      <div
        aria-hidden="true"
        {...props}
        // Expose checkerboard cell size via CSS custom property (per component-architecture.md)
        style={withCssVars(props.style, {
          '--leve-color-picker-grid-size': size,
        })}
        data-leve-color-picker-transparency-grid=""
      />
    );
  },
);
