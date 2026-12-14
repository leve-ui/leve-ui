import { component$, useStyles$ } from '@builder.io/qwik';
import { ColorPicker } from '@leve-ui/color-picker';
import { LuPipette } from '@qwikest/icons/lucide';
import styles from './default.css?inline';

const SWATCHES = ['#009dfd', '#16a34a', '#f59e0b', '#dc2626', '#8b5cf6', '#0f172a'];

export default component$(() => {
  useStyles$(styles);

  return (
    <ColorPicker.Root defaultValue="#009dfd" class="color-picker-default">
      <ColorPicker.Label class="color-picker-default-label">Accent color</ColorPicker.Label>
      <ColorPicker.Control class="color-picker-default-control">
        <ColorPicker.ChannelInput class="color-picker-default-input" />
        <ColorPicker.Trigger aria-label="Open color picker" class="color-picker-default-trigger">
          <ColorPicker.TransparencyGrid size="8px" class="color-picker-default-grid" />
          <ColorPicker.Swatch class="color-picker-default-swatch" />
        </ColorPicker.Trigger>
      </ColorPicker.Control>

      <ColorPicker.Content class="color-picker-default-content">
        <ColorPicker.Arrow class="color-picker-default-arrow" />
        <ColorPicker.Area class="color-picker-default-area">
          <ColorPicker.AreaBackground class="color-picker-default-area-bg" />
          <ColorPicker.AreaThumb class="color-picker-default-area-thumb" />
        </ColorPicker.Area>

        <div class="color-picker-default-sliders-row">
          <ColorPicker.EyeDropperTrigger
            aria-label="Pick color from screen"
            class="color-picker-default-eyedropper"
          >
            <LuPipette aria-hidden="true" class="color-picker-default-icon" />
          </ColorPicker.EyeDropperTrigger>

          <div class="color-picker-default-sliders">
            <ColorPicker.ChannelSlider channel="hue" class="color-picker-default-slider">
              <ColorPicker.ChannelSliderTrack class="color-picker-default-track">
                <ColorPicker.ChannelSliderThumb class="color-picker-default-thumb" />
              </ColorPicker.ChannelSliderTrack>
            </ColorPicker.ChannelSlider>

            <ColorPicker.ChannelSlider channel="alpha" class="color-picker-default-slider">
              <ColorPicker.ChannelSliderTrack class="color-picker-default-track color-picker-default-alpha-track">
                <ColorPicker.TransparencyGrid size="8px" class="color-picker-default-grid" />
                <ColorPicker.ChannelSliderThumb class="color-picker-default-thumb" />
              </ColorPicker.ChannelSliderTrack>
            </ColorPicker.ChannelSlider>
          </div>
        </div>

        <ColorPicker.SwatchGroup aria-label="Preset colors" class="color-picker-default-swatches">
          {SWATCHES.map((swatch) => (
            <ColorPicker.SwatchTrigger
              key={swatch}
              value={swatch}
              class="color-picker-default-swatch-trigger"
            >
              <ColorPicker.TransparencyGrid size="6px" class="color-picker-default-grid" />
              <ColorPicker.Swatch class="color-picker-default-swatch" />
            </ColorPicker.SwatchTrigger>
          ))}
        </ColorPicker.SwatchGroup>

        <div class="color-picker-default-footer">
          <ColorPicker.ValueText class="color-picker-default-value-text" />
        </div>
      </ColorPicker.Content>
    </ColorPicker.Root>
  );
});
