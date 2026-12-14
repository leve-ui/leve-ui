import { component$, useSignal, useStyles$ } from '@builder.io/qwik';
import { ColorPicker } from '@leve-ui/color-picker';
import { Field } from '@leve-ui/field';
import styles from './with-field.css?inline';

export default component$(() => {
  useStyles$(styles);
  const value = useSignal('#000000');

  return (
    <Field.Root
      invalid={value.value === '#000000'}
      required
      hasDescription
      class="color-picker-with-field"
    >
      <Field.Label class="color-picker-with-field-label">
        Brand color
        <Field.RequiredIndicator class="color-picker-with-field-required">
          *
        </Field.RequiredIndicator>
      </Field.Label>
      <ColorPicker.Root bind:value={value}>
        <ColorPicker.Control class="color-picker-with-field-control">
          <ColorPicker.ChannelInput class="color-picker-with-field-input" />
          <ColorPicker.Trigger
            aria-label="Open color picker"
            class="color-picker-with-field-trigger"
          >
            <ColorPicker.Swatch class="color-picker-with-field-swatch" />
          </ColorPicker.Trigger>
        </ColorPicker.Control>
        <ColorPicker.Content class="color-picker-with-field-content">
          <ColorPicker.Area class="color-picker-with-field-area">
            <ColorPicker.AreaBackground class="color-picker-with-field-area-bg" />
            <ColorPicker.AreaThumb class="color-picker-with-field-area-thumb" />
          </ColorPicker.Area>
          <ColorPicker.ChannelSlider channel="hue" class="color-picker-with-field-slider">
            <ColorPicker.ChannelSliderTrack class="color-picker-with-field-track">
              <ColorPicker.ChannelSliderThumb class="color-picker-with-field-thumb" />
            </ColorPicker.ChannelSliderTrack>
          </ColorPicker.ChannelSlider>
        </ColorPicker.Content>
      </ColorPicker.Root>
      <Field.Description class="color-picker-with-field-description">
        Enter a hex, RGB, HSL, or HSB value.
      </Field.Description>
      <Field.ErrorMessage class="color-picker-with-field-error">
        Please choose a non-black brand color.
      </Field.ErrorMessage>
    </Field.Root>
  );
});
