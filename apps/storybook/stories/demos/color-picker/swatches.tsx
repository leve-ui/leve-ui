import { component$, useStyles$ } from '@builder.io/qwik';
import { ColorPicker } from '@leve-ui/color-picker';
import styles from './swatches.css?inline';

const PRESETS = [
  'rgba(0, 157, 253, 0.8)',
  'rgba(22, 163, 74, 0.8)',
  'rgba(245, 158, 11, 0.8)',
  'rgba(220, 38, 38, 0.8)',
  'rgba(139, 92, 246, 0.6)',
  'rgba(15, 23, 42, 0.4)',
];

export default component$(() => {
  useStyles$(styles);

  return (
    <ColorPicker.Root
      defaultValue="rgba(0, 157, 253, 0.8)"
      defaultFormat="rgb"
      closeOnSelect
      class="color-picker-swatches"
    >
      <ColorPicker.Label class="color-picker-swatches-label">Highlight</ColorPicker.Label>
      <ColorPicker.Control class="color-picker-swatches-control">
        <ColorPicker.ChannelInput class="color-picker-swatches-input" />
        <ColorPicker.Trigger aria-label="Open swatches" class="color-picker-swatches-trigger">
          <ColorPicker.TransparencyGrid size="8px" class="color-picker-swatches-grid" />
          <ColorPicker.Swatch class="color-picker-swatches-preview" />
        </ColorPicker.Trigger>
      </ColorPicker.Control>

      <ColorPicker.Content class="color-picker-swatches-content">
        <ColorPicker.SwatchGroup
          aria-label="Translucent presets"
          class="color-picker-swatches-group"
        >
          {PRESETS.map((swatch) => (
            <ColorPicker.SwatchTrigger
              key={swatch}
              value={swatch}
              class="color-picker-swatches-item"
            >
              <ColorPicker.TransparencyGrid size="6px" class="color-picker-swatches-grid" />
              <ColorPicker.Swatch class="color-picker-swatches-preview" />
            </ColorPicker.SwatchTrigger>
          ))}
        </ColorPicker.SwatchGroup>
      </ColorPicker.Content>
    </ColorPicker.Root>
  );
});
