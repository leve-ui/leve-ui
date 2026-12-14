import { $, component$, type PropsOf, Slot, useSignal } from '@builder.io/qwik';
import { createDOM } from '@builder.io/qwik/testing';
import { Field } from '@leve-ui/field';
import { Fieldset } from '@leve-ui/fieldset';
import { describe, expect, it } from 'vitest';
import { ColorPicker, useColorPicker } from './index';

const CustomTriggerButton = component$<PropsOf<'button'>>((props) => {
  return (
    <button {...props} data-custom-trigger="true">
      <Slot />
    </button>
  );
});

const FormatActions = component$(() => {
  const picker = useColorPicker();
  return (
    <div>
      <span data-hook-value>{picker.formattedValue.value}</span>
      <span data-hook-hue>{Math.round(picker.channels.value.h)}</span>
      <button type="button" data-hook-set-blue onClick$={$(() => picker.setValue$('#0000ff'))}>
        Blue
      </button>
      <button type="button" data-hook-reset onClick$={$(() => picker.reset$())}>
        Reset
      </button>
    </div>
  );
});

describe('ColorPicker', () => {
  it('renders all parts with expected data attributes, ARIA, and CSS custom properties', async () => {
    const { screen, render } = await createDOM();
    await render(
      <ColorPicker.Root defaultValue="#009dfd" class="my-picker">
        <ColorPicker.Label>Brand Color</ColorPicker.Label>
        <ColorPicker.Control>
          <ColorPicker.ChannelInput />
          <ColorPicker.Trigger aria-label="Pick color">
            <ColorPicker.TransparencyGrid size="8px" />
            <ColorPicker.Swatch />
          </ColorPicker.Trigger>
        </ColorPicker.Control>
        <ColorPicker.Content>
          <ColorPicker.Arrow />
          <ColorPicker.Area>
            <ColorPicker.AreaBackground />
            <ColorPicker.AreaThumb />
          </ColorPicker.Area>
          <ColorPicker.ChannelSlider channel="hue">
            <ColorPicker.ChannelSliderTrack>
              <ColorPicker.ChannelSliderThumb />
            </ColorPicker.ChannelSliderTrack>
          </ColorPicker.ChannelSlider>
          <ColorPicker.ChannelSlider channel="alpha">
            <ColorPicker.ChannelSliderTrack>
              <ColorPicker.ChannelSliderThumb />
            </ColorPicker.ChannelSliderTrack>
          </ColorPicker.ChannelSlider>
          <ColorPicker.FormatTrigger>Switch format</ColorPicker.FormatTrigger>
          <ColorPicker.View format="hex">
            <ColorPicker.ChannelInput channel="hex" />
          </ColorPicker.View>
          <ColorPicker.View format="rgb">
            <ColorPicker.ChannelInput channel="red" />
          </ColorPicker.View>
          <ColorPicker.SwatchGroup aria-label="Presets">
            <ColorPicker.SwatchTrigger value="#009dfd">
              <ColorPicker.Swatch />
            </ColorPicker.SwatchTrigger>
            <ColorPicker.SwatchTrigger value="#ef4444">
              <ColorPicker.Swatch />
            </ColorPicker.SwatchTrigger>
          </ColorPicker.SwatchGroup>
          <ColorPicker.EyeDropperTrigger aria-label="Eyedropper" />
          <ColorPicker.ValueText />
        </ColorPicker.Content>
        <ColorPicker.HiddenInput name="color" />
      </ColorPicker.Root>,
    );

    const root = screen.querySelector('[data-leve-color-picker]');
    const label = screen.querySelector('[data-leve-color-picker-label]');
    const control = screen.querySelector('[data-leve-color-picker-control]');
    const trigger = screen.querySelector('[data-leve-color-picker-trigger]');
    const content = screen.querySelector('[data-leve-color-picker-content]');
    const arrow = screen.querySelector('[data-leve-color-picker-arrow]');
    const area = screen.querySelector('[data-leve-color-picker-area]');
    const areaBg = screen.querySelector('[data-leve-color-picker-area-background]');
    const areaThumb = screen.querySelector('[data-leve-color-picker-area-thumb]');
    const sliders = screen.querySelectorAll('[data-leve-color-picker-channel-slider]');
    const tracks = screen.querySelectorAll('[data-leve-color-picker-channel-slider-track]');
    const thumbs = screen.querySelectorAll('[data-leve-color-picker-channel-slider-thumb]');
    const valueInput = screen.querySelector<HTMLInputElement>(
      '[data-leve-color-picker-channel-input][data-channel="value"]',
    );
    const hexView = screen.querySelector('[data-leve-color-picker-view][data-format="hex"]');
    const rgbView = screen.querySelector('[data-leve-color-picker-view][data-format="rgb"]');
    const formatTrigger = screen.querySelector('[data-leve-color-picker-format-trigger]');
    const swatchGroup = screen.querySelector('[data-leve-color-picker-swatch-group]');
    const swatchTriggers = screen.querySelectorAll('[data-leve-color-picker-swatch-trigger]');
    const swatches = screen.querySelectorAll('[data-leve-color-picker-swatch]');
    const grid = screen.querySelector('[data-leve-color-picker-transparency-grid]');
    const eyeDropper = screen.querySelector('[data-leve-color-picker-eye-dropper-trigger]');
    const valueText = screen.querySelector('[data-leve-color-picker-value-text]');
    const hiddenInput = screen.querySelector<HTMLInputElement>(
      '[data-leve-color-picker-hidden-input]',
    );

    expect(root?.classList.contains('my-picker')).toBe(true);
    expect(root?.getAttribute('data-state')).toBe('closed');
    expect(root?.getAttribute('data-format')).toBe('hex');
    expect(root?.getAttribute('style')).toContain('--leve-color-picker-value:rgb(0, 157, 253)');
    expect(root?.getAttribute('style')).toContain('--leve-color-picker-hue:203deg');

    expect(label?.getAttribute('for')).toBe(valueInput?.getAttribute('id'));
    expect(control).not.toBeNull();
    expect(trigger?.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger?.getAttribute('aria-expanded')).toBe('false');
    expect(trigger?.getAttribute('aria-controls')).toBe(content?.getAttribute('id'));

    expect(content?.getAttribute('role')).toBe('dialog');
    expect(content?.getAttribute('popover')).toBe('manual');
    expect(content?.getAttribute('aria-labelledby')).toBe(label?.getAttribute('id'));
    expect(arrow?.getAttribute('aria-hidden')).toBe('true');

    expect(area?.getAttribute('style')).toContain('--leve-color-picker-area-x:100%');
    expect(areaBg?.getAttribute('aria-hidden')).toBe('true');
    expect(areaBg?.getAttribute('style')).toContain('--leve-color-picker-area-background:');
    expect(areaThumb?.getAttribute('role')).toBe('slider');
    expect(areaThumb?.getAttribute('aria-roledescription')).toBe('2D slider');
    expect(areaThumb?.getAttribute('tabindex')).toBe('0');
    expect(areaThumb?.getAttribute('aria-valuemin')).toBe('0');
    expect(areaThumb?.getAttribute('aria-valuemax')).toBe('100');
    expect(areaThumb?.getAttribute('aria-valuenow')).toBe('100');
    expect(areaThumb?.getAttribute('aria-valuetext')).toContain('Saturation 100%');

    expect(sliders.length).toBe(2);
    expect(tracks.length).toBe(2);
    expect(thumbs.length).toBe(2);
    expect(thumbs[0]?.getAttribute('role')).toBe('slider');
    expect(thumbs[0]?.getAttribute('aria-valuenow')).toBe('203');
    expect(thumbs[0]?.getAttribute('style')).toContain('--leve-color-picker-channel-percent:');
    expect(thumbs[1]?.getAttribute('aria-valuetext')).toBe('100%');

    expect(valueInput?.value).toBe('#009dfd');
    expect(hexView?.getAttribute('data-state')).toBe('active');
    expect(hexView?.hasAttribute('hidden')).toBe(false);
    expect(rgbView?.getAttribute('data-state')).toBe('inactive');
    expect(rgbView?.hasAttribute('hidden')).toBe(true);
    expect(formatTrigger?.getAttribute('data-format')).toBe('hex');

    expect(swatchGroup?.getAttribute('role')).toBe('group');
    expect(swatchTriggers[0]?.getAttribute('aria-pressed')).toBe('true');
    expect(swatchTriggers[0]?.getAttribute('data-state')).toBe('checked');
    expect(swatchTriggers[1]?.getAttribute('aria-pressed')).toBe('false');
    expect(swatchTriggers[1]?.getAttribute('data-state')).toBe('unchecked');
    expect(swatches[0]?.getAttribute('style')).toContain(
      '--leve-color-picker-swatch-color:rgb(0, 157, 253)',
    );
    expect(swatches[2]?.getAttribute('style')).toContain(
      '--leve-color-picker-swatch-color:rgb(239, 68, 68)',
    );

    expect(grid?.getAttribute('aria-hidden')).toBe('true');
    expect(grid?.getAttribute('style')).toContain('--leve-color-picker-grid-size:8px');
    expect(eyeDropper).not.toBeNull();
    expect(valueText?.textContent).toBe('#009dfd');
    expect(hiddenInput?.getAttribute('name')).toBe('color');
    expect(hiddenInput?.getAttribute('aria-hidden')).toBe('true');
    expect(hiddenInput?.getAttribute('tabindex')).toBe('-1');
    expect(hiddenInput?.value).toBe('#009dfd');
  });

  it('cycles formats with FormatTrigger, switches View panels, and resolves HSL saturation in HSL View', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <ColorPicker.Root defaultValue="hsl(200, 80%, 50%)" defaultFormat="hsl">
        <ColorPicker.FormatTrigger>Format</ColorPicker.FormatTrigger>
        <ColorPicker.ValueText />
        <ColorPicker.View format="hex">
          <ColorPicker.ChannelInput channel="hex" />
        </ColorPicker.View>
        <ColorPicker.View format="hsl">
          <ColorPicker.ChannelInput channel="saturation" />
        </ColorPicker.View>
        <ColorPicker.View format="hsb">
          <ColorPicker.ChannelInput channel="saturation" />
        </ColorPicker.View>
      </ColorPicker.Root>,
    );

    const valueText = screen.querySelector('[data-leve-color-picker-value-text]');
    const hslView = screen.querySelector('[data-leve-color-picker-view][data-format="hsl"]');
    const hsbView = screen.querySelector('[data-leve-color-picker-view][data-format="hsb"]');
    const hslSatInput = hslView?.querySelector<HTMLInputElement>(
      '[data-leve-color-picker-channel-input][data-channel="saturation"]',
    );
    const hsbSatInput = hsbView?.querySelector<HTMLInputElement>(
      '[data-leve-color-picker-channel-input][data-channel="saturation"]',
    );

    expect(valueText?.textContent).toBe('hsl(200, 80%, 50%)');
    expect(hslSatInput?.value).toBe('80');
    expect(hsbSatInput?.value).toBe('89');

    // Cycle hsl -> hsb
    await userEvent('[data-leve-color-picker-format-trigger]', 'click');
    expect(valueText?.textContent).toBe('hsb(200, 89%, 90%)');
    expect(hsbView?.hasAttribute('hidden')).toBe(false);
    expect(hslView?.hasAttribute('hidden')).toBe(true);

    // Cycle hsb -> hex
    await userEvent('[data-leve-color-picker-format-trigger]', 'click');
    expect(valueText?.textContent).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('updates color on SwatchTrigger click and closes popover when closeOnSelect is true', async () => {
    const { screen, render, userEvent } = await createDOM();
    await render(
      <ColorPicker.Root defaultValue="#000000" closeOnSelect>
        <ColorPicker.Trigger>Open</ColorPicker.Trigger>
        <ColorPicker.Content>
          <ColorPicker.SwatchGroup>
            <ColorPicker.SwatchTrigger value="#22c55e">Green</ColorPicker.SwatchTrigger>
          </ColorPicker.SwatchGroup>
        </ColorPicker.Content>
        <ColorPicker.ValueText />
      </ColorPicker.Root>,
    );

    await userEvent('[data-leve-color-picker-trigger]', 'click');
    expect(screen.querySelector('[data-leve-color-picker]')?.getAttribute('data-state')).toBe(
      'open',
    );

    await userEvent('[data-leve-color-picker-swatch-trigger]', 'click');
    expect(screen.querySelector('[data-leve-color-picker-value-text]')?.textContent).toBe(
      '#22c55e',
    );
    expect(screen.querySelector('[data-leve-color-picker]')?.getAttribute('data-state')).toBe(
      'closed',
    );
    expect(
      screen.querySelector('[data-leve-color-picker-swatch-trigger]')?.getAttribute('aria-pressed'),
    ).toBe('true');
  });

  it('supports controlled bind:value, bind:format, bind:open and useColorPicker()', async () => {
    const Controlled = component$(() => {
      const value = useSignal('#ff0000');
      const format = useSignal<'hex' | 'rgb' | 'hsl' | 'hsb'>('hex');
      const open = useSignal(false);
      return (
        <ColorPicker.Root bind:value={value} bind:format={format} bind:open={open}>
          <ColorPicker.Trigger>Open</ColorPicker.Trigger>
          <ColorPicker.ValueText />
          <FormatActions />
        </ColorPicker.Root>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<Controlled />);

    expect(screen.querySelector('[data-hook-value]')?.textContent).toBe('#ff0000');
    await userEvent('[data-hook-set-blue]', 'click');
    expect(screen.querySelector('[data-hook-value]')?.textContent).toBe('#0000ff');
    expect(screen.querySelector('[data-hook-hue]')?.textContent).toBe('240');

    await userEvent('[data-leve-color-picker-trigger]', 'click');
    expect(screen.querySelector('[data-leve-color-picker]')?.getAttribute('data-state')).toBe(
      'open',
    );
  });

  it('integrates with Field.Root and Fieldset.Root', async () => {
    const { screen, render } = await createDOM();
    await render(
      <Fieldset.Root disabled>
        <Field.Root hasDescription invalid required ids={{ control: 'accent-input' }}>
          <Field.Label>Accent Color</Field.Label>
          <ColorPicker.Root defaultValue="#009dfd">
            <ColorPicker.Control>
              <ColorPicker.ChannelInput />
              <ColorPicker.Trigger>Pick</ColorPicker.Trigger>
            </ColorPicker.Control>
            <ColorPicker.Content>
              <ColorPicker.Area>
                <ColorPicker.AreaThumb />
              </ColorPicker.Area>
            </ColorPicker.Content>
            <ColorPicker.HiddenInput name="accent" />
          </ColorPicker.Root>
          <Field.Description>Pick a brand color.</Field.Description>
          <Field.ErrorMessage>Invalid color.</Field.ErrorMessage>
        </Field.Root>
      </Fieldset.Root>,
    );

    const input = screen.querySelector<HTMLInputElement>('[data-leve-color-picker-channel-input]');
    const content = screen.querySelector('[data-leve-color-picker-content]');
    const trigger = screen.querySelector('[data-leve-color-picker-trigger]');
    const hidden = screen.querySelector<HTMLInputElement>('[data-leve-color-picker-hidden-input]');

    expect(input?.getAttribute('id')).toBe('accent-input');
    expect(input?.getAttribute('aria-invalid')).toBe('true');
    expect(input?.hasAttribute('required')).toBe(true);
    expect(input?.hasAttribute('disabled')).toBe(true);
    expect(input?.getAttribute('aria-describedby')).toContain('description');
    expect(input?.getAttribute('aria-describedby')).toContain('error');
    expect(content?.getAttribute('aria-labelledby')).toBe(
      screen.querySelector('[data-leve-field-label]')?.getAttribute('id'),
    );
    expect(trigger?.hasAttribute('disabled')).toBe(true);
    expect(hidden?.hasAttribute('disabled')).toBe(true);
    expect(hidden?.hasAttribute('required')).toBe(true);
  });

  it('supports Trigger as prop and disables EyeDropperTrigger when EyeDropper API is absent', async () => {
    const { screen, render } = await createDOM();
    await render(
      <ColorPicker.Root defaultValue="#009dfd">
        <ColorPicker.Trigger as={CustomTriggerButton}>Pick</ColorPicker.Trigger>
        <ColorPicker.EyeDropperTrigger>Sample</ColorPicker.EyeDropperTrigger>
        <FormatActions />
      </ColorPicker.Root>,
    );

    const trigger = screen.querySelector('[data-leve-color-picker-trigger]');
    const eyeDropper = screen.querySelector('[data-leve-color-picker-eye-dropper-trigger]');
    expect(trigger?.getAttribute('data-custom-trigger')).toBe('true');
    expect(trigger?.getAttribute('aria-haspopup')).toBe('dialog');
    expect(eyeDropper?.hasAttribute('hidden')).toBe(true);
    expect(eyeDropper?.hasAttribute('disabled')).toBe(true);
    expect(eyeDropper?.hasAttribute('data-unsupported')).toBe(true);
  });

  it('auto-detects HSL space on Area, supports modal Content, respectAlpha on Swatch, and preserves consumer styles', async () => {
    const { screen, render } = await createDOM();
    await render(
      <ColorPicker.Root defaultValue="hsla(200, 80%, 50%, 0.5)" defaultFormat="hsl" readOnly>
        <ColorPicker.Control>
          <ColorPicker.ChannelInput />
          <ColorPicker.Trigger>Open</ColorPicker.Trigger>
        </ColorPicker.Control>
        <ColorPicker.Content modal>
          <ColorPicker.Area xChannel="saturation" yChannel="lightness">
            <ColorPicker.AreaBackground />
            <ColorPicker.AreaThumb />
          </ColorPicker.Area>
          <ColorPicker.Swatch value="rgba(255, 0, 0, 0.25)" respectAlpha={false} />
        </ColorPicker.Content>
      </ColorPicker.Root>,
    );

    const content = screen.querySelector('[data-leve-color-picker-content]');
    const areaThumb = screen.querySelector('[data-leve-color-picker-area-thumb]');
    const areaBg = screen.querySelector('[data-leve-color-picker-area-background]');
    const swatch = screen.querySelector('[data-leve-color-picker-swatch]');
    const input = screen.querySelector<HTMLInputElement>('[data-leve-color-picker-channel-input]');

    expect(content?.getAttribute('aria-modal')).toBe('true');
    expect(areaThumb?.getAttribute('aria-valuetext')).toBe('Saturation 80%, Lightness 50%');
    expect(areaThumb?.getAttribute('aria-readonly')).toBe('true');
    expect(areaBg?.getAttribute('style')).toContain('#808080');
    expect(swatch?.getAttribute('data-value')).toBe('rgb(255, 0, 0)');
    expect(input?.hasAttribute('readonly')).toBe(true);
  });
});
