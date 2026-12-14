import { component$, useSignal, useStyles$ } from '@builder.io/qwik';
import { type ColorFormat, ColorPicker } from '@leve-ui/color-picker';
import styles from './controlled.css?inline';

export default component$(() => {
  useStyles$(styles);
  const value = useSignal('#009dfd');
  const format = useSignal<ColorFormat>('hex');
  const committed = useSignal('#009dfd');

  return (
    <div class="color-picker-controlled">
      <ColorPicker.Root
        bind:value={value}
        bind:format={format}
        onValueCommit$={(next) => {
          committed.value = next;
        }}
        class="color-picker-controlled-picker"
      >
        <ColorPicker.Label class="color-picker-controlled-label">Theme color</ColorPicker.Label>
        <ColorPicker.Control class="color-picker-controlled-control">
          <ColorPicker.ChannelInput class="color-picker-controlled-input" />
          <ColorPicker.Trigger
            aria-label="Open color picker"
            class="color-picker-controlled-trigger"
          >
            <ColorPicker.Swatch class="color-picker-controlled-swatch" />
          </ColorPicker.Trigger>
        </ColorPicker.Control>

        <ColorPicker.Content class="color-picker-controlled-content">
          <ColorPicker.Area class="color-picker-controlled-area">
            <ColorPicker.AreaBackground class="color-picker-controlled-area-bg" />
            <ColorPicker.AreaThumb class="color-picker-controlled-area-thumb" />
          </ColorPicker.Area>
          <ColorPicker.ChannelSlider channel="hue" class="color-picker-controlled-slider">
            <ColorPicker.ChannelSliderTrack class="color-picker-controlled-track">
              <ColorPicker.ChannelSliderThumb class="color-picker-controlled-thumb" />
            </ColorPicker.ChannelSliderTrack>
          </ColorPicker.ChannelSlider>
        </ColorPicker.Content>
      </ColorPicker.Root>

      <div class="color-picker-controlled-actions">
        <button
          type="button"
          onClick$={() => {
            value.value = '#16a34a';
          }}
          class="color-picker-controlled-button"
        >
          Set Green
        </button>
        <button
          type="button"
          onClick$={() => {
            format.value = format.value === 'hex' ? 'rgb' : 'hex';
          }}
          class="color-picker-controlled-button"
        >
          Toggle Format
        </button>
      </div>

      <p class="color-picker-controlled-status">
        Value: {value.value} | Format: {format.value} | Committed: {committed.value}
      </p>
    </div>
  );
});
