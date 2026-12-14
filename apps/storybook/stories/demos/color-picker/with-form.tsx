import { component$, useSignal, useStyles$ } from '@builder.io/qwik';
import { ColorPicker } from '@leve-ui/color-picker';
import styles from './with-form.css?inline';

export default component$(() => {
  useStyles$(styles);
  const submitted = useSignal<string | null>(null);

  return (
    <form
      preventdefault:submit
      onSubmit$={(_event, form) => {
        const data = new FormData(form);
        submitted.value = String(data.get('brandColor') ?? '');
      }}
      class="color-picker-with-form"
    >
      <ColorPicker.Root defaultValue="#009dfd" required class="color-picker-with-form-root">
        <ColorPicker.Label class="color-picker-with-form-label">Brand color</ColorPicker.Label>
        <ColorPicker.Control class="color-picker-with-form-control">
          <ColorPicker.ChannelInput class="color-picker-with-form-input" />
          <ColorPicker.Trigger
            aria-label="Open color picker"
            class="color-picker-with-form-trigger"
          >
            <ColorPicker.Swatch class="color-picker-with-form-swatch" />
          </ColorPicker.Trigger>
        </ColorPicker.Control>
        <ColorPicker.Content class="color-picker-with-form-content">
          <ColorPicker.Area class="color-picker-with-form-area">
            <ColorPicker.AreaBackground class="color-picker-with-form-area-bg" />
            <ColorPicker.AreaThumb class="color-picker-with-form-area-thumb" />
          </ColorPicker.Area>
          <ColorPicker.ChannelSlider channel="hue" class="color-picker-with-form-slider">
            <ColorPicker.ChannelSliderTrack class="color-picker-with-form-track">
              <ColorPicker.ChannelSliderThumb class="color-picker-with-form-thumb" />
            </ColorPicker.ChannelSliderTrack>
          </ColorPicker.ChannelSlider>
        </ColorPicker.Content>
        <ColorPicker.HiddenInput name="brandColor" />
      </ColorPicker.Root>

      <div class="color-picker-with-form-actions">
        <button type="submit" class="color-picker-with-form-submit">
          Submit
        </button>
        <button type="reset" class="color-picker-with-form-reset">
          Reset
        </button>
      </div>

      {submitted.value !== null && (
        <p class="color-picker-with-form-result">Submitted: {submitted.value}</p>
      )}
    </form>
  );
});
