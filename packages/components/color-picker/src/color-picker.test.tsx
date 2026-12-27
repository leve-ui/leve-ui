import { $, component$, type PropsOf, type Signal, Slot, useSignal } from '@builder.io/qwik';
import { renderToString } from '@builder.io/qwik/server';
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

  it('omits --leve-color-picker-swatch-color when swatch or trigger value is invalid', async () => {
    const { screen, render } = await createDOM();
    await render(
      <ColorPicker.Root defaultValue="#009dfd">
        <ColorPicker.Swatch
          data-testid="direct-swatch"
          value="red; background-image: url(https://evil.example)"
          style={{ color: 'blue' }}
        />
        <ColorPicker.SwatchTrigger value="#fff; color: red">
          <ColorPicker.Swatch data-testid="nested-swatch" />
        </ColorPicker.SwatchTrigger>
      </ColorPicker.Root>,
    );

    const directSwatch = screen.querySelector('[data-testid="direct-swatch"]');
    const nestedSwatch = screen.querySelector('[data-testid="nested-swatch"]');

    expect(directSwatch?.getAttribute('style') ?? '').not.toContain(
      '--leve-color-picker-swatch-color',
    );
    expect(directSwatch?.getAttribute('style') ?? '').not.toContain('background-image');
    expect(directSwatch?.getAttribute('style')).toContain('color:blue');
    expect(directSwatch?.hasAttribute('data-value')).toBe(false);

    expect(nestedSwatch?.getAttribute('style') ?? '').not.toContain(
      '--leve-color-picker-swatch-color',
    );
    expect(nestedSwatch?.getAttribute('style') ?? '').not.toContain('color:red');
    expect(nestedSwatch?.hasAttribute('data-value')).toBe(false);
  });
});

interface TrackedMockListener {
  type: string;
  listener: EventListenerOrEventListenerObject;
  capture: boolean;
}

let deferredColorChangeResolve: (() => void) | null = null;

function createColorDeferredPromise(): Promise<void> {
  return new Promise<void>((resolve) => {
    deferredColorChangeResolve = resolve;
  });
}

function resolveColorDeferredPromise(): void {
  const resolve = deferredColorChangeResolve;
  deferredColorChangeResolve = null;
  resolve?.();
}

function createTrackedDragEnv() {
  const originalWindow = (globalThis as { window?: unknown }).window;
  const originalRaf = globalThis.requestAnimationFrame;
  const originalCancelRaf = globalThis.cancelAnimationFrame;

  class MockWindow extends EventTarget {
    readonly entries: TrackedMockListener[] = [];

    private normalizeCapture(
      options?: boolean | AddEventListenerOptions | EventListenerOptions,
    ): boolean {
      return typeof options === 'boolean' ? options : Boolean(options?.capture);
    }

    override addEventListener(
      type: string,
      listener: EventListenerOrEventListenerObject | null,
      options?: boolean | AddEventListenerOptions,
    ): void {
      if (!listener) return;
      const capture = this.normalizeCapture(options);
      const exists = this.entries.some(
        (entry) => entry.type === type && entry.listener === listener && entry.capture === capture,
      );
      super.addEventListener(type, listener, options);
      if (!exists) {
        this.entries.push({ type, listener, capture });
      }
    }

    override removeEventListener(
      type: string,
      listener: EventListenerOrEventListenerObject | null,
      options?: boolean | EventListenerOptions,
    ): void {
      super.removeEventListener(type, listener, options);
      if (!listener) return;
      const capture = this.normalizeCapture(options);
      const index = this.entries.findIndex(
        (entry) => entry.type === type && entry.listener === listener && entry.capture === capture,
      );
      if (index !== -1) {
        this.entries.splice(index, 1);
      }
    }

    getComputedStyle = () => ({ direction: 'ltr' }) as unknown as CSSStyleDeclaration;

    totalActiveListeners(): number {
      return this.entries.length;
    }
  }

  let nextRafId = 1;
  const rafQueue = new Map<number, FrameRequestCallback>();
  const mockWindow = new MockWindow();

  (globalThis as { window: unknown }).window = mockWindow;
  globalThis.requestAnimationFrame = (cb: FrameRequestCallback) => {
    const id = nextRafId++;
    rafQueue.set(id, cb);
    return id;
  };
  globalThis.cancelAnimationFrame = (id: number) => {
    rafQueue.delete(id);
  };

  return {
    mockWindow,
    flushRaf() {
      const pending = Array.from(rafQueue.entries());
      rafQueue.clear();
      for (const [, cb] of pending) {
        cb(16);
      }
    },
    dispatchPointer(
      _doc: Document,
      type: 'pointermove' | 'pointerup' | 'pointercancel',
      clientX = 0,
      clientY = 0,
    ) {
      const event = new Event(type);
      Object.defineProperty(event, 'clientX', { value: clientX });
      Object.defineProperty(event, 'clientY', { value: clientY });
      mockWindow.dispatchEvent(event);
    },
    restore() {
      if (originalWindow === undefined) {
        delete (globalThis as { window?: unknown }).window;
      } else {
        (globalThis as { window: unknown }).window = originalWindow;
      }
      globalThis.requestAnimationFrame = originalRaf;
      globalThis.cancelAnimationFrame = originalCancelRaf;
    },
  };
}

