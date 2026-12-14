import { $, component$, useSignal } from '@builder.io/qwik';
import { renderToString } from '@builder.io/qwik/server';
import { createDOM } from '@builder.io/qwik/testing';
import { Field } from '@leve-ui/field';
import { snapToStep } from '@leve-ui/utils';
import { describe, expect, it } from 'vitest';
import { Slider } from './index';
import { clampThumbValue, findNearestThumbIndex } from './slider-utils';

describe('Slider', () => {
  it('renders all parts with data-leve-slider* attributes and default ARIA attributes', async () => {
    const { screen, render } = await createDOM();
    await render(
      <Slider.Root defaultValue={[40]}>
        <Slider.Track>
          <Slider.Range />
          <Slider.Thumb aria-label="Volume" />
        </Slider.Track>
        <Slider.HiddenInput name="volume" />
      </Slider.Root>,
    );

    const root = screen.querySelector('[data-leve-slider]');
    const track = screen.querySelector('[data-leve-slider-track]');
    const range = screen.querySelector('[data-leve-slider-range]');
    const thumb = screen.querySelector('[data-leve-slider-thumb]');
    const hiddenInput = screen.querySelector('[data-leve-slider-hidden-input]');

    expect(root).not.toBeNull();
    expect(root?.getAttribute('data-state')).toBe('idle');
    expect(root?.getAttribute('data-orientation')).toBe('horizontal');

    expect(track).not.toBeNull();
    expect(track?.getAttribute('data-orientation')).toBe('horizontal');

    expect(range).not.toBeNull();
    expect(range?.getAttribute('style')).toContain('--leve-slider-range-start:0%');
    expect(range?.getAttribute('style')).toContain('--leve-slider-range-size:40%');

    expect(thumb).not.toBeNull();
    expect(thumb?.getAttribute('role')).toBe('slider');
    expect(thumb?.getAttribute('tabindex')).toBe('0');
    expect(thumb?.getAttribute('aria-valuenow')).toBe('40');
    expect(thumb?.getAttribute('aria-valuemin')).toBe('0');
    expect(thumb?.getAttribute('aria-valuemax')).toBe('100');
    expect(thumb?.getAttribute('aria-orientation')).toBe('horizontal');
    expect(thumb?.getAttribute('aria-label')).toBe('Volume');
    expect(thumb?.getAttribute('data-state')).toBe('idle');
    expect(thumb?.getAttribute('data-index')).toBe('0');
    expect(thumb?.getAttribute('style')).toContain('--leve-slider-thumb-percent:40%');

    expect(hiddenInput).not.toBeNull();
    expect(hiddenInput?.getAttribute('type')).toBe('number');
    expect(hiddenInput?.getAttribute('aria-hidden')).toBe('true');
    expect(hiddenInput?.getAttribute('tabindex')).toBe('-1');
    expect((hiddenInput as HTMLInputElement).value).toBe('40');
  });

  it('supports multi-thumb dynamic bounds and range CSS variables', async () => {
    const { screen, render } = await createDOM();
    await render(
      <Slider.Root defaultValue={[20, 80]} min={0} max={100} step={5} minStepsBetweenThumbs={2}>
        <Slider.Track>
          <Slider.Range />
          <Slider.Thumb index={0} aria-label="Minimum price" />
          <Slider.Thumb index={1} aria-label="Maximum price" />
        </Slider.Track>
      </Slider.Root>,
    );

    const thumbs = Array.from(screen.querySelectorAll('[data-leve-slider-thumb]'));
    expect(thumbs).toHaveLength(2);

    expect(thumbs[0]?.getAttribute('aria-valuenow')).toBe('20');
    expect(thumbs[0]?.getAttribute('aria-valuemin')).toBe('0');
    expect(thumbs[0]?.getAttribute('aria-valuemax')).toBe('70');

    expect(thumbs[1]?.getAttribute('aria-valuenow')).toBe('80');
    expect(thumbs[1]?.getAttribute('aria-valuemin')).toBe('30');
    expect(thumbs[1]?.getAttribute('aria-valuemax')).toBe('100');

    const range = screen.querySelector('[data-leve-slider-range]');
    expect(range?.getAttribute('style')).toContain('--leve-slider-range-start:20%');
    expect(range?.getAttribute('style')).toContain('--leve-slider-range-size:60%');
  });

  it('applies disabled, readOnly, invalid, and vertical orientation attributes', async () => {
    const { screen, render } = await createDOM();
    await render(
      <Slider.Root defaultValue={[50]} orientation="vertical" disabled readOnly invalid>
        <Slider.Track>
          <Slider.Range />
          <Slider.Thumb aria-label="Level" />
        </Slider.Track>
        <Slider.HiddenInput name="level" />
      </Slider.Root>,
    );

    const root = screen.querySelector('[data-leve-slider]');
    const track = screen.querySelector('[data-leve-slider-track]');
    const range = screen.querySelector('[data-leve-slider-range]');
    const thumb = screen.querySelector('[data-leve-slider-thumb]');
    const hiddenInput = screen.querySelector('[data-leve-slider-hidden-input]');

    expect(root?.getAttribute('data-orientation')).toBe('vertical');
    expect(root?.hasAttribute('data-disabled')).toBe(true);
    expect(root?.hasAttribute('data-readonly')).toBe(true);
    expect(root?.hasAttribute('data-invalid')).toBe(true);

    expect(track?.getAttribute('data-orientation')).toBe('vertical');
    expect(track?.hasAttribute('data-disabled')).toBe(true);
    expect(track?.hasAttribute('data-readonly')).toBe(true);

    expect(range?.getAttribute('data-orientation')).toBe('vertical');
    expect(range?.hasAttribute('data-disabled')).toBe(true);

    expect(thumb?.getAttribute('tabindex')).toBe('-1');
    expect(thumb?.getAttribute('aria-orientation')).toBe('vertical');
    expect(thumb?.getAttribute('aria-disabled')).toBe('true');
    expect(thumb?.getAttribute('aria-readonly')).toBe('true');
    expect(thumb?.getAttribute('aria-invalid')).toBe('true');
    expect(thumb?.hasAttribute('data-disabled')).toBe(true);
    expect(thumb?.hasAttribute('data-readonly')).toBe(true);
    expect(thumb?.hasAttribute('data-invalid')).toBe(true);

    expect((hiddenInput as HTMLInputElement).disabled).toBe(true);
  });

  it('supports controlled bind:value', async () => {
    const Controlled = component$(() => {
      const value = useSignal([25]);
      return (
        <>
          <Slider.Root bind:value={value}>
            <Slider.Track>
              <Slider.Range />
              <Slider.Thumb aria-label="Controlled" />
            </Slider.Track>
          </Slider.Root>
          <button
            type="button"
            data-testid="update"
            onClick$={$(() => {
              value.value = [75];
            })}
          >
            Set 75
          </button>
        </>
      );
    });

    const { screen, render, userEvent } = await createDOM();
    await render(<Controlled />);

    const thumb = screen.querySelector('[data-leve-slider-thumb]');
    expect(thumb?.getAttribute('aria-valuenow')).toBe('25');

    await userEvent('[data-testid="update"]', 'click');
    expect(thumb?.getAttribute('aria-valuenow')).toBe('75');
    expect(thumb?.getAttribute('style')).toContain('--leve-slider-thumb-percent:75%');
  });

  it('integrates with Field for label, description, error message, and state', async () => {
    const { screen, render } = await createDOM();
    await render(
      <Field.Root invalid required hasDescription>
        <Field.Label>Brightness</Field.Label>
        <Slider.Root defaultValue={[60]}>
          <Slider.Track>
            <Slider.Range />
            <Slider.Thumb />
          </Slider.Track>
          <Slider.HiddenInput name="brightness" />
        </Slider.Root>
        <Field.Description>Adjust screen brightness.</Field.Description>
        <Field.ErrorMessage>Value is out of range.</Field.ErrorMessage>
      </Field.Root>,
    );

    const label = screen.querySelector('[data-leve-field-label]');
    const description = screen.querySelector('[data-leve-field-description]');
    const error = screen.querySelector('[data-leve-field-error-message]');
    const thumb = screen.querySelector('[data-leve-slider-thumb]');
    const hiddenInput = screen.querySelector('[data-leve-slider-hidden-input]');

    expect(thumb?.getAttribute('aria-labelledby')).toBe(label?.getAttribute('id'));
    const describedBy = thumb?.getAttribute('aria-describedby') ?? '';
    expect(describedBy).toContain(description?.getAttribute('id') ?? '');
    expect(describedBy).toContain(error?.getAttribute('id') ?? '');
    expect(thumb?.getAttribute('aria-invalid')).toBe('true');
    expect((hiddenInput as HTMLInputElement).required).toBe(true);
  });

  it('passes arbitrary props while preserving required ARIA and data attributes', async () => {
    const { screen, render } = await createDOM();
    await render(
      <Slider.Root class="custom-root" data-testid="slider-root" defaultValue={[30]}>
        <Slider.Track class="custom-track">
          <Slider.Range class="custom-range" />
          <Slider.Thumb class="custom-thumb" aria-label="Custom" />
        </Slider.Track>
      </Slider.Root>,
    );

    const root = screen.querySelector('[data-leve-slider]');
    const thumb = screen.querySelector('[data-leve-slider-thumb]');
    expect(root?.getAttribute('class')).toBe('custom-root');
    expect(root?.getAttribute('data-testid')).toBe('slider-root');
    expect(thumb?.getAttribute('class')).toBe('custom-thumb');
    expect(thumb?.getAttribute('role')).toBe('slider');
  });
});

