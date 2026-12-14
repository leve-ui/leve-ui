import { component$, useStyles$ } from '@builder.io/qwik';
import { ColorPicker } from '@leve-ui/color-picker';
import styles from './hsl-area.css?inline';

export default component$(() => {
  useStyles$(styles);

  return (
    <ColorPicker.Root
      defaultValue="hsl(203, 100%, 50%)"
      defaultFormat="hsl"
      class="color-picker-hsl-area"
    >
      <ColorPicker.Area
        xChannel="saturation"
        yChannel="lightness"
        class="color-picker-hsl-area-surface"
      >
        <ColorPicker.AreaBackground class="color-picker-hsl-area-bg" />
        <ColorPicker.AreaThumb class="color-picker-hsl-area-thumb" />
      </ColorPicker.Area>

      <ColorPicker.ChannelSlider channel="hue" class="color-picker-hsl-area-slider">
        <ColorPicker.ChannelSliderTrack class="color-picker-hsl-area-track">
          <ColorPicker.ChannelSliderThumb class="color-picker-hsl-area-slider-thumb" />
        </ColorPicker.ChannelSliderTrack>
      </ColorPicker.ChannelSlider>

      <ColorPicker.ValueText class="color-picker-hsl-area-value" />
    </ColorPicker.Root>
  );
});