function mockBoxRect(el: Element | null, width = 100, height = 100) {
  if (!el) return;
  (el as HTMLElement).getBoundingClientRect = () =>
    ({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: width,
      bottom: height,
      width,
      height,
      toJSON: () => ({}),
    }) as DOMRect;
}

async function flushQwik(
  userEvent: Awaited<ReturnType<typeof createDOM>>['userEvent'],
  target: Element,
) {
  await new Promise((resolve) => setTimeout(resolve, 0));
  await userEvent(target, 'noop');
}

describe('ColorPicker drag lifecycle & isolation', () => {
  it('cleans up window listeners on unmount mid-drag without invoking onValueCommit$', async () => {
    const env = createTrackedDragEnv();
    try {
      const TogglePicker = component$(() => {
        const mounted = useSignal(true);
        const committed = useSignal('none');
        return (
          <div>
            <button
              type="button"
              data-testid="unmount"
              onClick$={$(() => {
                mounted.value = false;
              })}
            >
              Unmount
            </button>
            <span data-testid="committed">{committed.value}</span>
            {mounted.value && (
              <ColorPicker.Root
                defaultValue="#009dfd"
                onValueCommit$={$((val: string) => {
                  committed.value = val;
                })}
              >
                <ColorPicker.Area>
                  <ColorPicker.AreaBackground />
                  <ColorPicker.AreaThumb />
                </ColorPicker.Area>
                <ColorPicker.ChannelSlider channel="hue">
                  <ColorPicker.ChannelSliderTrack>
                    <ColorPicker.ChannelSliderThumb />
                  </ColorPicker.ChannelSliderTrack>
                </ColorPicker.ChannelSlider>
              </ColorPicker.Root>
            )}
          </div>
        );
      });

      const { screen, render, userEvent } = await createDOM();
      await render(<TogglePicker />);

      const area = screen.querySelector('[data-leve-color-picker-area]');
      const areaThumb = screen.querySelector('[data-leve-color-picker-area-thumb]');
      mockBoxRect(area, 100, 100);

      await userEvent(areaThumb, 'pointerdown', {
        button: 0,
        pointerType: 'mouse',
        clientX: 50,
        clientY: 50,
      });
      expect(area?.getAttribute('data-state')).toBe('dragging');
      expect(env.mockWindow.totalActiveListeners()).toBe(5);

      await userEvent('[data-testid="unmount"]', 'click');
      await flushQwik(userEvent, screen);

      expect(screen.querySelector('[data-leve-color-picker]')).toBeUndefined();
      expect(env.mockWindow.totalActiveListeners()).toBe(0);
      expect(screen.querySelector('[data-testid="committed"]')?.textContent).toBe('none');
    } finally {
      env.restore();
    }
  });

  it('isolates active ChannelSlider and Area drags on Instance B when Instance A unmounts', async () => {
    const env = createTrackedDragEnv();
    try {
      const DualPickers = component$(() => {
        const showA = useSignal(true);
        const committedA = useSignal('none');
        const committedB = useSignal('none');
        return (
          <div>
            <button
              type="button"
              data-testid="toggle-a"
              onClick$={$(() => {
                showA.value = !showA.value;
              })}
            >
              Toggle A
            </button>
            <span data-testid="committed-a">{committedA.value}</span>
            <span data-testid="committed-b">{committedB.value}</span>
            {showA.value && (
              <ColorPicker.Root
                data-testid="picker-a"
                defaultValue="#009dfd"
                onValueCommit$={$((v: string) => {
                  committedA.value = v;
                })}
              >
                <ColorPicker.Area data-testid="area-a">
                  <ColorPicker.AreaThumb data-testid="area-thumb-a" />
                </ColorPicker.Area>
              </ColorPicker.Root>
            )}
            <ColorPicker.Root
              data-testid="picker-b"
              defaultValue="#ff0000"
              onValueCommit$={$((v: string) => {
                committedB.value = v;
              })}
            >
              <ColorPicker.Area data-testid="area-b">
                <ColorPicker.AreaThumb data-testid="area-thumb-b" />
              </ColorPicker.Area>
              <ColorPicker.ChannelSlider channel="hue">
                <ColorPicker.ChannelSliderTrack data-testid="hue-track-b">
                  <ColorPicker.ChannelSliderThumb data-testid="hue-thumb-b" />
                </ColorPicker.ChannelSliderTrack>
              </ColorPicker.ChannelSlider>
              <ColorPicker.ValueText data-testid="value-b" />
            </ColorPicker.Root>
          </div>
        );
      });

      const { screen, render, userEvent } = await createDOM();
      await render(<DualPickers />);

      const areaB = screen.querySelector('[data-testid="area-b"]');
      const areaThumbB = screen.querySelector('[data-testid="area-thumb-b"]');
      const hueTrackB = screen.querySelector('[data-testid="hue-track-b"]');
      const hueThumbB = screen.querySelector('[data-testid="hue-thumb-b"]');
      mockBoxRect(areaB, 100, 100);
      mockBoxRect(hueTrackB, 360, 20);

      // Phase 1: Start dragging Instance B's ChannelSlider thumb, then unmount Instance A
      await userEvent(hueThumbB, 'pointerdown', {
        button: 0,
        pointerType: 'mouse',
        clientX: 0,
        clientY: 10,
      });
      expect(hueThumbB?.getAttribute('data-state')).toBe('dragging');
      expect(env.mockWindow.totalActiveListeners()).toBe(5);

      await userEvent('[data-testid="toggle-a"]', 'click');
      await flushQwik(userEvent, screen);

      expect(screen.querySelector('[data-testid="picker-a"]')).toBeUndefined();
      expect(hueThumbB?.getAttribute('data-state')).toBe('dragging');
      expect(env.mockWindow.totalActiveListeners()).toBe(5);

      // Instance B updates on pointermove (hue=180 -> cyan #00ffff) and commits on pointerup
      env.dispatchPointer(screen.ownerDocument, 'pointermove', 180, 10);
      env.flushRaf();
      await flushQwik(userEvent, screen);
      expect(hueThumbB?.getAttribute('aria-valuenow')).toBe('180');
      expect(screen.querySelector('[data-testid="value-b"]')?.textContent).toBe('#00ffff');

      env.dispatchPointer(screen.ownerDocument, 'pointermove', 240, 10);
      env.dispatchPointer(screen.ownerDocument, 'pointerup', 240, 10);
      await flushQwik(userEvent, screen);

      expect(hueThumbB?.getAttribute('aria-valuenow')).toBe('240');
      expect(hueThumbB?.getAttribute('data-state')).toBe('idle');
      expect(screen.querySelector('[data-testid="committed-b"]')?.textContent).toBe('#0000ff');
      expect(screen.querySelector('[data-testid="committed-a"]')?.textContent).toBe('none');
      expect(env.mockWindow.totalActiveListeners()).toBe(0);

      // Phase 2: Re-mount Instance A, start dragging Instance B's Area, and unmount Instance A
      await userEvent('[data-testid="toggle-a"]', 'click');
      expect(screen.querySelector('[data-testid="picker-a"]')).not.toBeUndefined();

      await userEvent(areaThumbB, 'pointerdown', {
        button: 0,
        pointerType: 'mouse',
        clientX: 100,
        clientY: 0,
      });
      expect(areaB?.getAttribute('data-state')).toBe('dragging');
      expect(env.mockWindow.totalActiveListeners()).toBe(5);

      await userEvent('[data-testid="toggle-a"]', 'click');
      await flushQwik(userEvent, screen);

      expect(screen.querySelector('[data-testid="picker-a"]')).toBeUndefined();
      expect(areaB?.getAttribute('data-state')).toBe('dragging');
      expect(env.mockWindow.totalActiveListeners()).toBe(5);

      env.dispatchPointer(screen.ownerDocument, 'pointermove', 0, 0);
      env.dispatchPointer(screen.ownerDocument, 'pointerup', 0, 0);
      await flushQwik(userEvent, screen);

      expect(areaB?.getAttribute('data-state')).toBe('idle');
      expect(screen.querySelector('[data-testid="committed-b"]')?.textContent).toBe('#ffffff');
      expect(env.mockWindow.totalActiveListeners()).toBe(0);
    } finally {
      env.restore();
    }
  });

  it('flushes rapid Area pointermove + pointerup before rAF', async () => {
    const env = createTrackedDragEnv();
    try {
      const RapidArea = component$(() => {
        const committed = useSignal('none');
        return (
          <div>
            <span data-testid="committed">{committed.value}</span>
            <ColorPicker.Root
              defaultValue="#ff0000"
              onValueCommit$={$((v: string) => {
                committed.value = v;
              })}
            >
              <ColorPicker.Area>
                <ColorPicker.AreaThumb />
              </ColorPicker.Area>
            </ColorPicker.Root>
          </div>
        );
      });

      const { screen, render, userEvent } = await createDOM();
      await render(<RapidArea />);

      const area = screen.querySelector('[data-leve-color-picker-area]');
      const thumb = screen.querySelector('[data-leve-color-picker-area-thumb]');
      mockBoxRect(area, 100, 100);

      await userEvent(thumb, 'pointerdown', {
        button: 0,
        pointerType: 'mouse',
        clientX: 100,
        clientY: 0,
      });
      expect(area?.getAttribute('data-state')).toBe('dragging');

      // Drag to saturation 0%, brightness 100% -> white #ffffff without waiting for rAF
      env.dispatchPointer(screen.ownerDocument, 'pointermove', 0, 0);
      env.dispatchPointer(screen.ownerDocument, 'pointerup', 0, 0);
      await flushQwik(userEvent, screen);

      expect(area?.getAttribute('data-state')).toBe('idle');
      expect(thumb?.getAttribute('aria-valuenow')).toBe('0');
      expect(screen.querySelector('[data-testid="committed"]')?.textContent).toBe('#ffffff');
      expect(env.mockWindow.totalActiveListeners()).toBe(0);
    } finally {
      env.restore();
    }
  });

  it('starts Area and ChannelSliderTrack surface pointerdown drags synchronously before onValueChange$ resolves', async () => {
    const env = createTrackedDragEnv();
    deferredColorChangeResolve = null;
    try {
      const RacePicker = component$(() => {
        const committed = useSignal('none');
        return (
          <div>
            <span data-testid="committed">{committed.value}</span>
            <ColorPicker.Root
              defaultValue="#ff0000"
              onValueChange$={$(async () => {
                await createColorDeferredPromise();
              })}
              onValueCommit$={$((v: string) => {
                committed.value = v;
              })}
            >
              <ColorPicker.Area>
                <ColorPicker.AreaThumb />
              </ColorPicker.Area>
              <ColorPicker.ChannelSlider channel="hue">
                <ColorPicker.ChannelSliderTrack>
                  <ColorPicker.ChannelSliderThumb />
                </ColorPicker.ChannelSliderTrack>
              </ColorPicker.ChannelSlider>
            </ColorPicker.Root>
          </div>
        );
      });

      const { screen, render, userEvent } = await createDOM();
      await render(<RacePicker />);

      const area = screen.querySelector('[data-leve-color-picker-area]');
      const hueTrack = screen.querySelector('[data-leve-color-picker-channel-slider-track]');
      mockBoxRect(area, 100, 100);
      mockBoxRect(hueTrack, 360, 20);

      // 1. Area surface click with early pointerup
      const areaPointerDown = userEvent(area, 'pointerdown', {
        button: 0,
        pointerType: 'mouse',
        clientX: 0,
        clientY: 0,
      });
      await flushQwik(userEvent, screen);

      expect(area?.getAttribute('data-state')).toBe('dragging');
      expect(env.mockWindow.totalActiveListeners()).toBe(5);

      env.dispatchPointer(screen.ownerDocument, 'pointerup', 0, 0);
      expect(env.mockWindow.totalActiveListeners()).toBe(0);
      expect(screen.querySelector('[data-testid="committed"]')?.textContent).toBe('none');

      resolveColorDeferredPromise();
      await areaPointerDown;
      await flushQwik(userEvent, screen);

      expect(area?.getAttribute('data-state')).toBe('idle');
      expect(screen.querySelector('[data-testid="committed"]')?.textContent).toBe('#ffffff');
      expect(env.mockWindow.totalActiveListeners()).toBe(0);

      // 2. ChannelSliderTrack surface click with early pointerup
      const trackPointerDown = userEvent(hueTrack, 'pointerdown', {
        button: 0,
        pointerType: 'mouse',
        clientX: 240,
        clientY: 10,
      });
      await flushQwik(userEvent, screen);

      expect(
        screen.querySelector('[data-leve-color-picker-channel-slider]')?.getAttribute('data-state'),
      ).toBe('dragging');
      expect(env.mockWindow.totalActiveListeners()).toBe(5);

      env.dispatchPointer(screen.ownerDocument, 'pointerup', 240, 10);
      expect(env.mockWindow.totalActiveListeners()).toBe(0);

      resolveColorDeferredPromise();
      await trackPointerDown;
      await flushQwik(userEvent, screen);

      expect(
        screen.querySelector('[data-leve-color-picker-channel-slider]')?.getAttribute('data-state'),
      ).toBe('idle');
      // After #ffffff (saturation=0, brightness=100), changing hue stays #ffffff
      expect(screen.querySelector('[data-testid="committed"]')?.textContent).toBe('#ffffff');
      expect(env.mockWindow.totalActiveListeners()).toBe(0);
    } finally {
      resolveColorDeferredPromise();
      env.restore();
    }
  });

  it('preserves consumer ref Signal on ColorPicker.Root and cleans up drag on unmount', async () => {
    const env = createTrackedDragEnv();
    try {
      const RefPicker = component$(() => {
        const mounted = useSignal(true);
        const userRef = useSignal<HTMLElement>() as Signal<Element | undefined>;
        return (
          <div>
            <button
              type="button"
              data-testid="unmount"
              onClick$={$(() => {
                mounted.value = false;
              })}
            >
              Unmount
            </button>
            <span data-testid="ref-bound">
              {(userRef.value as HTMLElement | undefined)?.getAttribute('data-testid') ?? 'none'}
            </span>
            {mounted.value && (
              <ColorPicker.Root ref={userRef} data-testid="custom-picker" defaultValue="#009dfd">
                <ColorPicker.Area>
                  <ColorPicker.AreaThumb />
                </ColorPicker.Area>
              </ColorPicker.Root>
            )}
          </div>
        );
      });

      const { screen, render, userEvent } = await createDOM();
      await render(<RefPicker />);

      expect(screen.querySelector('[data-testid="ref-bound"]')?.textContent).toBe('custom-picker');

      const area = screen.querySelector('[data-leve-color-picker-area]');
      const thumb = screen.querySelector('[data-leve-color-picker-area-thumb]');
      mockBoxRect(area, 100, 100);

      await userEvent(thumb, 'pointerdown', {
        button: 0,
        pointerType: 'mouse',
        clientX: 50,
        clientY: 50,
      });
      expect(env.mockWindow.totalActiveListeners()).toBe(5);

      await userEvent('[data-testid="unmount"]', 'click');
      await flushQwik(userEvent, screen);
      expect(env.mockWindow.totalActiveListeners()).toBe(0);
    } finally {
      env.restore();
    }
  });

  it('cancels active drag when popover closes or disabled/readOnly turns true mid-drag while keeping inline dragging working', async () => {
    const env = createTrackedDragEnv();
    try {
      const LifecyclePicker = component$(() => {
        const open = useSignal(true);
        const disabled = useSignal(false);
        const readOnly = useSignal(false);
        const committed = useSignal('none');
        return (
          <div>
            <button
              type="button"
              data-testid="close-popover"
              onClick$={$(() => {
                open.value = false;
              })}
            >
              Close
            </button>
            <button
              type="button"
              data-testid="disable"
              onClick$={$(() => {
                disabled.value = true;
              })}
            >
              Disable
            </button>
            <button
              type="button"
              data-testid="enable"
              onClick$={$(() => {
                disabled.value = false;
              })}
            >
              Enable
            </button>
            <button
              type="button"
              data-testid="readonly"
              onClick$={$(() => {
                readOnly.value = true;
              })}
            >
              ReadOnly
            </button>
            <span data-testid="committed">{committed.value}</span>
            <ColorPicker.Root
              defaultValue="#ff0000"
              bind:open={open}
              disabled={disabled.value}
              readOnly={readOnly.value}
              onValueCommit$={$((v: string) => {
                committed.value = v;
              })}
            >
              <ColorPicker.Area data-testid="popover-area">
                <ColorPicker.AreaThumb data-testid="popover-thumb" />
              </ColorPicker.Area>
            </ColorPicker.Root>
          </div>
        );
      });

      const { screen, render, userEvent } = await createDOM();
      await render(<LifecyclePicker />);

      const area = screen.querySelector('[data-testid="popover-area"]');
      const thumb = screen.querySelector('[data-testid="popover-thumb"]');
      mockBoxRect(area, 100, 100);

      // 1. Closing open (true -> false) cancels drag cleanly without committing
      await userEvent(thumb, 'pointerdown', {
        button: 0,
        pointerType: 'mouse',
        clientX: 100,
        clientY: 0,
      });
      expect(area?.getAttribute('data-state')).toBe('dragging');
      expect(env.mockWindow.totalActiveListeners()).toBe(5);

      await userEvent('[data-testid="close-popover"]', 'click');
      await flushQwik(userEvent, screen);

      expect(area?.getAttribute('data-state')).toBe('idle');
      expect(env.mockWindow.totalActiveListeners()).toBe(0);
      expect(screen.querySelector('[data-testid="committed"]')?.textContent).toBe('none');

      // 2. While open stays false (inline mode), dragging still works and commits on pointerup
      await userEvent(thumb, 'pointerdown', {
        button: 0,
        pointerType: 'mouse',
        clientX: 100,
        clientY: 0,
      });
      expect(area?.getAttribute('data-state')).toBe('dragging');
      expect(env.mockWindow.totalActiveListeners()).toBe(5);

      // 3. Toggling disabled = true mid-drag cancels drag
      await userEvent('[data-testid="disable"]', 'click');
      await flushQwik(userEvent, screen);
      expect(area?.getAttribute('data-state')).toBe('idle');
      expect(env.mockWindow.totalActiveListeners()).toBe(0);
      expect(screen.querySelector('[data-testid="committed"]')?.textContent).toBe('none');

      // 4. Re-enable and toggle readOnly = true mid-drag cancels drag
      await userEvent('[data-testid="enable"]', 'click');
      await userEvent(thumb, 'pointerdown', {
        button: 0,
        pointerType: 'mouse',
        clientX: 100,
        clientY: 0,
      });
      expect(area?.getAttribute('data-state')).toBe('dragging');
      await userEvent('[data-testid="readonly"]', 'click');
      await flushQwik(userEvent, screen);

      expect(area?.getAttribute('data-state')).toBe('idle');
      expect(env.mockWindow.totalActiveListeners()).toBe(0);
      expect(screen.querySelector('[data-testid="committed"]')?.textContent).toBe('none');
    } finally {
      env.restore();
    }
  });

  it('resets state and cleans up listeners on pointercancel without calling onValueCommit$', async () => {
    const env = createTrackedDragEnv();
    try {
      const CancelPicker = component$(() => {
        const committed = useSignal('none');
        return (
          <div>
            <span data-testid="committed">{committed.value}</span>
            <ColorPicker.Root
              defaultValue="#ff0000"
              onValueCommit$={$((v: string) => {
                committed.value = v;
              })}
            >
              <ColorPicker.Area>
                <ColorPicker.AreaThumb />
              </ColorPicker.Area>
            </ColorPicker.Root>
          </div>
        );
      });

      const { screen, render, userEvent } = await createDOM();
      await render(<CancelPicker />);

      const area = screen.querySelector('[data-leve-color-picker-area]');
      const thumb = screen.querySelector('[data-leve-color-picker-area-thumb]');
      mockBoxRect(area, 100, 100);

      await userEvent(thumb, 'pointerdown', {
        button: 0,
        pointerType: 'mouse',
        clientX: 100,
        clientY: 0,
      });
      expect(area?.getAttribute('data-state')).toBe('dragging');
      expect(env.mockWindow.totalActiveListeners()).toBe(5);

      env.dispatchPointer(screen.ownerDocument, 'pointermove', 0, 0);
      env.dispatchPointer(screen.ownerDocument, 'pointercancel', 0, 0);
      await flushQwik(userEvent, screen);

      expect(area?.getAttribute('data-state')).toBe('idle');
      expect(screen.querySelector('[data-testid="committed"]')?.textContent).toBe('none');
      expect(env.mockWindow.totalActiveListeners()).toBe(0);
    } finally {
      env.restore();
    }
  });

  it('renders cleanly in SSR via renderToString without registering window listeners', async () => {
    const env = createTrackedDragEnv();
    try {
      const { html } = await renderToString(
        <ColorPicker.Root defaultValue="#009dfd">
          <ColorPicker.Area>
            <ColorPicker.AreaThumb />
          </ColorPicker.Area>
        </ColorPicker.Root>,
        {
          containerTagName: 'div',
          symbolMapper: (symbolName) => [symbolName, 'test.js'],
        },
      );
      expect(html).toContain('data-leve-color-picker');
      expect(html).toContain('data-state="closed"');
      expect(env.mockWindow.totalActiveListeners()).toBe(0);
    } finally {
      env.restore();
    }
  });
});