describe('slider-utils', () => {
  it('snaps to fractional steps without floating-point drift', () => {
    expect(snapToStep(0.30000000000000004, 0, 1, 0.1)).toBe(0.3);
    expect(snapToStep(0.67, 0, 1, 0.05)).toBe(0.65);
    expect(snapToStep(98, 0, 95, 10)).toBe(90);
  });

  it('clamps thumb values respecting minStepsBetweenThumbs', () => {
    expect(clampThumbValue(65, [20, 70], 0, 0, 100, 5, 2)).toBe(60);
    expect(clampThumbValue(25, [20, 70], 1, 0, 100, 5, 2)).toBe(30);
  });

  it('breaks ties in the direction of movement when thumbs overlap', () => {
    expect(findNearestThumbIndex([50, 50], 70)).toBe(1);
    expect(findNearestThumbIndex([50, 50], 30)).toBe(0);
  });
});

function createTrackedDragEnv() {
  const originalWindow = (globalThis as { window?: unknown }).window;
  const originalRaf = globalThis.requestAnimationFrame;
  const originalCancelRaf = globalThis.cancelAnimationFrame;

  class MockWindow extends EventTarget {
    readonly activeCounts = new Map<string, number>();

    override addEventListener(
      type: string,
      listener: EventListenerOrEventListenerObject | null,
      options?: boolean | AddEventListenerOptions,
    ): void {
      const prev = this.activeCounts.get(type) ?? 0;
      super.addEventListener(type, listener, options);
      this.activeCounts.set(type, prev + 1);
    }

    override removeEventListener(
      type: string,
      listener: EventListenerOrEventListenerObject | null,
      options?: boolean | EventListenerOptions,
    ): void {
      super.removeEventListener(type, listener, options);
      const prev = this.activeCounts.get(type) ?? 0;
      if (prev > 0) {
        this.activeCounts.set(type, prev - 1);
      }
    }

    getComputedStyle = () => ({ direction: 'ltr' }) as unknown as CSSStyleDeclaration;

    totalActiveListeners(): number {
      let total = 0;
      for (const count of this.activeCounts.values()) {
        total += count;
      }
      return total;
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

function mockTrackRect(track: Element | null, left = 0, width = 100) {
  if (!track) return;
  (track as HTMLElement).getBoundingClientRect = () =>
    ({
      x: left,
      y: 0,
      left,
      top: 0,
      right: left + width,
      bottom: 20,
      width,
      height: 20,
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

describe('Slider drag lifecycle & isolation', () => {
  it('cleans up window listeners on unmount mid-drag without invoking onValueCommit$', async () => {
    const env = createTrackedDragEnv();
    try {
      const ToggleSlider = component$(() => {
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
              <Slider.Root
                defaultValue={[20]}
                onValueCommit$={$((val: number[]) => {
                  committed.value = String(val[0]);
                })}
              >
                <Slider.Track>
                  <Slider.Range />
                  <Slider.Thumb aria-label="Volume" />
                </Slider.Track>
              </Slider.Root>
            )}
          </div>
        );
      });

      const { screen, render, userEvent } = await createDOM();
      await render(<ToggleSlider />);

      const track = screen.querySelector('[data-leve-slider-track]');
      const thumb = screen.querySelector('[data-leve-slider-thumb]');
      mockTrackRect(track, 0, 100);

      await userEvent(thumb, 'pointerdown', { button: 0, pointerType: 'mouse', clientX: 20 });
      expect(thumb?.getAttribute('data-state')).toBe('dragging');
      expect(env.mockWindow.totalActiveListeners()).toBe(5);

      await userEvent('[data-testid="unmount"]', 'click');
      await flushQwik(userEvent, screen);

      expect(screen.querySelector('[data-leve-slider]')).toBeUndefined();
      expect(env.mockWindow.totalActiveListeners()).toBe(0);
      expect(screen.querySelector('[data-testid="committed"]')?.textContent).toBe('none');
    } finally {
      env.restore();
    }
  });

  it('isolates active drag on Instance B when Instance A unmounts mid-drag', async () => {
    const env = createTrackedDragEnv();
    try {
      const DualSliders = component$(() => {
        const showA = useSignal(true);
        const committedA = useSignal('none');
        const committedB = useSignal('none');
        return (
          <div>
            <button
              type="button"
              data-testid="unmount-a"
              onClick$={$(() => {
                showA.value = false;
              })}
            >
              Unmount A
            </button>
            <span data-testid="committed-a">{committedA.value}</span>
            <span data-testid="committed-b">{committedB.value}</span>
            {showA.value && (
              <Slider.Root
                data-testid="slider-a"
                defaultValue={[10]}
                onValueCommit$={$((v: number[]) => {
                  committedA.value = String(v[0]);
                })}
              >
                <Slider.Track data-testid="track-a">
                  <Slider.Range />
                  <Slider.Thumb data-testid="thumb-a" aria-label="Slider A" />
                </Slider.Track>
              </Slider.Root>
            )}
            <Slider.Root
              data-testid="slider-b"
              defaultValue={[20]}
              onValueCommit$={$((v: number[]) => {
                committedB.value = String(v[0]);
              })}
            >
              <Slider.Track data-testid="track-b">
                <Slider.Range />
                <Slider.Thumb data-testid="thumb-b" aria-label="Slider B" />
              </Slider.Track>
            </Slider.Root>
          </div>
        );
      });

      const { screen, render, userEvent } = await createDOM();
      await render(<DualSliders />);

      const trackB = screen.querySelector('[data-testid="track-b"]');
      const thumbB = screen.querySelector('[data-testid="thumb-b"]');
      mockTrackRect(trackB, 0, 100);

      // Start dragging Instance B, then unmount Instance A while B is dragging
      await userEvent(thumbB, 'pointerdown', { button: 0, pointerType: 'mouse', clientX: 20 });
      expect(screen.querySelector('[data-testid="slider-b"]')?.getAttribute('data-state')).toBe(
        'dragging',
      );
      expect(thumbB?.getAttribute('data-state')).toBe('dragging');
      expect(env.mockWindow.totalActiveListeners()).toBe(5);

      await userEvent('[data-testid="unmount-a"]', 'click');
      await flushQwik(userEvent, screen);

      // Instance A is gone, Instance B stays dragging and retains its listeners
      expect(screen.querySelector('[data-testid="slider-a"]')).toBeUndefined();
      expect(screen.querySelector('[data-testid="slider-b"]')?.getAttribute('data-state')).toBe(
        'dragging',
      );
      expect(thumbB?.getAttribute('data-state')).toBe('dragging');
      expect(env.mockWindow.totalActiveListeners()).toBe(5);

      // Instance B still responds to pointermove and commits on pointerup
      env.dispatchPointer(screen.ownerDocument, 'pointermove', 75, 10);
      env.flushRaf();
      await flushQwik(userEvent, screen);
      expect(thumbB?.getAttribute('aria-valuenow')).toBe('75');

      env.dispatchPointer(screen.ownerDocument, 'pointerup', 75, 10);
      await flushQwik(userEvent, screen);

      expect(screen.querySelector('[data-testid="slider-b"]')?.getAttribute('data-state')).toBe(
        'idle',
      );
      expect(thumbB?.getAttribute('data-state')).toBe('idle');
      expect(screen.querySelector('[data-testid="committed-b"]')?.textContent).toBe('75');
      expect(screen.querySelector('[data-testid="committed-a"]')?.textContent).toBe('none');
      expect(env.mockWindow.totalActiveListeners()).toBe(0);
    } finally {
      env.restore();
    }
  });

  it('flushes rapid pointermove + pointerup before rAF and handles thumb switching', async () => {
    const env = createTrackedDragEnv();
    try {
      const RapidSlider = component$(() => {
        const committed = useSignal('none');
        return (
          <div>
            <span data-testid="committed">{committed.value}</span>
            <Slider.Root
              defaultValue={[20, 80]}
              onValueCommit$={$((v: number[]) => {
                committed.value = v.join(',');
              })}
            >
              <Slider.Track>
                <Slider.Range />
                <Slider.Thumb index={0} aria-label="Min" />
                <Slider.Thumb index={1} aria-label="Max" />
              </Slider.Track>
            </Slider.Root>
          </div>
        );
      });

      const { screen, render, userEvent } = await createDOM();
      await render(<RapidSlider />);

      const track = screen.querySelector('[data-leve-slider-track]');
      const thumbs = Array.from(screen.querySelectorAll('[data-leve-slider-thumb]'));
      mockTrackRect(track, 0, 100);

      // Start dragging thumb 0, then switch straight to thumb 1 (testing same-owner replacement)
      await userEvent(thumbs[0], 'pointerdown', { button: 0, pointerType: 'mouse', clientX: 20 });
      expect(thumbs[0]?.getAttribute('data-state')).toBe('dragging');

      await userEvent(thumbs[1], 'pointerdown', { button: 0, pointerType: 'mouse', clientX: 80 });
      expect(thumbs[0]?.getAttribute('data-state')).toBe('idle');
      expect(thumbs[1]?.getAttribute('data-state')).toBe('dragging');
      expect(env.mockWindow.totalActiveListeners()).toBe(5);

      // Rapid move + pointerup before rAF runs must still flush 90 and commit [20, 90]
      env.dispatchPointer(screen.ownerDocument, 'pointermove', 90, 10);
      env.dispatchPointer(screen.ownerDocument, 'pointerup', 90, 10);
      await flushQwik(userEvent, screen);

      expect(thumbs[1]?.getAttribute('aria-valuenow')).toBe('90');
      expect(thumbs[1]?.getAttribute('data-state')).toBe('idle');
      expect(screen.querySelector('[data-testid="committed"]')?.textContent).toBe('20,90');
      expect(env.mockWindow.totalActiveListeners()).toBe(0);
    } finally {
      env.restore();
    }
  });

  it('renders cleanly in SSR via renderToString', async () => {
    const { html } = await renderToString(
      <Slider.Root defaultValue={[40]}>
        <Slider.Track>
          <Slider.Range />
          <Slider.Thumb aria-label="Volume" />
        </Slider.Track>
      </Slider.Root>,
      {
        containerTagName: 'div',
        symbolMapper: (symbolName) => [symbolName, 'test.js'],
      },
    );
    expect(html).toContain('data-leve-slider');
    expect(html).toContain('data-state="idle"');
  });
});
