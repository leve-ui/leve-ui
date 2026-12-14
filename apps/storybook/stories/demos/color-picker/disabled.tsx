import { component$, useStyles$ } from '@builder.io/qwik';
import { ColorPicker } from '@leve-ui/color-picker';
import styles from './disabled.css?inline';

export default component$(() => {
  useStyles$(styles);

  return (
    <div class="color-picker-disabled">
      <ColorPicker.Root defaultValue="#009dfd" disabled class="color-picker-disabled-group">
        <ColorPicker.Label class="color-picker-disabled-label">Disabled</ColorPicker.Label>
        <ColorPicker.Control class="color-picker-disabled-control">
          <ColorPicker.ChannelInput class="color-picker-disabled-input" />
          <ColorPicker.Trigger
            aria-label="Disabled color picker"
            class="color-picker-disabled-trigger"
          >
            <ColorPicker.Swatch class="color-picker-disabled-swatch" />
          </ColorPicker.Trigger>
        </ColorPicker.Control>
        <ColorPicker.Area class="color-picker-disabled-area">
          <ColorPicker.AreaBackground class="color-picker-disabled-area-bg" />
          <ColorPicker.AreaThumb
            aria-label="Disabled color area"
            class="color-picker-disabled-area-thumb"
          />
        </ColorPicker.Area>
        <ColorPicker.ChannelSlider channel="hue" class="color-picker-disabled-slider">
          <ColorPicker.ChannelSliderTrack class="color-picker-disabled-track">
            <ColorPicker.ChannelSliderThumb
              aria-label="Disabled hue"
              class="color-picker-disabled-thumb"
            />
          </ColorPicker.ChannelSliderTrack>
        </ColorPicker.ChannelSlider>
      </ColorPicker.Root>

      <ColorPicker.Root defaultValue="#16a34a" readOnly class="color-picker-disabled-group">
        <ColorPicker.Label class="color-picker-disabled-label">Read-only</ColorPicker.Label>
        <ColorPicker.Control class="color-picker-disabled-control">
          <ColorPicker.ChannelInput class="color-picker-disabled-input" />
          <ColorPicker.Trigger
            aria-label="Read-only color picker"
            class="color-picker-disabled-trigger"
          >
            <ColorPicker.Swatch class="color-picker-disabled-swatch" />
          </ColorPicker.Trigger>
        </ColorPicker.Control>
        <ColorPicker.Area class="color-picker-disabled-area">
          <ColorPicker.AreaBackground class="color-picker-disabled-area-bg" />
          <ColorPicker.AreaThumb
            aria-label="Read-only color area"
            class="color-picker-disabled-area-thumb"
          />
        </ColorPicker.Area>
        <ColorPicker.ChannelSlider channel="hue" class="color-picker-disabled-slider">
          <ColorPicker.ChannelSliderTrack class="color-picker-disabled-track">
            <ColorPicker.ChannelSliderThumb
              aria-label="Read-only hue"
              class="color-picker-disabled-thumb"
            />
          </ColorPicker.ChannelSliderTrack>
        </ColorPicker.ChannelSlider>
      </ColorPicker.Root>
    </div>
  );
});
