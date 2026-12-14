import { component$, useStyles$ } from '@builder.io/qwik';
import { ColorPicker } from '@leve-ui/color-picker';
import styles from './inline.css?inline';

const SWATCHES = ['#009dfd', '#16a34a', '#f59e0b', '#dc2626', '#8b5cf6'];

export default component$(() => {
  useStyles$(styles);

  return (
    <ColorPicker.Root defaultValue="#009dfd" class="color-picker-inline">
      <ColorPicker.Area class="color-picker-inline-area">
        <ColorPicker.AreaBackground class="color-picker-inline-area-bg" />
        <ColorPicker.AreaThumb class="color-picker-inline-area-thumb" />
      </ColorPicker.Area>

      <ColorPicker.ChannelSlider channel="hue" class="color-picker-inline-slider">
        <ColorPicker.ChannelSliderTrack class="color-picker-inline-track">
          <ColorPicker.ChannelSliderThumb class="color-picker-inline-thumb" />
        </ColorPicker.ChannelSliderTrack>
      </ColorPicker.ChannelSlider>

      <ColorPicker.ChannelSlider channel="alpha" class="color-picker-inline-slider">
        <ColorPicker.ChannelSliderTrack class="color-picker-inline-track color-picker-inline-alpha-track">
          <ColorPicker.TransparencyGrid size="8px" class="color-picker-inline-grid" />
          <ColorPicker.ChannelSliderThumb class="color-picker-inline-thumb" />
        </ColorPicker.ChannelSliderTrack>
      </ColorPicker.ChannelSlider>

      <div class="color-picker-inline-footer">
        <ColorPicker.SwatchGroup aria-label="Swatches" class="color-picker-inline-swatches">
          {SWATCHES.map((swatch) => (
            <ColorPicker.SwatchTrigger
              key={swatch}
              value={swatch}
              class="color-picker-inline-swatch-trigger"
            >
              <ColorPicker.Swatch class="color-picker-inline-swatch" />
            </ColorPicker.SwatchTrigger>
          ))}
        </ColorPicker.SwatchGroup>
        <ColorPicker.ValueText class="color-picker-inline-value" />
      </div>
    </ColorPicker.Root>
  );
});
