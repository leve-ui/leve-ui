import { component$, useId, useSignal, useStyles$ } from '@builder.io/qwik';
import { type ColorFormat, ColorPicker } from '@leve-ui/color-picker';
import { Select } from '@leve-ui/select';
import { LuCheck, LuChevronDown } from '@qwikest/icons/lucide';
import styles from './formats.css?inline';

const FORMATS: { value: ColorFormat; label: string }[] = [
  { value: 'hex', label: 'HEX' },
  { value: 'rgb', label: 'RGB' },
  { value: 'hsl', label: 'HSL' },
  { value: 'hsb', label: 'HSB' },
];

export default component$(() => {
  useStyles$(styles);
  const baseId = useId();
  const format = useSignal<ColorFormat>('hex');

  return (
    <ColorPicker.Root
      defaultValue="rgba(0, 157, 253, 0.8)"
      bind:format={format}
      class="color-picker-formats"
    >
      <div class="color-picker-formats-header">
        <ColorPicker.ValueText class="color-picker-formats-value-text" />
        <Select.Root
          defaultValue="hex"
          onValueChange$={(next) => {
            if (next === 'hex' || next === 'rgb' || next === 'hsl' || next === 'hsb') {
              format.value = next;
            }
          }}
          class="color-picker-formats-select"
        >
          <Select.Trigger aria-label="Color format" class="color-picker-formats-select-trigger">
            <Select.Value>HEX</Select.Value>
            <LuChevronDown aria-hidden="true" class="color-picker-formats-icon" />
          </Select.Trigger>
          <Select.Content sideOffset={4} class="color-picker-formats-select-content">
            <Select.List aria-label="Color format">
              {FORMATS.map((item) => (
                <Select.Item
                  key={item.value}
                  value={item.value}
                  class="color-picker-formats-select-item"
                >
                  <Select.ItemText>{item.label}</Select.ItemText>
                  <Select.ItemIndicator class="color-picker-formats-select-indicator">
                    <LuCheck aria-hidden="true" class="color-picker-formats-icon" />
                  </Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.List>
          </Select.Content>
        </Select.Root>
      </div>

      <ColorPicker.View format="hex" class="color-picker-formats-view">
        <div class="color-picker-formats-field">
          <label for={`${baseId}-hex`} class="color-picker-formats-field-label">
            Hex
          </label>
          <ColorPicker.ChannelInput
            id={`${baseId}-hex`}
            channel="hex"
            class="color-picker-formats-input"
          />
        </div>
        <div class="color-picker-formats-field">
          <label for={`${baseId}-hex-alpha`} class="color-picker-formats-field-label">
            Alpha
          </label>
          <ColorPicker.ChannelInput
            id={`${baseId}-hex-alpha`}
            channel="alpha"
            class="color-picker-formats-input"
          />
        </div>
      </ColorPicker.View>

      <ColorPicker.View format="rgb" class="color-picker-formats-view">
        <div class="color-picker-formats-field">
          <label for={`${baseId}-rgb-r`} class="color-picker-formats-field-label">
            R
          </label>
          <ColorPicker.ChannelInput
            id={`${baseId}-rgb-r`}
            channel="red"
            class="color-picker-formats-input"
          />
        </div>
        <div class="color-picker-formats-field">
          <label for={`${baseId}-rgb-g`} class="color-picker-formats-field-label">
            G
          </label>
          <ColorPicker.ChannelInput
            id={`${baseId}-rgb-g`}
            channel="green"
            class="color-picker-formats-input"
          />
        </div>
        <div class="color-picker-formats-field">
          <label for={`${baseId}-rgb-b`} class="color-picker-formats-field-label">
            B
          </label>
          <ColorPicker.ChannelInput
            id={`${baseId}-rgb-b`}
            channel="blue"
            class="color-picker-formats-input"
          />
        </div>
        <div class="color-picker-formats-field">
          <label for={`${baseId}-rgb-a`} class="color-picker-formats-field-label">
            A
          </label>
          <ColorPicker.ChannelInput
            id={`${baseId}-rgb-a`}
            channel="alpha"
            class="color-picker-formats-input"
          />
        </div>
      </ColorPicker.View>

      <ColorPicker.View format="hsl" class="color-picker-formats-view">
        <div class="color-picker-formats-field">
          <label for={`${baseId}-hsl-h`} class="color-picker-formats-field-label">
            H
          </label>
          <ColorPicker.ChannelInput
            id={`${baseId}-hsl-h`}
            channel="hue"
            class="color-picker-formats-input"
          />
        </div>
        <div class="color-picker-formats-field">
          <label for={`${baseId}-hsl-s`} class="color-picker-formats-field-label">
            S
          </label>
          <ColorPicker.ChannelInput
            id={`${baseId}-hsl-s`}
            channel="saturation"
            class="color-picker-formats-input"
          />
        </div>
        <div class="color-picker-formats-field">
          <label for={`${baseId}-hsl-l`} class="color-picker-formats-field-label">
            L
          </label>
          <ColorPicker.ChannelInput
            id={`${baseId}-hsl-l`}
            channel="lightness"
            class="color-picker-formats-input"
          />
        </div>
        <div class="color-picker-formats-field">
          <label for={`${baseId}-hsl-a`} class="color-picker-formats-field-label">
            A
          </label>
          <ColorPicker.ChannelInput
            id={`${baseId}-hsl-a`}
            channel="alpha"
            class="color-picker-formats-input"
          />
        </div>
      </ColorPicker.View>

      <ColorPicker.View format="hsb" class="color-picker-formats-view">
        <div class="color-picker-formats-field">
          <label for={`${baseId}-hsb-h`} class="color-picker-formats-field-label">
            H
          </label>
          <ColorPicker.ChannelInput
            id={`${baseId}-hsb-h`}
            channel="hue"
            class="color-picker-formats-input"
          />
        </div>
        <div class="color-picker-formats-field">
          <label for={`${baseId}-hsb-s`} class="color-picker-formats-field-label">
            S
          </label>
          <ColorPicker.ChannelInput
            id={`${baseId}-hsb-s`}
            channel="saturation"
            class="color-picker-formats-input"
          />
        </div>
        <div class="color-picker-formats-field">
          <label for={`${baseId}-hsb-b`} class="color-picker-formats-field-label">
            B
          </label>
          <ColorPicker.ChannelInput
            id={`${baseId}-hsb-b`}
            channel="brightness"
            class="color-picker-formats-input"
          />
        </div>
        <div class="color-picker-formats-field">
          <label for={`${baseId}-hsb-a`} class="color-picker-formats-field-label">
            A
          </label>
          <ColorPicker.ChannelInput
            id={`${baseId}-hsb-a`}
            channel="alpha"
            class="color-picker-formats-input"
          />
        </div>
      </ColorPicker.View>
    </ColorPicker.Root>
  );
});
